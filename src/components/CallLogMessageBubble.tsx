import React from 'react';
import { 
  Phone, 
  Video, 
  PhoneIncoming, 
  PhoneOutgoing, 
  PhoneMissed, 
  PhoneOff, 
  Users, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Clock, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import { Message, CallMetadata } from '../types';
import { cn } from '../lib/utils';

interface CallLogMessageBubbleProps {
  message: Message;
  currentUserId: string;
  themeName: string;
  isAr?: boolean;
  onCallBack: (type: 'voice' | 'video') => void;
}

export function CallLogMessageBubble({
  message,
  currentUserId,
  themeName,
  isAr = false,
  onCallBack
}: CallLogMessageBubbleProps) {
  const meta: CallMetadata = message.callMetadata || {
    callType: 'voice',
    status: 'ended',
    callerId: message.senderId,
    callerName: isAr ? 'مستخدم' : 'User'
  };

  const isCaller = meta.callerId === currentUserId;
  const isVideo = meta.callType === 'video';
  const isGroup = meta.isGroup;

  // Format call duration helper
  const formatDuration = (seconds?: number) => {
    if (!seconds || seconds <= 0) return '0s';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s}s`;
  };

  // Determine state & visual layout
  const getCallVisuals = () => {
    if (isGroup) {
      return {
        icon: <Users className="w-5 h-5 text-indigo-400" />,
        badgeBg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
        title: isAr ? 'جلسة مكالمة جماعية' : 'Group Call Room',
        desc: meta.status === 'answered'
          ? (isAr ? `انتهت المكالمة • المدة: ${formatDuration(meta.duration)}` : `Call Ended • ${formatDuration(meta.duration)}`)
          : (isAr ? 'تم إغلاق الغرفة الجماعية' : 'Group Room Closed'),
        borderColor: 'border-indigo-500/30',
        accentBg: 'bg-indigo-500/10'
      };
    }

    if (isCaller) {
      // Outgoing call
      if (meta.status === 'answered') {
        return {
          icon: isVideo ? <Video className="w-5 h-5 text-sky-400" /> : <PhoneOutgoing className="w-5 h-5 text-sky-400" />,
          badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
          title: isVideo ? (isAr ? 'مكالمة فيديو صادرة' : 'Outgoing Video Call') : (isAr ? 'مكالمة صوتية صادرة' : 'Outgoing Voice Call'),
          desc: isAr ? `تم الاتصال • ${formatDuration(meta.duration)}` : `Connected • ${formatDuration(meta.duration)}`,
          borderColor: 'border-sky-500/30',
          accentBg: 'bg-sky-500/10'
        };
      } else {
        return {
          icon: <PhoneOff className="w-5 h-5 text-amber-400" />,
          badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          title: isVideo ? (isAr ? 'مكالمة فيديو صادرة' : 'Outgoing Video Call') : (isAr ? 'مكالمة صوتية صادرة' : 'Outgoing Voice Call'),
          desc: meta.status === 'declined' 
            ? (isAr ? 'تم رفض المكالمة من الطرف الآخر' : 'Declined by recipient')
            : (isAr ? 'لم يرد الطرف الآخر' : 'No Answer / Cancelled'),
          borderColor: 'border-amber-500/30',
          accentBg: 'bg-amber-500/10'
        };
      }
    } else {
      // Incoming call
      if (meta.status === 'answered') {
        return {
          icon: isVideo ? <Video className="w-5 h-5 text-emerald-400" /> : <PhoneIncoming className="w-5 h-5 text-emerald-400" />,
          badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          title: isVideo ? (isAr ? 'مكالمة فيديو واردة' : 'Incoming Video Call') : (isAr ? 'مكالمة صوتية واردة' : 'Incoming Voice Call'),
          desc: isAr ? `تم الرد • ${formatDuration(meta.duration)}` : `Answered • ${formatDuration(meta.duration)}`,
          borderColor: 'border-emerald-500/30',
          accentBg: 'bg-emerald-500/10'
        };
      } else {
        return {
          icon: <PhoneMissed className="w-5 h-5 text-rose-400" />,
          badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
          title: isVideo ? (isAr ? 'مكالمة فيديو فائتة' : 'Missed Video Call') : (isAr ? 'مكالمة صوتية فائتة' : 'Missed Voice Call'),
          desc: meta.status === 'declined' 
            ? (isAr ? 'تم رفض المكالمة' : 'Call Declined') 
            : (isAr ? 'مكالمة فائتة لم يتم الرد عليها' : 'Missed Call (No Answer)'),
          borderColor: 'border-rose-500/30',
          accentBg: 'bg-rose-500/10'
        };
      }
    }
  };

  const visuals = getCallVisuals();

  return (
    <div className={cn(
      "w-full max-w-sm rounded-2xl p-3.5 border shadow-xl backdrop-blur-xl transition-all relative overflow-hidden",
      visuals.accentBg,
      visuals.borderColor
    )}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-black/40 border border-white/10 shrink-0 shadow-inner">
            {visuals.icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-black text-white tracking-wide truncate">{visuals.title}</p>
              <span className={cn("px-1.5 py-0.2 rounded-full text-[8px] font-black uppercase border", visuals.badgeBg)}>
                {isVideo ? 'VIDEO' : 'AUDIO'}
              </span>
            </div>
            <p className="text-[11px] text-zinc-300 font-medium mt-0.5">{visuals.desc}</p>
            {meta.declinedByNames && meta.declinedByNames.length > 0 && (
              <p className="text-[9px] text-rose-400 flex items-center gap-1 font-bold mt-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span className="truncate">{isAr ? `مشغول: ${meta.declinedByNames.join(', ')}` : `Busy: ${meta.declinedByNames.join(', ')}`}</span>
              </p>
            )}
          </div>
        </div>

        {/* Action Button: Call Back */}
        <button
          onClick={() => onCallBack(isVideo ? 'video' : 'voice')}
          className="shrink-0 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 border border-white/15 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
          title={isAr ? 'إعادة الاتصال' : 'Call Back'}
        >
          {isVideo ? <Video className="w-3.5 h-3.5 text-cyan-400" /> : <Phone className="w-3.5 h-3.5 text-emerald-400" />}
          <span>{isAr ? 'اتصال' : 'Call Back'}</span>
        </button>
      </div>
    </div>
  );
}
