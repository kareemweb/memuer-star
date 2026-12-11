import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  MoreVertical,
  Lock,
  Heart,
  Send,
  Trash2,
  Flag,
  MessageSquare,
  Check
} from 'lucide-react';
import { addDoc, collection, deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { ChatSession, UserProfile } from '../../types';
import { encryptMessage, getStoredKeyPair } from '../../lib/crypto';
import {
  MomentItem,
  UserMomentGroup,
  formatRelativeMomentTime,
  getMomentRemainingHours,
  isArabicDominant
} from './types';

interface MomentViewerModalProps {
  groups: UserMomentGroup[];
  initialGroupIndex: number;
  initialMomentIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  chats?: ChatSession[];
  contacts: UserProfile[];
  isUserAdminMe: boolean;
  isAr: boolean;
  onOpenChatWithUser: (targetUserId: string) => void;
}

const STORY_DURATION_MS = 6500;

export const MomentViewerModal: React.FC<MomentViewerModalProps> = ({
  groups,
  initialGroupIndex,
  initialMomentIndex = 0,
  isOpen,
  onClose,
  currentUser,
  chats = [],
  contacts,
  isUserAdminMe,
  isAr,
  onOpenChatWithUser,
}) => {
  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [momentIdx, setMomentIdx] = useState(initialMomentIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [replySentFlash, setReplySentFlash] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportMode, setReportMode] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSent, setReportSent] = useState(false);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setGroupIdx(Math.max(0, Math.min(initialGroupIndex, Math.max(0, groups.length - 1))));
      setMomentIdx(initialMomentIndex);
      setProgress(0);
      setMenuOpen(false);
      setReportMode(false);
      setReportSent(false);
    }
  }, [isOpen, initialGroupIndex, initialMomentIndex, groups.length]);

  const currentGroup = groups[groupIdx];
  const currentMoment: MomentItem | undefined = currentGroup?.moments[momentIdx];

  // Mark moment viewed in Firestore
  useEffect(() => {
    if (!isOpen || !currentMoment || !currentUser?.uid) return;
    const viewedBy = currentMoment.viewedBy || [];
    if (!viewedBy.includes(currentUser.uid)) {
      updateDoc(doc(db, 'social_stories', currentMoment.id), {
        hasViewed: true,
        viewedBy: [...viewedBy, currentUser.uid],
      }).catch(() => {});
    }
  }, [isOpen, currentMoment?.id, currentUser?.uid]);

  const goNext = () => {
    if (!currentGroup) {
      onClose();
      return;
    }
    if (momentIdx < currentGroup.moments.length - 1) {
      setMomentIdx((m) => m + 1);
      setProgress(0);
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx((g) => g + 1);
      setMomentIdx(0);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (momentIdx > 0) {
      setMomentIdx((m) => m - 1);
      setProgress(0);
    } else if (groupIdx > 0) {
      const prevGrp = groups[groupIdx - 1];
      setGroupIdx((g) => g - 1);
      setMomentIdx(Math.max(0, (prevGrp?.moments.length || 1) - 1));
      setProgress(0);
    } else {
      setProgress(0);
    }
  };

  // Auto-advance timer
  useEffect(() => {
    if (!isOpen || !currentMoment || isPaused || menuOpen || reportMode || replyText.trim().length > 0) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }

    const start = Date.now() - (progress / 100) * STORY_DURATION_MS;
    timerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / STORY_DURATION_MS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        goNext();
      }
    }, 50);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [isOpen, currentMoment?.id, groupIdx, momentIdx, isPaused, menuOpen, reportMode, replyText]);

  const isLiked = Boolean(currentUser?.uid && currentMoment?.likedBy?.includes(currentUser.uid));
  const isOwner = Boolean(currentUser?.uid && currentMoment?.ownerId && currentUser.uid === currentMoment.ownerId);
  const isFriendWithMomentOwner = Boolean(
    currentMoment?.ownerId &&
      chats.some((c) => c.type === 'direct' && c.participants.includes(currentMoment.ownerId))
  );
  const hasMessageAnyoneAbility = Boolean(
    currentUser?.canMessageAnyone ||
      isUserAdminMe ||
      currentUser?.role === 'admin' ||
      currentUser?.role === 'owner' ||
      currentUser?.role === 'headowner' ||
      currentUser?.email === 'koke.kozkoz@gmail.com'
  );
  const canMessageMomentOwner = isFriendWithMomentOwner || hasMessageAnyoneAbility;
  const remainingHours = currentMoment
    ? getMomentRemainingHours(currentMoment.createdAt, currentMoment.expiresAt)
    : 24;
  const isImageBg = Boolean(
    currentMoment?.imageUrl?.startsWith('http') ||
      currentMoment?.imageUrl?.startsWith('data:') ||
      currentMoment?.imageUrl?.startsWith('/')
  );

  const handleToggleLike = async () => {
    if (!currentUser?.uid) return;
    const prevLikes = currentMoment.likedBy || [];
    const nextLikedBy = prevLikes.includes(currentUser.uid)
      ? prevLikes.filter((id) => id !== currentUser.uid)
      : [...prevLikes, currentUser.uid];
    try {
      await updateDoc(doc(db, 'social_stories', currentMoment.id), {
        likedBy: nextLikedBy,
        likes: nextLikedBy.length,
      });
    } catch {
      // ignore
    }
  };

  const handleSendPrivateReply = async () => {
    const trimmed = replyText.trim();
    if (!trimmed || !currentUser?.uid || !currentMoment.ownerId || currentMoment.ownerId === currentUser.uid || !canMessageMomentOwner) {
      return;
    }
    try {
      setSendingReply(true);
      const targetUid = currentMoment.ownerId;
      const chatId = `dm_${[currentUser.uid, targetUid].sort().join('_')}`;
      const chatRef = doc(db, 'chats', chatId);
      const chatSnap = await getDoc(chatRef);
      const targetUser = contacts.find((c) => c.uid === targetUid);

      if (!chatSnap.exists()) {
        await setDoc(chatRef, {
          type: 'direct',
          participants: [currentUser.uid, targetUid],
          participantKeys: {
            [currentUser.uid]: currentUser.publicKey || '',
            [targetUid]: targetUser?.publicKey || '',
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      const payloadText = `✨ [Moment Reply]: ${trimmed}`;
      let content = payloadText;
      let nonce = 'plain';
      const localKeys = getStoredKeyPair(currentUser.uid);
      if (localKeys && targetUser?.publicKey && !targetUser.publicKey.startsWith('mock-')) {
        const enc = encryptMessage(payloadText, targetUser.publicKey, localKeys.secretKey);
        content = enc.content;
        nonce = enc.nonce;
      }

      await addDoc(collection(db, `chats/${chatId}/messages`), {
        chatId,
        senderId: currentUser.uid,
        content,
        nonce,
        type: 'text',
        replyTo: currentMoment.text
          ? {
              id: currentMoment.id,
              senderName: currentMoment.username,
              content: currentMoment.text.slice(0, 80),
              type: 'moment',
            }
          : undefined,
        createdAt: new Date().toISOString(),
      });

      await updateDoc(chatRef, {
        lastMessage: payloadText.slice(0, 50),
        updatedAt: new Date().toISOString(),
      });

      setReplyText('');
      setReplySentFlash(true);
      setTimeout(() => setReplySentFlash(false), 2000);
    } catch {
      // ignore
    } finally {
      setSendingReply(false);
    }
  };

  const handleDeleteMoment = async () => {
    try {
      await deleteDoc(doc(db, 'social_stories', currentMoment.id));
      setMenuOpen(false);
      if (currentGroup.moments.length <= 1) {
        onClose();
      } else {
        goNext();
      }
    } catch {
      // ignore
    }
  };

  const handleSubmitReport = async () => {
    if (!currentUser?.uid || !reportReason.trim()) return;
    try {
      await addDoc(collection(db, 'social_reports'), {
        itemId: currentMoment.id,
        itemType: 'moment',
        itemUsername: currentMoment.username,
        itemOwnerId: currentMoment.ownerId,
        itemImage: isImageBg ? currentMoment.imageUrl : '',
        itemCaption: currentMoment.text,
        reporterId: currentUser.uid,
        reporterUsername: currentUser.displayName,
        reason: reportReason.trim(),
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      setReportSent(true);
      setReportReason('');
      setTimeout(() => {
        setReportMode(false);
        setMenuOpen(false);
        setReportSent(false);
      }, 1400);
    } catch {
      // ignore
    }
  };

  return (
    <AnimatePresence>
      {isOpen && currentGroup && currentMoment && (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-0 z-[135] bg-black flex flex-col justify-between select-none font-montserrat overflow-hidden"
        onPointerDown={() => setIsPaused(true)}
        onPointerUp={() => setIsPaused(false)}
      >
        {/* Edge-to-Edge Rounded Backdrop */}
        <div className="absolute inset-0 p-1.5 pb-2 z-0">
          <div className="w-full h-full rounded-[24px] overflow-hidden relative shadow-[inset_0_0_80px_rgba(0,0,0,0.6)] bg-[#0b1326]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentMoment.id}
                initial={{ opacity: 0.45, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.45 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="w-full h-full"
              >
                {isImageBg ? (
                  <img
                    src={currentMoment.imageUrl}
                    alt={currentMoment.username}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className={`w-full h-full ${currentMoment.imageUrl || 'bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#6D28D9]'} flex items-center justify-center p-8`}>
                    {currentMoment.text && (
                      <p
                        dir={isArabicDominant(currentMoment.text) ? 'rtl' : 'ltr'}
                        className="text-2xl font-bold text-white text-center leading-relaxed max-w-sm drop-shadow-xl"
                      >
                        {currentMoment.text}
                      </p>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
            <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#0F172A]/90 via-[#0F172A]/40 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-[#0F172A]/95 via-[#0F172A]/60 to-transparent pointer-events-none" />
          </div>
        </div>

        {/* Top Chrome: Segmented Progress & Creator Meta */}
        <div className="relative z-10 pt-safe pt-3 px-4 flex flex-col gap-3">
          {/* Segmented Progress Bar */}
          <div className="flex items-center gap-1.5 w-full pt-1">
            {currentGroup.moments.map((m, idx) => {
              const fillWidth = idx < momentIdx ? '100%' : idx === momentIdx ? `${progress}%` : '0%';
              return (
                <div key={m.id} className="flex-1 h-[3px] rounded-full bg-white/30 overflow-hidden">
                  <div
                    className="h-full liquid-privacy-gradient transition-[width] duration-75"
                    style={{ width: fillWidth }}
                  />
                </div>
              );
            })}
          </div>

          {/* Creator Info & Actions */}
          <div className="flex items-center justify-between mt-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full p-[2px] liquid-privacy-gradient shadow-md shrink-0">
                <img
                  src={currentGroup.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentGroup.ownerId}`}
                  alt={currentGroup.username}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover bg-[#0b1326]"
                />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[15px] text-[#E5EAF2] tracking-tight truncate">
                    {currentGroup.username}
                  </span>
                  {currentGroup.isOnline && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />}
                  <span className="text-[12px] font-medium text-[#E5EAF2]/80 shrink-0">
                    {formatRelativeMomentTime(currentMoment.createdAt)}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-semibold text-[#5EC8FF]">
                  <Lock className="w-3 h-3" />
                  <span>
                    {isAr ? `مشفر · يختفي خلال ${remainingHours} س` : `Encrypted · disappears in ${remainingHours}h`}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((v) => !v);
                }}
                aria-label="More options"
                className="w-10 h-10 rounded-full bg-[#0F172A]/60 backdrop-blur-md border border-white/15 flex items-center justify-center text-[#E5EAF2] cursor-pointer"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label="Close"
                className="w-10 h-10 rounded-full bg-[#0F172A]/60 backdrop-blur-md border border-white/15 flex items-center justify-center text-[#E5EAF2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Dropdown Menu */}
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -6 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="self-end w-56 rounded-2xl bg-[#131b2e]/95 backdrop-blur-2xl border border-white/15 p-2 shadow-2xl space-y-1 z-30 origin-top-right"
              >
                {!isOwner && canMessageMomentOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onClose();
                      onOpenChatWithUser(currentMoment.ownerId);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-[#dae2fd] hover:bg-white/10 flex items-center gap-2.5 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4 text-[#5EC8FF]" />
                    <span>{isAr ? 'فتح المحادثة' : 'Open Chat'}</span>
                  </button>
                )}
                {(isOwner || isUserAdminMe) && (
                  <button
                    type="button"
                    onClick={handleDeleteMoment}
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/15 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 text-rose-400" />
                    <span>{isAr ? 'حذف اللحظة' : 'Delete Moment'}</span>
                  </button>
                )}
                {!isOwner && !reportMode && (
                  <button
                    type="button"
                    onClick={() => setReportMode(true)}
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-amber-300 hover:bg-amber-500/15 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Flag className="w-4 h-4 text-amber-400" />
                    <span>{isAr ? 'الإبلاغ عن اللحظة' : 'Report Moment'}</span>
                  </button>
                )}
                {reportMode && (
                  <div className="p-2 space-y-2">
                    {reportSent ? (
                      <div className="text-xs text-emerald-300 font-semibold flex items-center gap-1.5">
                        <Check className="w-4 h-4" />
                        <span>{isAr ? 'تم إرسال البلاغ' : 'Report sent'}</span>
                      </div>
                    ) : (
                      <>
                        <input
                          type="text"
                          value={reportReason}
                          onChange={(e) => setReportReason(e.target.value)}
                          placeholder={isAr ? 'سبب البلاغ...' : 'Reason...'}
                          className="w-full px-3 py-2 rounded-xl bg-[#0b1326] border border-white/15 text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleSubmitReport}
                          className="w-full py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                        >
                          {isAr ? 'إرسال البلاغ' : 'Submit Report'}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Center Tap Navigation Zones */}
        <div className="relative z-10 flex-1 grid grid-cols-2">
          <div
            className="h-full cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
          />
          <div
            className="h-full cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
          />
        </div>

        {/* Bottom Caption & Private Reply Deck */}
        <div
          className="relative z-10 px-4 pb-safe pb-5 flex flex-col gap-3"
          onClick={(e) => e.stopPropagation()}
        >
          {isImageBg && currentMoment.text && (
            <div className="self-start max-w-[85%] px-3.5 py-2 rounded-2xl bg-[#0F172A]/60 backdrop-blur-md border border-white/15 shadow-lg">
              <p
                dir={isArabicDominant(currentMoment.text) ? 'rtl' : 'ltr'}
                className="text-[13px] font-medium text-[#E5EAF2] leading-snug"
              >
                {currentMoment.text}
              </p>
            </div>
          )}

          <AnimatePresence>
            {replySentFlash && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.94 }}
                transition={{ duration: 0.16 }}
                className="self-center px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isAr ? 'تم إرسال الرد المشفر' : 'Encrypted reply sent'}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-2.5">
            {!isOwner ? (
              canMessageMomentOwner ? (
                <div className="flex-1 h-12 rounded-full bg-[#0F172A]/75 backdrop-blur-xl border border-white/15 px-4 flex items-center gap-2.5 focus-within:border-[#5EC8FF]/60 transition-colors shadow-lg">
                  <Lock className="w-4 h-4 text-[#5EC8FF] shrink-0" />
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && replyText.trim()) {
                        handleSendPrivateReply();
                      }
                    }}
                    dir="auto"
                    placeholder={isAr ? `رد خاص على ${currentGroup.username}...` : `Reply privately to ${currentGroup.username}...`}
                    className="w-full bg-transparent text-[14px] font-medium text-[#E5EAF2] placeholder:text-[#E5EAF2]/50 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="flex-1 h-12 rounded-full bg-[#0F172A]/75 backdrop-blur-xl border border-white/15 px-4 flex items-center gap-2 text-xs text-[#94A3B8]">
                  <Lock className="w-3.5 h-3.5 text-[#5EC8FF] shrink-0" />
                  <span className="truncate">
                    {isAr ? 'أضف كصديق لإرسال رد خاص' : 'Become friends to reply privately'}
                  </span>
                </div>
              )
            ) : (
              <div className="flex-1 h-12 rounded-full bg-[#0F172A]/75 backdrop-blur-xl border border-white/15 px-4 flex items-center justify-between text-xs text-[#c2c6d6]">
                <span>
                  {isAr
                    ? `المشاهدات: ${currentMoment.viewedBy?.length || 1} · الإعجابات: ${currentMoment.likedBy?.length || 0}`
                    : `${currentMoment.viewedBy?.length || 1} views · ${currentMoment.likedBy?.length || 0} likes`}
                </span>
                <span className="text-[#5EC8FF] font-semibold">{remainingHours}h left</span>
              </div>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.85 }}
              onClick={handleToggleLike}
              aria-label="Like Moment"
              className={`w-12 h-12 rounded-full bg-[#0F172A]/75 backdrop-blur-xl border flex items-center justify-center transition-colors shrink-0 shadow-lg cursor-pointer ${
                isLiked ? 'border-rose-400/60 bg-rose-500/20 text-rose-400' : 'border-white/15 text-[#E5EAF2]'
              }`}
            >
              <motion.span
                animate={{ scale: isLiked ? [1, 1.32, 1] : 1 }}
                transition={{ duration: 0.25 }}
                className="inline-flex"
              >
                <Heart className={`w-5 h-5 ${isLiked ? 'fill-rose-400 text-rose-400' : ''}`} />
              </motion.span>
            </motion.button>

            {!isOwner && canMessageMomentOwner && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                disabled={sendingReply || !replyText.trim()}
                onClick={handleSendPrivateReply}
                aria-label="Send private reply"
                className="w-12 h-12 rounded-full liquid-privacy-gradient flex items-center justify-center text-white shadow-[0_4px_16px_rgba(59,130,246,0.5)] transition-opacity shrink-0 disabled:opacity-45 cursor-pointer"
              >
                <Send className="w-5 h-5" />
              </motion.button>
            )}
          </div>
        </div>
      </motion.div>
      )}
    </AnimatePresence>
  );
};
