import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Lock,
  ShieldCheck,
  Pin,
  VolumeX,
  CheckCheck,
  PhoneIncoming,
  Camera,
  Plus,
  Users,
  Bookmark,
  Archive,
  SquarePen,
  Sparkles,
  Image as ImageIcon,
  ShieldAlert
} from 'lucide-react';
import { ChatSession, LimitedDropsConfig, UserProfile } from '../../types';
import { resolveBannerAppearance, shouldShowBannerOnSurface } from '../../lib/bannerAppearance';
import { BannerSnowOverlay, ChatCardSnowCap } from '../BannerSnowOverlay';
import {
  UserMomentGroup,
  formatChatRowTimestamp,
  isArabicDominant
} from './types';

type ChatFilterChip = 'all' | 'unread' | 'groups' | 'vault';

interface MobileChatsTabProps {
  currentUser: UserProfile | null;
  chats: ChatSession[];
  contacts: UserProfile[];
  momentGroups: UserMomentGroup[];
  lastReadMap: Record<string, number>;
  isAr: boolean;
  onSelectChat: (chat: ChatSession) => void;
  onOpenMomentViewer: (groupIdx: number, momentIdx?: number) => void;
  onOpenCreateMoment: () => void;
  onOpenNewChat: () => void;
  onOpenSavedMessages: () => void;
  onToggleAppLock: () => void;
  onToggleArchiveChat: (chatId: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  embedded?: boolean;
  activeChatId?: string | null;
  limitedDrops?: LimitedDropsConfig | null;
  isWinterThemeActive?: boolean;
}

const getTsMs = (ts: any): number => {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts?.toMillis === 'function') return ts.toMillis();
  if (typeof ts?.seconds === 'number') return ts.seconds * 1000;
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

export const MobileChatsTab: React.FC<MobileChatsTabProps> = ({
  currentUser,
  chats,
  contacts,
  momentGroups,
  lastReadMap,
  isAr,
  onSelectChat,
  onOpenMomentViewer,
  onOpenCreateMoment,
  onOpenNewChat,
  onOpenSavedMessages,
  onToggleAppLock,
  onToggleArchiveChat,
  searchInputRef,
  embedded = false,
  activeChatId = null,
  limitedDrops = null,
  isWinterThemeActive = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<ChatFilterChip>('all');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTopRef = useRef(0);
  const scrollAccumRef = useRef(0);
  const isHiddenRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const scrollElRef = useRef<HTMLDivElement | null>(null);
  const fabLabelRef = useRef<HTMLSpanElement | null>(null);

  const setScrolledFlag = (hidden: boolean) => {
    if (isHiddenRef.current === hidden) return;
    isHiddenRef.current = hidden;
    if (rootRef.current) {
      rootRef.current.dataset.scrolled = hidden ? '1' : '0';
    }
  };

  useEffect(() => {
    const measure = () => {
      if (fabLabelRef.current && rootRef.current) {
        const w = fabLabelRef.current.getBoundingClientRect().width;
        if (w > 0) {
          const offset = Math.round(w + 12.5);
          rootRef.current.style.setProperty('--lp-fab-offset', `${offset}px`);
        }
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isAr]);

  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      scrollAccumRef.current = 0;
      setScrolledFlag(false);
    }
  }, [searchQuery]);

  const handleListScroll = () => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const el = scrollElRef.current;
      if (!el) return;
      const currentTop = Math.max(0, el.scrollTop);
      const delta = currentTop - lastScrollTopRef.current;
      lastScrollTopRef.current = currentTop;

      if (searchQuery.trim().length > 0 || currentTop <= 18) {
        scrollAccumRef.current = 0;
        setScrolledFlag(false);
        return;
      }

      if ((delta > 0 && scrollAccumRef.current < 0) || (delta < 0 && scrollAccumRef.current > 0)) {
        scrollAccumRef.current = delta;
      } else {
        scrollAccumRef.current += delta;
      }

      if (scrollAccumRef.current > 10 && currentTop > 32) {
        scrollAccumRef.current = 0;
        setScrolledFlag(true);
      } else if (scrollAccumRef.current < -8) {
        scrollAccumRef.current = 0;
        setScrolledFlag(false);
      }
    });
  };

  const myMomentGroupIdx = momentGroups.findIndex((g) => g.ownerId === currentUser?.uid);
  const myMomentGroup = myMomentGroupIdx >= 0 ? momentGroups[myMomentGroupIdx] : null;
  const otherMomentGroups = momentGroups
    .map((group, originalIndex) => ({ group, originalIndex }))
    .filter(({ group }) => group.ownerId !== currentUser?.uid);

  const visibleChats = useMemo(() => {
    const pinnedSet = new Set(currentUser?.preferences?.pinnedChats || []);
    const mutedSet = new Set(currentUser?.preferences?.mutedChats || []);

    return chats
      .filter((c) => !c.id.startsWith('ai_') && !c.participants.includes('memuer-ai'))
      .map((chat) => {
        const isDirect = chat.type === 'direct';
        const otherId = isDirect ? chat.participants.find((id) => id !== currentUser?.uid) : undefined;
        const otherUser = otherId ? contacts.find((u) => u.uid === otherId) : undefined;
        const title =
          chat.type === 'saved'
            ? isAr
              ? 'الرسائل المحفوظة'
              : 'Saved Vault'
            : isDirect
            ? otherUser?.displayName || (otherId === 'system-support' ? 'Memuer Support' : 'Syncing Contact')
            : chat.name || (isAr ? 'مجموعة مشفرة' : 'Encrypted Group');

        const updatedMs = getTsMs(chat.lastMessageAt) || getTsMs(chat.updatedAt) || getTsMs(chat.createdAt);
        const lastReadMs = lastReadMap[chat.id] || 0;
        const isUnread =
          chat.type !== 'saved' &&
          updatedMs > 0 &&
          lastReadMs > 0
            ? updatedMs > lastReadMs
            : false;

        const isArchived = Boolean(currentUser?.uid && chat.archivedBy?.includes(currentUser.uid));
        const isPinned = pinnedSet.has(chat.id);
        const isMuted = mutedSet.has(chat.id);
        const typistIds = Object.entries(chat.typing || {})
          .filter(([id, val]) => id !== currentUser?.uid && Boolean(val))
          .map(([id]) => id);
        const typistName =
          typistIds.length > 0
            ? contacts.find((u) => u.uid === typistIds[0])?.displayName?.split(' ')[0] || 'Someone'
            : null;

        return {
          chat,
          isDirect,
          otherUser,
          title,
          updatedMs,
          isUnread,
          isArchived,
          isPinned,
          isMuted,
          typistName,
        };
      })
      .filter((item) => {
        if (activeFilter === 'vault') {
          return item.isArchived || item.chat.type === 'saved';
        }
        if (item.isArchived) return false;
        if (activeFilter === 'unread' && !item.isUnread) return false;
        if (activeFilter === 'groups' && item.chat.type !== 'group') return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            item.title.toLowerCase().includes(q) ||
            (item.chat.lastMessage || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.updatedMs - a.updatedMs;
      });
  }, [chats, contacts, currentUser, lastReadMap, activeFilter, searchQuery, isAr]);

  const unreadTotalCount = useMemo(
    () =>
      chats.filter((c) => {
        if (c.id.startsWith('ai_') || c.participants.includes('memuer-ai') || c.type === 'saved') return false;
        if (currentUser?.uid && c.archivedBy?.includes(currentUser.uid)) return false;
        const updatedMs = getTsMs(c.lastMessageAt) || getTsMs(c.updatedAt);
        const lastReadMs = lastReadMap[c.id] || 0;
        return lastReadMs > 0 && updatedMs > lastReadMs;
      }).length,
    [chats, currentUser?.uid, lastReadMap]
  );

  const filterChips: Array<{ id: ChatFilterChip; label: string; dot?: boolean; icon?: React.ReactNode }> = [
    { id: 'all', label: isAr ? 'الكل' : 'All Chats' },
    { id: 'unread', label: isAr ? 'غير مقروء' : 'Unread', dot: unreadTotalCount > 0 },
    { id: 'groups', label: isAr ? 'المجموعات' : 'Groups' },
    { id: 'vault', label: isAr ? 'الخزنة' : 'Vault', icon: <Lock className="w-3 h-3" /> },
  ];

  return (
    <div
      ref={rootRef}
      data-scrolled="0"
      data-rtl={isAr ? '1' : '0'}
      className="lp-chats-root flex-1 flex flex-col min-h-0 relative font-montserrat"
    >
      {embedded && (
        <div className="shrink-0 px-4 pt-4 pb-2 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[17px] font-bold text-[#dae2fd] tracking-tight">
              {isAr ? 'المحادثات وجهات الاتصال' : 'Chats & Contacts'}
            </h2>
            <p className="text-[11px] font-medium text-[#64748B]">
              {isAr ? 'تشفير تام من طرف لطرف' : 'End-to-end encrypted threads'}
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onOpenNewChat}
            className="h-9 px-3.5 rounded-full liquid-privacy-gradient text-white text-xs font-semibold flex items-center gap-1.5 shadow-[0_4px_14px_rgba(59,130,246,0.3)] cursor-pointer shrink-0"
          >
            <SquarePen className="w-3.5 h-3.5" />
            <span>{isAr ? 'جديد' : 'New Chat'}</span>
          </motion.button>
        </div>
      )}

      {/* Search Bar stays permanently pinned at the top */}
      <div className="lp-chats-sticky-search shrink-0 relative z-30 px-4 pt-2 pb-2 bg-[#0b1326]">
        <div className="relative flex items-center bg-[#131b2e] border border-white/[0.08] rounded-full h-11 px-3.5 focus-within:border-[#5EC8FF]/50 transition-colors duration-200 shadow-inner">
          <Lock className="w-4 h-4 text-[#64748B] shrink-0 mr-2.5" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? 'ابحث في المحادثات أو الخزنة...' : 'Search chats or encrypted vault'}
            className="flex-1 bg-transparent text-[13px] font-medium text-[#dae2fd] placeholder-[#64748B] focus:outline-none min-w-0"
          />
          <ShieldCheck className="w-4 h-4 text-[#5EC8FF]/70 shrink-0 ml-2" />
        </div>
      </div>

      {/* Scroll region stays fixed full height so hiding filter chips causes ZERO layout reflow */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {/* Overlay Filter Chips Bar (slides smoothly right under the pinned search bar, ZERO React re-renders) */}
        <div className="lp-chats-header-overlay absolute top-0 inset-x-0 z-20 px-4 pt-0.5 pb-2.5 bg-[#0b1326] after:pointer-events-none after:absolute after:inset-x-0 after:-bottom-3 after:h-3 after:bg-gradient-to-b after:from-[#0b1326]/90 after:to-transparent">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {filterChips.map((chip) => {
              const active = activeFilter === chip.id;
              return (
                <motion.button
                  key={chip.id}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  onClick={() => setActiveFilter(chip.id)}
                  className={`relative h-9 px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 shrink-0 cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'bg-[#171f33] text-[#94A3B8] border border-white/[0.06] hover:text-[#dae2fd]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="lp-chats-filter-pill"
                      transition={{ type: 'spring', stiffness: 320, damping: 28, mass: 0.9 }}
                      className="absolute inset-0 rounded-full liquid-privacy-gradient shadow-[0_4px_14px_rgba(59,130,246,0.32)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {chip.icon}
                    <span>{chip.label}</span>
                    {chip.dot && (
                      <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-white' : 'bg-[#5EC8FF]'}`} />
                    )}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        <div
          ref={scrollElRef}
          onScroll={handleListScroll}
          className={`lp-chat-scroll-layer h-full overflow-y-auto px-4 pt-[54px] space-y-4 no-scrollbar overscroll-contain ${
            embedded ? 'pb-4' : 'pb-[calc(env(safe-area-inset-bottom,0px)+144px)]'
          }`}
        >

        {/* Encrypted Moments Horizontal Strip */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#94A3B8]">
              {isAr ? 'اللحظات المشفرة' : 'ENCRYPTED MOMENTS'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#171f33] border border-[#A855F7]/25 text-[10px] font-semibold text-[#C084FC]">
              {isAr ? '24 ساعة تلقائياً' : '24h Ephemeral'}
            </span>
          </div>

          <div className="flex items-start gap-3.5 overflow-x-auto no-scrollbar py-1">
            {/* You / Add Moment Circle */}
            <div className="flex flex-col items-center gap-1.5 shrink-0 w-[62px]">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (myMomentGroup && myMomentGroupIdx >= 0) {
                      onOpenMomentViewer(myMomentGroupIdx, 0);
                    } else {
                      onOpenCreateMoment();
                    }
                  }}
                  className={`w-14 h-14 rounded-full p-[2px] flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                    myMomentGroup
                      ? 'liquid-privacy-gradient shadow-[0_0_16px_rgba(94,200,255,0.28)]'
                      : 'bg-[#131b2e] border border-white/10'
                  }`}
                >
                  {myMomentGroup ? (
                    <img
                      src={
                        currentUser?.photoURL ||
                        `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.uid}`
                      }
                      alt="You"
                      className="w-full h-full rounded-full object-cover border-2 border-[#0b1326]"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Camera className="w-5 h-5 text-[#94A3B8]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenCreateMoment();
                  }}
                  aria-label="Add Moment"
                  className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#5EC8FF] text-[#060e20] border-2 border-[#0b1326] flex items-center justify-center shadow-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
                </button>
              </div>
              <span className="text-[11px] font-medium text-[#94A3B8] truncate max-w-full">
                {isAr ? 'لحظتك' : 'You'}
              </span>
            </div>

            {/* Active Contact Moments */}
            {otherMomentGroups.map(({ group, originalIndex }) => (
              <button
                key={group.ownerId}
                type="button"
                onClick={() => onOpenMomentViewer(originalIndex, 0)}
                className="flex flex-col items-center gap-1.5 shrink-0 w-[62px] active:scale-95 transition-transform cursor-pointer"
              >
                <div className="relative">
                  <div
                    className={`w-14 h-14 rounded-full p-[2px] ${
                      group.hasUnviewed
                        ? 'liquid-privacy-gradient shadow-[0_0_14px_rgba(94,200,255,0.25)]'
                        : 'bg-[#334155]'
                    }`}
                  >
                    <img
                      src={group.avatar}
                      alt={group.username}
                      className="w-full h-full rounded-full object-cover border-2 border-[#0b1326]"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  {group.isOnline && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#10B981] border-2 border-[#0b1326]" />
                  )}
                </div>
                <span className="text-[11px] font-medium text-[#dae2fd] truncate max-w-full">
                  {group.username.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Vault Quick Actions when Vault Filter Active */}
        <AnimatePresence>
          {activeFilter === 'vault' && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-2 gap-2.5"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onOpenSavedMessages}
                className="p-3.5 rounded-[18px] bg-[#131b2e]/90 border border-white/[0.08] flex items-center gap-3 text-left transition-colors hover:bg-[#171f33] cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl liquid-privacy-gradient flex items-center justify-center text-white shrink-0">
                  <Bookmark className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#dae2fd] truncate">
                    {isAr ? 'الرسائل المحفوظة' : 'Saved Vault'}
                  </p>
                  <p className="text-[10px] text-[#94A3B8] truncate">
                    {isAr ? 'ملاحظاتك المشفرة' : 'Personal notes'}
                  </p>
                </div>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onToggleAppLock}
                className="p-3.5 rounded-[18px] bg-[#131b2e]/90 border border-white/[0.08] flex items-center gap-3 text-left transition-colors hover:bg-[#171f33] cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-[#1E293B] border border-white/10 flex items-center justify-center text-[#5EC8FF] shrink-0">
                  <Lock className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#dae2fd] truncate">
                    {isAr ? 'قفل التطبيق' : 'App Lock'}
                  </p>
                  <p className="text-[10px] text-[#94A3B8] truncate">
                    {isAr ? 'PIN أو نمط' : 'PIN / Pattern'}
                  </p>
                </div>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat Thread List */}
        <section className={isWinterThemeActive ? 'space-y-[26px] pt-6' : 'space-y-2'}>
          {visibleChats.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="py-12 px-5 rounded-[22px] bg-[#131b2e]/75 border border-white/[0.06] text-center space-y-3"
            >
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#171f33] border border-white/10 flex items-center justify-center text-[#5EC8FF]">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#dae2fd]">
                  {activeFilter === 'vault'
                    ? isAr
                      ? 'لا توجد محادثات مؤرشفة'
                      : 'Vault & Archive Clear'
                    : isAr
                    ? 'لا توجد محادثات بعد'
                    : 'No Encrypted Threads Yet'}
                </p>
                <p className="text-xs text-[#94A3B8]">
                  {isAr
                    ? 'اضغط على محادثة جديدة للبدء مع جهات اتصالك.'
                    : 'Tap New Chat below to find people or launch a group.'}
                </p>
              </div>
            </motion.div>
          ) : (
            visibleChats.map(
              (
                {
                  chat,
                  isDirect,
                  otherUser,
                  title,
                  updatedMs,
                  isUnread,
                  isArchived,
                  isPinned,
                  isMuted,
                  typistName,
                },
                idx
              ) => {
                const lastText = chat.lastMessage || (isAr ? 'تم تأسيس قناة مشفرة' : 'Encrypted channel active');
                const rtlPreview = isArabicDominant(lastText);
                const isCallEndedText =
                  lastText.toLowerCase().includes('call') || lastText.includes('مكالمة');
                const isPhotoText =
                  lastText.includes('📸') ||
                  lastText.toLowerCase().includes('photo') ||
                  lastText.toLowerCase().includes('image');

                const initials = title
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase())
                  .join('');

                const hasBannerDrop = Boolean(
                  isDirect && shouldShowBannerOnSurface(otherUser, limitedDrops, 'chats')
                );
                const bannerAppearance = hasBannerDrop
                  ? resolveBannerAppearance(otherUser, limitedDrops)
                  : null;
                const bannerPhoto = hasBannerDrop && otherUser?.bannerURL ? otherUser.bannerURL : null;

                return (
                  <motion.div
                    key={chat.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, delay: Math.min(idx * 0.025, 0.15), ease: [0.16, 1, 0.3, 1] }}
                    whileTap={{ scale: 0.985 }}
                    className="relative"
                  >
                    {isWinterThemeActive && <ChatCardSnowCap variant={idx} seed={chat.id} />}
                    <div
                      onClick={() => onSelectChat(chat)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') onSelectChat(chat);
                      }}
                      className={`lp-chat-row relative overflow-hidden w-full flex items-center gap-3 px-4 py-3 rounded-[28px] border transition-colors cursor-pointer ${
                        bannerPhoto ? 'min-h-[76px]' : ''
                      } ${
                        activeChatId === chat.id
                          ? hasBannerDrop
                            ? `bg-[#090e1c]/55 ${bannerAppearance?.activeBorderClass || 'border-[#5EC8FF]/70 shadow-[0_4px_20px_rgba(94,200,255,0.2)]'}`
                            : 'bg-[#1b2745] border-[#5EC8FF]/45 shadow-[0_4px_18px_rgba(94,200,255,0.12)]'
                          : bannerPhoto
                          ? `bg-[#090e1c]/45 ${bannerAppearance?.borderClass || 'border-[#FDE68A]/35 hover:border-[#FDE68A]/60'}`
                          : hasBannerDrop
                          ? `bg-gradient-to-r from-[#131b2e]/95 via-[#2a1a18]/70 to-[#131b2e]/95 ${bannerAppearance?.borderClass || 'border-[#FDE68A]/25 hover:border-[#FDE68A]/45'}`
                          : isPinned
                          ? 'bg-[#171f33]/95 border-[#5EC8FF]/20 hover:bg-[#1c2640]'
                          : 'bg-[#131b2e]/90 border-white/[0.06] hover:bg-[#171f33]'
                      }`}
                    >
                    {bannerPhoto && (
                      <>
                        <img
                          src={bannerPhoto}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          style={{ objectPosition: bannerAppearance?.objectPosition || '50% 50%' }}
                          className={`${
                            bannerAppearance?.photoCoverClass ||
                            'absolute -inset-px !w-[calc(100%+2px)] !h-[calc(100%+2px)] min-w-full min-h-full max-w-none pointer-events-none select-none object-cover'
                          } opacity-78`}
                        />
                        <div
                          aria-hidden="true"
                          className={`absolute inset-0 pointer-events-none transition-colors ${
                            bannerAppearance?.overlayClass ||
                            'bg-gradient-to-r from-[#060b18]/32 via-[#080f22]/18 to-[#080f22]/6'
                          }`}
                        />
                      </>
                    )}

                    {isWinterThemeActive && <BannerSnowOverlay compact seed={chat.id} />}

                    {/* Avatar */}
                    <div className="relative z-10 shrink-0">
                      {chat.type === 'saved' ? (
                        <div className="w-12 h-12 rounded-full liquid-privacy-gradient flex items-center justify-center text-white">
                          <Bookmark className="w-5 h-5" />
                        </div>
                      ) : !isDirect ? (
                        <div className="w-12 h-12 rounded-full bg-[#1E293B] border border-white/10 flex items-center justify-center text-[#A855F7] font-bold text-sm">
                          <Users className="w-5 h-5" />
                        </div>
                      ) : otherUser?.photoURL ? (
                        <img
                          src={otherUser.photoURL}
                          alt={title}
                          className={`w-12 h-12 rounded-full object-cover ${
                            bannerPhoto ? 'border-2 border-white/30 shadow-md' : 'border border-white/10'
                          }`}
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-[#1E293B] border border-white/10 flex items-center justify-center text-[#dae2fd] font-bold text-sm">
                          {initials || 'M'}
                        </div>
                      )}

                      {isDirect && otherUser?.isOnline && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#10B981] border-2 border-[#0b1326]" />
                      )}
                      {!isDirect && chat.type === 'group' && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0b1326] border border-white/15 flex items-center justify-center">
                          <Users className="w-2.5 h-2.5 text-[#5EC8FF]" />
                        </span>
                      )}
                    </div>

                    {/* Text Body */}
                    <div className={`relative z-10 flex-1 min-w-0 space-y-0.5 ${bannerPhoto ? 'drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]' : ''}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            dir="auto"
                            style={
                              hasBannerDrop && bannerAppearance?.nameColor
                                ? { color: bannerAppearance.nameColor }
                                : undefined
                            }
                            className={`text-[15px] font-semibold truncate ${
                              bannerPhoto ? 'text-white' : 'text-[#dae2fd]'
                            }`}
                          >
                            {title}
                          </span>
                          {isPinned && <Pin className="w-3.5 h-3.5 text-[#5EC8FF] shrink-0" />}
                          {isMuted && <VolumeX className="w-3.5 h-3.5 text-[#64748B] shrink-0" />}
                          {otherUser?.isHiddenFromDirectory && (
                            <ShieldAlert className="w-3 h-3 text-[#A855F7] shrink-0" />
                          )}
                        </div>

                        <span
                          className={`text-[11px] font-medium shrink-0 ${
                            isUnread ? 'text-[#5EC8FF] font-semibold' : bannerPhoto ? 'text-[#e2e8f0]' : 'text-[#64748B]'
                          }`}
                        >
                          {formatChatRowTimestamp(updatedMs)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        {typistName ? (
                          <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#5EC8FF] truncate">
                            <span className="truncate">
                              {isAr ? `${typistName} يكتب` : `${typistName} is typing`}
                            </span>
                            <span className="flex items-center gap-0.5 shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#5EC8FF] lp-typing-dot" />
                              <span className="w-1.5 h-1.5 rounded-full bg-[#5EC8FF] lp-typing-dot" />
                              <span className="w-1.5 h-1.5 rounded-full bg-[#5EC8FF] lp-typing-dot" />
                            </span>
                          </div>
                        ) : (
                          <p
                            dir={rtlPreview ? 'rtl' : 'ltr'}
                            className={`text-[13px] truncate flex items-center gap-1.5 ${
                              isUnread
                                ? 'text-white font-medium'
                                : bannerPhoto
                                ? 'text-[#e2e8f0]'
                                : 'text-[#94A3B8]'
                            }`}
                          >
                            {isCallEndedText && <PhoneIncoming className="w-3.5 h-3.5 text-[#5EC8FF] shrink-0" />}
                            {isPhotoText && <ImageIcon className="w-3.5 h-3.5 text-[#A855F7] shrink-0" />}
                            <span className="truncate">{lastText}</span>
                          </p>
                        )}

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isArchived && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleArchiveChat(chat.id);
                              }}
                              className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold text-[#5EC8FF] flex items-center gap-1 cursor-pointer"
                            >
                              <Archive className="w-3 h-3" />
                              <span>{isAr ? 'إلغاء' : 'Unarchive'}</span>
                            </button>
                          )}
                          {isUnread ? (
                            <span className="min-w-[20px] h-5 px-1.5 rounded-full liquid-privacy-gradient text-[11px] font-bold text-white flex items-center justify-center shadow-sm">
                              1
                            </span>
                          ) : (
                            <CheckCheck className={`w-4 h-4 ${bannerPhoto ? 'text-[#FDE68A]' : 'text-[#5EC8FF]/70'}`} />
                          )}
                        </div>
                      </div>
                    </div>
                    </div>
                  </motion.div>
                );
              }
            )
          )}
        </section>
        </div>
      </div>

      {/* Floating Radiant "New Chat" Action Pill (CSS data-scrolled driven, zero React re-render, zero filter lag) */}
      {!embedded && (
        <div
          className={`fixed bottom-[calc(env(safe-area-inset-bottom,0px)+88px)] ${
            isAr ? 'left-4' : 'right-4'
          } z-30 pointer-events-none`}
        >
          {/* Static ambient glow circle pinned behind icon (zero animated shadow cost) */}
          <span
            aria-hidden="true"
            className={`absolute top-0 ${
              isAr ? 'left-0' : 'right-0'
            } w-[52px] h-[52px] rounded-full shadow-[0_6px_22px_rgba(59,130,246,0.48)] pointer-events-none`}
          />
          <button
            type="button"
            onClick={onOpenNewChat}
            aria-label={isAr ? 'محادثة جديدة' : 'New Chat'}
            className="lp-chats-fab-btn pointer-events-auto h-[52px] ps-[15.5px] pe-[20px] rounded-full liquid-privacy-gradient text-white font-semibold text-sm flex items-center cursor-pointer active:scale-95"
          >
            <SquarePen className="w-[21px] h-[21px] shrink-0" />
            <span
              ref={fabLabelRef}
              className="lp-chats-fab-label ms-2 whitespace-nowrap"
            >
              {isAr ? 'محادثة جديدة' : 'New Chat'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
