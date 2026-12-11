import React, { useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  Sparkles,
  CheckCheck,
  SlidersHorizontal,
  Eye,
  Lock,
  Phone,
  Video,
  RotateCcw,
  Palette,
  Crop,
} from 'lucide-react';
import { BannerCustomization, LimitedDropsConfig, UserProfile } from '../types';
import {
  BANNER_ACCENT_OPTIONS,
  BANNER_DIM_OPTIONS,
  BANNER_LOOK_OPTIONS,
  BANNER_NAME_COLOR_PRESETS,
  resolveBannerAppearance,
  sanitizeHexColor,
} from '../lib/bannerAppearance';
import { DropBanner } from './DropBanner';

interface BannerCustomizerStudioProps {
  currentUser: UserProfile | null;
  limitedDrops?: LimitedDropsConfig | null;
  isAr: boolean;
  uploadingBanner?: boolean;
  onHandleBannerPhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCropCurrentBanner?: () => void;
  onRemoveBannerPhoto: () => Promise<void>;
  onUpdateCustomization: (patch: BannerCustomization) => Promise<void>;
  onResetCustomization: () => Promise<void>;
}

const MiniSwitch: React.FC<{ checked: boolean; onToggle: () => void; label: string }> = ({
  checked,
  onToggle,
  label,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onToggle}
    className={`relative w-10 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
      checked ? 'bg-[#3B82F6]' : 'bg-[#1E293B] border border-white/10'
    }`}
  >
    <span
      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-4' : 'translate-x-0'
      }`}
    />
  </button>
);

export const BannerCustomizerStudio: React.FC<BannerCustomizerStudioProps> = ({
  currentUser,
  limitedDrops,
  isAr,
  uploadingBanner = false,
  onHandleBannerPhotoChange,
  onCropCurrentBanner,
  onRemoveBannerPhoto,
  onUpdateCustomization,
  onResetCustomization,
}) => {
  const [previewSurface, setPreviewSurface] = useState<'chats' | 'profile' | 'header'>('chats');
  const savedFocusY =
    typeof currentUser?.preferences?.bannerCustomization?.focusY === 'number'
      ? currentUser.preferences.bannerCustomization.focusY
      : 50;
  const savedNameColor =
    sanitizeHexColor(currentUser?.preferences?.bannerCustomization?.nameColor) ||
    sanitizeHexColor(limitedDrops?.defaultBannerNameColor) ||
    '#FFFFFF';

  const [draftFocusY, setDraftFocusY] = useState<number | null>(null);
  const [draftNameColor, setDraftNameColor] = useState<string | null>(null);
  const colorCommitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (colorCommitTimerRef.current) window.clearTimeout(colorCommitTimerRef.current);
    };
  }, []);

  const effectiveFocusY = draftFocusY !== null ? draftFocusY : savedFocusY;
  const effectiveNameColor = draftNameColor || savedNameColor;

  const resolved = resolveBannerAppearance(currentUser, limitedDrops, {
    ...(currentUser?.preferences?.bannerCustomization || {}),
    focusY: effectiveFocusY,
    nameColor: effectiveNameColor,
  });
  const bannerTitle = limitedDrops?.bannerTitle || 'Winter Cabin';
  const bannerSubtitle = limitedDrops?.bannerSubtitle;
  const displayName = currentUser?.displayName || 'Memuer User';
  const avatarSrc =
    currentUser?.photoURL ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.uid || 'user'}`;
  const bannerPhoto = currentUser?.bannerURL || '';

  return (
    <div className="space-y-4 pt-1">
      {/* Preview Switcher Tabs */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
            {isAr ? 'معاينة المظهر ومكان الظهور' : 'Live Preview'}
          </span>
          <div className="flex items-center gap-1 bg-[#0b1326] border border-white/[0.08] rounded-full p-0.5">
            {(
              [
                { id: 'chats', label: isAr ? 'زر المحادثة' : 'Contact Row' },
                { id: 'profile', label: isAr ? 'الملف' : 'Profile' },
                { id: 'header', label: isAr ? 'الشريط' : 'Header' },
              ] as const
            ).map((tab) => {
              const active = previewSurface === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPreviewSurface(tab.id)}
                  className={`px-2.5 h-6 rounded-full text-[10px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'liquid-privacy-gradient text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Preview Surface */}
        {previewSurface === 'chats' && (
          <div
            className={`relative overflow-hidden flex items-center gap-3 px-3.5 py-3 rounded-[18px] border transition-all ${
              bannerPhoto ? 'min-h-[74px]' : ''
            } ${
              bannerPhoto || !resolved.showInChats
                ? `bg-[#090e1c] ${resolved.showInChats ? resolved.borderClass : 'border-white/[0.06]'}`
                : `bg-gradient-to-r from-[#131b2e]/95 via-[#2a1a18]/70 to-[#131b2e]/95 ${resolved.borderClass}`
            }`}
          >
            {resolved.showInChats && bannerPhoto && (
              <>
                <img
                  src={bannerPhoto}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  style={{ objectPosition: resolved.objectPosition }}
                  className={resolved.photoCoverClass}
                />
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 pointer-events-none transition-all ${resolved.overlayClass}`}
                />
              </>
            )}

            <img
              src={avatarSrc}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="relative z-10 w-11 h-11 rounded-full object-cover border-2 border-white/30 shrink-0 shadow-md"
            />
            <div className="relative z-10 flex-1 min-w-0 drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    dir="auto"
                    style={resolved.showInChats ? { color: resolved.nameColor } : undefined}
                    className="text-[14px] font-semibold text-white truncate"
                  >
                    {displayName}
                  </span>
                </div>
                <span className="text-[10px] font-medium text-[#e2e8f0] shrink-0">Now</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-[#e2e8f0] truncate">
                  {!resolved.showInChats
                    ? isAr
                      ? 'مخفي في قائمة المحادثات'
                      : 'Hidden in Chats contact list'
                    : bannerPhoto
                    ? isAr
                      ? 'مظهر مخصص مفعل'
                      : `${BANNER_LOOK_OPTIONS.find((o) => o.id === resolved.look)?.label || 'Custom'} look active`
                    : isAr
                    ? 'ارفع صورة لتظهر داخل زر المحادثة'
                    : 'Upload a photo to show inside this button'}
                </span>
                <CheckCheck className="w-4 h-4 text-[#FDE68A] shrink-0" />
              </div>
            </div>
          </div>
        )}

        {previewSurface === 'profile' && (
          resolved.showInProfile ? (
            <DropBanner
              variant="profile"
              title={bannerTitle}
              subtitle={bannerSubtitle}
              bannerImageUrl={bannerPhoto}
              appearance={resolved}
              displayName={displayName}
              avatarSrc={avatarSrc}
              isOnline={Boolean(currentUser?.isOnline)}
              isEarlyAccess={!limitedDrops?.bannerDropPublic}
              isAr={isAr}
            />
          ) : (
            <div className="rounded-[20px] p-4 border border-white/[0.08] bg-[#131b2e]/90 flex items-center gap-3">
              <img
                src={avatarSrc}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{displayName}</p>
                <p className="text-xs text-[#94A3B8]">
                  {isAr ? 'البنر مخفي في بطاقة الملف الشخصي' : 'Banner hidden on Profile card'}
                </p>
              </div>
            </div>
          )
        )}

        {previewSurface === 'header' && (
          <div className="relative overflow-hidden rounded-[18px] border border-white/[0.08] bg-[#0b1326] px-3.5 py-2.5 flex items-center justify-between gap-2">
            {resolved.showInHeader && bannerPhoto && (
              <>
                <img
                  src={bannerPhoto}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  style={{ objectPosition: resolved.objectPosition }}
                  className={resolved.photoCoverClass}
                />
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 pointer-events-none ${resolved.overlayClass}`}
                />
              </>
            )}
            <div className="relative z-10 flex items-center gap-2.5 min-w-0">
              <img
                src={avatarSrc}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-white/25 shrink-0"
              />
              <div className="min-w-0 drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <p
                    style={resolved.showInHeader ? { color: resolved.nameColor } : undefined}
                    className="text-sm font-bold text-white truncate"
                  >
                    {displayName}
                  </p>
                  {resolved.showInHeader && resolved.showBadge && (
                    <DropBanner
                      variant="chat-header"
                      title={bannerTitle}
                      subtitle={bannerSubtitle}
                      isEarlyAccess={!limitedDrops?.bannerDropPublic}
                      isAr={isAr}
                    />
                  )}
                </div>
                <p className="text-[10px] text-[#5EC8FF] flex items-center gap-1 truncate">
                  <Lock className="w-2.5 h-2.5 shrink-0" />
                  <span>
                    {resolved.showInHeader
                      ? 'E2E Encrypted · Online'
                      : isAr
                      ? 'البنر مخفي في شريط المحادثة'
                      : 'Banner hidden in chat header'}
                  </span>
                </p>
              </div>
            </div>
            <div className="relative z-10 flex items-center gap-1 text-[#94A3B8] shrink-0">
              <span className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center">
                <Phone className="w-3.5 h-3.5" />
              </span>
              <span className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center">
                <Video className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Upload / Remove Photo Action Row */}
      <div className="flex items-center gap-2">
        <label className="flex-1 h-10 px-4 rounded-full liquid-privacy-gradient text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md hover:brightness-110 transition-all">
          <ImagePlus className="w-4 h-4 shrink-0" />
          <span>
            {uploadingBanner
              ? isAr
                ? 'جاري رفع صورة البنر...'
                : 'Uploading Banner...'
              : bannerPhoto
              ? isAr
                ? 'تغيير صورة البنر'
                : 'Change Banner Photo'
              : isAr
              ? 'رفع صورة البنر'
              : 'Upload Banner Photo'}
          </span>
          <input
            type="file"
            accept="image/*"
            disabled={uploadingBanner}
            onChange={onHandleBannerPhotoChange}
            className="hidden"
          />
        </label>

        {bannerPhoto && onCropCurrentBanner && (
          <button
            type="button"
            disabled={uploadingBanner}
            onClick={onCropCurrentBanner}
            className="h-10 px-3.5 rounded-full bg-[#171f33] border border-white/15 text-xs font-semibold text-white hover:bg-white/10 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Crop className="w-3.5 h-3.5 text-[#FE2C55]" />
            <span>{isAr ? 'قص' : 'Crop'}</span>
          </button>
        )}

        {bannerPhoto && (
          <button
            type="button"
            disabled={uploadingBanner}
            onClick={onRemoveBannerPhoto}
            className="h-10 px-3.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer disabled:opacity-50"
          >
            {isAr ? 'إزالة' : 'Remove'}
          </button>
        )}
      </div>

      {/* Section A: Customize Banner Look */}
      <div className="p-3 rounded-2xl bg-[#0b1326]/75 border border-white/[0.06] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#FDE68A] flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{isAr ? 'تخصيص مظهر البنر' : 'Customize Banner Look'}</span>
          </span>
          <button
            type="button"
            onClick={onResetCustomization}
            className="text-[10px] font-semibold text-[#94A3B8] hover:text-white flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{isAr ? 'إعادة ضبط' : 'Reset'}</span>
          </button>
        </div>

        {/* Look Style Presets */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-[#c2c6d6]">
            {isAr ? 'نمط المظهر' : 'Visual Style'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {BANNER_LOOK_OPTIONS.map((opt) => {
              const active = resolved.look === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateCustomization({ look: opt.id })}
                  className={`h-11 px-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                    active
                      ? 'border-[#5EC8FF] bg-[#172442] text-white shadow-[0_0_12px_rgba(94,200,255,0.2)]'
                      : 'border-white/[0.07] bg-[#131b2e]/85 text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-md bg-gradient-to-br ${opt.swatch} border border-white/25 shrink-0`}
                  />
                  <span className="text-[11px] font-semibold truncate">
                    {isAr ? opt.arLabel : opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Vertical Crop / Framing Slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#c2c6d6]">
              {isAr ? 'موضع الصورة داخل الإطار' : 'Photo Framing (Crop Position)'}
            </span>
            <div className="flex items-center gap-1">
              {[
                { label: isAr ? 'أعلى' : 'Top', val: 15 },
                { label: isAr ? 'وسط' : 'Center', val: 50 },
                { label: isAr ? 'أسفل' : 'Bottom', val: 85 },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => {
                    setDraftFocusY(null);
                    onUpdateCustomization({ focusY: preset.val });
                  }}
                  className={`px-2 h-6 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                    Math.abs(resolved.focusY - preset.val) <= 8
                      ? 'bg-[#3B82F6]/25 text-[#5EC8FF] border border-[#5EC8FF]/40'
                      : 'bg-white/5 text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={resolved.focusY}
              aria-label={isAr ? 'ضبط موضع الصورة العمودي' : 'Banner vertical crop position'}
              onChange={(e) => setDraftFocusY(Number(e.target.value))}
              onPointerUp={() => {
                if (draftFocusY !== null && draftFocusY !== savedFocusY) {
                  const next = draftFocusY;
                  setDraftFocusY(null);
                  onUpdateCustomization({ focusY: next });
                } else {
                  setDraftFocusY(null);
                }
              }}
              onKeyUp={() => {
                if (draftFocusY !== null && draftFocusY !== savedFocusY) {
                  const next = draftFocusY;
                  setDraftFocusY(null);
                  onUpdateCustomization({ focusY: next });
                }
              }}
              className="flex-1 accent-[#5EC8FF] cursor-pointer h-1.5"
            />
            <span className="text-[11px] font-mono text-[#94A3B8] w-9 text-right tabular-nums">
              {resolved.focusY}%
            </span>
          </div>
        </div>

        {/* Brightness / Contrast + Border Accent */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-[#c2c6d6]">
              {isAr ? 'وضوح الصورة والتباين' : 'Overlay Contrast'}
            </p>
            <div className="grid grid-cols-3 gap-1.5 bg-[#131b2e] p-1 rounded-xl border border-white/[0.06]">
              {BANNER_DIM_OPTIONS.map((opt) => {
                const active = resolved.dim === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateCustomization({ dim: opt.id })}
                    className={`h-8 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'liquid-privacy-gradient text-white shadow-sm'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {isAr ? opt.arLabel : opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-[#c2c6d6]">
              {isAr ? 'إطار البنر' : 'Border Accent'}
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {BANNER_ACCENT_OPTIONS.map((opt) => {
                const active = resolved.accent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateCustomization({ accent: opt.id })}
                    className={`h-10 px-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                      active
                        ? 'border-[#5EC8FF] bg-[#172442] text-white'
                        : 'border-white/[0.07] bg-[#131b2e] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${opt.dotColor}`} />
                    <span className="text-[9.5px] font-semibold truncate max-w-full">
                      {isAr ? opt.arLabel : opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Name Font Color Picker */}
        <div className="space-y-2 pt-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#c2c6d6] flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[#5EC8FF]" />
              <span>{isAr ? 'لون خط الاسم' : 'Name Font Color'}</span>
            </span>
            <span
              style={{ color: resolved.nameColor }}
              className="text-[11px] font-mono font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
            >
              {resolved.nameColor}
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {BANNER_NAME_COLOR_PRESETS.map((preset) => {
              const active = resolved.nameColor.toUpperCase() === preset.id.toUpperCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={isAr ? preset.arLabel : preset.label}
                  aria-label={isAr ? preset.arLabel : preset.label}
                  onClick={() => {
                    if (colorCommitTimerRef.current) window.clearTimeout(colorCommitTimerRef.current);
                    setDraftNameColor(null);
                    onUpdateCustomization({ nameColor: preset.id });
                  }}
                  className={`w-8 h-8 rounded-full border-2 transition-transform active:scale-90 cursor-pointer flex items-center justify-center ${
                    active
                      ? 'border-white scale-110 shadow-[0_0_12px_rgba(255,255,255,0.35)]'
                      : 'border-white/20 hover:border-white/60'
                  }`}
                  style={{ backgroundColor: preset.id }}
                />
              );
            })}

            <label
              title={isAr ? 'اختيار أي لون مخصص' : 'Pick any custom font color'}
              className="h-8 px-3 rounded-full bg-[#131b2e] border border-white/15 hover:border-[#5EC8FF]/60 flex items-center gap-1.5 text-[11px] font-semibold text-[#dae2fd] cursor-pointer"
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0"
                style={{ backgroundColor: resolved.nameColor }}
              />
              <span>{isAr ? 'لون مخصص' : 'Custom'}</span>
              <input
                type="color"
                value={resolved.nameColor}
                aria-label={isAr ? 'لون خط الاسم المخصص' : 'Custom name font color'}
                onChange={(e) => {
                  const next = sanitizeHexColor(e.target.value);
                  if (!next) return;
                  setDraftNameColor(next);
                  if (colorCommitTimerRef.current) window.clearTimeout(colorCommitTimerRef.current);
                  colorCommitTimerRef.current = window.setTimeout(() => {
                    onUpdateCustomization({ nameColor: next });
                    setDraftNameColor(null);
                  }, 450);
                }}
                onBlur={() => {
                  if (colorCommitTimerRef.current) window.clearTimeout(colorCommitTimerRef.current);
                  if (draftNameColor && draftNameColor !== savedNameColor) {
                    const commitVal = draftNameColor;
                    setDraftNameColor(null);
                    onUpdateCustomization({ nameColor: commitVal });
                  }
                }}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Section B: Where & How It Shows */}
      <div className="p-3 rounded-2xl bg-[#0b1326]/75 border border-white/[0.06] space-y-2.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5EC8FF] flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5" />
          <span>{isAr ? 'أماكن وطريقة الظهور' : 'How & Where It Shows'}</span>
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {[
            {
              key: 'showInChats' as const,
              value: resolved.showInChats,
              title: isAr ? 'زر المحادثة وجهات الاتصال' : 'Contact Row Button',
              desc: isAr ? 'يظهر في قائمة المحادثات والبحث' : 'Show in Chats & Find People rows',
            },
            {
              key: 'showInProfile' as const,
              value: resolved.showInProfile,
              title: isAr ? 'بطاقة الملف الشخصي' : 'Profile Banner Card',
              desc: isAr ? 'يظهر في ملفك ومعلومات جهة الاتصال' : 'Show on Profile & Contact Info',
            },
            {
              key: 'showInHeader' as const,
              value: resolved.showInHeader,
              title: isAr ? 'شريط رأس المحادثة' : 'Chat Thread Header',
              desc: isAr ? 'يظهر أعلى نافذة الدردشة' : 'Wrap top bar inside direct chats',
            },
            {
              key: 'showInCalls' as const,
              value: resolved.showInCalls,
              title: isAr ? 'شاشة الاتصال الصوتي' : 'Calling Screen Backdrop',
              desc: isAr ? 'يظهر خلف الصورة أثناء الرنين والمكالمة' : 'Show during voice & ringing calls',
            },
            {
              key: 'showBadge' as const,
              value: resolved.showBadge,
              title: isAr ? 'شارة اسم الإصدار' : 'Drop Title Badge',
              desc: isAr ? 'إظهار شارة الإصدار في الملف والرأس والمكالمة' : 'Show drop tag in Profile, Header & Calls',
            },
          ].map((item) => (
            <div
              key={item.key}
              className="p-2.5 rounded-xl bg-[#131b2e]/90 border border-white/[0.05] flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#dae2fd] truncate">{item.title}</p>
                <p className="text-[10px] text-[#94A3B8] truncate">{item.desc}</p>
              </div>
              <MiniSwitch
                checked={item.value}
                label={item.title}
                onToggle={() => onUpdateCustomization({ [item.key]: !item.value })}
              />
            </div>
          ))}
        </div>
      </div>

      <p className="text-[10.5px] text-[#94A3B8] flex items-center gap-1.5 px-1">
        <Sparkles className="w-3 h-3 text-[#FBBF24] shrink-0" />
        <span>
          {isAr
            ? 'جميع التغييرات تحفظ تلقائياً وتظهر لجهات اتصالك فوراً.'
            : 'Changes save automatically and update live for your contacts.'}
        </span>
      </p>
    </div>
  );
};
