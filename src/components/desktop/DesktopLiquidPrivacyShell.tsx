import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import {
  MessageSquare,
  Sparkles,
  Phone,
  BrainCircuit,
  ShieldCheck,
  Shield,
  Film,
  Headphones,
  SquarePen,
  Lock,
  X
} from 'lucide-react';
import { CallLog, ChatSession, FriendRequest, LimitedDropsConfig, Message as MessageType, UserProfile } from '../../types';
import { MemuerLogo } from '../MemuerLogo';
import { MobileTabId, MomentItem, UserMomentGroup } from '../mobile/types';
import { MobileChatsTab } from '../mobile/MobileChatsTab';
import { MobileMomentsTab } from '../mobile/MobileMomentsTab';
import { MobileCallsTab } from '../mobile/MobileCallsTab';
import { MobileAITab } from '../mobile/MobileAITab';
import { MobileSecurityVaultTab } from '../mobile/MobileSecurityVaultTab';
import { MobileChatThread } from '../mobile/MobileChatThread';
import { MobileNewChatSheet } from '../mobile/MobileNewChatSheet';
import { MomentViewerModal } from '../mobile/MomentViewerModal';
import { MomentCreatorModal } from '../mobile/MomentCreatorModal';

interface SystemAnnouncementData {
  active?: boolean;
  emoji?: string;
  title?: string;
  message?: string;
  badge?: string;
  theme?: string;
  createdAt?: number;
}

interface DesktopLiquidPrivacyShellProps {
  currentUser: UserProfile | null;
  chats: ChatSession[];
  activeChat: ChatSession | null;
  setActiveChat: (chat: ChatSession | null) => void;
  contacts: UserProfile[];
  messages: MessageType[];
  moments: MomentItem[];
  callLogs: CallLog[];
  friendRequests: FriendRequest[];
  lastReadMap: Record<string, number>;
  activeGroupKey: string | null;
  isAr: boolean;
  setLanguage: (lang: 'en' | 'ar') => void;
  isUserAdminMe: boolean;
  isUserCallCenterMe: boolean;
  incomingCallCount?: number;
  isAIDisabled: boolean;
  appLockSecret: string;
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
  onStartDM: (other: UserProfile) => void;
  onFindByUid: (term: string) => void;
  onSendFriendRequest: (uid: string) => void;
  onAcceptFriendRequest: (req: FriendRequest) => void;
  onDeclineFriendRequest: (reqId: string) => void;
  onOpenSavedMessages: () => void;
  groupName: string;
  setGroupName: (val: string) => void;
  selectedForGroup: string[];
  setSelectedForGroup: React.Dispatch<React.SetStateAction<string[]>>;
  onCreateGroup: () => void;
  onOpenPopcornLobby: () => void;
  onOpenAdminPanel: () => void;
  onOpenCallCenterPanel: () => void;
  onOpenCallCenterCall: () => void;
  onOpenContactModal: () => void;
  onOpenTerms: () => void;
  onToggleAppLock: () => void;
  onOpenAppLockSetup: () => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onResetKeyPair: () => Promise<void>;
  onHandleProfilePhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onHandleBannerPhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCropCurrentBanner?: () => void;
  onRemoveBannerPhoto: () => Promise<void>;
  uploadingBanner?: boolean;
  onLogout: () => void;
  systemAnnouncement?: SystemAnnouncementData;
  dismissedSystemAnnouncementAt?: number | null;
  onDismissSystemAnnouncement?: (createdAt: number) => void;
  searchResult?: UserProfile | null;
  onClearSearchResult?: () => void;
  limitedDrops?: LimitedDropsConfig | null;
  isWinterThemeEligible?: boolean;
  isWinterThemeActive?: boolean;
}

export const DesktopLiquidPrivacyShell: React.FC<DesktopLiquidPrivacyShellProps> = ({
  currentUser,
  chats,
  activeChat,
  setActiveChat,
  contacts,
  messages,
  moments,
  callLogs,
  friendRequests,
  lastReadMap,
  activeGroupKey,
  isAr,
  setLanguage,
  isUserAdminMe,
  isUserCallCenterMe,
  incomingCallCount = 0,
  isAIDisabled,
  appLockSecret,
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
  onStartDM,
  onFindByUid,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onOpenSavedMessages,
  groupName,
  setGroupName,
  selectedForGroup,
  setSelectedForGroup,
  onCreateGroup,
  onOpenPopcornLobby,
  onOpenAdminPanel,
  onOpenCallCenterPanel,
  onOpenCallCenterCall,
  onOpenContactModal,
  onOpenTerms,
  onToggleAppLock,
  onOpenAppLockSetup,
  onUpdateProfile,
  onResetKeyPair,
  onHandleProfilePhotoChange,
  onHandleBannerPhotoChange,
  onCropCurrentBanner,
  onRemoveBannerPhoto,
  uploadingBanner = false,
  onLogout,
  systemAnnouncement,
  dismissedSystemAnnouncementAt,
  onDismissSystemAnnouncement,
  searchResult = null,
  onClearSearchResult,
  limitedDrops = null,
  isWinterThemeEligible = false,
  isWinterThemeActive = false,
}) => {
  const [desktopMode, setDesktopMode] = useState<MobileTabId>('chats');
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [isMomentCreatorOpen, setIsMomentCreatorOpen] = useState(false);
  const [viewerState, setViewerState] = useState<{ open: boolean; groupIdx: number; momentIdx: number }>({
    open: false,
    groupIdx: 0,
    momentIdx: 0,
  });
  const chatsSearchRef = useRef<HTMLInputElement | null>(null);

  const momentGroups: UserMomentGroup[] = useMemo(() => {
    const byOwner = new Map<string, MomentItem[]>();
    moments.forEach((m) => {
      const list = byOwner.get(m.ownerId) || [];
      list.push(m);
      byOwner.set(m.ownerId, list);
    });

    const groups: UserMomentGroup[] = [];
    byOwner.forEach((items, ownerId) => {
      const sorted = [...items].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      const profile =
        ownerId === currentUser?.uid
          ? currentUser
          : contacts.find((c) => c.uid === ownerId);
      const latest = sorted[sorted.length - 1];
      const hasUnviewed = sorted.some(
        (m) => !(m.viewedBy || []).includes(currentUser?.uid || '')
      );
      groups.push({
        ownerId,
        username: profile?.displayName || latest.username || 'User',
        avatar:
          profile?.photoURL ||
          latest.avatar ||
          `https://api.dicebear.com/7.x/avataaars/svg?seed=${ownerId}`,
        isOnline: Boolean(profile?.isOnline),
        moments: sorted,
        hasUnviewed,
      });
    });

    return groups.sort((a, b) => {
      if (a.ownerId === currentUser?.uid) return -1;
      if (b.ownerId === currentUser?.uid) return 1;
      if (a.hasUnviewed !== b.hasUnviewed) return a.hasUnviewed ? -1 : 1;
      return (
        new Date(b.moments[b.moments.length - 1].createdAt).getTime() -
        new Date(a.moments[a.moments.length - 1].createdAt).getTime()
      );
    });
  }, [moments, contacts, currentUser]);

  const handleSelectChat = (chat: ChatSession) => {
    setActiveChat(chat);
    setDesktopMode('chats');
  };

  const handleOpenChatWithUser = (targetUserId: string) => {
    const existing = chats.find(
      (c) => c.type === 'direct' && c.participants.includes(targetUserId)
    );
    if (existing) {
      setActiveChat(existing);
      setDesktopMode('chats');
      return;
    }
    const contact = contacts.find((c) => c.uid === targetUserId);
    if (contact) {
      onStartDM(contact);
      setDesktopMode('chats');
    }
  };

  const handleRedialLog = (log: CallLog, callType: 'voice' | 'video') => {
    const targetChat = chats.find((c) => c.id === log.chatId);
    if (targetChat) {
      setActiveChat(targetChat);
      setDesktopMode('chats');
      setTimeout(() => onStartCall(callType), 120);
      return;
    }
    const targetId = log.callerId === currentUser?.uid ? log.receiverId : log.callerId;
    const contact = contacts.find((c) => c.uid === targetId);
    if (contact) {
      onStartDM(contact);
      setDesktopMode('chats');
      setTimeout(() => onStartCall(callType), 220);
    }
  };

  const navItems: Array<{ id: MobileTabId; label: string; icon: React.ReactNode }> = [
    { id: 'chats', label: isAr ? 'المحادثات' : 'Chats', icon: <MessageSquare className="w-5 h-5" /> },
    { id: 'moments', label: isAr ? 'اللحظات' : 'Moments', icon: <Sparkles className="w-5 h-5" /> },
    { id: 'calls', label: isAr ? 'المكالمات' : 'Calls', icon: <Phone className="w-5 h-5" /> },
    { id: 'ai', label: isAr ? 'الذكاء' : 'AI', icon: <BrainCircuit className="w-5 h-5" /> },
    { id: 'privacy', label: isAr ? 'الخصوصية' : 'Privacy', icon: <ShieldCheck className="w-5 h-5" /> },
  ];

  const announcementActive = Boolean(systemAnnouncement?.active);
  const announcementCreatedAt = systemAnnouncement?.createdAt ?? 1719999999999;
  const showAnnouncement = announcementActive && dismissedSystemAnnouncementAt !== announcementCreatedAt;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative z-10 flex w-full h-[100dvh] bg-[#0b1326] text-[#dae2fd] overflow-hidden font-montserrat p-3.5 gap-3.5 ${
          isWinterThemeActive ? 'theme-winter-cabin wc-shell-canvas' : ''
        }`}
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {/* Subtle Ambient Liquid Privacy Aura */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
          <div className="lp-ambient-orb-a absolute -top-28 -left-24 w-96 h-96 rounded-full bg-[#3B82F6]/10 blur-[110px]" />
          <div className="lp-ambient-orb-b absolute -bottom-28 -right-20 w-[420px] h-[420px] rounded-full bg-[#A855F7]/10 blur-[120px]" />
        </div>

        {/* Column 1: Left Vertical Quick-Buttons Rail */}
        <aside className="relative z-10 w-[80px] shrink-0 liquid-privacy-bar border border-white/[0.08] rounded-[28px] py-4 px-2 flex flex-col items-center justify-between shadow-2xl">
          <div className="flex flex-col items-center gap-4 w-full">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                setActiveChat(null);
                setDesktopMode('chats');
              }}
              title="Memuer"
              aria-label="Memuer Home"
              className="w-12 h-12 rounded-2xl bg-[#131b2e] border border-white/[0.08] flex items-center justify-center shadow-inner hover:border-[#5EC8FF]/40 transition-colors cursor-pointer"
            >
              <MemuerLogo variant="favicon" size={30} />
            </motion.button>

            {/* Primary 5 Quick Navigation Buttons */}
            <nav className="flex flex-col items-center gap-1.5 w-full" aria-label="Workspace Navigation">
              {navItems.map((item) => {
                const active = desktopMode === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    onClick={() => setDesktopMode(item.id)}
                    title={item.label}
                    className={`relative w-full py-2 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                      active ? 'text-white' : 'text-[#64748B] hover:text-[#dae2fd] hover:bg-white/[0.04]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="lp-desktop-rail-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        className="absolute inset-0 rounded-2xl liquid-privacy-gradient shadow-[0_4px_16px_rgba(59,130,246,0.34)]"
                      />
                    )}
                    <span className="relative z-10 inline-flex">{item.icon}</span>
                    <span className="relative z-10 text-[10px] font-semibold whitespace-nowrap leading-none">
                      {item.label}
                    </span>
                  </motion.button>
                );
              })}
            </nav>
          </div>

          {/* Lower Utility & Role Cluster */}
          <div className="flex flex-col items-center gap-2.5 pt-3 border-t border-white/[0.06] w-full">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={onOpenPopcornLobby}
              aria-label="Popcorn Cinema"
              title={isAr ? 'سينما Popcorn' : 'Popcorn Cinema'}
              className="w-11 h-11 rounded-2xl bg-[#171f33] border border-amber-400/25 flex items-center justify-center text-amber-300 hover:bg-amber-500/15 transition-colors cursor-pointer"
            >
              <Film className="w-5 h-5" />
            </motion.button>

            {isUserCallCenterMe && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={onOpenCallCenterPanel}
                aria-label={isAr ? 'مساحة مركز الاتصال' : 'Call Center Workspace'}
                title={isAr ? 'مركز الاتصال (طاقم العمل)' : 'Call Center Workspace'}
                className="relative w-11 h-11 rounded-2xl bg-[#171f33] border border-pink-400/35 flex items-center justify-center text-pink-300 hover:bg-pink-500/15 transition-colors cursor-pointer"
              >
                <Headphones className={`w-5 h-5 ${incomingCallCount > 0 ? 'animate-bounce text-pink-200' : ''}`} />
                {incomingCallCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-[#0b1326] shadow-sm">
                    {incomingCallCount}
                  </span>
                )}
              </motion.button>
            )}

            {isUserAdminMe && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={onOpenAdminPanel}
                aria-label="Admin Console"
                title={isAr ? 'لوحة تحكم الإدارة' : 'Admin Console'}
                className="w-11 h-11 rounded-2xl liquid-privacy-gradient flex items-center justify-center text-white shadow-[0_2px_14px_rgba(59,130,246,0.35)] cursor-pointer"
              >
                <Shield className="w-5 h-5" />
              </motion.button>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setDesktopMode('privacy')}
              aria-label="Security Vault & Profile"
              title={currentUser?.displayName || 'Profile & Security Vault'}
              className={`w-10 h-10 rounded-full overflow-hidden border-2 transition-colors cursor-pointer ${
                desktopMode === 'privacy' ? 'border-[#5EC8FF]' : 'border-white/20 hover:border-[#5EC8FF]/60'
              }`}
            >
              <img
                src={
                  currentUser?.photoURL ||
                  `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.uid}`
                }
                alt={currentUser?.displayName || 'User'}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </motion.button>
          </div>
        </aside>

        {/* Column 2: Persistent Middle-Left Chats & Contacts Side Column */}
        <section
          aria-label="Chats and Contacts"
          className="relative z-10 w-[348px] xl:w-[376px] shrink-0 bg-[#131b2e]/78 backdrop-blur-2xl border border-white/[0.07] rounded-[28px] flex flex-col min-h-0 overflow-hidden shadow-2xl"
        >
          <MobileChatsTab
            embedded
            activeChatId={activeChat?.id || null}
            currentUser={currentUser}
            chats={chats}
            contacts={contacts}
            momentGroups={momentGroups}
            lastReadMap={lastReadMap}
            isAr={isAr}
            onSelectChat={handleSelectChat}
            onOpenMomentViewer={(groupIdx, momentIdx = 0) =>
              setViewerState({ open: true, groupIdx, momentIdx })
            }
            onOpenCreateMoment={() => setIsMomentCreatorOpen(true)}
            onOpenNewChat={() => setIsNewChatOpen(true)}
            onOpenSavedMessages={() => {
              onOpenSavedMessages();
              setDesktopMode('chats');
            }}
            onToggleAppLock={onToggleAppLock}
            onToggleArchiveChat={onToggleArchiveChat}
            searchInputRef={chatsSearchRef}
            limitedDrops={limitedDrops}
          />
        </section>

        {/* Column 3: Main Right Workspace (Active Chat, Clean Empty State, or Selected Mode) */}
        <main className="relative z-10 flex-1 min-w-0 bg-[#131b2e]/55 backdrop-blur-2xl border border-white/[0.07] rounded-[28px] flex flex-col min-h-0 overflow-hidden shadow-2xl">
          {showAnnouncement && systemAnnouncement && (
            <div className="shrink-0 bg-[#171f33]/95 border-b border-white/[0.08] px-5 py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xl shrink-0">{systemAnnouncement.emoji || '🛡️'}</span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#dae2fd] truncate">
                    {systemAnnouncement.title}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] truncate">
                    {systemAnnouncement.message}
                  </p>
                </div>
              </div>
              {onDismissSystemAnnouncement && (
                <button
                  type="button"
                  onClick={() => onDismissSystemAnnouncement(announcementCreatedAt)}
                  aria-label="Dismiss announcement"
                  className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-[#94A3B8] hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {desktopMode === 'moments' && (
              <motion.div
                key="desktop-moments"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="flex-1 flex flex-col min-h-0 overflow-hidden"
              >
                <MobileMomentsTab
                  currentUser={currentUser}
                  momentGroups={momentGroups}
                  isAr={isAr}
                  onOpenCreateMoment={() => setIsMomentCreatorOpen(true)}
                  onOpenViewer={(groupIdx, momentIdx = 0) =>
                    setViewerState({ open: true, groupIdx, momentIdx })
                  }
                />
              </motion.div>
            )}

            {desktopMode === 'calls' && (
              <motion.div
                key="desktop-calls"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="flex-1 flex flex-col min-h-0 overflow-hidden"
              >
                <MobileCallsTab
                  currentUser={currentUser}
                  callLogs={callLogs}
                  isAr={isAr}
                  isUserCallCenterMe={isUserCallCenterMe}
                  incomingCallCount={incomingCallCount}
                  onRedialLog={handleRedialLog}
                  onOpenSupportCall={onOpenCallCenterCall}
                  onOpenCallCenterPanel={onOpenCallCenterPanel}
                  onOpenPopcornLobby={onOpenPopcornLobby}
                />
              </motion.div>
            )}

            {desktopMode === 'ai' && (
              <motion.div
                key="desktop-ai"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="flex-1 flex flex-col min-h-0 overflow-hidden"
              >
                <MobileAITab
                  currentUser={currentUser}
                  isAr={isAr}
                  isAIDisabled={isAIDisabled}
                />
              </motion.div>
            )}

            {desktopMode === 'privacy' && (
              <motion.div
                key="desktop-privacy"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="flex-1 flex flex-col min-h-0 overflow-hidden"
              >
                <MobileSecurityVaultTab
                  currentUser={currentUser}
                  isAr={isAr}
                  setLanguage={setLanguage}
                  isUserAdminMe={isUserAdminMe}
                  isUserCallCenterMe={isUserCallCenterMe}
                  appLockSecret={appLockSecret}
                  onToggleAppLock={onToggleAppLock}
                  onOpenAppLockSetup={onOpenAppLockSetup}
                  onUpdateProfile={onUpdateProfile}
                  onResetKeyPair={onResetKeyPair}
                  onHandleProfilePhotoChange={onHandleProfilePhotoChange}
                  onHandleBannerPhotoChange={onHandleBannerPhotoChange}
                  onCropCurrentBanner={onCropCurrentBanner}
                  onRemoveBannerPhoto={onRemoveBannerPhoto}
                  uploadingBanner={uploadingBanner}
                  onOpenAdminPanel={onOpenAdminPanel}
                  onOpenCallCenterPanel={onOpenCallCenterPanel}
                  onOpenContactModal={onOpenContactModal}
                  onOpenTerms={onOpenTerms}
                  onLogout={onLogout}
                  limitedDrops={limitedDrops}
                  isWinterThemeEligible={isWinterThemeEligible}
                  isWinterThemeActive={isWinterThemeActive}
                />
              </motion.div>
            )}

            {desktopMode === 'chats' && activeChat && !activeChat.id.startsWith('ai_') && (
              <motion.div
                key={`desktop-thread-${activeChat.id}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="flex-1 flex flex-col min-h-0 overflow-hidden"
              >
                <MobileChatThread
                  embedded
                  key={activeChat.id}
                  chat={activeChat}
                  currentUser={currentUser}
                  contacts={contacts}
                  messages={messages}
                  activeGroupKey={activeGroupKey}
                  isAr={isAr}
                  isUserAdminMe={isUserAdminMe}
                  messageInput={messageInput}
                  setMessageInput={setMessageInput}
                  onSendMessage={onSendMessage}
                  replyingToMessage={replyingToMessage}
                  setReplyingToMessage={setReplyingToMessage}
                  editingMessage={editingMessage}
                  setEditingMessage={setEditingMessage}
                  onReaction={onReaction}
                  onTogglePinMessage={onTogglePinMessage}
                  onDeleteForMe={onDeleteForMe}
                  onDeleteForEveryone={onDeleteForEveryone}
                  onVotePoll={onVotePoll}
                  onOpenViewOnce={onOpenViewOnce}
                  isViewOnceActive={isViewOnceActive}
                  setIsViewOnceActive={setIsViewOnceActive}
                  audioRecordingState={audioRecordingState}
                  recordDuration={recordDuration}
                  previewAudio={previewAudio}
                  onStartRecording={onStartRecording}
                  onStopRecording={onStopRecording}
                  onCancelRecording={onCancelRecording}
                  onSendVoiceMessage={onSendVoiceMessage}
                  onOpenPollModal={onOpenPollModal}
                  onOpenDisappearingModal={onOpenDisappearingModal}
                  onOpenMediaVault={onOpenMediaVault}
                  onOpenScheduleModal={onOpenScheduleModal}
                  onPickPhoto={onPickPhoto}
                  onPickFile={onPickFile}
                  onStartCall={onStartCall}
                  onTogglePinChat={onTogglePinChat}
                  onToggleMuteChat={onToggleMuteChat}
                  onToggleArchiveChat={onToggleArchiveChat}
                  onToggleBlockUser={onToggleBlockUser}
                  onEmitTyping={onEmitTyping}
                  onBack={() => setActiveChat(null)}
                  limitedDrops={limitedDrops}
                  isWinterThemeActive={isWinterThemeActive}
                />
              </motion.div>
            )}

            {desktopMode === 'chats' && (!activeChat || activeChat.id.startsWith('ai_')) && (
              <motion.div
                key="desktop-empty-chat"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="flex-1 flex flex-col items-center justify-center p-8 text-center relative overflow-hidden"
              >
                <div className="pointer-events-none absolute w-80 h-80 rounded-full bg-[#3B82F6]/10 blur-[90px]" />

                <div className="relative z-10 max-w-md flex flex-col items-center space-y-5">
                  <div className="w-20 h-20 rounded-[26px] bg-[#171f33] border border-white/[0.08] shadow-[0_12px_36px_rgba(0,0,0,0.35)] flex items-center justify-center">
                    <MemuerLogo variant="favicon" size={44} />
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-2xl font-extrabold tracking-tight text-[#dae2fd] text-balance">
                      {isAr ? 'اختر محادثة للبدء' : 'Your Encrypted Chat Space'}
                    </h2>
                    <p className="text-sm leading-relaxed text-[#94A3B8]">
                      {isAr
                        ? 'اختر أي محادثة من القائمة الجانبية أو ابدأ محادثة جديدة مشفرة بالكامل.'
                        : 'Select a conversation from the side list or start a new end-to-end encrypted chat.'}
                    </p>
                  </div>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setIsNewChatOpen(true)}
                    className="h-12 px-6 rounded-full liquid-privacy-gradient text-white font-semibold text-sm flex items-center gap-2.5 shadow-[0_8px_28px_rgba(59,130,246,0.38)] cursor-pointer"
                  >
                    <SquarePen className="w-4.5 h-4.5" />
                    <span>{isAr ? 'محادثة جديدة' : 'New Chat'}</span>
                  </motion.button>

                  <p className="text-[11px] font-medium text-[#64748B] flex items-center gap-1.5 pt-1">
                    <Lock className="w-3.5 h-3.5 text-[#5EC8FF]" />
                    <span>
                      {isAr ? 'تشفير تام من طرف لطرف · NaCl ECDH-256' : 'Zero-Knowledge E2EE · NaCl ECDH-256'}
                    </span>
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* New Chat / Directory / Friend Requests / Create Group Dialog */}
        <MobileNewChatSheet
          isOpen={isNewChatOpen}
          onClose={() => setIsNewChatOpen(false)}
          currentUser={currentUser}
          chats={chats}
          contacts={contacts}
          friendRequests={friendRequests}
          searchResult={searchResult}
          onClearSearchResult={onClearSearchResult}
          isAr={isAr}
          onStartDM={(u) => {
            onStartDM(u);
            setIsNewChatOpen(false);
            setDesktopMode('chats');
          }}
          onFindByUid={onFindByUid}
          onSendFriendRequest={onSendFriendRequest}
          onAcceptFriendRequest={onAcceptFriendRequest}
          onDeclineFriendRequest={onDeclineFriendRequest}
          onOpenSavedMessages={() => {
            onOpenSavedMessages();
            setIsNewChatOpen(false);
            setDesktopMode('chats');
          }}
          onOpenAI={() => {
            setIsNewChatOpen(false);
            setDesktopMode('ai');
          }}
          groupName={groupName}
          setGroupName={setGroupName}
          selectedForGroup={selectedForGroup}
          setSelectedForGroup={setSelectedForGroup}
          onCreateGroup={() => {
            onCreateGroup();
            setIsNewChatOpen(false);
            setDesktopMode('chats');
          }}
          limitedDrops={limitedDrops}
        />

        {/* Edge-to-Edge 24h Moment Viewer */}
        <MomentViewerModal
          groups={momentGroups}
          initialGroupIndex={viewerState.groupIdx}
          initialMomentIndex={viewerState.momentIdx}
          isOpen={viewerState.open && momentGroups.length > 0}
          onClose={() => setViewerState((prev) => ({ ...prev, open: false }))}
          currentUser={currentUser}
          chats={chats}
          contacts={contacts}
          isUserAdminMe={isUserAdminMe}
          isAr={isAr}
          onOpenChatWithUser={handleOpenChatWithUser}
        />

        {/* 24h Moment Creator */}
        <MomentCreatorModal
          isOpen={isMomentCreatorOpen}
          onClose={() => setIsMomentCreatorOpen(false)}
          currentUser={currentUser}
          isAr={isAr}
        />
      </div>
    </MotionConfig>
  );
};
