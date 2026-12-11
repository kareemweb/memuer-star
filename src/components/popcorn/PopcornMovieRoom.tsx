import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Users, MessageSquare, Sparkles, Send, Crown, Volume2, 
  VolumeX, Maximize2, ShieldCheck, Check, Share2, Copy, AlertCircle,
  Tv, Film, LogOut, Heart, Flame, Clapperboard, UserPlus, Search, 
  AlertTriangle, ExternalLink, Plus, UserX, Lock, Key
} from 'lucide-react';
import { 
  doc, onSnapshot, updateDoc, setDoc, collection, addDoc, 
  query, orderBy, arrayUnion, serverTimestamp, deleteDoc, deleteField 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { 
  PopcornRoom, PopcornMessage, UserProfile, PopcornControlRequest, 
  PopcornPlaybackState, PopcornParticipant
} from '../../types';
import { PopcornLogo } from '../PopcornLogo';
import { PopcornCustomPlayer } from './PopcornCustomPlayer';
import { PopcornLoadingScreen } from './PopcornLoadingScreen';

interface PopcornMovieRoomProps {
  roomId: string;
  currentUser: UserProfile;
  contacts?: UserProfile[];
  onExitRoom: () => void;
  isAr?: boolean;
  themeName?: string;
  isLiteMode?: boolean;
}

export function PopcornMovieRoom({
  roomId,
  currentUser,
  contacts = [],
  onExitRoom,
  isAr = false,
  themeName = 'liquidglass',
  isLiteMode = false
}: PopcornMovieRoomProps) {
  const [room, setRoom] = useState<PopcornRoom | null>(null);
  const [messages, setMessages] = useState<PopcornMessage[]>([]);
  const [newMessageText, setNewMessageText] = useState('');
  const [activeTab, setActiveTab] = useState<'chat' | 'participants'>('chat');
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [copyNotice, setCopyNotice] = useState(false);
  const [reactionOverlay, setReactionOverlay] = useState<{ id: string; user: string; type: string }[]>([]);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [showEndModal, setShowEndModal] = useState(false);
  const [isEndingParty, setIsEndingParty] = useState(false);
  const [kickConfirmUser, setKickConfirmUser] = useState<{ uid: string; name: string } | null>(null);
  const [isKickedFromRoom, setIsKickedFromRoom] = useState(false);
  const [isKicking, setIsKicking] = useState(false);
  const [inviteSearch, setInviteSearch] = useState('');
  const [invitedUids, setInvitedUids] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [roomEndedBanner, setRoomEndedBanner] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isLeader = room?.leaderId === currentUser.uid;

  // 1. Subscribe to Room document in Firestore
  useEffect(() => {
    const roomRef = doc(db, 'popcorn_rooms', roomId);
    const unsub = onSnapshot(roomRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as PopcornRoom;

        // Check if user has been kicked by the host
        if (data.kickedUserIds && data.kickedUserIds.includes(currentUser.uid)) {
          setIsKickedFromRoom(true);
          setToastMessage(isAr ? 'تم طردك من هذه الغرفة بواسطة المضيف' : 'You were kicked from this room by the host');
          setTimeout(() => {
            onExitRoom();
          }, 2000);
          return;
        }

        setRoom(data);
      } else {
        // Room closed or deleted
        setRoomEndedBanner(true);
        setTimeout(() => {
          onExitRoom();
        }, 1500);
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `popcorn_rooms/${roomId}`);
    });

    return () => unsub();
  }, [roomId, currentUser.uid]);

  // Host kick a participant
  const handleKickUser = async (targetUid: string, targetName: string) => {
    if (!isLeader) return;
    setIsKicking(true);
    try {
      const roomRef = doc(db, 'popcorn_rooms', roomId);
      await updateDoc(roomRef, {
        kickedUserIds: arrayUnion(targetUid),
        [`participants.${targetUid}`]: deleteField()
      });

      // Post system announcement in chat
      await addDoc(collection(db, 'popcorn_rooms', roomId, 'messages'), {
        roomId,
        senderId: 'system',
        senderName: 'System',
        text: isAr ? `قام المضيف بطرد ${targetName} من الغرفة` : `${targetName} was kicked from the watch party by the host`,
        createdAt: Date.now()
      });

      setKickConfirmUser(null);
      setToastMessage(isAr ? `تم طرد ${targetName} بنجاح` : `${targetName} was kicked`);
      setTimeout(() => setToastMessage(null), 2500);
    } catch (err: any) {
      console.error('Error kicking user:', err);
      setToastMessage(err.message || 'Failed to kick user');
      setTimeout(() => setToastMessage(null), 2500);
    } finally {
      setIsKicking(false);
    }
  };

  // 2. Register current user in active participants
  useEffect(() => {
    if (!roomId) return;
    const roomRef = doc(db, 'popcorn_rooms', roomId);

    const updatePresence = async () => {
      try {
        const userDisplayName = currentUser?.displayName || 'Viewer';
        await updateDoc(roomRef, {
          [`participants.${currentUser.uid}`]: {
            uid: currentUser.uid,
            displayName: userDisplayName,
            photoURL: currentUser?.photoURL || null,
            joinedAt: Date.now(),
            isHost: isLeader
          }
        });
      } catch (e) {
        console.warn('Error updating presence:', e);
      }
    };

    updatePresence();

    // Clean presence on leave
    return () => {
      updateDoc(roomRef, {
        [`participants.${currentUser.uid}`]: deleteField()
      }).catch(() => {});
    };
  }, [roomId, currentUser.uid, isLeader]);

  // 3. Subscribe to Real-time Chat Messages
  useEffect(() => {
    if (!roomId) return;
    const msgsQuery = query(
      collection(db, 'popcorn_rooms', roomId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsub = onSnapshot(msgsQuery, (snapshot) => {
      const msgs: PopcornMessage[] = [];
      snapshot.forEach(docSnap => {
        msgs.push({ id: docSnap.id, ...docSnap.data() } as PopcornMessage);
      });
      setMessages(msgs);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `popcorn_rooms/${roomId}/messages`);
    });

    return () => unsub();
  }, [roomId]);

  // Scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Start Screen Sharing
  const handleStartScreenShare = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' } as any,
        audio: true
      });

      setMediaStream(stream);

      // Notify room about screen share
      const roomRef = doc(db, 'popcorn_rooms', roomId);
      const hostName = currentUser?.displayName || 'Host';
      await updateDoc(roomRef, {
        videoSource: {
          type: 'screenshare',
          title: `${hostName}'s Live Screen`
        }
      });

      // Handle stream end
      stream.getVideoTracks()[0].onended = () => {
        setMediaStream(null);
      };
    } catch (err: any) {
      console.warn('Screen share canceled or failed:', err);
    }
  };

  // Stop Screen Share
  const handleStopScreenShare = async () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach(track => track.stop());
      setMediaStream(null);
    }
  };

  // Leader updates playback state
  const handlePlaybackChange = async (newState: Partial<PopcornPlaybackState>) => {
    if (!isLeader || !room) return;
    const roomRef = doc(db, 'popcorn_rooms', roomId);

    try {
      await updateDoc(roomRef, {
        playbackState: {
          ...room.playbackState,
          ...newState,
          updatedAt: Date.now(),
          lastActionBy: currentUser.uid,
          lastActionByName: currentUser?.displayName || 'Host'
        }
      });
    } catch (err) {
      console.error('Error updating playback state:', err);
    }
  };

  // Viewer requests control (pause or rewind)
  const handleRequestControl = async (type: 'pause' | 'rewind_10' | 'rewind_30' | 'play') => {
    if (!room) return;
    const roomRef = doc(db, 'popcorn_rooms', roomId);
    const requesterName = currentUser?.displayName || 'Viewer';

    const newRequest: PopcornControlRequest = {
      id: `req_${Date.now()}`,
      userId: currentUser.uid,
      userName: requesterName,
      userPhoto: currentUser?.photoURL || null,
      type,
      createdAt: Date.now(),
      status: 'pending'
    };

    try {
      await updateDoc(roomRef, {
        pendingRequests: arrayUnion(newRequest)
      });

      // Post system announcement in chat
      await addDoc(collection(db, 'popcorn_rooms', roomId, 'messages'), {
        roomId,
        senderId: 'system',
        senderName: 'Popcorn Cinema',
        senderPhoto: null,
        text: type === 'pause' 
          ? (isAr ? `طلب ${requesterName} إيقاف الفيلم مؤقتاً` : `${requesterName} requested to pause the movie`)
          : (isAr ? `طلب ${requesterName} ترجيع الفيلم 10 ثوانٍ` : `${requesterName} requested to rewind 10 seconds`),
        createdAt: Date.now()
      });
    } catch (err) {
      console.error('Error submitting control request:', err);
    }
  };

  // Leader responds to control request
  const handleResolveRequest = async (request: PopcornControlRequest, approve: boolean) => {
    if (!isLeader || !room) return;
    const roomRef = doc(db, 'popcorn_rooms', roomId);
    const hostName = currentUser?.displayName || 'Host';

    const remainingRequests = (room.pendingRequests || []).filter(r => r.id !== request.id);

    try {
      if (approve) {
        if (request.type === 'pause') {
          await updateDoc(roomRef, {
            pendingRequests: remainingRequests,
            'playbackState.isPlaying': false,
            'playbackState.updatedAt': Date.now(),
            'playbackState.lastActionBy': currentUser.uid,
            'playbackState.lastActionByName': `Approved by ${hostName}`
          });
        } else if (request.type === 'rewind_10' || request.type === 'rewind_30') {
          const secondsToRewind = request.type === 'rewind_30' ? 30 : 10;
          const newTime = Math.max(0, room.playbackState.currentTime - secondsToRewind);
          await updateDoc(roomRef, {
            pendingRequests: remainingRequests,
            'playbackState.currentTime': newTime,
            'playbackState.updatedAt': Date.now()
          });
        } else if (request.type === 'play') {
          await updateDoc(roomRef, {
            pendingRequests: remainingRequests,
            'playbackState.isPlaying': true,
            'playbackState.updatedAt': Date.now()
          });
        }
      } else {
        await updateDoc(roomRef, {
          pendingRequests: remainingRequests
        });
      }
    } catch (err) {
      console.error('Error resolving request:', err);
    }
  };

  // Send Chat Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim() || !room) return;

    const text = newMessageText.trim();
    setNewMessageText('');
    const senderName = currentUser?.displayName || 'Viewer';

    try {
      await addDoc(collection(db, 'popcorn_rooms', roomId, 'messages'), {
        roomId,
        senderId: currentUser.uid,
        senderName,
        senderPhoto: currentUser?.photoURL || null,
        text,
        videoTimestamp: room.playbackState?.currentTime || 0,
        createdAt: Date.now(),
        isHost: isLeader
      });
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  // Trigger floating reaction
  const handleSendReaction = async (type: 'popcorn' | 'applause' | 'hype' | 'heart' | 'flame') => {
    if (!room) return;
    const roomRef = doc(db, 'popcorn_rooms', roomId);
    const reactorName = currentUser?.displayName || 'Viewer';

    const reactionId = `r_${Date.now()}_${Math.random()}`;
    setReactionOverlay(prev => [...prev, { id: reactionId, user: reactorName, type }]);
    setTimeout(() => {
      setReactionOverlay(prev => prev.filter(r => r.id !== reactionId));
    }, 3000);

    try {
      await updateDoc(roomRef, {
        [`participants.${currentUser.uid}.reaction`]: {
          type,
          timestamp: Date.now()
        }
      });
    } catch (e) {}
  };

  // Copy share invite link with 5-digit PIN
  const copyInviteLink = () => {
    const base = `${window.location.origin}/popcorn?room=${encodeURIComponent(roomId)}`;
    const inviteUrl = room?.roomCode ? `${base}&code=${room.roomCode}` : base;
    const pinText = room?.roomCode ? (isAr ? `\nرمز الدخول السري (5 أرقام): ${room.roomCode}` : `\n5-Digit Room PIN: ${room.roomCode}`) : '';
    const fullText = isAr 
      ? `انضم معي لمشاهدة فيلم "${room?.name || 'Popcorn'}":${pinText}\n${inviteUrl}`
      : `Join my Popcorn watch party "${room?.name || 'Movie'}":${pinText}\n${inviteUrl}`;
    navigator.clipboard.writeText(fullText);
    setCopyNotice(true);
    setToastMessage(isAr ? 'تم نسخ رابط وتفاصيل الغرفة بنجاح!' : 'Room invite & PIN copied to clipboard!');
    setTimeout(() => {
      setCopyNotice(false);
      setToastMessage(null);
    }, 2500);
  };

  // Native share / Web Share API
  const handleShareNative = async () => {
    const base = `${window.location.origin}/popcorn?room=${encodeURIComponent(roomId)}`;
    const inviteUrl = room?.roomCode ? `${base}&code=${room.roomCode}` : base;
    const pinText = room?.roomCode ? (isAr ? ` (رمز الدخول: ${room.roomCode})` : ` (PIN: ${room.roomCode})`) : '';
    if (navigator.share) {
      try {
        await navigator.share({
          title: room?.name || 'Popcorn Movie Room',
          text: (isAr ? `انضم معي لمشاهدة فيلم في غرفة Popcorn السينمائية!` : `Join my movie watch party on Popcorn Cinema!`) + pinText,
          url: inviteUrl
        });
      } catch (err) {
        copyInviteLink();
      }
    } else {
      copyInviteLink();
    }
  };

  // Invite a specific contact/friend directly to this room
  const handleInviteFriend = async (contact: UserProfile) => {
    if (!room) return;
    try {
      const roomRef = doc(db, 'popcorn_rooms', roomId);
      // Ensure they are in allowedParticipants if room is private
      await updateDoc(roomRef, {
        allowedParticipants: arrayUnion(contact.uid)
      });

      // Post announcement in room chat
      const hostName = currentUser?.displayName || 'Host';
      const friendName = contact.displayName || 'Friend';
      await addDoc(collection(db, 'popcorn_rooms', roomId, 'messages'), {
        roomId,
        senderId: 'system',
        senderName: 'Popcorn Cinema',
        senderPhoto: null,
        text: isAr ? `🍿 قام ${hostName} بدعوة ${friendName} لحضور سهرة الفيلم!` : `🍿 ${hostName} invited ${friendName} to join the watch party!`,
        createdAt: Date.now()
      });

      setInvitedUids(prev => [...prev, contact.uid]);
      setToastMessage(isAr ? `تمت دعوة ${friendName} بنجاح!` : `Invited ${friendName}!`);
      setTimeout(() => setToastMessage(null), 3000);
    } catch (e) {
      console.error('Error inviting friend:', e);
    }
  };

  // Leave room or open End Party modal if leader
  const handleLeaveOrClose = () => {
    if (isLeader) {
      setShowEndModal(true);
    } else {
      onExitRoom();
    }
  };

  // Confirmed End Party by Leader (Closes & Deletes room)
  const handleConfirmEndParty = async () => {
    setIsEndingParty(true);
    try {
      await deleteDoc(doc(db, 'popcorn_rooms', roomId));
      onExitRoom();
    } catch (err: any) {
      console.error('Error ending party:', err);
      onExitRoom();
    } finally {
      setIsEndingParty(false);
      setShowEndModal(false);
    }
  };

  if (!room) {
    return (
      <PopcornLoadingScreen 
        isAr={isAr} 
        themeName={themeName}
        isLiteMode={isLiteMode}
        message={isAr ? 'جاري الدخول لغرفة السينما ومزامنة البث...' : 'Entering Popcorn Cinema & synchronizing playback...'} 
      />
    );
  }

  const participantsList: PopcornParticipant[] = Object.values(room.participants || {})
    .filter((p): p is PopcornParticipant => Boolean(p && typeof p === 'object' && ('uid' in (p as any))));
  const pendingRequests = room.pendingRequests || [];

  return (
    <div className="fixed inset-0 z-[140] bg-[#07020d] text-white flex flex-col overflow-hidden select-none font-sans">
      {/* Ambient Theater Backlight */}
      {room.hangoutMode && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute -top-32 -left-32 w-96 h-96 bg-purple-600/15 rounded-full blur-[120px]" />
          <div className="absolute top-1/4 -right-32 w-96 h-96 bg-amber-500/15 rounded-full blur-[140px]" />
          <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-purple-900/20 rounded-full blur-[150px]" />
        </div>
      )}

      {/* Floating Reactions Overlay */}
      <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
        {reactionOverlay.map(r => (
          <div 
            key={r.id}
            className="absolute bottom-24 right-1/4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-950/80 border border-amber-400/50 text-amber-300 text-xs font-bold animate-bounce shadow-2xl backdrop-blur-md"
          >
            <span>{r.user}:</span>
            <span className="text-base uppercase tracking-wider">{r.type}</span>
          </div>
        ))}
      </div>

      {/* ======================================================== */}
      {/* 1. TOP ROOM HEADER (Cinema Bar)                          */}
      {/* ======================================================== */}
      <header className="relative z-20 h-13 sm:h-16 px-2.5 sm:px-6 bg-gradient-to-b from-black via-zinc-950/90 to-transparent border-b border-amber-500/20 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <PopcornLogo size={28} variant="image" className="shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h2 className="text-xs sm:text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 truncate max-w-[110px] xs:max-w-[160px] sm:max-w-xs">
                {room.name}
              </h2>
              {/* Yellow glow v4.5 badge */}
              <span className="px-1.5 sm:px-2 py-0.2 sm:py-0.5 rounded-full bg-yellow-400/20 border border-yellow-400/70 text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-yellow-300 shadow-[0_0_10px_rgba(250,204,21,0.7)] animate-pulse select-none shrink-0">
                v4.5
              </span>
              {isLeader && (
                <span className="hidden xs:inline-flex px-1.5 py-0.2 sm:px-2 sm:py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-[8px] sm:text-[9px] font-black text-amber-300 uppercase tracking-wider shrink-0">
                  {isAr ? 'القائد' : 'Host'}
                </span>
              )}
              {room.isPrivate && (
                <span className="px-1.5 py-0.2 sm:px-2 sm:py-0.5 rounded-full bg-amber-500/20 border border-amber-400 text-[8px] sm:text-[9px] font-mono font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1 shadow-xs shrink-0">
                  <Lock className="w-2.5 h-2.5 text-amber-400" />
                  <span className="hidden xs:inline">{isAr ? 'خاصة' : 'Private'}</span>
                  {room.roomCode && <span className="font-mono text-yellow-300">• {room.roomCode}</span>}
                </span>
              )}
            </div>
            <p className="text-[9px] sm:text-[10px] text-zinc-400 hidden xs:flex items-center gap-1.5 truncate">
              <span>{isAr ? 'بإشراف:' : 'Host:'}</span>
              <span className="text-amber-300 font-bold truncate max-w-[70px] sm:max-w-none">{room.leaderName || 'Host'}</span>
              <span>•</span>
              <span className="text-purple-300">{participantsList.length} {isAr ? 'مشاهد' : 'viewers'}</span>
            </p>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Screen Share Toggle (Leader only) */}
          {isLeader && (
            <button
              onClick={mediaStream ? handleStopScreenShare : handleStartScreenShare}
              className={`p-1.5 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md ${
                mediaStream 
                  ? 'bg-rose-600 hover:bg-rose-500 text-white border border-rose-400' 
                  : 'bg-purple-900/60 hover:bg-purple-800 text-purple-200 border border-purple-500/30'
              }`}
              title={isAr ? 'مشاركة شاشة من نتفلكس أو المتصفح' : 'Stream screen (Netflix, etc)'}
            >
              <Tv className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {mediaStream ? (isAr ? 'إيقاف بث الشاشة' : 'Stop Share') : (isAr ? 'بث الشاشة' : 'Share Screen')}
              </span>
            </button>
          )}

          {/* Share & Invite Friends Button (If private, ONLY the host can share) */}
          {(!room.isPrivate || isLeader) && (
            <button
              onClick={() => setIsShareModalOpen(true)}
              className="p-1.5 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-400/40 text-amber-300 hover:text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
              title={isAr ? 'دعوة ومشاركة مع الأصدقاء' : 'Share & Invite Friends'}
            >
              <Share2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">{isAr ? 'دعوة أصدقائي' : 'Invite Friends'}</span>
            </button>
          )}

          {/* Chat Toggle Button (Mobile / Desktop) */}
          <button
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              isChatOpen 
                ? 'bg-purple-600/30 border-purple-400 text-amber-300' 
                : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
            }`}
            title={isAr ? 'المحادثة' : 'Toggle Chat'}
          >
            <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Exit / End Room Button */}
          <button
            onClick={handleLeaveOrClose}
            className="p-1.5 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-rose-600/25 hover:bg-rose-600/45 text-rose-300 border border-rose-500/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
            title={isLeader ? (isAr ? 'إنهاء الغرفة للجميع' : 'End Watch Party') : (isAr ? 'مغادرة الغرفة' : 'Leave Room')}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isLeader ? (isAr ? 'إنهاء السينما' : 'End Party') : (isAr ? 'مغادرة' : 'Leave')}</span>
          </button>
        </div>
      </header>

      {/* ======================================================== */}
      {/* 2. LEADER REQUEST PROMPT BANNER (Host Only)               */}
      {/* ======================================================== */}
      {isLeader && pendingRequests.length > 0 && (
        <div className="relative z-30 bg-gradient-to-r from-purple-900/90 via-amber-950/90 to-purple-950/90 border-b border-amber-500/40 px-3 py-2 flex items-center justify-between text-xs backdrop-blur-md animate-fade-in shadow-xl">
          <div className="flex items-center gap-1.5 sm:gap-2 text-amber-300 font-bold text-[11px] sm:text-xs min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
            <span className="truncate">
              {isAr ? `طلب من ${pendingRequests[0].userName}:` : `Request: ${pendingRequests[0].userName}`}
            </span>
            <span className="text-white font-normal underline truncate">
              {pendingRequests[0].type === 'pause' 
                ? (isAr ? 'إيقاف' : 'Pause') 
                : (isAr ? 'ترجيع 10ث' : 'Rewind 10s')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => handleResolveRequest(pendingRequests[0], true)}
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black text-[10px] sm:text-xs transition-colors cursor-pointer"
            >
              {isAr ? 'قبول' : 'Approve'}
            </button>
            <button
              onClick={() => handleResolveRequest(pendingRequests[0], false)}
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-300 text-[10px] sm:text-xs transition-colors cursor-pointer"
            >
              {isAr ? 'تجاهل' : 'Dismiss'}
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. MAIN CINEMA STAGE & CHAT LAYOUT                        */}
      {/* ======================================================== */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative z-10 overflow-hidden">
        {/* Left / Center: Video Player & Hangout Stage */}
        <div className="flex-1 flex flex-col min-h-0 p-1.5 sm:p-4 overflow-y-auto custom-scrollbar">
          {/* Custom Bespoke Player */}
          <div className="w-full flex-1 flex items-center justify-center min-h-[190px] sm:min-h-[220px]">
            <PopcornCustomPlayer
              videoSource={room.videoSource}
              mediaStream={mediaStream}
              isLeader={isLeader}
              leaderName={room.leaderName}
              playbackState={room.playbackState}
              hangoutMode={room.hangoutMode}
              onPlaybackChange={handlePlaybackChange}
              onRequestControl={handleRequestControl}
              isAr={isAr}
              themeName={themeName}
            />
          </div>

          {/* ======================================================== */}
          {/* 4. MOVIE HANGOUT BAR: Participants & Clean Reactions    */}
          {/* ======================================================== */}
          <div className={`mt-2 sm:mt-3 p-2 sm:p-3 rounded-xl sm:rounded-2xl flex flex-wrap items-center justify-between gap-2 shrink-0 ${
            themeName === 'liquidglass'
              ? 'liquid-glass-lens liquid-glass-panel border border-cyan-400/25'
              : 'bg-zinc-950/80 border border-purple-500/20 backdrop-blur-md'
          }`}>
            {/* Viewers Avatars & Names */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1 shrink-0">
                <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>{participantsList.length}</span>
              </span>

              <div className="flex items-center -space-x-1.5 sm:-space-x-2">
                {participantsList.map((p, idx) => {
                  if (!p) return null;
                  const viewerName = p.displayName || 'Viewer';
                  return (
                    <div 
                      key={p.uid || idx}
                      className="relative group cursor-pointer"
                      title={viewerName}
                    >
                      <img 
                        src={p.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.uid || idx}`} 
                        alt={viewerName}
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border-2 border-purple-900 group-hover:scale-110 transition-transform"
                      />
                      {p.isHost && (
                        <span className="absolute -top-1 -right-1 w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-amber-400 text-black flex items-center justify-center shadow-xs">
                          <Crown className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-black" />
                        </span>
                      )}
                      {/* Host can kick user from bar */}
                      {isLeader && !p.isHost && p.uid !== currentUser.uid && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setKickConfirmUser({ uid: p.uid, name: viewerName });
                          }}
                          className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md z-10 cursor-pointer"
                          title={isAr ? `طرد ${viewerName} من الغرفة` : `Kick ${viewerName} from room`}
                        >
                          <UserX className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Clean Watch Reactions (Compact for mobile) */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider hidden md:inline mr-1">
                {isAr ? 'تفاعل:' : 'React:'}
              </span>
              <button
                onClick={() => handleSendReaction('popcorn')}
                className="px-2 sm:px-2.5 py-1 rounded-lg sm:rounded-xl bg-white/5 hover:bg-amber-500/20 border border-white/10 hover:border-amber-400/50 text-xs font-bold transition-all cursor-pointer flex items-center gap-1 text-amber-300"
                title="Popcorn"
              >
                <PopcornLogo size={13} variant="vector" showGlow={false} />
                <span className="hidden xs:inline text-[10px] font-mono">Popcorn</span>
              </button>

              <button
                onClick={() => handleSendReaction('applause')}
                className="px-2 sm:px-2.5 py-1 rounded-lg sm:rounded-xl bg-white/5 hover:bg-purple-500/20 border border-white/10 hover:border-purple-400/50 text-xs font-bold transition-all cursor-pointer flex items-center gap-1 text-purple-200"
                title="Applause"
              >
                <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-purple-300" />
                <span className="hidden xs:inline text-[10px] font-mono">Clap</span>
              </button>

              <button
                onClick={() => handleSendReaction('hype')}
                className="px-2 sm:px-2.5 py-1 rounded-lg sm:rounded-xl bg-white/5 hover:bg-yellow-500/20 border border-white/10 hover:border-yellow-400/50 text-xs font-bold transition-all cursor-pointer flex items-center gap-1 text-yellow-300"
                title="Hype"
              >
                <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-yellow-400" />
                <span className="hidden xs:inline text-[10px] font-mono">Hype</span>
              </button>

              <button
                onClick={() => handleSendReaction('heart')}
                className="px-2 py-1 rounded-lg sm:rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/50 text-xs font-bold transition-all cursor-pointer flex items-center gap-1 text-rose-300"
                title="Love"
              >
                <Heart className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-400 fill-rose-400" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: In-Movie Real-time Chat & Participants Drawer */}
        {isChatOpen && (
          <div className="w-full lg:w-80 h-56 sm:h-72 lg:h-auto border-t lg:border-t-0 lg:border-l border-amber-500/20 bg-zinc-950/95 flex flex-col shrink-0 relative z-20 backdrop-blur-xl">
            {/* Drawer Tabs Header */}
            <div className="border-b border-white/10 flex items-center justify-between px-2 pt-1 sm:pt-1.5 shrink-0">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                    activeTab === 'chat'
                      ? 'border-amber-400 text-amber-300'
                      : 'border-transparent text-zinc-400 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{isAr ? 'شات مباشر' : 'Live Chat'}</span>
                </button>

                <button
                  onClick={() => setActiveTab('participants')}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                    activeTab === 'participants'
                      ? 'border-amber-400 text-amber-300'
                      : 'border-transparent text-zinc-400 hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>{isAr ? 'المشاهدين' : 'Viewers'}</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-400/20 text-amber-300 text-[9px] sm:text-[10px] font-mono">
                    {participantsList.length}
                  </span>
                </button>
              </div>

              <button 
                onClick={() => setIsChatOpen(false)}
                className="text-zinc-500 hover:text-white p-1 sm:p-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* TAB 1: Chat Messages List & Input */}
            {activeTab === 'chat' && (
              <>
                <div className="flex-1 p-3 space-y-2.5 overflow-y-auto custom-scrollbar text-xs">
                  {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 space-y-2 p-4">
                      <Clapperboard className="w-8 h-8 opacity-30 text-amber-400" />
                      <p className="text-[11px] font-medium">
                        {isAr ? 'ابدأ بالدردشة والتعليق على أحداث الفيلم الآن!' : 'Chat and react with everyone during the movie!'}
                      </p>
                    </div>
                  )}

                  {messages.map(m => {
                    const isMe = m.senderId === currentUser.uid;
                    const isSystem = m.senderId === 'system';

                    if (isSystem) {
                      return (
                        <div key={m.id} className="py-1 px-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-center text-[10px] text-amber-300 font-bold">
                          {m.text}
                        </div>
                      );
                    }

                    return (
                      <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center gap-1.5 text-[9px] text-zinc-400 mb-0.5">
                          <span className="font-bold text-zinc-300">{m.senderName}</span>
                          {m.isHost && <Crown className="w-2.5 h-2.5 text-amber-400 inline" />}
                          {m.videoTimestamp !== undefined && (
                            <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-purple-900/60 text-purple-200">
                              {Math.floor(m.videoTimestamp / 60)}:{(m.videoTimestamp % 60).toFixed(0).padStart(2, '0')}
                            </span>
                          )}
                        </div>
                        <div className={`p-2.5 rounded-2xl max-w-[85%] break-words text-xs ${
                          isMe 
                            ? 'bg-gradient-to-r from-purple-700 to-amber-600 text-white rounded-tr-xs shadow-md' 
                            : 'bg-white/10 text-zinc-100 rounded-tl-xs border border-white/5'
                        }`}>
                          {m.text}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Chat Input Form */}
                <form onSubmit={handleSendMessage} className="p-2.5 border-t border-white/10 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newMessageText}
                    onChange={(e) => setNewMessageText(e.target.value)}
                    placeholder={isAr ? 'اكتب تعليقاً على المشهد...' : 'Comment on this scene...'}
                    className="flex-1 px-3 py-2 rounded-xl bg-white/5 border border-purple-500/30 focus:border-amber-400 text-white placeholder-zinc-500 text-xs outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!newMessageText.trim()}
                    className="p-2 rounded-xl bg-gradient-to-r from-purple-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-black font-black transition-all disabled:opacity-30 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 fill-black" />
                  </button>
                </form>
              </>
            )}

            {/* TAB 2: Participants List with Host Kick Action */}
            {activeTab === 'participants' && (
              <div className="flex-1 p-3 space-y-2.5 overflow-y-auto custom-scrollbar text-xs">
                <div className="flex items-center justify-between text-[11px] text-zinc-400 pb-1.5 border-b border-white/10">
                  <span className="font-bold text-zinc-300">
                    {isAr ? 'المشاهدون المتواجدون' : 'Current Viewers'} ({participantsList.length})
                  </span>
                  {isLeader && (
                    <span className="text-[10px] text-amber-400 font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>{isAr ? 'لديك صلاحية الطرد' : 'Host Control: Kick'}</span>
                    </span>
                  )}
                </div>

                {participantsList.map(p => {
                  const isHost = p.isHost;
                  const isMe = p.uid === currentUser.uid;
                  const pName = p.displayName || 'Viewer';

                  return (
                    <div
                      key={p.uid}
                      className="p-2.5 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={p.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.uid}`}
                          alt={pName}
                          className="w-8 h-8 rounded-full object-cover border border-purple-500/40 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-white truncate max-w-[110px]">{pName}</span>
                            {isHost && (
                              <span className="flex items-center gap-0.5 px-1.5 py-0.2 rounded-md bg-amber-500/20 text-amber-300 text-[9px] font-bold">
                                <Crown className="w-2.5 h-2.5 text-amber-400" />
                                <span>{isAr ? 'المضيف' : 'Host'}</span>
                              </span>
                            )}
                            {isMe && (
                              <span className="text-[9px] text-zinc-400 font-mono">({isAr ? 'أنت' : 'You'})</span>
                            )}
                          </div>
                          <span className="text-[10px] text-zinc-500">
                            {isHost ? (isAr ? 'قائد البث' : 'Room Leader') : (isAr ? 'مشاهد متزامن' : 'Sync Viewer')}
                          </span>
                        </div>
                      </div>

                      {/* Kick button for Host */}
                      {isLeader && !isMe && (
                        <button
                          onClick={() => setKickConfirmUser({ uid: p.uid, name: pName })}
                          className="px-2.5 py-1 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 hover:text-white border border-rose-500/30 text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                          title={isAr ? `طرد ${pName} من الغرفة` : `Kick ${pName} from room`}
                        >
                          <UserX className="w-3 h-3" />
                          <span>{isAr ? 'طرد' : 'Kick'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[200] px-4 py-2.5 rounded-2xl bg-zinc-950/95 border border-amber-500/50 text-amber-300 font-bold text-xs shadow-2xl flex items-center gap-2 backdrop-blur-md animate-fade-in pointer-events-none">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Room Ended Full Screen Notice */}
      {roomEndedBanner && (
        <div className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center select-none">
          <div className="w-16 h-16 rounded-3xl bg-purple-950/80 border border-purple-500/40 flex items-center justify-center mb-4">
            <PopcornLogo size={42} variant="vector" />
          </div>
          <h3 className="text-lg font-black text-white mb-2">
            {isAr ? 'تم إنهاء سهرة الفيلم' : 'Watch Party Ended'}
          </h3>
          <p className="text-xs text-zinc-400 max-w-sm mb-5">
            {isAr ? 'قام القائد بإنهاء الغرفة وإغلاق البث. جاري إعادتك لردهة السينما...' : 'The host has closed this watch party. Returning to cinema lobby...'}
          </p>
          <button
            onClick={onExitRoom}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-amber-500 text-black font-black text-xs uppercase tracking-wider cursor-pointer shadow-lg"
          >
            {isAr ? 'العودة للردهة' : 'Back to Lobby'}
          </button>
        </div>
      )}

      {/* End Watch Party Confirmation Modal (Host) */}
      {showEndModal && (
        <div className="fixed inset-0 z-[190] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
          <div className="w-full max-w-md bg-gradient-to-b from-[#180824] to-[#0c0314] border border-rose-500/40 rounded-3xl p-6 text-white shadow-2xl relative space-y-5 animate-scale-up">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-rose-400" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">
                  {isAr ? 'إنهاء جلسة السينما للجميع؟' : 'End Watch Party for Everyone?'}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  {isAr ? 'أنت قائد هذه الغرفة' : 'You are the host of this party'}
                </p>
              </div>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              {isAr 
                ? 'إنهاء الجلسة سيؤدي إلى إغلاق الغرفة نهائياً، وإيقاف البث المتزامن لجميع المشاهدين، وإعادتهم إلى ردهة السينما.' 
                : 'Closing this room will permanently end the watch party, stop playback for all viewers, and return everyone to the cinema lobby.'}
            </p>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                onClick={handleConfirmEndParty}
                disabled={isEndingParty}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2"
              >
                {isEndingParty ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <LogOut className="w-4 h-4" />
                )}
                <span>{isAr ? 'نعم، إنهاء الغرفة للجميع' : 'End Watch Party'}</span>
              </button>

              <button
                onClick={() => {
                  setShowEndModal(false);
                  onExitRoom();
                }}
                className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs transition-colors cursor-pointer"
              >
                {isAr ? 'مغادرة فقط' : 'Just Leave'}
              </button>

              <button
                onClick={() => setShowEndModal(false)}
                className="py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs transition-colors cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share & Invite Friends Modal */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-[190] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 select-none">
          <div className="w-full max-w-sm sm:max-w-lg bg-gradient-to-b from-[#19092c] to-[#0c0317] border border-amber-500/30 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white shadow-2xl relative space-y-4 sm:space-y-5 animate-scale-up max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-2.5 sm:pb-3 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2 sm:gap-2.5">
                <PopcornLogo size={30} variant="image" />
                <div>
                  <h3 className="text-sm sm:text-base font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500">
                    {isAr ? 'مشاركة ودعوة الأصدقاء' : 'Share & Invite Friends'}
                  </h3>
                  <p className="text-[10px] sm:text-[11px] text-zinc-400 truncate max-w-[200px] sm:max-w-xs">
                    {room.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsShareModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            {/* Room Invite Link & Code Card */}
            <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white/5 border border-purple-500/20 space-y-2.5 sm:space-y-3 shrink-0">
              {room.roomCode ? (
                <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-gradient-to-r from-amber-500/10 via-purple-900/20 to-amber-500/10 border-2 border-amber-400/50 text-center space-y-1.5 sm:space-y-2">
                  <div className="flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-black uppercase tracking-wider text-amber-300">
                    <Key className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isAr ? 'رمز الغرفة الخاص (5 أرقام فقط):' : 'Private Room Code (5 Digits Only):'}</span>
                  </div>
                  <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                    {room.roomCode.split('').map((digit, i) => (
                      <span key={i} className="w-8 h-10 sm:w-9 sm:h-11 rounded-lg sm:rounded-xl bg-zinc-950 border-2 border-yellow-400/80 text-yellow-300 font-mono text-xl sm:text-2xl font-black flex items-center justify-center shadow-[0_0_12px_rgba(250,204,21,0.35)] select-all">
                        {digit}
                      </span>
                    ))}
                  </div>
                  <p className="text-[9px] sm:text-[10px] text-zinc-400">
                    {isAr ? 'يمكن لأصدقائك إدخال هذا الرمز في ردهة Popcorn للانضمام فوراً' : 'Share this 5-digit PIN with friends to join from the Popcorn Lobby'}
                  </p>
                </div>
              ) : (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400 font-bold">{isAr ? 'معرف الغرفة:' : 'Room Code:'}</span>
                  <span className="font-mono text-amber-300 font-black tracking-wider bg-black/50 px-2 py-0.5 rounded-lg border border-white/10">
                    {roomId}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-1.5 sm:gap-2">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/popcorn?room=${encodeURIComponent(roomId)}${room.roomCode ? `&code=${room.roomCode}` : ''}`}
                  className="flex-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-black/50 border border-white/10 text-[10px] sm:text-xs text-zinc-300 font-mono outline-none truncate"
                />
                <button
                  onClick={copyInviteLink}
                  className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-md shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copyNotice ? (isAr ? 'تم!' : 'Copied!') : (isAr ? 'نسخ' : 'Copy')}</span>
                </button>
              </div>

              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  onClick={handleShareNative}
                  className="w-full py-2 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 text-purple-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مشاركة عبر التطبيقات (واتساب، تيليجرام...)' : 'Share via Apps (WhatsApp, etc.)'}</span>
                </button>
              )}
            </div>

            {/* Direct Friends List */}
            <div className="flex-1 flex flex-col min-h-0 space-y-2">
              <div className="flex items-center justify-between shrink-0">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'دعوة مباشرة من جهات الاتصال' : 'Invite from Contacts'}</span>
                </span>
                <span className="text-[10px] text-zinc-500">
                  {contacts.length} {isAr ? 'أصدقاء' : 'friends'}
                </span>
              </div>

              {/* Contact Search */}
              <div className="relative shrink-0">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={inviteSearch}
                  onChange={(e) => setInviteSearch(e.target.value)}
                  placeholder={isAr ? 'بحث عن صديق...' : 'Search friends to invite...'}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-zinc-500 outline-none"
                />
              </div>

              {/* Friends Scroll Area */}
              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1.5 pr-1">
                {contacts
                  .filter(c => Boolean(c && c.uid && c.uid !== currentUser.uid))
                  .filter(c => {
                    const name = (c.displayName || '').toLowerCase();
                    const email = (c.email || '').toLowerCase();
                    const s = inviteSearch.toLowerCase();
                    return name.includes(s) || email.includes(s);
                  })
                  .map(c => {
                    const isInvited = invitedUids.includes(c.uid) || (room.allowedParticipants && room.allowedParticipants.includes(c.uid));
                    const isAlreadyIn = Boolean(room.participants && room.participants[c.uid]);

                    return (
                      <div
                        key={c.uid}
                        className="p-2.5 rounded-2xl bg-white/5 border border-white/5 hover:border-amber-400/30 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={c.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.uid}`}
                            alt={c.displayName || 'Friend'}
                            className="w-8 h-8 rounded-full object-cover border border-purple-500/40 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {c.displayName || 'Friend'}
                            </p>
                            <p className="text-[10px] text-zinc-400 truncate">
                              {c.email || (isAlreadyIn ? (isAr ? 'يشاهد الآن' : 'Watching now') : '')}
                            </p>
                          </div>
                        </div>

                        {isAlreadyIn ? (
                          <span className="px-2.5 py-1 rounded-xl bg-purple-950/60 text-purple-300 text-[10px] font-bold shrink-0">
                            {isAr ? 'في الغرفة' : 'In Room'}
                          </span>
                        ) : isInvited ? (
                          <span className="px-2.5 py-1 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold flex items-center gap-1 shrink-0">
                            <Check className="w-3 h-3" />
                            <span>{isAr ? 'تمت الدعوة' : 'Invited'}</span>
                          </span>
                        ) : (
                          <button
                            onClick={() => handleInviteFriend(c)}
                            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-black font-black text-xs transition-all cursor-pointer shadow-sm active:scale-95 shrink-0 flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3 stroke-[3]" />
                            <span>{isAr ? 'دعوة' : 'Invite'}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}

                {contacts.length === 0 && (
                  <div className="p-6 text-center text-zinc-500 text-xs">
                    {isAr ? 'لا توجد جهات اتصال بعد. شارك الرابط مباشرة أعلاه!' : 'No contacts found yet. Share the party link directly above!'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Kick User Confirmation Modal (Host) */}
      {kickConfirmUser && (
        <div className="fixed inset-0 z-[220] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
          <div className="w-full max-w-sm bg-gradient-to-b from-[#240714] to-[#0d0208] border border-rose-500/50 rounded-3xl p-6 text-white shadow-2xl relative space-y-4 animate-scale-up">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0">
                <UserX className="w-6 h-6 text-rose-400" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">
                  {isAr ? `طرد ${kickConfirmUser.name}؟` : `Kick ${kickConfirmUser.name}?`}
                </h3>
                <p className="text-[11px] text-rose-300">
                  {isAr ? 'صلاحية المضيف' : 'Host Control'}
                </p>
              </div>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              {isAr 
                ? `هل أنت متأكد من رغبتك في طرد "${kickConfirmUser.name}" من غرفة السينما؟ سيتم إخراجه فوراً ومنعه من الدخول مجدداً.`
                : `Are you sure you want to kick "${kickConfirmUser.name}" from this watch party? They will be immediately removed and blocked from rejoining.`}
            </p>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => handleKickUser(kickConfirmUser.uid, kickConfirmUser.name)}
                disabled={isKicking}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg flex items-center justify-center gap-1.5"
              >
                {isKicking ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <UserX className="w-3.5 h-3.5" />
                )}
                <span>{isAr ? 'تأكيد الطرد' : 'Confirm Kick'}</span>
              </button>

              <button
                onClick={() => setKickConfirmUser(null)}
                className="py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs transition-colors cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Kicked from Room Full Screen Notice */}
      {isKickedFromRoom && (
        <div className="fixed inset-0 z-[230] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center select-none animate-fade-in">
          <div className="w-16 h-16 rounded-3xl bg-rose-950/80 border border-rose-500/50 flex items-center justify-center mb-4 shadow-[0_0_25px_rgba(244,63,94,0.3)]">
            <UserX className="w-8 h-8 text-rose-400" />
          </div>
          <h3 className="text-xl font-black text-rose-400 mb-2">
            {isAr ? 'تم طردك من الغرفة' : 'You Were Kicked from the Room'}
          </h3>
          <p className="text-xs text-zinc-300 max-w-sm mb-6 leading-relaxed">
            {isAr 
              ? 'قام مضيف هذه الجلسة بطردك من الغرفة. جاري إعادتك تلقائياً إلى ردهة Popcorn...' 
              : 'The host of this party has removed you from the room. Returning to Popcorn Lobby...'}
          </p>
          <button
            onClick={onExitRoom}
            className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs uppercase tracking-wider cursor-pointer shadow-lg"
          >
            {isAr ? 'العودة للردهة الآن' : 'Return to Lobby Now'}
          </button>
        </div>
      )}
    </div>
  );
}
