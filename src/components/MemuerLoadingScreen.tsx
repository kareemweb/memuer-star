import React from 'react';
import { Lock } from 'lucide-react';
import { MemuerLogo } from './MemuerLogo';

interface MemuerLoadingScreenProps {
  themeName: string;
  isWinterThemeActive: boolean;
  isAr: boolean;
  isLiteMode?: boolean;
}

interface LoadingPalette {
  canvasBg: string;
  glowA: string;
  glowB: string;
  cardBg: string;
  cardBorder: string;
  emblemBg: string;
  emblemBorder: string;
  ringColor: string;
  trackBg: string;
  barGradient: string;
  accentText: string;
  primaryText: string;
  secondaryText: string;
  wordmarkGrad: string;
}

const SNOW_SPECS = [
  { left: '8%', size: 3, delay: '0s', duration: '9s', drift: '22px', opacity: 0.55 },
  { left: '19%', size: 2, delay: '-3s', duration: '11s', drift: '-16px', opacity: 0.4 },
  { left: '32%', size: 4, delay: '-6s', duration: '10s', drift: '28px', opacity: 0.45 },
  { left: '47%', size: 2.5, delay: '-1.5s', duration: '12s', drift: '-20px', opacity: 0.5 },
  { left: '61%', size: 3.5, delay: '-5s', duration: '9.5s', drift: '18px', opacity: 0.42 },
  { left: '74%', size: 2, delay: '-7.5s', duration: '11.5s', drift: '-24px', opacity: 0.38 },
  { left: '86%', size: 3, delay: '-2s', duration: '10.5s', drift: '15px', opacity: 0.5 },
  { left: '94%', size: 2.5, delay: '-4s', duration: '12.5s', drift: '-18px', opacity: 0.36 },
];

function getPalette(themeName: string, isWinterThemeActive: boolean): LoadingPalette {
  if (isWinterThemeActive) {
    return {
      canvasBg: 'bg-[#070d1c]',
      glowA: 'radial-gradient(circle, rgba(245, 158, 11, 0.22) 0%, rgba(180, 83, 9, 0.08) 42%, transparent 72%)',
      glowB: 'radial-gradient(circle, rgba(220, 38, 38, 0.14) 0%, transparent 70%)',
      cardBg: 'bg-[#0d162a]/85',
      cardBorder: 'border-amber-300/20',
      emblemBg: 'bg-gradient-to-br from-[#1f1622] via-[#131d35] to-[#0a1224]',
      emblemBorder: 'border-amber-300/35',
      ringColor: 'border-amber-400/75',
      trackBg: 'bg-amber-950/50 border-amber-200/15',
      barGradient: 'linear-gradient(90deg, transparent 0%, #D97706 20%, #FBBF24 52%, #FB7185 82%, transparent 100%)',
      accentText: 'text-amber-300',
      primaryText: 'text-[#FEF3C7]',
      secondaryText: 'text-amber-100/65',
      wordmarkGrad: 'linear-gradient(135deg, #FEF3C7 0%, #F59E0B 55%, #FB7185 100%)',
    };
  }

  switch (themeName) {
    case 'forest':
      return {
        canvasBg: 'bg-[#061411]',
        glowA: 'radial-gradient(circle, rgba(16, 185, 129, 0.20) 0%, transparent 70%)',
        glowB: 'radial-gradient(circle, rgba(20, 184, 166, 0.14) 0%, transparent 70%)',
        cardBg: 'bg-[#0b1f1a]/88',
        cardBorder: 'border-emerald-400/20',
        emblemBg: 'bg-[#0f2922]',
        emblemBorder: 'border-emerald-400/35',
        ringColor: 'border-emerald-400/75',
        trackBg: 'bg-emerald-950/55 border-emerald-200/12',
        barGradient: 'linear-gradient(90deg, transparent 0%, #059669 24%, #34D399 54%, #2DD4BF 80%, transparent 100%)',
        accentText: 'text-emerald-300',
        primaryText: 'text-[#ECFDF5]',
        secondaryText: 'text-emerald-100/65',
        wordmarkGrad: 'linear-gradient(135deg, #6EE7B7 0%, #10B981 55%, #2DD4BF 100%)',
      };
    case 'crimson':
      return {
        canvasBg: 'bg-[#130811]',
        glowA: 'radial-gradient(circle, rgba(244, 63, 94, 0.20) 0%, transparent 70%)',
        glowB: 'radial-gradient(circle, rgba(236, 72, 153, 0.14) 0%, transparent 70%)',
        cardBg: 'bg-[#1e0d1a]/88',
        cardBorder: 'border-rose-400/20',
        emblemBg: 'bg-[#2a1222]',
        emblemBorder: 'border-rose-400/35',
        ringColor: 'border-rose-400/75',
        trackBg: 'bg-rose-950/55 border-rose-200/12',
        barGradient: 'linear-gradient(90deg, transparent 0%, #E11D48 24%, #FB7185 54%, #F472B6 80%, transparent 100%)',
        accentText: 'text-rose-300',
        primaryText: 'text-[#FFF1F2]',
        secondaryText: 'text-rose-100/65',
        wordmarkGrad: 'linear-gradient(135deg, #FDA4AF 0%, #F43F5E 55%, #EC4899 100%)',
      };
    case 'luxury':
    case 'egypt':
      return {
        canvasBg: 'bg-[#0b0805]',
        glowA: 'radial-gradient(circle, rgba(245, 158, 11, 0.22) 0%, transparent 70%)',
        glowB: 'radial-gradient(circle, rgba(217, 119, 6, 0.12) 0%, transparent 70%)',
        cardBg: 'bg-[#17110a]/88',
        cardBorder: 'border-amber-400/25',
        emblemBg: 'bg-[#22190e]',
        emblemBorder: 'border-amber-400/40',
        ringColor: 'border-amber-400/80',
        trackBg: 'bg-amber-950/55 border-amber-200/15',
        barGradient: 'linear-gradient(90deg, transparent 0%, #B45309 22%, #FBBF24 52%, #FDE68A 80%, transparent 100%)',
        accentText: 'text-amber-300',
        primaryText: 'text-[#FEF3C7]',
        secondaryText: 'text-amber-100/60',
        wordmarkGrad: 'linear-gradient(135deg, #FEF3C7 0%, #FBBF24 55%, #D97706 100%)',
      };
    case 'vibrant':
      return {
        canvasBg: 'bg-[#0d0818]',
        glowA: 'radial-gradient(circle, rgba(168, 85, 247, 0.22) 0%, transparent 70%)',
        glowB: 'radial-gradient(circle, rgba(236, 72, 153, 0.14) 0%, transparent 70%)',
        cardBg: 'bg-[#170f2b]/88',
        cardBorder: 'border-purple-400/22',
        emblemBg: 'bg-[#21153b]',
        emblemBorder: 'border-purple-400/38',
        ringColor: 'border-purple-400/75',
        trackBg: 'bg-purple-950/55 border-purple-200/12',
        barGradient: 'linear-gradient(90deg, transparent 0%, #7C3AED 24%, #C084FC 54%, #F472B6 80%, transparent 100%)',
        accentText: 'text-purple-300',
        primaryText: 'text-[#FAF5FF]',
        secondaryText: 'text-purple-100/65',
        wordmarkGrad: 'linear-gradient(135deg, #E9D5FF 0%, #A855F7 55%, #EC4899 100%)',
      };
    case 'liquidglass':
      return {
        canvasBg: 'bg-[#ECEEF3]',
        glowA: 'radial-gradient(circle, rgba(14, 165, 233, 0.16) 0%, transparent 70%)',
        glowB: 'radial-gradient(circle, rgba(168, 85, 247, 0.12) 0%, transparent 70%)',
        cardBg: 'bg-white/75',
        cardBorder: 'border-white/80',
        emblemBg: 'bg-white/90',
        emblemBorder: 'border-sky-300/60',
        ringColor: 'border-sky-500/75',
        trackBg: 'bg-slate-900/10 border-slate-900/10',
        barGradient: 'linear-gradient(90deg, transparent 0%, #0EA5E9 25%, #3B82F6 55%, #8B5CF6 82%, transparent 100%)',
        accentText: 'text-sky-600',
        primaryText: 'text-[#111827]',
        secondaryText: 'text-slate-600',
        wordmarkGrad: 'linear-gradient(135deg, #0284C7 0%, #2563EB 52%, #7C3AED 100%)',
      };
    case 'midnight':
    default:
      return {
        canvasBg: 'bg-[#0b1326]',
        glowA: 'radial-gradient(circle, rgba(59, 130, 246, 0.18) 0%, transparent 70%)',
        glowB: 'radial-gradient(circle, rgba(168, 85, 247, 0.14) 0%, transparent 70%)',
        cardBg: 'bg-[#111a30]/88',
        cardBorder: 'border-white/[0.08]',
        emblemBg: 'bg-[#15213d]',
        emblemBorder: 'border-[#5EC8FF]/30',
        ringColor: 'border-[#5EC8FF]/80',
        trackBg: 'bg-[#060e20] border-white/[0.06]',
        barGradient: 'linear-gradient(90deg, transparent 0%, #5EC8FF 24%, #3B82F6 52%, #A855F7 82%, transparent 100%)',
        accentText: 'text-[#5EC8FF]',
        primaryText: 'text-[#dae2fd]',
        secondaryText: 'text-[#94A3B8]',
        wordmarkGrad: 'linear-gradient(135deg, #5EC8FF 0%, #3B82F6 50%, #A855F7 100%)',
      };
  }
}

export const MemuerLoadingScreen: React.FC<MemuerLoadingScreenProps> = ({
  themeName,
  isWinterThemeActive,
  isAr,
  isLiteMode = false,
}) => {
  const palette = getPalette(themeName, isWinterThemeActive);

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`h-dvh w-full flex items-center justify-center relative overflow-hidden font-montserrat ${palette.canvasBg} ${palette.primaryText}`}
    >
      {/* Zero-blur static radial ambient atmosphere */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[520px]"
          style={{ background: palette.glowA }}
        />
        <div
          className="absolute -bottom-36 right-[-10%] w-[440px] h-[440px]"
          style={{ background: palette.glowB }}
        />
      </div>

      {/* Gentle compositor-only snowfall when Winter Cabin theme is active */}
      {isWinterThemeActive && !isLiteMode && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {SNOW_SPECS.map((flake, i) => (
            <span
              key={i}
              className="wc-screen-snowflake absolute top-0 rounded-full bg-amber-50"
              style={
                {
                  left: flake.left,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  animationDelay: flake.delay,
                  animationDuration: flake.duration,
                  '--snow-drift': flake.drift,
                  '--snow-opacity': flake.opacity,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Centered Elevated Loading Emblem & Progress */}
      <div
        className={`relative z-10 flex flex-col items-center gap-6 px-8 py-9 rounded-[32px] border max-w-[300px] w-full mx-5 text-center shadow-[0_24px_60px_rgba(0,0,0,0.38)] ${palette.cardBg} ${palette.cardBorder}`}
      >
        {/* Emblem + Smooth Orbital Ring */}
        <div className="relative flex items-center justify-center w-[92px] h-[92px]">
          {/* Subtle static track ring */}
          <div className={`absolute inset-0 rounded-full border ${palette.cardBorder}`} />

          {/* Smooth orbital arc */}
          {!isLiteMode && (
            <div
              className={`lp-loading-orbit absolute inset-0 rounded-full border-2 border-transparent border-t-current ${palette.accentText}`}
            />
          )}

          {/* Core emblem container */}
          <div
            className={`relative z-10 w-[68px] h-[68px] rounded-[22px] border flex items-center justify-center shadow-lg ${
              !isLiteMode ? 'lp-loading-breathe' : ''
            } ${palette.emblemBg} ${palette.emblemBorder}`}
          >
            <MemuerLogo variant="favicon" theme={themeName} size={36} className="select-none" />
          </div>
        </div>

        {/* Wordmark + Status */}
        <div className="space-y-1.5 w-full">
          <h1 className="text-[24px] font-extrabold tracking-tight leading-none" dir="ltr">
            <span className={palette.primaryText}>Memue</span>
            <span
              style={{
                background: palette.wordmarkGrad,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              r
            </span>
          </h1>
          <p className={`text-[12px] font-medium ${palette.secondaryText}`}>
            {isAr
              ? isLiteMode
                ? 'جاري تشغيل الوضع السريع...'
                : 'جاري تأمين الخزنة المشفرة...'
              : isLiteMode
              ? 'Starting fast mode...'
              : 'Securing your encrypted vault...'}
          </p>
        </div>

        {/* Smooth Indeterminate Shimmer Progress Bar */}
        <div className="w-full space-y-3">
          <div className={`relative w-full h-1.5 rounded-full overflow-hidden border ${palette.trackBg}`}>
            <div
              className="lp-loading-sweep absolute inset-y-0 left-0 w-[62%] rounded-full"
              style={{ background: palette.barGradient }}
            />
          </div>

          <div className={`flex items-center justify-center gap-1.5 text-[10.5px] font-semibold tracking-wide ${palette.secondaryText}`}>
            <Lock className={`w-3 h-3 ${palette.accentText}`} />
            <span>{isAr ? 'تشفير تام من طرف لطرف' : 'End-to-End Encrypted'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
