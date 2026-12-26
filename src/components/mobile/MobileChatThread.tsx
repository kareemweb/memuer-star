import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import {
  ArrowLeft,
  BadgeCheck,
  Lock,
  Phone,
  Video,
  Info,
  Search,
  Pin,
  Plus,
  Smile,
  Mic,
  ArrowUp,
  X,
  Check,
  CheckCheck,
  Copy,
  Edit3,
  Trash2,
  Reply,
  BarChart2,
  Flame,
  Clock,
  Paperclip,
  Image as ImageIcon,
  FolderArchive,
  VolumeX,
  Archive,
  ShieldBan,
  ShieldCheck,
  Square,
  Download,
  Eye
} from 'lucide-react';
import { ChatSession, LimitedDropsConfig, Message as MessageType, UserProfile } from '../../types';
import { resolveBannerAppearance, shouldShowBannerOnSurface } from '../../lib/bannerAppearance';
import { BannerSnowOverlay } from '../BannerSnowOverlay';
import { DropBanner } from '../DropBanner';
import { VoiceMessagePlayer } from '../VoiceMessagePlayer';
import { CallLogMessageBubble } from '../CallLogMessageBubble';
import { PollMessageBubble } from '../NextGenChatFeatures';
import {
  decryptChatText,
  formatSafetyNumber,
  isArabicDominant
} from './types';

interface MobileChatThreadProps {
  chat: ChatSession;
  currentUser: UserProfile | null;
  contacts: UserProfile[];
  messages: MessageType[];
  activeGroupKey: string | null;
  isAr: boolean;
  isUserAdminMe: boolean;
  messageInput: string;
  setMessageInput: (val: string) => void;
  onSendMessage: (e?: React.FormEvent) => void;
  replyingToMessage: MessageType | null;
  setReplyingToMessage: (msg: MessageType | null) => void;
  editingMessage: MessageType | null;
  setEditingMessage: (msg: MessageType | null) => void;
  onReaction: (messageId: string, emoji: string) => void;
  onTogglePinMessage: (msg: MessageType, previewText: string) => void;
  onDeleteForMe: (msg: MessageType) => void;
  onDeleteForEveryone: (msg: MessageType) => void;
  onVotePoll: (messageId: string, optionId: string) => void;
  onOpenViewOnce: (msg: MessageType) => void;
  isViewOnceActive: boolean;
  setIsViewOnceActive: (val: boolean) => void;
  audioRecordingState: 'idle' | 'recording' | 'review';
  recordDuration: number;
  previewAudio: { base64: string; duration: number } | null;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onCancelRecording: () => void;
  onSendVoiceMessage: () => void;
  onOpenPollModal: () => void;
  onOpenDisappearingModal: () => void;
  onOpenMediaVault: () => void;
  onOpenScheduleModal: () => void;
  onPickPhoto: () => void;
  onPickFile: () => void;
  onStartCall: (type: 'voice' | 'video') => void;
  onTogglePinChat: (chatId: string) => void;
  onToggleMuteChat: (chatId: string) => void;
  onToggleArchiveChat: (chatId: string) => void;
  onToggleBlockUser: (uid: string) => void;
  onEmitTyping: (isTyping: boolean) => void;
  onBack: () => void;
  embedded?: boolean;
  limitedDrops?: LimitedDropsConfig | null;
  isWinterThemeActive?: boolean;
}

const QUICK_REACTIONS = ['❤️', '👍', '😂', '🔥', '😮', '🙏'];

const formatMsgTime = (ts: any): string => {
  if (!ts) return '';
  const d = typeof ts?.toDate === 'function' ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const getDayLabel = (ts: any, isAr: boolean): string => {
  if (!ts) return isAr ? 'اليوم' : 'TODAY';
  const d = typeof ts?.toDate === 'function' ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return isAr ? 'اليوم' : 'TODAY';
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startMsg = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startToday - startMsg) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return isAr ? 'اليوم' : 'TODAY';
  if (diffDays === 1) return isAr ? 'أمس' : 'YESTERDAY';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
};

export const MobileChatThread: React.FC<MobileChatThreadProps> = ({
  chat,
  currentUser,
  contacts,
  messages,
  activeGroupKey,
  isAr,
  isUserAdminMe,
  messageInput,
  setMessageInput,
  onSendMessage,
  replyingToMessage,
  setReplyingToMessage,
  editingMessage,
  setEditingMessage,
  onReaction,
  onTogglePinMessage,
  onDeleteForMe,
  onDeleteForEveryone,
  onVotePoll,
  onOpenViewOnce,
  isViewOnceActive,
  setIsViewOnceActive,
  audioRecordingState,
  recordDuration,
  previewAudio,
  onStartRecording,
  onStopRecording,
  onCancelRecording,
  onSendVoiceMessage,
  onOpenPollModal,
  onOpenDisappearingModal,
  onOpenMediaVault,
  onOpenScheduleModal,
  onPickPhoto,
  onPickFile,
  onStartCall,
  onTogglePinChat,
  onToggleMuteChat,
  onToggleArchiveChat,
  onToggleBlockUser,
  onEmitTyping,
  onBack,
  embedded = false,
  limitedDrops = null,
  isWinterThemeActive = false,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [infoSheetOpen, setInfoSheetOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [contextMsg, setContextMsg] = useState<{ msg: MessageType; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [keyRestoreEpoch, setKeyRestoreEpoch] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const handleKeysRestored = () => setKeyRestoreEpoch((n) => n + 1);
    window.addEventListener('memuer:keys-restored', handleKeysRestored);
    return () => window.removeEventListener('memuer:keys-restored', handleKeysRestored);
  }, []);

  const isDirect = chat.type === 'direct';
  const isSaved = chat.type === 'saved';
  const otherId = isDirect ? chat.participants.find((id) => id !== currentUser?.uid) : undefined;
  const otherUser = otherId ? contacts.find((u) => u.uid === otherId) : undefined;

  const chatTitle = isSaved
    ? isAr
      ? 'خزنتك المحفوظة'
      : 'Saved Vault'
    : isDirect
    ? otherUser?.displayName || (otherId === 'system-support' ? 'Memuer Support' : 'Contact')
    : chat.name || (isAr ? 'مجموعة مشفرة' : 'Encrypted Group');

  const isBlocked = Boolean(otherId && currentUser?.preferences?.blockedUsers?.includes(otherId));
  const isPinned = Boolean(currentUser?.preferences?.pinnedChats?.includes(chat.id));
  const isMuted = Boolean(currentUser?.preferences?.mutedChats?.includes(chat.id));
  const isArchived = Boolean(currentUser?.uid && chat.archivedBy?.includes(currentUser.uid));

  const peerBannerAppearance = useMemo(
    () => (isDirect && otherUser ? resolveBannerAppearance(otherUser, limitedDrops) : null),
    [isDirect, otherUser, limitedDrops]
  );
  const showPeerHeaderBanner = Boolean(
    isDirect && otherUser && shouldShowBannerOnSurface(otherUser, limitedDrops, 'header')
  );
  const showPeerProfileBanner = Boolean(
    isDirect && otherUser && shouldShowBannerOnSurface(otherUser, limitedDrops, 'profile')
  );

  const safetyNumber = useMemo(
    () => formatSafetyNumber(otherUser?.publicKey || currentUser?.publicKey, otherUser?.uid || chat.id),
    [otherUser?.publicKey, otherUser?.uid, currentUser?.publicKey, chat.id]
  );

  const typistNames = useMemo(() => {
    return Object.entries(chat.typing || {})
      .filter(([id, val]) => id !== currentUser?.uid && Boolean(val))
      .map(([id]) => contacts.find((u) => u.uid === id)?.displayName?.split(' ')[0] || 'Contact');
  }, [chat.typing, contacts, currentUser?.uid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typistNames.length]);

  const handleInputChange = (val: string) => {
    setMessageInput(val);
    onEmitTyping(Boolean(val.trim()));
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    if (val.trim()) {
      typingTimeoutRef.current = window.setTimeout(() => {
        onEmitTyping(false);
      }, 2400);
    }
  };

  const visibleMessages = useMemo(() => {
    return messages.filter((m) => {
      if (m.deletedFor?.includes(currentUser?.uid || '')) return false;
      if (!searchTerm.trim()) return true;
      const dec = decryptChatText(m, chat, currentUser, contacts, activeGroupKey);
      return dec.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (m.fileMetadata?.name || '').toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [messages, currentUser, searchTerm, chat, contacts, activeGroupKey, keyRestoreEpoch]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <motion.div
      initial={embedded ? { opacity: 0, y: 6 } : { x: isAr ? '-100%' : '100%', opacity: 0.92 }}
      animate={embedded ? { opacity: 1, y: 0 } : { x: 0, opacity: 1 }}
      exit={embedded ? { opacity: 0, y: 4 } : { x: isAr ? '-100%' : '100%', opacity: 0.92 }}
      transition={embedded ? { duration: 0.16, ease: [0.16, 1, 0.3, 1] } : { type: 'spring', damping: 32, stiffness: 330, mass: 0.85 }}
      className={
        embedded
          ? 'relative flex-1 flex flex-col bg-transparent text-[#dae2fd] font-montserrat h-full min-h-0 overflow-hidden'
          : `fixed inset-0 z-40 flex flex-col text-[#dae2fd] font-montserrat h-[100dvh] ${
              isWinterThemeActive
                ? 'theme-winter-cabin bg-[#070d1d]/76 backdrop-blur-2xl'
                : 'bg-[#0b1326]'
            }`
      }
    >
      {/* Sticky Liquid Privacy Thread Header */}
      <header className="relative overflow-hidden shrink-0 liquid-privacy-bar border-b border-white/[0.06] px-2.5 lg:px-5 py-2 pt-safe">
        {showPeerHeaderBanner && otherUser?.bannerURL && (
          <>
            <img
              src={otherUser.bannerURL}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              style={{ objectPosition: peerBannerAppearance?.objectPosition || '50% 50%' }}
              className={`${
                peerBannerAppearance?.photoCoverClass ||
                'absolute -inset-px w-[calc(100%+2px)] h-[calc(100%+2px)] max-w-none pointer-events-none select-none object-cover'
              } opacity-78`}
            />
            <div
              aria-hidden="true"
              className={`absolute inset-0 pointer-events-none ${
                peerBannerAppearance?.overlayClass ||
                'bg-gradient-to-r from-[#060b18]/32 via-[#080f22]/18 to-[#080f22]/6'
              }`}
            />
          </>
        )}
        {isWinterThemeActive && <BannerSnowOverlay seed={chat.id} />}
        <div className="relative z-10 flex items-center justify-between gap-2 min-h-[48px]">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBack}
              aria-label={embedded ? (isAr ? 'إغلاق المحادثة' : 'Close chat') : 'Back'}
              title={embedded ? (isAr ? 'إغلاق المحادثة' : 'Close chat') : undefined}
              className="w-10 h-10 lg:w-9 lg:h-9 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-[#dae2fd] hover:bg-white/10 active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              {embedded ? <X className="w-4.5 h-4.5" /> : <ArrowLeft className="w-5 h-5" />}
            </button>

            <div className="relative shrink-0">
              {isSaved ? (
                <div className="w-10 h-10 rounded-full liquid-privacy-gradient flex items-center justify-center text-white">
                  <Lock className="w-4 h-4" />
                </div>
              ) : otherUser?.photoURL ? (
                <img
                  src={otherUser.photoURL}
                  alt={chatTitle}
                  className="w-10 h-10 rounded-full object-cover border border-white/10"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-[#1E293B] border border-white/10 flex items-center justify-center text-sm font-bold text-[#dae2fd]">
                  {chatTitle.slice(0, 2).toUpperCase()}
                </div>
              )}
              {isDirect && otherUser?.isOnline && (
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#10B981] border-2 border-[#0b1326]" />
              )}
            </div>

            <div
              onClick={() => setInfoSheetOpen(true)}
              className={`min-w-0 flex-1 cursor-pointer ${
                showPeerHeaderBanner && otherUser?.bannerURL ? 'drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]' : ''
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <h2
                  dir="auto"
                  style={
                    showPeerHeaderBanner && peerBannerAppearance?.nameColor
                      ? { color: peerBannerAppearance.nameColor }
                      : undefined
                  }
                  className="text-[15px] font-bold text-[#dae2fd] truncate"
                >
                  {chatTitle}
                </h2>
                <BadgeCheck className="w-4 h-4 text-[#5EC8FF] shrink-0" />
              </div>
              <p className="text-[11px] font-medium text-[#5EC8FF] flex items-center gap-1 truncate">
                <Lock className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {isSaved
                    ? isAr
                      ? 'خزنة مشفرة خاصة'
                      : 'Private Encrypted Vault'
                    : isDirect
                    ? `E2E Encrypted · ${otherUser?.isOnline ? (isAr ? 'متصل' : 'Online') : isAr ? 'غير متصل' : 'Offline'}`
                    : `E2E Encrypted · ${chat.participants.length} ${isAr ? 'أعضاء' : 'members'}`}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search messages"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-[#dae2fd] hover:bg-white/10 cursor-pointer"
            >
              <Search className="w-4.5 h-4.5" />
            </button>
            {!isSaved && (
              <>
                <button
                  type="button"
                  onClick={() => onStartCall('voice')}
                  aria-label="Voice Call"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-[#5EC8FF] hover:bg-white/10 cursor-pointer"
                >
                  <Phone className="w-4.5 h-4.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onStartCall('video')}
                  aria-label="Video Call"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-[#A855F7] hover:bg-white/10 cursor-pointer"
                >
                  <Video className="w-4.5 h-4.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setInfoSheetOpen(true)}
              aria-label="Thread Info"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-[#dae2fd] hover:bg-white/10 cursor-pointer"
            >
              <Info className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Inline Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2 pb-1 flex items-center gap-2"
            >
              <div className="flex-1 flex items-center bg-[#131b2e] border border-white/10 rounded-full px-3 h-9 focus-within:border-[#5EC8FF]/50 transition-colors">
                <Search className="w-3.5 h-3.5 text-[#64748B] mr-2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={isAr ? 'ابحث في الرسائل...' : 'Search messages...'}
                  className="flex-1 bg-transparent text-xs text-[#dae2fd] placeholder-[#64748B] focus:outline-none"
                  autoFocus
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="text-[#94A3B8] hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Pinned Message Banner */}
      {chat.pinnedMessageText && (
        <div className="shrink-0 bg-[#131b2e]/95 border-b border-white/[0.06] px-4 py-2 flex items-center gap-2.5">
          <Pin className="w-3.5 h-3.5 text-[#5EC8FF] shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#5EC8FF]">
              {isAr ? 'رسالة مثبتة' : 'Pinned Message'}
            </p>
            <p className="text-xs text-[#dae2fd] truncate">{chat.pinnedMessageText}</p>
          </div>
        </div>
      )}

      {/* Scrollable Message List */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3 no-scrollbar">
        {/* E2E Encryption Notice */}
        <div className="max-w-xs mx-auto bg-[#131b2e]/80 border border-white/[0.06] rounded-2xl p-3.5 flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-[#5EC8FF] shrink-0 mt-0.5" />
          <p className="text-[11px] leading-relaxed text-[#94A3B8]">
            {isAr
              ? 'الرسائل والمكالمات مشفرة بالكامل من الطرف للطرف. لا يمكن لأحد خارج هذه المحادثة قراءتها.'
              : 'Messages and calls are end-to-end encrypted. No one outside of this chat, not even Memuer, can read or listen to them.'}
          </p>
        </div>

        <AnimatePresence initial={false}>
        {visibleMessages.map((msg, idx) => {
          const prevMsg = idx > 0 ? visibleMessages[idx - 1] : null;
          const dayLabel = getDayLabel(msg.createdAt, isAr);
          const prevDayLabel = prevMsg ? getDayLabel(prevMsg.createdAt, isAr) : null;
          const showDayDivider = idx === 0 || dayLabel !== prevDayLabel;

          const isMe = msg.senderId === currentUser?.uid;
          const senderProfile = contacts.find((c) => c.uid === msg.senderId);
          const decrypted = decryptChatText(msg, chat, currentUser, contacts, activeGroupKey);
          const rtl = isArabicDominant(decrypted.text);

          if (msg.type === 'call') {
            return (
              <React.Fragment key={msg.id}>
                {showDayDivider && (
                  <div className="flex justify-center py-1">
                    <span className="px-3 py-1 rounded-full bg-[#131b2e] border border-white/[0.06] text-[10px] font-bold tracking-wider text-[#94A3B8]">
                      {dayLabel}
                    </span>
                  </div>
                )}
                <div className="flex justify-center">
                  <CallLogMessageBubble
                    message={msg}
                    currentUserId={currentUser?.uid || ''}
                    themeName="midnight"
                    isAr={isAr}
                    onCallBack={(type) => onStartCall(type)}
                  />
                </div>
              </React.Fragment>
            );
          }

          const isImageFile =
            msg.type === 'file' &&
            msg.fileMetadata?.mimeType?.startsWith('image/') &&
            Boolean(decrypted.text);
          const isVideoFile =
            msg.type === 'file' &&
            msg.fileMetadata?.mimeType?.startsWith('video/') &&
            Boolean(decrypted.text);

          return (
            <React.Fragment key={msg.id}>
              {showDayDivider && (
                <div className="flex justify-center py-1">
                  <span className="px-3 py-1 rounded-full bg-[#131b2e] border border-white/[0.06] text-[10px] font-bold tracking-wider text-[#94A3B8]">
                    {dayLabel}
                  </span>
                </div>
              )}

              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                {!isMe && (
                  <img
                    src={
                      senderProfile?.photoURL ||
                      otherUser?.photoURL ||
                      `https://api.dicebear.com/7.x/avataaars/svg?seed=${msg.senderId}`
                    }
                    alt=""
                    className="w-7 h-7 rounded-full object-cover border border-white/10 shrink-0 mb-1"
                    referrerPolicy="no-referrer"
                  />
                )}

                <div className={`max-w-[78%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  {!isMe && chat.type === 'group' && (
                    <span className="text-[10px] font-semibold text-[#5EC8FF] ml-2 mb-0.5">
                      {senderProfile?.displayName || 'Member'}
                    </span>
                  )}

                  <div
                    onClick={() => {
                      if (msg.isViewOnce) {
                        onOpenViewOnce(msg);
                        return;
                      }
                      setContextMsg({ msg, text: decrypted.text });
                    }}
                    className={`relative px-3.5 py-2.5 transition-transform active:scale-[0.99] cursor-pointer ${
                      isMe
                        ? 'liquid-privacy-gradient text-white rounded-[20px] rounded-br-[6px] shadow-[0_4px_16px_rgba(59,130,246,0.28)]'
                        : 'bg-[#131b2e] border border-white/[0.06] text-[#dae2fd] rounded-[20px] rounded-bl-[6px]'
                    }`}
                  >
                    {/* Reply Quote */}
                    {msg.replyTo && (
                      <div
                        className={`mb-2 px-2.5 py-1.5 rounded-xl border-l-2 text-xs ${
                          isMe
                            ? 'bg-black/20 border-white/60 text-white/90'
                            : 'bg-black/25 border-[#5EC8FF] text-[#94A3B8]'
                        }`}
                      >
                        <p className="font-bold text-[10px] opacity-90">{msg.replyTo.senderName}</p>
                        <p className="truncate text-[11px]">{msg.replyTo.content}</p>
                      </div>
                    )}

                    {/* Message Body */}
                    {msg.isViewOnce ? (
                      <div className="flex items-center gap-2.5 py-1">
                        <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
                          <Eye className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold">
                            {msg.viewedBy?.includes(currentUser?.uid || '')
                              ? isAr
                                ? 'تمت المشاهدة'
                                : 'Opened View-Once'
                              : isAr
                              ? 'اضغط للفتح مرة واحدة'
                              : 'View-Once Media'}
                          </p>
                          <p className="text-[10px] opacity-80">
                            {isAr ? 'مشفرة وتختفي بعد العرض' : 'Encrypted ephemeral media'}
                          </p>
                        </div>
                      </div>
                    ) : msg.type === 'poll' ? (
                      <PollMessageBubble
                        message={msg}
                        currentUserId={currentUser?.uid || ''}
                        onVote={onVotePoll}
                        isAr={isAr}
                      />
                    ) : msg.type === 'audio' ? (
                      <VoiceMessagePlayer
                        src={decrypted.text}
                        duration={msg.duration}
                        isMe={isMe}
                      />
                    ) : isImageFile ? (
                      <div className="space-y-1.5">
                        <img
                          src={decrypted.text}
                          alt={msg.fileMetadata?.name || 'Photo'}
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxImage(decrypted.text);
                          }}
                          className="rounded-xl max-h-64 w-full object-cover border border-white/10"
                        />
                        {msg.fileMetadata?.name && (
                          <p className="text-[11px] opacity-80 truncate">{msg.fileMetadata.name}</p>
                        )}
                      </div>
                    ) : isVideoFile ? (
                      <video
                        src={decrypted.text}
                        controls
                        playsInline
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-xl max-h-64 w-full bg-black"
                      />
                    ) : msg.type === 'file' ? (
                      <a
                        href={decrypted.text}
                        download={msg.fileMetadata?.name || 'encrypted-file'}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-black/20 border border-white/10"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">
                            {msg.fileMetadata?.name || 'Encrypted File'}
                          </p>
                          <p className="text-[10px] opacity-75">
                            {msg.fileMetadata?.size
                              ? `${(msg.fileMetadata.size / 1024).toFixed(1)} KB`
                              : 'Download'}
                          </p>
                        </div>
                      </a>
                    ) : (
                      <p
                        dir={rtl ? 'rtl' : 'ltr'}
                        className="text-[14px] leading-relaxed whitespace-pre-wrap break-words"
                      >
                        {decrypted.text}
                      </p>
                    )}

                    {/* Meta row */}
                    <div
                      className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
                        isMe ? 'text-white/80' : 'text-[#64748B]'
                      }`}
                    >
                      {msg.isEdited && <span>{isAr ? 'معدل' : 'edited'}</span>}
                      <span>{formatMsgTime(msg.createdAt)}</span>
                      {isMe &&
                        (msg.read || msg.isRead ? (
                          <CheckCheck className="w-3.5 h-3.5 text-white" />
                        ) : (
                          <Check className="w-3.5 h-3.5 text-white/75" />
                        ))}
                    </div>
                  </div>

                  {/* Reaction Badges */}
                  {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1 px-1">
                      {Object.entries(msg.reactions).map(([emoji, users]) => {
                        const userList = Array.isArray(users) ? users : [];
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => onReaction(msg.id, emoji)}
                            className={`px-2 py-0.5 rounded-full text-[11px] flex items-center gap-1 border cursor-pointer ${
                              userList.includes(currentUser?.uid || '')
                                ? 'bg-[#3B82F6]/25 border-[#5EC8FF]/50 text-[#dae2fd]'
                                : 'bg-[#131b2e] border-white/10 text-[#94A3B8]'
                            }`}
                          >
                            <span>{emoji}</span>
                            <span className="text-[10px] font-bold">{userList.length}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            </React.Fragment>
          );
        })}
        </AnimatePresence>

        {/* Live Typing Bubble */}
        <AnimatePresence>
          {typistNames.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-end gap-2"
            >
              <div className="px-3.5 py-2.5 rounded-[20px] rounded-bl-[6px] bg-[#131b2e] border border-white/[0.06] flex items-center gap-2">
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5EC8FF] lp-typing-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5EC8FF] lp-typing-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5EC8FF] lp-typing-dot" />
                </span>
                <span className="text-xs font-medium text-[#94A3B8]">
                  {typistNames[0]} {isAr ? 'يكتب...' : 'is typing...'}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* Reply / Edit Strip */}
      <AnimatePresence>
        {(replyingToMessage || editingMessage) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="shrink-0 bg-[#131b2e] border-t border-white/[0.08] px-4 py-2 flex items-center justify-between gap-3"
          >
            <div className="min-w-0 flex-1 border-l-2 border-[#5EC8FF] pl-2.5">
              <p className="text-[11px] font-bold text-[#5EC8FF]">
                {editingMessage
                  ? isAr
                    ? 'تعديل الرسالة'
                    : 'Editing Message'
                  : isAr
                  ? 'الرد على رسالة'
                  : 'Replying to message'}
              </p>
              <p className="text-xs text-[#94A3B8] truncate">
                {decryptChatText(
                  (editingMessage || replyingToMessage)!,
                  chat,
                  currentUser,
                  contacts,
                  activeGroupKey
                ).text}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setReplyingToMessage(null);
                setEditingMessage(null);
                if (editingMessage) setMessageInput('');
              }}
              className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-[#94A3B8] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Emoji Picker Drawer */}
      <AnimatePresence>
        {emojiOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="shrink-0 overflow-hidden border-t border-white/10 bg-[#0b1326]"
          >
            <EmojiPicker
              theme={EmojiTheme.DARK}
              width="100%"
              height={320}
              onEmojiClick={(emojiData) => setMessageInput(messageInput + emojiData.emoji)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Floating Pill Composer */}
      <div className="shrink-0 px-3 pt-2 pb-3 pb-safe bg-[#0b1326]/95 border-t border-white/[0.05]">
        {isBlocked ? (
          <div className="h-12 px-4 rounded-full bg-rose-500/10 border border-rose-500/25 flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-300">
              {isAr ? 'هذا المستخدم محظور' : 'You blocked this contact'}
            </span>
            <button
              type="button"
              onClick={() => otherId && onToggleBlockUser(otherId)}
              className="text-xs font-bold text-[#5EC8FF] cursor-pointer"
            >
              {isAr ? 'إلغاء الحظر' : 'Unblock'}
            </button>
          </div>
        ) : audioRecordingState === 'recording' ? (
          <div className="h-12 px-3 rounded-full bg-[#131b2e] border border-rose-500/40 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <span className="text-xs font-bold text-[#dae2fd] font-mono">
                {formatTimer(recordDuration)}
              </span>
              <span className="text-xs text-[#94A3B8]">
                {isAr ? 'جاري التسجيل...' : 'Recording voice...'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onCancelRecording}
                className="px-3 h-9 rounded-full bg-white/10 text-xs font-semibold text-[#dae2fd] cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={onStopRecording}
                className="w-9 h-9 rounded-full bg-rose-500 text-white flex items-center justify-center cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            </div>
          </div>
        ) : audioRecordingState === 'review' && previewAudio ? (
          <div className="px-3 py-2 rounded-[26px] bg-[#131b2e] border border-white/10 flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <VoiceMessagePlayer src={previewAudio.base64} duration={previewAudio.duration} isMe />
            </div>
            <button
              type="button"
              onClick={onCancelRecording}
              aria-label="Discard"
              className="w-10 h-10 rounded-full bg-white/10 text-rose-400 flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onSendVoiceMessage}
              aria-label="Send Voice"
              className="w-10 h-10 rounded-full liquid-privacy-gradient text-white flex items-center justify-center cursor-pointer"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onEmitTyping(false);
              onSendMessage(e);
            }}
            className="flex items-end gap-1.5 bg-[#131b2e]/95 border border-white/[0.08] rounded-[26px] p-1.5 shadow-lg"
          >
            <button
              type="button"
              onClick={() => setAttachMenuOpen(true)}
              aria-label="Attachments"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-[#dae2fd] hover:bg-white/10 shrink-0 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>

            <textarea
              rows={1}
              value={messageInput}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder={
                isViewOnceActive
                  ? isAr
                    ? 'رسالة للعرض مرة واحدة...'
                    : 'View-once mode active...'
                  : isAr
                  ? 'رسالة...'
                  : 'Message...'
              }
              className="flex-1 bg-transparent py-2.5 px-1 text-[14px] text-[#dae2fd] placeholder-[#64748B] focus:outline-none resize-none max-h-28 min-w-0"
            />

            <button
              type="button"
              onClick={() => setEmojiOpen((v) => !v)}
              aria-label="Emoji"
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                emojiOpen ? 'text-[#5EC8FF]' : 'text-[#94A3B8] hover:text-[#dae2fd]'
              }`}
            >
              <Smile className="w-5 h-5" />
            </button>

            {!messageInput.trim() && !editingMessage ? (
              <button
                type="button"
                onClick={onStartRecording}
                aria-label="Voice Note"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-[#5EC8FF] shrink-0 cursor-pointer"
              >
                <Mic className="w-5 h-5" />
              </button>
            ) : null}

            <button
              type="submit"
              disabled={!messageInput.trim()}
              aria-label="Send"
              className="w-10 h-10 rounded-full liquid-privacy-gradient disabled:opacity-40 text-white flex items-center justify-center shadow-[0_4px_14px_rgba(59,130,246,0.35)] shrink-0 active:scale-95 transition-all cursor-pointer"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
          </form>
        )}
      </div>

      {/* Attachment Action Sheet */}
      <AnimatePresence>
        {attachMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end md:items-center md:justify-center md:p-4"
            onClick={() => setAttachMenuOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full md:max-w-md rounded-t-[28px] md:rounded-[28px] bg-[#131b2e] border-t md:border border-white/10 p-5 pb-safe space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#dae2fd]">
                  {isAr ? 'إرفاق وميزات الخصوصية' : 'Encrypted Attachments & Tools'}
                </h3>
                <button
                  type="button"
                  onClick={() => setAttachMenuOpen(false)}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-[#dae2fd] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setAttachMenuOpen(false);
                    onPickPhoto();
                  }}
                  className="p-3.5 rounded-2xl bg-[#171f33] border border-white/[0.06] flex flex-col items-center gap-2 text-xs font-semibold text-[#dae2fd] cursor-pointer"
                >
                  <ImageIcon className="w-5 h-5 text-[#5EC8FF]" />
                  <span>{isAr ? 'صورة / فيديو' : 'Photo/Video'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAttachMenuOpen(false);
                    onPickFile();
                  }}
                  className="p-3.5 rounded-2xl bg-[#171f33] border border-white/[0.06] flex flex-col items-center gap-2 text-xs font-semibold text-[#dae2fd] cursor-pointer"
                >
                  <Paperclip className="w-5 h-5 text-[#A855F7]" />
                  <span>{isAr ? 'ملف' : 'File'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAttachMenuOpen(false);
                    onOpenPollModal();
                  }}
                  className="p-3.5 rounded-2xl bg-[#171f33] border border-white/[0.06] flex flex-col items-center gap-2 text-xs font-semibold text-[#dae2fd] cursor-pointer"
                >
                  <BarChart2 className="w-5 h-5 text-emerald-400" />
                  <span>{isAr ? 'استطلاع' : 'Poll'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsViewOnceActive(!isViewOnceActive);
                    setAttachMenuOpen(false);
                  }}
                  className={`p-3.5 rounded-2xl border flex flex-col items-center gap-2 text-xs font-semibold cursor-pointer ${
                    isViewOnceActive
                      ? 'bg-[#5EC8FF]/20 border-[#5EC8FF]/50 text-[#5EC8FF]'
                      : 'bg-[#171f33] border-white/[0.06] text-[#dae2fd]'
                  }`}
                >
                  <Flame className="w-5 h-5 text-amber-400" />
                  <span>{isViewOnceActive ? 'View-Once ON' : 'View-Once'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAttachMenuOpen(false);
                    onOpenDisappearingModal();
                  }}
                  className="p-3.5 rounded-2xl bg-[#171f33] border border-white/[0.06] flex flex-col items-center gap-2 text-xs font-semibold text-[#dae2fd] cursor-pointer"
                >
                  <Clock className="w-5 h-5 text-sky-400" />
                  <span>{isAr ? 'مؤقت الاختفاء' : 'Timer'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAttachMenuOpen(false);
                    onOpenScheduleModal();
                  }}
                  className="p-3.5 rounded-2xl bg-[#171f33] border border-white/[0.06] flex flex-col items-center gap-2 text-xs font-semibold text-[#dae2fd] cursor-pointer"
                >
                  <FolderArchive className="w-5 h-5 text-indigo-400" />
                  <span>{isAr ? 'جدولة' : 'Schedule'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message Context Menu Sheet */}
      <AnimatePresence>
        {contextMsg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end md:items-center md:justify-center md:p-4"
            onClick={() => setContextMsg(null)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full md:max-w-md rounded-t-[28px] md:rounded-[28px] bg-[#131b2e] border-t md:border border-white/10 p-5 pb-safe space-y-4 shadow-2xl"
            >
              {/* Quick Emoji Bar */}
              <div className="flex items-center justify-around bg-[#171f33] rounded-2xl py-2.5 border border-white/[0.06]">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onReaction(contextMsg.msg.id, emoji);
                      setContextMsg(null);
                    }}
                    className="w-10 h-10 rounded-full hover:bg-white/10 text-xl flex items-center justify-center cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setReplyingToMessage(contextMsg.msg);
                    setContextMsg(null);
                  }}
                  className="w-full h-11 px-4 rounded-xl bg-[#171f33] text-sm font-semibold text-[#dae2fd] flex items-center gap-3 cursor-pointer"
                >
                  <Reply className="w-4 h-4 text-[#5EC8FF]" />
                  <span>{isAr ? 'رد' : 'Reply'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleCopyText(contextMsg.text, contextMsg.msg.id);
                    setContextMsg(null);
                  }}
                  className="w-full h-11 px-4 rounded-xl bg-[#171f33] text-sm font-semibold text-[#dae2fd] flex items-center gap-3 cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-[#94A3B8]" />
                  <span>{copiedId === contextMsg.msg.id ? 'Copied' : isAr ? 'نسخ النص' : 'Copy'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTogglePinMessage(contextMsg.msg, contextMsg.text);
                    setContextMsg(null);
                  }}
                  className="w-full h-11 px-4 rounded-xl bg-[#171f33] text-sm font-semibold text-[#dae2fd] flex items-center gap-3 cursor-pointer"
                >
                  <Pin className="w-4 h-4 text-[#A855F7]" />
                  <span>
                    {contextMsg.msg.isPinned
                      ? isAr
                        ? 'إلغاء التثبيت'
                        : 'Unpin Message'
                      : isAr
                      ? 'تثبيت الرسالة'
                      : 'Pin Message'}
                  </span>
                </button>

                {contextMsg.msg.senderId === currentUser?.uid && contextMsg.msg.type === 'text' && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMessage(contextMsg.msg);
                      setMessageInput(contextMsg.text);
                      setContextMsg(null);
                    }}
                    className="w-full h-11 px-4 rounded-xl bg-[#171f33] text-sm font-semibold text-[#dae2fd] flex items-center gap-3 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4 text-[#5EC8FF]" />
                    <span>{isAr ? 'تعديل' : 'Edit Message'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onDeleteForMe(contextMsg.msg);
                    setContextMsg(null);
                  }}
                  className="w-full h-11 px-4 rounded-xl bg-[#171f33] text-sm font-semibold text-amber-300 flex items-center gap-3 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isAr ? 'حذف لدي فقط' : 'Delete for Me'}</span>
                </button>

                {(contextMsg.msg.senderId === currentUser?.uid || isUserAdminMe) && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteForEveryone(contextMsg.msg);
                      setContextMsg(null);
                    }}
                    className="w-full h-11 px-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-sm font-semibold text-rose-300 flex items-center gap-3 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{isAr ? 'حذف لدى الجميع' : 'Delete for Everyone'}</span>
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Thread Info & Safety Number Sheet */}
      <AnimatePresence>
        {infoSheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end md:items-center md:justify-center md:p-4"
            onClick={() => setInfoSheetOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full md:max-w-md max-h-[85dvh] overflow-y-auto rounded-t-[28px] md:rounded-[28px] bg-[#131b2e] border-t md:border border-white/10 p-5 pb-safe space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#dae2fd]">
                  {isAr ? 'تفاصيل وأمان المحادثة' : 'Chat Security & Controls'}
                </h3>
                <button
                  type="button"
                  onClick={() => setInfoSheetOpen(false)}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-[#dae2fd] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {showPeerProfileBanner && otherUser && (
                <DropBanner
                  variant="profile"
                  title={limitedDrops?.bannerTitle || 'Winter Cabin'}
                  subtitle={limitedDrops?.bannerSubtitle}
                  bannerImageUrl={otherUser.bannerURL}
                  appearance={peerBannerAppearance || undefined}
                  displayName={otherUser.displayName}
                  avatarSrc={
                    otherUser.photoURL ||
                    `https://api.dicebear.com/7.x/avataaars/svg?seed=${otherUser.uid}`
                  }
                  isOnline={Boolean(otherUser.isOnline)}
                  isEarlyAccess={!limitedDrops?.bannerDropPublic}
                  isAr={isAr}
                />
              )}

              <div className="p-4 rounded-2xl bg-[#060e20] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#94A3B8]">
                    SAFETY NUMBER / FINGERPRINT
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5EC8FF]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm tracking-widest text-[#dae2fd]">{safetyNumber}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyText(safetyNumber, 'safety')}
                    className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-[#94A3B8] hover:text-white cursor-pointer"
                  >
                    {copiedId === 'safety' ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setInfoSheetOpen(false);
                    onOpenMediaVault();
                  }}
                  className="w-full h-12 px-4 rounded-2xl bg-[#171f33] border border-white/[0.06] flex items-center justify-between text-sm font-semibold text-[#dae2fd] cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <ImageIcon className="w-4 h-4 text-[#5EC8FF]" />
                    {isAr ? 'خزنة الوسائط والملفات المشتركة' : 'Shared Media & Files Vault'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setInfoSheetOpen(false);
                    onOpenDisappearingModal();
                  }}
                  className="w-full h-12 px-4 rounded-2xl bg-[#171f33] border border-white/[0.06] flex items-center justify-between text-sm font-semibold text-[#dae2fd] cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-[#A855F7]" />
                    {isAr ? 'الرسائل ذاتية الاختفاء' : 'Disappearing Messages Timer'}
                  </span>
                  <span className="text-xs text-[#94A3B8]">
                    {chat.disappearingDuration ? `${Math.round(chat.disappearingDuration / 3600)}h` : 'Off'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onTogglePinChat(chat.id)}
                  className="w-full h-12 px-4 rounded-2xl bg-[#171f33] border border-white/[0.06] flex items-center justify-between text-sm font-semibold text-[#dae2fd] cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Pin className="w-4 h-4 text-[#5EC8FF]" />
                    {isPinned ? (isAr ? 'إلغاء تثبيت المحادثة' : 'Unpin Chat') : isAr ? 'تثبيت المحادثة' : 'Pin Chat'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleMuteChat(chat.id)}
                  className="w-full h-12 px-4 rounded-2xl bg-[#171f33] border border-white/[0.06] flex items-center justify-between text-sm font-semibold text-[#dae2fd] cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <VolumeX className="w-4 h-4 text-[#94A3B8]" />
                    {isMuted ? (isAr ? 'إلغاء الكتم' : 'Unmute Notifications') : isAr ? 'كتم الإشعارات' : 'Mute Notifications'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleArchiveChat(chat.id);
                    setInfoSheetOpen(false);
                  }}
                  className="w-full h-12 px-4 rounded-2xl bg-[#171f33] border border-white/[0.06] flex items-center justify-between text-sm font-semibold text-[#dae2fd] cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Archive className="w-4 h-4 text-amber-400" />
                    {isArchived ? (isAr ? 'استعادة من الأرشيف' : 'Restore from Vault') : isAr ? 'أرشفة في الخزنة' : 'Archive to Vault'}
                  </span>
                </button>

                {isDirect && otherId && (
                  <button
                    type="button"
                    onClick={() => onToggleBlockUser(otherId)}
                    className="w-full h-12 px-4 rounded-2xl bg-rose-500/15 border border-rose-500/25 flex items-center gap-3 text-sm font-semibold text-rose-300 cursor-pointer"
                  >
                    <ShieldBan className="w-4 h-4" />
                    <span>{isBlocked ? (isAr ? 'إلغاء حظر المستخدم' : 'Unblock Contact') : isAr ? 'حظر المستخدم' : 'Block Contact'}</span>
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Image Lightbox */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-[80] bg-black/95 flex items-center justify-center p-4"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => setLightboxImage(null)}
              className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </motion.button>
            <motion.img
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              src={lightboxImage}
              alt=""
              className="max-w-full max-h-[85dvh] rounded-2xl object-contain"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
