import React, { useEffect, useState } from 'react';
import { PopcornLogo } from '../PopcornLogo';
import { Sparkles, Film } from 'lucide-react';

interface PopcornLoadingScreenProps {
  message?: string;
  isAr?: boolean;
  minDurationMs?: number;
  onFinish?: () => void;
  themeName?: string;
  isLiteMode?: boolean;
}

export function PopcornLoadingScreen({
  message,
  isAr = false,
  minDurationMs = 2400,
  onFinish,
  themeName = 'liquidglass',
  isLiteMode = false
}: PopcornLoadingScreenProps) {
  const [progress, setProgress] = useState(12);
  const [isFinishing, setIsFinishing] = useState(false);

  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.floor((elapsed / minDurationMs) * 100));
      setProgress(pct);

      if (pct >= 100) {
        clearInterval(interval);
        setIsFinishing(true);
        const exitTimer = setTimeout(() => {
          if (onFinish) onFinish();
        }, isLiteMode ? 50 : 350);
        return () => clearTimeout(exitTimer);
      }
    }, isLiteMode ? 100 : 40);

    return () => clearInterval(interval);
  }, [minDurationMs, onFinish, isLiteMode]);

  const displayMsg = message || (isAr ? 'جاري تحضير سينما Popcorn والدخول...' : 'Popping into Popcorn Cinema...');

  // Theme-adaptive colors
  const getThemeColorConfig = (theme: string) => {
    switch (theme) {
      case 'midnight':
        return {
          glowTop: 'bg-blue-500/20',
          glowMid: 'bg-sky-400/25',
          glowBot: 'bg-indigo-600/20',
          badgeBorder: 'border-sky-400/60',
          badgeBg: 'bg-sky-400/15',
          badgeText: 'text-sky-300',
          dot: 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,1)]',
          sparkle: 'text-sky-300',
          textGradient: 'from-blue-200 via-sky-300 to-indigo-400',
          progressBg: 'from-blue-500 via-sky-400 to-indigo-300',
          progressBorder: 'border-sky-400/40',
          progressText: 'text-sky-300',
          icon: 'text-sky-400',
          pedestal: 'bg-sky-400/30'
        };
      case 'forest':
        return {
          glowTop: 'bg-emerald-500/20',
          glowMid: 'bg-teal-400/25',
          glowBot: 'bg-green-600/20',
          badgeBorder: 'border-emerald-400/60',
          badgeBg: 'bg-emerald-400/15',
          badgeText: 'text-emerald-300',
          dot: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,1)]',
          sparkle: 'text-emerald-300',
          textGradient: 'from-emerald-200 via-teal-300 to-green-400',
          progressBg: 'from-emerald-500 via-teal-400 to-green-300',
          progressBorder: 'border-emerald-400/40',
          progressText: 'text-emerald-300',
          icon: 'text-emerald-400',
          pedestal: 'bg-emerald-400/30'
        };
      case 'crimson':
        return {
          glowTop: 'bg-rose-500/20',
          glowMid: 'bg-pink-400/25',
          glowBot: 'bg-red-600/20',
          badgeBorder: 'border-rose-400/60',
          badgeBg: 'bg-rose-400/15',
          badgeText: 'text-rose-300',
          dot: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,1)]',
          sparkle: 'text-rose-300',
          textGradient: 'from-rose-200 via-pink-300 to-red-400',
          progressBg: 'from-rose-500 via-pink-400 to-red-300',
          progressBorder: 'border-rose-400/40',
          progressText: 'text-rose-300',
          icon: 'text-rose-400',
          pedestal: 'bg-rose-400/30'
        };
      case 'luxury':
        return {
          glowTop: 'bg-amber-500/20',
          glowMid: 'bg-yellow-400/25',
          glowBot: 'bg-amber-700/20',
          badgeBorder: 'border-amber-400/60',
          badgeBg: 'bg-amber-400/15',
          badgeText: 'text-amber-300',
          dot: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,1)]',
          sparkle: 'text-amber-300',
          textGradient: 'from-amber-200 via-yellow-300 to-amber-500',
          progressBg: 'from-amber-500 via-yellow-400 to-amber-300',
          progressBorder: 'border-amber-400/40',
          progressText: 'text-amber-300',
          icon: 'text-amber-400',
          pedestal: 'bg-amber-400/30'
        };
      case 'egypt':
        return {
          glowTop: 'bg-amber-600/20',
          glowMid: 'bg-yellow-500/25',
          glowBot: 'bg-stone-800/30',
          badgeBorder: 'border-amber-500/60',
          badgeBg: 'bg-amber-500/20',
          badgeText: 'text-amber-300',
          dot: 'bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,1)]',
          sparkle: 'text-amber-300',
          textGradient: 'from-amber-200 via-yellow-400 to-amber-600',
          progressBg: 'from-amber-600 via-yellow-500 to-amber-400',
          progressBorder: 'border-amber-500/40',
          progressText: 'text-amber-300',
          icon: 'text-amber-400',
          pedestal: 'bg-amber-500/30'
        };
      case 'vibrant':
        return {
          glowTop: 'bg-purple-500/20',
          glowMid: 'bg-fuchsia-400/25',
          glowBot: 'bg-indigo-600/20',
          badgeBorder: 'border-purple-400/60',
          badgeBg: 'bg-purple-400/15',
          badgeText: 'text-purple-300',
          dot: 'bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,1)]',
          sparkle: 'text-purple-300',
          textGradient: 'from-purple-200 via-fuchsia-300 to-indigo-400',
          progressBg: 'from-purple-500 via-fuchsia-400 to-indigo-300',
          progressBorder: 'border-purple-400/40',
          progressText: 'text-purple-300',
          icon: 'text-purple-400',
          pedestal: 'bg-purple-400/30'
        };
      case 'liquidglass':
      default:
        return {
          glowTop: 'bg-cyan-500/20',
          glowMid: 'bg-teal-400/25',
          glowBot: 'bg-blue-600/20',
          badgeBorder: 'border-cyan-400/60',
          badgeBg: 'bg-cyan-400/15',
          badgeText: 'text-cyan-300',
          dot: 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,1)]',
          sparkle: 'text-cyan-300',
          textGradient: 'from-cyan-200 via-teal-300 to-sky-400',
          progressBg: 'from-cyan-500 via-teal-400 to-sky-300',
          progressBorder: 'border-cyan-400/40',
          progressText: 'text-cyan-300',
          icon: 'text-cyan-400',
          pedestal: 'bg-cyan-400/30'
        };
    }
  };

  const colors = getThemeColorConfig(themeName);

  return (
    <div className={`fixed inset-0 z-[200] ${isLiteMode ? 'bg-black' : 'bg-black/95 backdrop-blur-3xl'} flex flex-col items-center justify-center select-none font-sans text-white p-4 sm:p-6 transition-all duration-300 ${
      isFinishing ? 'opacity-0 scale-98 pointer-events-none' : 'opacity-100 scale-100'
    }`}>
      {/* Ambient background glow matching the active theme (disabled in Lite Mode) */}
      {!isLiteMode && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className={`absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 sm:w-96 h-80 sm:h-96 rounded-full ${colors.glowTop} blur-[100px] sm:blur-[110px]`} />
          <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 sm:w-80 h-72 sm:h-80 rounded-full ${colors.glowMid} blur-[80px] sm:blur-[90px]`} />
          <div className={`absolute bottom-1/4 left-1/2 -translate-x-1/2 w-[350px] sm:w-[500px] h-48 sm:h-60 rounded-full ${colors.glowBot} blur-[100px] sm:blur-[120px]`} />
        </div>
      )}

      <div className="relative z-10 flex flex-col items-center text-center max-w-sm space-y-4 sm:space-y-6 px-2">
        {/* Popcorn container */}
        <div className="relative w-32 h-32 sm:w-40 sm:h-40 flex items-center justify-center">
          {/* Popping particle kernels (hidden in Lite Mode for maximum performance) */}
          {!isLiteMode && (
            <>
              <span className="absolute w-3 sm:w-3.5 h-3 sm:h-3.5 rounded-full bg-yellow-300 shadow-[0_0_14px_rgba(250,204,21,0.95)] animate-kernel-1 pointer-events-none" />
              <span className="absolute w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.95)] animate-kernel-2 pointer-events-none" />
              <span className="absolute w-3.5 sm:w-4 h-3.5 sm:h-4 rounded-full bg-yellow-200 shadow-[0_0_16px_rgba(254,240,138,1)] animate-kernel-3 pointer-events-none" />
              <span className="absolute w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.9)] animate-kernel-4 pointer-events-none" />
              <span className="absolute w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-yellow-400 shadow-[0_0_12px_rgba(250,204,21,0.9)] animate-kernel-5 pointer-events-none" />

              {/* Pedestal floor shadow */}
              <div className={`absolute bottom-1 w-24 sm:w-28 h-4 sm:h-5 ${colors.pedestal} rounded-full blur-md transition-all duration-300`} />
            </>
          )}

          {/* The Popcorn logo (tossed gently in normal mode, static in Lite Mode) */}
          <div className={isLiteMode ? '' : 'animate-popcorn-toss'}>
            <div className="sm:hidden">
              <PopcornLogo size={68} variant="image" showGlow={!isLiteMode} />
            </div>
            <div className="hidden sm:block">
              <PopcornLogo size={92} variant="image" showGlow={!isLiteMode} />
            </div>
          </div>
        </div>

        {/* Loading text with matching theme gradients */}
        <div className="space-y-1.5 sm:space-y-2">
          <div className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-0.5 sm:py-1 rounded-full ${colors.badgeBg} border ${colors.badgeBorder}`}>
            <span className={`w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full ${colors.dot} ${isLiteMode ? '' : 'animate-pulse'}`} />
            <span className={`text-[10px] sm:text-[11px] font-black uppercase tracking-widest ${colors.badgeText}`}>
              POPCORN CINEMA {isLiteMode ? '• LITE' : '• v4.5 Beta Pop Build'}
            </span>
            {!isLiteMode && (
              <Sparkles className={`w-3 h-3 ${colors.sparkle} animate-spin`} style={{ animationDuration: '6s' }} />
            )}
          </div>

          <h3 className={`text-sm sm:text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r ${colors.textGradient}`}>
            {displayMsg}
          </h3>

          <p className="text-[11px] sm:text-xs text-zinc-400 font-medium">
            {isAr ? 'مزامنة دقيقة للأفلام وشات وسينما تفاعلية' : 'Synchronizing movie streams & interactive cinema'}
          </p>
        </div>

        {/* Progress bar matching theme colors */}
        <div className="w-48 sm:w-56 space-y-1.5 sm:space-y-2">
          <div className={`w-full h-1.5 sm:h-2 bg-white/10 rounded-full overflow-hidden relative border ${colors.progressBorder}`}>
            <div 
              className={`h-full bg-gradient-to-r ${colors.progressBg} rounded-full transition-all duration-100 ease-out`} 
              style={{ width: `${progress}%` }}
            />
            {/* White beam travelling across (only in normal mode) */}
            {!isLiteMode && <div className="loading-white-travel" />}
          </div>
          <div className={`flex items-center justify-between text-[9px] sm:text-[10px] font-mono ${colors.progressText} font-bold px-1`}>
            <span className="flex items-center gap-1">
              <Film className={`w-2.5 h-2.5 ${colors.icon}`} />
              <span>{isAr ? 'جاري التحضير' : 'Loading Theater'}</span>
            </span>
            <span>{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
