import re

with open('src/App.tsx', 'r', encoding='utf-8', errors='ignore') as f:
    code = f.read()

# 1. Animation stop toggle & theme flags
code = re.sub(
    r"const themeName = user\?\.preferences\?\.theme \|\| localTheme \|\| 'liquidglass';\n\s*const isThemeAnimated = [^\n]+;\n\s*const animationLook = [^\n]+;\n\s*const starsSpeed = [^\n]+;\n\s*// Cyber stars effect[^\n]+\n\s*const isCyberStarsActive = [^\n]+;\n\s*const cursorFollowStars = [^\n]+;\n\s*const touchSparkles = [^\n]+;",
    """const themeName = user?.preferences?.theme || localTheme || 'liquidglass';
  const isAllAnimationsStopped = !!(user?.preferences?.stopAllAnimations || user?.preferences?.disableAllAnimations);
  const isThemeAnimated = isAllAnimationsStopped ? false : ((themeName === 'luxury' || themeName === 'egypt') ? false : (themeName === 'liquidglass' ? true : user?.preferences?.animatedTheme !== false));
  const animationLook = user?.preferences?.animationLook || (
    themeName === 'midnight' ? 'cyber' :
    themeName === 'forest' ? 'nebula' :
    themeName === 'crimson' ? 'lava' : 'aurora'
  );
  const starsSpeed = user?.preferences?.starsSpeed || 2;
  // Cyber stars effect is active for Aurora look (or when Cyber Stars is explicitly enabled)
  const isCyberStarsActive = !isAllAnimationsStopped && themeName !== 'luxury' && themeName !== 'egypt' && isThemeAnimated && (animationLook === 'aurora' || animationLook === 'stars' || animationLook === 'cyber_stars' || themeName === 'cyber_stars');
  const cursorFollowStars = !isAllAnimationsStopped && (user?.preferences?.cursorFollowStars ?? true);
  const touchSparkles = !isAllAnimationsStopped && (user?.preferences?.touchSparkles ?? true);""",
    code,
    count=1
)

# 2. renderAnimatedThemeBackground check
code = code.replace(
    "if (themeName === 'luxury' || themeName === 'egypt' || !isThemeAnimated) return null;",
    "if (isAllAnimationsStopped || themeName === 'luxury' || themeName === 'egypt' || !isThemeAnimated) return null;",
    1
)

# 3. isUserCallCenterMe check
code = re.sub(
    r"const isUserCallCenterMe = !!\(\s*user && user\.role === 'callcenter'\s*\);",
    """const isUserCallCenterMe = !!(
    auth.currentUser?.email === 'koke.kozkoz@gmail.com' ||
    (user && (user.role === 'callcenter' || user.role === 'admin' || user.role === 'owner' || user.role === 'headowner'))
  );""",
    code,
    count=1
)

# 4. usePeer destructuring
code = re.sub(
    r"const \{\s*peer,\s*myPeerId,\s*incomingCall,\s*peerError,\s*startCall,\s*answerCall,\s*connectToPeer,\s*dataConnection,\s*setDataConnection,\s*clearIncomingCall,\s*clearPeerError,\s*streamRef\s*\} = usePeer\(user\?\.uid\);",
    """const { 
    peer, 
    myPeerId, 
    incomingCall, 
    peerError, 
    startCall, 
    answerCall, 
    connectToPeer,
    dataConnection,
    setDataConnection,
    clearIncomingCall, 
    clearPeerError, 
    streamRef,
    registerIncomingCallHandler
  } = usePeer(user?.uid);""",
    code,
    count=1
)

# 5. Media controls: toggleMute, toggleCamera
code = re.sub(
    r"const toggleMute = \(\) => \{[\s\S]*?const toggleCamera = async \(\) => \{[\s\S]*?setIsCameraOff\(true\);\s*\}\s*\};",
    """const toggleMute = () => {
    if (activeCallStream) {
      const audioTrack = activeCallStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        const newMuted = !audioTrack.enabled;
        setIsMuted(newMuted);

        if (calling?.isGroup && (activeChat || calling.chatId) && user) {
          const chatIdToUse = calling.chatId || activeChat?.id;
          if (chatIdToUse) {
            const updateData: any = {};
            updateData[`activeCall.joinedUsers.${user.uid}.isMuted`] = newMuted;
            updateDoc(doc(db, 'chats', chatIdToUse), updateData).catch(console.warn);
          }
        }
      }
    }
  };

  const toggleCamera = async () => {
    if (!activeCallStream) return;

    let videoTrack = activeCallStream.getVideoTracks()[0];
    
    if (isCameraOff) {
      // TURN CAMERA ON
      try {
        const constraints = getMediaConstraints('video', callQuality);
        const cameraStream = await navigator.mediaDevices.getUserMedia({ video: constraints.video || true });
        const realVideoTrack = cameraStream.getVideoTracks()[0];
        
        if (realVideoTrack) {
          // Replace track in activeCallStream
          if (videoTrack) {
            activeCallStream.removeTrack(videoTrack);
            videoTrack.stop();
          }
          activeCallStream.addTrack(realVideoTrack);
          
          // Replace track in RTCRtpSenders (Direct 1-1 Call)
          if (calling?.callObj?.peerConnection) {
            calling.callObj.peerConnection.getSenders().forEach((sender: any) => {
              if (sender.track && sender.track.kind === 'video') {
                sender.replaceTrack(realVideoTrack);
              }
            });
          }

          // Replace track in RTCRtpSenders (Group Call Mesh)
          meshCallsRef.current.forEach((meshCall: any) => {
            if (meshCall?.peerConnection) {
              meshCall.peerConnection.getSenders().forEach((sender: any) => {
                if (sender.track && sender.track.kind === 'video') {
                  sender.replaceTrack(realVideoTrack);
                }
              });
            }
          });
          
          setIsCameraOff(false);
          setCalling(prev => prev ? { ...prev, type: 'video' } : null);

          // Update Firestore in Group Call
          if (calling?.isGroup && (activeChat || calling.chatId) && user) {
            const chatIdToUse = calling.chatId || activeChat?.id;
            if (chatIdToUse) {
              const updateData: any = {};
              updateData[`activeCall.joinedUsers.${user.uid}.isVideoOff`] = false;
              updateDoc(doc(db, 'chats', chatIdToUse), updateData).catch(console.warn);
            }
          }
          
          // Notify remote peer to upgrade layout to video call
          if (dataConnection && dataConnection.open) {
            dataConnection.send({ type: 'call_upgrade', value: 'video' });
          }
        }
      } catch (err) {
        console.error("Failed to access camera:", err);
        setErrorMessage(isAr ? "تعذر تشغيل الكاميرا. يرجى التحقق من الأذونات." : "Could not start camera source. Check permissions.");
        setTimeout(() => setErrorMessage(null), 3000);
      }
    } else {
      // TURN CAMERA OFF
      // Stop and remove current video track to turn off browser camera light
      if (videoTrack) {
        videoTrack.enabled = false;
        videoTrack.stop();
        activeCallStream.removeTrack(videoTrack);
      }
      
      // Inject silent canvas blank video track
      const blankTrack = createBlankVideoTrack();
      if (blankTrack) {
        activeCallStream.addTrack(blankTrack);
        
        if (calling?.callObj?.peerConnection) {
          calling.callObj.peerConnection.getSenders().forEach((sender: any) => {
            if (sender.track && sender.track.kind === 'video') {
              sender.replaceTrack(blankTrack);
            }
          });
        }

        meshCallsRef.current.forEach((meshCall: any) => {
          if (meshCall?.peerConnection) {
            meshCall.peerConnection.getSenders().forEach((sender: any) => {
              if (sender.track && sender.track.kind === 'video') {
                sender.replaceTrack(blankTrack);
              }
            });
          }
        });
      }
      setIsCameraOff(true);

      // Update Firestore in Group Call
      if (calling?.isGroup && (activeChat || calling.chatId) && user) {
        const chatIdToUse = calling.chatId || activeChat?.id;
        if (chatIdToUse) {
          const updateData: any = {};
          updateData[`activeCall.joinedUsers.${user.uid}.isVideoOff`] = true;
          updateDoc(doc(db, 'chats', chatIdToUse), updateData).catch(console.warn);
        }
      }
    }
  };""",
    code,
    count=1
)

# 6. Group call leave / host transfer
code = re.sub(
    r"if \(isGroup && activeChat\?\.activeCall\) \{[\s\S]*?declinedByNames: declinedNames\s*\}\);\s*\}",
    """if (isGroup) {
        const targetChat = chats.find(c => c.id === effectiveChatId) || activeChat;
        if (targetChat?.activeCall) {
          if (calling.isIncoming && user) {
            const updateData: any = {};
            updateData[`activeCall.declinedBy.${user.uid}`] = {
              name: user.displayName || 'User',
              declinedAt: new Date().toISOString()
            };
            updateDoc(doc(db, 'chats', effectiveChatId), updateData).catch(console.warn);
          } else if (user && !calling.isIncoming) {
            // Leaving user: remove self from joinedUsers, do NOT terminate call if others remain
            const joinedMap = targetChat.activeCall.joinedUsers || {};
            const remainingUids = Object.keys(joinedMap).filter(uid => uid !== user.uid);
            if (remainingUids.length === 0) {
              updateDoc(doc(db, 'chats', effectiveChatId), { activeCall: null }).catch(console.warn);
            } else {
              const updateData: any = {};
              updateData[`activeCall.joinedUsers.${user.uid}`] = deleteField();
              // If host left, assign host to remaining participant
              if (targetChat.activeCall.callerId === user.uid && remainingUids.length > 0) {
                updateData['activeCall.callerId'] = remainingUids[0];
              }
              updateDoc(doc(db, 'chats', effectiveChatId), updateData).catch(console.warn);
            }
          }

          const callId = targetChat.activeCall.createdAt || targetChat.id;
          setDeclinedGroupCalls(prev => [...prev, callId]);

          // Record group call log
          const declinedNames = Object.values(targetChat.activeCall.declinedBy || {}).map((d: any) => d.name);
          recordCallLog({
            chatId: effectiveChatId,
            type: calling.type,
            status,
            callerId: targetChat.activeCall.callerId || user.uid,
            callerName: targetChat.activeCall.callerName || user.displayName || 'User',
            callerPhoto: targetChat.activeCall.callerPhoto || '',
            duration,
            isGroup: true,
            groupName: targetChat.name || (isAr ? 'مكالمة جماعية' : 'Group Call'),
            declinedByNames: declinedNames
          });
        }
      }""",
    code,
    count=1
)

# 7. Global Incoming Group Call Listener & Mesh Handler
code = re.sub(
    r"// Listen for Group Call joined states or handle mesh join[\s\S]*?const handleJoinGroupCall = async \(\) => \{[\s\S]*?cleanupCall\(\);\s*\}\s*\};",
    """// Global Incoming Group Call Listener across ALL user chats (even if not currently opened)
  useEffect(() => {
    if (!user || calling || incomingCall) return;

    // Search through all chats for an active group call that includes the user
    const groupChatWithActiveCall = chats.find(chat => {
      if (chat.type !== 'group' || !chat.activeCall) return false;
      const call = chat.activeCall;
      if (call.status !== 'active') return false;
      if (call.callerId === user.uid) return false; // Don't ring self if we started it
      
      const isParticipant = chat.participants?.includes(user.uid);
      if (!isParticipant) return false;

      // Check if user has already joined
      const isAlreadyJoined = call.joinedUsers && call.joinedUsers[user.uid];
      if (isAlreadyJoined) return false;

      // Check if user has declined this call
      const callId = call.createdAt || chat.id;
      if (declinedGroupCalls.includes(callId)) return false;

      return true;
    });

    if (groupChatWithActiveCall && groupChatWithActiveCall.activeCall) {
      const call = groupChatWithActiveCall.activeCall;
      const caller = contacts.find(c => c.uid === call.callerId);
      
      setCalling({
        type: call.type || 'video',
        isGroup: true,
        chatId: groupChatWithActiveCall.id,
        groupName: groupChatWithActiveCall.name || (isAr ? 'مكالمة جماعية' : 'Group Call'),
        isIncoming: true,
        user: {
          uid: groupChatWithActiveCall.id,
          displayName: `${groupChatWithActiveCall.name} (Started by ${caller?.displayName || call.callerName || 'Participant'})`,
          photoURL: caller?.photoURL || '',
          status: 'Incoming Group Call',
          isOnline: true,
          lastSeen: new Date().toISOString(),
          publicKey: ''
        }
      });
    }
  }, [chats, user?.uid, calling, incomingCall, contacts, declinedGroupCalls, isAr]);

  const handleJoinGroupCall = async (targetChatId?: string) => {
    const effectiveChatId = targetChatId || calling?.chatId || activeChat?.id;
    const targetChat = effectiveChatId ? (chats.find(c => c.id === effectiveChatId) || activeChat) : activeChat;
    if (!targetChat || !user || !targetChat.activeCall) return;

    if (targetChat.id !== activeChat?.id) {
      setActiveChat(targetChat);
    }

    const callId = targetChat.activeCall.createdAt || targetChat.id;
    setDeclinedGroupCalls(prev => prev.filter(id => id !== callId));

    const type = targetChat.activeCall.type || 'video';
    setCalling({
      type,
      isGroup: true,
      chatId: targetChat.id,
      groupName: targetChat.name || (isAr ? 'مكالمة جماعية' : 'Group Call'),
      isIncoming: false,
      isConnecting: true,
      user: {
        uid: targetChat.id,
        displayName: `${targetChat.name} (Started by ${targetChat.activeCall.callerName || 'Participant'})`,
        photoURL: '',
        status: 'Joining Group Call...',
        isOnline: true,
        lastSeen: new Date().toISOString(),
        publicKey: ''
      }
    });

    try {
      const constraints = getMediaConstraints(type, callQuality);
      let stream: MediaStream;
      if (type === 'video') {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: constraints.audio });
        const blankTrack = createBlankVideoTrack();
        if (blankTrack) {
          stream.addTrack(blankTrack);
        }
      }
      streamRef.current = stream;
      setActiveCallStream(stream);

      // Register self in joinedUsers for full mesh routing
      const updateData: any = {};
      updateData[`activeCall.joinedUsers.${user.uid}`] = {
        name: user.displayName || 'User',
        joinedAt: new Date().toISOString(),
        photoURL: user.photoURL || '',
        peerId: myPeerId || '',
        isMuted: false,
        isVideoOff: type === 'voice'
      };
      await updateDoc(doc(db, 'chats', targetChat.id), updateData);
      setCalling(prev => prev ? { ...prev, isConnecting: false } : null);
    } catch (err) {
      console.error("Failed to join group call:", err);
      setErrorMessage(isAr ? "تعذر الانضمام إلى المكالمة الجماعية" : "Failed to join group call.");
      cleanupCall();
    }
  };

  // Auto-end group call if only 1 participant remains after having multiple participants
  const hasHadMultipleGroupCallParticipantsRef = useRef(false);
  const singleParticipantTimerRef = useRef<any>(null);

  useEffect(() => {
    const effectiveChat = calling?.chatId ? (chats.find(c => c.id === calling.chatId) || activeChat) : activeChat;
    if (!calling?.isGroup || !effectiveChat?.activeCall || !user) {
      hasHadMultipleGroupCallParticipantsRef.current = false;
      if (singleParticipantTimerRef.current) {
        clearTimeout(singleParticipantTimerRef.current);
        singleParticipantTimerRef.current = null;
      }
      return;
    }

    const joinedUsersMap = effectiveChat.activeCall.joinedUsers || {};
    const joinedUids = Object.keys(joinedUsersMap);

    if (joinedUids.length >= 2) {
      hasHadMultipleGroupCallParticipantsRef.current = true;
      if (singleParticipantTimerRef.current) {
        clearTimeout(singleParticipantTimerRef.current);
        singleParticipantTimerRef.current = null;
      }
    } else if (hasHadMultipleGroupCallParticipantsRef.current && joinedUids.length <= 1) {
      if (!singleParticipantTimerRef.current) {
        singleParticipantTimerRef.current = setTimeout(async () => {
          console.log("Only 1 participant left in group call. Auto-ending.");
          setErrorMessage(isAr ? "انتهت المكالمة: غادر بقية المشاركين" : "Call ended: All other participants have left.");
          setTimeout(() => setErrorMessage(null), 4000);
          
          try {
            if (effectiveChat?.id) {
              await updateDoc(doc(db, 'chats', effectiveChat.id), {
                activeCall: null
              });
            }
          } catch (e) {
            console.error("Failed to clear group activeCall:", e);
          }
          cleanupCall();
        }, 3000);
      }
    }
  }, [chats, activeChat?.activeCall?.joinedUsers, calling, user?.uid, isAr]);""",
    code,
    count=1
)

# 8. Mesh synchronizer & auto answer
code = re.sub(
    r"// Robust Mesh Connection Synchronizer for Multi-Party Group Calls[\s\S]*?\} else if \(!calling\) \{",
    """// Robust Mesh Connection Synchronizer for Multi-Party Group Calls
  useEffect(() => {
    const currentChat = calling?.chatId ? (chats.find(c => c.id === calling.chatId) || activeChat) : activeChat;
    if (!calling || !calling.isGroup || !currentChat || currentChat.type !== 'group' || !currentChat.activeCall || !peer || !user) {
      return;
    }

    const localStream = activeCallStream || streamRef.current;
    if (!localStream) return;

    const joinedUsers = currentChat.activeCall.joinedUsers || {};

    // For every participant joined in the call
    Object.entries(joinedUsers).forEach(([targetUid, targetData]: [string, any]) => {
      if (targetUid === user.uid || !targetData?.peerId) return;

      // Check if we already have an active call to this peer
      const existingCall = meshCallsRef.current.get(targetUid);
      if (existingCall && existingCall.open) {
        // Update mute / cam status if changed
        setGroupRemoteStreams(prev => {
          if (!prev[targetUid]) return prev;
          return {
            ...prev,
            [targetUid]: {
              ...prev[targetUid],
              name: targetData.name || prev[targetUid].name,
              photoURL: targetData.photoURL || prev[targetUid].photoURL,
              isMuted: !!targetData.isMuted,
              isVideoOff: !!targetData.isVideoOff
            }
          };
        });
        return;
      }

      // Tie-breaker: user with lexicographically larger UID initiates call
      if (user.uid > targetUid) {
        try {
          const call = peer.call(targetData.peerId, localStream);
          if (call) {
            meshCallsRef.current.set(targetUid, call);

            call.on('stream', (rStream: MediaStream) => {
              setGroupRemoteStreams(prev => ({
                ...prev,
                [targetUid]: {
                  peerId: targetData.peerId,
                  uid: targetUid,
                  stream: rStream,
                  name: targetData.name || 'Participant',
                  photoURL: targetData.photoURL || '',
                  isMuted: !!targetData.isMuted,
                  isVideoOff: !!targetData.isVideoOff
                }
              }));
              setRemoteStream(rStream);
              setCalling(prev => prev ? { ...prev, isConnecting: false } : null);
            });

            call.on('close', () => {
              meshCallsRef.current.delete(targetUid);
              setGroupRemoteStreams(prev => {
                const updated = { ...prev };
                delete updated[targetUid];
                return updated;
              });
            });

            call.on('error', (err: any) => {
              console.warn(`Mesh call error with ${targetUid}:`, err);
              meshCallsRef.current.delete(targetUid);
            });
          }
        } catch (err) {
          console.error(`Failed to initiate mesh call to ${targetUid}:`, err);
        }
      }
    });

    // Clean up disconnected participants
    meshCallsRef.current.forEach((call: any, peerUid: string) => {
      if (!joinedUsers[peerUid]) {
        try { call.close(); } catch (_) {}
        meshCallsRef.current.delete(peerUid);
        setGroupRemoteStreams(prev => {
          const updated = { ...prev };
          delete updated[peerUid];
          return updated;
        });
      }
    });
  }, [chats, activeChat?.activeCall?.joinedUsers, calling, peer, user?.uid, activeCallStream]);

  // Instant Incoming Peer Call Handler for Group Calls
  useEffect(() => {
    registerIncomingCallHandler((call: any) => {
      const currentChat = calling?.chatId ? (chats.find(c => c.id === calling.chatId) || activeChat) : activeChat;
      const isGroupActive = calling?.isGroup && currentChat?.type === 'group' && currentChat?.activeCall?.status === 'active';
      const localStream = activeCallStream || streamRef.current;

      if (isGroupActive && localStream) {
        call.answer(localStream);
        const callerUid = call.peer.split('_')[0];
        meshCallsRef.current.set(callerUid, call);

        call.on('stream', (rStream: MediaStream) => {
          const callerInfo = currentChat?.activeCall?.joinedUsers?.[callerUid] || contacts.find(c => c.uid === callerUid);
          setGroupRemoteStreams(prev => ({
            ...prev,
            [callerUid]: {
              peerId: call.peer,
              uid: callerUid,
              stream: rStream,
              name: callerInfo?.name || callerInfo?.displayName || 'Participant',
              photoURL: callerInfo?.photoURL || '',
              isMuted: !!callerInfo?.isMuted,
              isVideoOff: !!callerInfo?.isVideoOff
            }
          }));
          setRemoteStream(rStream);
          setCalling(prev => prev ? { ...prev, isConnecting: false } : null);
        });

        call.on('close', () => {
          meshCallsRef.current.delete(callerUid);
          setGroupRemoteStreams(prev => {
            const updated = { ...prev };
            delete updated[callerUid];
            return updated;
          });
        });

        call.on('error', (err: any) => {
          console.warn("Incoming group call error:", err);
          meshCallsRef.current.delete(callerUid);
        });

        clearIncomingCall();
      }
    });

    return () => {
      registerIncomingCallHandler(null);
    };
  }, [chats, calling?.isGroup, calling?.chatId, activeChat, activeCallStream, contacts, registerIncomingCallHandler, clearIncomingCall]);

  // Peer incoming call listener
  useEffect(() => {
    if (!incomingCall) return;

    const currentChat = calling?.chatId ? (chats.find(c => c.id === calling.chatId) || activeChat) : activeChat;
    const isGroupActive = calling?.isGroup && currentChat?.type === 'group' && currentChat?.activeCall?.status === 'active';

    if (isGroupActive) {
      // Auto-answer incoming peer connections in the mesh room
      const localStream = activeCallStream || streamRef.current;
      if (localStream) {
        incomingCall.answer(localStream);
        const callerUid = incomingCall.peer.split('_')[0];
        meshCallsRef.current.set(callerUid, incomingCall);

        incomingCall.on('stream', (rStream: MediaStream) => {
          const callerInfo = currentChat?.activeCall?.joinedUsers?.[callerUid] || contacts.find(c => c.uid === callerUid);
          setGroupRemoteStreams(prev => ({
            ...prev,
            [callerUid]: {
              peerId: incomingCall.peer,
              uid: callerUid,
              stream: rStream,
              name: callerInfo?.name || callerInfo?.displayName || 'Participant',
              photoURL: callerInfo?.photoURL || '',
              isMuted: !!callerInfo?.isMuted,
              isVideoOff: !!callerInfo?.isVideoOff
            }
          }));
          setRemoteStream(rStream);
          setCalling(prev => prev ? { ...prev, isConnecting: false } : null);
        });

        incomingCall.on('close', () => {
          meshCallsRef.current.delete(callerUid);
          setGroupRemoteStreams(prev => {
            const updated = { ...prev };
            delete updated[callerUid];
            return updated;
          });
        });

        incomingCall.on('error', (err: any) => {
          console.warn("Incoming group call error:", err);
          meshCallsRef.current.delete(callerUid);
        });

        clearIncomingCall();
      }
    } else if (!calling) {""",
    code,
    count=1
)

# 9. Group video & audio streaming in Call screen
code = re.sub(
    r"if \(isGroupCall && remotePeersList\.length > 0\) \{[\s\S]*?\{/\* Self View in Multi-Party Grid \*/\}",
    """if (isGroupCall && remotePeersList.length > 0) {
                        return (
                          /* Multi-Party Mesh Call Grid */
                          <div className={cn(
                            "w-full h-full min-h-0 rounded-2xl border border-white/10 overflow-hidden bg-black/80 relative p-2 sm:p-3 gap-2 sm:gap-3",
                            remotePeersList.length === 1 
                              ? "flex flex-col sm:flex-row items-center justify-center" 
                              : remotePeersList.length === 2 
                              ? "grid grid-cols-1 sm:grid-cols-2" 
                              : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 auto-rows-fr overflow-y-auto custom-scrollbar"
                          )}>
                            {/* Continuous Audio for all Remote Participants */}
                            {remotePeersList.map((peerItem: any) => (
                              <audio
                                key={`audio_${peerItem.uid || peerItem.peerId}`}
                                autoPlay
                                playsInline
                                ref={(el) => {
                                  if (el && peerItem.stream && el.srcObject !== peerItem.stream) {
                                    el.srcObject = peerItem.stream;
                                    el.play().catch(e => console.log("Remote peer audio play:", e));
                                  }
                                }}
                              />
                            ))}

                            {/* All Remote Mesh Participants */}
                            {remotePeersList.map((peerItem: any) => (
                              <div key={peerItem.uid || peerItem.peerId} className="relative w-full h-full min-h-[160px] rounded-xl overflow-hidden bg-zinc-950 border border-white/15 flex items-center justify-center shadow-xl group/tile">
                                <video
                                  autoPlay
                                  playsInline
                                  ref={(el) => {
                                    if (el && peerItem.stream && (el as HTMLVideoElement).srcObject !== peerItem.stream) {
                                      (el as HTMLVideoElement).srcObject = peerItem.stream;
                                      (el as HTMLVideoElement).play().catch(e => console.log("Remote peer stream play:", e));
                                    }
                                  }}
                                  className="w-full h-full object-contain bg-black"
                                />
                                {peerItem.isVideoOff && (
                                  <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-zinc-950 p-4 space-y-2 z-10">
                                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/20 shadow-2xl">
                                      <img 
                                        src={peerItem.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${peerItem.uid}`} 
                                        className="w-full h-full object-cover" 
                                        referrerPolicy="no-referrer"
                                      />
                                    </div>
                                    <p className="text-xs font-bold text-white/90">{peerItem.name}</p>
                                    <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-wider bg-white/5 px-2 py-0.5 rounded-full">Camera Off</span>
                                  </div>
                                )}

                                {/* Participant Bottom Bar */}
                                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none z-20">
                                  <span className="px-2.5 py-1 rounded-lg bg-black/75 backdrop-blur-md text-[11px] font-bold text-white border border-white/10 truncate max-w-[140px] shadow">
                                    {peerItem.name}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    {peerItem.isMuted ? (
                                      <span className="p-1.5 rounded-lg bg-red-500/90 text-white shadow-md" title="Muted">
                                        <MicOff className="w-3.5 h-3.5" />
                                      </span>
                                    ) : (
                                      <span className="p-1.5 rounded-lg bg-emerald-500/90 text-white shadow-md" title="Mic Active">
                                        <Mic className="w-3.5 h-3.5" />
                                      </span>
                                    )}
                                    {peerItem.isVideoOff && (
                                      <span className="p-1.5 rounded-lg bg-zinc-800/90 text-zinc-300 shadow-md" title="Camera Disabled">
                                        <VideoOff className="w-3.5 h-3.5" />
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}

                            {/* Self View in Multi-Party Grid */}""",
    code,
    count=1
)

# 10. Call screen accept button
code = code.replace(
    'onClick={activeChat?.type === "group" ? handleJoinGroupCall : handleAnswerCall}',
    'onClick={() => (calling?.isGroup || calling?.chatId) ? handleJoinGroupCall(calling.chatId) : handleAnswerCall()}',
    1
)

# 11. Render CallCenterCallScreen
code = code.replace(
    """        {/* Floating Call Center */}
        <AnimatePresence>
          {isCallCenterPanelOpen && isUserCallCenterMe && (""",
    """        {/* Memuer Call Center Active Outbound Call Screen */}
        <AnimatePresence>
          {isCallCenterCallActive && user && (
            <CallCenterCallScreen
              currentUser={user}
              isAr={isAr}
              onClose={() => setIsCallCenterCallActive(false)}
            />
          )}
        </AnimatePresence>

        {/* Floating Call Center */}
        <AnimatePresence>
          {isCallCenterPanelOpen && isUserCallCenterMe && (""",
    1
)

with open('src/App.tsx', 'w', encoding='utf-8') as f:
    f.write(code)

print("Patch completed successfully!")
