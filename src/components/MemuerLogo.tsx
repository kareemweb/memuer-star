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

export const MEMUER_FAVICON_SRC = '/assets/aistudio/file_000000003e6081f48cde17d0abdb9fd9_17a1638b.png';
export const MEMUER_DARK_ICON_SRC = '/assets/aistudio/file_000000003e6081f48cde17d0abdb9fd9_17a1638b.png';
export const MEMUER_LIGHT_ICON_SRC = '/assets/aistudio/file_0000000059a481f49322eaa4eb683d71_c134677c.png';

export function getLogoThemeFilter(theme?: string, glow = false): string {
  if (!theme || theme === 'memuermagic') {
    return 'none';
  }

  switch (theme) {
    case 'midnight':
      return glow
        ? 'hue-rotate(-18deg) saturate(1.4) drop-shadow(0 0 12px rgba(56, 189, 248, 0.4))'
        : 'hue-rotate(-18deg) saturate(1.4)';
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
    case 'liquidglass':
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
    return isLight ? MEMUER_LIGHT_ICON_SRC : MEMUER_DARK_ICON_SRC;
  };

  const themeFilter = getLogoThemeFilter(theme, glow);

  const combinedStyle: React.CSSProperties = {
    width: pixelSize,
    height: pixelSize,
    filter: themeFilter !== 'none' ? themeFilter : undefined,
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
