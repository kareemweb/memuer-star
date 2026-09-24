import React, { useState, useEffect, useRef } from 'react';
import { 
  PhoneOff, Mic, MicOff, Volume2, VolumeX, Headphones, 
  Clock, ShieldAlert, AlertTriangle, Sparkles, PhoneIncoming, Radio, Check, Globe, Pause, User, ShieldCheck, Disc
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, setDoc, onSnapshot, updateDoc, getDoc, arrayUnion } from 'firebase/firestore';
import { UserProfile } from '../types';
import { playDTMFTone, HoldMusicSynthesizer, speakIVRGreeting, stopSpeechSynthesis } from '../lib/callCenterAudio';
import { getAudioFromFirestoreOrIDB } from '../lib/callCenterAudioStorage';
import { CallCenterConfigData, CallCenterCallRecord } from './CallCenterAdminPanel';

interface CallCenterCallScreenProps {
  currentUser: UserProfile;
  isAr: boolean;
  onClose: () => void;
}

export function CallCenterCallScreen({ currentUser, isAr, onClose }: CallCenterCallScreenProps) {
  const [callId, setCallId] = useState<string | null>(null);
  const [callRecord, setCallRecord] = useState<CallCenterCallRecord | null>(null);
  const [config, setConfig] = useState<CallCenterConfigData>({});

  // Call Flow Phases:
  // 'connecting' -> 'lang_select' -> 'greeting' -> 'dialpad' -> 'recording_notice' -> 'please_wait' -> 'queued' -> 'connected' -> 'shift_over' -> 'ended'
  const [phase, setPhase] = useState<'connecting' | 'lang_select' | 'greeting' | 'dialpad' | 'recording_notice' | 'please_wait' | 'queued' | 'connected' | 'shift_over' | 'ended'>('connecting');
  
  const [selectedLanguage, setSelectedLanguage] = useState<'ar' | 'en'>(isAr ? 'ar' : 'en');
  const selectedLanguageRef = useRef<'ar' | 'en'>(isAr ? 'ar' : 'en');
  useEffect(() => {
    selectedLanguageRef.current = selectedLanguage;
  }, [selectedLanguage]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [callTimer, setCallTimer] = useState(0);
  const [queueTimer, setQueueTimer] = useState(0);
  const [busyAnnouncementActive, setBusyAnnouncementActive] = useState(false);
  const spokenIntervalsRef = useRef<Set<number>>(new Set());
  const [isOnHold, setIsOnHold] = useState(false);
  const shouldPlayHoldMusicRef = useRef(false);

  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);

  // Active call timer when connected
  useEffect(() => {
    let interval: any = null;
    if (phase === 'connected') {
      interval = setInterval(() => {
        setCallTimer(prev => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [phase]);

  // WebRTC Peer Connection & Media Streams
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  // Audio elements
  const greetingAudioRef = useRef<HTMLAudioElement | null>(null);
  const holdMusicAudioRef = useRef<HTMLAudioElement | null>(null);
  const holdMusicSynthRef = useRef<HoldMusicSynthesizer | null>(null);

  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const queuedAdminCandidatesRef = useRef<any[]>([]);
  const processedAdminCandidatesRef = useRef<Set<string>>(new Set());

  // Sync Call Center Config from Firestore & IndexedDB
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'call_center_config', 'default'), async (snap) => {
      if (snap.exists()) {
        const data = snap.data() as CallCenterConfigData;
        let greetingAudioUrl = data.greetingAudioUrl || '';
        const syncedAudio = await getAudioFromFirestoreOrIDB('call_center_greeting_audio');
        if (syncedAudio) greetingAudioUrl = syncedAudio;

        let customHoldMusicUrl = data.customHoldMusicUrl || '';
        const syncedMusic = await getAudioFromFirestoreOrIDB('call_center_hold_music');
        if (syncedMusic) customHoldMusicUrl = syncedMusic;

        setConfig({
          ...data,
          greetingAudioUrl,
          customHoldMusicUrl
        });

        // If Call Center is marked as closed / shift over while call is active or starting
        if (data.isClosed && phaseRef.current !== 'shift_over' && phaseRef.current !== 'ended') {
          stopSpeechSynthesis();
          stopHoldMusic();
          if (greetingAudioRef.current) greetingAudioRef.current.pause();

          setPhase('shift_over');
          const textToSpeak = isAr
            ? (data.shiftOverTextAr || 'نعتذر، انتهت فترة العمل لليوم. يرجى الاتصال غداً، شكراً لاتصالكم بنا.')
            : (data.shiftOverTextEn || 'Our shift is over, please call tomorrow. Thank you for calling us.');
          
          speakIVRGreeting(textToSpeak, isAr ? 'ar' : 'en');
        }
      }
    }, (err) => {
      console.warn("Call center config sync error:", err);
    });
    return () => unsub();
  }, [isAr]);

  // Initialize WebRTC Call Session
  useEffect(() => {
    const newCallId = `call_${Date.now()}_${currentUser.uid.slice(0, 5)}`;
    setCallId(newCallId);

    const setupCall = async () => {
      try {
        // First check if Call Center is marked as closed / shift over
        const configSnap = await getDoc(doc(db, 'call_center_config', 'default'));
        if (configSnap.exists()) {
          const cfgData = configSnap.data() as CallCenterConfigData;
          if (cfgData.isClosed) {
            setConfig(cfgData);
            setPhase('shift_over');
            const textToSpeak = isAr
              ? (cfgData.shiftOverTextAr || 'نعتذر، انتهت فترة العمل لليوم. يرجى الاتصال غداً، شكراً لاتصالكم بنا.')
              : (cfgData.shiftOverTextEn || 'Our shift is over, please call tomorrow. Thank you for calling us.');
            speakIVRGreeting(textToSpeak, isAr ? 'ar' : 'en');
            
            // Auto end call after announcement finishes
            setTimeout(() => {
              handleHangUp();
            }, 6500);
            return;
          }
        }

        // Get local microphone stream for real voice communication
        const stream = await navigator.mediaDevices.getUserMedia({ 
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, 
          video: false 
        });
        localStreamRef.current = stream;

        // Create WebRTC PeerConnection
        const pc = new RTCPeerConnection({
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' }
          ]
        });
        peerConnectionRef.current = pc;

        // Add local microphone audio track to connection
        stream.getTracks().forEach(track => {
          track.enabled = true;
          pc.addTrack(track, stream);
        });

        // Handle remote stream from Admin
        pc.ontrack = (event) => {
          console.log("Caller received remote track from Admin:", event.streams);
          if (remoteAudioRef.current && event.streams[0]) {
            remoteAudioRef.current.srcObject = event.streams[0];
            remoteAudioRef.current.muted = false;
            remoteAudioRef.current.play().catch(e => console.warn("Caller remote audio play error:", e));
          }
        };

        const initialRecord: CallCenterCallRecord = {
          id: newCallId,
          callerUid: currentUser.uid,
          callerName: currentUser.displayName,
          callerPhoto: currentUser.photoURL || '',
          status: 'ringing',
          createdAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'call_center_calls', newCallId), initialRecord, { merge: true });

        // Collect Caller ICE Candidates using arrayUnion with setDoc merge
        pc.onicecandidate = async (event) => {
          if (event.candidate) {
            try {
              const candJSON = event.candidate.toJSON();
              await setDoc(doc(db, 'call_center_calls', newCallId), {
                callerCandidates: arrayUnion(candJSON)
              }, { merge: true });
            } catch (e) {
              console.warn("Error unioning caller candidate:", e);
            }
          }
        };

        // Create WebRTC Offer
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        await setDoc(doc(db, 'call_center_calls', newCallId), {
          offer: { type: offer.type, sdp: offer.sdp },
          updatedAt: new Date().toISOString()
        }, { merge: true });

        setCallRecord(initialRecord);
        setPhase('lang_select');
      } catch (err) {
        console.warn("Failed to capture mic or init WebRTC:", err);
        // Fallback initial record without mic if user denied mic
        const initialRecord: CallCenterCallRecord = {
          id: newCallId,
          callerUid: currentUser.uid,
          callerName: currentUser.displayName,
          callerPhoto: currentUser.photoURL || '',
          status: 'ringing',
          createdAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'call_center_calls', newCallId), initialRecord, { merge: true });
        setCallRecord(initialRecord);
        setPhase('lang_select');
      }
    };

    setupCall();

    return () => {
      cleanupAllAudioAndRTC();
    };
  }, [currentUser.uid]);

  // Sync Call Status & WebRTC Signaling from Firestore
  useEffect(() => {
    if (!callId) return;
    const unsub = onSnapshot(doc(db, 'call_center_calls', callId), async (snap) => {
      if (snap.exists()) {
        const data = snap.data() as CallCenterCallRecord;
        setCallRecord(data);

        // When Admin answers, handle WebRTC Answer SDP & Hold status
        if (data.status === 'answered') {
          stopSpeechSynthesis();
          if (greetingAudioRef.current) greetingAudioRef.current.pause();

          if (data.answer && peerConnectionRef.current && peerConnectionRef.current.signalingState !== 'stable') {
            try {
              await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
              // Flush queued candidates
              for (const cand of queuedAdminCandidatesRef.current) {
                try {
                  await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(cand));
                } catch (_) {}
              }
              queuedAdminCandidatesRef.current = [];
            } catch (err) {
              console.warn("Error setting remote answer SDP:", err);
            }
          }

          setPhase('connected');

          if (data.isHold) {
            setIsOnHold(true);
            // Mutual Hold: Mute user microphone when admin puts on hold
            if (localStreamRef.current) {
              localStreamRef.current.getAudioTracks().forEach(track => {
                track.enabled = false;
              });
              setIsMuted(true);
            }
            startHoldMusic();
            if (remoteAudioRef.current) {
              remoteAudioRef.current.pause();
            }
          } else {
            setIsOnHold(false);
            // Re-enable user microphone when hold is released
            if (localStreamRef.current) {
              localStreamRef.current.getAudioTracks().forEach(track => {
                track.enabled = true;
              });
              setIsMuted(false);
            }
            stopHoldMusic();
            if (remoteAudioRef.current) {
              remoteAudioRef.current.play().catch(e => console.warn("Caller remote audio play error:", e));
            }
          }
        } else if (data.status === 'ended' || data.status === 'rejected') {
          cleanupAllAudioAndRTC();
          setPhase('ended');
        }

        // Process Admin Candidates safely
        if (data.adminCandidates && data.adminCandidates.length > 0 && peerConnectionRef.current) {
          const pc = peerConnectionRef.current;
          for (const cand of data.adminCandidates) {
            const key = JSON.stringify(cand);
            if (!processedAdminCandidatesRef.current.has(key)) {
              processedAdminCandidatesRef.current.add(key);
              if (pc.remoteDescription && pc.remoteDescription.type) {
                try {
                  await pc.addIceCandidate(new RTCIceCandidate(cand));
                } catch (e) {
                  console.warn("Error adding admin ICE candidate:", e);
                }
              } else {
                queuedAdminCandidatesRef.current.push(cand);
              }
            }
          }
        }
      }
    }, (err) => {
      console.warn("Call status signaling snapshot error:", err);
    });
    return () => unsub();
  }, [callId]);

  // Step 1: Speak Language Prompt ("Press 1 for Arabic, Press 2 for English")
  useEffect(() => {
    if (phase !== 'lang_select') return;

    const langText = config.langPromptText || 'للغة العربية اضغط رقم 1, For English press 2';
    speakIVRGreeting(langText, 'ar', () => {
      // Stay on language selection screen until user presses 1 or 2
    });
  }, [phase, config.langPromptText]);

  // Handle Language Choice (1 = Arabic, 2 = English)
  const handleSelectLanguage = async (langChoice: 1 | 2) => {
    playDTMFTone(langChoice.toString());
    stopSpeechSynthesis();
    const lang = langChoice === 1 ? 'ar' : 'en';
    setSelectedLanguage(lang);

    if (callId) {
      try {
        await updateDoc(doc(db, 'call_center_calls', callId), {
          selectedLanguage: lang,
          status: 'greeting_playing'
        });
      } catch (_) {}
    }

    setPhase('greeting');
  };

  // Step 2: Play Menu Greeting in Chosen Language
  useEffect(() => {
    if (phase !== 'greeting') return;

    if (config.greetingAudioUrl && selectedLanguage === 'ar') {
      // Play custom pre-recorded audio file if available
      const audio = new Audio(config.greetingAudioUrl);
      greetingAudioRef.current = audio;
      audio.play().catch(() => {
        speakGreetingText();
      });

      audio.onended = () => {
        setPhase('dialpad');
      };
    } else {
      speakGreetingText();
    }

    function speakGreetingText() {
      const text = selectedLanguage === 'ar' 
        ? (config.greetingTextAr || 'مرحباً بك في مركز اتصال ميمور. اضغط 1 للإبلاغ عن إساءة مستخدمين، أو اضغط 2 للإبلاغ عن مشكلة في التطبيق.')
        : (config.greetingTextEn || 'Welcome to Memuer Call Center. Press 1 for reporting user abuse, or press 2 for reporting an app problem.');
      
      speakIVRGreeting(text, selectedLanguage, () => {
        setPhase('dialpad');
      });
    }
  }, [phase, selectedLanguage, config.greetingAudioUrl, config.greetingTextAr, config.greetingTextEn]);

  // Step 3: Handle Option Selection (1 = Abuse Report, 2 = App Problem) -> Moves to Pre-Ringing Recording Notice
  const handleSelectOption = async (optionNum: number) => {
    playDTMFTone(optionNum.toString());
    setSelectedOption(optionNum);
    stopSpeechSynthesis();
    if (greetingAudioRef.current) {
      greetingAudioRef.current.pause();
    }

    const label = optionNum === 1 
      ? (selectedLanguage === 'ar' ? 'بلاغ عن إساءة مستخدمين' : 'User Abuse Report')
      : (selectedLanguage === 'ar' ? 'مشكلة في التطبيق' : 'App Problem');

    // Move to recording notice phase before ringing/queuing to operator
    setPhase('recording_notice');

    // Update Firestore Call Record
    if (callId) {
      try {
        await updateDoc(doc(db, 'call_center_calls', callId), {
          selectedOption: optionNum,
          selectedOptionLabel: label,
          updatedAt: new Date().toISOString()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `call_center_calls/${callId}`);
      }
    }
  };

  // Step 3.5: Pre-Ringing Chatbot Recording Notice in Selected Language
  useEffect(() => {
    if (phase !== 'recording_notice') return;

    const noticeAr = config.recordingNoticeAr || 'يرجى العلم بأن هذه المكالمة قد تكون مسجلة لأغراض الجودة والتدريب.';
    const noticeEn = config.recordingNoticeEn || 'Please ensure that the call may be recorded for quality and training purposes.';

    const activeLang = selectedLanguage || selectedLanguageRef.current;
    const textToSpeak = activeLang === 'en' ? noticeEn : noticeAr;
    const langCode = activeLang === 'en' ? 'en' : 'ar';

    // Speak notice in chosen language only before ringing operators
    speakIVRGreeting(textToSpeak, langCode, () => {
      proceedToQueue();
    });
  }, [phase, selectedLanguage, config.recordingNoticeAr, config.recordingNoticeEn]);

  const proceedToQueue = async () => {
    stopSpeechSynthesis();
    if (phaseRef.current === 'ended' || phaseRef.current === 'shift_over') return;

    setPhase('queued');
    startHoldMusic();

    if (callId) {
      try {
        await updateDoc(doc(db, 'call_center_calls', callId), {
          status: 'queued',
          updatedAt: new Date().toISOString()
        });
      } catch (err) {
        console.warn("Error updating queued status:", err);
      }
    }
  };

  const duckHoldMusic = () => {
    if (holdMusicAudioRef.current) {
      holdMusicAudioRef.current.volume = 0.05;
    }
    if (holdMusicSynthRef.current) {
      holdMusicSynthRef.current.setVolume(0.005);
    }
  };

  const restoreHoldMusic = () => {
    if (holdMusicAudioRef.current) {
      holdMusicAudioRef.current.volume = 0.5;
    }
    if (holdMusicSynthRef.current) {
      holdMusicSynthRef.current.setVolume(0.05);
    }
  };

  // Start Hold / Waiting Music (Custom uploaded audio or synthesized loop)
  const startHoldMusic = async () => {
    shouldPlayHoldMusicRef.current = true;
    let customUrl = config.customHoldMusicUrl;
    if (config.holdMusicKey === 'custom_upload') {
      if (!customUrl) {
        customUrl = await getAudioFromFirestoreOrIDB('call_center_hold_music') || '';
      }
      if (customUrl) {
        // Prevent race condition: if stop was called while we were awaiting
        if (!shouldPlayHoldMusicRef.current) return;
        
        const audio = new Audio(customUrl);
        audio.loop = true;
        audio.volume = 0.5;
        
        holdMusicAudioRef.current = audio;
        audio.play().catch(e => console.warn("Custom hold music play error:", e));
        return;
      }
    }
    
    if (!shouldPlayHoldMusicRef.current) return;

    if (!holdMusicSynthRef.current) {
      holdMusicSynthRef.current = new HoldMusicSynthesizer();
    }
    holdMusicSynthRef.current.start(config.holdMusicKey || 'chill_lounge');
  };

  const stopHoldMusic = () => {
    shouldPlayHoldMusicRef.current = false;
    if (holdMusicAudioRef.current) {
      try {
        holdMusicAudioRef.current.pause();
        holdMusicAudioRef.current.currentTime = 0;
      } catch (_) {}
      holdMusicAudioRef.current = null;
    }
    if (holdMusicSynthRef.current) {
      holdMusicSynthRef.current.stop();
      holdMusicSynthRef.current = null;
    }
  };

  // Queue Timer and Recurring Busy Announcements:
  // At 1 minute (60s), 5 minutes (300s), 10 minutes (600s), and +5 min every time (900s, 1200s, ...)
  // Says in Arabic & English: "Our workers are busy please wait / موظفونا مشغولون، يرجى الانتظار"
  useEffect(() => {
    let interval: any = null;
    if (phase === 'queued') {
      interval = setInterval(() => {
        setQueueTimer(prev => {
          const nextVal = prev + 1;

          // Check if this second is 60s (1m), or 300s (5m), 600s (10m), 900s (15m), 1200s (20m)...
          const isMilestone = nextVal === 60 || (nextVal >= 300 && nextVal % 300 === 0);

          if (isMilestone && !spokenIntervalsRef.current.has(nextVal)) {
            spokenIntervalsRef.current.add(nextVal);
            duckHoldMusic();
            setBusyAnnouncementActive(true);

            const busyAr = config.busyWaitTextAr || 'موظفونا مشغولون حالياً، يرجى الانتظار.';
            const busyEn = config.busyWaitTextEn || 'Our workers are busy, please wait.';

            const activeLang = selectedLanguageRef.current;
            const textToSpeak = activeLang === 'en' ? busyEn : busyAr;
            const langCode = activeLang === 'en' ? 'en' : 'ar';

            speakIVRGreeting(textToSpeak, langCode, () => {
              if (phaseRef.current === 'queued') {
                restoreHoldMusic();
                // Keep the visual banner for 3 more seconds then fade out
                setTimeout(() => {
                  setBusyAnnouncementActive(false);
                }, 3500);
              } else {
                stopHoldMusic();
                setBusyAnnouncementActive(false);
              }
            });
          }

          return nextVal;
        });
        setCallTimer(prev => prev + 1);
      }, 1000);
    } else if (phase === 'connected') {
      interval = setInterval(() => {
        setCallTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [phase, config.busyWaitTextAr, config.busyWaitTextEn]);

  // Clean up all streams and WebAudio components cleanly (ZERO BEEP)
  const cleanupAllAudioAndRTC = () => {
    stopSpeechSynthesis();
    stopHoldMusic();

    if (greetingAudioRef.current) {
      greetingAudioRef.current.pause();
      greetingAudioRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }

    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
  };

  // Hang up / End Call
  const handleHangUp = async () => {
    cleanupAllAudioAndRTC();

    if (callId) {
      try {
        await updateDoc(doc(db, 'call_center_calls', callId), {
          status: 'ended',
          endedAt: new Date().toISOString(),
          duration: callTimer
        });
      } catch (err) {
        console.warn("Error updating ended call state:", err);
      }
    }

    setPhase('ended');
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  const toggleMuteMic = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const themeName = currentUser?.preferences?.theme || localStorage.getItem('memuer_theme') || 'liquidglass';

  const getCallThemeStyles = () => {
    switch (themeName) {
      case 'egypt':
        return {
          cardBg: 'from-[#120a04] via-[#1a1106] to-[#0a0603] border-amber-500/40 shadow-[0_0_60px_rgba(212,175,55,0.3)]',
          badge: 'bg-amber-500/20 border-amber-500/40 text-amber-300',
          badgeIcon: 'text-amber-400',
          avatarGlow: 'from-amber-500 to-yellow-600',
          avatarCircle: 'from-amber-600 via-yellow-600 to-amber-800 border-amber-400/40 text-amber-100',
          subTitle: 'text-amber-300',
          spinBorder: 'border-amber-400',
          promptText: 'text-amber-300',
          opt1Btn: 'from-amber-600/30 to-yellow-600/40 border-amber-500/50 hover:border-amber-400 shadow-amber-500/10',
          opt1Num: 'text-amber-300',
          opt2Btn: 'from-yellow-700/30 to-amber-800/40 border-yellow-500/50 hover:border-yellow-400 shadow-yellow-500/10',
          opt2Num: 'text-yellow-300',
          actionBtn: 'bg-amber-500/15 border-amber-500/30 text-amber-200 hover:bg-amber-500/25'
        };
      case 'luxury':
        return {
          cardBg: 'from-[#141414] via-[#0d0d0d] to-black border-amber-500/30 shadow-[0_0_50px_rgba(212,175,55,0.2)]',
          badge: 'bg-amber-500/15 border-amber-500/30 text-amber-200',
          badgeIcon: 'text-amber-400',
          avatarGlow: 'from-amber-600 to-yellow-700',
          avatarCircle: 'from-zinc-900 via-amber-950 to-black border-amber-500/30 text-amber-200',
          subTitle: 'text-amber-400/80',
          spinBorder: 'border-amber-400',
          promptText: 'text-amber-300',
          opt1Btn: 'from-amber-500/20 to-yellow-600/20 border-amber-500/40 hover:border-amber-400 shadow-amber-500/10',
          opt1Num: 'text-amber-300',
          opt2Btn: 'from-zinc-800/40 to-zinc-900/40 border-amber-500/30 hover:border-amber-400 shadow-amber-500/10',
          opt2Num: 'text-amber-200',
          actionBtn: 'bg-amber-500/10 border-amber-500/20 text-amber-200 hover:bg-amber-500/20'
        };
      case 'midnight':
        return {
          cardBg: 'from-[#070b18] via-[#040813] to-black border-blue-500/30 shadow-[0_0_50px_rgba(37,99,235,0.25)]',
          badge: 'bg-blue-500/20 border-blue-500/30 text-sky-300',
          badgeIcon: 'text-sky-400',
          avatarGlow: 'from-blue-600 to-cyan-500',
          avatarCircle: 'from-blue-700 via-indigo-800 to-slate-900 border-blue-400/30 text-sky-100',
          subTitle: 'text-sky-300',
          spinBorder: 'border-sky-400',
          promptText: 'text-sky-300',
          opt1Btn: 'from-blue-600/20 to-sky-600/30 border-blue-500/50 hover:border-blue-400 shadow-blue-500/10',
          opt1Num: 'text-sky-300',
          opt2Btn: 'from-indigo-600/20 to-blue-700/30 border-indigo-500/50 hover:border-indigo-400 shadow-indigo-500/10',
          opt2Num: 'text-indigo-300',
          actionBtn: 'bg-blue-950/40 border-blue-500/25 text-sky-200 hover:bg-blue-900/40'
        };
      case 'forest':
        return {
          cardBg: 'from-[#04160f] via-[#02100a] to-black border-emerald-500/30 shadow-[0_0_50px_rgba(16,185,129,0.25)]',
          badge: 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300',
          badgeIcon: 'text-emerald-400',
          avatarGlow: 'from-emerald-600 to-teal-500',
          avatarCircle: 'from-emerald-700 via-teal-800 to-slate-900 border-emerald-400/30 text-emerald-100',
          subTitle: 'text-emerald-300',
          spinBorder: 'border-emerald-400',
          promptText: 'text-emerald-300',
          opt1Btn: 'from-emerald-600/20 to-teal-600/30 border-emerald-500/50 hover:border-emerald-400 shadow-emerald-500/10',
          opt1Num: 'text-emerald-300',
          opt2Btn: 'from-teal-600/20 to-emerald-700/30 border-teal-500/50 hover:border-teal-400 shadow-teal-500/10',
          opt2Num: 'text-teal-300',
          actionBtn: 'bg-emerald-950/40 border-emerald-500/25 text-emerald-200 hover:bg-emerald-900/40'
        };
      case 'crimson':
        return {
          cardBg: 'from-[#1a040d] via-[#100208] to-black border-rose-500/30 shadow-[0_0_50px_rgba(244,63,94,0.25)]',
          badge: 'bg-rose-500/20 border-rose-500/30 text-rose-300',
          badgeIcon: 'text-rose-400',
          avatarGlow: 'from-rose-600 to-pink-500',
          avatarCircle: 'from-rose-700 via-pink-800 to-slate-900 border-rose-400/30 text-rose-100',
          subTitle: 'text-rose-300',
          spinBorder: 'border-rose-400',
          promptText: 'text-rose-300',
          opt1Btn: 'from-rose-600/20 to-pink-600/30 border-rose-500/50 hover:border-rose-400 shadow-rose-500/10',
          opt1Num: 'text-rose-300',
          opt2Btn: 'from-pink-600/20 to-rose-700/30 border-pink-500/50 hover:border-pink-400 shadow-pink-500/10',
          opt2Num: 'text-pink-300',
          actionBtn: 'bg-rose-950/40 border-rose-500/25 text-rose-200 hover:bg-rose-900/40'
        };
      case 'vibrant':
        return {
          cardBg: 'from-[#150729] via-[#0d031c] to-black border-purple-500/30 shadow-[0_0_50px_rgba(168,85,247,0.25)]',
          badge: 'bg-purple-500/20 border-purple-500/30 text-purple-300',
          badgeIcon: 'text-purple-400',
          avatarGlow: 'from-purple-600 to-fuchsia-500',
          avatarCircle: 'from-purple-700 via-fuchsia-800 to-slate-900 border-purple-400/30 text-purple-100',
          subTitle: 'text-purple-300',
          spinBorder: 'border-purple-400',
          promptText: 'text-purple-300',
          opt1Btn: 'from-purple-600/20 to-fuchsia-600/30 border-purple-500/50 hover:border-purple-400 shadow-purple-500/10',
          opt1Num: 'text-purple-300',
          opt2Btn: 'from-fuchsia-600/20 to-purple-700/30 border-fuchsia-500/50 hover:border-fuchsia-400 shadow-fuchsia-500/10',
          opt2Num: 'text-fuchsia-300',
          actionBtn: 'bg-purple-950/40 border-purple-500/25 text-purple-200 hover:bg-purple-900/40'
        };
      case 'liquidglass':
      default:
        return {
          cardBg: 'from-slate-900 via-slate-950 to-black border-cyan-500/30 shadow-[0_0_50px_rgba(6,182,212,0.25)]',
          badge: 'bg-cyan-500/20 border-cyan-500/30 text-cyan-300',
          badgeIcon: 'text-cyan-400',
          avatarGlow: 'from-cyan-500 to-sky-500',
          avatarCircle: 'from-teal-600 via-cyan-700 to-blue-800 border-cyan-400/30 text-cyan-100',
          subTitle: 'text-cyan-300',
          spinBorder: 'border-cyan-400',
          promptText: 'text-cyan-300',
          opt1Btn: 'from-cyan-600/20 to-teal-600/30 border-cyan-500/50 hover:border-cyan-400 shadow-cyan-500/10',
          opt1Num: 'text-cyan-300',
          opt2Btn: 'from-sky-600/20 to-blue-700/30 border-sky-500/50 hover:border-sky-400 shadow-sky-500/10',
          opt2Num: 'text-sky-300',
          actionBtn: 'bg-cyan-950/40 border-cyan-500/25 text-cyan-200 hover:bg-cyan-900/40'
        };
    }
  };

  const cT = getCallThemeStyles();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-3xl flex items-center justify-center p-4"
    >
      {/* Hidden Audio Tag for Remote Live Voice Audio from Admin */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      <div className={`w-full max-w-md bg-gradient-to-b ${cT.cardBg} border rounded-3xl p-6 sm:p-8 text-white shadow-2xl space-y-6 text-center relative overflow-hidden`}>
        {/* Glow ambient background circles */}
        <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-white/5 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full bg-white/5 blur-3xl pointer-events-none" />

        {/* Header Badge & Recording Notice */}
        <div className="flex flex-col items-center gap-2">
          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${cT.badge} border text-xs font-bold font-mono`}>
            <Headphones className={`w-3.5 h-3.5 ${cT.badgeIcon} animate-pulse`} />
            <span>memuer-call center</span>
          </div>

          {/* Recording Notice Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-[11px] text-rose-300 font-medium shadow-sm">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span>
              {selectedLanguage === 'ar' 
                ? 'تنبيه: هذه المكالمة قد تكون مسجلة لأغراض الجودة والتدريب' 
                : 'Notice: This call may be recorded for quality purposes'}
            </span>
          </div>

          {/* Live Dispatcher Broadcast Notice Banner */}
          {config.broadcastNoticeActive && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`w-full p-2.5 rounded-2xl border text-xs font-semibold shadow-lg flex items-start gap-2.5 text-left ${
                config.broadcastNoticeType === 'emergency'
                  ? 'bg-red-500/20 border-red-500/50 text-red-200 shadow-red-500/20'
                  : config.broadcastNoticeType === 'warning'
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-200 shadow-amber-500/20'
                  : 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200 shadow-cyan-500/20'
              }`}
            >
              <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${
                config.broadcastNoticeType === 'emergency' ? 'text-red-400 animate-bounce' : 'text-amber-400 animate-pulse'
              }`} />
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wider block opacity-80">
                  {selectedLanguage === 'ar' ? 'إعلان رسمي من مركز الاتصال:' : 'Official Call Center Announcement:'}
                </span>
                <p className="text-xs leading-relaxed break-words font-medium mt-0.5">
                  {selectedLanguage === 'ar' 
                    ? (config.broadcastNoticeTextAr || config.broadcastNoticeTextEn || 'تنبيه: نعتذر عن أي تأخير نظراً لارتفاع حجم الاتصالات.')
                    : (config.broadcastNoticeTextEn || config.broadcastNoticeTextAr || 'Notice: Higher than normal call volume. Thank you for your patience.')}
                </p>
              </div>
            </motion.div>
          )}
        </div>

        {/* Profile Avatar / Call Visualizer */}
        <div className="relative mx-auto w-28 h-28 flex items-center justify-center">
          {(phase === 'greeting' || phase === 'recording_notice' || phase === 'queued' || phase === 'connected') && (
            <motion.div 
              animate={{ scale: [1, 1.25, 1], opacity: [0.3, 0.7, 0.3] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className={`absolute inset-0 rounded-full bg-gradient-to-tr ${cT.avatarGlow} blur-xl pointer-events-none`}
            />
          )}

          <div className={`w-24 h-24 rounded-full bg-gradient-to-br ${cT.avatarCircle} border-2 flex items-center justify-center text-3xl font-black shadow-xl relative z-10`}>
            <Headphones className="w-12 h-12 text-white" />
          </div>
        </div>

        <div>
          <h2 className="text-xl font-black text-white tracking-wide">
            Memuer Call Center
          </h2>
          <p className={`text-xs ${cT.subTitle} font-medium mt-1`}>
            {isAr ? 'خط دعم وإدارة الحسابات الرسمية' : 'Official Admins & Owners Support Line'}
          </p>
        </div>

        {/* PHASE STATUS MESSAGES & INTERACTIVE DIAL PAD */}
        <div className="min-h-[160px] flex flex-col items-center justify-center space-y-3">
          {phase === 'connecting' && (
            <div className="space-y-2">
              <div className={`w-6 h-6 border-2 ${cT.spinBorder} border-t-transparent rounded-full animate-spin mx-auto`} />
              <p className="text-xs text-slate-400 animate-pulse">
                {isAr ? 'جاري الاتصال بمركز الخدمة...' : 'Connecting to Call Center line...'}
              </p>
            </div>
          )}

          {/* STEP 1: LANGUAGE SELECTION (Press 1 for Arabic, Press 2 for English) */}
          {phase === 'lang_select' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3 w-full"
            >
              <div className="flex items-center justify-center gap-1.5 text-xs text-amber-300 font-bold">
                <Globe className="w-4 h-4 text-amber-400 animate-spin" />
                <span>{config.langPromptText || 'للغة العربية اضغط رقم 1, For English press 2'}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto pt-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSelectLanguage(1)}
                  className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-600/30 border-2 border-amber-500/50 hover:border-amber-400 flex flex-col items-center gap-1 cursor-pointer shadow-lg shadow-amber-500/10"
                >
                  <span className="text-2xl font-black font-mono text-amber-300">1</span>
                  <span className="text-xs font-bold text-white">العربية (Press 1)</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSelectLanguage(2)}
                  className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-600/30 border-2 border-indigo-500/50 hover:border-indigo-400 flex flex-col items-center gap-1 cursor-pointer shadow-lg shadow-indigo-500/10"
                >
                  <span className="text-2xl font-black font-mono text-indigo-300">2</span>
                  <span className="text-xs font-bold text-white">English (Press 2)</span>
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: MAIN MENU GREETING PLAYING */}
          {phase === 'greeting' && (
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-1.5 text-xs text-purple-300 font-bold">
                <Radio className="w-4 h-4 text-purple-400 animate-ping" />
                <span>
                  {selectedLanguage === 'ar' ? 'جاري استماع الرسالة الترحيبية...' : 'Playing Menu Greeting...'}
                </span>
              </div>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                {selectedLanguage === 'ar' 
                  ? 'يرجى الاستماع للرسالة ثم اختيار الخيار المطلوب' 
                  : 'Please listen to the recording then choose an option below.'}
              </p>
              <button
                onClick={() => setPhase('dialpad')}
                className="px-3 py-1 bg-white/10 hover:bg-white/20 text-[11px] text-purple-300 rounded-lg font-bold transition-colors cursor-pointer"
              >
                {selectedLanguage === 'ar' ? 'الانتقال لقائمة الأرقام مباشرة' : 'Skip to Dial Menu'}
              </button>
            </div>
          )}

          {/* STEP 2 DIAL PAD (1: Abuse, 2: App Problem) - Only shown if no option selected yet */}
          {(phase === 'dialpad' || phase === 'greeting') && selectedOption === null && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="space-y-3 w-full"
            >
              <p className="text-xs font-bold text-rose-300">
                {selectedLanguage === 'ar' 
                  ? 'اختر سبب الاتصال بالضغط على الرقم المناسب:' 
                  : 'Choose a reason by dialing option 1 or 2:'}
              </p>

              <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSelectOption(1)}
                  className="p-4 rounded-2xl bg-gradient-to-br from-rose-500/20 to-pink-600/30 border-2 border-rose-500/50 hover:border-rose-400 flex flex-col items-center gap-1.5 cursor-pointer shadow-lg shadow-rose-500/10"
                >
                  <span className="text-2xl font-black font-mono text-rose-300">1</span>
                  <span className="text-[11px] font-bold text-white text-center leading-tight">
                    {selectedLanguage === 'ar' ? 'إبلاغ عن إساءة أشخاص' : 'Abuse from People'}
                  </span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSelectOption(2)}
                  className="p-4 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/30 border-2 border-cyan-500/50 hover:border-cyan-400 flex flex-col items-center gap-1.5 cursor-pointer shadow-lg shadow-cyan-500/10"
                >
                  <span className="text-2xl font-black font-mono text-cyan-300">2</span>
                  <span className="text-[11px] font-bold text-white text-center leading-tight">
                    {selectedLanguage === 'ar' ? 'مشكلة في التطبيق' : 'App Problem'}
                  </span>
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: PRE-RINGING CHATBOT RECORDING NOTICE (SLEEK NOTIFICATION LOOK - OPTIONS NEVER RE-DISPLAYED) */}
          {phase === 'recording_notice' && (
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm mx-auto overflow-hidden rounded-3xl bg-gradient-to-b from-slate-900/95 via-indigo-950/90 to-slate-900/95 border-2 border-rose-500/40 shadow-2xl shadow-rose-500/25 backdrop-blur-2xl text-left"
            >
              {/* Notification Banner Header */}
              <div className="px-4 py-3 bg-white/5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-500 to-pink-600 flex items-center justify-center shadow-md shadow-rose-500/30">
                    <Headphones className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-[11px] font-black text-white tracking-wide flex items-center gap-1.5">
                      <span>{selectedLanguage === 'ar' ? 'مركز اتصال ميمور' : 'Memuer Call Center'}</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[9px] font-mono font-bold uppercase border border-rose-500/30">
                        {selectedLanguage === 'ar' ? 'إشعار آلي' : 'System Notice'}
                      </span>
                    </div>
                    <div className="text-[9px] text-slate-400 font-medium">
                      {selectedOption === 1 
                        ? (selectedLanguage === 'ar' ? 'القسم: إبلاغ عن إساءة أشخاص' : 'Dept: User Abuse Report')
                        : (selectedLanguage === 'ar' ? 'القسم: مشكلة في التطبيق' : 'Dept: App Issue Support')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/30 text-[10px] text-rose-300 font-mono font-bold">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  <span>REC</span>
                </div>
              </div>

              {/* Notification Body Card */}
              <div className="p-4 space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 shrink-0">
                    <ShieldCheck className="w-5 h-5 text-rose-400 animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xs font-black text-white flex items-center gap-1.5">
                      <span>{selectedLanguage === 'ar' ? 'تنبيه تسجيل المكالمة' : 'Call Recording Disclosure'}</span>
                    </h4>
                    <p className="text-xs text-rose-100/90 leading-relaxed font-medium">
                      {selectedLanguage === 'en'
                        ? (config.recordingNoticeEn || 'Please ensure that the call may be recorded for quality and training purposes.')
                        : (config.recordingNoticeAr || 'يرجى العلم بأن هذه المكالمة قد تكون مسجلة لأغراض الجودة والتدريب.')}
                    </p>
                  </div>
                </div>

                {/* Animated Audio Speech Waveform Indicator */}
                <div className="p-3 rounded-2xl bg-black/40 border border-white/5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Radio className="w-4 h-4 text-rose-400 animate-pulse" />
                    <span className="text-[11px] text-slate-200 font-semibold">
                      {selectedLanguage === 'ar' ? 'جاري بث التنبيه الصوتي التلقائي...' : 'Announcing automated voice notice...'}
                    </span>
                  </div>
                  <div className="flex items-end gap-1 h-5">
                    <span className="w-1 bg-rose-400 rounded-full animate-bounce [animation-delay:0ms] h-4" />
                    <span className="w-1 bg-pink-400 rounded-full animate-bounce [animation-delay:150ms] h-5" />
                    <span className="w-1 bg-rose-400 rounded-full animate-bounce [animation-delay:300ms] h-3" />
                    <span className="w-1 bg-pink-300 rounded-full animate-bounce [animation-delay:450ms] h-5" />
                    <span className="w-1 bg-rose-500 rounded-full animate-bounce [animation-delay:200ms] h-2" />
                  </div>
                </div>

                {/* Action button */}
                <div className="pt-1">
                  <button
                    onClick={proceedToQueue}
                    className="w-full py-2.5 bg-gradient-to-r from-rose-600 via-pink-600 to-indigo-600 hover:brightness-110 active:scale-95 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-rose-600/30 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>{selectedLanguage === 'ar' ? 'متابعة للانتظار في الطابور' : 'Continue to Queue'}</span>
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 4: QUEUED IN LINE WITH MUSIC & RECURRING BUSY NOTICES */}
          {phase === 'queued' && (
            <div className="space-y-3 w-full">
              <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 mx-auto w-fit">
                <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                <span>
                  {selectedLanguage === 'ar' ? 'قيد الانتظار في الطابور...' : 'Waiting in Queue for Admin...'}
                </span>
              </span>

              {/* Recurring Busy Announcement Toast Banner (1m, 5m, 10m, 15m, 20m...) */}
              <AnimatePresence>
                {busyAnnouncementActive && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    className="p-3 rounded-2xl bg-amber-500/25 border-2 border-amber-400/60 shadow-lg shadow-amber-500/20 text-center space-y-1"
                  >
                    <div className="flex items-center justify-center gap-1.5 text-amber-300 font-bold text-xs">
                      <AlertTriangle className="w-4 h-4 text-amber-300 animate-bounce" />
                      <span>{selectedLanguage === 'en' ? 'Call Center Live Notice' : 'تحديث من مركز الاتصال'}</span>
                    </div>
                    <p className="text-xs font-bold text-white font-sans">
                      {selectedLanguage === 'en'
                        ? (config.busyWaitTextEn || 'Our workers are busy, please wait.')
                        : (config.busyWaitTextAr || 'موظفونا مشغولون حالياً، يرجى الانتظار.')}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Sorry for Taking So Long / Long Wait Apology Notification */}
              {queueTimer >= 20 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-3 rounded-2xl bg-gradient-to-r from-indigo-900/60 to-purple-900/60 border border-indigo-400/40 text-center shadow-lg space-y-1"
                >
                  <div className="flex items-center justify-center gap-1.5 text-indigo-300 font-bold text-xs">
                    <Clock className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                    <span>{selectedLanguage === 'ar' ? 'اعتذار عن فترة الانتظار' : 'Apology for Delay'}</span>
                  </div>
                  <p className="text-[11px] font-medium text-slate-200">
                    {selectedLanguage === 'ar' 
                      ? 'نعتذر بشدة عن التأخير في الرد! ممثلو الخدمة يحاولون الرد بأسرع وقت ممكن.' 
                      : 'Sorry for taking so long! Our team is working to connect you as quickly as possible.'}
                  </p>
                </motion.div>
              )}

              <p className="text-xs text-slate-300 max-w-xs mx-auto">
                {selectedLanguage === 'ar' 
                  ? 'جاري إشعار جميع المشرفين والمالكين وتشغيل موسيقى الانتظار...' 
                  : 'Notifying active Admins & Owners. Playing waiting music...'}
              </p>

              <div className="text-lg font-mono font-bold text-cyan-300 bg-slate-900/80 px-4 py-1.5 rounded-xl border border-white/10 w-fit mx-auto">
                {Math.floor(callTimer / 60)}:{(callTimer % 60).toString().padStart(2, '0')}
              </div>
            </div>
          )}

          {/* CONNECTED WITH ADMIN VIA LIVE WEBRTC SOUND */}
          {phase === 'connected' && (
            <div className="space-y-4 w-full">
              {isOnHold ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-center space-y-3 shadow-lg shadow-amber-500/10"
                >
                  <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center mx-auto text-amber-300">
                    <Pause className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-amber-300">
                      {selectedLanguage === 'ar' ? 'المكالمة معلقة في وضع الانتظار' : 'Call Placed On Hold'}
                    </h4>
                    <p className="text-xs text-amber-200/80 mt-1">
                      {selectedLanguage === 'ar' 
                        ? 'قام المسؤول بوضع المكالمة في الانتظار مؤقتاً، يرجى البقاء على الخط...' 
                        : 'Representative has put the call on hold. Please stay on line...'}
                    </p>
                  </div>
                  
                  {/* Bouncing audio wave bars */}
                  <div className="flex items-center justify-center gap-1.5 pt-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <motion.div
                        key={i}
                        animate={{ height: ['8px', '22px', '8px'] }}
                        transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }}
                        className="w-1.5 bg-amber-400 rounded-full"
                      />
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  <div className="px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-2 mx-auto w-fit shadow-lg shadow-emerald-500/10">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                    <span>
                      {selectedLanguage === 'ar' 
                        ? `متصل صوتاً مع المسؤول: ${callRecord?.answeredByName || ''}` 
                        : `Live Connected with Admin: ${callRecord?.answeredByName || ''}`}
                    </span>
                  </div>

                  {/* Audio visualizer wave */}
                  <div className="flex items-center justify-center gap-1.5 py-1">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <motion.div
                        key={i}
                        animate={{ height: ['10px', '28px', '10px'] }}
                        transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.1 }}
                        className="w-1.5 bg-gradient-to-t from-emerald-500 to-teal-300 rounded-full"
                      />
                    ))}
                  </div>
                </motion.div>
              )}

              <div className="text-xl font-mono font-bold text-emerald-400 bg-emerald-950/50 px-5 py-1.5 rounded-2xl border border-emerald-500/30 w-fit mx-auto shadow-md">
                {Math.floor(callTimer / 60)}:{(callTimer % 60).toString().padStart(2, '0')}
              </div>
            </div>
          )}

          {phase === 'ended' && (
            <div className="space-y-2">
              <p className="text-sm font-bold text-slate-400">
                {selectedLanguage === 'ar' ? 'تم إنهاء المكالمة' : 'Call Ended'}
              </p>
            </div>
          )}

          {/* SHIFT OVER / CALL CENTER CLOSED PHASE */}
          {phase === 'shift_over' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4 w-full py-2"
            >
              <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border-2 border-rose-500/40 flex items-center justify-center text-rose-400 mx-auto shadow-lg shadow-rose-500/20">
                <Clock className="w-8 h-8 animate-pulse text-rose-400" />
              </div>

              <div className="space-y-2">
                <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[11px] font-black uppercase tracking-wider">
                  {isAr ? 'انتهت فترة العمل' : 'Shift Over / Center Closed'}
                </span>
                <p className="text-sm font-bold text-white max-w-xs mx-auto leading-relaxed pt-1">
                  {isAr 
                    ? (config.shiftOverTextAr || 'نعتذر، انتهت فترة العمل لليوم. يرجى الاتصال غداً، شكراً لاتصالكم بنا.')
                    : (config.shiftOverTextEn || 'Our shift is over, please call tomorrow. Thank you for calling us.')}
                </p>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleHangUp}
                  className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black uppercase transition-all shadow-lg shadow-rose-600/30 flex items-center gap-2 mx-auto cursor-pointer"
                >
                  <PhoneOff className="w-4 h-4" />
                  <span>{isAr ? 'إنهاء المكالمة' : 'End Call'}</span>
                </button>
              </div>
            </motion.div>
          )}
        </div>

        {/* BOTTOM CALL ACTION CONTROLS */}
        <div className="flex items-center justify-center gap-4 pt-4 border-t border-white/10">
          <button
            onClick={toggleMuteMic}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
              isMuted 
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-400' 
                : 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/20'
            }`}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            onClick={handleHangUp}
            className="p-4 rounded-full bg-red-600 hover:bg-red-500 text-white shadow-xl shadow-red-600/40 transition-all cursor-pointer scale-110"
          >
            <PhoneOff className="w-6 h-6" />
          </button>

          <button
            onClick={() => setIsSpeakerOn(!isSpeakerOn)}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
              !isSpeakerOn 
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-400' 
                : 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/20'
            }`}
          >
            {isSpeakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
