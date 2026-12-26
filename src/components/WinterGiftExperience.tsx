import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { Gift, Snowflake, Check, X, Sparkles } from 'lucide-react';
import { WinterCabinBackdrop } from './WinterCabinBackdrop';

export type GiftExperienceStage = 'bar' | 'opening' | 'reveal' | 'exiting';

interface WinterGiftExperienceProps {
  visible: boolean;
  isAr: boolean;
  isLiteMode?: boolean;
  soundEnabled?: boolean;
  onDismissBar: () => void;
  onStartApply: () => void;
  onCompleteApply: () => void;
}

interface SnowflakeSpec {
  id: number;
  left: string;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
  isGlow?: boolean;
}

interface BurstParticle {
  id: number;
  angleDeg: number;
  distance: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  rotate: number;
  shape: 'circle' | 'diamond' | 'flake';
}

function playHolidayChime(variant: 'open' | 'apply', enabled = true) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes =
      variant === 'open'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [587.33, 739.99, 880, 1174.66];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = variant === 'open' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.085);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.085);
      gain.gain.exponentialRampToValueAtTime(
        variant === 'open' ? 0.075 : 0.065,
        now + idx * 0.085 + 0.03
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + idx * 0.085 + (variant === 'open' ? 0.92 : 1.15)
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 1.25);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 2200);
  } catch {
    // Skip audio gracefully if browser blocks autoplay
  }
}

export const WinterGiftExperience: React.FC<WinterGiftExperienceProps> = ({
  visible,
  isAr,
  isLiteMode = false,
  soundEnabled = true,
  onDismissBar,
  onStartApply,
  onCompleteApply,
}) => {
  const [stage, setStage] = useState<GiftExperienceStage>('bar');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (visible) {
      setStage('bar');
    } else {
      clearTimers();
    }
    return () => clearTimers();
  }, [visible]);

  const barSnowflakes = useMemo<SnowflakeSpec[]>(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 3.6 + ((i * 19) % 7)) % 98}%`,
        size: 2.5 + (i % 4) * 1.5,
        duration: 2.5 + (i % 5) * 0.55,
        delay: -((i * 0.49) % 4.0),
        drift: (i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 6),
        opacity: 0.48 + (i % 4) * 0.13,
        isGlow: i % 5 === 0,
      })),
    []
  );

  const screenSnowflakes = useMemo<SnowflakeSpec[]>(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        id: i,
        left: `${(i * 2.9 + ((i * 13) % 9)) % 99}%`,
        size: 3 + (i % 5) * 1.7,
        duration: 6.2 + (i % 6) * 1.35,
        delay: -((i * 0.85) % 8.5),
        drift: (i % 2 === 0 ? 1 : -1) * (24 + (i % 5) * 14),
        opacity: 0.36 + (i % 4) * 0.15,
        isGlow: i % 4 === 0,
      })),
    []
  );

  const burstParticles = useMemo<BurstParticle[]>(() => {
    const palette = ['#FEF3C7', '#FDE68A', '#FBBF24', '#FB923C', '#EA580C', '#FFFFFF'];
    return Array.from({ length: 38 }, (_, i) => ({
      id: i,
      angleDeg: (360 / 38) * i + ((i * 11) % 9) - 4,
      distance: 115 + (i % 5) * 44,
      size: 5 + (i % 4) * 3,
      color: palette[i % palette.length],
      delay: (i % 6) * 0.028,
      duration: 0.92 + (i % 4) * 0.15,
      rotate: (i % 2 === 0 ? 1 : -1) * (140 + (i % 4) * 60),
      shape: i % 3 === 0 ? 'flake' : i % 3 === 1 ? 'diamond' : 'circle',
    }));
  }, []);

  const handleReceive = () => {
    if (stage !== 'bar') return;
    clearTimers();
    playHolidayChime('open', soundEnabled);
    setStage('opening');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const revealDelay = isLiteMode || prefersReduced ? 480 : 1520;
    const t = window.setTimeout(() => {
      setStage('reveal');
    }, revealDelay);
    timersRef.current.push(t);
  };

  const handleApply = () => {
    if (stage !== 'reveal') return;
    clearTimers();
    playHolidayChime('apply', soundEnabled);
    onStartApply();
    setStage('exiting');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const exitDelay = isLiteMode || prefersReduced ? 360 : 980;
    const t = window.setTimeout(() => {
      onCompleteApply();
    }, exitDelay);
    timersRef.current.push(t);
  };

  if (!visible) return null;

  return (
    <MotionConfig reducedMotion="user">
      {/* ================================================================= */}
      {/* 1. TOP BROADCAST-STYLE ORANGE GIFT BAR WITH FALLING SNOW          */}
      {/* ================================================================= */}
      <AnimatePresence>
        {stage === 'bar' && (
          <motion.div
            key="winter-gift-top-bar"
            role="region"
            aria-label={isAr ? 'إشعار استلام هدية' : 'Gift notification'}
            initial={{ opacity: 0, y: -56, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -32, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            dir={isAr ? 'rtl' : 'ltr'}
            className="fixed top-2 sm:top-3 left-1/2 -translate-x-1/2 w-[96%] max-w-5xl z-[995] pointer-events-auto"
          >
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-amber-200/55 bg-gradient-to-r from-[#9A3412] via-[#EA580C] to-[#D97706] backdrop-blur-2xl text-white shadow-[0_14px_45px_rgba(234,88,12,0.55),0_0_50px_rgba(245,158,11,0.34)]">
              {/* Soft Top Shimmer Sweep */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                <div className="wc-gift-shimmer-sweep absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-amber-100/22 to-transparent" />
              </div>

              {/* Warm Hearth Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 left-1/4 w-52 h-28 rounded-full bg-amber-300/25 blur-2xl"
              />

              {/* Snow Falling Inside the Bar */}
              {!isLiteMode && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  {barSnowflakes.map((flake) => (
                    <span
                      key={flake.id}
                      className="wc-bar-snowflake absolute top-0 rounded-full"
                      style={{
                        left: flake.left,
                        width: `${flake.size}px`,
                        height: `${flake.size}px`,
                        backgroundColor: flake.isGlow ? '#FEF3C7' : '#FFFFFF',
                        boxShadow: flake.isGlow
                          ? '0 0 8px rgba(254, 243, 199, 0.92)'
                          : '0 0 3px rgba(255, 255, 255, 0.68)',
                        animationDuration: `${flake.duration}s`,
                        animationDelay: `${flake.delay}s`,
                        ['--snow-drift' as string]: `${flake.drift}px`,
                        ['--snow-opacity' as string]: String(flake.opacity),
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Broadcast-Bar Layout */}
              <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 sm:gap-4">
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                  <motion.div
                    animate={
                      isLiteMode
                        ? undefined
                        : { y: [0, -2.5, 0], rotate: [0, -4, 4, 0] }
                    }
                    transition={{
                      duration: 3.1,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/20 border border-amber-100/45 flex items-center justify-center shrink-0 shadow-lg backdrop-blur-md"
                  >
                    <Gift className="w-5 h-5 text-amber-50" />
                  </motion.div>

                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm sm:text-base md:text-lg font-extrabold tracking-tight text-white truncate drop-shadow-sm">
                      {isAr ? 'لقد تلقيت هدية!' : 'You have received a gift'}
                    </h2>
                    <p className="text-[12px] sm:text-[13px] text-amber-50/90 truncate font-medium">
                      {isAr
                        ? 'ثيم الكوخ الشتوي النادر · إصدار الأعياد المحدود'
                        : 'Rare Winter Cabin Theme · Limited Holiday Gift'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleReceive}
                    className="min-h-[44px] px-4 sm:px-5 rounded-xl bg-[#431407] hover:bg-[#7C2D12] text-amber-50 border border-amber-200/50 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-[0_6px_18px_rgba(67,20,7,0.48)] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                  >
                    <Gift className="w-4 h-4 shrink-0" />
                    <span>{isAr ? 'استلام' : 'Receive'}</span>
                  </motion.button>

                  <button
                    type="button"
                    onClick={onDismissBar}
                    aria-label={isAr ? 'إخفاء شريط الهدية' : 'Hide gift banner'}
                    className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/15 text-amber-50/90 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================================================================= */}
      {/* 2, 3, 4. IMMERSIVE OPENING -> REVEAL -> CINEMATIC EXIT            */}
      {/* ================================================================= */}
      <AnimatePresence>
        {(stage === 'opening' || stage === 'reveal' || stage === 'exiting') && (
          <motion.div
            key="winter-gift-fullscreen"
            role="dialog"
            aria-modal="true"
            aria-label={isAr ? 'هدية ثيم الكوخ الشتوي' : 'Winter Cabin Gift Theme Reveal'}
            initial={{ opacity: 0 }}
            animate={{
              opacity: stage === 'exiting' ? 0 : 1,
              scale: stage === 'exiting' ? 1.055 : 1,
              filter: stage === 'exiting' ? 'blur(8px)' : 'blur(0px)',
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: stage === 'exiting' ? 0.92 : 0.42,
              ease: [0.16, 1, 0.3, 1],
            }}
            dir={isAr ? 'rtl' : 'ltr'}
            className="theme-winter-cabin fixed inset-0 z-[1100] flex flex-col justify-between overflow-hidden bg-[#060d1c] text-white font-montserrat select-none"
          >
            {/* Live Winter Cabin Video Backdrop */}
            <motion.div
              initial={{ opacity: 0, scale: 1.12 }}
              animate={{
                opacity: stage === 'opening' ? 0.48 : 1,
                scale: stage === 'opening' ? 1.07 : stage === 'exiting' ? 1.02 : 1,
              }}
              transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 z-0"
            >
              <WinterCabinBackdrop isLiteMode={isLiteMode} />
            </motion.div>

            {/* Warm Lantern & Hearth Scrim */}
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0.92 }}
              animate={{
                opacity:
                  stage === 'opening' ? 0.72 : stage === 'exiting' ? 0.14 : 0.28,
              }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-0 z-[1]"
              style={{
                background:
                  'radial-gradient(circle at 50% 42%, rgba(234, 88, 12, 0.44) 0%, rgba(124, 45, 18, 0.36) 36%, rgba(6, 13, 28, 0.86) 80%)',
              }}
            />

            {/* Full-screen Drifting Snow */}
            {!isLiteMode && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[2] overflow-hidden"
              >
                {screenSnowflakes.map((flake) => (
                  <span
                    key={flake.id}
                    className="wc-screen-snowflake absolute top-0 rounded-full"
                    style={{
                      left: flake.left,
                      width: `${flake.size}px`,
                      height: `${flake.size}px`,
                      backgroundColor: flake.isGlow ? '#FEF3C7' : '#FFFFFF',
                      boxShadow: flake.isGlow
                        ? '0 0 10px rgba(254, 243, 199, 0.9)'
                        : '0 0 4px rgba(255, 255, 255, 0.6)',
                      animationDuration: `${flake.duration}s`,
                      animationDelay: `${flake.delay}s`,
                      ['--snow-drift' as string]: `${flake.drift}px`,
                      ['--snow-opacity' as string]: String(flake.opacity),
                    }}
                  />
                ))}
              </div>
            )}

            {/* Golden Exit Light Sweep */}
            <AnimatePresence>
              {stage === 'exiting' && !isLiteMode && (
                <motion.div
                  key="wc-exit-sweep"
                  initial={{ opacity: 0, scale: 0.65 }}
                  animate={{ opacity: [0, 0.5, 0], scale: [0.65, 1.5, 2.15] }}
                  transition={{ duration: 0.92, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none fixed inset-0 z-[20] m-auto w-[70vmax] h-[70vmax] rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(251, 191, 36, 0.56) 0%, rgba(234, 88, 12, 0.28) 45%, transparent 72%)',
                  }}
                />
              )}
            </AnimatePresence>

            {/* STAGE 2: CINEMATIC GIFT UNWRAP SEQUENCE */}
            <AnimatePresence>
              {stage === 'opening' && (
                <motion.div
                  key="wc-opening-sequence"
                  initial={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 1.18 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-10 flex-1 flex flex-col items-center justify-center p-6"
                >
                  {/* Warm expanding bloom */}
                  <motion.div
                    initial={{ scale: 0.15, opacity: 0 }}
                    animate={{
                      scale: [0.15, 1.4, 2.4],
                      opacity: [0, 0.95, 0],
                    }}
                    transition={{
                      duration: 1.42,
                      times: [0, 0.48, 1],
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="pointer-events-none absolute w-72 h-72 rounded-full"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(254, 243, 199, 0.85) 0%, rgba(245, 158, 11, 0.55) 36%, rgba(194, 65, 12, 0.22) 65%, transparent 80%)',
                    }}
                  />

                  {/* Expanding concentric golden rings */}
                  <motion.div
                    initial={{ scale: 0.35, opacity: 0 }}
                    animate={{ scale: [0.35, 2.5], opacity: [0, 0.78, 0] }}
                    transition={{
                      duration: 1.18,
                      delay: 0.26,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="pointer-events-none absolute w-40 h-40 rounded-full border-2 border-amber-200/75"
                  />
                  <motion.div
                    initial={{ scale: 0.25, opacity: 0 }}
                    animate={{ scale: [0.25, 2.1], opacity: [0, 0.5, 0] }}
                    transition={{
                      duration: 1.05,
                      delay: 0.38,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="pointer-events-none absolute w-40 h-40 rounded-full border border-orange-300/60"
                  />

                  {/* Radial festive burst particles */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    {burstParticles.map((p) => {
                      const rad = (p.angleDeg * Math.PI) / 180;
                      const tx = Math.cos(rad) * p.distance;
                      const ty = Math.sin(rad) * p.distance - 22;
                      return (
                        <motion.span
                          key={p.id}
                          initial={{
                            x: 0,
                            y: 0,
                            scale: 0,
                            opacity: 0,
                            rotate: 0,
                          }}
                          animate={{
                            x: [0, tx * 0.65, tx],
                            y: [0, ty * 0.75, ty + 24],
                            scale: [0, 1.15, 0],
                            opacity: [0, 1, 0],
                            rotate: p.rotate,
                          }}
                          transition={{
                            duration: p.duration,
                            delay: 0.34 + p.delay,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="absolute"
                          style={{
                            width: `${p.size}px`,
                            height: `${p.size}px`,
                            backgroundColor: p.color,
                            borderRadius:
                              p.shape === 'circle'
                                ? '9999px'
                                : p.shape === 'diamond'
                                ? '2px'
                                : '1px',
                            boxShadow: `0 0 10px ${p.color}`,
                          }}
                        />
                      );
                    })}
                  </div>

                  {/* Animated Ribboned Gift Box */}
                  <motion.div
                    initial={{ scale: 0.55, y: 36, opacity: 0 }}
                    animate={{
                      scale: [0.55, 1.08, 0.96, 1.12, 1.28],
                      y: [36, -6, 0, -10, 8],
                      opacity: [0, 1, 1, 1, 0],
                    }}
                    transition={{
                      duration: 1.46,
                      times: [0, 0.22, 0.36, 0.65, 1],
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="relative w-32 h-32 flex items-end justify-center"
                  >
                    {/* Upward interior golden beam when lid opens */}
                    <motion.div
                      initial={{ scaleY: 0, opacity: 0 }}
                      animate={{
                        scaleY: [0, 1.35, 1.9],
                        opacity: [0, 0.95, 0],
                      }}
                      transition={{
                        duration: 0.92,
                        delay: 0.35,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{ transformOrigin: 'bottom center' }}
                      className="pointer-events-none absolute bottom-12 w-24 h-44 bg-gradient-to-t from-amber-200/90 via-amber-300/45 to-transparent blur-md rounded-t-full"
                    />

                    {/* Gift Lid & Bow */}
                    <motion.div
                      initial={{ y: 0, rotate: 0, x: 0 }}
                      animate={{
                        y: [0, -4, -66, -112],
                        x: [0, 0, 26, 56],
                        rotate: [0, -5, 24, 42],
                        opacity: [1, 1, 0.95, 0],
                      }}
                      transition={{
                        duration: 1.05,
                        delay: 0.32,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="absolute top-6 z-20 w-28 h-7 rounded-lg bg-gradient-to-r from-[#C2410C] via-[#EA580C] to-[#F59E0B] border border-amber-200/60 shadow-xl flex items-center justify-center"
                    >
                      <div className="absolute -top-5 flex items-center">
                        <div className="w-6 h-5 rounded-full border-[4px] border-amber-200 bg-amber-300/30 -rotate-12 -mr-1.5" />
                        <div className="w-6 h-5 rounded-full border-[4px] border-amber-200 bg-amber-300/30 rotate-12 -ml-1.5" />
                      </div>
                      <div className="w-5 h-full bg-amber-200/90" />
                    </motion.div>

                    {/* Gift Box Base */}
                    <div className="relative z-10 w-24 h-20 rounded-b-xl rounded-t-sm bg-gradient-to-b from-[#9A3412] via-[#7C2D12] to-[#431407] border border-amber-300/45 shadow-[0_18px_45px_rgba(0,0,0,0.6)] overflow-hidden flex items-center justify-center">
                      <div className="w-5 h-full bg-gradient-to-b from-amber-100 via-amber-300 to-amber-400 shadow-inner" />
                      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-4 bg-gradient-to-r from-amber-300/30 via-amber-100/75 to-amber-300/30" />
                    </div>
                  </motion.div>

                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{
                      opacity: [0, 1, 1, 0],
                      y: [12, 0, 0, -8],
                    }}
                    transition={{ duration: 1.38, times: [0, 0.25, 0.72, 1] }}
                    className="mt-6 text-sm sm:text-base font-semibold tracking-wide text-amber-100/95 drop-shadow"
                  >
                    {isAr
                      ? 'جاري فتح هديتك النادرة...'
                      : 'Unwrapping your rare gift...'}
                  </motion.p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* STAGE 3 & 4: FULL-SCREEN THEME REVEAL WITH APPLIED THEME */}
            {(stage === 'reveal' || stage === 'exiting') && (
              <>
                {/* Quiet Top Kicker */}
                <motion.header
                  initial={{ opacity: 0, y: -16 }}
                  animate={
                    stage === 'exiting'
                      ? { opacity: 0, y: -24 }
                      : { opacity: 1, y: 0 }
                  }
                  transition={{
                    duration: 0.55,
                    delay: stage === 'exiting' ? 0 : 0.1,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative z-10 shrink-0 px-6 pt-6 sm:pt-8 pt-safe flex items-center justify-center"
                >
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-amber-100/90 tracking-wide">
                    <Snowflake className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{isAr ? 'الكوخ الشتوي' : 'Winter Cabin'}</span>
                    <span aria-hidden="true" className="text-amber-300/70">
                      ·
                    </span>
                    <span>
                      {isAr ? 'ثيم الهدية المحدود' : 'Rare Gift Theme'}
                    </span>
                  </div>
                </motion.header>

                {/* Centerpiece Celebration & Live Theme Preview */}
                <motion.main
                  initial={{ opacity: 0, y: 26, scale: 0.96 }}
                  animate={
                    stage === 'exiting'
                      ? { opacity: 0, y: -28, scale: 1.03 }
                      : { opacity: 1, y: 0, scale: 1 }
                  }
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-4 text-center max-w-2xl mx-auto w-full"
                >
                  {/* Glowing Gift Emblem */}
                  <div className="relative mb-6 sm:mb-7 flex items-center justify-center">
                    <div
                      aria-hidden="true"
                      className="wc-lantern-breathe absolute w-28 h-28 rounded-full bg-amber-500/35 blur-2xl"
                    />
                    <motion.div
                      initial={{ scale: 0.7, rotate: -10 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{
                        type: 'spring',
                        stiffness: 260,
                        damping: 18,
                        delay: 0.08,
                      }}
                      className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-[26px] bg-gradient-to-br from-[#EA580C] via-[#C2410C] to-[#7C2D12] border border-amber-200/55 shadow-[0_18px_48px_rgba(234,88,12,0.5)] flex items-center justify-center"
                    >
                      <Gift className="w-9 h-9 sm:w-10 sm:h-10 text-amber-50 drop-shadow" />
                    </motion.div>
                  </div>

                  <h1
                    className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.15] drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]"
                    style={{ textWrap: 'balance' }}
                  >
                    {isAr
                      ? 'لقد فزت بثيم الهدية'
                      : 'You have won the gift theme'}
                  </h1>

                  <p className="mt-3 sm:mt-4 text-lg sm:text-2xl font-semibold text-amber-200 drop-shadow-[0_2px_16px_rgba(0,0,0,0.55)]">
                    {isAr ? 'استمتع بالأعياد' : 'Enjoy the holidays'}
                  </p>

                  <p className="mt-3 max-w-md text-sm sm:text-[15px] text-amber-50/85 leading-relaxed">
                    {isAr
                      ? 'ثيم الكوخ الشتوي مطبق الآن أمامك بخلفية الثلج المتحركة وألوان الفانوس الدافئة عبر ميمور.'
                      : 'Winter Cabin transforms Memuer with warm lantern amber, frosted midnight glass, and gently falling snow.'}
                  </p>

                  {/* Live Applied Theme Preview Card */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.6,
                      delay: 0.22,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="mt-7 w-full max-w-sm rounded-3xl liquid-privacy-card p-4 text-left space-y-2.5"
                    dir={isAr ? 'rtl' : 'ltr'}
                  >
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-amber-200/15">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-7 h-7 rounded-full liquid-privacy-gradient flex items-center justify-center shrink-0">
                          <Sparkles className="w-3.5 h-3.5 text-amber-50" />
                        </span>
                        <span className="text-xs font-bold text-amber-50 truncate">
                          {isAr ? 'معاينة الثيم المطبق' : 'Live Applied Theme'}
                        </span>
                      </div>
                      <span className="text-[12px] font-medium text-amber-200/90 whitespace-nowrap">
                        {isAr ? 'الكوخ الشتوي' : 'Winter Cabin'}
                      </span>
                    </div>

                    <div className="flex justify-start">
                      <div className="px-3.5 py-2 rounded-2xl rounded-bl-sm bg-[#16203a]/85 border border-amber-200/15 text-[13px] text-amber-50/95 max-w-[82%]">
                        {isAr
                          ? 'الشتاء في ميمور يبدو مدهشاً'
                          : 'The snowy cabin glow feels unreal.'}
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <div className="px-3.5 py-2 rounded-2xl rounded-br-sm liquid-privacy-gradient text-[13px] font-medium text-white max-w-[82%]">
                        {isAr
                          ? 'أعياد سعيدة! الثيم جاهز لك.'
                          : 'Happy holidays! All yours to enjoy.'}
                      </div>
                    </div>
                  </motion.div>
                </motion.main>

                {/* Bottom Dark Orange Apply Button */}
                <motion.footer
                  initial={{ opacity: 0, y: 28 }}
                  animate={
                    stage === 'exiting'
                      ? { opacity: 0, y: 36 }
                      : { opacity: 1, y: 0 }
                  }
                  transition={{
                    duration: 0.55,
                    delay: stage === 'exiting' ? 0 : 0.28,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative z-10 shrink-0 px-6 pb-7 sm:pb-10 pb-safe pt-3 flex flex-col items-center gap-3 w-full max-w-md mx-auto"
                >
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleApply}
                    disabled={stage === 'exiting'}
                    className="w-full min-h-[54px] rounded-2xl bg-gradient-to-r from-[#7C2D12] via-[#9A3412] to-[#7C2D12] hover:from-[#9A3412] hover:via-[#C2410C] hover:to-[#9A3412] border border-amber-300/45 text-white text-base font-extrabold tracking-wide shadow-[0_14px_38px_rgba(124,45,18,0.68),inset_0_1px_1px_rgba(254,243,199,0.28)] flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 disabled:opacity-90"
                  >
                    <Check className="w-5 h-5 text-amber-200 shrink-0" />
                    <span>{isAr ? 'تطبيق' : 'Apply'}</span>
                  </motion.button>
                </motion.footer>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
};
