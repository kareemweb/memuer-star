import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import {
  MessageSquare,
  Sparkles,
  Phone,
  BrainCircuit,
  ShieldCheck,
  Shield,
  Film
} from 'lucide-react';
import { CallLog, ChatSession, FriendRequest, LimitedDropsConfig, Message as MessageType, UserProfile } from '../../types';
import { MemuerLogo } from '../MemuerLogo';
import { MobileTabId, MomentItem, UserMomentGroup } from './types';
import { MobileChatsTab } from './MobileChatsTab';
import { MobileMomentsTab } from './MobileMomentsTab';
import { MobileCallsTab } from './MobileCallsTab';
import { MobileAITab } from './MobileAITab';
import { MobileSecurityVaultTab } from './MobileSecurityVaultTab';
import { MobileChatThread } from './MobileChatThread';
import { FluidTabDock } from './FluidTabDock';
import { MobileNewChatSheet } from './MobileNewChatSheet';
import { MomentViewerModal } from './MomentViewerModal';
import { MomentCreatorModal } from './MomentCreatorModal';

interface LiquidPrivacyShellProps {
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
  searchResult?: UserProfile | null;
  onClearSearchResult?: () => void;
  limitedDrops?: LimitedDropsConfig | null;
  isWinterThemeEligible?: boolean;
  isWinterThemeActive?: boolean;
  hasChatBackup?: boolean;
  chatBackupUpdatedAt?: string | null;
  backupKeyMismatch?: boolean;
  onOpenChatBackupSetup?: () => void;
  onOpenChatBackupRestore?: () => void;
}

export const LiquidPrivacyShell: React.FC<LiquidPrivacyShellProps> = ({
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
  searchResult = null,
  onClearSearchResult,
  limitedDrops = null,
  isWinterThemeEligible = false,
  isWinterThemeActive = false,
  hasChatBackup = false,
  chatBackupUpdatedAt = null,
  backupKeyMismatch = false,
  onOpenChatBackupSetup,
  onOpenChatBackupRestore,
}) => {
  const [activeTab, setActiveTab] = useState<MobileTabId>('chats');
  const [visitedTabs, setVisitedTabs] = useState<Record<MobileTabId, boolean>>({
    chats: true,
    moments: false,
    calls: false,
    ai: false,
    privacy: false,
  });
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [isMomentCreatorOpen, setIsMomentCreatorOpen] = useState(false);
  const [viewerState, setViewerState] = useState<{ open: boolean; groupIdx: number; momentIdx: number }>({
    open: false,
    groupIdx: 0,
    momentIdx: 0,
  });
  const chatsSearchRef = useRef<HTMLInputElement | null>(null);

  const tabOrder: MobileTabId[] = ['chats', 'moments', 'calls', 'ai', 'privacy'];
  const activeTabIdx = tabOrder.indexOf(activeTab);
  const handleSelectTab = (nextTab: MobileTabId) => {
    if (nextTab === activeTab) return;
    setVisitedTabs((prev) => (prev[nextTab] ? prev : { ...prev, [nextTab]: true }));
    setActiveTab(nextTab);
  };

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

    // Put current user's group first, then unviewed, then newest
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

  const tabSubtitle: Record<MobileTabId, string> = {
    chats: isAr ? 'المحادثات' : 'CHATS',
    moments: isAr ? 'اللحظات' : 'MOMENTS',
    calls: isAr ? 'المكالمات' : 'CALLS',
    ai: isAr ? 'الذكاء الاصطناعي' : 'MEMUER AI',
    privacy: isAr ? 'الخصوصية' : 'SECURITY VAULT',
  };

  const handleOpenChatWithUser = (targetUserId: string) => {
    const existing = chats.find(
      (c) => c.type === 'direct' && c.participants.includes(targetUserId)
    );
    if (existing) {
      setActiveChat(existing);
      return;
    }
    const contact = contacts.find((c) => c.uid === targetUserId);
    if (contact) {
      onStartDM(contact);
    }
  };

  const handleRedialLog = (log: CallLog, callType: 'voice' | 'video') => {
    const targetChat = chats.find((c) => c.id === log.chatId);
    if (targetChat) {
      setActiveChat(targetChat);
      setTimeout(() => onStartCall(callType), 120);
      return;
    }
    const targetId = log.callerId === currentUser?.uid ? log.receiverId : log.callerId;
    const contact = contacts.find((c) => c.uid === targetId);
    if (contact) {
      onStartDM(contact);
      setTimeout(() => onStartCall(callType), 220);
    }
  };

  const navItems: Array<{ id: MobileTabId; label: string; icon: React.ReactNode }> = [
    { id: 'chats', label: isAr ? 'المحادثات' : 'Chats', icon: <MessageSquare className="w-[22px] h-[22px]" /> },
    { id: 'moments', label: isAr ? 'اللحظات' : 'Moments', icon: <Sparkles className="w-[22px] h-[22px]" /> },
    { id: 'calls', label: isAr ? 'المكالمات' : 'Calls', icon: <Phone className="w-[22px] h-[22px]" /> },
    { id: 'ai', label: isAr ? 'الذكاء' : 'AI', icon: <BrainCircuit className="w-[22px] h-[22px]" /> },
    { id: 'privacy', label: isAr ? 'الخصوصية' : 'Privacy', icon: <ShieldCheck className="w-[22px] h-[22px]" /> },
  ];

  const getTabLayerStyle = (tabId: MobileTabId): React.CSSProperties => {
    const idx = tabOrder.indexOf(tabId);
    const delta = idx - activeTabIdx;
    const isActive = delta === 0;
    const shiftPct = delta === 0 ? 0 : delta > 0 ? 8 : -8;
    const dirShift = isAr ? -shiftPct : shiftPct;
    return {
      transform: `translate3d(${dirShift}%, 0, 0)`,
      opacity: isActive ? 1 : 0,
      visibility: isActive ? 'visible' : 'hidden',
      pointerEvents: isActive ? 'auto' : 'none',
      zIndex: isActive ? 2 : 1,
      transition:
        'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear ' +
        (isActive ? '0ms' : '220ms'),
    };
  };

  return (
    <MotionConfig reducedMotion="user">
    <div
      className={`relative z-10 flex flex-col w-full h-[100dvh] bg-[#0b1326] text-[#dae2fd] overflow-hidden font-montserrat ${
        isWinterThemeActive ? 'theme-winter-cabin wc-shell-canvas' : ''
      }`}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Subtle Static Ambient Aura (zero CSS blur filters for 120fps mobile scroll) */}
      {!isWinterThemeActive && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
          <div className="absolute -top-28 -left-24 w-[360px] h-[360px] bg-[radial-gradient(circle,rgba(59,130,246,0.13)_0%,transparent_70%)]" />
          <div className="absolute -bottom-28 -right-24 w-[380px] h-[380px] bg-[radial-gradient(circle,rgba(168,85,247,0.11)_0%,transparent_70%)]" />
        </div>
      )}

      {/* Top Solid Crisp Header (zero blur cost over scrolling chat list) */}
      <header
        className={`shrink-0 border-b px-4 py-2.5 pt-safe z-20 ${
          isWinterThemeActive
            ? 'bg-[#090f1e]/92 border-amber-200/15'
            : 'bg-[#0b1326] border-white/[0.06]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 min-h-[44px]">
          <div className="flex items-center gap-2.5 min-w-0">
            <MemuerLogo variant="favicon" size={32} className="shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="text-[19px] font-extrabold tracking-tight" dir="ltr">
                <span className="text-[#dae2fd]">Memue</span>
                <span className="liquid-privacy-gradient-text">r</span>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={activeTab}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="text-[10px] font-bold tracking-[0.14em] text-[#5EC8FF]"
                >
                  {tabSubtitle[activeTab]}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={onOpenPopcornLobby}
              aria-label="Popcorn Cinema"
              className="w-10 h-10 rounded-full bg-[#171f33] border border-amber-400/25 flex items-center justify-center text-amber-300 hover:bg-amber-500/15 transition-colors cursor-pointer"
            >
              <Film className="w-4.5 h-4.5" />
            </motion.button>

            {isUserAdminMe && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={onOpenAdminPanel}
                aria-label="Admin Console"
                className="w-10 h-10 rounded-full liquid-privacy-gradient flex items-center justify-center text-white shadow-[0_2px_12px_rgba(59,130,246,0.35)] cursor-pointer"
              >
                <Shield className="w-4.5 h-4.5" />
              </motion.button>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => handleSelectTab('privacy')}
              aria-label="Profile & Security Vault"
              className="w-9 h-9 rounded-full overflow-hidden border border-[#5EC8FF]/50 shrink-0 cursor-pointer"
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
        </div>
      </header>

      {/* Main Active Tab View — Kept-Alive Pure GPU Layers (Zero Remount Lag) */}
      <main className="relative z-10 flex-1 min-h-0 overflow-hidden">
        <div
          style={getTabLayerStyle('chats')}
          className="absolute inset-0 flex flex-col min-h-0 overflow-hidden will-change-transform"
        >
          <MobileChatsTab
            currentUser={currentUser}
            chats={chats}
            contacts={contacts}
            momentGroups={momentGroups}
            lastReadMap={lastReadMap}
            isAr={isAr}
            onSelectChat={(chat) => setActiveChat(chat)}
            onOpenMomentViewer={(groupIdx, momentIdx = 0) =>
              setViewerState({ open: true, groupIdx, momentIdx })
            }
            onOpenCreateMoment={() => setIsMomentCreatorOpen(true)}
            onOpenNewChat={() => setIsNewChatOpen(true)}
            onOpenSavedMessages={onOpenSavedMessages}
            onToggleAppLock={onToggleAppLock}
            onToggleArchiveChat={onToggleArchiveChat}
            searchInputRef={chatsSearchRef}
            limitedDrops={limitedDrops}
            isWinterThemeActive={isWinterThemeActive}
          />
        </div>

        {visitedTabs.moments && (
          <div
            style={getTabLayerStyle('moments')}
            className="absolute inset-0 flex flex-col min-h-0 overflow-hidden will-change-transform"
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
          </div>
        )}

        {visitedTabs.calls && (
          <div
            style={getTabLayerStyle('calls')}
            className="absolute inset-0 flex flex-col min-h-0 overflow-hidden will-change-transform"
          >
            <MobileCallsTab
              currentUser={currentUser}
              callLogs={callLogs}
              isAr={isAr}
              onRedialLog={handleRedialLog}
              onOpenPopcornLobby={onOpenPopcornLobby}
            />
          </div>
        )}

        {visitedTabs.ai && (
          <div
            style={getTabLayerStyle('ai')}
            className="absolute inset-0 flex flex-col min-h-0 overflow-hidden will-change-transform"
          >
            <MobileAITab
              currentUser={currentUser}
              isAr={isAr}
              isAIDisabled={isAIDisabled}
            />
          </div>
        )}

        {visitedTabs.privacy && (
          <div
            style={getTabLayerStyle('privacy')}
            className="absolute inset-0 flex flex-col min-h-0 overflow-hidden will-change-transform"
          >
            <MobileSecurityVaultTab
              currentUser={currentUser}
              isAr={isAr}
              setLanguage={setLanguage}
              isUserAdminMe={isUserAdminMe}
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
              onOpenContactModal={onOpenContactModal}
              onOpenTerms={onOpenTerms}
              onLogout={onLogout}
              limitedDrops={limitedDrops}
              isWinterThemeEligible={isWinterThemeEligible}
              isWinterThemeActive={isWinterThemeActive}
              hasChatBackup={hasChatBackup}
              chatBackupUpdatedAt={chatBackupUpdatedAt}
              backupKeyMismatch={backupKeyMismatch}
              onOpenChatBackupSetup={onOpenChatBackupSetup}
              onOpenChatBackupRestore={onOpenChatBackupRestore}
            />
          </div>
        )}
      </main>

      {/* Bottom 5-Tab Floating Opaque Icon-Only Rounded Dock with Fluid Elastic Bubble Animation */}
      <FluidTabDock
        items={navItems}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isAr={isAr}
        isWinterThemeActive={isWinterThemeActive}
      />

      {/* Fullscreen Chat Thread Overlay with Slide-In / Slide-Out */}
      <AnimatePresence>
        {activeChat && !activeChat.id.startsWith('ai_') && (
          <MobileChatThread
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
        )}
      </AnimatePresence>

      {/* New Chat / Directory / Friend Requests / Create Group Sheet */}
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
        }}
        onFindByUid={onFindByUid}
        onSendFriendRequest={onSendFriendRequest}
        onAcceptFriendRequest={onAcceptFriendRequest}
        onDeclineFriendRequest={onDeclineFriendRequest}
        onOpenSavedMessages={() => {
          onOpenSavedMessages();
          setIsNewChatOpen(false);
        }}
        onOpenAI={() => {
          setIsNewChatOpen(false);
          handleSelectTab('ai');
        }}
        groupName={groupName}
        setGroupName={setGroupName}
        selectedForGroup={selectedForGroup}
        setSelectedForGroup={setSelectedForGroup}
        onCreateGroup={() => {
          onCreateGroup();
          setIsNewChatOpen(false);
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
