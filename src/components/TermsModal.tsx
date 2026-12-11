import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, X, Activity, ShieldAlert, Sparkles, Check, Ban } from 'lucide-react';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAr: boolean;
  themeName?: string;
  isLight?: boolean;
}

export const TermsModal: React.FC<TermsModalProps> = ({
  isOpen,
  onClose,
  isAr,
  themeName = 'midnight',
  isLight = false
}) => {
  if (!isOpen) return null;

  const isLuxury = themeName === 'luxury';
  const isLiquid = themeName === 'liquidglass';
  const isLiquidLight = isLiquid && isLight;

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto custom-scrollbar"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {/* Backdrop */}
        <motion.div
          initial={isLiquid ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={isLiquid ? undefined : { opacity: 0 }}
          transition={isLiquid ? { duration: 0 } : undefined}
          onClick={onClose}
          style={{ position: 'fixed', inset: 0, backgroundColor: isLiquidLight ? 'rgba(15,23,42,0.35)' : 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)' }}
        />

        {/* Modal Window */}
        <motion.div
          initial={isLiquid ? false : { scale: 0.92, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={isLiquid ? undefined : { scale: 0.92, opacity: 0, y: 15 }}
          transition={isLiquid ? { duration: 0 } : { type: "spring", duration: 0.4, bounce: 0.2 }}
          className={`relative w-full max-w-lg my-auto rounded-3xl sm:rounded-[32px] overflow-hidden shadow-2xl border z-10 flex flex-col max-h-[90vh] ${
            isLuxury 
              ? 'bg-[#121212]/95 border-amber-500/30 shadow-[0_0_50px_rgba(212,175,55,0.15)] text-zinc-100'
              : isLiquid
              ? `liquid-glass liquid-glass--modal ${isLiquidLight ? 'text-slate-900 border-white/80' : 'text-white border-white/20'}`
              : 'bg-slate-900/95 border-white/10 shadow-indigo-950/60 text-white'
          }`}
        >
          {isLiquid && <span className="liquid-glass-env-reflection" aria-hidden="true" />}
          {/* Header */}
          <div className={`p-5 sm:p-6 border-b flex items-center justify-between shrink-0 relative z-10 ${isLiquidLight ? 'border-slate-300/60 bg-white/30' : 'border-white/10 bg-white/[0.02]'}`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg ${
                isLuxury 
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' 
                  : isLiquidLight
                    ? 'bg-cyan-500/20 text-cyan-700 border border-cyan-500/40'
                    : 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
              }`}>
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black tracking-tight font-display">
                  {isAr ? 'الشروط والأحكام وسياسة الاستخدام' : 'Terms of Service & Usage Policy'}
                </h3>
                <p className={`text-[10px] sm:text-xs font-mono ${isLiquidLight ? 'text-slate-600' : 'text-white/50'}`}>
                  {isAr ? 'إرشادات الشفافية والخصوصية الرسمية' : 'Official Platform Guidelines & Transparency'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-xl transition-all cursor-pointer ${isLiquid ? 'liquid-glass--button' : ''} ${isLiquidLight ? 'bg-white/70 hover:bg-white text-slate-700 hover:text-slate-950' : 'bg-white/5 hover:bg-white/10 text-white/60 hover:text-white'}`}
              title={isAr ? "إغلاق" : "Close"}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-5 sm:p-6 space-y-4 overflow-y-auto custom-scrollbar flex-1 text-xs sm:text-sm leading-relaxed relative z-10">
            
            {/* Clause 1: Clarity & Telemetry */}
            <div className={`p-4 rounded-2xl border space-y-2 ${isLiquidLight ? 'bg-white/60 border-white/80' : 'bg-white/[0.03] border-white/5'}`}>
              <div className={`flex items-center gap-2 font-bold ${isLiquidLight ? 'text-cyan-700' : 'text-cyan-400'}`}>
                <Activity className="w-4 h-4 shrink-0" />
                <span className="text-xs uppercase tracking-wider font-mono">
                  {isAr ? '1. مراقبة الأخطاء والأداء (Microsoft Clarity)' : '1. Error & Diagnostic Monitoring (Microsoft Clarity)'}
                </span>
              </div>
              <p className={`text-[11px] sm:text-xs leading-relaxed ${isLiquidLight ? 'text-slate-700' : 'text-white/80'}`}>
                {isAr
                  ? 'يرجى العلم بأننا نستخدم أداة Microsoft Clarity لتسجيل الأخطاء البرمجية وتشخيص المشكلات وتتبع تجارب الاستخدام في المنصة، وذلك لضمان سرعة معالجة الأعطال وتحسين استقرار الخدمة لجميع المستخدمين.'
                  : 'Please ensure you are aware that we use Microsoft Clarity to monitor system errors, diagnostic telemetry, performance trials, and user sessions in order to proactively resolve bugs and ensure optimal platform stability.'}
              </p>
            </div>

            {/* Clause 2: User-to-User Communications Disclaimer */}
            <div className={`p-4 rounded-2xl border space-y-2 ${isLiquidLight ? 'bg-white/60 border-white/80' : 'bg-white/[0.03] border-white/5'}`}>
              <div className={`flex items-center gap-2 font-bold ${isLiquidLight ? 'text-rose-600' : 'text-rose-400'}`}>
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span className="text-xs uppercase tracking-wider font-mono">
                  {isAr ? '2. إخلاء مسؤولية التواصل بين الأطراف' : '2. Independent User Interactions Disclaimer'}
                </span>
              </div>
              <p className={`text-[11px] sm:text-xs leading-relaxed ${isLiquidLight ? 'text-slate-700' : 'text-white/80'}`}>
                {isAr
                  ? 'إذا قمت بالتواصل مع أو قبول محادثات ومكالمات من أشخاص غير معروفين لك وتعرّضت لأي إهانة أو إساءة، فإن فريق Memuer غير مشارك تماماً ولا يتحمل أي مسؤولية عن تصرفات وسلوكيات الأطراف الخارجية. ننصح المستخدمين دائماً بحظر أو الإبلاغ عن أي جهة اتصال مسيئة على الفور.'
                  : 'If you initiate contact with or accept messages from anyone you do not know and experience insults, harassment, or improper conduct, our team at Memuer is not involved and holds no liability or responsibility for such third-party actions. Users possess full in-app capabilities to mute, block, or delete any abusive contacts instantly.'}
              </p>
            </div>

            {/* Clause 3: Copyright & Trademark */}
            <div className={`p-4 rounded-2xl border space-y-2 ${isLiquidLight ? 'bg-white/60 border-white/80' : 'bg-white/[0.03] border-white/5'}`}>
              <div className={`flex items-center gap-2 font-bold ${isLiquidLight ? 'text-amber-700' : 'text-amber-400'}`}>
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="text-xs uppercase tracking-wider font-mono">
                  {isAr ? '3. حقوق النشر والعلامة التجارية' : '3. Copyright & Trademark Ownership'}
                </span>
              </div>
              <p className={`text-[11px] sm:text-xs leading-relaxed ${isLiquidLight ? 'text-slate-700' : 'text-white/80'}`}>
                {isAr
                  ? 'يُعد اسم وشعار Memuer علامة تجارية وبرمجية محمية بموجب حقوق النشر. استخدام هذا الاسم أو استغلاله تجارياً أو إعادة توزيعه يتطلب إذناً وتصريحاً رسمياً ومباشراً من المالك الأساسي للمشروع.'
                  : 'Memuer is a copyrighted name, software product, and protected trademark. Any commercial reproduction, external branding, or unauthorized utilization strictly requires prior explicit written permission and authorization from the head owner.'}
              </p>
            </div>

            {/* Clause 4: Strict Zero-Ads Policy (No Ads for Anyone) */}
            <div className={`p-4 rounded-2xl border space-y-2 ${isLiquidLight ? 'bg-emerald-500/15 border-emerald-500/35' : 'bg-emerald-500/10 border-emerald-500/20'}`}>
              <div className={`flex items-center gap-2 font-bold ${isLiquidLight ? 'text-emerald-700' : 'text-emerald-400'}`}>
                <Ban className="w-4 h-4 shrink-0" />
                <span className="text-xs uppercase tracking-wider font-mono">
                  {isAr ? '4. خلو المنصة التام من الإعلانات (Zero Ads Guarantee)' : '4. Strict Zero-Ads Guarantee (No Ads for Anyone)'}
                </span>
              </div>
              <p className={`text-[11px] sm:text-xs leading-relaxed ${isLiquidLight ? 'text-slate-700' : 'text-white/80'}`}>
                {isAr
                  ? 'تلتزم منصة Memuer بسياسة صارمة تمنع الإعلانات تماماً: لا توجد إعلانات لأي شخص (No one for ads). لا نقوم بعرض إعلانات تجارية أو دعائية أو نوافذ منبثقة أو محتوى ممول، ولا نبيع أو نتاجر ببياناتك ومحادثاتك مع أي شركات أو شبكات إعلانية. المنصة نظيفة، خاصة، وخالية من الإعلانات بنسبة 100% لكافة المستخدمين.'
                  : 'Memuer strictly upholds a zero-tolerance advertising policy: there are no ads for anyone. We do not display third-party advertisements, promotional popups, or sponsored commercial banners. We never track, monetize, or sell your private conversations and metadata to advertising networks. Memuer is 100% ad-free for all users.'}
              </p>
            </div>

          </div>

          {/* Footer with Copyright */}
          <div className={`p-4 sm:p-5 border-t flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 relative z-10 ${isLiquidLight ? 'border-slate-300/60 bg-white/30' : 'border-white/10 bg-white/[0.02]'}`}>
            <div className="text-center sm:text-left">
              <p className={`text-[10px] sm:text-xs font-mono font-bold ${isLiquidLight ? 'text-slate-600' : 'text-white/50'}`} dir="ltr">
                © 2026 Memuer. All rights reserved.
              </p>
            </div>
            <button
              onClick={onClose}
              className={`w-full sm:w-auto px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg ${
                isLiquid ? 'liquid-glass--button' : ''
              } ${
                isLuxury
                  ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/20'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isAr ? 'فهمت وموافق' : 'I Understand & Agree'}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
