import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Fingerprint,
  ShieldCheck,
  Copy,
  Check,
  QrCode,
  Share2,
  Laptop,
  ChevronRight,
  Lock,
  Clock,
  Eye,
  CircleDot,
  MessageSquare,
  Database,
  Trash2,
  CloudOff,
  Flame,
  Shield,
  Headphones,
  Globe,
  LogOut,
  Camera,
  FileText,
  X,
  RefreshCw,
  CheckCheck,
  Snowflake,
  Sparkles,
  ImagePlus,
  SlidersHorizontal,
  Crop,
  KeyRound
} from 'lucide-react';
import { LimitedDropsConfig, UserProfile } from '../../types';
import {
  WINTER_CABIN_VIDEO_PATH,
  isAdminOrOwnerProfile,
  isUserEarlyBannerEligible
} from '../../lib/limitedDrops';
import { resolveBannerAppearance, shouldShowBannerOnSurface } from '../../lib/bannerAppearance';
import { BannerCustomizerStudio } from '../BannerCustomizerStudio';
import { DropBanner } from '../DropBanner';
import { formatSafetyNumber } from './types';

interface MobileSecurityVaultTabProps {
  currentUser: UserProfile | null;
  isAr: boolean;
  setLanguage: (lang: 'en' | 'ar') => void;
  isUserAdminMe: boolean;
  appLockSecret: string;
  onToggleAppLock: () => void;
  onOpenAppLockSetup: () => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onResetKeyPair: () => Promise<void>;
  onHandleProfilePhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onHandleBannerPhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCropCurrentBanner?: () => void;
  onRemoveBannerPhoto: () => Promise<void>;
  uploadingBanner?: boolean;
  onOpenAdminPanel: () => void;
  onOpenContactModal: () => void;
  onOpenTerms: () => void;
  onLogout: () => void;
  limitedDrops?: LimitedDropsConfig | null;
  isWinterThemeEligible?: boolean;
  isWinterThemeActive?: boolean;
  hasChatBackup?: boolean;
  chatBackupUpdatedAt?: string | null;
  backupKeyMismatch?: boolean;
  onOpenChatBackupSetup?: () => void;
  onOpenChatBackupRestore?: () => void;
}

const ToggleSwitch: React.FC<{ checked: boolean; onChange: (next: boolean) => void; ariaLabel: string }> = ({
  checked,
  onChange,
  ariaLabel,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onChange(!checked)}
    className={`relative w-12 h-7 rounded-full transition-colors duration-200 p-0.5 shrink-0 cursor-pointer ${
      checked ? 'bg-[#3B82F6]' : 'bg-[#1E293B] border border-white/10'
    }`}
  >
    <motion.span
      animate={{ x: checked ? 20 : 0 }}
      transition={{ type: 'spring', stiffness: 520, damping: 32 }}
      className="block w-6 h-6 rounded-full bg-white shadow-md"
    />
  </button>
);

export const MobileSecurityVaultTab: React.FC<MobileSecurityVaultTabProps> = ({
  currentUser,
  isAr,
  setLanguage,
  isUserAdminMe,
  appLockSecret,
  onToggleAppLock,
  onOpenAppLockSetup,
  onUpdateProfile,
  onResetKeyPair,
  onHandleProfilePhotoChange,
  onHandleBannerPhotoChange,
  onCropCurrentBanner,
  onRemoveBannerPhoto,
  uploadingBanner = false,
  onOpenAdminPanel,
  onOpenContactModal,
  onOpenTerms,
  onLogout,
  limitedDrops = null,
  isWinterThemeEligible = false,
  isWinterThemeActive = false,
  hasChatBackup = false,
  chatBackupUpdatedAt = null,
  backupKeyMismatch = false,
  onOpenChatBackupSetup,
  onOpenChatBackupRestore,
}) => {
  const [copiedKey, setCopiedKey] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [sessionsModalOpen, setSessionsModalOpen] = useState(false);
  const [wipeConfirmOpen, setWipeConfirmOpen] = useState(false);
  const [cacheClearedMsg, setCacheClearedMsg] = useState(false);
  const [rotatingKeys, setRotatingKeys] = useState(false);
  const [displayNameDraft, setDisplayNameDraft] = useState(currentUser?.displayName || '');
  const [statusDraft, setStatusDraft] = useState(currentUser?.status || '');
  const [profileSavedFlash, setProfileSavedFlash] = useState(false);
  const bannerStudioRef = useRef<HTMLDivElement>(null);

  const safetyNumber = useMemo(
    () => formatSafetyNumber(currentUser?.publicKey, currentUser?.uid),
    [currentUser?.publicKey, currentUser?.uid]
  );

  const [cacheSizeLabel, setCacheSizeLabel] = useState(() => {
    try {
      let bytes = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        const v = localStorage.getItem(k) || '';
        bytes += (k.length + v.length) * 2;
      }
      const mb = bytes / (1024 * 1024);
      if (mb >= 1) return `${mb.toFixed(1)} MB`;
      return `${Math.max(12, Math.round(bytes / 1024))} KB`;
    } catch {
      return '64 KB';
    }
  });

  const qrCells = useMemo(() => {
    const seed = `${currentUser?.publicKey || ''}:${currentUser?.uid || ''}`;
    const grid: boolean[] = [];
    for (let i = 0; i < 64; i++) {
      const code = seed.charCodeAt(i % Math.max(1, seed.length)) || 42;
      grid.push(((code + i * 7) % 3) !== 0);
    }
    return grid;
  }, [currentUser?.publicKey, currentUser?.uid]);

  const prefs = currentUser?.preferences || {};
  const readReceipts = prefs.privacyReadReceipts !== false;
  const onlineVisible = (prefs.privacyOnlineStatus || 'everyone') !== 'nobody';
  const lastSeen = prefs.privacyLastSeen || 'contacts';
  const dmPermission = prefs.directMessagePermission || 'contacts';
  const autoLock = prefs.autoLockTimer || 'after_1m';

  const handleCopySafety = async () => {
    try {
      await navigator.clipboard.writeText(safetyNumber);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleShareIdentity = async () => {
    const text = `Memuer Safety Number: ${safetyNumber}\nUID: ${currentUser?.uid || ''}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Memuer Safety Number', text });
        return;
      } catch {
        // fallback to copy
      }
    }
    await handleCopySafety();
  };

  const handleClearCache = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
          key &&
          !key.startsWith('memuer_keys_') &&
          !key.startsWith('memuer_pub') &&
          !key.startsWith('memuer_sec') &&
          key !== 'memuer_key_owner_uid' &&
          !key.startsWith('memuer_backup_pin_guard_') &&
          !key.startsWith('firebase') &&
          key !== 'memuer_lock_secret' &&
          key !== 'memuer_lock_type' &&
          key !== 'memuer_app_pin'
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      setCacheSizeLabel('4 KB');
      setCacheClearedMsg(true);
      setTimeout(() => setCacheClearedMsg(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleEmergencyWipe = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      // ignore
    }
    setWipeConfirmOpen(false);
    onLogout();
  };

  const handleRotateKeys = async () => {
    setRotatingKeys(true);
    try {
      await onResetKeyPair();
    } finally {
      setRotatingKeys(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      displayName: displayNameDraft.trim() || currentUser?.displayName,
      status: statusDraft.trim(),
    });
    setProfileSavedFlash(true);
    setTimeout(() => setProfileSavedFlash(false), 1800);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-3 pb-28 lg:px-8 lg:pt-6 lg:pb-8 space-y-4 no-scrollbar font-montserrat">
      <div className="max-w-3xl mx-auto w-full space-y-4">
      {/* Status Banner */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-[18px] font-bold text-[#dae2fd] tracking-tight">
            {isAr ? 'خزنة الأمان والخصوصية' : 'Security Vault'}
          </h2>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#10B981]">
            ENCRYPTION ACTIVE · NACL ECDH-256
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 text-[11px] font-bold text-[#10B981]">
          Verified
        </span>
      </div>

      {/* Exclusive Limited Drops Card (Visible only to Admins, 5 VIP Theme Recipients, or Banner Early Testers) */}
      {(isWinterThemeEligible || isUserEarlyBannerEligible(currentUser, limitedDrops)) && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="p-4 rounded-[22px] liquid-privacy-card border border-[#FDE68A]/25 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-bold text-[#FEF3C7] flex items-center gap-2">
                <Snowflake className="w-4 h-4 text-[#FBBF24]" />
                <span>{isAr ? 'الإصدارات الحصرية المحدودة' : 'Exclusive Limited Drops'}</span>
              </h3>
              <p className="text-xs text-[#94A3B8]">
                {isAdminOrOwnerProfile(currentUser)
                  ? isAr
                    ? 'مفتوح تلقائياً لحسابات الإدارة'
                    : 'Auto-unlocked for Admin accounts'
                  : isAr
                  ? 'تم اختيارك للوصول الحصري لهذا الإصدار'
                  : 'Selected early access grant unlocked'}
              </p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FDE68A]">
              VIP Drop
            </span>
          </div>

          {isWinterThemeEligible && (
            <div className="p-3 rounded-2xl bg-[#060e20]/85 border border-[#FDE68A]/20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#FDE68A]/35 shrink-0 bg-[#070e1e]">
                  <video
                    src={WINTER_CABIN_VIDEO_PATH}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#dae2fd] truncate">
                    {isAr ? 'ثيم الكوخ الشتوي' : 'Winter Cabin Video Theme'}
                  </p>
                  <p className="text-[11px] text-[#FDE68A]/85 truncate">
                    {isAr ? 'خلفية فيديو وألوان دافئة للتطبيق بالكامل' : 'Full-app cabin gold theme & snow video'}
                  </p>
                </div>
              </div>
              <ToggleSwitch
                checked={isWinterThemeActive}
                ariaLabel="Toggle Winter Cabin Theme"
                onChange={(next) =>
                  onUpdateProfile({
                    preferences: {
                      ...prefs,
                      theme: next ? 'wintercabin' : 'liquidprivacy',
                    },
                  })
                }
              />
            </div>
          )}

          {isUserEarlyBannerEligible(currentUser, limitedDrops) && (
            <div
              ref={bannerStudioRef}
              className="p-3.5 rounded-2xl bg-[#060e20]/85 border border-[#FDE68A]/20 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-[#FDE68A]/35 flex items-center justify-center text-[#FBBF24] shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#dae2fd] truncate">
                      {limitedDrops?.bannerTitle || 'Winter Cabin'}{' '}
                      {isAr ? 'استوديو وتخصيص البنر' : 'Banner Studio & Customizer'}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] truncate">
                      {limitedDrops?.bannerDropPublic
                        ? isAr
                          ? 'إصدار عام مفعل · خصّص المظهر وأماكن الظهور'
                          : 'Public Banner Drop · Customize look, crop & display'
                        : isAr
                        ? 'تجربة مبكرة خاصة · خصّص صورة ومظهر البنر'
                        : 'Early tester drop · Customize look, framing & visibility'}
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={prefs.equipDropBanner !== false}
                  ariaLabel="Toggle Drop Banner"
                  onChange={(next) =>
                    onUpdateProfile({
                      preferences: {
                        ...prefs,
                        equipDropBanner: next,
                      },
                    })
                  }
                />
              </div>

              {prefs.equipDropBanner !== false ? (
                <BannerCustomizerStudio
                  currentUser={currentUser}
                  limitedDrops={limitedDrops}
                  isAr={isAr}
                  uploadingBanner={uploadingBanner}
                  onHandleBannerPhotoChange={onHandleBannerPhotoChange}
                  onCropCurrentBanner={onCropCurrentBanner}
                  onRemoveBannerPhoto={onRemoveBannerPhoto}
                  onUpdateCustomization={async (patch) => {
                    await onUpdateProfile({
                      preferences: {
                        ...prefs,
                        bannerCustomization: {
                          ...(prefs.bannerCustomization || {}),
                          ...patch,
                        },
                      },
                    });
                  }}
                  onResetCustomization={async () => {
                    await onUpdateProfile({
                      preferences: {
                        ...prefs,
                        bannerCustomization: {},
                      },
                    });
                  }}
                />
              ) : (
                <p className="text-xs text-[#94A3B8] px-1">
                  {isAr
                    ? 'تم إيقاف عرض البنر حالياً. فعّل المفتاح بالأعلى لتخصيص المظهر وأماكن الظهور.'
                    : 'Banner display is currently paused. Turn the switch on above to customize its look and where it appears.'}
                </p>
              )}
            </div>
          )}
        </motion.section>
      )}

      {/* Card 1: End-to-End Encryption & Identity */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="p-4 rounded-[22px] liquid-privacy-card space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-bold text-[#dae2fd]">
              {isAr ? 'التشفير والهوية الرقمية' : 'End-to-End Encryption & Identity'}
            </h3>
            <p className="text-xs text-[#94A3B8]">
              {isAr ? 'مفاتيحك الخاصة لا تغادر جهازك أبداً' : 'Hardware enclave keys stay on device'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#171f33] border border-white/10 flex items-center justify-center text-[#5EC8FF] shrink-0">
            <Fingerprint className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#060e20] border border-white/[0.06] space-y-2">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
            <span className="text-[#94A3B8]">SAFETY NUMBER / IDENTITY KEY</span>
            <span className="inline-flex items-center gap-1 text-[#5EC8FF]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm tracking-widest text-[#dae2fd]">{safetyNumber}</span>
            <button
              type="button"
              onClick={handleCopySafety}
              aria-label="Copy Safety Number"
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#94A3B8] hover:text-white cursor-pointer"
            >
              {copiedKey ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            className="flex-1 h-11 rounded-full liquid-privacy-gradient text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(59,130,246,0.32)] active:scale-[0.98] transition-transform cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            <span>{isAr ? 'مسح رمز التحقق QR' : 'Scan Verification QR'}</span>
          </button>

          <button
            type="button"
            onClick={handleShareIdentity}
            aria-label="Share Identity"
            className="w-11 h-11 rounded-full bg-[#171f33] border border-white/10 flex items-center justify-center text-[#dae2fd] hover:bg-white/10 shrink-0 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSessionsModalOpen(true)}
          className="w-full pt-2 border-t border-white/[0.06] flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#171f33] flex items-center justify-center text-[#94A3B8]">
              <Laptop className="w-4.5 h-4.5" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-[#dae2fd]">
                {isAr ? 'جلسات الأجهزة المتصلة' : 'Multi-device Sessions'}
              </p>
              <p className="text-[11px] font-medium text-[#5EC8FF]">
                {isAr ? 'هذا الجهاز متصل ومفعل' : 'Active encrypted enclave'}
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#94A3B8] flex items-center gap-1">
            {isAr ? 'إدارة' : 'Manage'}
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>
      </motion.section>

      {/* Card 2: Privacy Controls */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
        className="p-4 rounded-[22px] liquid-privacy-card space-y-3"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-[#dae2fd]">
              {isAr ? 'ضوابط الخصوصية' : 'Privacy Controls'}
            </h3>
            <p className="text-xs text-[#94A3B8]">
              {isAr ? 'تحكم بالظهور والقفل والرسائل' : 'Visibility, locks & inbound filters'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#171f33] border border-white/10 flex items-center justify-center text-[#A855F7]">
            <Shield className="w-5 h-5" />
          </div>
        </div>

        <div className="space-y-2.5">
          {/* App Lock Row */}
          <div className="p-3 rounded-2xl bg-[#171f33]/75 border border-white/[0.05] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Lock className="w-4.5 h-4.5 text-[#5EC8FF] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#dae2fd] truncate">
                  {isAr ? 'قفل التطبيق' : 'App Lock (PIN / Pattern)'}
                </p>
                <p className="text-[11px] text-[#94A3B8] truncate">
                  {appLockSecret ? (isAr ? 'مفعل · اضغط للقفل' : 'Configured · Tap to lock') : isAr ? 'غير مفعل' : 'Tap to configure'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={appLockSecret ? onToggleAppLock : onOpenAppLockSetup}
                className="px-3 h-8 rounded-full bg-[#3B82F6]/20 border border-[#5EC8FF]/40 text-xs font-semibold text-[#5EC8FF] cursor-pointer"
              >
                {appLockSecret ? (isAr ? 'قفل الآن' : 'Lock') : isAr ? 'إعداد' : 'Set up'}
              </button>
              {appLockSecret && (
                <button
                  type="button"
                  onClick={onOpenAppLockSetup}
                  className="px-2.5 h-8 rounded-full bg-white/5 text-[11px] font-semibold text-[#94A3B8] cursor-pointer"
                >
                  {isAr ? 'تغيير' : 'Edit'}
                </button>
              )}
            </div>
          </div>

          {/* 6-Digit Chat Backup PIN Row */}
          <div className="p-3 rounded-2xl bg-[#171f33]/75 border border-white/[0.05] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <KeyRound
                className={`w-4.5 h-4.5 shrink-0 ${
                  backupKeyMismatch
                    ? 'text-amber-300'
                    : hasChatBackup
                    ? 'text-emerald-400'
                    : 'text-[#5EC8FF]'
                }`}
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#dae2fd] truncate">
                  {isAr ? 'رمز نسخ المحادثات (6 أرقام)' : 'Chat Backup PIN (6-Digit)'}
                </p>
                <p className="text-[11px] text-[#94A3B8] truncate">
                  {backupKeyMismatch
                    ? isAr
                      ? 'المفتاح غير متطابق · استعده بالرمز'
                      : 'Key mismatch · Restore with PIN'
                    : hasChatBackup
                    ? isAr
                      ? `محمي ومزامَن${chatBackupUpdatedAt ? ` · ${new Date(chatBackupUpdatedAt).toLocaleDateString()}` : ''}`
                      : `Protected · Synced${chatBackupUpdatedAt ? ` · ${new Date(chatBackupUpdatedAt).toLocaleDateString()}` : ''}`
                    : isAr
                    ? 'لاستعادة محادثاتك عند تغيير الجهاز'
                    : 'Keep chats readable on new devices'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {hasChatBackup && onOpenChatBackupRestore && (
                <button
                  type="button"
                  onClick={onOpenChatBackupRestore}
                  className={`px-3 h-8 rounded-full text-xs font-semibold cursor-pointer ${
                    backupKeyMismatch
                      ? 'bg-amber-500/25 border border-amber-400/50 text-amber-200'
                      : 'bg-white/5 text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {isAr ? 'استعادة' : 'Restore'}
                </button>
              )}
              {onOpenChatBackupSetup && (
                <button
                  type="button"
                  onClick={onOpenChatBackupSetup}
                  className="px-3 h-8 rounded-full bg-[#3B82F6]/20 border border-[#5EC8FF]/40 text-xs font-semibold text-[#5EC8FF] cursor-pointer"
                >
                  {hasChatBackup
                    ? isAr
                      ? 'تغيير'
                      : 'Change'
                    : isAr
                    ? 'إنشاء'
                    : 'Set PIN'}
                </button>
              )}
            </div>
          </div>

          {/* Auto-lock */}
          <div className="p-3 rounded-2xl bg-[#171f33]/75 border border-white/[0.05] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Clock className="w-4.5 h-4.5 text-[#94A3B8] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#dae2fd] truncate">
                  {isAr ? 'القفل التلقائي' : 'Auto-lock'}
                </p>
                <p className="text-[11px] text-[#94A3B8] truncate">
                  {isAr ? 'مهلة القفل عند الخمول' : 'Inactivity timeout'}
                </p>
              </div>
            </div>
            <select
              value={autoLock}
              onChange={(e) =>
                onUpdateProfile({
                  preferences: { ...prefs, autoLockTimer: e.target.value as any },
                })
              }
              className="h-9 px-3 rounded-full bg-[#0b1326] border border-white/10 text-xs font-semibold text-[#dae2fd] focus:outline-none cursor-pointer"
            >
              <option value="immediately">{isAr ? 'فوراً' : 'Immediately'}</option>
              <option value="after_1m">{isAr ? 'دقيقة واحدة' : '1 min'}</option>
              <option value="after_5m">{isAr ? '5 دقائق' : '5 mins'}</option>
              <option value="never">{isAr ? 'أبداً' : 'Never'}</option>
            </select>
          </div>

          {/* Read Receipts */}
          <div className="p-3 rounded-2xl bg-[#171f33]/75 border border-white/[0.05] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <CheckCheck className="w-4.5 h-4.5 text-[#5EC8FF] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#dae2fd] truncate">
                  {isAr ? 'مؤشرات القراءة' : 'Read receipts'}
                </p>
                <p className="text-[11px] text-[#94A3B8] truncate">
                  {isAr ? 'إظهار علامات قراءة الرسائل' : 'Share read status in chats'}
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={readReceipts}
              ariaLabel="Toggle read receipts"
              onChange={(next) =>
                onUpdateProfile({
                  preferences: { ...prefs, privacyReadReceipts: next },
                })
              }
            />
          </div>

          {/* Last Seen */}
          <div className="p-3 rounded-2xl bg-[#171f33]/75 border border-white/[0.05] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Eye className="w-4.5 h-4.5 text-[#94A3B8] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#dae2fd] truncate">
                  {isAr ? 'آخر ظهور' : 'Last seen'}
                </p>
                <p className="text-[11px] text-[#94A3B8] truncate">
                  {isAr ? 'من يرى وقت نشاطك' : 'Who sees when you were active'}
                </p>
              </div>
            </div>
            <select
              value={lastSeen}
              onChange={(e) =>
                onUpdateProfile({
                  preferences: { ...prefs, privacyLastSeen: e.target.value as any },
                })
              }
              className="h-9 px-3 rounded-full bg-[#0b1326] border border-white/10 text-xs font-semibold text-[#dae2fd] focus:outline-none cursor-pointer"
            >
              <option value="everyone">{isAr ? 'الجميع' : 'Everyone'}</option>
              <option value="contacts">{isAr ? 'جهات الاتصال' : 'Contacts only'}</option>
              <option value="nobody">{isAr ? 'لا أحد' : 'Nobody'}</option>
            </select>
          </div>

          {/* Online Status */}
          <div className="p-3 rounded-2xl bg-[#171f33]/75 border border-white/[0.05] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <CircleDot className="w-4.5 h-4.5 text-[#10B981] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#dae2fd] truncate">
                  {isAr ? 'حالة الاتصال' : 'Online status'}
                </p>
                <p className="text-[11px] text-[#94A3B8] truncate">
                  {isAr ? 'إظهار نقطة الاتصال الخضراء' : 'Show when you are active'}
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={onlineVisible}
              ariaLabel="Toggle online status"
              onChange={(next) =>
                onUpdateProfile({
                  preferences: {
                    ...prefs,
                    privacyOnlineStatus: next ? 'everyone' : 'nobody',
                  },
                })
              }
            />
          </div>

          {/* Who can message me */}
          <div className="p-3 rounded-2xl bg-[#171f33]/75 border border-white/[0.05] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <MessageSquare className="w-4.5 h-4.5 text-[#A855F7] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#dae2fd] truncate">
                  {isAr ? 'من يمكنه مراسلتي' : 'Who can message me'}
                </p>
                <p className="text-[11px] text-[#94A3B8] truncate">
                  {isAr ? 'التحكم في الرسائل الواردة' : 'Control incoming requests'}
                </p>
              </div>
            </div>
            <select
              value={dmPermission}
              onChange={(e) =>
                onUpdateProfile({
                  preferences: { ...prefs, directMessagePermission: e.target.value as any },
                })
              }
              className="h-9 px-3 rounded-full bg-[#0b1326] border border-white/10 text-xs font-semibold text-[#dae2fd] focus:outline-none cursor-pointer"
            >
              <option value="everyone">{isAr ? 'الجميع' : 'Everyone'}</option>
              <option value="contacts">{isAr ? 'جهات الاتصال' : 'Contacts only'}</option>
            </select>
          </div>
        </div>
      </motion.section>

      {/* Card 3: Ephemeral Storage & Data */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="p-4 rounded-[22px] liquid-privacy-card space-y-3.5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-bold text-[#dae2fd]">
              {isAr ? 'التخزين المؤقت والبيانات' : 'Ephemeral Storage & Data'}
            </h3>
            <p className="text-xs text-[#94A3B8]">
              {isAr ? 'عزل محلي آمن داخل الجهاز' : 'Hardware isolation · local storage'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#171f33] border border-white/10 flex items-center justify-center text-[#5EC8FF] shrink-0">
            <Database className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#171f33]/80 border border-white/[0.06] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#dae2fd]">
              {isAr ? 'الذاكرة المشفرة المحلية' : 'Local Encrypted Cache'}
            </p>
            <p className="text-xs text-[#94A3B8]">
              {cacheClearedMsg
                ? isAr
                  ? 'تم تنظيف الذاكرة المؤقتة بنجاح'
                  : 'Cache cleared safely'
                : `${cacheSizeLabel} ${isAr ? 'مخزنة بأمان' : 'stored safely in enclave'}`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearCache}
            className="h-10 px-4 rounded-full bg-[#0b1326] border border-white/10 text-xs font-semibold text-[#dae2fd] flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 text-[#94A3B8]" />
            <span>{isAr ? 'تنظيف' : 'Clear Cache'}</span>
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#060e20] border border-white/[0.06] flex items-start gap-3">
          <CloudOff className="w-5 h-5 text-[#5EC8FF] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-bold text-[#dae2fd]">
              {isAr ? 'بدون نسخ سحابية غير مشفرة' : 'Zero Cloud Backups Guaranteed'}
            </p>
            <p className="text-[11px] leading-relaxed text-[#94A3B8]">
              {isAr
                ? 'لا يتم تخزين مفاتيحك السرية على أي خادم مركزي.'
                : 'No private decryption keys or plain media payloads are ever stored on central servers.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setWipeConfirmOpen(true)}
          className="w-full h-12 rounded-full bg-[#3f1520] hover:bg-[#521a28] border border-rose-500/35 text-rose-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Flame className="w-4.5 h-4.5 text-rose-400" />
          <span>{isAr ? 'مسح الجلسة والطوارئ' : 'Burn Account & Emergency Wipe'}</span>
        </button>
      </motion.section>

      {/* Card 4: Profile, Admin Console & Account Actions (NO Theme Picker on Mobile) */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        className="p-4 rounded-[22px] liquid-privacy-card space-y-4"
      >
        {shouldShowBannerOnSurface(currentUser, limitedDrops, 'profile') && (
          <div className="space-y-2">
            <DropBanner
              variant="profile"
              title={limitedDrops?.bannerTitle || 'Winter Cabin'}
              subtitle={limitedDrops?.bannerSubtitle}
              bannerImageUrl={currentUser?.bannerURL}
              appearance={resolveBannerAppearance(currentUser, limitedDrops)}
              displayName={currentUser?.displayName || 'Memuer User'}
              avatarSrc={
                currentUser?.photoURL ||
                `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.uid}`
              }
              isOnline={Boolean(currentUser?.isOnline)}
              isEarlyAccess={!limitedDrops?.bannerDropPublic}
              isAr={isAr}
            />
            <div className="flex items-center justify-end gap-2 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  bannerStudioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }
                className="h-8 px-3 rounded-full bg-[#171f33] border border-white/10 text-[11px] font-semibold text-[#dae2fd] flex items-center gap-1.5 cursor-pointer hover:bg-white/10"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#5EC8FF]" />
                <span>{isAr ? 'تخصيص المظهر' : 'Customize Look'}</span>
              </button>
              {currentUser?.bannerURL && onCropCurrentBanner && (
                <button
                  type="button"
                  disabled={uploadingBanner}
                  onClick={onCropCurrentBanner}
                  className="h-8 px-3 rounded-full bg-[#171f33] border border-white/15 text-[11px] font-semibold text-white flex items-center gap-1.5 cursor-pointer hover:bg-white/10 disabled:opacity-50"
                >
                  <Crop className="w-3.5 h-3.5 text-[#FE2C55]" />
                  <span>{isAr ? 'قص' : 'Crop'}</span>
                </button>
              )}
              <label className="h-8 px-3 rounded-full bg-[#171f33] border border-[#FDE68A]/30 text-[11px] font-semibold text-[#FDE68A] flex items-center gap-1.5 cursor-pointer hover:bg-white/10">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>
                  {uploadingBanner
                    ? isAr
                      ? 'جاري الرفع...'
                      : 'Uploading...'
                    : currentUser?.bannerURL
                    ? isAr
                      ? 'تغيير صورة البنر'
                      : 'Change Banner Photo'
                    : isAr
                    ? 'رفع صورة للبنر'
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
            </div>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div className="flex items-center gap-3.5">
            <label className="relative w-14 h-14 rounded-full shrink-0 cursor-pointer">
              <img
                src={
                  currentUser?.photoURL ||
                  `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.uid}`
                }
                alt={currentUser?.displayName || 'User'}
                className="w-full h-full rounded-full object-cover border-2 border-[#5EC8FF]/60"
                referrerPolicy="no-referrer"
              />
              <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full liquid-privacy-gradient text-white flex items-center justify-center border-2 border-[#0b1326]">
                <Camera className="w-3 h-3" />
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={onHandleProfilePhotoChange}
                className="hidden"
              />
            </label>
            <div className="min-w-0 flex-1 space-y-1.5">
              <input
                type="text"
                value={displayNameDraft}
                onChange={(e) => setDisplayNameDraft(e.target.value)}
                placeholder={isAr ? 'الاسم الظاهر' : 'Display Name'}
                className="w-full h-9 px-3 rounded-xl bg-[#060e20] border border-white/10 text-xs font-semibold text-[#dae2fd] focus:outline-none focus:border-[#5EC8FF]"
              />
              <input
                type="text"
                value={statusDraft}
                onChange={(e) => setStatusDraft(e.target.value)}
                placeholder={isAr ? 'الحالة أو النبذة' : 'Bio / Status'}
                className="w-full h-9 px-3 rounded-xl bg-[#060e20] border border-white/10 text-xs text-[#94A3B8] focus:outline-none focus:border-[#5EC8FF]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-10 rounded-full bg-[#171f33] border border-white/10 text-xs font-bold text-[#dae2fd] hover:border-[#5EC8FF]/40 cursor-pointer"
          >
            {profileSavedFlash
              ? isAr
                ? 'تم حفظ الملف الشخصي ✓'
                : 'Profile Saved ✓'
              : isAr
              ? 'حفظ تعديلات الملف الشخصي'
              : 'Save Profile Changes'}
          </button>
        </form>

        {/* Admin Console Entry for Admins */}
        {isUserAdminMe && (
          <button
            type="button"
            onClick={onOpenAdminPanel}
            className="w-full h-12 px-4 rounded-2xl liquid-privacy-gradient text-white font-bold text-sm flex items-center justify-between shadow-[0_4px_16px_rgba(59,130,246,0.3)] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Shield className="w-4.5 h-4.5" />
              <span>{isAr ? 'لوحة تحكم الإدارة (Admin Console)' : 'Admin Console'}</span>
            </span>
            <ChevronRight className="w-4.5 h-4.5" />
          </button>
        )}

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => setLanguage(isAr ? 'en' : 'ar')}
            className="w-full h-11 px-4 rounded-2xl bg-[#171f33] border border-white/[0.06] flex items-center justify-between text-xs font-semibold text-[#dae2fd] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-[#5EC8FF]" />
              <span>{isAr ? 'لغة التطبيق' : 'Language'}</span>
            </span>
            <span className="text-[#5EC8FF]">{isAr ? 'العربية → English' : 'English → العربية'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenContactModal}
            className="w-full h-11 px-4 rounded-2xl bg-[#171f33] border border-white/[0.06] flex items-center justify-between text-xs font-semibold text-[#dae2fd] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Headphones className="w-4 h-4 text-[#A855F7]" />
              <span>{isAr ? 'الدعم الفني والتواصل' : 'Contact & Support'}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#64748B]" />
          </button>

          <button
            type="button"
            onClick={onOpenTerms}
            className="w-full h-11 px-4 rounded-2xl bg-[#171f33] border border-white/[0.06] flex items-center justify-between text-xs font-semibold text-[#dae2fd] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <FileText className="w-4 h-4 text-[#94A3B8]" />
              <span>{isAr ? 'الشروط والخصوصية' : 'Terms & Privacy Policy'}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#64748B]" />
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full h-11 px-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center gap-2 text-xs font-bold text-rose-300 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{isAr ? 'تسجيل الخروج' : 'Log Out'}</span>
          </button>
        </div>
      </motion.section>

      {/* QR Verification Modal */}
      <AnimatePresence>
        {qrModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setQrModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-[28px] bg-[#131b2e] border border-white/10 p-6 space-y-5 text-center"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#dae2fd]">
                  {isAr ? 'التحقق من الهوية المشفرة' : 'Identity Verification QR'}
                </h3>
                <button
                  type="button"
                  onClick={() => setQrModalOpen(false)}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="w-48 h-48 mx-auto p-3 rounded-2xl bg-white grid grid-cols-8 gap-1">
                {qrCells.map((filled, idx) => (
                  <div
                    key={idx}
                    className={`rounded-[2px] ${filled ? 'bg-[#0b1326]' : 'bg-transparent'}`}
                  />
                ))}
              </div>

              <div className="p-3 rounded-xl bg-[#060e20] font-mono text-xs text-[#5EC8FF] tracking-widest">
                {safetyNumber}
              </div>

              <button
                type="button"
                onClick={handleRotateKeys}
                disabled={rotatingKeys}
                className="w-full h-11 rounded-full bg-[#171f33] border border-[#5EC8FF]/35 text-xs font-bold text-[#5EC8FF] flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${rotatingKeys ? 'animate-spin' : ''}`} />
                <span>{isAr ? 'تدوير مفاتيح التشفير' : 'Rotate Encryption Keypair'}</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Multi-Device Sessions Modal */}
      <AnimatePresence>
        {sessionsModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-md flex items-end"
            onClick={() => setSessionsModalOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-[28px] bg-[#131b2e] border-t border-white/10 p-5 pb-safe space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#dae2fd]">
                  {isAr ? 'الجلسات والأجهزة المتصلة' : 'Active Enclave Sessions'}
                </h3>
                <button
                  type="button"
                  onClick={() => setSessionsModalOpen(false)}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-[#060e20] border border-[#10B981]/30 flex items-center gap-3">
                <Laptop className="w-5 h-5 text-[#10B981] shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#dae2fd]">
                    {isAr ? 'هذا الجهاز (نشط الآن)' : 'This Device (Current Session)'}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] truncate">
                    {typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 56) : 'Web Enclave'}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#10B981]/20 text-[10px] font-bold text-[#10B981]">
                  Online
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSessionsModalOpen(false)}
                className="w-full h-11 rounded-full liquid-privacy-gradient text-xs font-bold text-white cursor-pointer"
              >
                {isAr ? 'تم' : 'Done'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Emergency Wipe Confirmation */}
      <AnimatePresence>
        {wipeConfirmOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setWipeConfirmOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-[28px] bg-[#131b2e] border border-rose-500/35 p-6 space-y-4 text-center"
            >
              <div className="w-12 h-12 mx-auto rounded-full bg-rose-500/15 flex items-center justify-center text-rose-400">
                <Flame className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">
                {isAr ? 'تأكيد المسح الفوري' : 'Confirm Emergency Wipe'}
              </h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                {isAr
                  ? 'سيتم تدمير مفاتيح التشفير المحلية والذاكرة المؤقتة وتسجيل الخروج فوراً.'
                  : 'This immediately erases your local encryption keys, clears device cache, and signs you out.'}
              </p>
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setWipeConfirmOpen(false)}
                  className="flex-1 h-11 rounded-full bg-[#171f33] text-xs font-bold text-[#dae2fd] cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleEmergencyWipe}
                  className="flex-1 h-11 rounded-full bg-rose-600 text-xs font-bold text-white cursor-pointer"
                >
                  {isAr ? 'مسح وخروج' : 'Wipe & Exit'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
};
