import React, { useMemo, useState } from 'react';
import {
  Snowflake,
  Sparkles,
  Search,
  Lock,
  Globe,
  ShieldCheck,
  Check,
  X,
  AlertTriangle,
  Film,
  Crown,
  Gift
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  BannerBorderAccent,
  BannerLookStyle,
  BannerOverlayStrength,
  LimitedDropsConfig,
  UserProfile,
} from '../types';
import {
  WINTER_CABIN_VIDEO_PATH,
  WINTER_THEME_MAX_USERS,
  isAdminOrOwnerProfile,
} from '../lib/limitedDrops';
import {
  BANNER_ACCENT_OPTIONS,
  BANNER_DIM_OPTIONS,
  BANNER_LOOK_OPTIONS,
  BANNER_NAME_COLOR_PRESETS,
  resolveBannerAppearance,
  sanitizeHexColor,
} from '../lib/bannerAppearance';
import { DropBanner } from './DropBanner';

interface AdminLimitedDropsSectionProps {
  currentUser: UserProfile | null;
  users: UserProfile[];
  limitedDrops?: LimitedDropsConfig | null;
  isHeadOwner: boolean;
  isAr: boolean;
  onPreviewGift?: () => void;
}

export const AdminLimitedDropsSection: React.FC<AdminLimitedDropsSectionProps> = ({
  currentUser,
  users,
  limitedDrops,
  isHeadOwner,
  isAr,
  onPreviewGift,
}) => {
  const [themeSearch, setThemeSearch] = useState('');
  const [bannerSearch, setBannerSearch] = useState('');
  const [bannerTitleDraft, setBannerTitleDraft] = useState(
    limitedDrops?.bannerTitle || 'Winter Cabin'
  );
  const [bannerSubtitleDraft, setBannerSubtitleDraft] = useState(
    limitedDrops?.bannerSubtitle || 'Early Access Drop'
  );
  const [defaultLookDraft, setDefaultLookDraft] = useState<BannerLookStyle>(
    limitedDrops?.defaultBannerLook || 'cinematic'
  );
  const [defaultDimDraft, setDefaultDimDraft] = useState<BannerOverlayStrength>(
    limitedDrops?.defaultBannerDim || 'balanced'
  );
  const [defaultAccentDraft, setDefaultAccentDraft] = useState<BannerBorderAccent>(
    limitedDrops?.defaultBannerAccent || 'gold'
  );
  const [defaultNameColorDraft, setDefaultNameColorDraft] = useState<string>(
    sanitizeHexColor(limitedDrops?.defaultBannerNameColor) || '#FFFFFF'
  );
  const [savingAction, setSavingAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const winterThemeUserIds = useMemo(
    () => (Array.isArray(limitedDrops?.winterThemeUserIds) ? limitedDrops.winterThemeUserIds : []),
    [limitedDrops?.winterThemeUserIds]
  );

  const earlyBannerUserIds = useMemo(
    () => (Array.isArray(limitedDrops?.earlyBannerUserIds) ? limitedDrops.earlyBannerUserIds : []),
    [limitedDrops?.earlyBannerUserIds]
  );

  const isBannerPublic = Boolean(limitedDrops?.bannerDropPublic);

  const showFeedback = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 3200);
  };

  const persistDrops = async (next: LimitedDropsConfig, actionKey: string, successMsg: string) => {
    if (!isHeadOwner) {
      showFeedback(
        'err',
        isAr
          ? 'تعديل الإصدارات المحدودة متاح للمالك الرئيسي فقط.'
          : 'Only the Head Owner can modify Limited Drops.'
      );
      return;
    }
    setSavingAction(actionKey);
    try {
      await setDoc(
        doc(db, 'system', 'config'),
        {
          limitedDrops: {
            winterThemeUserIds,
            earlyBannerUserIds,
            bannerDropPublic: isBannerPublic,
            bannerTitle: limitedDrops?.bannerTitle || 'Winter Cabin',
            bannerSubtitle: limitedDrops?.bannerSubtitle || 'Early Access Drop',
            defaultBannerLook: limitedDrops?.defaultBannerLook || 'cinematic',
            defaultBannerDim: limitedDrops?.defaultBannerDim || 'balanced',
            defaultBannerAccent: limitedDrops?.defaultBannerAccent || 'gold',
            defaultBannerNameColor:
              sanitizeHexColor(limitedDrops?.defaultBannerNameColor) || '#FFFFFF',
            ...next,
            updatedAt: new Date().toISOString(),
            updatedBy: currentUser?.uid || 'headowner',
          },
          updatedAt: new Date().toISOString(),
          updatedBy: currentUser?.uid || 'headowner',
        },
        { merge: true }
      );
      showFeedback('ok', successMsg);
    } catch (err: any) {
      showFeedback('err', err?.message || 'Failed to update Limited Drops');
    } finally {
      setSavingAction(null);
    }
  };

  const handleToggleWinterThemeUser = async (target: UserProfile) => {
    if (isAdminOrOwnerProfile(target)) return;
    const isGranted = winterThemeUserIds.includes(target.uid);
    if (!isGranted && winterThemeUserIds.length >= WINTER_THEME_MAX_USERS) {
      showFeedback(
        'err',
        isAr
          ? `تم الوصول للحد الأقصى (${WINTER_THEME_MAX_USERS} مستخدمين). قم بإلغاء وصول شخص أولاً.`
          : `Limit reached (${WINTER_THEME_MAX_USERS} / ${WINTER_THEME_MAX_USERS} VIP slots used). Revoke an existing slot first.`
      );
      return;
    }

    const updated = isGranted
      ? winterThemeUserIds.filter((id) => id !== target.uid)
      : [...winterThemeUserIds, target.uid];

    await persistDrops(
      { winterThemeUserIds: updated },
      `theme-${target.uid}`,
      isGranted
        ? `Revoked Winter Cabin theme from ${target.displayName}`
        : `Granted Winter Cabin theme to ${target.displayName} (${updated.length}/${WINTER_THEME_MAX_USERS})`
    );
  };

  const handleToggleEarlyBannerUser = async (target: UserProfile) => {
    const isSelected = earlyBannerUserIds.includes(target.uid);
    const updated = isSelected
      ? earlyBannerUserIds.filter((id) => id !== target.uid)
      : [...earlyBannerUserIds, target.uid];

    await persistDrops(
      { earlyBannerUserIds: updated },
      `banner-${target.uid}`,
      isSelected
        ? `Removed ${target.displayName} from Early Banner access`
        : `Granted Early Banner access to ${target.displayName}`
    );
  };

  const handleToggleBannerPublic = async () => {
    const nextPublic = !isBannerPublic;
    await persistDrops(
      { bannerDropPublic: nextPublic },
      'banner-public',
      nextPublic
        ? 'Banner Update is now PUBLIC for all users'
        : 'Banner Update switched back to Private · Early Access Only'
    );
  };

  const handleSaveBannerCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistDrops(
      {
        bannerTitle: bannerTitleDraft.trim() || 'Winter Cabin',
        bannerSubtitle: bannerSubtitleDraft.trim() || 'Early Access Drop',
        defaultBannerLook: defaultLookDraft,
        defaultBannerDim: defaultDimDraft,
        defaultBannerAccent: defaultAccentDraft,
        defaultBannerNameColor: defaultNameColorDraft,
      },
      'banner-copy',
      'Banner Update details & default look saved'
    );
  };

  const adminUsers = useMemo(
    () => users.filter((u) => isAdminOrOwnerProfile(u)),
    [users]
  );

  const filteredThemeUsers = useMemo(() => {
    const q = themeSearch.trim().toLowerCase();
    const list = users.filter((u) => {
      if (!q) return true;
      return (
        (u.displayName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
    return list.sort((a, b) => {
      const aGrant = winterThemeUserIds.includes(a.uid) ? 0 : isAdminOrOwnerProfile(a) ? 1 : 2;
      const bGrant = winterThemeUserIds.includes(b.uid) ? 0 : isAdminOrOwnerProfile(b) ? 1 : 2;
      if (aGrant !== bGrant) return aGrant - bGrant;
      return (a.displayName || '').localeCompare(b.displayName || '');
    });
  }, [users, themeSearch, winterThemeUserIds]);

  const filteredBannerUsers = useMemo(() => {
    const q = bannerSearch.trim().toLowerCase();
    const list = users.filter((u) => {
      if (!q) return true;
      return (
        (u.displayName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
    return list.sort((a, b) => {
      const aGrant = earlyBannerUserIds.includes(a.uid) ? 0 : 1;
      const bGrant = earlyBannerUserIds.includes(b.uid) ? 0 : 1;
      if (aGrant !== bGrant) return aGrant - bGrant;
      return (a.displayName || '').localeCompare(b.displayName || '');
    });
  }, [users, bannerSearch, earlyBannerUserIds]);

  const slotRatio = Math.min(100, (winterThemeUserIds.length / WINTER_THEME_MAX_USERS) * 100);

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-950/35 via-zinc-900/90 to-rose-950/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-red-600 flex items-center justify-center text-white shrink-0 shadow-lg shadow-amber-500/20">
            <Snowflake className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                {isAr ? 'الإصدارات المحدودة (Limited Drops)' : 'Limited Drops Console'}
              </h3>
              <span className="text-[11px] font-bold text-amber-300 tabular-nums">
                {winterThemeUserIds.length} / {WINTER_THEME_MAX_USERS} Theme Slots · {earlyBannerUserIds.length} Banner Testers
              </span>
            </div>
            <p className="text-xs text-zinc-300 mt-0.5">
              {isAr
                ? 'إدارة الثيم الحصري لـ 5 مستخدمين فقط (تلقائي للمشرفين) والتحكم في بنر الملف الشخصي واسم المحادثة قبل النشر العام.'
                : 'Control the 5-recipient Winter Cabin video theme (auto-unlocked for Admins) and manage early access for the unreleased Banner Update.'}
            </p>
          </div>
        </div>

        {!isHeadOwner && (
          <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-semibold text-rose-200 flex items-center gap-2 shrink-0">
            <Lock className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'عرض فقط · صلاحية المالك الرئيسي' : 'View Only · Head Owner Controls'}</span>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
              : 'bg-rose-500/15 border-rose-500/35 text-rose-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'ok' ? <Check className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* DROP 01: WINTER CABIN VIDEO THEME */}
      <section className="rounded-2xl border border-white/10 bg-black/30 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-4 items-start">
          {/* Live Video Preview Card */}
          <div className="relative h-44 lg:h-52 rounded-2xl overflow-hidden border border-amber-400/30 bg-[#070e1e] shadow-xl">
            <video
              src={WINTER_CABIN_VIDEO_PATH}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070e1e]/95 via-[#070e1e]/25 to-transparent" />
            <div className="absolute bottom-3 left-3 right-3 space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300 flex items-center gap-1">
                <Film className="w-3 h-3" />
                <span>Drop 01 · Video Theme</span>
              </p>
              <p className="text-sm font-extrabold text-white">Winter Cabin</p>
              <p className="text-[11px] text-zinc-300">Midnight Frost & Lantern Gold</p>
            </div>
          </div>

          {/* Quota & Controls */}
          <div className="space-y-3.5 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span>{isAr ? 'ثيم الكوخ الشتوي (حد أقصى 5 أشخاص)' : 'Winter Cabin Theme (5-Person VIP Cap)'}</span>
                </h4>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {isAr
                    ? `جميع المشرفين (${adminUsers.length}) يحصلون على الثيم تلقائياً خارج الحد.`
                    : `All ${adminUsers.length} Admin & Owner accounts unlock this theme automatically without consuming VIP slots.`}
                </p>
              </div>
              <div className="text-right shrink-0 flex flex-col items-end gap-2">
                <div>
                  <p className="text-lg font-extrabold text-amber-300 tabular-nums leading-none">
                    {winterThemeUserIds.length} / {WINTER_THEME_MAX_USERS}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mt-1">
                    {isAr ? 'مقاعد VIP مستخدمة' : 'VIP Slots Assigned'}
                  </p>
                </div>
                {onPreviewGift && (
                  <button
                    type="button"
                    onClick={onPreviewGift}
                    className="h-8 px-3 rounded-lg bg-gradient-to-r from-[#9A3412] to-[#EA580C] hover:brightness-110 border border-amber-300/40 text-[11px] font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
                  >
                    <Gift className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'معاينة أنيميشن الهدية' : 'Preview Gift'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quota Meter */}
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 transition-all duration-300"
                style={{ width: `${slotRatio}%` }}
              />
            </div>

            {/* Search Filter */}
            <div className="relative flex items-center bg-zinc-950/90 border border-white/10 rounded-xl h-10 px-3">
              <Search className="w-4 h-4 text-zinc-500 mr-2 shrink-0" />
              <input
                type="text"
                value={themeSearch}
                onChange={(e) => setThemeSearch(e.target.value)}
                placeholder={isAr ? 'ابحث عن مستخدم لمنحه الثيم...' : 'Search users to grant or revoke theme slot...'}
                className="flex-1 bg-transparent text-xs text-white placeholder-zinc-500 focus:outline-none min-w-0"
              />
            </div>

            {/* User Allocation List */}
            <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1.5 pr-1">
              {filteredThemeUsers.map((target) => {
                const isTargetAdmin = isAdminOrOwnerProfile(target);
                const isGranted = winterThemeUserIds.includes(target.uid);
                const isFull = winterThemeUserIds.length >= WINTER_THEME_MAX_USERS;
                const disabled = !isHeadOwner || isTargetAdmin || savingAction === `theme-${target.uid}` || (!isGranted && isFull);

                return (
                  <div
                    key={`theme-${target.uid}`}
                    className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border ${
                      isGranted || isTargetAdmin
                        ? 'bg-amber-500/10 border-amber-400/30'
                        : 'bg-zinc-950/60 border-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={target.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${target.uid}`}
                        alt={target.displayName}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{target.displayName}</p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {target.email || target.uid.slice(0, 12)}
                        </p>
                      </div>
                    </div>

                    {isTargetAdmin ? (
                      <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1 shrink-0 whitespace-nowrap">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{isAr ? 'مشرف · تلقائي' : 'Admin · Auto'}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleToggleWinterThemeUser(target)}
                        className={`h-8 px-3 rounded-lg text-xs font-bold transition-all shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          isGranted
                            ? 'bg-rose-500/20 border border-rose-500/40 text-rose-200 hover:bg-rose-500/30'
                            : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        }`}
                      >
                        {isGranted
                          ? isAr
                            ? 'إلغاء المنح'
                            : 'Revoke'
                          : isAr
                          ? 'منح الثيم'
                          : 'Grant Theme'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* DROP 02: BANNER UPDATE (UNRELEASED PROFILE & CHAT NAME BANNER) */}
      <section className="rounded-2xl border border-white/10 bg-black/30 p-4 sm:p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <h4 className="text-sm font-bold text-white">
                {isAr ? 'تحديث البنر (ملف شخصي واسم المحادثة)' : 'Drop 02 · Banner Update (Profile & Chat Name)'}
              </h4>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              {isAr
                ? 'غير متاح للعامة حالياً. يتيح للمستخدمين المختارين رفع صورة مخصصة تظهر داخل زر جهة الاتصال في المحادثات وفي بطاقة الملف الشخصي.'
                : 'Not public yet. Handpicked early testers can upload a custom photo displayed directly inside their Chats contact button and profile card.'}
            </p>
          </div>

          <button
            type="button"
            disabled={!isHeadOwner || savingAction === 'banner-public'}
            onClick={handleToggleBannerPublic}
            className={`h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-50 transition-colors ${
              isBannerPublic
                ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                : 'bg-zinc-900 border border-amber-400/40 text-amber-200 hover:bg-zinc-800'
            }`}
          >
            {isBannerPublic ? <Globe className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            <span>
              {isBannerPublic
                ? isAr
                  ? 'الحالة: منشور للجميع'
                  : 'Status: Publicly Released'
                : isAr
                ? 'الحالة: خاص · وصول مبكر فقط'
                : 'Status: Private · Early Testers Only'}
            </span>
          </button>
        </div>

        {/* Live Previews + Copy & Default Look Form */}
        {(() => {
          const previewAppearance = resolveBannerAppearance(
            currentUser,
            {
              ...limitedDrops,
              defaultBannerLook: defaultLookDraft,
              defaultBannerDim: defaultDimDraft,
              defaultBannerAccent: defaultAccentDraft,
              defaultBannerNameColor: defaultNameColorDraft,
            },
            {
              look: defaultLookDraft,
              dim: defaultDimDraft,
              accent: defaultAccentDraft,
              nameColor: defaultNameColorDraft,
            }
          );
          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              <div className="space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {isAr ? 'معاينة زر المحادثة والملف الشخصي' : 'Live Contact Button & Profile Preview'}
                </p>
                <DropBanner
                  variant="profile"
                  title={bannerTitleDraft || 'Winter Cabin'}
                  subtitle={bannerSubtitleDraft || 'Early Access Drop'}
                  bannerImageUrl={currentUser?.bannerURL}
                  appearance={previewAppearance}
                  displayName={currentUser?.displayName || 'Memuer User'}
                  avatarSrc={
                    currentUser?.photoURL ||
                    `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.uid || 'preview'}`
                  }
                  isOnline
                  isEarlyAccess={!isBannerPublic}
                  isAr={isAr}
                />
                <div
                  className={`relative overflow-hidden rounded-[18px] px-3.5 py-3 border bg-[#090e1c] flex items-center gap-3 transition-all ${previewAppearance.borderClass}`}
                >
                  {currentUser?.bannerURL ? (
                    <>
                      <img
                        src={currentUser.bannerURL}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        style={{ objectPosition: previewAppearance.objectPosition }}
                        className={previewAppearance.photoCoverClass}
                      />
                      <div
                        aria-hidden="true"
                        className={`absolute inset-0 pointer-events-none transition-all ${previewAppearance.overlayClass}`}
                      />
                    </>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-r from-[#131b2e]/95 via-[#2a1a18]/75 to-[#131b2e]/95 pointer-events-none"
                    />
                  )}
                  <img
                    src={
                      currentUser?.photoURL ||
                      `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.uid || 'preview'}`
                    }
                    alt={currentUser?.displayName || 'Preview'}
                    referrerPolicy="no-referrer"
                    className="relative z-10 w-10 h-10 rounded-full object-cover border-2 border-white/25 shrink-0"
                  />
                  <div className="relative z-10 flex-1 min-w-0 drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        style={{ color: previewAppearance.nameColor }}
                        className="text-sm font-semibold text-white truncate"
                      >
                        {currentUser?.displayName || 'Yaseen Samy'}
                      </span>
                      <span className="text-[10px] font-medium text-zinc-200 shrink-0">Oct 31</span>
                    </div>
                    <p className="text-xs text-zinc-200 truncate">
                      {currentUser?.bannerURL
                        ? isAr
                          ? 'صورة المستخدم المرفوعة داخل زر المحادثة'
                          : 'User-uploaded banner photo inside contact row'
                        : isAr
                        ? 'يظهر هنا غلاف الصورة التي يرفعها المستخدم في قائمة المحادثات'
                        : 'Uploaded banner photo renders inside this chat button'}
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveBannerCopy} className="space-y-3.5 p-4 rounded-xl bg-zinc-950/65 border border-white/[0.07]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {isAr ? 'تخصيص النص والمظهر الافتراضي' : 'Banner Label & Default Look'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-zinc-300 block">
                      {isAr ? 'عنوان البنر' : 'Banner Title'}
                    </label>
                    <input
                      type="text"
                      maxLength={24}
                      disabled={!isHeadOwner}
                      value={bannerTitleDraft}
                      onChange={(e) => setBannerTitleDraft(e.target.value)}
                      placeholder="Winter Cabin"
                      className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-zinc-300 block">
                      {isAr ? 'الوصف الفرعي' : 'Subtitle'}
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      disabled={!isHeadOwner}
                      value={bannerSubtitleDraft}
                      onChange={(e) => setBannerSubtitleDraft(e.target.value)}
                      placeholder="Early Access Drop"
                      className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {/* Default Look Preset */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    {isAr ? 'النمط الافتراضي للبنر' : 'Default Visual Look'}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {BANNER_LOOK_OPTIONS.map((opt) => {
                      const active = defaultLookDraft === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!isHeadOwner}
                          onClick={() => setDefaultLookDraft(opt.id)}
                          className={`h-9 px-2 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                              : 'border-white/10 bg-zinc-900 text-zinc-400 hover:text-white'
                          }`}
                        >
                          <span className={`w-3 h-3 rounded bg-gradient-to-br ${opt.swatch} shrink-0`} />
                          <span className="truncate">{isAr ? opt.arLabel : opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Default Contrast & Border Accent */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-zinc-300 block">
                      {isAr ? 'التباين الافتراضي' : 'Default Contrast'}
                    </label>
                    <div className="grid grid-cols-3 gap-1 bg-zinc-900 p-1 rounded-xl border border-white/10">
                      {BANNER_DIM_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!isHeadOwner}
                          onClick={() => setDefaultDimDraft(opt.id)}
                          className={`h-8 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                            defaultDimDraft === opt.id
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {isAr ? opt.arLabel : opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-zinc-300 block">
                      {isAr ? 'إطار البنر الافتراضي' : 'Default Border Accent'}
                    </label>
                    <div className="grid grid-cols-4 gap-1">
                      {BANNER_ACCENT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!isHeadOwner}
                          onClick={() => setDefaultAccentDraft(opt.id)}
                          className={`h-10 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer disabled:opacity-50 ${
                            defaultAccentDraft === opt.id
                              ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                              : 'border-white/10 bg-zinc-900 text-zinc-400 hover:text-white'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${opt.dotColor}`} />
                          <span className="text-[9.5px] font-semibold truncate max-w-full px-0.5">
                            {isAr ? opt.arLabel : opt.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Default Name Font Color */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-zinc-300">
                      {isAr ? 'لون خط الاسم الافتراضي' : 'Default Name Font Color'}
                    </label>
                    <span style={{ color: defaultNameColorDraft }} className="text-[11px] font-mono font-bold">
                      {defaultNameColorDraft}
                    </span>
                  </div>
                  <div className="flex items-center flex-wrap gap-1.5">
                    {BANNER_NAME_COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={!isHeadOwner}
                        title={isAr ? preset.arLabel : preset.label}
                        onClick={() => setDefaultNameColorDraft(preset.id)}
                        className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer disabled:opacity-50 ${
                          defaultNameColorDraft.toUpperCase() === preset.id.toUpperCase()
                            ? 'border-white scale-110'
                            : 'border-white/20 hover:border-white/60'
                        }`}
                        style={{ backgroundColor: preset.id }}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!isHeadOwner || savingAction === 'banner-copy'}
                  className="w-full h-10 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {isAr ? 'حفظ تحديثات البنر والمظهر' : 'Save Banner Update & Defaults'}
                </button>
              </form>
            </div>
          );
        })()}

        {/* Choose Early Banner Testers */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2">
            <h5 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              {isAr ? 'اختيار أشخاص لتجربة البنر مبكراً' : 'Choose Early Access Recipients'}
            </h5>
            <span className="text-xs font-bold text-amber-300 tabular-nums">
              {earlyBannerUserIds.length} {isAr ? 'مختار' : 'Selected'}
            </span>
          </div>

          <div className="relative flex items-center bg-zinc-950/90 border border-white/10 rounded-xl h-10 px-3">
            <Search className="w-4 h-4 text-zinc-500 mr-2 shrink-0" />
            <input
              type="text"
              value={bannerSearch}
              onChange={(e) => setBannerSearch(e.target.value)}
              placeholder={isAr ? 'ابحث لاختيار أشخاص لتجربة البنر...' : 'Search users to grant early banner access...'}
              className="flex-1 bg-transparent text-xs text-white placeholder-zinc-500 focus:outline-none min-w-0"
            />
          </div>

          <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1.5 pr-1">
            {filteredBannerUsers.map((target) => {
              const isSelected = earlyBannerUserIds.includes(target.uid);
              return (
                <div
                  key={`banner-${target.uid}`}
                  className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border ${
                    isSelected
                      ? 'bg-amber-500/10 border-amber-400/30'
                      : 'bg-zinc-950/60 border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={target.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${target.uid}`}
                      alt={target.displayName}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{target.displayName}</p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {target.email || target.uid.slice(0, 12)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isHeadOwner || savingAction === `banner-${target.uid}`}
                    onClick={() => handleToggleEarlyBannerUser(target)}
                    className={`h-8 px-3 rounded-lg text-xs font-bold transition-all shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-45 ${
                      isSelected
                        ? 'bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 hover:bg-rose-500/20 hover:border-rose-400/45 hover:text-rose-200'
                        : 'bg-white/10 hover:bg-amber-500 hover:text-slate-950 text-white'
                    }`}
                  >
                    {isSelected
                      ? isAr
                        ? 'يمتلك الوصول ✓'
                        : 'Early Access ✓'
                      : isAr
                      ? 'منح تجربة مبكرة'
                      : 'Grant Early Try'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
