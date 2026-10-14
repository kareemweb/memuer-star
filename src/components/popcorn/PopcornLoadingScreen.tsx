import React, { useEffect, useState } from 'react';
import { PopcornLogo } from '../PopcornLogo';
import { Sparkles, Film } from 'lucide-react';

interface PopcornLoadingScreenProps {
  message?: string;
  isAr?: boolean;
  minDurationMs?: number;
  onFinish?: () => void;
}

export function PopcornLoadingScreen({
  message,
  isAr = false,
  minDurationMs = 2400,
  onFinish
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
        }, 350);
        return () => clearTimeout(exitTimer);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [minDurationMs, onFinish]);

  const displayMsg = message || (isAr ? 'جاري تحضير سينما Popcorn والدخول...' : 'Popping into Popcorn Cinema...');

  return (
    <div className={`fixed inset-0 z-[200] bg-black/95 backdrop-blur-3xl flex flex-col items-center justify-center select-none font-sans text-white p-4 sm:p-6 transition-all duration-300 ${
      isFinishing ? 'opacity-0 scale-98 pointer-events-none' : 'opacity-100 scale-100'
    }`}>
      {/* Ambient background glow matching warm butter yellow & cinema purple */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 sm:w-96 h-80 sm:h-96 rounded-full bg-amber-500/20 blur-[100px] sm:blur-[110px] animate-theater-spotlight" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 sm:w-80 h-72 sm:h-80 rounded-full bg-yellow-400/25 blur-[80px] sm:blur-[90px]" />
        <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-[350px] sm:w-[500px] h-48 sm:h-60 rounded-full bg-purple-600/20 blur-[100px] sm:blur-[120px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-sm space-y-4 sm:space-y-6 px-2">
        {/* Popcorn container with gentle toss animation and popping kernel bursts */}
        <div className="relative w-32 h-32 sm:w-40 sm:h-40 flex items-center justify-center">
          {/* Popping particle kernels gently bursting in multiple directions */}
          <span className="absolute w-3 sm:w-3.5 h-3 sm:h-3.5 rounded-full bg-yellow-300 shadow-[0_0_14px_rgba(250,204,21,0.95)] animate-kernel-1 pointer-events-none" />
          <span className="absolute w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.95)] animate-kernel-2 pointer-events-none" />
          <span className="absolute w-3.5 sm:w-4 h-3.5 sm:h-4 rounded-full bg-yellow-200 shadow-[0_0_16px_rgba(254,240,138,1)] animate-kernel-3 pointer-events-none" />
          <span className="absolute w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.9)] animate-kernel-4 pointer-events-none" />
          <span className="absolute w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-yellow-400 shadow-[0_0_12px_rgba(250,204,21,0.9)] animate-kernel-5 pointer-events-none" />

          {/* Golden pedestal floor shadow - expands and contracts as popcorn tosses */}
          <div className="absolute bottom-1 w-24 sm:w-28 h-4 sm:h-5 bg-yellow-400/30 rounded-full blur-md transition-all duration-300" />

          {/* The Popcorn logo tossed gently into the air with smooth squash & stretch */}
          <div className="animate-popcorn-toss drop-shadow-[0_18px_35px_rgba(250,204,21,0.55)]">
            <div className="sm:hidden">
              <PopcornLogo size={68} variant="image" showGlow={true} />
            </div>
            <div className="hidden sm:block">
              <PopcornLogo size={92} variant="image" showGlow={true} />
            </div>
          </div>
        </div>

        {/* Loading text with matching warm yellow/gold gradients */}
        <div className="space-y-1.5 sm:space-y-2">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-0.5 sm:py-1 rounded-full bg-yellow-400/15 border border-yellow-400/60 shadow-[0_0_18px_rgba(250,204,21,0.35)]">
            <span className="w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full bg-yellow-400 animate-pulse shadow-[0_0_8px_rgba(250,204,21,1)]" />
            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-yellow-300">
              POPCORN CINEMA • v4.5 Beta Pop Build
            </span>
            <Sparkles className="w-3 h-3 text-yellow-300 animate-spin" style={{ animationDuration: '6s' }} />
          </div>

          <h3 className="text-sm sm:text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500">
            {displayMsg}
          </h3>

          <p className="text-[11px] sm:text-xs text-zinc-400 font-medium">
            {isAr ? 'مزامنة دقيقة للأفلام وشات وسينما تفاعلية' : 'Synchronizing movie streams & interactive cinema'}
          </p>
        </div>

        {/* Elegant pulsing progress bar with smooth percentage indicator */}
        <div className="w-48 sm:w-56 space-y-1.5 sm:space-y-2">
          <div className="w-full h-1.5 sm:h-2 bg-white/10 rounded-full overflow-hidden relative border border-yellow-400/30 shadow-inner">
            <div 
              className="h-full bg-gradient-to-r from-purple-500 via-amber-400 to-yellow-300 rounded-full transition-all duration-100 ease-out shadow-[0_0_12px_rgba(250,204,21,0.7)]" 
              style={{ width: `${progress}%` }}
            />
            {/* White beam travelling across */}
            <div className="loading-white-travel" />
          </div>
          <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-mono text-yellow-400/90 font-bold px-1">
            <span className="flex items-center gap-1">
              <Film className="w-2.5 h-2.5 text-amber-400" />
              <span>{isAr ? 'جاري التحضير' : 'Loading Theater'}</span>
            </span>
            <span>{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
