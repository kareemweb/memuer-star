import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, User, Volume2, Palette, Image as ImageIcon, Shield, MessageSquare, 
  Info, Camera, Play, Square, Upload, Trash2, Check, Sparkles, RefreshCw, 
  Search, Sliders, Music, Bell, BellOff, Lock, Globe, ShieldAlert,
  ChevronRight, VolumeX, Smartphone, Monitor, Eye, Zap, Mail, HelpCircle,
  Headphones, Key, CheckCircle2, AlertCircle, ShieldCheck, Sun, Moon
} from 'lucide-react';
import { cn } from '../lib/utils';
import { UserProfile } from '../types';
import { 
  RINGTONE_PRESETS, 
  NOTIFICATION_PRESETS, 
  SoundPreset, 
  playNotificationPreset, 
  playRingtoneIteration, 
  getRingtonePeriod 
} from '../data/sounds';
import { LoadingTube } from './MonthlyUpdateManager';
import { MemuerLogo } from './MemuerLogo';

interface FullscreenSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile | null;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  themeName: string;
  setThemeName: (theme: string) => void;
  themeMode?: 'dark' | 'light';
  onToggleThemeMode?: (mode?: 'dark' | 'light') => void;
  isAr: boolean;
  uploading: boolean;
  handleProfilePhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleCustomBgUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  resetKeyPair: () => void;
  onOpenContactModal: () => void;
  onOpenChangelog?: () => void;
  onOpenTerms?: () => void;
  handleLogout?: () => void;
  onOpenThemeStudio?: () => void;
  initialTab?: string;
  monthlyAnnouncement?: any;
  isLiteMode?: boolean;
  onToggleLiteMode?: (val?: boolean) => void;
  onSendTestNotification?: () => void;
  onTriggerAIPush?: () => void;
  noBubbleGlass?: boolean;
  onToggleNoBubbleGlass?: (val: boolean) => void;
  reduceGlassEffects?: boolean;
  onToggleReduceGlassEffects?: (val: boolean) => void;
  enableGyroTilt?: boolean;
  onToggleGyroTilt?: (val: boolean) => void;
  isLiquidMergeEnabled?: boolean;
  onToggleLiquidMerge?: (val: boolean) => void;
}

type TabType = 'identity' | 'sounds' | 'appearance' | 'wallpaper' | 'security' | 'chat' | 'about';

export const FullscreenSettingsModal: React.FC<FullscreenSettingsModalProps> = ({
  isOpen,
  onClose,
  user,
  updateProfile,
  themeName,
  setThemeName,
  themeMode = 'dark',
  onToggleThemeMode,
  isAr,
  uploading,
  handleProfilePhotoChange,
  handleCustomBgUpload,
  resetKeyPair,
  onOpenContactModal,
  onOpenChangelog,
  onOpenTerms,
  handleLogout,
  onOpenThemeStudio,
  initialTab = 'identity',
  monthlyAnnouncement,
  isLiteMode = false,
  onToggleLiteMode,
  onSendTestNotification,
  onTriggerAIPush,
  noBubbleGlass: propNoBubbleGlass,
  onToggleNoBubbleGlass,
  reduceGlassEffects: propReduceGlassEffects,
  onToggleReduceGlassEffects,
  enableGyroTilt: propEnableGyroTilt,
  onToggleGyroTilt,
  isLiquidMergeEnabled = true,
  onToggleLiquidMerge
}) => {
  const [activeTab, setActiveTab] = useState<TabType>(initialTab as TabType);
  const [searchQuery, setSearchQuery] = useState('');
  const [nameInput, setNameInput] = useState(user?.displayName || '');
  const [statusInput, setStatusInput] = useState(user?.status || '');
  const [isSavingName, setIsSavingName] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // System Background Notification Permission State
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(() => {
    return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default';
  });

  const handleRequestNotifPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
      if (perm === 'granted' && onSendTestNotification) {
        onSendTestNotification();
      }
    }
  };

  const prefs = user?.preferences || {};
  const isLiquidGlass = themeName === 'liquidglass';
  const isLiquidLight = isLiquidGlass;

  // Egypt / Pharaonic secret theme Easter Egg state
  const [isEgyptUnlocked, setIsEgyptUnlocked] = useState<boolean>(() => {
    return !!user?.preferences?.unlockedEgyptTheme || localStorage.getItem('memuer_unlocked_egypt') === 'true';
  });
  const [easterEggInput, setEasterEggInput] = useState('');
  const [easterEggFeedback, setEasterEggFeedback] = useState<string | null>(null);

  const [localNoBubbleGlass, setLocalNoBubbleGlass] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('memuer_no_bubble_glass') === 'true';
  });
  const noBubbleGlass = propNoBubbleGlass !== undefined ? propNoBubbleGlass : localNoBubbleGlass;

  const [localReduceGlass, setLocalReduceGlass] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('memuer_reduce_glass') === 'true';
  });
  const reduceGlassEffects = propReduceGlassEffects !== undefined ? propReduceGlassEffects : localReduceGlass;

  const [localGyroActive, setLocalGyroActive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('memuer_gyro_tilt') === 'true';
  });
  const gyroActive = propEnableGyroTilt !== undefined ? propEnableGyroTilt : localGyroActive;

  const handleApplyGlassBlur = (b: 'subtle' | 'balanced' | 'deep') => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (b === 'subtle') {
        root.style.setProperty('--glass-blur', '10px');
        root.style.setProperty('--bubble-blur', '8px');
      } else if (b === 'balanced') {
        root.style.setProperty('--glass-blur', '16px');
        root.style.setProperty('--bubble-blur', '14px');
      } else {
        root.style.setProperty('--glass-blur', '24px');
        root.style.setProperty('--bubble-blur', '20px');
      }
    }
    updateProfile({ preferences: { ...prefs, glassBlur: b } });
  };

  const handleApplyBubbleRadius = (s: 'modern' | 'pill' | 'technical') => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (s === 'modern') root.style.setProperty('--bubble-radius', '20px');
      else if (s === 'pill') root.style.setProperty('--bubble-radius', '28px');
      else root.style.setProperty('--bubble-radius', '12px');
    }
    updateProfile({ preferences: { ...prefs, bubbleCornerRadius: s } });
  };

  const handleUnlockEasterEgg = (customCode?: string) => {
    const raw = (customCode || easterEggInput).trim().toLowerCase();
    const validCodes = ['pharaoh', 'pharaohs', 'egypt', 'pharaonic', 'tutankhamun', 'kingtut', 'cleopatra', 'ra', 'ramses', 'horus', 'مصر', 'فرعون', 'توت عنخ امون', 'توت_عنخ_امون'];
    if (validCodes.includes(raw) || raw === 'easteregg') {
      setIsEgyptUnlocked(true);
      localStorage.setItem('memuer_unlocked_egypt', 'true');
      setThemeName('egypt');
      updateProfile({
        preferences: {
          ...prefs,
          theme: 'egypt',
          unlockedEgyptTheme: true
        }
      });
      playNotificationPreset('pharaonic_gold');
      setEasterEggFeedback(isAr ? '✨ تم فتح وتفعيل ثيم مصر الفرعونية الأسطوري بنجاح! 🏺' : '✨ Easter Egg Solved: Pharaonic Egypt Theme Unlocked! 🏺');
      setEasterEggInput('');
      setTimeout(() => setEasterEggFeedback(null), 6000);
    } else {
      setEasterEggFeedback(isAr ? '❌ الرمز غير صحيح. جرب شفرة أخرى (مثل pharaoh)!' : '❌ Incorrect code. Try typing "pharaoh" or "egypt"!');
      setTimeout(() => setEasterEggFeedback(null), 3500);
    }
  };

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Audio preview state
  const [playingSoundId, setPlayingSoundId] = useState<string | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const ringtoneIntervalRef = useRef<any>(null);

  // Custom audio file input refs
  const ringtoneFileInputRef = useRef<HTMLInputElement | null>(null);
  const notificationFileInputRef = useRef<HTMLInputElement | null>(null);
  const profileImageInputRef = useRef<HTMLInputElement | null>(null);
  const bgImageInputRef = useRef<HTMLInputElement | null>(null);

  // Sync inputs when user changes
  useEffect(() => {
    if (user) {
      setNameInput(user.displayName || '');
      setStatusInput(user.status || '');
    }
  }, [user]);

  // Clean up audio on unmount or close
  useEffect(() => {
    return () => {
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
        audioPreviewRef.current = null;
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Preferences shorthand
  const currentRingtone = prefs.ringtone || 'memuer';
  const customRingtone = prefs.customRingtone;
  const customRingtoneName = prefs.customRingtoneName || 'Custom Ringtone.mp3';

  const currentNotification = prefs.notificationSound || 'memuer';
  const customNotification = prefs.customNotificationSound;
  const customNotificationName = prefs.customNotificationName || 'Custom Notification.mp3';

  const soundVolume = prefs.soundVolume !== undefined ? prefs.soundVolume : 0.7;
  const ringtoneVolume = prefs.ringtoneVolume !== undefined ? prefs.ringtoneVolume : 0.8;
  const soundEffectsEnabled = prefs.soundEffectsEnabled !== false;

  // Stars & Visuals
  const stopAllAnimations = !!(prefs.stopAllAnimations || prefs.disableAllAnimations);
  const animationLook = prefs.animationLook || (
    themeName === 'midnight' ? 'cyber' :
    themeName === 'forest' ? 'nebula' :
    themeName === 'crimson' ? 'lava' : 'aurora'
  );
  const animatedTheme = stopAllAnimations ? false : (prefs.animatedTheme !== false);
  const starsSpeed = prefs.starsSpeed || 1;
  const cursorFollowStars = prefs.cursorFollowStars !== false;
  const touchSparkles = prefs.touchSparkles !== false;
  const sendOnEnter = prefs.sendOnEnter !== false;

  // Stop audio preview
  const stopAudio = () => {
    if (ringtoneIntervalRef.current) {
      clearInterval(ringtoneIntervalRef.current);
      ringtoneIntervalRef.current = null;
    }
    if (audioPreviewRef.current) {
      try {
        audioPreviewRef.current.pause();
        audioPreviewRef.current.currentTime = 0;
      } catch (_) {}
      audioPreviewRef.current = null;
    }
    setPlayingSoundId(null);
  };

  // Play audio preview with direct Web Audio synthesis + uploaded audio support
  const playAudioPreview = (id: string, isRingtone = false, customDataUrl?: string, volume = 0.8) => {
    if (playingSoundId === id) {
      stopAudio();
      return;
    }

    stopAudio();
    setPlayingSoundId(id);

    if (customDataUrl && (customDataUrl.startsWith('data:audio') || customDataUrl.startsWith('blob:') || customDataUrl.startsWith('http'))) {
      try {
        const audio = new Audio(customDataUrl);
        audio.volume = Math.max(0.05, Math.min(1, volume));
        audio.loop = isRingtone;
        audioPreviewRef.current = audio;
        audio.play().catch(() => {
          if (isRingtone) {
            playRingtoneIteration(id, volume);
            ringtoneIntervalRef.current = setInterval(() => {
              playRingtoneIteration(id, volume);
            }, getRingtonePeriod(id));
          } else {
            playNotificationPreset(id, volume);
          }
        });
        audio.onended = () => {
          if (!isRingtone) setPlayingSoundId(null);
        };
      } catch (_) {
        if (isRingtone) {
          playRingtoneIteration(id, volume);
          ringtoneIntervalRef.current = setInterval(() => {
            playRingtoneIteration(id, volume);
          }, getRingtonePeriod(id));
        } else {
          playNotificationPreset(id, volume);
        }
      }
      return;
    }

    if (isRingtone) {
      playRingtoneIteration(id, volume);
      ringtoneIntervalRef.current = setInterval(() => {
        playRingtoneIteration(id, volume);
      }, getRingtonePeriod(id));
    } else {
      playNotificationPreset(id, volume);
      setTimeout(() => {
        setPlayingSoundId(prev => (prev === id ? null : prev));
      }, 750);
    }
  };

  // Save profile info
  const handleSaveProfile = async () => {
    if (!nameInput.trim()) return;
    setIsSavingName(true);
    try {
      await updateProfile({
        displayName: nameInput.trim(),
        status: statusInput.trim()
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } finally {
      setIsSavingName(false);
    }
  };

  // Upload custom ringtone
  const handleRingtoneUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
      alert(isAr ? 'حجم الملف كبير جداً (الحد الأقصى 4 ميجابايت)' : 'Audio file too large. Maximum size is 4MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64Audio = ev.target?.result as string;
      await updateProfile({
        preferences: {
          ...prefs,
          customRingtone: base64Audio,
          customRingtoneName: file.name
        }
      });
    };
    reader.readAsDataURL(file);
  };

  // Upload custom notification sound
  const handleNotificationUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      alert(isAr ? 'حجم الملف كبير جداً (الحد الأقصى 3 ميجابايت)' : 'Audio file too large. Maximum size is 3MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64Audio = ev.target?.result as string;
      await updateProfile({
        preferences: {
          ...prefs,
          customNotificationSound: base64Audio,
          customNotificationName: file.name
        }
      });
    };
    reader.readAsDataURL(file);
  };

  // Get theme styling
  const getModalTheme = () => {
    switch (themeName) {
      case 'egypt':
        return {
          bg: 'bg-[#0b0704]/98',
          sidebar: 'bg-[#120c06]/90 border-amber-500/30',
          card: 'bg-[#160f07]/90 border-amber-500/25',
          header: 'border-amber-500/30 bg-[#0e0905]/95 text-amber-300',
          accent: 'text-amber-400',
          accentBg: 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-[0_0_15px_rgba(212,175,55,0.2)]',
          border: 'border-amber-500/30',
          goldGlow: 'shadow-[0_0_30px_rgba(212,175,55,0.15)]',
          buttonPrimary: 'bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 text-stone-950 font-black hover:brightness-110'
        };
      case 'luxury':
        return {
          bg: 'bg-[#0a0a0a]/98',
          sidebar: 'bg-[#111111]/90 border-amber-500/20',
          card: 'bg-[#141414]/90 border-amber-500/20',
          header: 'border-amber-500/20 bg-[#0c0c0c]/95 text-amber-200',
          accent: 'text-amber-400',
          accentBg: 'bg-amber-500/15 text-amber-300 border-amber-500/40 shadow-[0_0_15px_rgba(212,175,55,0.15)]',
          border: 'border-amber-500/20',
          goldGlow: 'shadow-[0_0_30px_rgba(212,175,55,0.1)]',
          buttonPrimary: 'bg-gradient-to-r from-amber-400 to-yellow-500 text-black font-black hover:brightness-110'
        };
      case 'midnight':
        return {
          bg: 'bg-[#02050f]/98',
          sidebar: 'bg-[#070e22]/90 border-blue-500/25',
          card: 'bg-[#0b132e]/90 border-blue-500/20',
          header: 'border-blue-500/25 bg-[#040817]/95 text-sky-200',
          accent: 'text-sky-400',
          accentBg: 'bg-blue-500/20 text-sky-300 border-blue-500/40 shadow-[0_0_15px_rgba(56,189,248,0.2)]',
          border: 'border-blue-500/25',
          goldGlow: 'shadow-[0_0_30px_rgba(37,99,235,0.15)]',
          buttonPrimary: 'bg-gradient-to-r from-blue-500 to-sky-500 text-white font-black hover:brightness-110'
        };
      case 'forest':
        return {
          bg: 'bg-[#040d08]/98',
          sidebar: 'bg-[#08180f]/90 border-emerald-500/25',
          card: 'bg-[#0d2216]/90 border-emerald-500/20',
          header: 'border-emerald-500/25 bg-[#06130b]/95 text-emerald-200',
          accent: 'text-emerald-400',
          accentBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_15px_rgba(52,211,153,0.2)]',
          border: 'border-emerald-500/25',
          goldGlow: 'shadow-[0_0_30px_rgba(16,185,129,0.15)]',
          buttonPrimary: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black hover:brightness-110'
        };
      case 'crimson':
        return {
          bg: 'bg-[#0f0406]/98',
          sidebar: 'bg-[#1c080c]/90 border-rose-500/25',
          card: 'bg-[#260c11]/90 border-rose-500/20',
          header: 'border-rose-500/25 bg-[#140609]/95 text-rose-200',
          accent: 'text-rose-400',
          accentBg: 'bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-[0_0_15px_rgba(251,113,133,0.2)]',
          border: 'border-rose-500/25',
          goldGlow: 'shadow-[0_0_30px_rgba(244,63,94,0.15)]',
          buttonPrimary: 'bg-gradient-to-r from-rose-500 to-pink-500 text-white font-black hover:brightness-110'
        };
      case 'liquidglass':
        return {
          bg: 'bg-[#ECEEF3]',
          sidebar: 'liquid-glass liquid-glass--panel border-white/60 rounded-none text-[#111111]',
          card: 'liquid-glass liquid-glass--panel border-white/60 text-[#111111]',
          header: 'liquid-glass liquid-glass--bar border-white/60 text-[#111111] rounded-none',
          accent: 'text-sky-700',
          accentBg: 'liquid-glass--button bg-white/30 text-[#111111] border-white/70 shadow-sm',
          border: 'border-white/65',
          goldGlow: 'shadow-[0_8px_24px_rgba(0,0,0,0.08)]',
          buttonPrimary: 'liquid-glass--button bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold hover:brightness-110'
        };
      default:
        return {
          bg: 'bg-zinc-950/98',
          sidebar: 'bg-zinc-900/90 border-cyan-500/20',
          card: 'bg-zinc-900/80 border-white/10',
          header: 'border-white/10 bg-black/80 text-white',
          accent: 'text-cyan-400',
          accentBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.2)]',
          border: 'border-white/10',
          goldGlow: 'shadow-[0_0_30px_rgba(6,182,212,0.15)]',
          buttonPrimary: 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-bold hover:brightness-110'
        };
    }
  };

  const t = getModalTheme();

  const TABS = [
    { id: 'identity', label: isAr ? 'الملف الشخصي' : 'Identity & Profile', icon: User },
    { id: 'sounds', label: isAr ? 'النغمات والأصوات' : 'Sounds & Ringtones', icon: Music, badge: 'New' },
    { id: 'appearance', label: isAr ? 'المظهر والثيمات' : 'Appearance & FX', icon: Palette },
    { id: 'wallpaper', label: isAr ? 'خلفية المحادثة' : 'Chat Wallpaper', icon: ImageIcon },
    { id: 'security', label: isAr ? 'الأمان والتشفير' : 'Privacy & Vault', icon: Shield },
    { id: 'chat', label: isAr ? 'إعدادات الدردشة' : 'Chat & Controls', icon: MessageSquare },
    { id: 'about', label: isAr ? 'حول النظام والدعم' : 'System & Support', icon: Info }
  ];

  return (
    <motion.div
      initial={isLiquidGlass ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={isLiquidGlass ? undefined : { opacity: 0 }}
      transition={isLiquidGlass ? { duration: 0 } : undefined}
      className={cn(
        "fixed inset-0 z-[150] w-screen h-screen flex flex-col overflow-hidden select-none",
        isLiquidGlass ? "theme-liquidglass" : "backdrop-blur-2xl",
        isLiquidLight ? "text-slate-900 liquid-glass-light-modal theme-light" : "text-white",
        t.bg
      )}
    >
      {/* Top Header Bar */}
      <header className={cn("h-16 sm:h-20 px-4 sm:px-8 border-b flex items-center justify-between shrink-0 z-20 backdrop-blur-md", t.header)}>
        <div className="flex items-center gap-3 sm:gap-4">
          <div className={cn("w-10 h-10 rounded-2xl flex items-center justify-center border shadow-md", t.accentBg)}>
            <Sliders className={cn("w-5 h-5", t.accent)} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-xl font-black tracking-tight">{isAr ? 'الإعدادات والتخصيص الشامل' : 'Settings & Preferences'}</h2>
              <span className={cn("text-[9px] font-mono font-black uppercase tracking-widest px-2 py-0.5 rounded-full border", t.accentBg)}>
                v4.5
              </span>
            </div>
            <p className={cn("text-[11px] hidden sm:block", isLiquidLight ? "text-slate-600" : "text-zinc-400")}>
              {isAr ? 'تخصيص كامل للهوية والنغمات والأصوات والثيمات وخلفيات الشاشة' : 'Customize identity, ringtones, custom audio, visual FX, and encryption'}
            </p>
          </div>
        </div>

        {/* Search & Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="relative hidden md:block">
            <Search className={cn("w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2", isLiquidLight ? "text-slate-500" : "text-zinc-400")} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'بحث في الإعدادات...' : 'Search settings...'}
              className={cn(
                "w-48 lg:w-64 pl-9 pr-4 py-1.5 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-cyan-400",
                isLiquidGlass && "liquid-glass--input",
                isLiquidLight
                  ? "bg-white/70 border border-white/80 text-slate-900 placeholder:text-slate-500"
                  : "bg-white/5 border border-white/10 text-white placeholder:text-zinc-500"
              )}
            />
          </div>

          <button
            onClick={onClose}
            className={cn(
              "p-2.5 sm:p-3 active:scale-95 rounded-2xl transition-all shadow-md cursor-pointer",
              isLiquidGlass && "liquid-glass--button",
              isLiquidLight
                ? "bg-white/70 hover:bg-white/90 border border-white/80 text-slate-700 hover:text-slate-950"
                : "bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white"
            )}
            title={isAr ? 'إغلاق الإعدادات' : 'Close Settings (Esc)'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Fullscreen Workspace */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* Navigation Sidebar */}
        <aside className={cn(
          "w-full md:w-72 lg:w-80 border-b md:border-b-0 md:border-r shrink-0 flex md:flex-col overflow-x-auto md:overflow-y-auto custom-scrollbar p-2 sm:p-4 gap-1.5 sm:gap-2",
          t.sidebar
        )}>
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  stopAudio();
                  setActiveTab(tab.id as TabType);
                }}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold transition-all whitespace-nowrap shrink-0 md:w-full text-left group cursor-pointer",
                  isLiquidGlass && "liquid-glass--button",
                  isActive 
                    ? cn(t.accentBg, "scale-[1.01]")
                    : isLiquidLight
                      ? "text-slate-700 hover:text-slate-950 hover:bg-white/60 border border-transparent"
                      : "text-zinc-300 hover:text-white hover:bg-white/5 border border-transparent"
                )}
              >
                <div className={cn(
                  "p-2 rounded-xl border transition-all",
                  isActive
                    ? (isLiquidLight ? "bg-white/70 border-white" : "bg-white/10 border-white/20")
                    : (isLiquidLight ? "bg-white/50 border-white/70" : "bg-white/5 border-white/5 group-hover:border-white/10")
                )}>
                  <Icon className={cn("w-4 h-4", isActive ? t.accent : (isLiquidLight ? "text-slate-600" : "text-zinc-400"))} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="truncate">{tab.label}</span>
                    {tab.badge && (
                      <span className={cn(
                        "ml-2 text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full border",
                        isLiquidLight ? "bg-emerald-500/20 text-emerald-800 border-emerald-500/40" : "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                      )}>
                        {tab.badge}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className={cn("w-3.5 h-3.5 hidden md:block opacity-0 group-hover:opacity-100 transition-opacity", isActive && "opacity-100")} />
              </button>
            );
          })}

          {/* Contact Support link at bottom of sidebar on desktop */}
          <div className={cn("mt-auto hidden md:block pt-4 border-t", isLiquidLight ? "border-slate-300/60" : "border-white/10")}>
            <button
              onClick={() => {
                onClose();
                onOpenContactModal();
              }}
              className={cn(
                "w-full py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer",
                isLiquidGlass && "liquid-glass--button",
                isLiquidLight
                  ? "bg-white/60 hover:bg-white/85 border border-white/80 text-slate-800 hover:text-slate-950"
                  : "bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white"
              )}
            >
              <Mail className="w-4 h-4 text-pink-500" />
              <span>{isAr ? 'تواصل مع الدعم الفني' : 'Contact Support & Help'}</span>
            </button>
          </div>
        </aside>

        {/* Content Viewport */}
        <main className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-8 lg:p-10 space-y-8 max-w-5xl mx-auto w-full">
          
          {/* Active Monthly Update Announcement inside Settings (Preserved on top of options so main screen stays clear) */}
          {monthlyAnnouncement?.active && (
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-700 p-4 sm:p-5 text-white shadow-[0_12px_40px_rgba(16,185,129,0.45)] border-emerald-300/50 backdrop-blur-xl animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 shadow-lg text-white backdrop-blur-md">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-black uppercase tracking-widest text-emerald-100 px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-400/30">
                        {isAr ? 'إعلان التحديث الرسمي' : 'Official Update Notice'}
                      </span>
                      <span className="text-[10px] text-emerald-200/90 font-mono hidden sm:inline">
                        • {isAr ? 'تم نقله هنا لعدم حجب الشاشة الرئيسية' : 'Preserved in Settings'}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-black tracking-tight text-white font-display drop-shadow-sm">
                      {monthlyAnnouncement.title || "New updates are coming to Memuer"}
                    </h3>
                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="text-xs font-mono font-bold lowercase tracking-wider text-emerald-100 shrink-0">
                        loading...
                      </span>
                      <LoadingTube className="h-4 sm:h-5 max-w-xs flex-1" />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('memuer:open-official-announcement-modal'));
                    }}
                    className="px-3.5 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all border border-white/35 flex items-center gap-1.5 cursor-pointer shadow-md hover:border-white/60 active:scale-95"
                  >
                    <Info className="w-3.5 h-3.5 text-white" />
                    <span>{isAr ? 'عرض التفاصيل' : 'Official Notice'}</span>
                  </button>

                  <button
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('memuer:restore-announcement'));
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-white text-emerald-950 hover:bg-emerald-50 text-xs font-black transition-all border border-white flex items-center gap-1.5 cursor-pointer shadow-lg active:scale-95"
                    title={isAr ? 'إعادة الإعلان إلى الشاشة الرئيسية' : 'Show on Main Screen'}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-800" />
                    <span>{isAr ? 'إظهار بالرئيسية' : 'Show on Screen'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: IDENTITY & PROFILE */}
          {activeTab === 'identity' && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight">{isAr ? 'الملف الشخصي والهوية' : 'Identity & Public Profile'}</h3>
                <p className="text-xs text-zinc-400 mt-1">{isAr ? 'إدارة اسمك المستعار، الصورة الشخصية، والحالة' : 'Manage your avatar, display name, and broadcast status.'}</p>
              </div>

              {/* Avatar & Photo Card */}
              <div className={cn("p-6 rounded-3xl border flex flex-col sm:flex-row items-center gap-6 shadow-xl", t.card)}>
                <div className="relative group">
                  <img 
                    src={user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid}`} 
                    className={cn(
                      "w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 shadow-2xl transition-transform group-hover:scale-105",
                      t.border,
                      uploading && "opacity-50 animate-pulse"
                    )}
                    referrerPolicy="no-referrer"
                  />
                  <div 
                    onClick={() => profileImageInputRef.current?.click()}
                    className="absolute inset-0 bg-black/60 rounded-full opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity cursor-pointer text-white"
                  >
                    <Camera className="w-6 h-6 mb-1" />
                    <span className="text-[9px] font-black uppercase">{isAr ? 'تغيير' : 'Change'}</span>
                  </div>
                  <input 
                    type="file" 
                    ref={profileImageInputRef} 
                    className="hidden" 
                    accept="image/*"
                    onChange={handleProfilePhotoChange} 
                  />
                </div>

                <div className="space-y-2 text-center sm:text-left flex-1">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h4 className="text-xl font-black text-white">{user?.displayName || 'Anonymous User'}</h4>
                    {user?.isAdmin && (
                      <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        {isAr ? 'مشرف النظام' : 'System Admin'}
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-widest bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      ● {isAr ? 'متصل' : 'Online'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 font-mono break-all">{user?.email || `ID: ${user?.uid?.slice(0, 16)}...`}</p>
                  
                  <div className="pt-2 flex flex-wrap gap-2 justify-center sm:justify-start">
                    <button
                      onClick={() => profileImageInputRef.current?.click()}
                      className="px-4 py-2 bg-white/10 hover:bg-white/15 active:scale-95 border border-white/10 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploading ? (isAr ? 'جاري الرفع...' : 'Uploading...') : (isAr ? 'رفع صورة جديدة' : 'Upload New Photo')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Name and Status Form */}
              <div className={cn("p-6 rounded-3xl border space-y-4 shadow-xl", t.card)}>
                <h4 className="text-sm font-black uppercase tracking-wider text-zinc-300">{isAr ? 'البيانات الشخصية' : 'Personal Information'}</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">{isAr ? 'اسم العرض' : 'Display Name'}</label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder={isAr ? 'اسمك هنا...' : 'Your display name...'}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">{isAr ? 'الحالة أو السيرة' : 'Status / Bio Quote'}</label>
                    <input
                      type="text"
                      value={statusInput}
                      onChange={(e) => setStatusInput(e.target.value)}
                      placeholder={isAr ? 'الحالة الحالية...' : 'Available, Encrypting...'}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2">
                  {handleLogout && (
                    <button
                      onClick={() => {
                        onClose();
                        handleLogout();
                      }}
                      className="px-4 py-3 rounded-2xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/25 text-red-400 text-xs font-bold transition-all flex items-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>{isAr ? 'تسجيل الخروج' : 'Log Out / Terminate Session'}</span>
                    </button>
                  )}

                  <button
                    onClick={handleSaveProfile}
                    disabled={isSavingName}
                    className={cn(
                      "px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg ml-auto",
                      t.buttonPrimary
                    )}
                  >
                    {saveSuccess ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>{isAr ? 'تم الحفظ بنجاح!' : 'Saved Successfully!'}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isSavingName ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ التغييرات' : 'Save Changes')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SOUNDS & RINGTONES (NEW & ENRICHED) */}
          {activeTab === 'sounds' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight">{isAr ? 'تخصيص النغمات والأصوات' : 'Ringtones & Notification Sounds'}</h3>
                <p className="text-xs text-zinc-400 mt-1">
                  {isAr 
                    ? 'اختر من باقة النغمات المدمجة، أو ارفع نغمتك وصوت الإشعارات المفضل لديك مع تحكم كامل بالصوت' 
                    : 'Choose from high-fidelity built-in sounds, upload your own MP3/WAV tracks, and adjust sound levels.'}
                </p>
              </div>

              {/* Master Volume & Sound Effects Toggle */}
              <div className={cn("p-6 rounded-3xl border space-y-6 shadow-xl", t.card)}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("p-3 rounded-2xl border", t.accentBg)}>
                      <Volume2 className={cn("w-5 h-5", t.accent)} />
                    </div>
                    <div>
                      <h4 className="text-sm font-black">{isAr ? 'الأصوات والتأثيرات الصوتية' : 'Sound Effects & Alerts'}</h4>
                      <p className="text-xs text-zinc-400">{isAr ? 'تشغيل أو كتم الأصوات العامة والنغمات في المنصة' : 'Enable audio feedback for calls, notifications, and alerts.'}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => updateProfile({ preferences: { ...prefs, soundEffectsEnabled: !soundEffectsEnabled } })}
                    className={cn(
                      "px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all shrink-0",
                      soundEffectsEnabled ? t.accentBg : "bg-white/5 border-white/10 text-zinc-400"
                    )}
                  >
                    {soundEffectsEnabled ? (isAr ? 'مفعل (ON)' : 'ENABLED') : (isAr ? 'مكتوم (OFF)' : 'MUTED')}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
                  {/* Notification Volume Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold flex items-center gap-1.5">
                        <Bell className="w-3.5 h-3.5 text-zinc-400" />
                        {isAr ? 'صوت الإشعارات' : 'Notification Volume'}
                      </span>
                      <span className="font-mono text-zinc-400">{Math.round(soundVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={soundVolume}
                      onChange={(e) => updateProfile({ preferences: { ...prefs, soundVolume: parseFloat(e.target.value) } })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  {/* Ringtone Volume Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold flex items-center gap-1.5">
                        <Music className="w-3.5 h-3.5 text-zinc-400" />
                        {isAr ? 'صوت رنين المكالمات' : 'Ringtone Volume'}
                      </span>
                      <span className="font-mono text-zinc-400">{Math.round(ringtoneVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={ringtoneVolume}
                      onChange={(e) => updateProfile({ preferences: { ...prefs, ringtoneVolume: parseFloat(e.target.value) } })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: CALL RINGTONES */}
              <div className={cn("p-6 rounded-3xl border space-y-6 shadow-xl", t.card)}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Music className={cn("w-5 h-5", t.accent)} />
                    <h4 className="text-base font-black tracking-tight">{isAr ? 'نغمة رنين المكالمات الواردة' : 'Incoming Call Ringtone'}</h4>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
                    {customRingtone ? (isAr ? 'نغمة مخصصة مفعلة' : 'Custom Track Active') : `${RINGTONE_PRESETS.find(p => p.id === currentRingtone)?.name || 'Default'}`}
                  </span>
                </div>

                {/* Custom Ringtone Upload Card */}
                <div className={cn(
                  "p-4 rounded-2xl border-2 border-dashed transition-all flex flex-col sm:flex-row items-center justify-between gap-4",
                  customRingtone ? "bg-amber-500/10 border-amber-500/40" : "bg-white/5 border-white/10 hover:border-white/20"
                )}>
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                      <Upload className="w-5 h-5 text-amber-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-white truncate">
                        {customRingtone ? customRingtoneName : (isAr ? 'رفع نغمة مخصصة من جهازك' : 'Upload Custom Ringtone File')}
                      </p>
                      <p className="text-[10px] text-zinc-400">MP3, WAV, AAC, M4A (Max 4MB)</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    {customRingtone && (
                      <>
                        <button
                          onClick={() => playAudioPreview('custom_ringtone', true, customRingtone, ringtoneVolume)}
                          className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                          {playingSoundId === 'custom_ringtone' ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                          <span>{playingSoundId === 'custom_ringtone' ? (isAr ? 'إيقاف' : 'Stop') : (isAr ? 'استماع' : 'Play')}</span>
                        </button>

                        <button
                          onClick={() => {
                            stopAudio();
                            updateProfile({
                              preferences: {
                                ...prefs,
                                customRingtone: '',
                                customRingtoneName: ''
                              }
                            });
                          }}
                          className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl transition-all"
                          title={isAr ? 'حذف النغمة المخصصة' : 'Remove Custom Ringtone'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => ringtoneFileInputRef.current?.click()}
                      className="px-4 py-2 bg-white/10 hover:bg-white/15 active:scale-95 border border-white/15 rounded-xl text-xs font-bold text-white transition-all flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{customRingtone ? (isAr ? 'تغيير الملف' : 'Replace File') : (isAr ? 'اختر ملف' : 'Choose Audio')}</span>
                    </button>

                    <input
                      type="file"
                      ref={ringtoneFileInputRef}
                      className="hidden"
                      accept="audio/*"
                      onChange={handleRingtoneUpload}
                    />
                  </div>
                </div>

                {/* Ringtone Presets Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {RINGTONE_PRESETS.map((preset) => {
                    const isSelected = !customRingtone && currentRingtone === preset.id;
                    const isPlaying = playingSoundId === preset.id;

                    return (
                      <div
                        key={preset.id}
                        onClick={() => {
                          updateProfile({
                            preferences: {
                              ...prefs,
                              ringtone: preset.id,
                              customRingtone: ''
                            }
                          });
                        }}
                        className={cn(
                          "p-3.5 rounded-2xl border transition-all cursor-pointer relative group flex flex-col justify-between h-28",
                          isSelected 
                            ? cn(t.accentBg, "scale-[1.02]") 
                            : "bg-white/5 border-white/5 hover:border-white/15 hover:bg-white/10"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h5 className="text-xs font-black truncate">{isAr ? preset.arName : preset.name}</h5>
                            <p className="text-[10px] text-zinc-400 line-clamp-2 mt-0.5">{isAr ? preset.arDescription : preset.description}</p>
                          </div>
                          {isSelected && (
                            <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)] shrink-0" />
                          )}
                        </div>

                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5" onClick={(e) => e.stopPropagation()}>
                          <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest">{preset.category}</span>
                          <button
                            onClick={() => playAudioPreview(preset.id, true, undefined, ringtoneVolume)}
                            className={cn(
                              "p-1.5 rounded-xl border transition-all flex items-center gap-1 text-[10px] font-bold",
                              isPlaying 
                                ? "bg-amber-500 text-black border-amber-400 shadow-md" 
                                : "bg-white/10 hover:bg-white/20 border-white/10 text-white"
                            )}
                            title={isPlaying ? "Stop Preview" : "Play Preview"}
                          >
                            {isPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                            <span>{isPlaying ? (isAr ? 'إيقاف' : 'Stop') : (isAr ? 'معاينة' : 'Preview')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SECTION: NOTIFICATION SOUNDS */}
              <div className={cn("p-6 rounded-3xl border space-y-6 shadow-xl", t.card)}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Bell className={cn("w-5 h-5", t.accent)} />
                    <h4 className="text-base font-black tracking-tight">{isAr ? 'صوت إشعار الرسائل والتنبيهات' : 'Message Notification Sound'}</h4>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
                    {customNotification ? (isAr ? 'صوت مخصص مفعل' : 'Custom Sound Active') : `${NOTIFICATION_PRESETS.find(p => p.id === currentNotification)?.name || 'Default'}`}
                  </span>
                </div>

                {/* Custom Notification Upload Card */}
                <div className={cn(
                  "p-4 rounded-2xl border-2 border-dashed transition-all flex flex-col sm:flex-row items-center justify-between gap-4",
                  customNotification ? "bg-cyan-500/10 border-cyan-500/40" : "bg-white/5 border-white/10 hover:border-white/20"
                )}>
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                      <Upload className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-white truncate">
                        {customNotification ? customNotificationName : (isAr ? 'رفع صوت إشعار مخصص' : 'Upload Custom Notification Sound')}
                      </p>
                      <p className="text-[10px] text-zinc-400">MP3, WAV, AAC (Max 3MB)</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    {customNotification && (
                      <>
                        <button
                          onClick={() => playAudioPreview('custom_notif', false, customNotification, soundVolume)}
                          className="px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                          {playingSoundId === 'custom_notif' ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                          <span>{playingSoundId === 'custom_notif' ? (isAr ? 'إيقاف' : 'Stop') : (isAr ? 'تجربة' : 'Test')}</span>
                        </button>

                        <button
                          onClick={() => {
                            stopAudio();
                            updateProfile({
                              preferences: {
                                ...prefs,
                                customNotificationSound: '',
                                customNotificationName: ''
                              }
                            });
                          }}
                          className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl transition-all"
                          title={isAr ? 'حذف الصوت المخصص' : 'Remove Custom Sound'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => notificationFileInputRef.current?.click()}
                      className="px-4 py-2 bg-white/10 hover:bg-white/15 active:scale-95 border border-white/15 rounded-xl text-xs font-bold text-white transition-all flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{customNotification ? (isAr ? 'تغيير الملف' : 'Replace File') : (isAr ? 'اختر ملف' : 'Choose Audio')}</span>
                    </button>

                    <input
                      type="file"
                      ref={notificationFileInputRef}
                      className="hidden"
                      accept="audio/*"
                      onChange={handleNotificationUpload}
                    />
                  </div>
                </div>

                {/* Notification Presets Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {NOTIFICATION_PRESETS.map((preset) => {
                    const isSelected = !customNotification && currentNotification === preset.id;
                    const isPlaying = playingSoundId === preset.id;

                    return (
                      <div
                        key={preset.id}
                        onClick={() => {
                          updateProfile({
                            preferences: {
                              ...prefs,
                              notificationSound: preset.id,
                              customNotificationSound: ''
                            }
                          });
                        }}
                        className={cn(
                          "p-3.5 rounded-2xl border transition-all cursor-pointer relative group flex flex-col justify-between h-28",
                          isSelected 
                            ? cn(t.accentBg, "scale-[1.02]") 
                            : "bg-white/5 border-white/5 hover:border-white/15 hover:bg-white/10"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h5 className="text-xs font-black truncate">{isAr ? preset.arName : preset.name}</h5>
                            <p className="text-[10px] text-zinc-400 line-clamp-2 mt-0.5">{isAr ? preset.arDescription : preset.description}</p>
                          </div>
                          {isSelected && (
                            <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)] shrink-0" />
                          )}
                        </div>

                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5" onClick={(e) => e.stopPropagation()}>
                          <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest">{preset.category}</span>
                          <button
                            onClick={() => playAudioPreview(preset.id, false, undefined, soundVolume)}
                            className={cn(
                              "p-1.5 rounded-xl border transition-all flex items-center gap-1 text-[10px] font-bold",
                              isPlaying 
                                ? "bg-cyan-500 text-black border-cyan-400 shadow-md" 
                                : "bg-white/10 hover:bg-white/20 border-white/10 text-white"
                            )}
                            title={isPlaying ? "Stop" : "Test Sound"}
                          >
                            {isPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                            <span>{isPlaying ? (isAr ? 'إيقاف' : 'Stop') : (isAr ? 'تجربة' : 'Test')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SECTION: BACKGROUND & OS SYSTEM NOTIFICATIONS */}
              <div className={cn("p-6 rounded-3xl border space-y-4 shadow-xl", t.card)}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <Smartphone className="w-5 h-5 text-emerald-400 animate-pulse" />
                    <div>
                      <h4 className="text-base font-black tracking-tight text-white">
                        {isAr ? 'إشعارات النظام وخلفية الجهاز' : 'System & Background OS Notifications'}
                      </h4>
                      <p className="text-xs text-zinc-400">
                        {isAr 
                          ? 'استلام تنبيهات الرسائل والمكالمات الفائتة على شاشة القفل ودُرج النظام حتى عند تصغير أو عدم تواجدك بالموقع.'
                          : 'Receive real-time alerts on your device lockscreen and notification drawer when away or minimized.'}
                      </p>
                    </div>
                  </div>

                  <span className={cn(
                    "px-3 py-1 rounded-full text-xs font-mono font-black uppercase tracking-wider border",
                    notifPermission === 'granted' 
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" 
                      : notifPermission === 'denied'
                        ? "bg-red-500/15 border-red-500/40 text-red-400"
                        : "bg-amber-500/15 border-amber-500/40 text-amber-300"
                  )}>
                    {notifPermission === 'granted' 
                      ? (isAr ? '● مفعل بالنظام' : '● System Enabled') 
                      : notifPermission === 'denied'
                        ? (isAr ? '✕ محظور بالمتصفح' : '✕ Blocked in Browser')
                        : (isAr ? '! يتطلب الموافقة' : '! Permission Required')}
                  </span>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
                  <p className="text-xs text-zinc-300 max-w-md">
                    {notifPermission === 'granted'
                      ? (isAr ? 'إشعارات الخلفية مفعلة بنجاح على هذا المتصفح. يمكنك إرسال إشعار تجريبي لاختبار ظهور الإشعارات.' : 'Background alerts are active on this browser. Click below to fire a test notification card.')
                      : (isAr ? 'اضغط على زر التفعيل أدناه لمنح المتصفح الإذن بإرسال إشعارات النظام عند مغادرة الصفحة.' : 'Click below to allow system notifications so Memuer alerts you when minimized or in background.')}
                  </p>

                  <div className="flex items-center gap-2">
                    {notifPermission !== 'granted' && (
                      <button
                        type="button"
                        onClick={handleRequestNotifPermission}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-black uppercase tracking-wider shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
                      >
                        {isAr ? 'تفعيل إشعارات النظام الآن' : 'Enable System Notifications'}
                      </button>
                    )}

                    {notifPermission === 'granted' && onSendTestNotification && (
                      <button
                        type="button"
                        onClick={onSendTestNotification}
                        className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                      >
                        <Bell className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{isAr ? 'إرسال إشعار تجريبي للنظام' : 'Test Background Alert'}</span>
                      </button>
                    )}

                    {notifPermission === 'granted' && onTriggerAIPush && (
                      <button
                        type="button"
                        onClick={onTriggerAIPush}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-blue-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer active:scale-95 shadow-md"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{isAr ? 'اختبار إشعار الذكاء الاصطناعي (Gemini)' : 'Test Gemini AI Push'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: APPEARANCE & THEMES */}
          {activeTab === 'appearance' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight">{isAr ? 'المظهر والثيمات والتأثيرات' : 'Appearance & Visual Atmosphere'}</h3>
                <p className="text-xs text-zinc-400 mt-1">{isAr ? 'اختر النمط البصري للمنصة، حركة نجوم السايبر، ولمعان الشاشة' : 'Select color theme palette, cyber stars speed, and magnetic touch particle effects.'}</p>
              </div>

              {/* Lite Mode for Low-End Devices (/lite) */}
              <div className={cn(
                "p-5 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl",
                isLiteMode ? "bg-amber-500/15 border-amber-500/60 shadow-[0_0_30px_rgba(245,158,11,0.2)]" : "bg-white/5 border-white/10"
              )}>
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <Zap className={cn("w-5 h-5", isLiteMode ? "text-amber-400 fill-current" : "text-zinc-400")} />
                    <span className="text-sm font-black text-white">
                      {isAr ? 'الوضع الخفيف للأجهزة الضعيفة (Lite Mode)' : 'Lite Mode for Low-End Devices (/lite)'}
                    </span>
                    {isLiteMode && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-400 text-black">
                        {isAr ? 'مفعل' : 'Active'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-300 leading-snug">
                    {isAr 
                      ? 'تعطيل كافة التأثيرات والرسوم المتحركة وفلاتر التغبيش، وعرض ألوان الثيمات الأساسية بشكل مسطح ونقي، وتقليل طلبات الشبكة لتوفير استهلاك المعالج والبطارية.' 
                      : 'Disables all animations, backdrop blurs, and particle systems. Renders flat solid theme colors and reduces background API calls to maximize performance on low-end hardware.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleLiteMode?.()}
                  className={cn(
                    "px-4 py-2.5 rounded-xl text-xs font-mono font-black border transition-all shrink-0 shadow-md cursor-pointer active:scale-95",
                    isLiteMode
                      ? "bg-amber-500 text-black border-amber-400 hover:bg-amber-400"
                      : "bg-white/10 border-white/20 text-zinc-300 hover:bg-white/20 hover:text-white"
                  )}
                >
                  {isLiteMode 
                    ? (isAr ? '✓ مفعل (انقر للتعطيل)' : '✓ LITE MODE ACTIVE') 
                    : (isAr ? 'تفعيل الوضع الخفيف' : 'ENABLE LITE MODE')}
                </button>
              </div>

              {/* Stop All Animations (Solid Color Only) Switch */}
              <div className={cn(
                "p-5 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl",
                stopAllAnimations ? "bg-amber-500/15 border-amber-500/50 shadow-[0_0_25px_rgba(245,158,11,0.15)]" : "bg-white/5 border-white/10"
              )}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-white">
                      {isAr ? 'إيقاف جميع التأثيرات والحركات (عرض اللون الثابت فقط)' : 'Stop All Animations (Solid Color Only)'}
                    </span>
                    {stopAllAnimations && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-400 text-black">
                        {isAr ? 'مفعل' : 'Active'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400 leading-snug">
                    {isAr 
                      ? 'تعطيل كافة التأثيرات والنجوم المتحركة والكرات المضيئة وعرض ألوان الثيمات الأساسية بشكل ثابت وسلس وخفيف.' 
                      : 'Disable all floating orbs, stars, particles, and animated gradients. Displays only clean solid theme colors.'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    const nextVal = !stopAllAnimations;
                    updateProfile({
                      preferences: {
                        ...prefs,
                        stopAllAnimations: nextVal,
                        disableAllAnimations: nextVal,
                        animatedTheme: !nextVal
                      }
                    });
                  }}
                  className={cn(
                    "px-4 py-2.5 rounded-xl text-xs font-mono font-black border transition-all shrink-0 shadow-md cursor-pointer",
                    stopAllAnimations 
                      ? "bg-amber-500 text-black border-amber-400 hover:bg-amber-400" 
                      : "bg-white/10 border-white/20 text-zinc-300 hover:bg-white/20 hover:text-white"
                  )}
                >
                  {stopAllAnimations 
                    ? (isAr ? '✓ تم إيقاف الحركات' : '✓ ANIMATIONS STOPPED') 
                    : (isAr ? 'إيقاف جميع الحركات' : 'STOP ALL ANIMATIONS')}
                </button>
              </div>

              {/* Theme Selector */}
              <div className={cn("p-6 rounded-3xl border space-y-4 shadow-xl", t.card)}>
                <div className="flex items-center justify-between">
                  <h4 className={cn("text-sm font-black uppercase tracking-wider", isLiquidLight ? "text-slate-700" : "text-zinc-300")}>{isAr ? 'أنماط الثيمات المتاحة' : 'Available Color Schemes'}</h4>
                  {themeName === 'liquidglass' && (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold border bg-white/40 text-[#111111] border-white/75">
                      {isAr ? 'زجاج سائل iOS • نشط دائماً' : 'iOS Liquid Glass • Always Active'}
                    </span>
                  )}
                </div>
                
                {/* Quick Launch Theme Studio Banner */}
                {onOpenThemeStudio && (
                  <div className={cn(
                    "p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg",
                    isLiquidLight ? "bg-gradient-to-r from-cyan-500/15 via-blue-500/15 to-indigo-500/15 border-cyan-500/35" : "bg-gradient-to-r from-cyan-500/15 via-indigo-500/15 to-purple-500/15 border-cyan-500/30"
                  )}>
                    <div className="flex items-center gap-3 text-center sm:text-left">
                      <div className={cn("w-10 h-10 rounded-xl border flex items-center justify-center shrink-0", isLiquidLight ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-700" : "bg-cyan-500/20 border-cyan-400/40 text-cyan-300")}>
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className={cn("text-xs font-black flex items-center gap-2 justify-center sm:justify-start", isLiquidLight ? "text-slate-900" : "text-white")}>
                          <span>{isAr ? 'استوديو الثيمات المباشر مع المعاينة الحية' : 'Next-Gen Theme Studio & Live Bubble Preview'}</span>
                          <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-black text-[9px] font-mono font-black">NEW</span>
                        </h5>
                        <p className={cn("text-[11px]", isLiquidLight ? "text-slate-600" : "text-zinc-300")}>
                          {isAr ? 'جرّب الثيمات وشاهد شكل فقاعات المحادثة في الوقت الفعلي مع تحكم كامل' : 'Interactive preview canvas for bubbles, glass depth, and instant sound chimes.'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={onOpenThemeStudio}
                      className={cn(
                        "px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md shrink-0 cursor-pointer active:scale-95",
                        isLiquidGlass && "liquid-glass--button"
                      )}
                    >
                      {isAr ? 'فتح استوديو الثيمات' : 'Open Theme Studio'}
                    </button>
                  </div>
                )}

                {/* Light & Dark Mode Switcher */}
                <div className={cn(
                  "p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl",
                  isLiquidLight ? "bg-white/60 border-white/80" : "bg-white/5 border-white/10"
                )}>
                  <div className="space-y-1">
                    <p className={cn("text-sm font-black flex items-center gap-2", isLiquidLight ? "text-slate-900" : "text-white")}>
                      {themeMode === 'light' ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-indigo-400" />}
                      <span>{isAr ? 'نمط المظهر (داكن / فاتح)' : 'Appearance Mode (Dark / Light)'}</span>
                    </p>
                    <p className={cn("text-xs", isLiquidLight ? "text-slate-600" : "text-zinc-400")}>
                      {isAr ? 'التبديل بين النمط الليلي الصلب والنمط النهاري الفاتح مع إطارات دقيقة بدون تشويش' : 'Switch between clean solid dark canvas and crisp daylight white canvas.'}
                    </p>
                  </div>
                  <div className={cn(
                    "flex items-center gap-1.5 p-1 rounded-xl border shrink-0",
                    isLiquidLight ? "bg-slate-200/70 border-white/80" : "bg-black/40 border-white/10"
                  )}>
                    <button
                      type="button"
                      onClick={() => onToggleThemeMode ? onToggleThemeMode('dark') : updateProfile({ preferences: { ...prefs, themeMode: 'dark' } })}
                      className={cn(
                        "px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
                        themeMode === 'dark' ? "bg-indigo-600 text-white shadow-md scale-105" : (isLiquidLight ? "text-slate-700 hover:text-slate-950" : "text-zinc-400 hover:text-white")
                      )}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      <span>{isAr ? 'داكن (الافتراضي)' : 'Dark (Default)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleThemeMode ? onToggleThemeMode('light') : updateProfile({ preferences: { ...prefs, themeMode: 'light' } })}
                      className={cn(
                        "px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
                        themeMode === 'light' ? "bg-amber-500 text-slate-950 shadow-md scale-105" : "text-zinc-400 hover:text-white"
                      )}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      <span>{isAr ? 'فاتح' : 'Light'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {[
                    { id: 'memuermagic', name: 'Memuer Magic', arName: 'ميمور ماجيك ✨', color: 'from-[#5EC8FF] via-[#3B82F6] to-[#A855F7]', border: 'border-[#5EC8FF]' },
                    { id: 'midnight', name: 'Midnight Cyber', arName: 'أزرق منتصف الليل', color: 'from-blue-600 to-sky-400', border: 'border-blue-400' },
                    { id: 'luxury', name: 'Luxury Gold', arName: 'الذهب الملكي', color: 'from-amber-400 to-yellow-600', border: 'border-amber-400' },
                    ...(isEgyptUnlocked ? [{
                      id: 'egypt',
                      name: 'Pharaonic Egypt 🏺',
                      arName: 'مصر الفرعونية 🏺',
                      color: 'from-amber-500 via-yellow-600 to-stone-900',
                      border: 'border-yellow-500',
                      isSecret: true
                    }] : []),
                    { id: 'forest', name: 'Emerald Forest', arName: 'زمرد الغابة', color: 'from-emerald-500 to-teal-700', border: 'border-emerald-400' },
                    { id: 'crimson', name: 'Crimson Rose', arName: 'قرمزي ملكي', color: 'from-rose-500 to-pink-600', border: 'border-rose-400' },
                    { id: 'vibrant', name: 'Vibrant Neon', arName: 'نيون متوهج', color: 'from-fuchsia-500 to-purple-600', border: 'border-fuchsia-400' },
                    { id: 'liquidglass', name: 'Liquid Glass', arName: 'الزجاج السائل', color: 'from-cyan-500 to-indigo-600', border: 'border-cyan-400' }
                  ].map((theme) => {
                    const isCurrent = themeName === theme.id;
                    return (
                      <div
                        key={theme.id}
                        onClick={() => {
                          setThemeName(theme.id);
                          updateProfile({ preferences: { ...prefs, theme: theme.id } });
                        }}
                        className={cn(
                          "p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group space-y-3",
                          isLiquidGlass && "liquid-glass--button",
                          isCurrent ? cn(t.accentBg, "scale-105 shadow-lg") : isLiquidLight ? "bg-white/60 border-white/80 hover:bg-white/85" : "bg-white/5 border-white/5 hover:border-white/20 hover:bg-white/10",
                          theme.isSecret && "border-amber-500/40 bg-amber-500/5 shadow-[0_0_20px_rgba(212,175,55,0.15)]"
                        )}
                      >
                        <div className={cn("w-full h-8 rounded-xl bg-gradient-to-r shadow-inner", theme.color)} />
                        <div className="flex items-center justify-between">
                          <p className={cn("text-xs font-bold truncate", isLiquidLight ? "text-slate-900" : "text-white")}>{isAr ? theme.arName : theme.name}</p>
                          {isCurrent && <Check className={cn("w-4 h-4", isLiquidLight ? "text-cyan-700" : "text-white")} />}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* UI Geometry & Glass Controls */}
                <div className={cn("grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t", isLiquidLight ? "border-slate-300/60" : "border-white/10")}>
                  {/* Glass Blur */}
                  <div className={cn("p-3.5 rounded-2xl border space-y-2", isLiquidLight ? "bg-white/60 border-white/80" : "bg-white/5 border-white/10")}>
                    <span className={cn("text-xs font-bold block", isLiquidLight ? "text-slate-800" : "text-zinc-300")}>{isAr ? 'عمق زجاج الواجهة' : 'Glass Blur Depth'}</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(['subtle', 'balanced', 'deep'] as const).map(b => (
                        <button
                          key={b}
                          onClick={() => handleApplyGlassBlur(b)}
                          className={cn(
                            "py-1.5 px-1 rounded-xl text-[10px] font-bold transition-all cursor-pointer",
                            (prefs.glassBlur || 'balanced') === b ? "bg-cyan-500 text-black font-black" : isLiquidLight ? "bg-slate-200/70 text-slate-700 hover:text-slate-950" : "bg-white/5 text-zinc-400 hover:text-white"
                          )}
                        >
                          {b === 'subtle' ? (isAr ? 'خفيف' : 'Subtle') : b === 'balanced' ? (isAr ? 'متوازن' : 'Balanced') : (isAr ? 'عميق' : 'Deep')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bubble Geometry */}
                  <div className={cn("p-3.5 rounded-2xl border space-y-2", isLiquidLight ? "bg-white/60 border-white/80" : "bg-white/5 border-white/10")}>
                    <span className={cn("text-xs font-bold block", isLiquidLight ? "text-slate-800" : "text-zinc-300")}>{isAr ? 'شكل فقاعات الرسائل' : 'Bubble Geometry'}</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(['modern', 'pill', 'technical'] as const).map(s => (
                        <button
                          key={s}
                          onClick={() => handleApplyBubbleRadius(s)}
                          className={cn(
                            "py-1.5 px-1 rounded-xl text-[10px] font-bold transition-all cursor-pointer",
                            (prefs.bubbleCornerRadius || 'modern') === s ? "bg-amber-400 text-black font-black" : isLiquidLight ? "bg-slate-200/70 text-slate-700 hover:text-slate-950" : "bg-white/5 text-zinc-400 hover:text-white"
                          )}
                        >
                          {s === 'modern' ? (isAr ? 'عصري' : 'Modern') : s === 'pill' ? (isAr ? 'مستدير' : 'Pill') : (isAr ? 'هندسي' : 'Sharp')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* UI Glow */}
                  <div className={cn("p-3.5 rounded-2xl border space-y-2", isLiquidLight ? "bg-white/60 border-white/80" : "bg-white/5 border-white/10")}>
                    <span className={cn("text-xs font-bold block", isLiquidLight ? "text-slate-800" : "text-zinc-300")}>{isAr ? 'توهج الإضاءة المحيطة' : 'Ambient UI Glow'}</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(['subtle', 'vibrant', 'none'] as const).map(g => (
                        <button
                          key={g}
                          onClick={() => updateProfile({ preferences: { ...prefs, uiGlowEffect: g } })}
                          className={cn(
                            "py-1.5 px-1 rounded-xl text-[10px] font-bold transition-all cursor-pointer",
                            (prefs.uiGlowEffect || 'subtle') === g ? "bg-pink-500 text-white font-black" : isLiquidLight ? "bg-slate-200/70 text-slate-700 hover:text-slate-950" : "bg-white/5 text-zinc-400 hover:text-white"
                          )}
                        >
                          {g === 'subtle' ? (isAr ? 'ناعم' : 'Soft') : g === 'vibrant' ? (isAr ? 'متوهج' : 'Vibrant') : (isAr ? 'معطل' : 'Off')}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {isLiquidGlass ? (
                  <>
                    {/* Always-On Crystal-Clear Liquid Glass Notice (Cannot be turned off) */}
                    <div className="p-4 rounded-2xl border bg-white/40 border-white/75 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
                      <div>
                        <span className="text-xs font-bold block text-[#111111]">
                          {isAr ? 'وضوح الزجاج السائل وانكسار الحواف اللوني' : 'Crystal-Clear Surface & Edge Refraction'}
                        </span>
                        <span className="text-[11px] block text-slate-700">
                          {isAr
                            ? 'مفعل بشكل دائم في ثيم Liquid Glass ولا يمكن تعطيله (شفافية نقية، حواف ثلاثية الأبعاد، وانكسار SVG).'
                            : 'Permanently active in the Liquid Glass theme and cannot be turned off (crystal clarity, 3D curved bevels & perimeter chromatic refraction).'}
                        </span>
                      </div>
                      <span className="px-3.5 py-1.5 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-900 border border-emerald-500/40 shrink-0 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        <span>{isAr ? 'مفعل دائماً' : 'Always Active'}</span>
                      </span>
                    </div>

                    {/* Live SVG Metaball Organic Liquid Merging Toggle */}
                    <div className="p-4 rounded-2xl border bg-white/40 border-white/75 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
                      <div>
                        <span className="text-xs font-bold block text-[#111111]">
                          {isAr ? 'الدمج السائل العضوي للأزرار (SVG Metaball)' : 'Organic Liquid Merging (SVG Metaball)'}
                        </span>
                        <span className="text-[11px] block text-slate-700">
                          {isAr
                            ? 'يربط الأزرار الدائرية المتجاورة بتأثير توتر سطحي سائل عند التحويم أو السحب.'
                            : 'Bridges adjacent circular action buttons together like surface tension on hover, press, or drag.'}
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!!isLiquidMergeEnabled}
                        onClick={() => onToggleLiquidMerge?.(!isLiquidMergeEnabled)}
                        className={cn(
                          "px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0",
                          isLiquidMergeEnabled
                            ? "bg-cyan-500 text-slate-950 shadow-sm"
                            : "bg-slate-200 text-slate-700"
                        )}
                      >
                        {isLiquidMergeEnabled ? (isAr ? 'مفعل' : 'On') : (isAr ? 'متوقف' : 'Off')}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Bubble Glass Performance Toggle */}
                    <div className={cn("p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm", "bg-white/5 border-white/10")}>
                      <div>
                        <span className="text-xs font-bold block text-white">{isAr ? 'تأثير الزجاج على فقاعات الرسائل' : 'Glass Effect on Chat Bubbles'}</span>
                        <span className="text-[11px] block text-zinc-400">{isAr ? 'يمكن تعطيله للأجهزة ذات المعالجات الضعيفة لتوفير طاقة المعالج وسلاسة التمرير 60fps' : 'Turn off to save GPU and maximize scroll performance on low-end devices'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !noBubbleGlass;
                          setLocalNoBubbleGlass(next);
                          onToggleNoBubbleGlass?.(next);
                          if (typeof document !== 'undefined') {
                            if (next) {
                              document.body.classList.add('no-bubble-glass');
                              localStorage.setItem('memuer_no_bubble_glass', 'true');
                            } else {
                              document.body.classList.remove('no-bubble-glass');
                              localStorage.setItem('memuer_no_bubble_glass', 'false');
                            }
                          }
                        }}
                        className={cn(
                          "px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0",
                          noBubbleGlass 
                            ? "bg-zinc-800 text-zinc-400 border border-white/10"
                            : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                        )}
                      >
                        {noBubbleGlass ? (isAr ? 'معطل (وضع اقتصادي)' : 'Off (Fast Scroll)') : (isAr ? 'مفعل (زجاج سائل)' : 'On (Liquid Glass)')}
                      </button>
                    </div>

                    {/* Reduce Glass Effects (Low-End & Accessibility) Toggle */}
                    <div className="p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm bg-white/5 border-white/10">
                      <div>
                        <span className="text-xs font-bold block text-white">{isAr ? 'تقليل تأثيرات الزجاج والانعكاسات (Reduce Effects)' : 'Reduce Glass Effects & Dynamic Glints'}</span>
                        <span className="text-[11px] block text-zinc-400">{isAr ? 'تعطيل الانكسار واللمعان المتحرك مع إبقاء المظهر الزجاجي الواضح' : 'Disables SVG edge refraction, moving glints, and radial finger blooms while keeping clean frosted contrast.'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !reduceGlassEffects;
                          setLocalReduceGlass(next);
                          onToggleReduceGlassEffects?.(next);
                          if (typeof document !== 'undefined') {
                            document.body.classList.toggle('reduce-glass-effects', next);
                            document.documentElement.classList.toggle('reduce-glass-effects', next);
                            localStorage.setItem('memuer_reduce_glass', next ? 'true' : 'false');
                          }
                        }}
                        className={cn(
                          "px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0",
                          reduceGlassEffects
                            ? "bg-amber-500 text-black border border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                            : "bg-white/10 text-zinc-200 border border-white/15"
                        )}
                      >
                        {reduceGlassEffects ? (isAr ? '✓ تقليل التأثيرات مفعل' : '✓ Effects Reduced') : (isAr ? 'التأثيرات الكاملة نشطة' : 'Full FX Active')}
                      </button>
                    </div>
                  </>
                )}

                {/* 3D Liquid Motion / Gyro Tilt Toggle */}
                <div className={cn("p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm", isLiquidLight ? "bg-white/60 border-white/80" : "bg-white/5 border-white/10")}>
                  <div>
                    <span className={cn("text-xs font-bold block", isLiquidLight ? "text-slate-900" : "text-white")}>{isAr ? 'إمالة الجهاز وحركة الزجاج التفاعلية (3D Tilt & Gyro)' : '3D Device Tilt & Hand Motion Gyro'}</span>
                    <span className={cn("text-[11px] block", isLiquidLight ? "text-slate-600" : "text-zinc-400")}>
                      {isAr ? 'يحرك انعكاس ولمعان أسطح الزجاج مع حركة يدك وإمالة الهاتف (مطلوب الضغط لمنح الإذن على iOS/iPhone)' : 'Directs real-time specular highlights and parallax glints with device tilt (requires user tap on iOS).'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (gyroActive) {
                        setLocalGyroActive(false);
                        onToggleGyroTilt?.(false);
                        return;
                      }
                      let granted = true;
                      try {
                        const DevOr = (window as any).DeviceOrientationEvent;
                        if (DevOr && typeof DevOr.requestPermission === 'function') {
                          const res = await DevOr.requestPermission();
                          granted = res === 'granted';
                        }
                      } catch {
                        granted = false;
                      }
                      setLocalGyroActive(granted);
                      onToggleGyroTilt?.(granted);
                    }}
                    className={cn(
                      "px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shrink-0",
                      isLiquidGlass && "liquid-glass--button",
                      gyroActive 
                        ? "bg-cyan-500 text-black shadow-[0_0_12px_rgba(6,182,212,0.4)]" 
                        : (isLiquidLight ? "bg-white/75 hover:bg-white text-slate-800 border border-slate-300" : "bg-white/10 hover:bg-white/15 text-white border border-white/15")
                    )}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{gyroActive ? (isAr ? '✓ الإمالة نشطة' : '✓ 3D Tilt Active') : (isAr ? 'معايرة وإذن الإمالة' : 'Enable Tilt Motion')}</span>
                  </button>
                </div>

                {/* Secret Easter Egg Code Unlock Section */}
                <div className="pt-2">
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-inner">
                    <div className="space-y-0.5 text-center sm:text-left">
                      <div className="flex items-center gap-2 justify-center sm:justify-start">
                        <span className="text-xs font-black text-amber-300">
                          {isAr ? '🏺 شفرة الثيمات السرية (Easter Egg)' : '🏺 Secret Theme Easter Egg'}
                        </span>
                        {isEgyptUnlocked && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-400 text-stone-950">
                            {isAr ? 'مصر الفرعونية مفتوح' : 'Egypt Unlocked'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        {isAr 
                          ? 'اكتب الشفرة السرية لفتح ثيم مصر الفرعونية الأسطوري' 
                          : 'Type the easter egg keyword to reveal & unlock the secret Pharaonic Egypt theme'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <input
                        type="text"
                        value={easterEggInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEasterEggInput(val);
                          const lower = val.trim().toLowerCase();
                          if (['pharaoh', 'pharaohs', 'egypt', 'pharaonic', 'tutankhamun', 'kingtut', 'cleopatra', 'ra', 'مصر', 'فرعون', 'توت عنخ امون', 'توت_عنخ_امون'].includes(lower)) {
                            handleUnlockEasterEgg(val);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleUnlockEasterEgg();
                        }}
                        placeholder={isAr ? "اكتب الشفرة (مثال: pharaoh)..." : "Type code (e.g. pharaoh)..."}
                        className="px-3 py-1.5 rounded-xl bg-black/60 border border-amber-500/40 text-amber-100 placeholder-amber-400/40 text-xs w-full sm:w-56 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                      />
                      <button
                        onClick={() => handleUnlockEasterEgg()}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-xs transition-all shrink-0 cursor-pointer shadow-md"
                      >
                        {isAr ? 'تفعيل' : 'Unlock'}
                      </button>
                    </div>
                  </div>

                  {easterEggFeedback && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2 text-xs font-bold text-amber-300 text-center py-1.5 px-3 rounded-xl bg-amber-500/20 border border-amber-500/40"
                    >
                      {easterEggFeedback}
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Atmospheric Background Mode (Cyber Stars, Cyber Storm, Lava Pulse, Nebula Glow) */}
              <div className={cn("p-6 rounded-3xl border space-y-4 shadow-xl", t.card)}>
                <div>
                  <h4 className="text-sm font-black uppercase tracking-wider text-zinc-300">{isAr ? 'نمط التأثيرات المتحركة والخلفية الكونية' : 'Atmospheric Visual Dynamic Modes'}</h4>
                  <p className="text-xs text-zinc-400 mt-1">{isAr ? 'اختر نمط الحركة والخلفية الحية المفضلة لديك' : 'Select your dynamic atmospheric background effect and orbital motion.'}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      id: 'aurora',
                      name: 'Cyber Stars',
                      arName: 'نجوم السايبر',
                      description: 'Cosmic particle starfield & magnetic gravity',
                      arDescription: 'حقل نجوم فضائية متلألئة تتفاعل مع اللمس والماوس',
                      gradient: 'from-blue-600 via-indigo-700 to-purple-900',
                      badge: 'Stars Engine'
                    },
                    {
                      id: 'cyber',
                      name: 'Cyber Storm',
                      arName: 'عاصفة السايبر',
                      description: 'Electric cyan storm & high-energy pulse waves',
                      arDescription: 'عاصفة بروق إلكترونية متوهجة مع أمواج طاقة سريعة',
                      gradient: 'from-cyan-500 via-blue-600 to-indigo-950',
                      badge: 'Electric'
                    },
                    {
                      id: 'lava',
                      name: 'Lava Pulse',
                      arName: 'نبض الحمم (لافا)',
                      description: 'Crimson molten magma & volcanic energy flow',
                      arDescription: 'تدفق حمم بركانية قرمزية دافئة ونابضة بالطاقة',
                      gradient: 'from-rose-600 via-red-700 to-amber-900',
                      badge: 'Volcanic'
                    },
                    {
                      id: 'nebula',
                      name: 'Nebula Glow',
                      arName: 'توهج السديم',
                      description: 'Mystical interstellar nebula clouds & stardust',
                      arDescription: 'سديم فضائي كوني مهدئ للأعصاب بتدرجات الزمرد والبنفسج',
                      gradient: 'from-emerald-500 via-teal-700 to-purple-950',
                      badge: 'Cosmic'
                    }
                  ].map((mode) => {
                    const isSelected = animationLook === mode.id || (mode.id === 'aurora' && animationLook === 'stars');
                    return (
                      <div
                        key={mode.id}
                        onClick={() => {
                          updateProfile({ 
                            preferences: { 
                              ...prefs, 
                              animationLook: mode.id,
                              enableCyberStars: mode.id === 'aurora'
                            } 
                          });
                        }}
                        className={cn(
                          "p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group flex flex-col justify-between h-36",
                          isSelected ? cn(t.accentBg, "scale-105 shadow-xl") : "bg-white/5 border-white/5 hover:border-white/20 hover:bg-white/10"
                        )}
                      >
                        <div className={cn("w-full h-10 rounded-xl bg-gradient-to-r shadow-inner", mode.gradient)} />
                        
                        <div className="mt-2">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-white truncate">{isAr ? mode.arName : mode.name}</p>
                            {isSelected && <Check className="w-4 h-4 text-white shrink-0" />}
                          </div>
                          <p className="text-[10px] text-zinc-400 line-clamp-2 mt-0.5">{isAr ? mode.arDescription : mode.description}</p>
                        </div>

                        <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[9px] font-mono text-zinc-400">
                          <span>{mode.badge}</span>
                          <span className={isSelected ? "text-amber-400 font-bold" : ""}>{isSelected ? (isAr ? 'مفعل' : 'Active') : (isAr ? 'تطبيق' : 'Select')}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Cyber Stars & Cursor Particle Engine Card */}
              <div className={cn("p-6 rounded-3xl border space-y-6 shadow-xl", t.card)}>
                <h4 className="text-sm font-black uppercase tracking-wider text-zinc-300">{isAr ? 'تأثيرات مؤشر الفأرة والجزيئات' : 'Cursor Particle & Interactive Engine'}</h4>

                <div className="space-y-4 divide-y divide-white/5">
                  {/* Cursor Follow Stars */}
                  <div className="flex items-center justify-between pt-2">
                    <div>
                      <p className="text-xs font-bold text-white">{isAr ? 'انجذاب النجوم لمؤشر الفأرة (PC)' : 'Magnetic Cursor Follower Stars'}</p>
                      <p className="text-[10px] text-zinc-400">{isAr ? 'تفاعل النجوم مغناطيسياً مع حركة الماوس' : 'Stars gravitate towards mouse movement on desktop.'}</p>
                    </div>
                    <button
                      onClick={() => updateProfile({ preferences: { ...prefs, cursorFollowStars: !cursorFollowStars } })}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-mono font-black border transition-all",
                        cursorFollowStars ? t.accentBg : "bg-white/5 border-white/10 text-zinc-400"
                      )}
                    >
                      {cursorFollowStars ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  {/* Touch Sparkles */}
                  <div className="flex items-center justify-between pt-4">
                    <div>
                      <p className="text-xs font-bold text-white">{isAr ? 'رذاذ النجوم عند النقر أو اللمس' : 'Touch Sparkle Particles'}</p>
                      <p className="text-[10px] text-zinc-400">{isAr ? 'تناثر جزيئات ماسية عند النقر في الهاتف أو الكمبيوتر' : 'Diamond stardust particle sparkles on clicks and touch.'}</p>
                    </div>
                    <button
                      onClick={() => updateProfile({ preferences: { ...prefs, touchSparkles: !touchSparkles } })}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-mono font-black border transition-all",
                        touchSparkles ? t.accentBg : "bg-white/5 border-white/10 text-zinc-400"
                      )}
                    >
                      {touchSparkles ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  {/* Stars Speed Slider */}
                  <div className="pt-4 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-zinc-300">{isAr ? 'سرعة حركة النجوم' : 'Starfield Velocity'}</span>
                      <span className="font-mono text-zinc-400">{starsSpeed}x</span>
                    </div>
                    <div className="flex gap-2">
                      {[0.5, 1, 1.5, 2, 3].map((speed) => (
                        <button
                          key={speed}
                          onClick={() => updateProfile({ preferences: { ...prefs, starsSpeed: speed } })}
                          className={cn(
                            "flex-1 py-2 rounded-xl text-xs font-mono font-bold border transition-all",
                            starsSpeed === speed ? t.accentBg : "bg-white/5 border-white/5 hover:bg-white/10"
                          )}
                        >
                          {speed}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CHAT WALLPAPER */}
          {activeTab === 'wallpaper' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight">{isAr ? 'خلفية شاشة المحادثة' : 'Chat Canvas Wallpaper'}</h3>
                <p className="text-xs text-zinc-400 mt-1">{isAr ? 'اختر خلفية فنية مريحة للعين أو ارفع صورتك الخاصة' : 'Select curated HD wallpapers or upload a personalized image background.'}</p>
              </div>

              {/* Custom Image Upload Banner */}
              <div className={cn("p-6 rounded-3xl border flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl", t.card)}>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                    <ImageIcon className="w-6 h-6 text-pink-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black">{isAr ? 'رفع صورة خلفية خاصة' : 'Upload Custom Image Wallpaper'}</h4>
                    <p className="text-xs text-zinc-400">{isAr ? 'يدعم صور PNG, JPG, WebP فائقة الدقة' : 'Supports high-res JPG, PNG, and WebP graphics.'}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => bgImageInputRef.current?.click()}
                    className="px-4 py-2.5 bg-white/10 hover:bg-white/15 active:scale-95 border border-white/15 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{uploading ? (isAr ? 'جاري الرفع...' : 'Uploading...') : (isAr ? 'اختر صورة من الجهاز' : 'Upload Image')}</span>
                  </button>

                  {prefs.customChatBg && (
                    <button
                      onClick={() => updateProfile({ preferences: { ...prefs, customChatBg: '' } })}
                      className="px-3 py-2.5 bg-red-500/15 hover:bg-red-500/25 border border-red-500/25 text-red-400 rounded-xl text-xs font-bold transition-all"
                      title={isAr ? 'إعادة ضبط الخلفية الأصلية' : 'Reset to Theme Default'}
                    >
                      {isAr ? 'إزالة' : 'Clear'}
                    </button>
                  )}

                  <input
                    type="file"
                    ref={bgImageInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleCustomBgUpload}
                  />
                </div>
              </div>

              {/* Wallpaper Gallery Presets */}
              <div className={cn("p-6 rounded-3xl border space-y-4 shadow-xl", t.card)}>
                <h4 className="text-sm font-black uppercase tracking-wider text-zinc-300">{isAr ? 'معرض الخلفيات الجاهزة' : 'Curated Wallpaper Gallery'}</h4>
                
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {[
                    { name: 'Cosmic Stars', arName: 'نجوم الفضاء', url: 'https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?q=80&w=800&auto=format&fit=crop' },
                    { name: 'Aurora Borealis', arName: 'الشفق القطبي', url: 'https://images.unsplash.com/photo-1579033461380-adb47c3eb938?q=80&w=800&auto=format&fit=crop' },
                    { name: 'Cyber Matrix', arName: 'مصفوفة السايبر', url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=800&auto=format&fit=crop' },
                    { name: 'Deep Nebula', arName: 'سديم عميق', url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=800&auto=format&fit=crop' },
                    { name: 'Pharaonic Desert', arName: 'رمال الفراعنة', url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?q=80&w=800&auto=format&fit=crop' },
                    { name: 'Geometric Dark', arName: 'هندسي غامق', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop' }
                  ].map((preset) => {
                    const isSelected = prefs.customChatBg === preset.url;
                    return (
                      <div
                        key={preset.name}
                        onClick={() => updateProfile({ preferences: { ...prefs, customChatBg: preset.url } })}
                        className={cn(
                          "group relative h-28 rounded-2xl overflow-hidden cursor-pointer border-2 transition-all shadow-md",
                          isSelected ? "border-amber-400 scale-105 shadow-[0_0_20px_rgba(251,191,36,0.3)]" : "border-transparent opacity-80 hover:opacity-100 hover:scale-102"
                        )}
                      >
                        <img src={preset.url} alt={preset.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-2.5">
                          <span className="text-[10px] font-black text-white uppercase tracking-wider">{isAr ? preset.arName : preset.name}</span>
                        </div>
                        {isSelected && (
                          <div className="absolute top-2 right-2 p-1 bg-amber-400 rounded-full text-black">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SECURITY & PRIVACY */}
          {activeTab === 'security' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight">{isAr ? 'الأمان والتشفير الشامل' : 'End-to-End Encryption & Privacy'}</h3>
                <p className="text-xs text-zinc-400 mt-1">{isAr ? 'إدارة مفاتيح التشفير اللامركزية وحماية الخصوصية' : 'Verify E2EE cryptographic vault keys and account isolation.'}</p>
              </div>

              {/* Cryptographic Vault Status */}
              <div className={cn("p-6 rounded-3xl border space-y-4 shadow-xl", t.card)}>
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl text-emerald-400">
                      <Lock className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black">{isAr ? 'خزنة التشفير الطرفي (E2EE Vault)' : 'E2EE Cryptographic Vault'}</h4>
                      <p className="text-xs text-zinc-400">{isAr ? 'الرسائل والمكالمات مشفرة بالمفاتيح المحلية في متصفحك' : 'Messages and calls are encrypted peer-to-peer.'}</p>
                    </div>
                  </div>

                  <button
                    onClick={resetKeyPair}
                    className="px-4 py-2 bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/30 text-indigo-300 rounded-xl text-xs font-bold flex items-center gap-2 transition-all"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إعادة مزامنة المفاتيح' : 'Resync Vault Keys'}</span>
                  </button>
                </div>

                <div className="p-3 bg-black/40 border border-white/5 rounded-2xl text-xs font-mono text-zinc-400 break-all">
                  <span className="text-[10px] text-zinc-500 block uppercase mb-1">{isAr ? 'المفتاح العام المشفر' : 'Public Encryption Key'}</span>
                  {user?.publicKey || 'ECDH-256 SECURED SHA-512 ACTIVE'}
                </div>
              </div>

              {/* Direct Messages Permission */}
              <div className={cn("p-6 rounded-3xl border space-y-4 shadow-xl", t.card)}>
                <h4 className="text-sm font-black uppercase tracking-wider text-zinc-300">{isAr ? 'إذن المراسلة المباشرة' : 'Direct Message Privacy'}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: 'everyone', label: isAr ? 'السماح للجميع بمراسلتي' : 'Allow Anyone to Message Me', desc: isAr ? 'يستطيع أي مستخدم بدء محادثة معك' : 'Open discovery for all members.' },
                    { id: 'contacts', label: isAr ? 'جهات الاتصال المعتمدة فقط' : 'Approved Contacts Only', desc: isAr ? 'فقط من وافقت على طلب إضافتهم' : 'Only accepted friends can ping you.' }
                  ].map((option) => {
                    const isSelected = (prefs.directMessagePermission || 'everyone') === option.id;
                    return (
                      <div
                        key={option.id}
                        onClick={() => updateProfile({ preferences: { ...prefs, directMessagePermission: option.id as any } })}
                        className={cn(
                          "p-4 rounded-2xl border transition-all cursor-pointer space-y-1.5",
                          isSelected ? t.accentBg : "bg-white/5 border-white/5 hover:bg-white/10"
                        )}
                      >
                        <p className="text-xs font-bold text-white">{option.label}</p>
                        <p className="text-[10px] text-zinc-400">{option.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Granular Privacy Toggles (Last Seen, Online Status, Read Receipts) */}
              <div className={cn("p-6 rounded-3xl border space-y-6 shadow-xl", t.card)}>
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-cyan-500/15 border border-cyan-500/30 rounded-2xl text-cyan-400">
                    <Eye className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black">{isAr ? 'الخصوصية الدقيقة وحالة الظهور' : 'Granular Privacy & Presence Controls'}</h4>
                    <p className="text-xs text-zinc-400">{isAr ? 'تحكم في من يمكنه رؤية آخر ظهور وحالة الاتصال وقراءة الرسائل' : 'Manage Last Seen, Online Status visibility, and Read Receipts.'}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Last Seen */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white block">
                      {isAr ? 'من يمكنه رؤية آخر ظهور لي (Last Seen):' : 'Who Can See My Last Seen:'}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'everyone', label: isAr ? 'الجميع' : 'Everyone' },
                        { id: 'contacts', label: isAr ? 'جهات الاتصال' : 'Contacts' },
                        { id: 'nobody', label: isAr ? 'لا أحد' : 'Nobody' }
                      ].map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => updateProfile({ preferences: { ...prefs, privacyLastSeen: item.id as any } })}
                          className={cn(
                            "py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                            (prefs.privacyLastSeen || 'everyone') === item.id ? t.accentBg : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
                          )}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Online Status */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white block">
                      {isAr ? 'من يمكنه رؤية حالتي (متصل الآن):' : 'Who Can See When I Am Online:'}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'everyone', label: isAr ? 'الجميع' : 'Everyone' },
                        { id: 'contacts', label: isAr ? 'جهات الاتصال' : 'Contacts' },
                        { id: 'nobody', label: isAr ? 'لا أحد' : 'Nobody' }
                      ].map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => updateProfile({ preferences: { ...prefs, privacyOnlineStatus: item.id as any } })}
                          className={cn(
                            "py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                            (prefs.privacyOnlineStatus || 'everyone') === item.id ? t.accentBg : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
                          )}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Read Receipts */}
                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <div>
                      <p className="text-xs font-bold text-white">{isAr ? 'مؤشرات قراءة الرسائل (علامات الصح المزدوجة)' : 'Read Receipts (Double Blue Checks)'}</p>
                      <p className="text-[10px] text-zinc-400">{isAr ? 'إذا تم إيقافها، لن يرى الآخرون متى قرأت رسائلهم' : 'If turned off, other users will not see when you read messages.'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateProfile({ preferences: { ...prefs, privacyReadReceipts: prefs.privacyReadReceipts === false ? true : false } })}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-mono font-black border transition-all cursor-pointer",
                        prefs.privacyReadReceipts !== false ? t.accentBg : "bg-white/5 border-white/10 text-zinc-400"
                      )}
                    >
                      {prefs.privacyReadReceipts !== false ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Master App Lock PIN & Security */}
              <div className={cn("p-6 rounded-3xl border space-y-5 shadow-xl", t.card)}>
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-rose-400">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black">{isAr ? 'قفل التطبيق برمز PIN الرئيسي' : 'App Lock & Master 4-Digit PIN'}</h4>
                    <p className="text-xs text-zinc-400">{isAr ? 'حماية محادثاتك برمز سري عند مغادرة التطبيق أو بعد فترة خمول' : 'Lock Memuer with a secure 4-digit PIN upon inactivity.'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                      {isAr ? 'رمز PIN (4 أرقام):' : '4-Digit PIN Code:'}
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      defaultValue={prefs.appLockPin || ''}
                      onChange={e => {
                        const val = e.target.value.replace(/\D/g, '');
                        if (val.length <= 4) {
                          updateProfile({ preferences: { ...prefs, appLockPin: val } });
                        }
                      }}
                      placeholder="e.g. 1234"
                      className="w-full py-2.5 px-3 bg-black/40 border border-white/10 rounded-xl text-sm font-mono text-center tracking-widest text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                      {isAr ? 'القفل التلقائي بعد الخمول:' : 'Auto-Lock Inactivity Timer:'}
                    </label>
                    <select
                      value={prefs.autoLockTimer || 'never'}
                      onChange={e => updateProfile({ preferences: { ...prefs, autoLockTimer: e.target.value as any } })}
                      className="w-full py-2.5 px-3 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
                    >
                      <option value="never">{isAr ? 'أبداً (يدوي فقط)' : 'Never (Manual Only)'}</option>
                      <option value="immediately">{isAr ? 'فوراً عند الإغلاق' : 'Immediately on Exit'}</option>
                      <option value="after_1m">{isAr ? 'بعد دقيقة واحدة' : 'After 1 Minute'}</option>
                      <option value="after_5m">{isAr ? 'بعد 5 دقائق' : 'After 5 Minutes'}</option>
                    </select>
                  </div>
                </div>

                {prefs.appLockPin && (
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        window.dispatchEvent(new CustomEvent('memuer:lock-app'));
                      }}
                      className="py-2 px-4 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer transition-all active:scale-95"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {isAr ? 'قفل التطبيق الآن فوراً' : 'Lock Application Now'}
                    </button>
                  </div>
                )}
              </div>

              {/* Zero-Ads & Anti-Tracking Assurance */}
              <div className={cn("p-6 rounded-3xl border space-y-3 shadow-xl bg-emerald-500/10 border-emerald-500/25", t.card)}>
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-emerald-500/20 border border-emerald-500/30 rounded-2xl text-emerald-400">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-emerald-300">
                      {isAr ? 'منصة خالية تماماً من الإعلانات (Zero Ads Guarantee)' : 'Strict Zero-Ads Policy (No Ads For Anyone)'}
                    </h4>
                    <p className="text-xs text-zinc-300 mt-0.5">
                      {isAr
                        ? 'لا إعلانات لأي شخص (No one for ads). لا نقوم بعرض أي إعلانات تجارية أو تتبعك تسويقياً، ومحادثاتك وبياناتك لا تُباع لأي جهة.'
                        : 'No ads for anyone. We never display commercial ads, popups, or marketing trackers. Your conversations remain 100% private and ad-free.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: CHAT & CONTROLS */}
          {activeTab === 'chat' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight">{isAr ? 'إعدادات الدردشة والاتصال' : 'Chat & Call Preferences'}</h3>
                <p className="text-xs text-zinc-400 mt-1">{isAr ? 'خيارات إرسال الرسائل وتفضيلات المكالمات' : 'Configure keyboard shortcuts and call behaviors.'}</p>
              </div>

              <div className={cn("p-6 rounded-3xl border space-y-6 shadow-xl", t.card)}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-white">{isAr ? 'الإرسال بزر Enter' : 'Send Messages with Enter'}</p>
                    <p className="text-[10px] text-zinc-400">{isAr ? 'استخدم Shift+Enter للسطر الجديد' : 'Use Shift+Enter for newlines.'}</p>
                  </div>
                  <button
                    onClick={() => updateProfile({ preferences: { ...prefs, sendOnEnter: !sendOnEnter } })}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-mono font-black border transition-all",
                      sendOnEnter ? t.accentBg : "bg-white/5 border-white/10 text-zinc-400"
                    )}
                  >
                    {sendOnEnter ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: ABOUT & SUPPORT */}
          {activeTab === 'about' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight">{isAr ? 'حول النظام والدعم الفني' : 'System Overview & Support'}</h3>
                <p className="text-xs text-zinc-400 mt-1">{isAr ? 'معلومات الإصدار، سجل التحديثات، والدعم المباشر' : 'Platform version, changelogs, and direct helpdesk.'}</p>
              </div>

              <div className={cn("p-6 rounded-3xl border space-y-4 shadow-xl", t.card)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center shadow-md">
                      <MemuerLogo 
                        variant="favicon" 
                        theme={themeName} 
                        size={32} 
                      />
                    </div>
                    <div>
                      <h4 className="text-sm font-black">Memuer Secure Mesh Platform</h4>
                      <p className="text-xs text-zinc-400">Version 4.5 (Official Logo Edition)</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/10">
                  <button
                    onClick={() => {
                      onClose();
                      onOpenContactModal();
                    }}
                    className="p-4 rounded-2xl bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/20 text-pink-300 font-bold text-xs flex items-center justify-center gap-2 transition-all"
                  >
                    <Mail className="w-4 h-4" />
                    <span>{isAr ? 'فتح تذكرة دعم فني' : 'Submit Support Request'}</span>
                  </button>

                  {onOpenChangelog && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenChangelog();
                      }}
                      className="p-4 rounded-2xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-300 font-bold text-xs flex items-center justify-center gap-2 transition-all"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{isAr ? 'سجل التحديثات الجديد' : 'View System Changelog'}</span>
                    </button>
                  )}

                  {onOpenTerms && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenTerms();
                      }}
                      className="p-4 rounded-2xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 text-cyan-300 font-bold text-xs flex items-center justify-center gap-2 transition-all"
                    >
                      <Shield className="w-4 h-4" />
                      <span>{isAr ? 'الشروط والأحكام القانونية' : 'Terms of Service'}</span>
                    </button>
                  )}
                </div>

                <div className="pt-4 border-t border-white/5 text-center">
                  <p className="text-[11px] font-mono text-zinc-400">
                    {isAr ? 'جميع الحقوق محفوظة © ميمور 2026' : 'All rights reserved © Memuer 2026'}
                  </p>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </motion.div>
  );
};
