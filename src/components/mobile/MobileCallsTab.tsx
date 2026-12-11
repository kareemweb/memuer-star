import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Phone,
  Video,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  Headphones,
  Trash2,
  Film,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { CallLog, UserProfile } from '../../types';
import { PopcornLogo } from '../PopcornLogo';
import { formatChatRowTimestamp } from './types';

type CallFilter = 'all' | 'missed' | 'voice' | 'video';

interface MobileCallsTabProps {
  currentUser: UserProfile | null;
  callLogs: CallLog[];
  isAr: boolean;
  isUserCallCenterMe?: boolean;
  incomingCallCount?: number;
  onRedialLog: (log: CallLog, callType: 'voice' | 'video') => void;
  onOpenSupportCall: () => void;
  onOpenCallCenterPanel?: () => void;
  onOpenPopcornLobby: () => void;
}

const formatDuration = (sec?: number) => {
  if (!sec || sec <= 0) return '';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
};

export const MobileCallsTab: React.FC<MobileCallsTabProps> = ({
  currentUser,
  callLogs,
  isAr,
  isUserCallCenterMe = false,
  incomingCallCount = 0,
  onRedialLog,
  onOpenSupportCall,
  onOpenCallCenterPanel,
  onOpenPopcornLobby,
}) => {
  const [filter, setFilter] = useState<CallFilter>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredLogs = useMemo(() => {
    return callLogs
      .filter((log) => {
        if (filter === 'missed') {
          return log.status === 'missed' || log.status === 'declined' || log.status === 'cancelled';
        }
        if (filter === 'voice') return log.type === 'voice';
        if (filter === 'video') return log.type === 'video';
        return true;
      })
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() || new Date(a.createdAt || 0).getTime() || 0;
        const tb = b.createdAt?.toMillis?.() || new Date(b.createdAt || 0).getTime() || 0;
        return tb - ta;
      });
  }, [callLogs, filter]);

  const handleDeleteLog = async (logId: string) => {
    if (!currentUser?.uid) return;
    try {
      await deleteDoc(doc(db, 'users', currentUser.uid, 'callLogs', logId));
    } catch {
      // ignore
    }
  };

  const handleClearAll = async () => {
    if (!currentUser?.uid) return;
    setConfirmClear(false);
    await Promise.allSettled(
      callLogs.map((l) => deleteDoc(doc(db, 'users', currentUser.uid, 'callLogs', l.id)))
    );
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-2 pb-28 lg:px-8 lg:pt-6 lg:pb-8 space-y-4 no-scrollbar font-montserrat">
      <div className="max-w-4xl mx-auto w-full space-y-4">
      {/* Quick Launch Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={onOpenSupportCall}
          className="p-4 rounded-[20px] liquid-privacy-card flex items-center gap-3.5 text-left transition-colors hover:bg-[#171f33]/90 cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl liquid-privacy-gradient flex items-center justify-center text-white shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#dae2fd] truncate">
              {isAr ? 'دعم Memuer المباشر' : 'Encrypted Support Hotline'}
            </p>
            <p className="text-[11px] font-medium text-[#5EC8FF] truncate">
              {isAr ? 'اتصال صوتي مشفر 24/7' : '24/7 Live E2EE Audio Relay'}
            </p>
          </div>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
          onClick={onOpenPopcornLobby}
          className="p-4 rounded-[20px] liquid-privacy-card flex items-center gap-3.5 text-left transition-colors hover:bg-[#171f33]/90 cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#1E293B] border border-amber-400/30 flex items-center justify-center shrink-0">
            <PopcornLogo size={26} variant="vector" showGlow={false} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#dae2fd] truncate">
              {isAr ? 'سينما Popcorn' : 'Popcorn Cinema Rooms'}
            </p>
            <p className="text-[11px] font-medium text-amber-300 truncate flex items-center gap-1">
              <Film className="w-3 h-3 shrink-0" />
              <span>{isAr ? 'مشاهدة جماعية مع الأصدقاء' : 'Co-watch parties with voice'}</span>
            </p>
          </div>
        </motion.button>
      </div>

      {/* Staff Call Center Workspace Entry (Staff Only) */}
      {isUserCallCenterMe && onOpenCallCenterPanel && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          onClick={onOpenCallCenterPanel}
          className="w-full p-4 rounded-[20px] bg-gradient-to-r from-pink-500/15 via-purple-500/15 to-[#171f33] border border-pink-400/30 flex items-center justify-between gap-3 text-left transition-colors hover:border-pink-400/50 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-11 h-11 rounded-2xl bg-pink-500/20 border border-pink-400/35 flex items-center justify-center text-pink-300 shrink-0">
              <Headphones className={`w-5 h-5 ${incomingCallCount > 0 ? 'animate-bounce' : ''}`} />
              {incomingCallCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-[#0b1326]">
                  {incomingCallCount}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#dae2fd] truncate">
                {isAr ? 'مساحة عمل مركز الاتصال' : 'Call Center Workspace'}
              </p>
              <p className="text-[11px] font-medium text-pink-300 truncate">
                {incomingCallCount > 0
                  ? isAr
                    ? `${incomingCallCount} مكالمة واردة في الانتظار`
                    : `${incomingCallCount} incoming support call${incomingCallCount > 1 ? 's' : ''} waiting`
                  : isAr
                  ? 'لوحة استقبال مكالمات الدعم (طاقم العمل)'
                  : 'Staff support queue & live call console'}
              </p>
            </div>
          </div>
          <ChevronRight className={`w-4.5 h-4.5 text-pink-300 shrink-0 ${isAr ? 'rotate-180' : ''}`} />
        </motion.button>
      )}

      {/* Filter Pills & Clear Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: isAr ? 'الكل' : 'All' },
              { id: 'missed', label: isAr ? 'فائتة' : 'Missed' },
              { id: 'voice', label: isAr ? 'صوت' : 'Voice' },
              { id: 'video', label: isAr ? 'فيديو' : 'Video' },
            ] as Array<{ id: CallFilter; label: string }>
          ).map((chip) => {
            const active = filter === chip.id;
            return (
              <motion.button
                key={chip.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setFilter(chip.id)}
                className={`relative h-9 px-4 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-white'
                    : 'bg-[#171f33] text-[#94A3B8] border border-white/[0.06] hover:text-[#dae2fd]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="lp-calls-filter-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-full liquid-privacy-gradient shadow-[0_4px_12px_rgba(59,130,246,0.28)]"
                  />
                )}
                <span className="relative z-10">{chip.label}</span>
              </motion.button>
            );
          })}
        </div>

        {callLogs.length > 0 && !confirmClear && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => setConfirmClear(true)}
            className="text-xs font-semibold text-rose-400 px-2 py-1 shrink-0 cursor-pointer"
          >
            {isAr ? 'مسح الكل' : 'Clear'}
          </motion.button>
        )}
      </div>

      <AnimatePresence>
        {confirmClear && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-3"
          >
            <span className="text-xs font-semibold text-rose-200">
              {isAr ? 'مسح سجل المكالمات بالكامل؟' : 'Clear entire call log history?'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 h-8 rounded-full bg-white/10 text-xs font-semibold text-[#dae2fd] cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="px-3 h-8 rounded-full bg-rose-500 text-xs font-bold text-white cursor-pointer"
              >
                {isAr ? 'مسح' : 'Confirm'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Call Log List */}
      {filteredLogs.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="py-12 px-5 rounded-[22px] bg-[#131b2e]/75 border border-white/[0.06] text-center space-y-2.5"
        >
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#171f33] flex items-center justify-center text-[#5EC8FF]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-[#dae2fd]">
            {isAr ? 'لا توجد مكالمات مسجلة' : 'No Encrypted Call Logs'}
          </p>
          <p className="text-xs text-[#94A3B8]">
            {isAr
              ? 'ستظهر مكالمات الصوت والفيديو المشفرة هنا.'
              : 'Your WebRTC peer-to-peer call history appears here.'}
          </p>
        </motion.div>
      ) : (
        <div className="space-y-2">
          {filteredLogs.map((log, idx) => {
            const isOutgoing = log.callerId === currentUser?.uid && !log.isIncoming;
            const displayName = log.isGroup
              ? log.groupName || (isAr ? 'مكالمة جماعية' : 'Group Call')
              : isOutgoing
              ? log.receiverName || log.callerName
              : log.callerName;
            const avatar = isOutgoing
              ? log.receiverPhoto || log.callerPhoto
              : log.callerPhoto || log.receiverPhoto;
            const isMissed = log.status === 'missed' || log.status === 'declined';
            const durText = formatDuration(log.duration);

            return (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(idx * 0.03, 0.15), ease: [0.16, 1, 0.3, 1] }}
                className="p-3.5 rounded-[18px] bg-[#131b2e]/90 border border-white/[0.06] flex items-center gap-3"
              >
                <img
                  src={avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${log.chatId}`}
                  alt={displayName}
                  className="w-11 h-11 rounded-full object-cover border border-white/10 shrink-0"
                  referrerPolicy="no-referrer"
                />

                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-semibold truncate ${
                      isMissed ? 'text-rose-400' : 'text-[#dae2fd]'
                    }`}
                  >
                    {displayName}
                  </p>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                    {isMissed ? (
                      <PhoneMissed className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    ) : isOutgoing ? (
                      <PhoneOutgoing className="w-3.5 h-3.5 text-[#5EC8FF] shrink-0" />
                    ) : (
                      <PhoneIncoming className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    )}
                    <span className="truncate">
                      {log.type === 'video' ? (isAr ? 'فيديو' : 'Video') : isAr ? 'صوت' : 'Audio'}
                      {durText ? ` · ${durText}` : ''}
                      {' · '}
                      {formatChatRowTimestamp(log.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() => onRedialLog(log, 'voice')}
                    aria-label="Redial voice"
                    className="w-10 h-10 rounded-full bg-[#171f33] hover:bg-white/10 text-[#5EC8FF] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Phone className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() => onRedialLog(log, 'video')}
                    aria-label="Redial video"
                    className="w-10 h-10 rounded-full bg-[#171f33] hover:bg-white/10 text-[#A855F7] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() => handleDeleteLog(log.id)}
                    aria-label="Delete log"
                    className="w-9 h-9 rounded-full hover:bg-rose-500/15 text-[#64748B] hover:text-rose-400 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
};
