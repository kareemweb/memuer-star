import React from 'react';
import { Snowflake, Sparkles } from 'lucide-react';
import { ResolvedBannerAppearance } from '../lib/bannerAppearance';

interface DropBannerProps {
  variant: 'profile' | 'chat-header' | 'chat-row';
  title?: string;
  subtitle?: string;
  bannerImageUrl?: string;
  appearance?: ResolvedBannerAppearance;
  isAr?: boolean;
  displayName?: string;
  avatarSrc?: string;
  isOnline?: boolean;
  isEarlyAccess?: boolean;
  className?: string;
}

export const DropBanner: React.FC<DropBannerProps> = ({
  variant,
  title = 'Winter Cabin',
  subtitle,
  bannerImageUrl,
  appearance,
  isAr = false,
  displayName,
  avatarSrc,
  isOnline = false,
  isEarlyAccess = true,
  className = '',
}) => {
  const resolvedSubtitle =
    subtitle || (isEarlyAccess ? (isAr ? 'وصول مبكر' : 'Early Drop') : isAr ? 'إصدار محدود' : 'Limited Drop');

  if (variant === 'chat-row') {
    return (
      <span
        title={`${title} · ${resolvedSubtitle}`}
        className={`wc-drop-banner-chip inline-flex items-center gap-1 h-[18px] px-1.5 rounded-md text-[9.5px] font-bold tracking-wide text-[#FDE68A] shrink-0 whitespace-nowrap select-none ${className}`}
      >
        <Snowflake className="w-2.5 h-2.5 text-[#FBBF24] shrink-0" />
        <span className="truncate max-w-[78px]">{title}</span>
      </span>
    );
  }

  if (variant === 'chat-header') {
    return (
      <span
        title={`${title} · ${resolvedSubtitle}`}
        className={`wc-drop-banner-chip inline-flex items-center gap-1 h-5 px-2 rounded-md text-[10px] font-bold tracking-wide text-[#FDE68A] shrink-0 whitespace-nowrap select-none ${className}`}
      >
        <Snowflake className="w-3 h-3 text-[#FBBF24] shrink-0" />
        <span>{title}</span>
      </span>
    );
  }

  const hasPhoto = Boolean(bannerImageUrl && bannerImageUrl.trim().length > 0);
  const borderCls = appearance ? appearance.borderClass : 'border-[#FDE68A]/30';
  const overlayCls = appearance
    ? appearance.overlayClass
    : 'bg-gradient-to-r from-[#060b18]/50 via-[#080f22]/32 to-[#080f22]/18';
  const photoCoverCls = appearance
    ? appearance.photoCoverClass
    : 'absolute -inset-px !w-[calc(100%+2px)] !h-[calc(100%+2px)] min-w-full min-h-full max-w-none object-cover pointer-events-none select-none';
  const objPos = appearance ? appearance.objectPosition : '50% 50%';
  const showBadge = appearance ? appearance.showBadge : true;
  const nameColor = appearance?.nameColor || '#FFFBEB';

  // 'profile' variant — custom uploaded cover banner card with Winter Cabin fallback
  return (
    <div
      className={`wc-drop-banner-card relative overflow-hidden rounded-[22px] p-4 border shadow-[0_14px_34px_rgba(0,0,0,0.45)] ${borderCls} ${
        hasPhoto ? 'min-h-[96px]' : ''
      } ${className}`}
    >
      {hasPhoto ? (
        <>
          <img
            src={bannerImageUrl}
            alt={displayName ? `${displayName} banner` : title}
            referrerPolicy="no-referrer"
            style={{ objectPosition: objPos }}
            className={photoCoverCls}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${overlayCls}`}
          />
        </>
      ) : (
        <>
          {/* Subtle animated winter frost shimmer & lantern bokeh */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-8 w-40 h-40 rounded-full bg-amber-400/20 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-8 w-36 h-36 rounded-full bg-rose-500/18 blur-2xl"
          />
          <div aria-hidden="true" className="wc-banner-shimmer pointer-events-none absolute inset-0 opacity-45" />
        </>
      )}

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          {avatarSrc && (
            <div className="relative shrink-0">
              <div className="w-14 h-14 rounded-full p-[2.5px] bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#DC2626] shadow-[0_0_20px_rgba(245,158,11,0.35)]">
                <img
                  src={avatarSrc}
                  alt={displayName || title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover bg-[#0b1326]"
                />
              </div>
              {isOnline && (
                <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#10B981] border-2 border-[#0b1326]" />
              )}
            </div>
          )}

          <div className="min-w-0 space-y-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]">
            {displayName && (
              <p
                dir="auto"
                style={{ color: nameColor }}
                className="text-base font-extrabold text-[#FFFBEB] truncate"
              >
                {displayName}
              </p>
            )}
            {showBadge && (
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#FDE68A] truncate">
                <Snowflake className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
                <span className="truncate">{title}</span>
                <span className="text-[#FDE68A]/50">·</span>
                <span className="text-[#FED7AA] font-semibold truncate">{resolvedSubtitle}</span>
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 w-9 h-9 rounded-xl bg-black/35 backdrop-blur-sm border border-[#FDE68A]/35 flex items-center justify-center text-[#FDE68A]">
          <Sparkles className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
};
