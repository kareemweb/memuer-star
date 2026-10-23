import React from 'react';

export interface MemuerLogoProps {
  className?: string;
  size?: number | string;
  variant?: 'favicon' | 'dark' | 'light' | 'full';
  mode?: 'dark' | 'light';
  showText?: boolean;
  showTagline?: boolean;
  theme?: string;
  glow?: boolean;
  style?: React.CSSProperties;
}

export const MEMUER_FAVICON_SRC = '/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png';
export const MEMUER_DARK_ICON_SRC = '/assets/aistudio/file_000000003e6081f48cde17d0abdb9fd9_17a1638b.png';
export const MEMUER_LIGHT_ICON_SRC = '/assets/aistudio/file_0000000059a481f49322eaa4eb683d71_c134677c.png';

export function getLogoThemeFilter(theme?: string, glow = false): string {
  if (!theme || theme === 'memuermagic') {
    return glow 
      ? 'drop-shadow(0 0 12px rgba(94, 200, 255, 0.4))'
      : 'none';
  }

  switch (theme) {
    case 'midnight':
      return glow
        ? 'hue-rotate(-15deg) saturate(1.5) drop-shadow(0 0 12px rgba(56, 189, 248, 0.4))'
        : 'hue-rotate(-15deg) saturate(1.5)';
    case 'liquidglass':
      return glow
        ? 'hue-rotate(-10deg) saturate(1.6) drop-shadow(0 0 12px rgba(6, 182, 212, 0.4))'
        : 'hue-rotate(-10deg) saturate(1.6)';
    case 'forest':
      return glow
        ? 'hue-rotate(75deg) saturate(1.35) drop-shadow(0 0 12px rgba(52, 211, 153, 0.4))'
        : 'hue-rotate(75deg) saturate(1.35)';
    case 'crimson':
      return glow
        ? 'hue-rotate(170deg) saturate(1.45) drop-shadow(0 0 12px rgba(251, 113, 133, 0.4))'
        : 'hue-rotate(170deg) saturate(1.45)';
    case 'luxury':
      return glow
        ? 'sepia(1) saturate(4.5) hue-rotate(5deg) brightness(1.15) drop-shadow(0 0 12px rgba(251, 191, 36, 0.4))'
        : 'sepia(1) saturate(4.5) hue-rotate(5deg) brightness(1.15)';
    case 'egypt':
      return glow
        ? 'sepia(0.9) saturate(3.5) hue-rotate(15deg) brightness(1.1) drop-shadow(0 0 12px rgba(245, 158, 11, 0.4))'
        : 'sepia(0.9) saturate(3.5) hue-rotate(15deg) brightness(1.1)';
    case 'vibrant':
      return glow
        ? 'hue-rotate(45deg) saturate(1.6) drop-shadow(0 0 12px rgba(192, 132, 252, 0.4))'
        : 'hue-rotate(45deg) saturate(1.6)';
    default:
      return 'none';
  }
}

export function MemuerLogo({
  className = '',
  size = 36,
  variant,
  mode,
  showText = false,
  showTagline = false,
  theme,
  glow = false,
  style = {}
}: MemuerLogoProps) {
  const pixelSize = typeof size === 'number' ? `${size}px` : size;
  
  const isLight = mode === 'light' || (mode === undefined && typeof document !== 'undefined' && document.documentElement.classList.contains('light'));

  const getSrc = () => {
    if (variant === 'dark') return MEMUER_DARK_ICON_SRC;
    if (variant === 'light') return MEMUER_LIGHT_ICON_SRC;
    // For app itself across all themes, use the clean transparent logo asset
    return MEMUER_FAVICON_SRC;
  };

  const themeFilter = 'none';

  const combinedStyle: React.CSSProperties = {
    width: pixelSize,
    height: pixelSize,
    ...style
  };

  const logoImg = (
    <img
      src={getSrc()}
      alt="Memuer"
      style={combinedStyle}
      className={`object-contain select-none transition-all duration-300 hover:scale-105 ${className}`}
      draggable={false}
    />
  );

  if (!showText) {
    return logoImg;
  }

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {logoImg}
      <div className="flex flex-col">
        <span className="font-sans font-black tracking-wider text-base leading-none uppercase">
          MEMUER
        </span>
        {showTagline && (
          <span className="font-sans text-[8px] font-semibold tracking-widest text-sky-400/90 uppercase mt-0.5">
            YOUR WORLD. YOUR PRIVACY.
          </span>
        )}
      </div>
    </div>
  );
}

export default MemuerLogo;
