import React from 'react';
import { motion } from 'motion/react';
import { Plus, Clock, Lock, Trash2, Sparkles, Camera } from 'lucide-react';
import { deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { UserProfile } from '../../types';
import {
  UserMomentGroup,
  formatRelativeMomentTime,
  getMomentRemainingHours,
  isArabicDominant
} from './types';

interface MobileMomentsTabProps {
  currentUser: UserProfile | null;
  momentGroups: UserMomentGroup[];
  isAr: boolean;
  onOpenCreateMoment: () => void;
  onOpenViewer: (groupIdx: number, momentIdx?: number) => void;
}

export const MobileMomentsTab: React.FC<MobileMomentsTabProps> = ({
  currentUser,
  momentGroups,
  isAr,
  onOpenCreateMoment,
  onOpenViewer,
}) => {
  const myGroupIdx = momentGroups.findIndex((g) => g.ownerId === currentUser?.uid);
  const myGroup = myGroupIdx >= 0 ? momentGroups[myGroupIdx] : null;
  const otherGroups = momentGroups.filter((g) => g.ownerId !== currentUser?.uid);

  const handleDeleteMyMoment = async (e: React.MouseEvent, momentId: string) => {
    e.stopPropagation();
    try {
      await deleteDoc(doc(db, 'social_stories', momentId));
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-3 pb-28 lg:px-8 lg:pt-6 lg:pb-8 space-y-5 no-scrollbar font-montserrat">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold text-[#dae2fd] tracking-tight">
            {isAr ? 'اللحظات المشفرة' : 'Encrypted Moments'}
          </h2>
          <p className="text-xs font-medium text-[#94A3B8]">
            {isAr ? 'تختفي جميع اللحظات تلقائياً بعد 24 ساعة' : 'All 24h ephemeral stories auto-destruct securely'}
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={onOpenCreateMoment}
          className="h-11 px-4 rounded-full liquid-privacy-gradient text-white font-semibold text-xs flex items-center gap-1.5 shadow-[0_4px_16px_rgba(59,130,246,0.35)] shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'لحظة جديدة' : 'Add Moment'}</span>
        </motion.button>
      </div>

      {/* My Active Moments Card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-3xl bg-[#131b2e] border border-white/[0.06] p-4 space-y-3 shadow-md"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => (myGroup ? onOpenViewer(myGroupIdx, 0) : onOpenCreateMoment())}
              className="relative w-12 h-12 rounded-full p-[2px] liquid-privacy-gradient shrink-0 cursor-pointer"
            >
              <img
                src={currentUser?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.uid}`}
                alt={currentUser?.displayName || 'You'}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover bg-[#0b1326]"
              />
              {!myGroup && (
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#5EC8FF] text-slate-950 flex items-center justify-center border-2 border-[#131b2e]">
                  <Plus className="w-3 h-3" />
                </span>
              )}
            </motion.button>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">
                {isAr ? 'لحظتك الخاصة' : 'Your Moment'}
              </p>
              <p className="text-xs text-[#94A3B8] truncate">
                {myGroup
                  ? isAr
                    ? `${myGroup.moments.length} لحظة نشطة خلال 24 ساعة`
                    : `${myGroup.moments.length} active · expires within 24h`
                  : isAr
                    ? 'انقر لمشاركة صورة أو حالة مؤقتة'
                    : 'Tap to share a 24h encrypted photo or note'}
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={onOpenCreateMoment}
            className="w-11 h-11 rounded-full bg-[#1E293B] border border-white/10 flex items-center justify-center text-[#5EC8FF] hover:bg-[#283548] transition-colors shrink-0 cursor-pointer"
            aria-label="Create Moment"
          >
            <Camera className="w-5 h-5" />
          </motion.button>
        </div>

        {myGroup && (
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pt-1">
            {myGroup.moments.map((m, idx) => {
              const isImg = m.imageUrl.startsWith('http') || m.imageUrl.startsWith('data:') || m.imageUrl.startsWith('/');
              return (
                <motion.div
                  key={m.id}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onOpenViewer(myGroupIdx, idx)}
                  className="relative w-24 h-32 rounded-2xl overflow-hidden border border-white/10 shrink-0 cursor-pointer bg-[#171f33]"
                >
                  {isImg ? (
                    <img src={m.imageUrl} alt="Moment" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    <div className={`w-full h-full ${m.imageUrl} p-2 flex items-center justify-center`}>
                      <p className="text-[10px] font-semibold text-white text-center line-clamp-4">{m.text}</p>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-between text-[10px] text-white/90">
                    <span>{getMomentRemainingHours(m.createdAt, m.expiresAt)}h</span>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteMyMoment(e, m.id)}
                      aria-label="Delete moment"
                      className="w-6 h-6 rounded-full bg-black/50 flex items-center justify-center text-rose-300 hover:text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Contacts Moments Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
            {isAr ? 'لحظات جهات الاتصال' : 'Recent Updates'}
          </span>
          <span className="text-[11px] font-semibold text-[#ddb7ff] flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>24h Ephemeral</span>
          </span>
        </div>

        {otherGroups.length === 0 ? (
          <div className="rounded-3xl bg-[#131b2e]/70 border border-white/[0.05] p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#1E293B] border border-white/10 flex items-center justify-center mx-auto text-[#5EC8FF]">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#dae2fd]">
                {isAr ? 'لا توجد لحظات من الأصدقاء بعد' : 'No Moments Yet'}
              </p>
              <p className="text-xs text-[#94A3B8] max-w-xs mx-auto">
                {isAr
                  ? 'كن أول من يشارك لحظة مشفرة تختفي تلقائياً بعد 24 ساعة.'
                  : 'Be the first to post an encrypted 24-hour Moment for your circle.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCreateMoment}
              className="h-11 px-5 rounded-full liquid-privacy-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'شارك أول لحظة' : 'Share First Moment'}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 lg:gap-4">
            {otherGroups.map((grp, idx) => {
              const realIdx = momentGroups.findIndex((g) => g.ownerId === grp.ownerId);
              const latest = grp.moments[0];
              const isImg =
                latest.imageUrl.startsWith('http') ||
                latest.imageUrl.startsWith('data:') ||
                latest.imageUrl.startsWith('/');
              return (
                <motion.button
                  key={grp.ownerId}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.2), ease: [0.16, 1, 0.3, 1] }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onOpenViewer(realIdx >= 0 ? realIdx : 0, 0)}
                  className="relative h-60 rounded-3xl overflow-hidden bg-[#131b2e] border border-white/10 text-left group cursor-pointer shadow-md"
                >
                  {isImg ? (
                    <img
                      src={latest.imageUrl}
                      alt={grp.username}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className={`w-full h-full ${latest.imageUrl} p-4 flex items-center justify-center`}>
                      <p
                        dir={isArabicDominant(latest.text) ? 'rtl' : 'ltr'}
                        className="text-sm font-semibold text-white text-center line-clamp-5"
                      >
                        {latest.text}
                      </p>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b1326]/95 via-black/20 to-[#0b1326]/65 pointer-events-none" />

                  {/* Top Avatar Ring + Unviewed Status */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <div
                      className={`w-10 h-10 rounded-full p-[2px] ${
                        grp.hasUnviewed ? 'liquid-privacy-gradient' : 'bg-white/25'
                      }`}
                    >
                      <img
                        src={grp.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${grp.ownerId}`}
                        alt={grp.username}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover bg-[#0b1326]"
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-white/90 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5 text-[#5EC8FF]" />
                      {getMomentRemainingHours(latest.createdAt, latest.expiresAt)}h
                    </span>
                  </div>

                  {/* Bottom Name & Caption */}
                  <div className="absolute bottom-3 left-3 right-3 space-y-0.5">
                    <p className="text-sm font-bold text-white truncate">{grp.username}</p>
                    <p className="text-[11px] text-[#c2c6d6] truncate">
                      {latest.text || formatRelativeMomentTime(latest.createdAt)}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
