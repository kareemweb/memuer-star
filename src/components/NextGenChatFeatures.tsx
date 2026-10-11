import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Clock, 
  BarChart2, 
  Plus, 
  Trash2, 
  Check, 
  X, 
  FileText, 
  Image as ImageIcon, 
  Mic, 
  Link as LinkIcon, 
  Lock, 
  Eye, 
  EyeOff, 
  Send, 
  Flame, 
  AlertCircle, 
  Sparkles,
  Calendar,
  BellOff,
  Download,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Message, PollData, PollOption, ChatSession, UserProfile } from '../types';

// ==========================================
// 1. POLL CREATOR MODAL
// ==========================================
interface PollCreatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreatePoll: (pollData: PollData) => void;
  isAr?: boolean;
}

export function PollCreatorModal({ isOpen, onClose, onCreatePoll, isAr }: PollCreatorModalProps) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [isMultiple, setIsMultiple] = useState(false);

  if (!isOpen) return null;

  const handleAddOption = () => {
    if (options.length < 8) {
      setOptions([...options, '']);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleOptionChange = (index: number, val: string) => {
    const updated = [...options];
    updated[index] = val;
    setOptions(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQuestion = question.trim();
    const cleanOptions = options.map(o => o.trim()).filter(Boolean);

    if (!cleanQuestion || cleanOptions.length < 2) return;

    const pollOptions: PollOption[] = cleanOptions.map((text, idx) => ({
      id: `opt_${Date.now()}_${idx}`,
      text,
      votes: []
    }));

    onCreatePoll({
      question: cleanQuestion,
      options: pollOptions,
      isMultiple
    });

    setQuestion('');
    setOptions(['', '']);
    setIsMultiple(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[130] bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        className="w-full max-w-md bg-zinc-900 border border-white/10 rounded-3xl p-6 shadow-2xl space-y-5"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <BarChart2 className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-white">
              {isAr ? 'إنشاء استطلاع رأي مباشر' : 'Create Live In-Chat Poll'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1.5 text-zinc-400 hover:text-white rounded-lg cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 block mb-1">
              {isAr ? 'سؤال الاستطلاع' : 'Poll Question'}
            </label>
            <input
              type="text"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder={isAr ? 'ما الذي تود طرحه على المشاركين؟' : 'Ask a question...'}
              className="w-full py-2.5 px-3.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 block">
              {isAr ? 'الخيارات (خياران على الأقل)' : 'Poll Options (Min. 2)'}
            </label>
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={opt}
                  onChange={e => handleOptionChange(idx, e.target.value)}
                  placeholder={`${isAr ? 'الخيار' : 'Option'} ${idx + 1}`}
                  className="flex-1 py-2 px-3 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
                  required={idx < 2}
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(idx)}
                    className="p-2 text-zinc-500 hover:text-rose-400 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}

            {options.length < 8 && (
              <button
                type="button"
                onClick={handleAddOption}
                className="w-full py-2 border border-dashed border-white/15 hover:border-cyan-400/40 rounded-xl text-xs font-bold text-cyan-300 hover:text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {isAr ? 'إضافة خيار آخر' : 'Add Another Option'}
              </button>
            )}
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isMultiple}
                onChange={e => setIsMultiple(e.target.checked)}
                className="w-4 h-4 accent-cyan-400 rounded"
              />
              <span>{isAr ? 'السماح باختيارات متعددة' : 'Allow multiple answers'}</span>
            </label>

            <button
              type="submit"
              disabled={!question.trim() || options.filter(o => o.trim()).length < 2}
              className="py-2.5 px-5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-lg cursor-pointer active:scale-95 transition-all"
            >
              {isAr ? 'نشر الاستطلاع' : 'Create Poll'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ==========================================
// 2. POLL MESSAGE BUBBLE IN CHAT
// ==========================================
interface PollMessageBubbleProps {
  message: Message;
  currentUserId: string;
  onVote: (messageId: string, optionId: string) => void;
  isAr?: boolean;
}

export function PollMessageBubble({ message, currentUserId, onVote, isAr }: PollMessageBubbleProps) {
  const poll = message.pollData;
  if (!poll) return null;

  const totalVotes = poll.options.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0);
  const userVotedOptionIds = poll.options
    .filter(opt => opt.votes?.includes(currentUserId))
    .map(opt => opt.id);

  return (
    <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 min-w-[240px] sm:min-w-[280px] max-w-sm space-y-3">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9px] font-mono uppercase tracking-wider text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40 flex items-center gap-1">
            <BarChart2 className="w-3 h-3" />
            {isAr ? 'استطلاع رأي' : 'Live Poll'}
          </span>
          <span className="text-[10px] text-zinc-400 font-mono">
            {totalVotes} {isAr ? 'صوت' : 'votes'}
          </span>
        </div>
        <h4 className="text-xs sm:text-sm font-bold text-white leading-snug">
          {poll.question}
        </h4>
        {poll.isMultiple && (
          <p className="text-[9px] text-zinc-400">
            {isAr ? 'يمكنك اختيار أكثر من إجابة' : 'Multiple choices allowed'}
          </p>
        )}
      </div>

      <div className="space-y-2">
        {poll.options.map(option => {
          const voteCount = option.votes?.length || 0;
          const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
          const isSelected = option.votes?.includes(currentUserId);

          return (
            <button
              key={option.id}
              onClick={() => onVote(message.id, option.id)}
              className={`w-full relative text-left p-2.5 rounded-xl border transition-all cursor-pointer overflow-hidden ${
                isSelected 
                  ? 'bg-cyan-500/15 border-cyan-400/50 shadow-[0_0_10px_rgba(6,182,212,0.2)]' 
                  : 'bg-white/5 border-white/10 hover:border-white/20'
              }`}
            >
              {/* Progress bar background */}
              <div 
                className={`absolute top-0 bottom-0 left-0 transition-all duration-300 pointer-events-none opacity-25 ${
                  isSelected ? 'bg-cyan-400' : 'bg-white/20'
                }`}
                style={{ width: `${percentage}%` }}
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                    isSelected ? 'border-cyan-400 bg-cyan-400 text-black' : 'border-white/30'
                  }`}>
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
                  <span className={`text-xs font-semibold truncate ${isSelected ? 'text-white' : 'text-zinc-200'}`}>
                    {option.text}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 text-right">
                  <span className="text-[10px] font-mono text-zinc-400">{voteCount}</span>
                  <span className="text-[11px] font-mono font-bold text-cyan-300 min-w-[32px] text-right">
                    {percentage}%
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ==========================================
// 3. DISAPPEARING MESSAGES MODAL
// ==========================================
interface DisappearingMessagesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDuration?: number; // seconds
  onSelectDuration: (duration: number) => void;
  isAr?: boolean;
}

export function DisappearingMessagesModal({
  isOpen,
  onClose,
  currentDuration = 0,
  onSelectDuration,
  isAr
}: DisappearingMessagesModalProps) {
  if (!isOpen) return null;

  const durations = [
    { labelEn: 'Off (Keep Forever)', labelAr: 'إيقاف (الاحتفاظ دائماً)', val: 0 },
    { labelEn: '24 Hours', labelAr: '24 ساعة', val: 86400 },
    { labelEn: '7 Days', labelAr: '7 أيام', val: 604800 },
    { labelEn: '30 Days', labelAr: '30 يوماً', val: 2592000 }
  ];

  return (
    <div className="fixed inset-0 z-[130] bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                {isAr ? 'الرسائل ذاتية الاختفاء' : 'Disappearing Messages'}
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isAr ? 'تختفي الرسائل الجديدة تلقائياً بعد المدة المحددة' : 'New messages self-destruct after timer'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-zinc-400 hover:text-white rounded-lg cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          {durations.map(d => {
            const isSelected = currentDuration === d.val;
            return (
              <button
                key={d.val}
                type="button"
                onClick={() => {
                  onSelectDuration(d.val);
                  onClose();
                }}
                className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500/15 border-amber-400/50 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                    : 'bg-white/5 border-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                    isSelected ? 'border-amber-400 bg-amber-400 text-black' : 'border-white/30'
                  }`}>
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
                  <span className="text-xs font-bold text-white">
                    {isAr ? d.labelAr : d.labelEn}
                  </span>
                </div>

                {d.val > 0 && (
                  <span className="text-[9px] font-mono text-amber-400 uppercase tracking-widest">
                    Timer
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

// ==========================================
// 4. IN-CHAT MEDIA, FILES & LINK VAULT DRAWER
// ==========================================
interface InChatMediaVaultDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  messages: Message[];
  chatName: string;
  isAr?: boolean;
}

export function InChatMediaVaultDrawer({
  isOpen,
  onClose,
  messages,
  chatName,
  isAr
}: InChatMediaVaultDrawerProps) {
  const [activeTab, setActiveTab] = useState<'media' | 'files' | 'voice' | 'links'>('media');

  // Filter messages by tab
  const mediaItems = useMemo(() => {
    return (messages || []).filter(m => m.type === 'file' && m.fileMetadata?.mimeType?.startsWith('image/'));
  }, [messages]);

  const fileItems = useMemo(() => {
    return (messages || []).filter(m => m.type === 'file' && !m.fileMetadata?.mimeType?.startsWith('image/'));
  }, [messages]);

  const voiceItems = useMemo(() => {
    return (messages || []).filter(m => m.type === 'audio');
  }, [messages]);

  const linkItems = useMemo(() => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const links: { id: string; url: string; date: any }[] = [];
    (messages || []).forEach(m => {
      if (m.type === 'text' && m.content) {
        const matches = m.content.match(urlRegex);
        if (matches) {
          matches.forEach(url => {
            links.push({ id: `${m.id}_${url}`, url, date: m.createdAt });
          });
        }
      }
    });
    return links;
  }, [messages]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[125] bg-black/60 backdrop-blur-sm flex justify-end">
      <motion.div
        initial={{ x: 340, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 340, opacity: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="w-full max-w-sm h-full bg-zinc-950 border-l border-white/10 flex flex-col p-4 shadow-2xl"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white">
              {isAr ? 'خزينة وسائط ومستندات المحادثة' : 'Chat Shared Vault'}
            </h3>
            <p className="text-[10px] text-zinc-400 truncate max-w-[200px]">{chatName}</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-zinc-400 hover:text-white rounded-lg cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-black/40 p-1 rounded-xl border border-white/10 gap-1 my-3">
          {[
            { id: 'media', label: isAr ? 'الصور' : 'Media', count: mediaItems.length, icon: ImageIcon },
            { id: 'files', label: isAr ? 'الملفات' : 'Files', count: fileItems.length, icon: FileText },
            { id: 'voice', label: isAr ? 'الصوتيات' : 'Audio', count: voiceItems.length, icon: Mic },
            { id: 'links', label: isAr ? 'الروابط' : 'Links', count: linkItems.length, icon: LinkIcon }
          ].map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`flex-1 py-1.5 px-1 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                  activeTab === t.id ? 'bg-cyan-500 text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label} ({t.count})</span>
              </button>
            );
          })}
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 custom-scrollbar">
          {activeTab === 'media' && (
            mediaItems.length === 0 ? (
              <div className="h-44 flex flex-col items-center justify-center text-center p-4 space-y-2 text-zinc-500">
                <ImageIcon className="w-8 h-8 opacity-40" />
                <p className="text-xs">{isAr ? 'لا توجد صور أو فيديوهات مشتركة بعد' : 'No shared media yet'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {mediaItems.map(item => (
                  <a
                    key={item.id}
                    href={item.content}
                    download={item.fileMetadata?.name || 'media.jpg'}
                    target="_blank"
                    rel="noreferrer"
                    className="aspect-square rounded-xl overflow-hidden border border-white/10 bg-black/30 group relative block"
                  >
                    <img src={item.content} alt="Media" className="w-full h-full object-cover group-hover:scale-105 transition-all" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Download className="w-4 h-4 text-white" />
                    </div>
                  </a>
                ))}
              </div>
            )
          )}

          {activeTab === 'files' && (
            fileItems.length === 0 ? (
              <div className="h-44 flex flex-col items-center justify-center text-center p-4 space-y-2 text-zinc-500">
                <FileText className="w-8 h-8 opacity-40" />
                <p className="text-xs">{isAr ? 'لا توجد ملفات أو مستندات مشتركة' : 'No shared files yet'}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {fileItems.map(item => (
                  <div key={item.id} className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{item.fileMetadata?.name || 'File'}</p>
                        <p className="text-[9px] text-zinc-500 font-mono">
                          {Math.round((item.fileMetadata?.size || 0) / 1024)} KB
                        </p>
                      </div>
                    </div>
                    <a
                      href={item.content}
                      download={item.fileMetadata?.name || 'document'}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-white"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'voice' && (
            voiceItems.length === 0 ? (
              <div className="h-44 flex flex-col items-center justify-center text-center p-4 space-y-2 text-zinc-500">
                <Mic className="w-8 h-8 opacity-40" />
                <p className="text-xs">{isAr ? 'لا توجد رسائل صوتية مسجلة' : 'No voice notes yet'}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {voiceItems.map((item, idx) => (
                  <div key={item.id} className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Mic className="w-4 h-4 text-purple-400" />
                      <div>
                        <p className="text-xs font-bold text-white">{isAr ? `تسجيل صوتي ${idx + 1}` : `Voice Note ${idx + 1}`}</p>
                        <p className="text-[9px] text-zinc-500 font-mono">{item.duration ? `${item.duration}s` : ''}</p>
                      </div>
                    </div>
                    <audio src={item.content} controls className="h-7 w-32 max-w-[140px]" />
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'links' && (
            linkItems.length === 0 ? (
              <div className="h-44 flex flex-col items-center justify-center text-center p-4 space-y-2 text-zinc-500">
                <LinkIcon className="w-8 h-8 opacity-40" />
                <p className="text-xs">{isAr ? 'لا توجد روابط مشتركة' : 'No links shared yet'}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {linkItems.map((item, idx) => (
                  <a
                    key={idx}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-400/40 flex items-center justify-between gap-2 group transition-all block"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ExternalLink className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span className="text-xs text-cyan-300 group-hover:underline truncate">{item.url}</span>
                    </div>
                  </a>
                ))}
              </div>
            )
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ==========================================
// 5. VIEW ONCE VIEWER MODAL
// ==========================================
interface ViewOnceViewerModalProps {
  message: Message | null;
  onCloseAndBurn: () => void;
  isAr?: boolean;
}

export function ViewOnceViewerModal({ message, onCloseAndBurn, isAr }: ViewOnceViewerModalProps) {
  if (!message) return null;

  const isImage = message.type === 'file' && message.fileMetadata?.mimeType?.startsWith('image/');

  return (
    <div className="fixed inset-0 z-[150] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-lg flex items-center justify-between text-white p-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-black flex items-center justify-center">
            1
          </span>
          <span className="text-xs font-bold uppercase tracking-wider">
            {isAr ? 'رسالة تُعرض لمرة واحدة فقط' : 'View-Once Self-Destruct Media'}
          </span>
        </div>
        <button
          onClick={onCloseAndBurn}
          className="py-1 px-3 bg-white/10 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition-all cursor-pointer"
        >
          {isAr ? 'إغلاق وإتلاف (Burn)' : 'Close & Destroy'}
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 max-w-full max-h-[80vh]">
        {isImage ? (
          <img src={message.content} alt="View once" className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl border border-white/10 select-none" />
        ) : (
          <div className="p-8 rounded-3xl bg-zinc-900 border border-white/10 max-w-md text-center space-y-4">
            <Flame className="w-10 h-10 text-amber-500 mx-auto animate-bounce" />
            <p className="text-sm font-semibold text-white whitespace-pre-wrap">{message.content}</p>
            <p className="text-[10px] text-zinc-400">
              {isAr ? 'ستتم إزالة هذه الرسالة نهائياً فور إغلاق هذه النافذة.' : 'This message will self-destruct once you exit.'}
            </p>
          </div>
        )}
      </div>

      <div className="p-3 text-[10px] text-zinc-500 font-mono">
        🛡️ ANTI-SCREENSHOT SHIELD • MEMUER SECURE VAULT
      </div>
    </div>
  );
}

// ==========================================
// 6. APP LOCK SCREEN (PATTERN & PIN SECURE SUITE)
// ==========================================
export interface AppLockScreenProps {
  isLocked: boolean;
  lockType?: 'pin' | 'pattern';
  expectedSecret: string;
  onUnlock: () => void;
  onOpenSetup?: () => void;
  isAr?: boolean;
}

export function AppLockScreen({
  isLocked,
  lockType = 'pin',
  expectedSecret,
  onUnlock,
  onOpenSetup,
  isAr
}: AppLockScreenProps) {
  const [pinInput, setPinInput] = useState('');
  const [patternDots, setPatternDots] = useState<number[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [errorShake, setErrorShake] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [currentMode, setCurrentMode] = useState<'pin' | 'pattern'>(lockType);
  const [currentMousePos, setCurrentMousePos] = useState<{ x: number; y: number } | null>(null);
  const patternGridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrentMode(lockType);
  }, [lockType]);

  useEffect(() => {
    if (isLocked) {
      setPinInput('');
      setPatternDots([]);
      setErrorShake(false);
      setErrorMessage('');
    }
  }, [isLocked]);

  if (!isLocked) return null;

  // PIN validation handler
  const handleDigit = (digit: string) => {
    const requiredLength = expectedSecret?.length === 6 ? 6 : 4;
    if (pinInput.length < requiredLength) {
      const next = pinInput + digit;
      setPinInput(next);
      if (next.length === requiredLength) {
        if (next === expectedSecret) {
          onUnlock();
          setPinInput('');
        } else {
          setErrorShake(true);
          setErrorMessage(isAr ? 'رمز PIN غير صحيح' : 'Incorrect PIN code');
          setTimeout(() => {
            setErrorShake(false);
            setPinInput('');
            setErrorMessage('');
          }, 700);
        }
      }
    }
  };

  const handleBackspace = () => {
    setPinInput(prev => prev.slice(0, -1));
  };

  // Pattern Dot Coordinates Calculator
  const getDotCenter = (index: number) => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    return {
      x: col * 38 + 12,
      y: row * 38 + 12
    };
  };

  // Pattern Touch / Drag tracking
  const handleDotTouch = (dotIdx: number) => {
    if (!patternDots.includes(dotIdx)) {
      setPatternDots(prev => [...prev, dotIdx]);
    }
  };

  const handlePatternStart = (dotIdx: number) => {
    setIsDrawing(true);
    setPatternDots([dotIdx]);
    setErrorMessage('');
  };

  const handlePatternMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawing || !patternGridRef.current) return;
    const rect = patternGridRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setCurrentMousePos({ x, y });

    for (let i = 0; i < 9; i++) {
      const row = Math.floor(i / 3);
      const col = i % 3;
      const dotCenterX = (col * (rect.width / 2.6)) + (rect.width * 0.12);
      const dotCenterY = (row * (rect.height / 2.6)) + (rect.height * 0.12);
      const dist = Math.hypot(x - dotCenterX, y - dotCenterY);
      if (dist < 32 && !patternDots.includes(i)) {
        setPatternDots(prev => [...prev, i]);
        break;
      }
    }
  };

  const handlePatternEnd = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    setCurrentMousePos(null);

    if (patternDots.length < 3) {
      setPatternDots([]);
      return;
    }

    const drawnPatternStr = patternDots.join('-');
    if (drawnPatternStr === expectedSecret) {
      onUnlock();
      setPatternDots([]);
    } else {
      setErrorShake(true);
      setErrorMessage(isAr ? 'النمط غير صحيح' : 'Incorrect pattern');
      setTimeout(() => {
        setErrorShake(false);
        setPatternDots([]);
        setErrorMessage('');
      }, 700);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] backdrop-blur-3xl flex flex-col items-center justify-center p-6 text-white select-none bg-slate-950/95">
      <div className={`w-full max-w-xs text-center space-y-5 relative z-10 ${errorShake ? 'animate-shake' : ''}`}>
        <div className="space-y-2">
          <div className="w-16 h-16 rounded-3xl flex items-center justify-center mx-auto shadow-2xl transition-all bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 shadow-[0_0_25px_rgba(6,182,212,0.3)]">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black tracking-tight">
            {isAr ? 'تطبيق ميميور مقفل' : 'Memuer Vault Locked'}
          </h2>
          <p className="text-xs text-zinc-400">
            {currentMode === 'pattern'
              ? (isAr ? 'ارسم نمط الأمان لفتح القفل' : 'Draw security pattern to unlock')
              : (isAr ? `أدخل رمز PIN المكون من ${expectedSecret?.length === 6 ? '6' : '4'} أرقام` : `Enter ${expectedSecret?.length === 6 ? '6' : '4'}-digit master PIN`)}
          </p>
          {errorMessage && (
            <p className="text-xs font-bold text-rose-400 animate-pulse">{errorMessage}</p>
          )}
        </div>

        {/* Lock Mode Switcher (if both configured) */}
        <div className="flex justify-center gap-2">
          <button
            onClick={() => setCurrentMode('pin')}
            className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
              currentMode === 'pin'
                ? 'bg-cyan-500 text-black'
                : 'bg-white/5 text-zinc-400 hover:text-white'
            }`}
          >
            PIN
          </button>
          <button
            onClick={() => setCurrentMode('pattern')}
            className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
              currentMode === 'pattern'
                ? 'bg-cyan-500 text-black'
                : 'bg-white/5 text-zinc-400 hover:text-white'
            }`}
          >
            {isAr ? 'النمط 🔮' : 'Pattern 🔮'}
          </button>
        </div>

        {/* 1. PATTERN LOCK CANVAS MODE */}
        {currentMode === 'pattern' ? (
          <div className="flex flex-col items-center space-y-4 pt-2">
            <div
              ref={patternGridRef}
              onPointerMove={handlePatternMove}
              onPointerUp={handlePatternEnd}
              onPointerLeave={handlePatternEnd}
              className="relative w-64 h-64 rounded-3xl p-4 touch-none border backdrop-blur-xl bg-slate-900/60 border-cyan-500/20 shadow-2xl"
            >
              {/* SVG Connecting Lines */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
                {patternDots.map((dot, idx) => {
                  if (idx === patternDots.length - 1) return null;
                  const nextDot = patternDots[idx + 1];
                  const c1 = getDotCenter(dot);
                  const c2 = getDotCenter(nextDot);
                  return (
                    <line
                      key={idx}
                      x1={`${c1.x}%`}
                      y1={`${c1.y}%`}
                      x2={`${c2.x}%`}
                      y2={`${c2.y}%`}
                      stroke={errorShake ? '#f43f5e' : '#22d3ee'}
                      strokeWidth="5"
                      strokeLinecap="round"
                      className="drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                    />
                  );
                })}
              </svg>

              {/* 3x3 Interactive Dots */}
              <div className="grid grid-cols-3 gap-6 h-full relative z-10">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => {
                  const isActive = patternDots.includes(idx);
                  return (
                    <div
                      key={idx}
                      onPointerDown={() => handlePatternStart(idx)}
                      onPointerEnter={() => isDrawing && handleDotTouch(idx)}
                      className="flex items-center justify-center cursor-pointer"
                    >
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all ${
                          isActive
                            ? errorShake
                              ? 'bg-rose-500 border-rose-400 scale-125 shadow-[0_0_15px_rgba(244,63,94,0.8)]'
                              : 'bg-cyan-400 border-cyan-200 scale-125 shadow-[0_0_15px_rgba(6,182,212,0.9)]'
                            : 'bg-white/10 border-white/20 hover:bg-white/20'
                        }`}
                      >
                        <div className={`w-3.5 h-3.5 rounded-full ${isActive ? 'bg-white' : 'bg-white/60'}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="text-[10px] text-zinc-500">
              {isAr ? 'اسحب بين النقاط للرسم والتحقق' : 'Connect dots to draw pattern'}
            </p>
          </div>
        ) : (
          /* 2. NUMERIC PIN KEYPAD MODE */
          <div className="space-y-4 pt-1">
            {/* Dots indicator */}
            <div className="flex justify-center gap-3">
              {Array.from({ length: expectedSecret?.length === 6 ? 6 : 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className={`w-3.5 h-3.5 rounded-full border transition-all ${
                    idx < pinInput.length
                      ? errorShake
                        ? 'bg-rose-500 border-rose-300 scale-110 shadow-[0_0_10px_rgba(244,63,94,0.8)]'
                        : 'bg-cyan-400 border-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.8)] scale-110'
                      : 'bg-transparent border-white/20'
                  }`}
                />
              ))}
            </div>

            {/* Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleDigit(num)}
                  className="h-12 rounded-2xl bg-white/5 hover:bg-white/15 border border-white/10 text-lg font-mono font-bold active:scale-90 transition-all cursor-pointer"
                >
                  {num}
                </button>
              ))}
              <div className="h-12 flex items-center justify-center">
                {onOpenSetup && (
                  <button
                    type="button"
                    onClick={onOpenSetup}
                    className="text-[10px] text-zinc-500 hover:text-white transition-all underline cursor-pointer"
                  >
                    {isAr ? 'إعادة ضبط' : 'Reset'}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="h-12 rounded-2xl bg-white/5 hover:bg-white/15 border border-white/10 text-lg font-mono font-bold active:scale-90 transition-all cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                className="h-12 rounded-2xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-mono font-bold text-zinc-400 hover:text-white active:scale-90 transition-all cursor-pointer flex items-center justify-center"
              >
                ⌫
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 6B. APP LOCK SETUP MODAL (PATTERN & PIN)
// ==========================================
interface AppLockSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveLock: (type: 'pin' | 'pattern', secret: string) => void;
  isAr?: boolean;
}

export function AppLockSetupModal({
  isOpen,
  onClose,
  onSaveLock,
  isAr
}: AppLockSetupModalProps) {
  const [selectedType, setSelectedType] = useState<'pin' | 'pattern'>('pin');
  const [step, setStep] = useState<'first' | 'confirm'>('first');
  const [firstSecret, setFirstSecret] = useState('');
  const [confirmSecret, setConfirmSecret] = useState('');
  const [patternDots, setPatternDots] = useState<number[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const patternGridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setStep('first');
      setFirstSecret('');
      setConfirmSecret('');
      setPatternDots([]);
      setErrorMsg('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDigit = (digit: string) => {
    setErrorMsg('');
    if (step === 'first') {
      if (firstSecret.length < 4) {
        const next = firstSecret + digit;
        setFirstSecret(next);
        if (next.length === 4) {
          setTimeout(() => setStep('confirm'), 200);
        }
      }
    } else {
      if (confirmSecret.length < 4) {
        const next = confirmSecret + digit;
        setConfirmSecret(next);
        if (next.length === 4) {
          if (next === firstSecret) {
            onSaveLock('pin', next);
            onClose();
          } else {
            setErrorMsg(isAr ? 'رمز PIN غير متطابق، حاول مجدداً' : 'PIN codes do not match. Try again');
            setConfirmSecret('');
          }
        }
      }
    }
  };

  const handlePatternStart = (dotIdx: number) => {
    setIsDrawing(true);
    setPatternDots([dotIdx]);
    setErrorMsg('');
  };

  const handlePatternMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawing || !patternGridRef.current) return;
    const rect = patternGridRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (let i = 0; i < 9; i++) {
      const row = Math.floor(i / 3);
      const col = i % 3;
      const dotCenterX = (col * (rect.width / 2.6)) + (rect.width * 0.12);
      const dotCenterY = (row * (rect.height / 2.6)) + (rect.height * 0.12);
      const dist = Math.hypot(x - dotCenterX, y - dotCenterY);
      if (dist < 32 && !patternDots.includes(i)) {
        setPatternDots(prev => [...prev, i]);
        break;
      }
    }
  };

  const handlePatternEnd = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (patternDots.length < 4) {
      setErrorMsg(isAr ? 'يجب توصيل 4 نقاط على الأقل' : 'Connect at least 4 dots');
      setPatternDots([]);
      return;
    }

    const patternStr = patternDots.join('-');
    if (step === 'first') {
      setFirstSecret(patternStr);
      setPatternDots([]);
      setStep('confirm');
    } else {
      if (patternStr === firstSecret) {
        onSaveLock('pattern', patternStr);
        onClose();
      } else {
        setErrorMsg(isAr ? 'النمط غير متطابق، أعد المحاولة' : 'Patterns do not match. Try again');
        setPatternDots([]);
      }
    }
  };

  const getDotCenter = (index: number) => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    return {
      x: col * 38 + 12,
      y: row * 38 + 12
    };
  };

  return (
    <div className="fixed inset-0 z-[210] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-sm bg-zinc-950 border border-white/10 rounded-3xl p-6 shadow-2xl text-white space-y-5"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-black">
              {isAr ? 'إعداد قفل الأمان للمحادثات' : 'Security Lock Setup'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Lock Type Selector */}
        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10 gap-1">
          <button
            onClick={() => { setSelectedType('pin'); setStep('first'); setFirstSecret(''); setConfirmSecret(''); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedType === 'pin' ? 'bg-cyan-500 text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {isAr ? 'رمز PIN (4 أرقام)' : '4-Digit PIN'}
          </button>
          <button
            onClick={() => { setSelectedType('pattern'); setStep('first'); setFirstSecret(''); setConfirmSecret(''); setPatternDots([]); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedType === 'pattern' ? 'bg-purple-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {isAr ? 'نمط الأمان 🔮' : 'Pattern Lock 🔮'}
          </button>
        </div>

        <div className="text-center space-y-1">
          <p className="text-xs font-bold text-zinc-300">
            {step === 'first'
              ? (selectedType === 'pin' ? (isAr ? 'عيّن رمز PIN المكون من 4 أرقام:' : 'Enter a 4-digit master PIN:') : (isAr ? 'ارسم نمط الأمان الجديد:' : 'Draw your new security pattern:'))
              : (selectedType === 'pin' ? (isAr ? 'أعد إدخال رمز PIN للتأكيد:' : 'Re-enter PIN to confirm:') : (isAr ? 'أعد رسم النمط للتأكيد:' : 'Re-draw pattern to confirm:'))}
          </p>
          {errorMsg && <p className="text-[11px] text-rose-400 font-bold animate-pulse">{errorMsg}</p>}
        </div>

        {/* PIN Input Controls */}
        {selectedType === 'pin' ? (
          <div className="space-y-4">
            <div className="flex justify-center gap-3">
              {[0, 1, 2, 3].map(idx => {
                const currentVal = step === 'first' ? firstSecret : confirmSecret;
                return (
                  <div
                    key={idx}
                    className={`w-4 h-4 rounded-full border transition-all ${
                      idx < currentVal.length ? 'bg-cyan-400 border-cyan-300 scale-110 shadow-[0_0_10px_rgba(6,182,212,0.8)]' : 'bg-transparent border-white/20'
                    }`}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                <button
                  key={num}
                  onClick={() => handleDigit(num)}
                  className="h-11 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-base font-mono font-bold active:scale-95 transition-all cursor-pointer"
                >
                  {num}
                </button>
              ))}
              <div />
              <button
                onClick={() => handleDigit('0')}
                className="h-11 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-base font-mono font-bold active:scale-95 transition-all cursor-pointer"
              >
                0
              </button>
              <button
                onClick={() => {
                  if (step === 'first') setFirstSecret(prev => prev.slice(0, -1));
                  else setConfirmSecret(prev => prev.slice(0, -1));
                }}
                className="h-11 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-mono font-bold text-zinc-400 hover:text-white cursor-pointer flex items-center justify-center"
              >
                ⌫
              </button>
            </div>
          </div>
        ) : (
          /* Pattern Setup Grid */
          <div className="flex flex-col items-center space-y-2">
            <div
              ref={patternGridRef}
              onPointerMove={handlePatternMove}
              onPointerUp={handlePatternEnd}
              className="relative w-56 h-56 rounded-2xl p-4 touch-none border border-white/15 bg-black/40 shadow-inner"
            >
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
                {patternDots.map((dot, idx) => {
                  if (idx === patternDots.length - 1) return null;
                  const nextDot = patternDots[idx + 1];
                  const c1 = getDotCenter(dot);
                  const c2 = getDotCenter(nextDot);
                  return (
                    <line
                      key={idx}
                      x1={`${c1.x}%`}
                      y1={`${c1.y}%`}
                      x2={`${c2.x}%`}
                      y2={`${c2.y}%`}
                      stroke="#a855f7"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>

              <div className="grid grid-cols-3 gap-5 h-full relative z-10">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(idx => {
                  const isActive = patternDots.includes(idx);
                  return (
                    <div
                      key={idx}
                      onPointerDown={() => handlePatternStart(idx)}
                      className="flex items-center justify-center cursor-pointer"
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${
                        isActive ? 'bg-purple-600 border-purple-300 scale-125' : 'bg-white/10 border-white/20'
                      }`}>
                        <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-white' : 'bg-white/60'}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="text-[10px] text-zinc-500">
              {isAr ? 'ارسم نمطاً من 4 نقاط أو أكثر' : 'Draw a pattern of 4 or more dots'}
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ==========================================
// 7. SCHEDULED MESSAGE PICKER MODAL
// ==========================================
interface ScheduledMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (delayMinutes: number) => void;
  isAr?: boolean;
}

export function ScheduledMessageModal({ isOpen, onClose, onSchedule, isAr }: ScheduledMessageModalProps) {
  if (!isOpen) return null;

  const presets = [
    { labelEn: 'In 15 Minutes', labelAr: 'بعد 15 دقيقة', min: 15 },
    { labelEn: 'In 1 Hour', labelAr: 'بعد ساعة واحدة', min: 60 },
    { labelEn: 'In 3 Hours', labelAr: 'بعد 3 ساعات', min: 180 },
    { labelEn: 'Tomorrow Morning (9:00 AM)', labelAr: 'صباح الغد (9:00 ص)', min: 720 }
  ];

  return (
    <div className="fixed inset-0 z-[130] bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                {isAr ? 'جدولة إرسال الرسالة' : 'Schedule Message Delivery'}
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isAr ? 'اختر موعد الإرسال التلقائي' : 'Pick when message sends'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-zinc-400 hover:text-white rounded-lg cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          {presets.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                onSchedule(p.min);
                onClose();
              }}
              className="w-full p-3 rounded-2xl bg-white/5 hover:bg-purple-500/15 border border-white/10 hover:border-purple-400/40 text-left flex items-center justify-between transition-all cursor-pointer group"
            >
              <span className="text-xs font-bold text-white group-hover:text-purple-300">
                {isAr ? p.labelAr : p.labelEn}
              </span>
              <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white" />
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
