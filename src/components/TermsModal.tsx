import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, Activity, AlertTriangle, Copyright, X, Check } from 'lucide-react';
import { cn } from '../lib/utils';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAr?: boolean;
}

export function TermsModal({ isOpen, onClose, isAr = false }: TermsModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div 
        id="terms-modal-backdrop"
        className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-xl animate-fade-in"
        onClick={onClose}
      >
        <motion.div
          id="terms-modal-card"
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-2xl bg-zinc-950/95 border border-white/15 text-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.03]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black tracking-tight">
                  {isAr ? 'شروط الاستخدام والإشعارات القانونية' : 'Terms of Service & Legal Notices'}
                </h3>
                <p className="text-xs text-zinc-400">
                  {isAr ? 'اتفاقية الخصوصية والمسؤولية وحقوق النشر' : 'User agreement, telemetry, and copyright policy'}
                </p>
              </div>
            </div>
            <button
              id="terms-modal-close-btn"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-400 hover:text-white transition-all border border-white/5"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="p-5 sm:p-7 overflow-y-auto space-y-6 text-xs sm:text-sm text-zinc-300 leading-relaxed custom-scrollbar">
            {/* Section 1: Microsoft Clarity Diagnostics */}
            <div className="p-4 sm:p-5 rounded-2xl bg-cyan-950/20 border border-cyan-500/20 space-y-2">
              <div className="flex items-center gap-2.5 text-cyan-400 font-bold text-sm">
                <Activity className="w-4 h-4 shrink-0" />
                <h4>{isAr ? '1. تحسين الأداء وتشخيص الأخطاء (Microsoft Clarity)' : '1. Error Diagnostics & Telemetry (Microsoft Clarity)'}</h4>
              </div>
              <p className="text-zinc-300/90 leading-relaxed text-xs sm:text-xs">
                {isAr 
                  ? 'يرجى التأكد من أننا نستخدم أدوات التحليل المتقدمة وتشخيص الأخطاء بما فيها Microsoft Clarity لمراقبة وتتبع الأعطال البرمجية وتجارب المستخدمين. يساعدنا هذا على ضمان استقرار التطبيق وحل المشكلات الفنية بسرعة فائقة.'
                  : 'Please note that we use diagnostic and analytics tools, including Microsoft Clarity, to monitor application errors, crash reports, and user trial flows in order to ensure continuous platform stability, performance optimization, and quality assurance.'}
              </p>
            </div>

            {/* Section 2: User Conduct & Liability Disclaimer */}
            <div className="p-4 sm:p-5 rounded-2xl bg-amber-950/20 border border-amber-500/20 space-y-2">
              <div className="flex items-center gap-2.5 text-amber-400 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <h4>{isAr ? '2. إخلاء المسؤولية عن التواصل الفردي' : '2. User Communications & Conduct Disclaimer'}</h4>
              </div>
              <p className="text-zinc-300/90 leading-relaxed text-xs sm:text-xs">
                {isAr 
                  ? 'منصة ميمور هي وسيلة تواصل ومحادثات آمنة ومحايدة. في حال قمت بالتواصل مع أفراد أو أشخاص لا تعرفهم وتعرضت لأي إساءة، إهانة، أو مضايقة، فإن فريق عمل ميمور غير مسؤول نهائياً وغير معني بأي نزاعات أو خلافات شخصية بين المستخدمين. يُرجى استخدام ميزات الحظر وكتم الصوت لحماية خصوصيتك.'
                  : 'Memuer is a secure, neutral communications platform. If you contact individuals whom you do not know and experience insults, harassment, or inappropriate conduct, the Memuer team is not involved and bears no liability for individual user behavior or personal disputes. Please utilize built-in blocking and reporting tools for your protection.'}
              </p>
            </div>

            {/* Section 3: Copyright & Trademark Protection */}
            <div className="p-4 sm:p-5 rounded-2xl bg-indigo-950/20 border border-indigo-500/20 space-y-2">
              <div className="flex items-center gap-2.5 text-indigo-400 font-bold text-sm">
                <Copyright className="w-4 h-4 shrink-0" />
                <h4>{isAr ? '3. حقوق الملكية الفكرية والعلامة التجارية' : '3. Copyright & Trademark Ownership'}</h4>
              </div>
              <p className="text-zinc-300/90 leading-relaxed text-xs sm:text-xs">
                {isAr 
                  ? 'اسم وعلامة (ميمور - Memuer) هو اسم وهوية تجارية محمية بموجب قوانين حقوق النشر والملكية الفكرية الدولية. يُمنع منعاً باتاً استخدام الاسم أو شعار المنصة أو إعادة إنتاج أي من أصولها دون الحصول على إذن خطي مسبق وصريح من المالك الرئيسي.'
                  : 'The name "Memuer" and its brand identity, logos, and proprietary assets are protected under international copyright and trademark laws. Any unauthorized use, replication, or commercial exploitation requires express prior written permission from the Head Owner.'}
              </p>
            </div>

            {/* Bottom Copyright Notice */}
            <div className="pt-4 border-t border-white/10 text-center">
              <p className="text-xs sm:text-sm font-black tracking-widest text-zinc-400 uppercase font-mono">
                {isAr ? 'جميع الحقوق محفوظة © ميمور 2026' : 'All rights reserved © Memuer 2026'}
              </p>
            </div>
          </div>

          {/* Footer Action */}
          <div className="p-4 sm:p-5 border-t border-white/10 bg-white/[0.02] flex items-center justify-end">
            <button
              id="terms-modal-confirm-btn"
              onClick={onClose}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>{isAr ? 'موافق وإغلاق' : 'I Understand & Agree'}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
