import React from 'react';
import { motion } from 'motion/react';
import { Compass, Home, ArrowLeft, ArrowRight, ShieldAlert, Sparkles } from 'lucide-react';

export interface NotFoundPageProps {
  currentTheme: {
    bg: string;
    sidebar?: string;
    accentText?: string;
    accentBg?: string;
    tabChats?: string;
    inputRing?: string;
  };
  themeName: string;
  isAr: boolean;
  path: string;
  onReturnHome: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  currentTheme,
  themeName,
  isAr,
  path,
  onReturnHome
}) => {
  // Theme-specific glow and accent borders
  const getThemeAccent = () => {
    switch (themeName) {
      case 'midnight':
        return {
          glow: 'from-blue-500/25 via-indigo-500/20 to-purple-500/25',
          border: 'border-blue-500/30',
          textGradient: 'from-blue-200 via-sky-300 to-indigo-400',
          btnBg: 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/25',
          iconBg: 'bg-blue-500/15 border-blue-500/30 text-sky-400',
          label: 'Midnight Cyber'
        };
      case 'forest':
        return {
          glow: 'from-emerald-500/25 via-teal-500/20 to-green-500/25',
          border: 'border-emerald-500/30',
          textGradient: 'from-emerald-200 via-teal-300 to-green-400',
          btnBg: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-500/25',
          iconBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
          label: 'Forest Nebula'
        };
      case 'crimson':
        return {
          glow: 'from-rose-500/25 via-red-500/20 to-pink-500/25',
          border: 'border-rose-500/30',
          textGradient: 'from-rose-200 via-pink-300 to-red-400',
          btnBg: 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-rose-500/25',
          iconBg: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
          label: 'Crimson Lava'
        };
      case 'luxury':
        return {
          glow: 'from-amber-500/25 via-yellow-500/20 to-amber-600/25',
          border: 'border-amber-500/40',
          textGradient: 'from-amber-100 via-yellow-300 to-amber-500',
          btnBg: 'bg-gradient-to-r from-amber-600 to-yellow-600 hover:from-amber-500 hover:to-yellow-500 text-black font-black shadow-amber-500/25',
          iconBg: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
          label: 'Luxury Obsidian'
        };
      case 'egypt':
        return {
          glow: 'from-amber-600/25 via-yellow-600/20 to-stone-800/40',
          border: 'border-amber-500/35',
          textGradient: 'from-amber-200 via-yellow-400 to-amber-600',
          btnBg: 'bg-gradient-to-r from-amber-600 to-stone-900 hover:from-amber-500 hover:to-stone-800 text-amber-100 shadow-amber-500/20',
          iconBg: 'bg-amber-500/20 border-amber-500/35 text-amber-300',
          label: 'Pharaonic Gold'
        };
      case 'vibrant':
        return {
          glow: 'from-purple-500/25 via-fuchsia-500/20 to-indigo-500/25',
          border: 'border-purple-500/30',
          textGradient: 'from-purple-200 via-fuchsia-300 to-indigo-400',
          btnBg: 'bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white shadow-purple-500/25',
          iconBg: 'bg-purple-500/15 border-purple-500/30 text-purple-300',
          label: 'Vibrant Cosmos'
        };
      case 'liquidglass':
      default:
        return {
          glow: 'from-cyan-500/25 via-teal-500/20 to-blue-500/25',
          border: 'border-cyan-500/30',
          textGradient: 'from-cyan-200 via-teal-300 to-sky-400',
          btnBg: 'bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-black shadow-cyan-500/25',
          iconBg: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300',
          label: 'Liquid Glass'
        };
    }
  };

  const accent = getThemeAccent();
  const cleanPath = path || (typeof window !== 'undefined' ? window.location.pathname : '/');

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`fixed inset-0 z-[150] w-full h-full flex items-center justify-center p-4 sm:p-6 select-none font-sans overflow-hidden ${currentTheme.bg}`}
    >
      {/* Background ambient lighting */}
      <div 
        className={`absolute w-80 sm:w-96 h-80 sm:h-96 rounded-full blur-[100px] pointer-events-none opacity-40 bg-gradient-to-tr ${accent.glow}`} 
      />

      {/* Silent Floating Card Animation Container */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ 
          opacity: 1, 
          scale: 1,
          y: [0, -8, 0]
        }}
        transition={{
          opacity: { duration: 0.4 },
          scale: { duration: 0.4 },
          y: {
            repeat: Infinity,
            duration: 4.5,
            ease: 'easeInOut'
          }
        }}
        className={`relative w-full max-w-md backdrop-blur-2xl bg-zinc-950/85 border ${accent.border} rounded-3xl p-6 sm:p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.65)] overflow-hidden`}
      >
        {/* Top subtle theme line */}
        <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-current to-transparent opacity-60 text-cyan-400`} />

        {/* Central Icon */}
        <div className="relative mb-5 flex justify-center">
          <div className={`w-18 h-18 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center border shadow-xl ${accent.iconBg}`}>
            <Compass className="w-9 h-9 sm:w-10 sm:h-10 animate-[spin_12s_linear_infinite]" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-red-500/20 border border-red-500/50 flex items-center justify-center text-red-400">
            <ShieldAlert className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* 404 Large Number */}
        <div className="space-y-1 mb-3">
          <div className={`text-6xl sm:text-7xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b ${accent.textGradient} leading-none font-mono`}>
            404
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            {isAr ? 'الصفحة غير متوفرة' : 'Page Not Found'}
          </h2>
        </div>

        {/* Descriptive prose */}
        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed mb-4 max-w-sm mx-auto font-medium">
          {isAr
            ? 'انقطع الاتصال أو أن العنوان الذي طلبته غير موجود على شبكة Memuer الآمنة.'
            : 'The transmission was lost or the coordinates you entered do not exist on the secure Memuer mesh.'}
        </p>

        {/* Path Indicator */}
        <div className="mb-6 py-1.5 px-3 rounded-xl bg-white/5 border border-white/10 inline-flex items-center gap-2 max-w-full overflow-hidden text-[11px] font-mono text-zinc-400">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] shrink-0 font-sans font-bold">
            {isAr ? 'المسار' : 'Path'}
          </span>
          <span className="truncate text-zinc-200" title={cleanPath}>
            {cleanPath}
          </span>
        </div>

        {/* Return to Home Menu Button */}
        <div className="space-y-3">
          <button
            onClick={onReturnHome}
            className={`w-full py-3.5 px-5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg active:scale-[0.98] ${accent.btnBg}`}
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'العودة إلى القائمة الرئيسية' : 'Return to Main Menu'}</span>
            {isAr ? (
              <ArrowLeft className="w-4 h-4 shrink-0" />
            ) : (
              <ArrowRight className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>

        {/* Bottom Metadata */}
        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-[10px] text-zinc-500 font-medium">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-amber-400/80" />
            <span>Theme: {accent.label}</span>
          </span>
          <span className="font-mono tracking-wider">v4.5 Beta</span>
        </div>
      </motion.div>
    </div>
  );
};
