import React, { useState, useEffect } from 'react';
import { 
  X, Plus, Film, Tv, Users, Play, Clock, Sparkles, Lock, 
  Globe, Search, ArrowRight, ShieldCheck, Upload, AlertCircle, Check,
  Trash2, Share2, Copy, AlertTriangle, Key
} from 'lucide-react';
import { collection, onSnapshot, query, orderBy, limit, addDoc, getDocs, deleteDoc, doc, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { PopcornRoom, UserProfile, PopcornVideoSource } from '../../types';
import { PopcornLogo } from '../PopcornLogo';
import { PopcornCreateRoomModal } from './PopcornCreateRoomModal';
import { PopcornMovieRoom } from './PopcornMovieRoom';
import { PopcornLoadingScreen } from './PopcornLoadingScreen';

interface PopcornHubProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  contacts: UserProfile[];
  initialRoomId?: string | null;
  isAr?: boolean;
  themeName?: string;
  isLiteMode?: boolean;
}

export function PopcornHub({
  isOpen,
  onClose,
  currentUser,
  contacts,
  initialRoomId = null,
  isAr = false,
  themeName = 'liquidglass',
  isLiteMode = false
}: PopcornHubProps) {
  const [rooms, setRooms] = useState<PopcornRoom[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(initialRoomId);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [isJoinCodeModalOpen, setIsJoinCodeModalOpen] = useState(false);
  const [modalPinDigits, setModalPinDigits] = useState(['', '', '', '', '']);
  const [isSearchingPin, setIsSearchingPin] = useState(false);
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);
  const [isClearingParties, setIsClearingParties] = useState(false);
  const [deletingRoomId, setDeletingRoomId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLobbyLoading, setIsLobbyLoading] = useState(true);

  // 1. Subscribe to active Popcorn rooms from Firestore
  useEffect(() => {
    if (!isOpen) return;
    setIsLobbyLoading(true);

    const minLoadTimer = setTimeout(() => {
      setIsLobbyLoading(false);
    }, 2400);

    const roomsQuery = query(
      collection(db, 'popcorn_rooms'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );

    const unsub = onSnapshot(roomsQuery, (snapshot) => {
      const fetched: PopcornRoom[] = [];
      snapshot.forEach(docSnap => {
        fetched.push({ id: docSnap.id, ...docSnap.data() } as PopcornRoom);
      });
      setRooms(fetched);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'popcorn_rooms');
    });

    return () => {
      clearTimeout(minLoadTimer);
      unsub();
    };
  }, [isOpen]);

  // Set active room if passed
  useEffect(() => {
    if (initialRoomId) {
      setActiveRoomId(initialRoomId);
    }
  }, [initialRoomId]);

  // Sync URL between /popcorn and /popcorn?room=ROOM_ID
  useEffect(() => {
    if (!isOpen) return;
    try {
      if (activeRoomId) {
        const target = `/popcorn?room=${encodeURIComponent(activeRoomId)}`;
        if (!window.location.search.includes(activeRoomId)) {
          window.history.pushState({ popcorn: true, roomId: activeRoomId }, '', target);
        }
      } else {
        if (window.location.search.includes('room=') || window.location.search.includes('popcorn_room=')) {
          window.history.pushState({ popcorn: true, roomId: null }, '', '/popcorn');
        }
      }
    } catch (e) {}
  }, [activeRoomId, isOpen]);

  // Join room by 5-Digit PIN
  const handleJoinByPin = async (pinToJoin: string) => {
    const cleanPin = pinToJoin.trim();
    if (!cleanPin || cleanPin.length !== 5 || !/^\d{5}$/.test(cleanPin)) {
      setToastMessage(isAr ? 'رمز الغرفة يجب أن يتكون من 5 أرقام فقط' : 'PIN must be exactly 5 numeric digits (numbers only)');
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    setIsSearchingPin(true);
    try {
      const q = query(collection(db, 'popcorn_rooms'), where('roomCode', '==', cleanPin));
      const snap = await getDocs(q);

      if (snap.empty) {
        setToastMessage(isAr ? 'لم يتم العثور على غرفة نشطة بهذا الرمز (5 أرقام)' : 'No room found with this 5-digit PIN');
        setTimeout(() => setToastMessage(null), 3000);
        return;
      }

      const targetDoc = snap.docs[0];
      const targetRoom = targetDoc.data() as PopcornRoom;

      // Check if user was kicked by the host
      if (targetRoom.kickedUserIds && targetRoom.kickedUserIds.includes(currentUser.uid)) {
        setToastMessage(isAr ? 'تم طردك من هذه الغرفة بواسطة المضيف ولا يمكنك الدخول' : 'You were kicked from this room by the host and cannot enter');
        setTimeout(() => setToastMessage(null), 3500);
        return;
      }

      setIsJoinCodeModalOpen(false);
      setJoinCodeInput('');
      setModalPinDigits(['', '', '', '', '']);
      setActiveRoomId(targetDoc.id);
    } catch (err: any) {
      console.error('Error finding room by PIN:', err);
      setToastMessage(err.message || 'Failed to search for room');
      setTimeout(() => setToastMessage(null), 3000);
    } finally {
      setIsSearchingPin(false);
    }
  };

  // Auto-join if ?code=12345 in URL
  useEffect(() => {
    if (!isOpen) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const codeParam = params.get('code');
      if (codeParam && /^\d{5}$/.test(codeParam)) {
        handleJoinByPin(codeParam);
      }
    } catch (e) {}
  }, [isOpen]);

  // Early returns MUST be after all hooks!
  if (!isOpen) return null;

  // If in active room, render the theater
  if (activeRoomId) {
    return (
      <PopcornMovieRoom
        roomId={activeRoomId}
        currentUser={currentUser}
        contacts={contacts}
        onExitRoom={() => {
          setActiveRoomId(null);
          try {
            window.history.pushState({ popcorn: true, roomId: null }, '', '/popcorn');
          } catch (e) {}
        }}
        isAr={isAr}
        themeName={themeName}
        isLiteMode={isLiteMode}
      />
    );
  }

  // Clear all parties
  const handleClearAllParties = async () => {
    setIsClearingParties(true);
    try {
      const snap = await getDocs(collection(db, 'popcorn_rooms'));
      const batchDeletes = snap.docs.map(d => deleteDoc(d.ref));
      await Promise.all(batchDeletes);
      setIsClearAllModalOpen(false);
      setToastMessage(isAr ? 'تم مسح جميع الغرف بنجاح!' : 'All watch parties cleared successfully!');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err: any) {
      console.error('Error clearing rooms:', err);
      setToastMessage(err.message || 'Failed to clear rooms');
      setTimeout(() => setToastMessage(null), 3000);
    } finally {
      setIsClearingParties(false);
    }
  };

  // Delete individual room
  const handleDeleteRoom = async (roomId: string) => {
    setDeletingRoomId(roomId);
    try {
      await deleteDoc(doc(db, 'popcorn_rooms', roomId));
      setToastMessage(isAr ? 'تم إغلاق الغرفة بنجاح!' : 'Watch party deleted successfully!');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err: any) {
      console.error('Error deleting room:', err);
    } finally {
      setDeletingRoomId(null);
    }
  };

  // Share room link with /popcorn?room= URL and 5-digit PIN
  const handleShareRoom = (roomId: string, roomName: string, isPrivate?: boolean, roomCode?: string) => {
    const base = `${window.location.origin}/popcorn?room=${encodeURIComponent(roomId)}`;
    const inviteUrl = isPrivate && roomCode ? `${base}&code=${roomCode}` : base;
    const pinText = isPrivate && roomCode ? (isAr ? `\nرمز الدخول السري (5 أرقام): ${roomCode}` : `\nPrivate Room PIN (5 Digits): ${roomCode}`) : '';
    const shareText = isAr 
      ? `انضم معي لمشاهدة فيلم في Popcorn: ${roomName}${pinText}\n${inviteUrl}` 
      : `Join my Popcorn watch party: ${roomName}${pinText}\n${inviteUrl}`;

    if (navigator.share) {
      navigator.share({
        title: roomName,
        text: shareText,
        url: inviteUrl
      }).catch(() => {
        navigator.clipboard.writeText(shareText);
      });
    } else {
      navigator.clipboard.writeText(shareText);
    }
    setToastMessage(isAr ? 'تم نسخ تفاصيل الغرفة ورمز الدخول بنجاح!' : 'Party invite & PIN copied to clipboard!');
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Select room safely (checking kick list)
  const handleSelectRoom = (room: PopcornRoom) => {
    if (room.kickedUserIds && room.kickedUserIds.includes(currentUser.uid)) {
      setToastMessage(isAr ? 'تم طردك من هذه الغرفة بواسطة المضيف ولا يمكنك الدخول' : 'You were kicked from this room by the host and cannot enter');
      setTimeout(() => setToastMessage(null), 3500);
      return;
    }
    setActiveRoomId(room.id);
  };

  // Create room action
  const handleCreateRoom = async (roomData: {
    name: string;
    isPrivate: boolean;
    roomCode?: string;
    allowedParticipants: string[];
    videoSource: PopcornVideoSource;
    hangoutMode: boolean;
  }) => {
    const hostDisplayName = currentUser?.displayName || 'Host';
    const newRoomRef = await addDoc(collection(db, 'popcorn_rooms'), {
      ...roomData,
      roomCode: roomData.isPrivate ? (roomData.roomCode || Math.floor(10000 + Math.random() * 90000).toString()) : null,
      kickedUserIds: [],
      leaderId: currentUser.uid,
      leaderName: hostDisplayName,
      leaderPhoto: currentUser?.photoURL || null,
      createdAt: Date.now(),
      playbackState: {
        isPlaying: false,
        currentTime: 0,
        updatedAt: Date.now(),
        playbackRate: 1,
        lastActionBy: currentUser.uid,
        lastActionByName: hostDisplayName
      },
      pendingRequests: [],
      participants: {
        [currentUser.uid]: {
          uid: currentUser.uid,
          displayName: hostDisplayName,
          photoURL: currentUser?.photoURL || null,
          joinedAt: Date.now(),
          isHost: true
        }
      }
    });

    setActiveRoomId(newRoomRef.id);
  };

  // Filter visible rooms:
  // If private: only available to the host who created it!
  const accessibleRooms = rooms.filter(r => {
    if (r.isPrivate) {
      return r.leaderId === currentUser.uid;
    }
    return true;
  }).filter(r => 
    r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.leaderName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[110] popcorn-hub-container flex flex-col items-center justify-start overflow-hidden select-none font-sans text-white max-w-[100vw]">
      {/* Popcorn Loading Screen Overlay with gentle physics toss when rooms or hub are initializing */}
      {isLobbyLoading && (
        <PopcornLoadingScreen 
          isAr={isAr} 
          themeName={themeName}
          isLiteMode={isLiteMode}
          message={isAr ? 'جاري تحضير ردهة سينما Popcorn...' : 'Popping into Popcorn Cinema Lobby...'} 
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[160] px-3.5 py-2 rounded-2xl bg-zinc-900/95 border border-yellow-400 text-yellow-300 text-xs font-bold shadow-[0_0_25px_rgba(250,204,21,0.5)] animate-bounce flex items-center gap-2 max-w-[90vw] text-center">
          <Sparkles className="w-4 h-4 text-yellow-400 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {/* Ambient Theater Backlight */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-0 left-1/4 w-[600px] h-[400px] bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.18)_0%,transparent_70%)] blur-3xl" />
        <div className="absolute top-1/3 right-10 w-[500px] h-[500px] bg-[radial-gradient(ellipse_at_center,rgba(245,158,11,0.15)_0%,transparent_70%)] blur-3xl" />
      </div>

      {/* Top Navigation Bar: Mobile Responsive */}
      <header className="relative z-10 w-full h-14 sm:h-18 px-3 sm:px-6 border-b border-amber-500/20 bg-zinc-950/75 backdrop-blur-md flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <PopcornLogo size={34} variant="image" className="shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h1 className="text-base sm:text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 tracking-tight shrink-0">
                Popcorn
              </h1>
              {/* In the middle: v4.5 Beta Pop Build in yellow glow */}
              <span className="px-1.5 sm:px-2.5 py-0.5 rounded-full bg-yellow-400/20 border border-yellow-400/80 text-[8px] sm:text-[10px] font-black uppercase tracking-widest text-yellow-300 shadow-[0_0_12px_rgba(250,204,21,0.85)] animate-pulse select-none shrink-0 flex items-center gap-1">
                <span>v4.5 Beta</span>
                <span className="hidden sm:inline font-mono text-[9px] text-amber-200">• Pop Build 🍿</span>
              </span>
              <span className="hidden xs:inline-block px-1.5 sm:px-2 py-0.5 rounded-full bg-purple-600/30 border border-purple-400/40 text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-purple-300 truncate">
                Cinema Rooms
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-zinc-400 hidden sm:block truncate">
              {isAr ? 'غرف السينما المتزامنة، يوتيوب، وبث الشاشة والمحادثة الحية' : 'Synchronized Movie Rooms, YouTube & Live Screen Sharing'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Join with 5-Digit PIN Button */}
          <button
            onClick={() => setIsJoinCodeModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-amber-500/10 border border-amber-400/50 hover:border-amber-400 text-amber-300 text-xs font-bold transition-all shadow-[0_0_15px_rgba(250,204,21,0.15)] hover:shadow-[0_0_20px_rgba(250,204,21,0.4)] cursor-pointer group active:scale-95"
            title={isAr ? 'الانضمام لغرفة خاصة برمز سري (5 أرقام)' : 'Join private room with 5-digit PIN'}
          >
            <Key className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
            <span className="hidden sm:inline">{isAr ? 'دخول برمز (5 أرقام)' : 'Join with PIN'}</span>
          </button>

          {/* Clear All Parties Button */}
          {rooms.length > 0 && (
            <button
              onClick={() => setIsClearAllModalOpen(true)}
              className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 text-rose-300 text-xs font-bold transition-all cursor-pointer active:scale-95"
              title={isAr ? 'مسح جميع غرف السينما' : 'Clear all watch party rooms'}
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>{isAr ? 'مسح كل الغرف' : 'Clear All'}</span>
            </button>
          )}

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-xl sm:rounded-2xl bg-gradient-to-r from-purple-600 via-amber-500 to-yellow-500 hover:opacity-95 text-black font-black text-xs sm:text-sm uppercase tracking-wider transition-all shadow-md shadow-amber-500/25 active:scale-95 cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
            <span className="inline sm:hidden">{isAr ? 'إنشاء' : 'Create'}</span>
            <span className="hidden sm:inline">{isAr ? 'إنشاء غرفة سينما' : 'Create Movie Room'}</span>
          </button>

          <button
            onClick={onClose}
            className="p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            title={isAr ? 'إغلاق والعودة' : 'Close Lobby'}
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </header>

      {/* Main Content Area: Centered Elegantly */}
      <div className="flex-1 w-full overflow-y-auto custom-scrollbar p-3 sm:p-6 lg:p-8 relative z-10 flex flex-col items-center">
        <div className="w-full max-w-6xl space-y-4 sm:space-y-6 animate-fade-in">
          {/* Hero Cinema Feature Banner: Responsive sizing for mobile */}
          <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden p-4 sm:p-8 border border-yellow-400/40 bg-gradient-to-r from-purple-950/70 via-black to-[#1c0c2e]/80 shadow-[0_0_40px_rgba(245,158,11,0.18)] flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6">
            <div className="space-y-2 sm:space-y-3 max-w-xl text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3.5 sm:py-1 rounded-full bg-yellow-400/15 border border-yellow-400/60 text-yellow-300 text-[10px] sm:text-xs font-bold shadow-[0_0_12px_rgba(250,204,21,0.35)]">
                <span className="px-1.5 py-0.2 rounded-full bg-yellow-400 text-black text-[8px] sm:text-[9px] font-black uppercase tracking-wider animate-pulse">v4.5 Beta Pop Build</span>
                <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-yellow-300" />
                <span>{isAr ? 'تجربة مشاهدة سينمائية متطورة' : 'Next-Gen Watch Party Cinema'}</span>
              </div>
              <h2 className="text-base sm:text-2xl font-black text-white tracking-tight">
                {isAr ? 'شاهد الأفلام واليوتيوب مع أصدقائك في نفس اللحظة' : 'Watch Movies & YouTube Together In Exact Real-Time Sync'}
              </h2>
              <p className="text-[11px] sm:text-xs text-zinc-300 leading-relaxed line-clamp-3 sm:line-clamp-none">
                {isAr 
                  ? 'ارفع الفيلم على تخزين Supabase السحابي، أو شارك شاشتك مباشرة من نتفلكس ويوتيوب، مع شات مباشر، وإمكانية طلب إيقاف أو ترجيع الفيلم بضغطة زر واحدة.' 
                  : 'Host movies from Supabase Storage or stream your live screen from Netflix, Disney+ & YouTube. Experience real-time playback sync, live timestamped chat, and instant pause requests.'}
              </p>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 sm:gap-4 pt-1 text-[10px] sm:text-[11px] text-zinc-400 font-medium">
                <div className="flex items-center gap-1 text-amber-300">
                  <Check className="w-3 h-3" />
                  <span>{isAr ? 'مزامنة دقيقة' : 'Sub-second sync'}</span>
                </div>
                <div className="flex items-center gap-1 text-purple-300">
                  <Check className="w-3 h-3" />
                  <span>{isAr ? 'Supabase ويوتيوب' : 'Supabase & YouTube'}</span>
                </div>
                <div className="flex items-center gap-1 text-yellow-300">
                  <Check className="w-3 h-3" />
                  <span>{isAr ? 'بث الشاشة' : 'Screen share'}</span>
                </div>
              </div>
            </div>

            <div className="shrink-0 flex flex-col items-center gap-2">
              <div className="md:hidden">
                <PopcornLogo size={56} variant="image" />
              </div>
              <div className="hidden md:block">
                <PopcornLogo size={110} variant="image" />
              </div>
            </div>
          </div>

          {/* Filter & Join Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAr ? 'بحث في غرف السينما...' : 'Search movie rooms...'}
                className="w-full pl-9 pr-3 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-white/5 border border-purple-500/20 focus:border-amber-400 text-white placeholder-zinc-500 text-xs outline-none transition-colors"
              />
            </div>

            {/* Quick 5-Digit PIN Entry */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-52">
                <Key className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-amber-400 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={5}
                  value={joinCodeInput}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 5);
                    setJoinCodeInput(digits);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && joinCodeInput.length === 5) {
                      handleJoinByPin(joinCodeInput);
                    }
                  }}
                  placeholder={isAr ? 'رمز خاص (5 أرقام)...' : '5-Digit PIN (12345)...'}
                  className="w-full pl-8.5 pr-2 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-white/5 border border-amber-500/30 text-xs font-mono font-bold tracking-widest text-amber-300 placeholder-zinc-500 outline-none focus:border-amber-400 focus:shadow-[0_0_15px_rgba(250,204,21,0.2)] transition-all text-center"
                />
              </div>

              <button
                onClick={() => handleJoinByPin(joinCodeInput)}
                disabled={isSearchingPin || joinCodeInput.length !== 5}
                className="px-3.5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-black text-xs transition-all cursor-pointer shadow-md disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1.5 shrink-0"
              >
                {isSearchingPin ? (
                  <div className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" />
                )}
                <span>{isAr ? 'دخول' : 'Join'}</span>
              </button>

              {/* Mobile Clear All Button */}
              {rooms.length > 0 && (
                <button
                  onClick={() => setIsClearAllModalOpen(true)}
                  className="md:hidden p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 transition-colors cursor-pointer shrink-0"
                  title={isAr ? 'مسح كل الغرف' : 'Clear All'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Active Movie Rooms Grid with .popcorn-hub-lobby-card */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-black uppercase tracking-wider text-amber-300 flex items-center gap-2">
                <Film className="w-4 h-4 text-amber-400" />
                <span>{isAr ? 'الغرف النشطة حالياً' : 'Live Movie Rooms'}</span>
                <span className="text-xs text-zinc-500 font-normal">({accessibleRooms.length})</span>
              </h3>
            </div>

            {accessibleRooms.length === 0 ? (
              <div className="p-12 rounded-3xl border border-dashed border-purple-500/20 bg-white/5 text-center flex flex-col items-center justify-center space-y-3">
                <PopcornLogo size={60} variant="vector" />
                <p className="text-sm font-bold text-white">
                  {isAr ? 'لا توجد غرف نشطة حالياً' : 'No active movie rooms right now'}
                </p>
                <p className="text-xs text-zinc-400 max-w-sm">
                  {isAr ? 'كن القائد وابدأ غرفة سينما جديدة وادعُ أصدقاءك لمشاهدة الفيلم معاً!' : 'Be the host, upload a movie or share your screen and invite your friends!'}
                </p>
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="mt-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-amber-500 text-black font-black text-xs uppercase tracking-wider cursor-pointer shadow-lg"
                >
                  {isAr ? 'بدء أول غرفة الآن' : 'Start First Room Now'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {accessibleRooms.map(room => {
                  const viewersCount = Object.values(room.participants || {})
                    .filter(p => Boolean(p && typeof p === 'object')).length;
                  const isScreenShare = room.videoSource?.type === 'screenshare';
                  const isHostMe = room.leaderId === currentUser.uid;

                  return (
                    <div
                      key={room.id}
                      className="popcorn-hub-lobby-card p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-purple-500/20 bg-gradient-to-b from-zinc-950 to-[#12071f] hover:border-yellow-400/70 transition-all duration-300 shadow-xl space-y-3.5 group flex flex-col justify-between cursor-pointer"
                      onClick={() => handleSelectRoom(room)}
                    >
                      <div className="space-y-2.5 sm:space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <PopcornLogo size={26} variant="vector" showGlow={false} className="shrink-0" />
                            <h4 className="text-xs sm:text-sm font-black text-white group-hover:text-amber-300 transition-colors truncate max-w-[140px] xs:max-w-[180px]">
                              {room.name}
                            </h4>
                          </div>
                          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                            {room.isPrivate && (
                              <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 text-[9px] sm:text-[10px] font-mono font-bold flex items-center gap-1 shadow-xs" title="Private Room">
                                <Lock className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-400" />
                                <span>{room.roomCode || 'Private'}</span>
                              </span>
                            )}
                            {/* Share button: for private rooms only host can share */}
                            {(!room.isPrivate || isHostMe) && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleShareRoom(room.id, room.name, room.isPrivate, room.roomCode);
                                }}
                                className="p-1 rounded-md bg-yellow-500/10 hover:bg-yellow-500/25 text-yellow-300 border border-yellow-400/30 transition-colors cursor-pointer"
                                title={isAr ? 'مشاركة الغرفة' : 'Share Room'}
                              >
                                <Share2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {/* Host can delete individual room */}
                            {isHostMe && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteRoom(room.id);
                                }}
                                disabled={deletingRoomId === room.id}
                                className="p-1 rounded-md bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 transition-colors cursor-pointer"
                                title={isAr ? 'إنهاء وحذف الغرفة' : 'End and delete room'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Video source badge */}
                        <div className="flex items-center gap-2">
                          <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl bg-purple-950/80 border border-purple-500/30 text-[9px] sm:text-[10px] font-bold text-purple-200 flex items-center gap-1.5 truncate">
                            {isScreenShare ? <Tv className="w-3 h-3 text-amber-400 shrink-0" /> : <Film className="w-3 h-3 text-amber-400 shrink-0" />}
                            <span className="truncate">{isScreenShare ? (isAr ? 'بث شاشة مباشر' : 'Live Screen Share') : (room.videoSource?.title || 'Movie Stream')}</span>
                          </span>
                        </div>

                        {/* Leader and Viewers row */}
                        <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <img 
                              src={room.leaderPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${room.leaderId}`} 
                              alt={room.leaderName || 'Host'}
                              className="w-5 h-5 sm:w-6 sm:h-6 rounded-full object-cover border border-amber-400/40 shrink-0"
                            />
                            <span className="text-[10px] sm:text-[11px] font-bold text-zinc-300 truncate">{room.leaderName || 'Host'}</span>
                          </div>

                          <div className="flex items-center gap-1 text-[10px] sm:text-[11px] text-amber-300 font-bold shrink-0">
                            <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                            <span>{viewersCount}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectRoom(room);
                        }}
                        className="w-full py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-amber-500 to-yellow-500 hover:opacity-95 text-black font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer shadow-md shadow-amber-500/20 group-hover:shadow-[0_0_20px_rgba(250,204,21,0.5)]"
                      >
                        <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-black" />
                        <span>{isAr ? 'دخول الغرفة' : 'Join Watch Party'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Clear All Parties Confirmation Modal */}
      {isClearAllModalOpen && (
        <div className="fixed inset-0 z-[190] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 select-none">
          <div className="w-full max-w-sm sm:max-w-md bg-gradient-to-b from-[#20071c] to-[#0c0317] border border-rose-500/40 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white shadow-2xl space-y-3 sm:space-y-4 animate-scale-up">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-white">
                  {isAr ? 'مسح جميع غرف السينما؟' : 'Clear All Watch Parties?'}
                </h3>
                <p className="text-[10px] sm:text-xs text-zinc-400">
                  {isAr ? 'هذا الإجراء سيقوم بحذف جميع الغرف النشطة حالياً.' : 'This will remove all current watch party rooms.'}
                </p>
              </div>
            </div>

            <p className="text-[11px] sm:text-xs text-zinc-300 leading-relaxed">
              {isAr 
                ? 'هل أنت متأكد من رغبتك في إغلاق ومسح جميع الغرف النشطة في اللوبي؟ لن يمكن استرجاعها.' 
                : 'Are you sure you want to end and delete all rooms in the lobby? This cannot be undone.'}
            </p>

            <div className="flex gap-2 pt-1 sm:pt-2">
              <button
                onClick={handleClearAllParties}
                disabled={isClearingParties}
                className="flex-1 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30"
              >
                {isClearingParties ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>{isAr ? 'نعم، مسح الكل' : 'Yes, Clear All'}</span>
              </button>

              <button
                onClick={() => setIsClearAllModalOpen(false)}
                className="py-2 sm:py-2.5 px-3 sm:px-4 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs transition-colors cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5-Digit PIN Join Modal */}
      {isJoinCodeModalOpen && (
        <div className="fixed inset-0 z-[195] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 select-none">
          <div className="w-full max-w-sm sm:max-w-md bg-gradient-to-b from-[#1c082e] to-[#0c0316] border-2 border-yellow-400/50 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white shadow-[0_0_45px_rgba(250,204,21,0.25)] relative space-y-4 animate-scale-up">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <div className="flex items-center gap-2 sm:gap-2.5">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                  <Key className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500">
                    {isAr ? 'الانضمام برمز خاص (5 أرقام)' : 'Join with 5-Digit PIN'}
                  </h3>
                  <p className="text-[9px] sm:text-[10px] text-zinc-400">
                    {isAr ? 'أدخل الرمز السري المكون من 5 أرقام لدخول الغرفة الخاصة' : 'Enter the 5-digit numeric PIN provided by the host'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsJoinCodeModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            {/* 5 Responsive PIN Boxes */}
            <div className="space-y-3 sm:space-y-4">
              <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 py-1 sm:py-2">
                {modalPinDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    id={`pin-box-${idx}`}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(-1);
                      const next = [...modalPinDigits];
                      next[idx] = val;
                      setModalPinDigits(next);
                      if (val && idx < 4) {
                        const nextBox = document.getElementById(`pin-box-${idx + 1}`);
                        nextBox?.focus();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !modalPinDigits[idx] && idx > 0) {
                        const prevBox = document.getElementById(`pin-box-${idx - 1}`);
                        prevBox?.focus();
                      }
                      if (e.key === 'Enter') {
                        const fullPin = modalPinDigits.join('');
                        if (fullPin.length === 5) {
                          handleJoinByPin(fullPin);
                        }
                      }
                    }}
                    onPaste={(e) => {
                      e.preventDefault();
                      const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 5);
                      if (paste) {
                        const next = paste.padEnd(5, '').slice(0, 5).split('');
                        setModalPinDigits(next);
                        if (paste.length === 5) {
                          handleJoinByPin(paste);
                        }
                      }
                    }}
                    className="w-9 h-11 xs:w-11 xs:h-13 sm:w-12 sm:h-14 rounded-xl sm:rounded-2xl bg-zinc-950 border-2 border-yellow-400/70 focus:border-yellow-400 text-yellow-300 font-mono text-xl sm:text-2xl font-black text-center outline-none shadow-[0_0_15px_rgba(250,204,21,0.25)] focus:shadow-[0_0_20px_rgba(250,204,21,0.6)] transition-all"
                  />
                ))}
              </div>

              <p className="text-center text-[10px] sm:text-[11px] text-zinc-400">
                {isAr 
                  ? '• الرمز يتكون من 5 أرقام فقط ومخصص للغرف الخاصة' 
                  : '• The PIN consists of 5 numbers only for private rooms'}
              </p>

              <div className="flex gap-2 pt-1 sm:pt-2">
                <button
                  onClick={() => handleJoinByPin(modalPinDigits.join(''))}
                  disabled={isSearchingPin || modalPinDigits.join('').length !== 5}
                  className="flex-1 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-amber-500/25 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                >
                  {isSearchingPin ? (
                    <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-black" />
                  )}
                  <span>{isAr ? 'دخول الغرفة' : 'Enter Room'}</span>
                </button>

                <button
                  onClick={() => setIsJoinCodeModalOpen(false)}
                  className="py-2.5 sm:py-3 px-4 sm:px-5 rounded-xl sm:rounded-2xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs transition-colors cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Room Modal */}
      <PopcornCreateRoomModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        currentUser={currentUser}
        contacts={contacts}
        onCreateRoom={handleCreateRoom}
        isAr={isAr}
      />
    </div>
  );
}
