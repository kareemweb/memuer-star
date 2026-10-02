import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Send, 
  Check, 
  X, 
  MessageSquare, 
  Quote, 
  UserCheck, 
  Users, 
  Search, 
  Trash2, 
  Clock, 
  ChevronRight, 
  AlertCircle, 
  Crown, 
  CheckCircle2, 
  Info,
  Radio,
  ExternalLink,
  MessageCircle,
  Lightbulb,
  Wrench,
  Zap,
  Bug
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  doc, 
  setDoc, 
  updateDoc, 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  deleteDoc, 
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, TesterBroadcast, TesterSuggestion } from '../types';

export const DEFAULT_QUOTE_AR = "الرأيُ قَبلَ شَجاعَةِ الشُجعانِ.. هُوَ أَوَّلٌ وَهِيَ المَحَلُّ الثاني.. بصوتكم وتطلعاتكم نصنع معاً تجربة استثنائية تفوق التوقعات.";
export const DEFAULT_QUOTE_EN = "Wisdom precedes the courage of heroes; it stands first, and valor second. With your thoughtful insights and voice, together we build an exceptional experience.";

export const QUOTE_PRESETS = [
  {
    id: 'wisdom',
    nameAr: 'حكمة المتنبي (الأصالة والشجاعة)',
    nameEn: 'Wisdom & Valor (Al-Mutanabbi)',
    ar: "الرأيُ قَبلَ شَجاعَةِ الشُجعانِ.. هُوَ أَوَّلٌ وَهِيَ المَحَلُّ الثاني.. بصوتكم وتطلعاتكم نصنع معاً تجربة استثنائية تفوق التوقعات.",
    en: "Wisdom precedes the courage of heroes; it stands first, and valor second. With your thoughtful insights and voice, together we build an exceptional experience.",
    authorAr: "أبو الطيب المتنبي",
    authorEn: "Al-Mutanabbi"
  },
  {
    id: 'perfection',
    nameAr: 'الإتقان والبوصلة',
    nameEn: 'Perfection & Compass',
    ar: "قطرةُ الحكمةِ تصنعُ بحرَ الإتقان.. آراؤكم ليست مجرد كلمات، بل بوصلة ترسم ملامح كل ميزة وتحديث قادم.",
    en: "A drop of wisdom creates an ocean of perfection. Your suggestions are not merely words, but the compass steering every upcoming feature.",
    authorAr: "رؤية التطوير المشترك",
    authorEn: "Collaborative Innovation"
  },
  {
    id: 'excellence',
    nameAr: 'بين الجيد والعظيم',
    nameEn: 'Good to Great',
    ar: "لا يستقيم البناء إلا بصدق الملاحظة.. كل تفصيلة تشاركونا إياها تصنع الفرق الحقيقي بين ما هو جيد وما هو عظيم.",
    en: "No great creation endures without honest discernment; every nuance you share bridges the gap between good and truly exceptional.",
    authorAr: "فلسفة الابتكار",
    authorEn: "Design Philosophy"
  }
];

// Blue Logo Squircle Badge Component matching the favicon
export function BlueLogoBadge({ className = "w-10 h-10", size = 40 }: { className?: string; size?: number }) {
  return (
    <div 
      className={`relative rounded-[12px] sm:rounded-[14px] overflow-hidden flex items-center justify-center shrink-0 shadow-lg border border-cyan-400/40 bg-gradient-to-br from-sky-500 via-blue-700 to-slate-950 ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Specular Sheen */}
      <div className="absolute top-0 left-0 right-0 h-[45%] bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />
      
      {/* Center 4-Point Star Motif */}
      <svg viewBox="0 0 100 100" className="w-[68%] h-[68%] text-white drop-shadow-[0_0_8px_rgba(56,189,248,0.8)]" fill="none">
        {/* Hollow 4-Point Star */}
        <path 
          d="M 50 14 Q 50 50 86 50 Q 50 50 50 86 Q 50 50 14 50 Q 50 50 50 14 Z" 
          stroke="white" 
          strokeWidth="6" 
          strokeLinejoin="round" 
          fill="rgba(56, 189, 248, 0.15)"
        />
        {/* Inner secondary star */}
        <path 
          d="M 50 28 Q 50 50 72 50 Q 50 50 50 72 Q 50 50 28 50 Q 50 50 50 28 Z" 
          fill="white"
          opacity="0.8"
        />
        {/* Top-Right Sparkle */}
        <path 
          d="M 78 22 Q 78 28 84 28 Q 78 28 78 34 Q 78 28 72 28 Q 78 28 78 22 Z" 
          fill="white" 
        />
        {/* Bottom-Left Dot */}
        <circle cx="24" cy="74" r="3" fill="white" />
      </svg>
    </div>
  );
}

// -------------------------------------------------------------
// 1. FLOATING TESTER ANNOUNCEMENT MODAL ON MAIN SCREEN
// -------------------------------------------------------------
interface TesterAnnouncementModalProps {
  broadcast: TesterBroadcast | null;
  currentUser: UserProfile | null;
  isHeadOwner: boolean;
  isAr: boolean;
  onClose: () => void;
  onOpenContactUs: () => void;
}

export function TesterAnnouncementModal({
  broadcast,
  currentUser,
  isHeadOwner,
  isAr,
  onClose,
  onOpenContactUs
}: TesterAnnouncementModalProps) {
  const [suggestionText, setSuggestionText] = useState('');
  const [suggestionTitle, setSuggestionTitle] = useState('');
  const [category, setCategory] = useState<'feature' | 'ui' | 'performance' | 'bug' | 'general'>('feature');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!broadcast || !broadcast.active) return null;

  // Verify recipient permission: targetUserIds or targetUserEmails or Head Owner
  const isTargeted = 
    isHeadOwner || 
    (currentUser?.uid && broadcast.targetUserIds?.includes(currentUser.uid)) ||
    (currentUser?.email && broadcast.targetUserEmails?.includes(currentUser.email));

  if (!isTargeted) return null;

  const handleSubmitSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suggestionText.trim() || !currentUser?.uid) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'tester_suggestions'), {
        userId: currentUser.uid,
        userName: currentUser.displayName || 'Beta Tester',
        userEmail: currentUser.email || '',
        userPhoto: currentUser.photoURL || '',
        category,
        title: suggestionTitle.trim() || (isAr ? 'اقتراح جديد على التحديث' : 'New Update Suggestion'),
        suggestion: suggestionText.trim(),
        createdAt: serverTimestamp(),
        status: 'new'
      });
      setIsSubmitted(true);
      setSuggestionText('');
      setSuggestionTitle('');
    } catch (err) {
      console.error("Error submitting suggestion:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[115] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto custom-scrollbar"
    >
      <motion.div
        initial={{ scale: 0.92, y: 24, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.92, y: 24, opacity: 0 }}
        transition={{ type: "spring", stiffness: 350, damping: 28 }}
        className="w-full max-w-xl bg-gradient-to-b from-[#0c1833] via-[#081226] to-[#040814] border border-cyan-500/30 rounded-3xl sm:rounded-[36px] p-5 sm:p-7 shadow-[0_0_50px_rgba(2,132,199,0.35)] relative overflow-hidden my-auto"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {/* Glow ambient background accents */}
        <div className="absolute -top-24 -right-24 w-56 h-56 bg-sky-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-56 h-56 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 relative z-10 pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <BlueLogoBadge size={44} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  {isAr ? 'رسالة خاصة للمختبرين' : 'Exclusive Beta Tester Broadcast'}
                </span>
                <span className="text-[9px] font-mono text-indigo-300">
                  👑 {isAr ? 'من المالك الرئيسي' : 'From Head Owner'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-white tracking-tight mt-0.5">
                {isAr ? (broadcast.titleAr || 'شاركنا رأيك في التحديثات الجديدة!') : (broadcast.titleEn || 'Exclusive Preview: Share Your Thoughts On New Updates')}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-full transition-all shrink-0 cursor-pointer"
            title={isAr ? 'إغلاق واستكشاف الموقع' : 'Close and explore website'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="space-y-4 pt-3.5 relative z-10 max-h-[62vh] overflow-y-auto pr-1 custom-scrollbar">
          
          {/* INSPIRATIONAL QUOTE CARD IN ARABIC & ENGLISH */}
          <div className="relative rounded-2xl bg-gradient-to-br from-cyan-950/40 via-blue-950/20 to-slate-900/60 border border-cyan-400/30 p-4 sm:p-5 shadow-[0_0_25px_rgba(56,189,248,0.15)] overflow-hidden">
            <div className="absolute top-2 right-2 text-cyan-400/15 pointer-events-none">
              <Quote className="w-14 h-14" />
            </div>

            <div className="space-y-3 relative z-10">
              <div className="flex items-center gap-2 text-[10px] font-bold text-cyan-300 uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                <span>{isAr ? 'حكمة اليوم لمجتمع المطورين والمختبرين' : 'Words of Inspiration & Collaboration'}</span>
              </div>

              {/* Arabic Quote */}
              <p className="text-sm sm:text-base font-bold text-cyan-100 leading-relaxed font-sans" dir="rtl">
                «{broadcast.quoteAr || DEFAULT_QUOTE_AR}»
              </p>

              {/* English Quote */}
              <p className="text-xs sm:text-sm font-medium text-slate-300 italic leading-relaxed" dir="ltr">
                "{broadcast.quoteEn || DEFAULT_QUOTE_EN}"
              </p>

              {(broadcast.quoteAuthorAr || broadcast.quoteAuthorEn) && (
                <div className="flex justify-end pt-1">
                  <span className="text-[10px] font-mono text-cyan-400/80 bg-cyan-950/60 px-2 py-0.5 rounded-md border border-cyan-800/40">
                    — {isAr ? (broadcast.quoteAuthorAr || 'أبو الطيب المتنبي') : (broadcast.quoteAuthorEn || 'Al-Mutanabbi')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Head Owner's Message */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" />
              {isAr ? 'رسالة المالك الرئيسي للمختبرين المختارين:' : 'Head Owner Note to Selected Testers:'}
            </h4>
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
              {isAr ? broadcast.messageAr : broadcast.messageEn}
            </p>
          </div>

          {/* Interactive Suggestion Box */}
          {isSubmitted ? (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-center space-y-2"
            >
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <Check className="w-6 h-6 animate-bounce" />
              </div>
              <h4 className="text-sm font-bold text-white">
                {isAr ? 'تم استلام اقتراحك ووصل مباشرة إلى المالك الرئيسي!' : 'Suggestion Delivered Directly to Head Owner!'}
              </h4>
              <p className="text-xs text-emerald-200/80 max-w-sm mx-auto">
                {isAr ? 'شكراً لمساهمتك القيمة. يمكنك متابعة حالة اقتراحك أو إرسال اقتراحات جديدة في أي وقت من قسم اتصل بنا.' : 'Thank you for your valuable feedback. You can track this or submit more ideas anytime in Contact Us.'}
              </p>
              <button
                onClick={() => setIsSubmitted(false)}
                className="mt-2 text-xs font-bold text-cyan-300 hover:underline cursor-pointer"
              >
                {isAr ? 'إرسال اقتراح إضافي' : 'Send Another Suggestion'}
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmitSuggestion} className="space-y-3 p-4 rounded-2xl bg-black/40 border border-white/10">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 text-amber-400" />
                  {isAr ? 'أرسل اقتراحك المباشر للتحديثات القادمة:' : 'Send Your Direct Suggestion for Next Update:'}
                </span>
                <span className="text-[10px] text-zinc-400 font-mono">
                  {currentUser?.displayName || 'Beta Tester'}
                </span>
              </div>

              {/* Category picker */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'feature', labelAr: 'ميزة جديدة', labelEn: 'New Feature', icon: Lightbulb },
                  { id: 'ui', labelAr: 'تصميم وواجهة', labelEn: 'UI / Design', icon: Sparkles },
                  { id: 'performance', labelAr: 'سرعة وأداء', labelEn: 'Performance', icon: Zap },
                  { id: 'bug', labelAr: 'ملاحظة خلل', labelEn: 'Bug Report', icon: Bug },
                  { id: 'general', labelAr: 'عام', labelEn: 'General', icon: MessageSquare }
                ].map(cat => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id as any)}
                      className={`py-1 px-2.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        category === cat.id
                          ? 'bg-cyan-500 text-black shadow-[0_0_10px_rgba(6,182,212,0.4)]'
                          : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      {isAr ? cat.labelAr : cat.labelEn}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={suggestionTitle}
                onChange={e => setSuggestionTitle(e.target.value)}
                placeholder={isAr ? 'عنوان الاقتراح أو الفكرة (اختياري)' : 'Suggestion headline (optional)'}
                className="w-full py-2 px-3 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
              />

              <textarea
                value={suggestionText}
                onChange={e => setSuggestionText(e.target.value)}
                placeholder={isAr ? 'اكتب اقتراحك بالتفصيل، ما الذي تود رؤيته في التحديث الجديد؟' : 'Describe your suggestion in detail: what new updates or enhancements would you love to see?'}
                rows={3}
                required
                className="w-full py-2.5 px-3 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400 resize-none"
              />

              <button
                type="submit"
                disabled={isSubmitting || !suggestionText.trim()}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <Send className="w-3.5 h-3.5" />
                {isSubmitting ? (isAr ? 'جاري الإرسال للمالك...' : 'Transmitting to Head Owner...') : (isAr ? 'إرسال الاقتراح للمالك الرئيسي' : 'Submit Suggestion to Head Owner')}
              </button>
            </form>
          )}

          {/* IMPORTANT GUIDANCE NOTICE: Where to find it if closed */}
          <div className="p-3.5 rounded-2xl bg-cyan-950/30 border border-cyan-500/20 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-semibold text-cyan-200">
                {isAr ? '💡 يمكنك إغلاق هذه النافذة الآن وتصفح الموقع بحرية:' : '💡 Feel free to close this window now and explore the website:'}
              </p>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                {isAr 
                  ? 'ستجد هذه الرسالة والاقتباس ونموذج إرسال الاقتراحات دائماً بانتظارك في قسم "اتصل بنا" (Contact Us) في أي وقت!' 
                  : 'You will always find this announcement, the quote, and the suggestion box inside "Contact Us" at any time!'}
              </p>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2.5 relative z-10">
          <button
            onClick={() => {
              onClose();
              onOpenContactUs();
            }}
            className="w-full sm:w-auto py-2 px-3 text-[11px] font-bold text-cyan-300 hover:text-white hover:bg-cyan-500/10 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {isAr ? 'الانتقال إلى قسم اتصل بنا الآن' : 'Go to Contact Us Now'}
          </button>

          <button
            onClick={onClose}
            className="w-full sm:w-auto py-2.5 px-6 bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-white/10 active:scale-95"
          >
            {isAr ? 'إغلاق واستكشاف الموقع' : 'Close & Explore Website'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// -------------------------------------------------------------
// 2. CONTACT US INTEGRATION (TESTER VOICE TAB)
// -------------------------------------------------------------
interface TesterContactTabProps {
  broadcast: TesterBroadcast | null;
  currentUser: UserProfile | null;
  isHeadOwner: boolean;
  isAr: boolean;
}

export function TesterContactTab({
  broadcast,
  currentUser,
  isHeadOwner,
  isAr
}: TesterContactTabProps) {
  const [suggestionText, setSuggestionText] = useState('');
  const [suggestionTitle, setSuggestionTitle] = useState('');
  const [category, setCategory] = useState<'feature' | 'ui' | 'performance' | 'bug' | 'general'>('feature');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [mySuggestions, setMySuggestions] = useState<TesterSuggestion[]>([]);

  // Fetch my suggestions
  useEffect(() => {
    if (!currentUser?.uid) return;
    const q = query(collection(db, 'tester_suggestions'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const list: TesterSuggestion[] = [];
      snap.forEach(d => {
        const data = d.data();
        if (data.userId === currentUser.uid || isHeadOwner) {
          list.push({ id: d.id, ...data } as TesterSuggestion);
        }
      });
      setMySuggestions(list);
    }, (err) => {
      console.warn("Tester suggestions query notice:", err);
    });
    return () => unsub();
  }, [currentUser?.uid, isHeadOwner]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suggestionText.trim() || !currentUser?.uid) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'tester_suggestions'), {
        userId: currentUser.uid,
        userName: currentUser.displayName || 'Beta Tester',
        userEmail: currentUser.email || '',
        userPhoto: currentUser.photoURL || '',
        category,
        title: suggestionTitle.trim() || (isAr ? 'اقتراح جديد على التحديث' : 'New Update Suggestion'),
        suggestion: suggestionText.trim(),
        createdAt: serverTimestamp(),
        status: 'new'
      });
      setIsSubmitted(true);
      setSuggestionText('');
      setSuggestionTitle('');
    } catch (err) {
      console.error("Error submitting suggestion:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isTargeted = 
    isHeadOwner || 
    (currentUser?.uid && broadcast?.targetUserIds?.includes(currentUser.uid)) ||
    (currentUser?.email && broadcast?.targetUserEmails?.includes(currentUser.email)) ||
    currentUser?.role === 'tester';

  return (
    <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar text-left" dir={isAr ? 'rtl' : 'ltr'}>
      {/* Header Info */}
      <div className="p-3 rounded-2xl bg-gradient-to-r from-sky-950/60 to-blue-950/40 border border-cyan-500/30 flex items-center gap-3">
        <BlueLogoBadge size={36} />
        <div className="flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              {isAr ? 'صوت ومقترحات المختبرين' : 'Tester Voice & Ideas'}
            </span>
            <span className="text-[9px] text-zinc-400 font-mono">
              👑 {isAr ? 'تواصل مباشر مع المالك' : 'Direct to Head Owner'}
            </span>
          </div>
          <h4 className="text-xs font-bold text-white mt-0.5">
            {broadcast?.titleAr && isAr ? broadcast.titleAr : (broadcast?.titleEn || (isAr ? 'رسالة المالك الرئيسي للمختبرين' : 'Head Owner Message to Testers'))}
          </h4>
        </div>
      </div>

      {/* Inspirational Quote Card */}
      <div className="p-3.5 rounded-2xl bg-cyan-950/30 border border-cyan-400/25 space-y-2">
        <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-cyan-300">
          <Sparkles className="w-3 h-3 text-cyan-400" />
          <span>{isAr ? 'حكمة التطوير والإتقان' : 'Words of Wisdom & Innovation'}</span>
        </div>
        <p className="text-xs sm:text-sm font-bold text-cyan-100 leading-relaxed" dir="rtl">
          «{broadcast?.quoteAr || DEFAULT_QUOTE_AR}»
        </p>
        <p className="text-[11px] text-zinc-300 italic leading-relaxed" dir="ltr">
          "{broadcast?.quoteEn || DEFAULT_QUOTE_EN}"
        </p>
      </div>

      {/* Message from Head Owner */}
      {broadcast?.messageAr && (
        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200 leading-relaxed">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 block mb-1">
            {isAr ? 'رسالة التحديثات الجديدة:' : 'New Updates Overview:'}
          </span>
          {isAr ? broadcast.messageAr : broadcast.messageEn}
        </div>
      )}

      {/* Suggestion Form */}
      {isSubmitted ? (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-center space-y-1.5">
          <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
          <p className="text-xs font-bold text-white">
            {isAr ? 'تم إرسال اقتراحك بنجاح إلى المالك الرئيسي!' : 'Your suggestion has been securely sent to the Head Owner!'}
          </p>
          <button
            onClick={() => setIsSubmitted(false)}
            className="text-[11px] font-bold text-cyan-300 hover:underline cursor-pointer"
          >
            {isAr ? 'إرسال اقتراح آخر' : 'Send another idea'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2.5 p-3 rounded-2xl bg-black/30 border border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-white flex items-center gap-1">
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
              {isAr ? 'شاركنا اقتراحك للتحديث القادم:' : 'Submit Suggestion for Next Update:'}
            </span>
          </div>

          <div className="flex flex-wrap gap-1">
            {[
              { id: 'feature', labelAr: 'ميزة', labelEn: 'Feature' },
              { id: 'ui', labelAr: 'واجهة', labelEn: 'UI' },
              { id: 'performance', labelAr: 'سرعة', labelEn: 'Speed' },
              { id: 'bug', labelAr: 'خلل', labelEn: 'Bug' },
              { id: 'general', labelAr: 'عام', labelEn: 'General' }
            ].map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id as any)}
                className={`py-0.5 px-2 rounded text-[9px] font-bold transition-all ${
                  category === c.id ? 'bg-cyan-500 text-black' : 'bg-white/5 text-zinc-400 hover:bg-white/10'
                }`}
              >
                {isAr ? c.labelAr : c.labelEn}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={suggestionTitle}
            onChange={e => setSuggestionTitle(e.target.value)}
            placeholder={isAr ? 'عنوان الفكرة (اختياري)' : 'Headline (optional)'}
            className="w-full py-1.5 px-2.5 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
          />

          <textarea
            value={suggestionText}
            onChange={e => setSuggestionText(e.target.value)}
            placeholder={isAr ? 'ما الذي تود إضافته أو تحسينه في تطبيق ميميور؟' : 'What would you like to see improved or added in Memuer?'}
            rows={2}
            required
            className="w-full py-2 px-2.5 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400 resize-none"
          />

          <button
            type="submit"
            disabled={isSubmitting || !suggestionText.trim()}
            className="w-full py-2 px-3 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-50 text-white font-bold rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3 h-3" />
            {isSubmitting ? (isAr ? 'جاري الإرسال...' : 'Sending...') : (isAr ? 'إرسال الاقتراح للمالك' : 'Send to Head Owner')}
          </button>
        </form>
      )}

      {/* My Submitted Suggestions List */}
      {mySuggestions.length > 0 && (
        <div className="space-y-2 pt-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
            {isAr ? `اقتراحاتك السابقة (${mySuggestions.length}):` : `Your Previous Suggestions (${mySuggestions.length}):`}
          </span>

          {mySuggestions.map(item => {
            const dateStr = item.createdAt ? (item.createdAt instanceof Timestamp ? item.createdAt.toDate() : new Date(item.createdAt)).toLocaleDateString() : '';
            return (
              <div key={item.id} className="p-2.5 rounded-xl bg-black/20 border border-white/5 space-y-1">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-[10px] font-bold text-white truncate max-w-[200px]">{item.title}</span>
                  <span className={`text-[8.5px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                    item.status === 'completed'
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : item.status === 'planned'
                      ? 'bg-purple-500/20 border-purple-500/40 text-purple-300'
                      : item.status === 'reviewed'
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                      : 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                  }`}>
                    {item.status === 'completed' ? (isAr ? 'تم التطبيق ✅' : 'Implemented ✅') :
                     item.status === 'planned' ? (isAr ? 'مخطط للتحديث 🚀' : 'Planned 🚀') :
                     item.status === 'reviewed' ? (isAr ? 'تمت المراجعة 👁️' : 'Reviewed 👁️') :
                     (isAr ? 'قيد المراجعة 🕒' : 'Under Review 🕒')}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-300">{item.suggestion}</p>
                <div className="flex justify-between items-center text-[8px] text-zinc-500 font-mono pt-0.5">
                  <span>{item.category.toUpperCase()}</span>
                  <span>{dateStr}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// 3. ADMIN PANEL CONSOLE (HEAD OWNER EXCLUSIVE TAB)
// -------------------------------------------------------------
interface TesterAdminSectionProps {
  currentUser: UserProfile | null;
  users: UserProfile[];
  onOpenChatWithUser?: (uid: string) => void;
  isAr?: boolean;
}

export function TesterAdminSection({
  currentUser,
  users,
  onOpenChatWithUser,
  isAr = false
}: TesterAdminSectionProps) {
  const [broadcast, setBroadcast] = useState<TesterBroadcast>({
    active: true,
    titleEn: 'Exclusive Preview: Test New Updates & Share Your Voice',
    titleAr: 'معاينة حصرية: اختبر التحديثات الجديدة وشاركنا رأيك',
    messageEn: 'Welcome to the latest Memuer build! We have upgraded our design, performance, and features. As a chosen tester, your suggestions directly shape what we build next.',
    messageAr: 'أهلاً بك في أحدث إصدارات ميميور! قمنا بتحديث الواجهة والأداء والميزات. بصفتك مختبراً معتمداً، ملاحظاتك واقتراحاتك تصنع مستقبل التحديثات القادمة مباشرة.',
    quoteEn: DEFAULT_QUOTE_EN,
    quoteAr: DEFAULT_QUOTE_AR,
    quoteAuthorEn: 'Al-Mutanabbi',
    quoteAuthorAr: 'أبو الطيب المتنبي',
    targetUserIds: [],
    targetUserEmails: []
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<TesterSuggestion[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'composer' | 'suggestions' | 'recipients'>('composer');

  // Load existing broadcast from system/tester_broadcast
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'system', 'tester_broadcast'), (snap) => {
      if (snap.exists()) {
        const data = snap.data() as TesterBroadcast;
        setBroadcast(prev => ({ ...prev, ...data }));
      }
    }, (err) => {
      console.warn("Notice: tester_broadcast not initialized yet:", err);
    });
    return () => unsub();
  }, []);

  // Real-time suggestions from all testers
  useEffect(() => {
    const q = query(collection(db, 'tester_suggestions'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const list: TesterSuggestion[] = [];
      snap.forEach(d => {
        list.push({ id: d.id, ...d.data() } as TesterSuggestion);
      });
      setSuggestions(list);
    }, (err) => {
      console.warn("Notice: tester_suggestions load:", err);
    });
    return () => unsub();
  }, []);

  const handleSaveBroadcast = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await setDoc(doc(db, 'system', 'tester_broadcast'), {
        ...broadcast,
        updatedAt: new Date().toISOString(),
        sentAt: new Date().toISOString(),
        sentBy: currentUser?.email || 'koke.kozkoz@gmail.com'
      }, { merge: true });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      console.error("Error saving tester broadcast:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateSuggestionStatus = async (id: string, status: TesterSuggestion['status']) => {
    try {
      await updateDoc(doc(db, 'tester_suggestions', id), { status });
    } catch (err) {
      console.error("Error updating suggestion status:", err);
    }
  };

  const handleDeleteSuggestion = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'tester_suggestions', id));
    } catch (err) {
      console.error("Error deleting suggestion:", err);
    }
  };

  const toggleUserRecipient = (u: UserProfile) => {
    const isSelected = broadcast.targetUserIds.includes(u.uid);
    let nextIds = [...broadcast.targetUserIds];
    let nextEmails = [...broadcast.targetUserEmails];

    if (isSelected) {
      nextIds = nextIds.filter(id => id !== u.uid);
      if (u.email) nextEmails = nextEmails.filter(e => e !== u.email);
    } else {
      nextIds.push(u.uid);
      if (u.email && !nextEmails.includes(u.email)) nextEmails.push(u.email);
    }

    setBroadcast(prev => ({
      ...prev,
      targetUserIds: nextIds,
      targetUserEmails: nextEmails
    }));
  };

  const selectAllDesignatedTesters = () => {
    const testerUsers = users.filter(u => u.role === 'tester' || u.role === 'admin');
    const newIds = Array.from(new Set([...broadcast.targetUserIds, ...testerUsers.map(u => u.uid)]));
    const newEmails = Array.from(new Set([...broadcast.targetUserEmails, ...testerUsers.map(u => u.email).filter(Boolean) as string[]]));

    setBroadcast(prev => ({
      ...prev,
      targetUserIds: newIds,
      targetUserEmails: newEmails
    }));
  };

  const filteredUsers = users.filter(u => {
    const q = searchQuery.toLowerCase();
    return (
      u.displayName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="border border-cyan-500/40 p-5 sm:p-6 rounded-2xl sm:rounded-[28px] bg-gradient-to-br from-sky-950/40 via-blue-950/20 to-black space-y-4 shadow-[0_0_35px_rgba(2,132,199,0.2)] relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                <Crown className="w-3 h-3 text-amber-400" />
                Head Owner Exclusive
              </span>
              <span className="text-[9px] font-mono text-cyan-400 font-bold">
                👑 koke.kozkoz@gmail.com
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2 tracking-tight">
              <BlueLogoBadge size={28} />
              Beta Tester Broadcast & Direct Suggestion Console
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed max-w-2xl">
              Send tailored update announcements and inspirational quotes to chosen people/testers. 
              Testers see it on the main screen, can close it to check the website, and will always find it inside 
              <span className="text-cyan-300 font-bold"> Contact Us</span> to submit suggestions on new updates.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <label className="flex items-center gap-2 text-xs font-bold text-white bg-black/40 px-3 py-2 rounded-xl border border-white/10 cursor-pointer">
              <input
                type="checkbox"
                checked={broadcast.active}
                onChange={e => setBroadcast(prev => ({ ...prev, active: e.target.checked }))}
                className="w-4 h-4 accent-cyan-400"
              />
              <span>{broadcast.active ? 'Broadcast ACTIVE' : 'Broadcast PAUSED'}</span>
            </label>

            <button
              onClick={handleSaveBroadcast}
              disabled={isSaving}
              className="py-2.5 px-5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-black uppercase text-[10px] tracking-wider rounded-xl transition-all shadow-[0_0_20px_rgba(2,132,199,0.4)] flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              {isSaving ? <Sparkles className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              {isSaving ? 'Publishing...' : 'Publish to Chosen People'}
            </button>
          </div>
        </div>

        {saveSuccess && (
          <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs font-bold flex items-center gap-2 animate-fade-in">
            <Check className="w-4 h-4" />
            Tester broadcast and target configuration successfully synchronized to all chosen testers!
          </div>
        )}
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex bg-black/40 p-1 rounded-2xl border border-white/10 gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('composer')}
          className={`py-2 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === 'composer' ? 'bg-cyan-500 text-black font-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Message & Quote Composer
        </button>

        <button
          onClick={() => setActiveSubTab('recipients')}
          className={`py-2 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === 'recipients' ? 'bg-cyan-500 text-black font-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Chosen People ({broadcast.targetUserIds.length})
        </button>

        <button
          onClick={() => setActiveSubTab('suggestions')}
          className={`py-2 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === 'suggestions' ? 'bg-cyan-500 text-black font-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Received Suggestions ({suggestions.length})
          {suggestions.filter(s => s.status === 'new').length > 0 && (
            <span className="bg-rose-500 text-white text-[9px] font-black px-1.5 py-0.2 rounded-full animate-pulse">
              {suggestions.filter(s => s.status === 'new').length} NEW
            </span>
          )}
        </button>
      </div>

      {/* SUBTAB 1: COMPOSER */}
      {activeSubTab === 'composer' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: Editor */}
          <div className="space-y-4 p-5 rounded-2xl bg-black/30 border border-white/10">
            <h4 className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-2">
              <Quote className="w-4 h-4" />
              Inspirational Quote Presets (Arabic & English)
            </h4>

            {/* Quote Presets */}
            <div className="space-y-2">
              <span className="text-[10px] text-zinc-400 uppercase font-mono tracking-wider">Quick Presets:</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {QUOTE_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setBroadcast(prev => ({
                        ...prev,
                        quoteAr: preset.ar,
                        quoteEn: preset.en,
                        quoteAuthorAr: preset.authorAr,
                        quoteAuthorEn: preset.authorEn
                      }));
                    }}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-400/40 text-left transition-all cursor-pointer group"
                  >
                    <p className="text-[11px] font-bold text-white group-hover:text-cyan-300">{preset.nameEn}</p>
                    <p className="text-[9px] text-zinc-400 font-sans mt-0.5 truncate">{preset.nameAr}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Arabic Quote Field */}
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-400 uppercase font-mono tracking-wider">
                Quote in Arabic (اقتباس باللغة العربية):
              </label>
              <textarea
                value={broadcast.quoteAr}
                onChange={e => setBroadcast(prev => ({ ...prev, quoteAr: e.target.value }))}
                rows={2}
                dir="rtl"
                className="w-full py-2 px-3 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400 font-sans leading-relaxed resize-none"
              />
            </div>

            {/* English Quote Field */}
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-400 uppercase font-mono tracking-wider">
                Quote in English:
              </label>
              <textarea
                value={broadcast.quoteEn}
                onChange={e => setBroadcast(prev => ({ ...prev, quoteEn: e.target.value }))}
                rows={2}
                dir="ltr"
                className="w-full py-2 px-3 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400 leading-relaxed resize-none"
              />
            </div>

            {/* Broadcast Titles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 uppercase font-mono tracking-wider">Title (English):</label>
                <input
                  type="text"
                  value={broadcast.titleEn}
                  onChange={e => setBroadcast(prev => ({ ...prev, titleEn: e.target.value }))}
                  className="w-full py-2 px-3 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 uppercase font-mono tracking-wider">العنوان (بالعربية):</label>
                <input
                  type="text"
                  value={broadcast.titleAr}
                  onChange={e => setBroadcast(prev => ({ ...prev, titleAr: e.target.value }))}
                  dir="rtl"
                  className="w-full py-2 px-3 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400 font-sans"
                />
              </div>
            </div>

            {/* Broadcast Messages */}
            <div className="space-y-3 pt-1">
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 uppercase font-mono tracking-wider">
                  Update Message to Testers (Arabic / عربي):
                </label>
                <textarea
                  value={broadcast.messageAr}
                  onChange={e => setBroadcast(prev => ({ ...prev, messageAr: e.target.value }))}
                  rows={3}
                  dir="rtl"
                  className="w-full py-2 px-3 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400 resize-none font-sans leading-relaxed"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 uppercase font-mono tracking-wider">
                  Update Message to Testers (English):
                </label>
                <textarea
                  value={broadcast.messageEn}
                  onChange={e => setBroadcast(prev => ({ ...prev, messageEn: e.target.value }))}
                  rows={3}
                  dir="ltr"
                  className="w-full py-2 px-3 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400 resize-none leading-relaxed"
                />
              </div>
            </div>
          </div>

          {/* Right: Live Preview */}
          <div className="space-y-3 p-5 rounded-2xl bg-black/40 border border-cyan-500/20">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                Live Preview (What Chosen Testers See)
              </span>
              <span className="text-[9px] font-mono text-cyan-300">
                Main Screen & Contact Us
              </span>
            </div>

            {/* Preview Card */}
            <div className="rounded-2xl bg-[#081226] border border-cyan-400/40 p-4 space-y-3 shadow-xl">
              <div className="flex items-center gap-3">
                <BlueLogoBadge size={36} />
                <div>
                  <span className="text-[8.5px] font-bold uppercase px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    Beta Tester Exclusive
                  </span>
                  <h5 className="text-xs font-bold text-white mt-0.5">{broadcast.titleEn}</h5>
                </div>
              </div>

              {/* Quote box preview */}
              <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/25 space-y-1.5">
                <p className="text-xs font-bold text-cyan-100" dir="rtl">«{broadcast.quoteAr}»</p>
                <p className="text-[11px] text-slate-300 italic" dir="ltr">"{broadcast.quoteEn}"</p>
              </div>

              <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {broadcast.messageEn}
              </p>

              <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-[10px] text-zinc-400 flex items-center justify-between">
                <span>Direct Suggestion Box Included</span>
                <span className="text-cyan-300 font-bold">Always in Contact Us</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: CHOSEN PEOPLE (RECIPIENTS) */}
      {activeSubTab === 'recipients' && (
        <div className="space-y-4 p-5 rounded-2xl bg-black/30 border border-white/10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                <UserCheck className="w-4 h-4" />
                Select Chosen People / Testers ({broadcast.targetUserIds.length} Selected)
              </h4>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Only the users selected below will receive this special message and have the direct suggestion box enabled.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectAllDesignatedTesters}
                className="py-1.5 px-3 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-300 font-bold rounded-lg text-xs transition-all cursor-pointer"
              >
                + Select All Users with Tester / Admin Role
              </button>
              {broadcast.targetUserIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBroadcast(prev => ({ ...prev, targetUserIds: [], targetUserEmails: [] }))}
                  className="py-1.5 px-3 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-300 font-bold rounded-lg text-xs transition-all cursor-pointer"
                >
                  Clear Selection
                </button>
              )}
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search users by name, email, or role..."
              className="w-full py-2.5 pl-9 pr-3 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          {/* Users Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[360px] overflow-y-auto pr-1 custom-scrollbar">
            {filteredUsers.map(u => {
              const isSelected = broadcast.targetUserIds.includes(u.uid);
              return (
                <div
                  key={u.uid}
                  onClick={() => toggleUserRecipient(u)}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400/50 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                      : 'bg-white/5 border-white/5 hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={u.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.uid}`}
                      alt={u.displayName}
                      className="w-8 h-8 rounded-full border border-white/10 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{u.displayName}</p>
                      <p className="text-[10px] text-zinc-400 font-mono truncate">{u.email || u.uid.slice(0, 12)}</p>
                      {u.role && (
                        <span className="text-[8px] font-mono uppercase px-1 py-0.2 rounded bg-white/10 text-cyan-300">
                          {u.role}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                    isSelected ? 'bg-cyan-500 border-cyan-400 text-black' : 'border-white/20'
                  }`}>
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 3: RECEIVED SUGGESTIONS INBOX */}
      {activeSubTab === 'suggestions' && (
        <div className="space-y-4 p-5 rounded-2xl bg-black/30 border border-white/10">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Tester Suggestions Inbox ({suggestions.length})
              </h4>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Feedback sent directly to you by chosen beta testers regarding upcoming updates.
              </p>
            </div>
          </div>

          {suggestions.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center p-4 space-y-2">
              <MessageSquare className="w-8 h-8 text-zinc-600 animate-pulse" />
              <h5 className="text-xs font-bold text-zinc-400">No tester suggestions received yet</h5>
              <p className="text-[10px] text-zinc-500 max-w-sm">
                Once chosen testers view your message and submit ideas, they will appear here in real-time with status controls.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1 custom-scrollbar">
              {suggestions.map(s => {
                const dateStr = s.createdAt ? (s.createdAt instanceof Timestamp ? s.createdAt.toDate() : new Date(s.createdAt)).toLocaleString() : '';
                return (
                  <div key={s.id} className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-2">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={s.userPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${s.userId}`}
                          alt={s.userName}
                          className="w-7 h-7 rounded-full border border-white/10"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">{s.userName}</span>
                            <span className="text-[9px] font-mono text-zinc-400">({s.userEmail || s.userId.slice(0, 8)})</span>
                          </div>
                          <span className="text-[9px] text-zinc-500 font-mono">{dateStr}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Status selector */}
                        <select
                          value={s.status}
                          onChange={e => handleUpdateSuggestionStatus(s.id, e.target.value as any)}
                          className="bg-black/60 border border-white/15 rounded-lg text-[10px] font-mono py-1 px-2 text-white focus:outline-none focus:border-cyan-400"
                        >
                          <option value="new">🟢 New</option>
                          <option value="reviewed">🟡 Reviewed</option>
                          <option value="planned">🚀 Planned for Next Update</option>
                          <option value="completed">✅ Implemented</option>
                        </select>

                        {onOpenChatWithUser && (
                          <button
                            type="button"
                            onClick={() => onOpenChatWithUser(s.userId)}
                            className="p-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg text-[10px] transition-all"
                            title="Reply to tester via Chat"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteSuggestion(s.id)}
                          className="p-1.5 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                          {s.category.toUpperCase()}
                        </span>
                        <h5 className="text-xs font-bold text-white">{s.title}</h5>
                      </div>
                      <p className="text-xs text-zinc-200 mt-1.5 leading-relaxed whitespace-pre-wrap">
                        {s.suggestion}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
