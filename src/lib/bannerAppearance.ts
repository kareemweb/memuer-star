import {
  BannerBorderAccent,
  BannerCustomization,
  BannerLookStyle,
  BannerOverlayStrength,
  LimitedDropsConfig,
  UserProfile,
} from '../types';
import { isUserDropBannerActive } from './limitedDrops';

export interface ResolvedBannerAppearance {
  look: BannerLookStyle;
  dim: BannerOverlayStrength;
  accent: BannerBorderAccent;
  nameColor: string;
  focusY: number;
  showBadge: boolean;
  showInChats: boolean;
  showInProfile: boolean;
  showInHeader: boolean;
  showInCalls: boolean;
  objectPosition: string;
  borderClass: string;
  activeBorderClass: string;
  overlayClass: string;
  imageClass: string;
  photoCoverClass: string;
}

export const BANNER_NAME_COLOR_PRESETS: Array<{
  id: string;
  label: string;
  arLabel: string;
}> = [
  { id: '#FFFFFF', label: 'White', arLabel: 'أبيض' },
  { id: '#FDE68A', label: 'Gold', arLabel: 'ذهبي' },
  { id: '#5EC8FF', label: 'Ice Blue', arLabel: 'أزرق ثلجي' },
  { id: '#FB7185', label: 'Rose', arLabel: 'وردي' },
  { id: '#34D399', label: 'Mint', arLabel: 'نعناعي' },
  { id: '#C084FC', label: 'Lavender', arLabel: 'بنفسجي' },
  { id: '#FBBF24', label: 'Amber', arLabel: 'كهرماني' },
  { id: '#FCA5A5', label: 'Coral', arLabel: 'مرجاني' },
];

export function sanitizeHexColor(value?: string | null): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return /^#[0-9A-Fa-f]{6}$/.test(trimmed) ? trimmed.toUpperCase() : null;
}

export const BANNER_LOOK_OPTIONS: Array<{
  id: BannerLookStyle;
  label: string;
  arLabel: string;
  swatch: string;
}> = [
  {
    id: 'cinematic',
    label: 'Cinematic',
    arLabel: 'سينمائي',
    swatch: 'from-[#070d1d] via-[#13203d] to-[#3b4d78]',
  },
  {
    id: 'frost',
    label: 'Frosted',
    arLabel: 'ضبابي ثلجي',
    swatch: 'from-[#0b1b38] via-[#1b3a6b] to-[#5EC8FF]/60',
  },
  {
    id: 'aurora',
    label: 'Golden Glow',
    arLabel: 'وهج ذهبي',
    swatch: 'from-[#231109] via-[#7c3416] to-[#F59E0B]/70',
  },
  {
    id: 'vivid',
    label: 'Vivid',
    arLabel: 'صورة واضحة',
    swatch: 'from-[#080d1a] via-[#262f48] to-[#94a3b8]/45',
  },
];

export const BANNER_DIM_OPTIONS: Array<{
  id: BannerOverlayStrength;
  label: string;
  arLabel: string;
}> = [
  { id: 'light', label: 'Bright', arLabel: 'ساطع' },
  { id: 'balanced', label: 'Balanced', arLabel: 'متوازن' },
  { id: 'deep', label: 'Deep', arLabel: 'داكن' },
];

export const BANNER_ACCENT_OPTIONS: Array<{
  id: BannerBorderAccent;
  label: string;
  arLabel: string;
  dotColor: string;
}> = [
  { id: 'gold', label: 'Gold', arLabel: 'ذهبي', dotColor: 'bg-[#FBBF24]' },
  { id: 'ice', label: 'Ice Blue', arLabel: 'أزرق جليدي', dotColor: 'bg-[#5EC8FF]' },
  { id: 'minimal', label: 'Glass', arLabel: 'زجاجي', dotColor: 'bg-white/60' },
  { id: 'none', label: 'Clean', arLabel: 'بدون إطار', dotColor: 'bg-slate-600' },
];

export function resolveBannerAppearance(
  user?: UserProfile | null,
  limitedDrops?: LimitedDropsConfig | null,
  overrideConfig?: BannerCustomization | null
): ResolvedBannerAppearance {
  const custom = overrideConfig || user?.preferences?.bannerCustomization || {};

  const look: BannerLookStyle = custom.look || limitedDrops?.defaultBannerLook || 'cinematic';
  const dim: BannerOverlayStrength = custom.dim || limitedDrops?.defaultBannerDim || 'balanced';
  const accent: BannerBorderAccent = custom.accent || limitedDrops?.defaultBannerAccent || 'gold';
  const nameColor =
    sanitizeHexColor(custom.nameColor) ||
    sanitizeHexColor(limitedDrops?.defaultBannerNameColor) ||
    '#FFFFFF';
  const focusY =
    typeof custom.focusY === 'number' && Number.isFinite(custom.focusY)
      ? Math.max(0, Math.min(100, Math.round(custom.focusY)))
      : 50;

  const showBadge = custom.showBadge !== false;
  const showInChats = custom.showInChats !== false;
  const showInProfile = custom.showInProfile !== false;
  const showInHeader = custom.showInHeader !== false;
  const showInCalls = custom.showInCalls !== false;

  const borderMap: Record<BannerBorderAccent, string> = {
    gold: 'border-[#FDE68A]/45 shadow-[0_4px_18px_rgba(245,158,11,0.16)] hover:border-[#FDE68A]/75',
    ice: 'border-[#5EC8FF]/50 shadow-[0_4px_18px_rgba(94,200,255,0.18)] hover:border-[#5EC8FF]/80',
    minimal: 'border-white/20 hover:border-white/35',
    none: 'border-transparent hover:border-white/15',
  };

  const activeBorderMap: Record<BannerBorderAccent, string> = {
    gold: 'border-[#FDE68A]/85 ring-1 ring-[#FDE68A]/35 shadow-[0_6px_22px_rgba(245,158,11,0.24)]',
    ice: 'border-[#5EC8FF]/80 ring-1 ring-[#5EC8FF]/35 shadow-[0_6px_22px_rgba(94,200,255,0.24)]',
    minimal: 'border-white/45 ring-1 ring-white/20 shadow-[0_6px_20px_rgba(255,255,255,0.08)]',
    none: 'border-[#5EC8FF]/60 shadow-[0_4px_18px_rgba(94,200,255,0.16)]',
  };

  const overlayMatrix: Record<BannerLookStyle, Record<BannerOverlayStrength, string>> = {
    cinematic: {
      light: 'bg-gradient-to-r from-[#060b18]/36 via-[#080f22]/22 to-[#080f22]/12',
      balanced: 'bg-gradient-to-r from-[#060b18]/54 via-[#080f22]/36 to-[#080f22]/20',
      deep: 'bg-gradient-to-r from-[#050914]/72 via-[#070d1d]/54 to-[#091022]/36',
    },
    frost: {
      light: 'bg-[#09142b]/26 backdrop-blur-[1.5px]',
      balanced: 'bg-[#081226]/42 backdrop-blur-[2.5px]',
      deep: 'bg-[#060e20]/60 backdrop-blur-[4px]',
    },
    aurora: {
      light: 'bg-gradient-to-r from-[#231109]/34 via-[#5c2512]/22 to-[#10182b]/14',
      balanced: 'bg-gradient-to-r from-[#1c0e08]/50 via-[#4a1c10]/34 to-[#0d1526]/22',
      deep: 'bg-gradient-to-r from-[#140906]/68 via-[#3b150d]/50 to-[#0a1020]/36',
    },
    vivid: {
      light: 'bg-[#060b18]/14',
      balanced: 'bg-[#060b18]/28',
      deep: 'bg-[#050914]/46',
    },
  };

  const imageClassMap: Record<BannerLookStyle, string> = {
    cinematic: 'object-cover',
    frost: 'object-cover saturate-[1.1]',
    aurora: 'object-cover contrast-[1.04] saturate-[1.12]',
    vivid: 'object-cover saturate-[1.15] contrast-[1.03]',
  };

  const imgCls = imageClassMap[look];

  return {
    look,
    dim,
    accent,
    nameColor,
    focusY,
    showBadge,
    showInChats,
    showInProfile,
    showInHeader,
    showInCalls,
    objectPosition: `50% ${focusY}%`,
    borderClass: borderMap[accent],
    activeBorderClass: activeBorderMap[accent],
    overlayClass: overlayMatrix[look][dim],
    imageClass: imgCls,
    photoCoverClass: `absolute -inset-px !w-[calc(100%+2px)] !h-[calc(100%+2px)] min-w-full min-h-full max-w-none pointer-events-none select-none ${imgCls}`,
  };
}

export type BannerSurface = 'chats' | 'profile' | 'header' | 'calls';

export function shouldShowBannerOnSurface(
  user?: UserProfile | null,
  limitedDrops?: LimitedDropsConfig | null,
  surface: BannerSurface = 'chats'
): boolean {
  if (!isUserDropBannerActive(user, limitedDrops)) return false;
  const resolved = resolveBannerAppearance(user, limitedDrops);
  switch (surface) {
    case 'chats':
      return resolved.showInChats;
    case 'profile':
      return resolved.showInProfile;
    case 'header':
      return resolved.showInHeader;
    case 'calls':
      return resolved.showInCalls;
    default:
      return true;
  }
}
