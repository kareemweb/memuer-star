import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Search,
  UserPlus,
  Users,
  Check,
  MessageSquare,
  Sparkles,
  Bookmark,
  ShieldCheck,
  Clock,
  Send
} from 'lucide-react';
import { ChatSession, FriendRequest, LimitedDropsConfig, UserProfile } from '../../types';
import { resolveBannerAppearance, shouldShowBannerOnSurface } from '../../lib/bannerAppearance';

interface MobileNewChatSheetProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  chats: ChatSession[];
  contacts: UserProfile[];
  friendRequests: FriendRequest[];
  searchResult: UserProfile | null;
  onClearSearchResult?: () => void;
  isAr: boolean;
  onStartDM: (user: UserProfile) => void;
  onFindByUid: (term: string) => void;
  onSendFriendRequest: (uid: string) => void;
  onAcceptFriendRequest: (req: FriendRequest) => void;
  onDeclineFriendRequest: (reqId: string) => void;
  onOpenSavedMessages: () => void;
  onOpenAI: () => void;
  groupName: string;
  setGroupName: (v: string) => void;
  selectedForGroup: string[];
  setSelectedForGroup: React.Dispatch<React.SetStateAction<string[]>>;
  onCreateGroup: () => void;
  limitedDrops?: LimitedDropsConfig | null;
}

export const MobileNewChatSheet: React.FC<MobileNewChatSheetProps> = ({
  isOpen,
  onClose,
  currentUser,
  chats,
  contacts,
  friendRequests,
  searchResult,
  onClearSearchResult,
  isAr,
  onStartDM,
  onFindByUid,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onOpenSavedMessages,
  onOpenAI,
  groupName,
  setGroupName,
  selectedForGroup,
  setSelectedForGroup,
  onCreateGroup,
  limitedDrops = null,
}) => {
  const [sheetTab, setSheetTab] = useState<'people' | 'requests' | 'group'>('people');
  const [queryText, setQueryText] = useState('');
  const [groupQuery, setGroupQuery] = useState('');
  const [sentRequestUids, setSentRequestUids] = useState<string[]>([]);

  const friendUidSet = useMemo(() => {
    const set = new Set<string>();
    chats.forEach((chat) => {
      if (chat.type === 'direct') {
        chat.participants.forEach((pid) => {
          if (
            pid &&
            pid !== currentUser?.uid &&
            pid !== 'memuer-ai' &&
            pid !== 'system-support' &&
            pid !== 'memuer-support'
          ) {
            set.add(pid);
          }
        });
      }
    });
    return set;
  }, [chats, currentUser?.uid]);

  const hasMessageAnyoneAbility = Boolean(
    currentUser?.canMessageAnyone ||
      currentUser?.role === 'admin' ||
      currentUser?.role === 'owner' ||
      currentUser?.role === 'headowner' ||
      currentUser?.email === 'koke.kozkoz@gmail.com'
  );

  const canMessageUser = (uid: string) => friendUidSet.has(uid) || hasMessageAnyoneAbility;

  const filteredContacts = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return contacts.filter((c) => {
      if (c.uid === currentUser?.uid) return false;
      if (c.isHiddenFromDirectory && !friendUidSet.has(c.uid)) return false;
      if (!q) return true;
      return (
        c.displayName?.toLowerCase().includes(q) ||
        c.uid?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q)
      );
    });
  }, [contacts, currentUser?.uid, queryText, friendUidSet]);

  const friendContacts = useMemo(() => {
    const q = groupQuery.trim().toLowerCase();
    return contacts.filter((c) => {
      if (!c.uid || c.uid === currentUser?.uid) return false;
      if (!friendUidSet.has(c.uid)) return false;
      if (!q) return true;
      return c.displayName?.toLowerCase().includes(q) || c.uid.toLowerCase().includes(q);
    });
  }, [contacts, currentUser?.uid, friendUidSet, groupQuery]);

  const handleCloseSheet = () => {
    onClearSearchResult?.();
    onClose();
  };

  const handleSendRequest = (uid: string) => {
    setSentRequestUids((prev) => (prev.includes(uid) ? prev : [...prev, uid]));
    onSendFriendRequest(uid);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex flex-col justify-end md:items-center md:justify-center md:p-4 font-montserrat">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleCloseSheet}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: '100%', opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 w-full md:max-w-lg max-h-[86dvh] bg-[#0F172A]/95 backdrop-blur-3xl border-t md:border border-white/12 rounded-t-[28px] md:rounded-[28px] flex flex-col overflow-hidden shadow-2xl pb-safe"
          >
            {/* Drag Handle */}
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mt-3 mb-2 shrink-0 md:hidden" />

            {/* Header */}
            <div className="px-4 pb-3 flex items-center justify-between border-b border-white/8 shrink-0">
              <div>
                <h3 className="text-[17px] font-bold text-[#dae2fd] tracking-tight">
                  {isAr ? 'محادثة مشفرة جديدة' : 'New Encrypted Chat'}
                </h3>
                <p className="text-[11px] font-medium text-[#94A3B8]">
                  {isAr ? 'جهات الاتصال، الطلبات، أو إنشاء مجموعة' : 'Directory, handshake requests & encrypted groups'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseSheet}
                aria-label="Close"
                className="w-11 h-11 rounded-full bg-[#1E293B] border border-white/10 flex items-center justify-center text-[#c2c6d6] hover:text-white active:scale-95 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="px-4 py-3 flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSheetTab('people')}
                className={`relative flex-1 h-11 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  sheetTab === 'people'
                    ? 'text-slate-950 font-bold'
                    : 'bg-[#171f33] text-[#c2c6d6] border border-white/8'
                }`}
              >
                {sheetTab === 'people' && (
                  <motion.span
                    layoutId="lp-newchat-tab"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-full liquid-privacy-gradient shadow-md"
                  />
                )}
                <span className="relative z-10">{isAr ? 'الأشخاص' : 'Find People'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSheetTab('requests')}
                className={`relative flex-1 h-11 rounded-full text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  sheetTab === 'requests'
                    ? 'text-slate-950 font-bold'
                    : 'bg-[#171f33] text-[#c2c6d6] border border-white/8'
                }`}
              >
                {sheetTab === 'requests' && (
                  <motion.span
                    layoutId="lp-newchat-tab"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-full liquid-privacy-gradient shadow-md"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <span>{isAr ? 'الطلبات' : 'Requests'}</span>
                  {friendRequests.length > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#5EC8FF] text-slate-950 text-[10px] font-bold flex items-center justify-center">
                      {friendRequests.length}
                    </span>
                  )}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSheetTab('group')}
                className={`relative flex-1 h-11 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  sheetTab === 'group'
                    ? 'text-slate-950 font-bold'
                    : 'bg-[#171f33] text-[#c2c6d6] border border-white/8'
                }`}
              >
                {sheetTab === 'group' && (
                  <motion.span
                    layoutId="lp-newchat-tab"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-full liquid-privacy-gradient shadow-md"
                  />
                )}
                <span className="relative z-10">{isAr ? 'مجموعة' : 'New Group'}</span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-3 no-scrollbar">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={sheetTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-3"
                >
              {sheetTab === 'people' && (
                <>
                  {/* Search Directory Input */}
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 flex items-center">
                      <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 pointer-events-none" />
                      <input
                        type="text"
                        value={queryText}
                        onChange={(e) => setQueryText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && queryText.trim()) {
                            onFindByUid(queryText.trim());
                          }
                        }}
                        placeholder={isAr ? 'ابحث بالاسم أو المعرف...' : 'Search by name or UID...'}
                        className="w-full h-11 pl-10 pr-4 rounded-full bg-[#171f33] border border-white/10 text-sm text-[#dae2fd] placeholder:text-[#94A3B8]/70 focus:outline-none focus:border-[#5EC8FF]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => queryText.trim() && onFindByUid(queryText.trim())}
                      className="h-11 px-4 rounded-full bg-[#222a3d] border border-white/10 text-xs font-semibold text-[#7dd0ff] active:scale-95 transition-transform shrink-0 cursor-pointer"
                    >
                      {isAr ? 'بحث' : 'Lookup'}
                    </button>
                  </div>

                  {/* Quick Utilities: Saved Vault & Memuer AI */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenSavedMessages();
                        onClose();
                      }}
                      className="h-12 px-3 rounded-2xl bg-[#131b2e] border border-white/8 flex items-center gap-2.5 text-left hover:bg-[#1E293B] transition-colors cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#A855F7]/20 flex items-center justify-center text-[#ddb7ff] shrink-0">
                        <Bookmark className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#dae2fd] truncate">
                          {isAr ? 'الخزينة المحفوظة' : 'Saved Vault'}
                        </p>
                        <p className="text-[10px] text-[#94A3B8] truncate">
                          {isAr ? 'ملاحظات خاصة' : 'Private notes'}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onOpenAI();
                        onClose();
                      }}
                      className="h-12 px-3 rounded-2xl bg-[#131b2e] border border-white/8 flex items-center gap-2.5 text-left hover:bg-[#1E293B] transition-colors cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#5EC8FF]/20 flex items-center justify-center text-[#5EC8FF] shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#dae2fd] truncate">
                          {isAr ? 'مساعد ميمور الذكي' : 'Memuer AI'}
                        </p>
                        <p className="text-[10px] text-[#94A3B8] truncate">
                          {isAr ? 'مساعد مشفر' : 'Private assistant'}
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Direct UID Lookup Result */}
                  {searchResult && (() => {
                    const isResultFriend = friendUidSet.has(searchResult.uid);
                    const canChatResult = canMessageUser(searchResult.uid);
                    const requestSent = sentRequestUids.includes(searchResult.uid);
                    const showResultBanner = shouldShowBannerOnSurface(searchResult, limitedDrops, 'chats');
                    const resultAppearance = showResultBanner
                      ? resolveBannerAppearance(searchResult, limitedDrops)
                      : null;
                    const resultBannerPhoto =
                      showResultBanner && searchResult.bannerURL ? searchResult.bannerURL : null;
                    return (
                      <div
                        className={`relative overflow-hidden p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                          resultBannerPhoto
                            ? `min-h-[70px] bg-[#090e1c] ${resultAppearance?.borderClass || 'border-[#FDE68A]/35'}`
                            : 'bg-[#171f33] border-[#5EC8FF]/30'
                        }`}
                      >
                        {resultBannerPhoto && (
                          <>
                            <img
                              src={resultBannerPhoto}
                              alt=""
                              aria-hidden="true"
                              referrerPolicy="no-referrer"
                              style={{ objectPosition: resultAppearance?.objectPosition || '50% 50%' }}
                              className={
                                resultAppearance?.photoCoverClass ||
                                'absolute -inset-px !w-[calc(100%+2px)] !h-[calc(100%+2px)] min-w-full min-h-full max-w-none pointer-events-none select-none object-cover'
                              }
                            />
                            <div
                              aria-hidden="true"
                              className={`absolute inset-0 pointer-events-none ${
                                resultAppearance?.overlayClass ||
                                'bg-gradient-to-r from-[#060b18]/54 via-[#080f22]/36 to-[#080f22]/20'
                              }`}
                            />
                          </>
                        )}
                        <div className="relative z-10 flex items-center gap-3 min-w-0">
                          <img
                            src={searchResult.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${searchResult.uid}`}
                            alt={searchResult.displayName}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover border border-white/15 shrink-0"
                          />
                          <div className={`min-w-0 ${resultBannerPhoto ? 'drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]' : ''}`}>
                            <p
                              style={
                                showResultBanner && resultAppearance?.nameColor
                                  ? { color: resultAppearance.nameColor }
                                  : undefined
                              }
                              className="text-sm font-semibold text-white truncate"
                            >
                              {searchResult.displayName}
                            </p>
                            <p className={`text-[11px] truncate ${resultBannerPhoto ? 'text-[#e2e8f0]' : 'text-[#7dd0ff]'}`}>
                              {searchResult.status || searchResult.uid.slice(0, 12)}
                            </p>
                          </div>
                        </div>
                        <div className="relative z-10 flex items-center gap-2 shrink-0">
                          {!isResultFriend && (
                            <button
                              type="button"
                              disabled={requestSent}
                              onClick={() => handleSendRequest(searchResult.uid)}
                              className="h-10 px-3 rounded-full bg-[#222a3d] text-[#7dd0ff] text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              {requestSent ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                              <span>{requestSent ? (isAr ? 'تم الإرسال' : 'Sent') : (isAr ? 'إضافة' : 'Request')}</span>
                            </button>
                          )}
                          {canChatResult && (
                            <button
                              type="button"
                              onClick={() => {
                                onStartDM(searchResult);
                                handleCloseSheet();
                              }}
                              className="h-10 px-3.5 rounded-full liquid-privacy-gradient text-slate-950 text-xs font-bold cursor-pointer"
                            >
                              {isAr ? 'مراسلة' : 'Chat'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Directory List */}
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] px-1">
                      {isAr ? `دليل الأعضاء (${filteredContacts.length})` : `Verified Directory (${filteredContacts.length})`}
                    </p>
                    {filteredContacts.length === 0 ? (
                      <div className="py-10 text-center space-y-2">
                        <ShieldCheck className="w-8 h-8 text-[#94A3B8]/50 mx-auto" />
                        <p className="text-xs text-[#94A3B8]">
                          {isAr ? 'لم يتم العثور على مستخدمين مطابقين' : 'No matching contacts found in directory'}
                        </p>
                      </div>
                    ) : (
                      filteredContacts.map((person) => {
                        const isPersonFriend = friendUidSet.has(person.uid);
                        const allowDM = canMessageUser(person.uid);
                        const requestSent = sentRequestUids.includes(person.uid);
                        const showPersonBanner = shouldShowBannerOnSurface(person, limitedDrops, 'chats');
                        const personAppearance = showPersonBanner
                          ? resolveBannerAppearance(person, limitedDrops)
                          : null;
                        const personBannerPhoto =
                          showPersonBanner && person.bannerURL ? person.bannerURL : null;
                        const personRowContent = (
                          <>
                            <div className="relative z-10 shrink-0">
                              <img
                                src={person.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${person.uid}`}
                                alt={person.displayName}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-full object-cover border border-white/15"
                              />
                              {person.isOnline && (
                                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#131b2e]" />
                              )}
                            </div>
                            <div className={`relative z-10 min-w-0 ${personBannerPhoto ? 'drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]' : ''}`}>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <p
                                  style={
                                    showPersonBanner && personAppearance?.nameColor
                                      ? { color: personAppearance.nameColor }
                                      : undefined
                                  }
                                  className="text-sm font-semibold text-white truncate"
                                >
                                  {person.displayName}
                                </p>
                                {isPersonFriend && (
                                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[9px] font-bold text-emerald-200 shrink-0">
                                    {isAr ? 'صديق' : 'Friend'}
                                  </span>
                                )}
                              </div>
                              <p className={`text-[11px] truncate ${personBannerPhoto ? 'text-[#e2e8f0]' : 'text-[#94A3B8]'}`}>
                                {person.status || (person.isOnline ? (isAr ? 'متصل الآن' : 'Active now') : (isAr ? 'مشفّر طرف لطرف' : 'E2EE Encrypted'))}
                              </p>
                            </div>
                          </>
                        );

                        return (
                          <div
                            key={person.uid}
                            className={`relative overflow-hidden flex items-center justify-between gap-3 p-2.5 rounded-2xl border transition-colors ${
                              personBannerPhoto
                                ? `min-h-[70px] bg-[#090e1c] ${personAppearance?.borderClass || 'border-[#FDE68A]/35 hover:border-[#FDE68A]/60'}`
                                : 'bg-[#131b2e]/90 border-white/[0.04] hover:bg-[#1E293B]'
                            }`}
                          >
                            {personBannerPhoto && (
                              <>
                                <img
                                  src={personBannerPhoto}
                                  alt=""
                                  aria-hidden="true"
                                  referrerPolicy="no-referrer"
                                  style={{ objectPosition: personAppearance?.objectPosition || '50% 50%' }}
                                  className={
                                    personAppearance?.photoCoverClass ||
                                    'absolute -inset-px !w-[calc(100%+2px)] !h-[calc(100%+2px)] min-w-full min-h-full max-w-none pointer-events-none select-none object-cover'
                                  }
                                />
                                <div
                                  aria-hidden="true"
                                  className={`absolute inset-0 pointer-events-none ${
                                    personAppearance?.overlayClass ||
                                    'bg-gradient-to-r from-[#060b18]/54 via-[#080f22]/36 to-[#080f22]/20'
                                  }`}
                                />
                              </>
                            )}
                            {allowDM ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onStartDM(person);
                                  handleCloseSheet();
                                }}
                                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                {personRowContent}
                              </button>
                            ) : (
                              <div className="flex items-center gap-3 min-w-0 flex-1 text-left">
                                {personRowContent}
                              </div>
                            )}

                            <div className="relative z-10 flex items-center gap-1.5 shrink-0">
                              {!isPersonFriend && (
                                <button
                                  type="button"
                                  disabled={requestSent}
                                  onClick={() => handleSendRequest(person.uid)}
                                  aria-label="Send contact request"
                                  className={
                                    allowDM
                                      ? 'w-10 h-10 rounded-full bg-[#1E293B] border border-white/8 flex items-center justify-center text-[#c2c6d6] hover:text-[#5EC8FF] cursor-pointer disabled:opacity-60'
                                      : 'h-9 px-3.5 rounded-full bg-[#1E293B] border border-[#5EC8FF]/25 flex items-center gap-1.5 text-xs font-semibold text-[#7dd0ff] hover:bg-[#273549] cursor-pointer disabled:opacity-60'
                                  }
                                >
                                  {requestSent ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                                  {!allowDM && (
                                    <span>{requestSent ? (isAr ? 'تم الإرسال' : 'Sent') : (isAr ? 'إضافة صديق' : 'Add Friend')}</span>
                                  )}
                                </button>
                              )}
                              {allowDM && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onStartDM(person);
                                    handleCloseSheet();
                                  }}
                                  aria-label="Message"
                                  className="w-10 h-10 rounded-full liquid-privacy-gradient flex items-center justify-center text-slate-950 cursor-pointer shadow-sm"
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}

              {sheetTab === 'requests' && (
                <div className="space-y-2.5 pt-1">
                  {friendRequests.length === 0 ? (
                    <div className="py-12 text-center space-y-2">
                      <Clock className="w-8 h-8 text-[#94A3B8]/50 mx-auto" />
                      <p className="text-sm font-semibold text-[#dae2fd]">
                        {isAr ? 'لا توجد طلبات تواصل معلّقة' : 'No Pending Requests'}
                      </p>
                      <p className="text-xs text-[#94A3B8]">
                        {isAr ? 'ستظهر طلبات المصافحة المشفرة الجديدة هنا.' : 'New encrypted handshake requests will appear here.'}
                      </p>
                    </div>
                  ) : (
                    friendRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-3 rounded-2xl bg-[#131b2e] border border-white/8 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={req.senderProfile?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${req.from}`}
                            alt={req.senderProfile?.displayName || 'User'}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover border border-white/10 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white truncate">
                              {req.senderProfile?.displayName || req.from}
                            </p>
                            <p className="text-[11px] text-[#7dd0ff]">
                              {isAr ? 'طلب اتصال مشفر' : 'Wants to start encrypted chats'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onDeclineFriendRequest(req.id)}
                            className="w-10 h-10 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/25 flex items-center justify-center cursor-pointer"
                            aria-label="Decline"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onAcceptFriendRequest(req);
                              onClose();
                            }}
                            className="h-10 px-4 rounded-full liquid-privacy-gradient text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            <span>{isAr ? 'قبول' : 'Accept'}</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {sheetTab === 'group' && (() => {
                const selectedFriendCount = selectedForGroup.filter((id) => friendUidSet.has(id)).length;
                return (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] mb-1.5 px-1">
                      {isAr ? 'اسم المجموعة المشفرة' : 'Encrypted Group Name'}
                    </label>
                    <input
                      type="text"
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder={isAr ? 'مثال: دائرة الخصوصية' : 'e.g. Tech & Security Circle'}
                      className="w-full h-11 px-4 rounded-full bg-[#171f33] border border-white/10 text-sm text-[#dae2fd] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#5EC8FF]"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        {isAr ? `اختر من الأصدقاء (${selectedFriendCount})` : `Select Friends (${selectedFriendCount})`}
                      </p>
                      <span className="text-[10px] font-medium text-[#5EC8FF]">
                        {isAr ? 'الأصدقاء فقط' : 'Friends only'}
                      </span>
                    </div>

                    {friendUidSet.size > 0 && (
                      <div className="relative flex items-center">
                        <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3.5 pointer-events-none" />
                        <input
                          type="text"
                          value={groupQuery}
                          onChange={(e) => setGroupQuery(e.target.value)}
                          placeholder={isAr ? 'تصفية الأصدقاء...' : 'Filter friends...'}
                          className="w-full h-10 pl-9 pr-4 rounded-full bg-[#171f33]/80 border border-white/8 text-xs text-[#dae2fd] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#5EC8FF]"
                        />
                      </div>
                    )}

                    <div className="max-h-60 overflow-y-auto space-y-1.5 no-scrollbar">
                      {friendContacts.length === 0 ? (
                        <div className="py-8 px-4 rounded-2xl bg-[#131b2e] border border-white/[0.06] text-center space-y-2.5">
                          <Users className="w-7 h-7 text-[#94A3B8]/60 mx-auto" />
                          <p className="text-xs font-semibold text-[#dae2fd]">
                            {groupQuery.trim()
                              ? (isAr ? 'لا يوجد أصدقاء مطابقون للبحث' : 'No friends match your search')
                              : (isAr ? 'لا يوجد أصدقاء لإضافتهم بعد' : 'No Friends Added Yet')}
                          </p>
                          <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                            {isAr
                              ? 'يمكنك إضافة الأصدقاء فقط إلى المجموعات المشفرة. أرسل طلب صداقة أو اقبل الطلبات أولاً.'
                              : 'Only your friends can be added to encrypted groups. Send or accept a friend request first.'}
                          </p>
                          {!groupQuery.trim() && (
                            <button
                              type="button"
                              onClick={() => setSheetTab('people')}
                              className="h-9 px-4 rounded-full bg-[#1E293B] border border-[#5EC8FF]/30 text-xs font-semibold text-[#7dd0ff] hover:bg-[#273549] transition-colors cursor-pointer"
                            >
                              {isAr ? 'إضافة أصدقاء' : 'Find People'}
                            </button>
                          )}
                        </div>
                      ) : (
                        friendContacts.map((contact) => {
                          const selected = selectedForGroup.includes(contact.uid);
                          return (
                            <button
                              key={contact.uid}
                              type="button"
                              onClick={() => {
                                setSelectedForGroup((prev) =>
                                  prev.includes(contact.uid)
                                    ? prev.filter((id) => id !== contact.uid)
                                    : [...prev, contact.uid]
                                );
                              }}
                              className={`w-full flex items-center justify-between p-2.5 rounded-2xl border transition-all cursor-pointer ${
                                selected
                                  ? 'bg-[#5EC8FF]/15 border-[#5EC8FF]/50'
                                  : 'bg-[#131b2e] border-white/[0.04]'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={contact.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${contact.uid}`}
                                  alt={contact.displayName}
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 rounded-full object-cover border border-white/10 shrink-0"
                                />
                                <span className="text-sm font-semibold text-[#dae2fd] truncate">{contact.displayName}</span>
                              </div>
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                                  selected
                                    ? 'bg-[#5EC8FF] border-[#5EC8FF] text-slate-950'
                                    : 'border-white/20 text-transparent'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={selectedFriendCount === 0}
                    onClick={() => {
                      onCreateGroup();
                      handleCloseSheet();
                    }}
                    className="w-full h-12 rounded-full liquid-privacy-gradient text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg disabled:opacity-40 cursor-pointer"
                  >
                    <Users className="w-4 h-4" />
                    <span>{isAr ? 'إنشاء مجموعة مشفرة' : 'Create Encrypted Group'}</span>
                  </button>
                </div>
                );
              })()}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
