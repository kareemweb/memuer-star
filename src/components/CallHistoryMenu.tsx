import React, { useState, useMemo } from 'react';
import { 
  Phone, 
  Video, 
  PhoneIncoming, 
  PhoneOutgoing, 
  PhoneMissed, 
  PhoneOff, 
  Users, 
  Search, 
  Trash2, 
  Clock, 
  MessageSquare,
  Sparkles,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CallLog, UserProfile } from '../types';
import { cn } from '../lib/utils';

interface CallHistoryMenuProps {
  callLogs: CallLog[];
  currentUser: UserProfile;
  themeName: string;
  isAr?: boolean;
  isLight?: boolean;
  onStartCall: (userId: string, type: 'voice' | 'video', isGroup?: boolean, chatId?: string) => void;
  onOpenChat: (chatId: string) => void;
  onClearHistory?: () => void;
  onDeleteLog?: (logId: string) => void;
  onClose?: () => void;
}

export function CallHistoryMenu({
  callLogs,
  currentUser,
  themeName,
  isAr = false,
  isLight = false,
  onStartCall,
  onOpenChat,
  onClearHistory,
  onDeleteLog,
  onClose
}: CallHistoryMenuProps) {
  const [filter, setFilter] = useState<'all' | 'incoming_answered' | 'incoming_declined' | 'outgoing_answered' | 'outgoing_declined' | 'group'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Format call duration helper
  const formatDuration = (seconds?: number) => {
    if (!seconds || seconds <= 0) return '0s';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s}s`;
  };

  // Format timestamp helper
  const formatTimestamp = (timestamp: any) => {
    if (!timestamp) return isAr ? 'الآن' : 'Just now';
    try {
      const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
      const now = new Date();
      const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
      
      const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (diffDays === 0) {
        return `${isAr ? 'اليوم' : 'Today'} ${timeStr}`;
      } else if (diffDays === 1) {
        return `${isAr ? 'أمس' : 'Yesterday'} ${timeStr}`;
      } else {
        return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${timeStr}`;
      }
    } catch {
      return '';
    }
  };

  // Filtered logs
  const filteredLogs = useMemo(() => {
    return callLogs.filter(log => {
      // Filter by category
      if (filter === 'incoming_answered') {
        if (!log.isIncoming || log.status !== 'answered') return false;
      } else if (filter === 'incoming_declined') {
        if (!log.isIncoming || (log.status !== 'declined' && log.status !== 'missed' && log.status !== 'busy')) return false;
      } else if (filter === 'outgoing_answered') {
        if (log.isIncoming || log.status !== 'answered') return false;
      } else if (filter === 'outgoing_declined') {
        if (log.isIncoming || (log.status !== 'declined' && log.status !== 'cancelled' && log.status !== 'busy' && log.status !== 'missed')) return false;
      } else if (filter === 'group') {
        if (!log.isGroup) return false;
      }

      // Filter by search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const targetName = log.isIncoming ? log.callerName : log.receiverName;
        const groupName = log.groupName || '';
        return (targetName && targetName.toLowerCase().includes(q)) || groupName.toLowerCase().includes(q);
      }

      return true;
    });
  }, [callLogs, filter, searchQuery]);

  // Theme styles for the Call menu
  const getThemeBadgeStyles = () => {
    switch (themeName) {
      case 'luxury':
        return {
          activeTab: 'bg-gradient-to-r from-amber-600 to-yellow-600 text-stone-950 font-black shadow-lg shadow-amber-950/40',
          inactiveTab: 'bg-white/5 text-amber-200/70 hover:bg-white/10 hover:text-amber-100',
          card: 'bg-black/60 border-amber-500/20 hover:border-amber-500/40 hover:bg-black/80',
          accentText: 'text-amber-400',
          btnPrimary: 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border-amber-500/30',
          btnCall: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-stone-950 hover:brightness-110 shadow-amber-900/30',
        };
      case 'egypt':
        return {
          activeTab: 'bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 text-stone-950 font-black shadow-lg shadow-amber-950/50',
          inactiveTab: 'bg-[#181007]/80 text-amber-300/70 hover:bg-[#25180c] hover:text-amber-200 border-amber-500/20',
          card: 'bg-[#120c06]/90 border-amber-500/30 hover:border-amber-500/50 hover:bg-[#1a1108]',
          accentText: 'text-amber-400',
          btnPrimary: 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/35 border-amber-500/40',
          btnCall: 'bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 text-stone-950 hover:brightness-110 shadow-amber-950/50',
        };
      case 'midnight':
        return {
          activeTab: 'bg-sky-500 text-slate-950 font-bold shadow-lg shadow-sky-500/25',
          inactiveTab: 'bg-white/5 text-sky-200/70 hover:bg-white/10 hover:text-sky-100',
          card: 'bg-[#070e20]/80 border-sky-500/20 hover:border-sky-500/40 hover:bg-[#0b1633]',
          accentText: 'text-sky-400',
          btnPrimary: 'bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 border-sky-500/30',
          btnCall: 'bg-gradient-to-r from-sky-500 to-blue-600 text-white hover:brightness-110 shadow-sky-500/20',
        };
      case 'forest':
        return {
          activeTab: 'bg-emerald-500 text-emerald-950 font-bold shadow-lg shadow-emerald-500/25',
          inactiveTab: 'bg-white/5 text-emerald-200/70 hover:bg-white/10 hover:text-emerald-100',
          card: 'bg-[#04160f]/80 border-emerald-500/20 hover:border-emerald-500/40 hover:bg-[#072419]',
          accentText: 'text-emerald-400',
          btnPrimary: 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border-emerald-500/30',
          btnCall: 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:brightness-110 shadow-emerald-500/20',
        };
      case 'crimson':
        return {
          activeTab: 'bg-rose-500 text-white font-bold shadow-lg shadow-rose-500/25',
          inactiveTab: 'bg-white/5 text-rose-200/70 hover:bg-white/10 hover:text-rose-100',
          card: 'bg-[#1a040d]/80 border-rose-500/20 hover:border-rose-500/40 hover:bg-[#280715]',
          accentText: 'text-rose-400',
          btnPrimary: 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border-rose-500/30',
          btnCall: 'bg-gradient-to-r from-rose-500 to-pink-600 text-white hover:brightness-110 shadow-rose-500/20',
        };
      case 'vibrant':
        return {
          activeTab: 'bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/25',
          inactiveTab: 'bg-white/5 text-purple-200/70 hover:bg-white/10 hover:text-purple-100',
          card: 'bg-[#120524]/80 border-purple-500/20 hover:border-purple-500/40 hover:bg-[#1a0833]',
          accentText: 'text-purple-400',
          btnPrimary: 'bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 border-purple-500/30',
          btnCall: 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:brightness-110 shadow-purple-500/20',
        };
      default: // liquidglass
        if (isLight) {
          return {
            activeTab: 'liquid-glass--button bg-cyan-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/20',
            inactiveTab: 'liquid-glass--button bg-white/65 text-slate-700 hover:bg-white/90 hover:text-slate-950 border-white/80',
            card: 'liquid-glass--panel border border-white/80 hover:border-cyan-500/50 shadow-lg',
            accentText: 'text-cyan-700',
            btnPrimary: 'liquid-glass--button bg-cyan-500/20 text-cyan-800 hover:bg-cyan-500/30 border border-cyan-500/40',
            btnCall: 'liquid-glass--button bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 shadow-cyan-500/20',
          };
        }
        return {
          activeTab: 'liquid-glass--button bg-cyan-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/25',
          inactiveTab: 'liquid-glass--button bg-white/5 text-cyan-200/70 hover:bg-white/10 hover:text-cyan-100',
          card: 'liquid-glass--panel border border-cyan-500/30 hover:border-cyan-400/50 shadow-xl',
          accentText: 'text-cyan-400',
          btnPrimary: 'liquid-glass--button bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 border border-cyan-500/30',
          btnCall: 'liquid-glass--button bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 shadow-cyan-500/20',
        };
    }
  };

  const t = getThemeBadgeStyles();
  const isLiquidLight = themeName === 'liquidglass' && isLight;

  // Status icon & description helper
  const getCallStatusMeta = (log: CallLog) => {
    if (log.isGroup) {
      return {
        icon: <Users className="w-4 h-4 text-indigo-400" />,
        badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
        title: isAr ? 'مكالمة جماعية' : 'Group Call Room',
        statusText: log.status === 'answered' 
          ? (isAr ? `انتهت • ${formatDuration(log.duration)}` : `Ended • ${formatDuration(log.duration)}`)
          : (isAr ? 'تم إنهاء الجلسة' : 'Room Closed')
      };
    }

    if (log.isIncoming) {
      if (log.status === 'answered') {
        return {
          icon: <ArrowDownLeft className="w-4 h-4 text-emerald-400" />,
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          title: log.type === 'video' ? (isAr ? 'مكالمة فيديو واردة' : 'Incoming Video Call') : (isAr ? 'مكالمة صوتية واردة' : 'Incoming Voice Call'),
          statusText: isAr ? `تم الرد • ${formatDuration(log.duration)}` : `Answered • ${formatDuration(log.duration)}`
        };
      } else {
        return {
          icon: <PhoneMissed className="w-4 h-4 text-rose-400" />,
          badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
          title: log.type === 'video' ? (isAr ? 'مكالمة فيديو فائتة' : 'Missed Video Call') : (isAr ? 'مكالمة صوتية فائتة' : 'Missed Voice Call'),
          statusText: log.status === 'declined' ? (isAr ? 'تم رفضها' : 'Declined') : (isAr ? 'لم يتم الرد' : 'Missed Call')
        };
      }
    } else {
      // Outgoing
      if (log.status === 'answered') {
        return {
          icon: <ArrowUpRight className="w-4 h-4 text-sky-400" />,
          badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
          title: log.type === 'video' ? (isAr ? 'مكالمة فيديو صادرة' : 'Outgoing Video Call') : (isAr ? 'مكالمة صوتية صادرة' : 'Outgoing Voice Call'),
          statusText: isAr ? `متصل • ${formatDuration(log.duration)}` : `Connected • ${formatDuration(log.duration)}`
        };
      } else {
        return {
          icon: <PhoneOff className="w-4 h-4 text-amber-400" />,
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          title: log.type === 'video' ? (isAr ? 'مكالمة فيديو صادرة' : 'Outgoing Video Call') : (isAr ? 'مكالمة صوتية صادرة' : 'Outgoing Voice Call'),
          statusText: log.status === 'declined' 
            ? (isAr ? 'تم رفض المكالمة من الطرف الآخر' : 'Declined by recipient') 
            : (isAr ? 'لم يرد الطرف الآخر' : 'No Answer / Cancelled')
        };
      }
    }
  };

  return (
    <div className="flex flex-col h-full w-full overflow-hidden select-none">
      {/* Top Header */}
      <div className={cn("p-3 sm:p-4 border-b shrink-0 space-y-3", isLiquidLight ? "border-slate-300/60" : "border-white/10")}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={cn("p-2 rounded-xl border", isLiquidLight ? "bg-white/70 border-white/80" : "bg-white/5 border-white/10")}>
              <Phone className={cn("w-4 h-4", t.accentText)} />
            </div>
            <div>
              <h2 className={cn("text-sm font-black tracking-wide", isLiquidLight ? "text-slate-900" : "text-white")}>
                {isAr ? 'سجل المكالمات الشامل' : 'Call History & Rooms'}
              </h2>
              <p className={cn("text-[10px] font-mono", isLiquidLight ? "text-slate-600" : "text-zinc-400")}>
                {filteredLogs.length} {isAr ? 'مكالمة مسجلة' : 'records logged'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {callLogs.length > 0 && onClearHistory && (
              <button
                onClick={onClearHistory}
                className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/25 text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                title={isAr ? 'مسح سجل المكالمات' : 'Clear call history'}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isAr ? 'مسح السجل' : 'Clear All'}</span>
              </button>
            )}

            {onClose && (
              <button
                onClick={onClose}
                className={cn(
                  "p-1.5 rounded-lg transition-all cursor-pointer",
                  themeName === 'liquidglass' && "liquid-glass--button",
                  isLiquidLight ? "bg-white/70 hover:bg-white text-slate-700 hover:text-slate-950" : "bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white"
                )}
                title={isAr ? 'إغلاق' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className={cn("w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2", isLiquidLight ? "text-slate-500" : "text-zinc-400")} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? 'البحث باسم المستخدم أو المكالمة...' : 'Search by name or call record...'}
            className={cn(
              "w-full pl-9 pr-3 py-1.5 rounded-xl text-xs focus:outline-none focus:border-cyan-500/50 transition-all font-medium",
              themeName === 'liquidglass' && "liquid-glass--input",
              isLiquidLight ? "bg-white/70 border border-white/80 text-slate-900 placeholder-slate-500" : "bg-black/40 border border-white/10 text-white placeholder-zinc-500"
            )}
          />
        </div>

        {/* Filter Pills Grid */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 pt-0.5">
          {[
            { id: 'all', label: isAr ? 'الكل' : 'All', icon: <Clock className="w-3 h-3" /> },
            { id: 'incoming_answered', label: isAr ? 'واردة ومجابة' : 'Incoming Answered', icon: <ArrowDownLeft className="w-3 h-3 text-emerald-400" /> },
            { id: 'incoming_declined', label: isAr ? 'واردة ومرفوضة' : 'Incoming Declined', icon: <PhoneMissed className="w-3 h-3 text-rose-400" /> },
            { id: 'outgoing_answered', label: isAr ? 'صادرة ومجابة' : 'Outgoing Answered', icon: <ArrowUpRight className="w-3 h-3 text-sky-400" /> },
            { id: 'outgoing_declined', label: isAr ? 'صادرة ومرفوضة' : 'Outgoing Declined', icon: <PhoneOff className="w-3 h-3 text-amber-400" /> },
            { id: 'group', label: isAr ? 'غرف جماعية' : 'Group Rooms', icon: <Users className="w-3 h-3 text-indigo-400" /> },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as any)}
              className={cn(
                "px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all flex items-center gap-1.5 border shrink-0",
                filter === tab.id
                  ? t.activeTab
                  : cn("border-white/5", t.inactiveTab)
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Call Logs List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2.5">
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center p-4">
            <div className={cn("w-12 h-12 rounded-2xl border flex items-center justify-center mb-3", isLiquidLight ? "bg-white/70 border-white/80" : "bg-white/5 border-white/10")}>
              <Phone className="w-6 h-6 text-zinc-500" />
            </div>
            <p className={cn("text-xs font-bold mb-1", isLiquidLight ? "text-slate-900" : "text-white")}>
              {isAr ? 'لا توجد سجلات مكالمات' : 'No call logs found'}
            </p>
            <p className={cn("text-[10px] max-w-xs", isLiquidLight ? "text-slate-600" : "text-zinc-400")}>
              {searchQuery.trim() 
                ? (isAr ? 'لا توجد مكالمات تطابق بحثك' : 'No calls match your search query')
                : (isAr ? 'ستظهر هنا المكالمات الصادرة والواردة والمرفوضة والغرف الجماعية' : 'Your answered, missed, declined, and group calls will be securely recorded here')}
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {filteredLogs.map(log => {
              const meta = getCallStatusMeta(log);
              const targetUserId = log.isIncoming ? log.callerId : log.receiverId;
              const displayName = log.isGroup 
                ? (log.groupName || (isAr ? 'مكالمة جماعية' : 'Group Call'))
                : (log.isIncoming ? log.callerName : log.receiverName || (isAr ? 'مستخدم' : 'User'));
              const displayPhoto = log.isIncoming ? log.callerPhoto : log.receiverPhoto;

              return (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={cn(
                    "p-3 rounded-2xl border transition-all relative group flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg backdrop-blur-md",
                    t.card
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Avatar with call badge */}
                    <div className="relative shrink-0">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-white/10 border border-white/20">
                        {log.isGroup ? (
                          <div className="w-full h-full flex items-center justify-center bg-indigo-600/30">
                            <Users className="w-5 h-5 text-indigo-300" />
                          </div>
                        ) : (
                          <img
                            src={displayPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${targetUserId || log.id}`}
                            alt={displayName}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        )}
                      </div>
                      <div className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-black/90 border border-white/20">
                        {meta.icon}
                      </div>
                    </div>

                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className={cn("text-xs font-black truncate", isLiquidLight ? "text-slate-900" : "text-white")}>{displayName}</p>
                        <span className={cn("px-1.5 py-0.2 rounded-full text-[8px] font-bold border", meta.badgeColor)}>
                          {log.type === 'video' ? 'VIDEO' : 'VOICE'}
                        </span>
                      </div>
                      <p className={cn("text-[10px] flex items-center gap-1 font-medium mt-0.5", isLiquidLight ? "text-slate-700" : "text-zinc-300")}>
                        <span>{meta.statusText}</span>
                      </p>
                      {log.declinedByNames && log.declinedByNames.length > 0 && (
                        <p className="text-[9px] text-rose-500 flex items-center gap-1 font-bold mt-0.5">
                          <AlertCircle className="w-2.5 h-2.5" />
                          <span>{isAr ? `مشغول: ${log.declinedByNames.join(', ')}` : `Busy: ${log.declinedByNames.join(', ')}`}</span>
                        </p>
                      )}
                      <p className={cn("text-[9px] font-mono mt-0.5", isLiquidLight ? "text-slate-500" : "text-zinc-500")}>
                        {formatTimestamp(log.createdAt)}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    {/* Open chat */}
                    {log.chatId && (
                      <button
                        onClick={() => onOpenChat(log.chatId)}
                        className={cn("p-2 rounded-xl border transition-all", t.btnPrimary)}
                        title={isAr ? 'فتح المحادثة' : 'Open Chat'}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Quick Call Back Buttons */}
                    {targetUserId && (
                      <>
                        <button
                          onClick={() => onStartCall(targetUserId, 'voice', log.isGroup, log.chatId)}
                          className={cn(
                            "px-2.5 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all",
                            t.btnPrimary
                          )}
                          title={isAr ? 'إعادة الاتصال صوتياً' : 'Voice Call Back'}
                        >
                          <Phone className="w-3 h-3" />
                          <span className="hidden sm:inline">{isAr ? 'صوت' : 'Audio'}</span>
                        </button>
                        <button
                          onClick={() => onStartCall(targetUserId, 'video', log.isGroup, log.chatId)}
                          className={cn(
                            "px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all shadow-md active:scale-95",
                            t.btnCall
                          )}
                          title={isAr ? 'إعادة الاتصال فيديو' : 'Video Call Back'}
                        >
                          <Video className="w-3 h-3" />
                          <span className="hidden sm:inline">{isAr ? 'فيديو' : 'Video'}</span>
                        </button>
                      </>
                    )}

                    {/* Delete single log */}
                    {onDeleteLog && (
                      <button
                        onClick={() => onDeleteLog(log.id)}
                        className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                        title={isAr ? 'حذف هذا السجل' : 'Delete record'}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
