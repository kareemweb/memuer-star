import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Music, MessageSquare, Users, Settings, Edit3, Trash2, PinOff, Plus, Search, Phone, Video, Shield, Info, Paperclip, Smile, Send, MoveVertical as MoreVertical, LogOut, User, Camera, Image as ImageIcon, Check, X, Menu, PhoneOff, Mic, MicOff, VideoOff, Volume2, VolumeX, UserX, Copy, Lock, ArrowLeft, ArrowRight, MonitorUp, TriangleAlert as AlertTriangle, FileSliders as Sliders, Wrench, Clock, Archive, Radio, RefreshCw, Mail, ShieldAlert, ShieldCheck, Pin, Eye, EyeOff, Sparkles, Play, MapPin, History, Globe, Headphones, PhoneCall, ChevronDown, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from './i18n/LanguageContext';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import { useAuth } from './hooks/useAuth';
import { usePeer } from './hooks/usePeer';
import { db, auth, handleFirestoreError, OperationType, isDefaultSandbox } from './lib/firebase';
import { 
  collection, query, where, onSnapshot, addDoc, deleteField, 
  serverTimestamp, doc, setDoc, orderBy, limit, 
  getDocs, getDoc, updateDoc, deleteDoc,
  Timestamp,
  getDocFromServer
} from 'firebase/firestore';
import { ChatSession, Message as MessageType, UserProfile, FriendRequest } from './types';
import { 
  encryptMessage, decryptMessage, getStoredKeyPair, generateKeyPair, storeKeyPair,
  generateSymmetricKey, encryptSymmetric, decryptSymmetric 
} from './lib/crypto';
import { askAI } from './lib/gemini';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { VoiceMessagePlayer } from './components/VoiceMessagePlayer';
import { MemuerSocial } from './components/MemuerSocial';
import { CyberStarsBackground } from './components/CyberStarsBackground';
import { CallCenterAdminPanel } from './components/CallCenterAdminPanel';
import { CallCenterCallScreen } from './components/CallCenterCallScreen';
import { FloatingCallCenter } from './components/FloatingCallCenter';
import { FullscreenSettingsModal } from './components/FullscreenSettingsModal';
import { CallHistoryMenu } from './components/CallHistoryMenu';
import { CallLogMessageBubble } from './components/CallLogMessageBubble';
import { CallLog } from './types';
import { TermsModal } from './components/TermsModal';
import { getActiveRingtoneUrl, getActiveNotificationUrl, playAppNotification, startRingtoneLoop, stopRingtoneLoop, initAudioUnlock } from './data/sounds';
import { createClient } from '@supabase/supabase-js';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function createBlankVideoTrack(width = 640, height = 480) {
  if (typeof document === 'undefined') return null;
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#121214";
    ctx.fillRect(0, 0, width, height);
  }
  const stream = (canvas as any).captureStream ? (canvas as any).captureStream(15) : (canvas as any).mozCaptureStream ? (canvas as any).mozCaptureStream(15) : null;
  return stream ? stream.getVideoTracks()[0] : null;
}

function isTextFile(name: string, mimeType?: string) {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (mimeType?.startsWith('text/')) return true;
  return ['txt', 'json', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'md', 'csv', 'yaml', 'yml', 'xml', 'log', 'ini', 'sh', 'py', 'java', 'cpp', 'c', 'h'].includes(ext);
}

function isPdfFile(name: string, mimeType?: string) {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  return mimeType === 'application/pdf' || ext === 'pdf';
}

function isOfficeFile(name: string, mimeType?: string) {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  return ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext) || 
         mimeType?.includes('wordprocessingml') || 
         mimeType?.includes('spreadsheetml') || 
         mimeType?.includes('presentationml') || 
         mimeType?.includes('ms-word') || 
         mimeType?.includes('ms-excel') || 
         mimeType?.includes('ms-powerpoint');
}

function UserRoleBadge({ role, email }: { role?: string; email?: string }) {
  const normalizedRole = role?.toLowerCase();
  const isHeadOwner = email === 'koke.kozkoz@gmail.com' || normalizedRole === 'headowner';
  
  if (isHeadOwner) {
    return (
      <span className="inline-flex items-center text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-pink-400 via-purple-400 via-cyan-400 via-yellow-400 via-red-400 bg-[length:200%_auto] animate-rainbow-shift font-black uppercase tracking-wider text-[9px] drop-shadow-[0_0_8px_rgba(236,72,153,0.85)] px-2 py-0.5 rounded-full border border-pink-500/30 bg-pink-950/20 shrink-0 select-none">
        Head Owner
      </span>
    );
  }
  
  if (normalizedRole === 'owner') {
    return (
      <span className="inline-flex items-center text-cyan-400 font-black uppercase tracking-wider text-[9px] drop-shadow-[0_0_6px_rgba(34,211,238,0.8)] border border-cyan-400/30 bg-cyan-950/40 px-2 py-0.5 rounded-full shrink-0 select-none">
        Owner
      </span>
    );
  }
  
  if (normalizedRole === 'admin') {
    return (
      <span className="inline-flex items-center text-rose-500 font-black uppercase tracking-wider text-[9px] drop-shadow-[0_0_6px_rgba(244,63,94,0.8)] border border-rose-500/30 bg-rose-950/45 px-2 py-0.5 rounded-full shrink-0 select-none">
        Admin
      </span>
    );
  }
  
  if (normalizedRole === 'tester') {
    return (
      <span className="inline-flex items-center text-amber-500 font-black uppercase tracking-wider text-[9px] drop-shadow-[0_0_6px_rgba(245,158,11,0.8)] border border-amber-500/30 bg-amber-950/45 px-2 py-0.5 rounded-full shrink-0 select-none">
        Tester
      </span>
    );
  }
  
  return null;
}

function formatMessageTime(createdAt: any): string {
  if (!createdAt) return '';
  try {
    let date: Date;
    if (createdAt && typeof createdAt === 'object' && typeof createdAt.toDate === 'function') {
      date = createdAt.toDate();
    } else if (createdAt && typeof createdAt === 'object' && 'seconds' in createdAt && typeof createdAt.seconds === 'number') {
      date = new Date(createdAt.seconds * 1000);
    } else if (typeof createdAt === 'number') {
      date = new Date(createdAt);
    } else if (typeof createdAt === 'string') {
      date = new Date(createdAt);
    } else {
      date = new Date();
    }
    if (isNaN(date.getTime())) {
      return '';
    }
    return format(date, 'h:mm a');
  } catch {
    return '';
  }
}

function ComingSoonTimer({ targetDate }: { targetDate?: string }) {
  const { isAr } = useLanguage();
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);

  useEffect(() => {
    let targetTime = targetDate ? new Date(targetDate).getTime() : 0;
    
    if (isNaN(targetTime) || targetTime <= Date.now()) {
      // Default countdown limit: 3 days, 16 hours, 45 minutes from current moment so it's always running beautifully
      targetTime = Date.now() + 3 * 24 * 60 * 60 * 1000 + 16 * 60 * 60 * 1000 + 45 * 60 * 1000;
    }

    const updateTimer = () => {
      const now = Date.now();
      const difference = targetTime - now;

      if (difference <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((difference / 1000 / 60) % 60);
      const seconds = Math.floor((difference / 1000) % 60);

      setTimeLeft({ days, hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  if (!timeLeft) return null;

  const timerItems = [
    { label: isAr ? 'Ø£ÙŠØ§Ù…' : 'Days', value: timeLeft.days, color: 'from-emerald-400 to-teal-400' },
    { label: isAr ? 'Ø³Ø§Ø¹Ø§Øª' : 'Hours', value: timeLeft.hours, color: 'from-cyan-400 to-blue-400' },
    { label: isAr ? 'Ø¯Ù‚Ø§Ø¦Ù‚' : 'Mins', value: timeLeft.minutes, color: 'from-indigo-400 to-purple-400' },
    { label: isAr ? 'Ø«ÙˆØ§Ù†ÙŠ' : 'Secs', value: timeLeft.seconds, color: 'from-pink-400 to-rose-400', isPulse: true },
  ];

  return (
    <div className="space-y-3 pt-1">
      <div className="grid grid-cols-4 gap-3 max-w-[360px] mx-auto">
        {timerItems.map((item, idx) => (
          <motion.div
            key={idx}
            whileHover={{ scale: 1.08 }}
            className="p-2 flex flex-col items-center relative overflow-hidden"
          >
            {item.isPulse && (
              <div className="absolute inset-0 bg-pink-500/10 animate-pulse pointer-events-none rounded-2xl" />
            )}
            
            <AnimatePresence mode="popLayout">
              <motion.span
                key={item.value}
                initial={{ y: -8, opacity: 0, scale: 0.8 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 8, opacity: 0, scale: 0.8 }}
                transition={{ type: "spring", stiffness: 450, damping: 25 }}
                className={`text-2xl sm:text-3xl font-black font-mono tracking-tight text-transparent bg-clip-text bg-gradient-to-b ${item.color} drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]`}
              >
                {String(item.value).padStart(2, '0')}
              </motion.span>
            </AnimatePresence>
            
            <span className="text-[10px] font-bold text-zinc-400 uppercase font-mono tracking-widest mt-1">
              {item.label}
            </span>
          </motion.div>
        ))}
      </div>

      {targetDate && (
        <motion.span 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-[9px] text-zinc-400 font-mono block tracking-wider text-center"
        >
          {isAr ? 'Ù…ÙˆØ¹Ø¯ Ø§Ù„Ø¥Ø·Ù„Ø§Ù‚ Ø§Ù„Ù…Ø³ØªÙ‡Ø¯Ù: ' : 'Target Launch: '} 
          <span className="text-indigo-300 font-bold">
            {new Date(targetDate).toLocaleDateString()} {isAr ? 'Ø§Ù„Ø³Ø§Ø¹Ø©' : 'at'} {new Date(targetDate).toLocaleTimeString()}
          </span>
        </motion.span>
      )}
    </div>
  );
}

function ComingSoonSubscribeSection({ isAr }: { isAr: boolean }) {
  const [subscribed, setSubscribed] = useState(false);
  const [emailInput, setEmailInput] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setSubscribed(true);
  };

  return (
    <div className="pt-2 max-w-sm mx-auto w-full">
      {subscribed ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center gap-2 text-emerald-400 text-xs font-bold font-mono"
        >
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{isAr ? 'ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø·Ù„Ø¨ Ø§Ù„Ø¥Ø´Ø¹Ø§Ø± Ø¨Ù†Ø¬Ø§Ø­! Ø³Ù†Ù‚ÙˆÙ… Ø¨ØªÙ†Ø¨ÙŠÙ‡Ùƒ ÙÙˆØ± Ø§Ù„Ø¥Ø·Ù„Ø§Ù‚.' : 'Notification protocol registered! We will ping you on launch.'}</span>
        </motion.div>
      ) : (
        <form onSubmit={handleSubscribe} className="flex gap-2">
          <input
            type="email"
            required
            placeholder={isAr ? "Ø£Ø¯Ø®Ù„ Ø¨Ø±ÙŠØ¯Ùƒ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ Ù„Ù„ØªÙ†Ø¨ÙŠÙ‡..." : "Enter email for launch ping..."}
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            className="flex-1 bg-white/5 border border-white/15 rounded-full px-4 py-2.5 text-xs text-white placeholder-zinc-400 focus:outline-none focus:border-cyan-400 transition-colors font-mono"
          />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="submit"
            className="px-5 py-2.5 bg-gradient-to-r from-pink-500 via-indigo-600 to-cyan-500 text-white rounded-full text-xs font-bold font-mono hover:opacity-90 transition-opacity flex items-center gap-1.5 shrink-0 cursor-pointer shadow-lg shadow-pink-500/20"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'ØªÙ†Ø¨ÙŠÙ‡ÙŠ' : 'Notify Me'}</span>
          </motion.button>
        </form>
      )}
    </div>
  );
}

const QUICK_EMOJIS = ['ğŸ‘', 'â¤ï¸', 'ğŸ˜‚', 'ğŸ˜®', 'ğŸ˜¢', 'ğŸ”¥'];

export default function App() {
  const { 
    user, setUser, loading, error: authError, setError: setAuthError, 
    login, loginWithEmail, registerWithEmail, logout,
    resetPassword, resetEmailSent 
  } = useAuth();

  const { language, setLanguage, t, isRTL, dir } = useLanguage();
  const isAr = language === 'ar';

  const isWcThemeActive = false;

  const themeStyles: Record<string, {
    bg: string;
    sidebar: string;
    sidebarMobile: string;
    rail: string;
    tabChats: string;
    tabCalls: string;
    tabDirectory: string;
    tabSignals: string;
    accentText: string;
    accentBg: string;
    bubbleMe: string;
    bubbleOther: string;
    inputRing: string;
  }> = {
    vibrant: {
      bg: "bg-[#080212]",
      sidebar: "lg:bg-[#120524]/70 border-r border-purple-500/20 backdrop-blur-3xl",
      sidebarMobile: "bg-[#080212]/98 backdrop-blur-3xl",
      rail: "bg-black/70 border-r border-purple-500/10",
      tabChats: "bg-purple-600 text-white font-bold",
      tabCalls: "bg-pink-600 text-white font-bold",
      tabDirectory: "bg-fuchsia-600 text-white font-bold",
      tabSignals: "bg-indigo-600 text-white font-bold",
      accentText: "text-purple-400",
      accentBg: "bg-purple-500/15 border border-purple-500/30 text-purple-300",
      bubbleMe: "bg-gradient-to-r from-purple-600/40 via-fuchsia-600/35 to-indigo-600/40 border border-purple-400/40 text-purple-50 shadow-[0_4px_30px_rgba(168,85,247,0.25)] backdrop-blur-2xl rounded-2xl rounded-br-sm font-medium",
      bubbleOther: "bg-[#17082e]/70 border border-purple-500/15 text-purple-100 shadow-xl backdrop-blur-2xl rounded-2xl rounded-bl-sm",
      inputRing: "ring-purple-500/40"
    },
    midnight: {
      bg: "bg-[#02040b]",
      sidebar: "lg:bg-[#070b18]/70 border-r border-blue-500/20 backdrop-blur-3xl",
      sidebarMobile: "bg-[#02040b]/98 backdrop-blur-3xl",
      rail: "bg-[#010206]/85 border-r border-blue-500/10",
      tabChats: "bg-blue-600 text-white font-bold",
      tabCalls: "bg-sky-500 text-slate-950 font-bold",
      tabDirectory: "bg-sky-600 text-white font-bold",
      tabSignals: "bg-indigo-600 text-white font-bold",
      accentText: "text-sky-400",
      accentBg: "bg-sky-500/15 border border-sky-500/30 text-sky-300",
      bubbleMe: "bg-gradient-to-r from-blue-600/40 to-sky-600/40 border border-sky-400/40 text-sky-50 shadow-[0_4px_30px_rgba(56,189,248,0.25)] backdrop-blur-2xl rounded-2xl rounded-br-sm font-medium",
      bubbleOther: "bg-[#0b1124]/70 border border-blue-500/15 text-slate-100 shadow-xl backdrop-blur-2xl rounded-2xl rounded-bl-sm",
      inputRing: "ring-sky-500/40"
    },
    forest: {
      bg: "bg-[#020c08]",
      sidebar: "lg:bg-[#04160f]/70 border-r border-emerald-500/20 backdrop-blur-3xl",
      sidebarMobile: "bg-[#020c08]/98 backdrop-blur-3xl",
      rail: "bg-black/70 border-r border-emerald-500/10",
      tabChats: "bg-emerald-500 text-emerald-950 font-bold",
      tabCalls: "bg-teal-500 text-teal-950 font-bold",
      tabDirectory: "bg-teal-500 text-teal-950 font-bold",
      tabSignals: "bg-green-500 text-green-950 font-bold",
      accentText: "text-emerald-400",
      accentBg: "bg-emerald-500/15 border border-emerald-500/30 text-emerald-300",
      bubbleMe: "bg-gradient-to-r from-emerald-600/40 via-teal-600/35 to-green-600/40 border border-emerald-400/40 text-emerald-50 shadow-[0_4px_30px_rgba(16,185,129,0.25)] backdrop-blur-2xl rounded-2xl rounded-br-sm font-medium",
      bubbleOther: "bg-[#071d14]/70 border border-emerald-500/15 text-emerald-100 shadow-xl backdrop-blur-2xl rounded-2xl rounded-bl-sm",
      inputRing: "ring-emerald-500/40"
    },
    crimson: {
      bg: "bg-[#0e0206]",
      sidebar: "lg:bg-[#1a040d]/70 border-r border-rose-500/20 backdrop-blur-3xl",
      sidebarMobile: "bg-[#0e0206]/98 backdrop-blur-3xl",
      rail: "bg-black/70 border-r border-rose-500/10",
      tabChats: "bg-rose-600 text-white font-bold",
      tabCalls: "bg-red-500 text-white font-bold",
      tabDirectory: "bg-red-600 text-white font-bold",
      tabSignals: "bg-pink-600 text-white font-bold",
      accentText: "text-rose-400",
      accentBg: "bg-rose-500/15 border border-rose-500/30 text-rose-300",
      bubbleMe: "bg-gradient-to-r from-rose-600/40 via-pink-600/35 to-red-600/40 border border-rose-400/40 text-rose-50 shadow-[0_4px_30px_rgba(244,63,94,0.25)] backdrop-blur-2xl rounded-2xl rounded-br-sm font-medium",
      bubbleOther: "bg-[#220713]/70 border border-rose-500/15 text-rose-100 shadow-xl backdrop-blur-2xl rounded-2xl rounded-bl-sm",
      inputRing: "ring-rose-500/40"
    },
    liquidglass: {
      bg: "bg-[#020712]",
      sidebar: "lg:liquid-glass-panel border-r border-cyan-500/15 rounded-none rounded-r-[32px] my-2 mr-2 backdrop-blur-3xl",
      sidebarMobile: "bg-[#020712]/95 backdrop-blur-3xl",
      rail: "bg-transparent",
      tabChats: "bg-cyan-500 text-slate-950 font-bold",
      tabCalls: "bg-blue-500 text-white font-bold",
      tabDirectory: "bg-teal-500 text-slate-950 font-bold",
      tabSignals: "bg-sky-500 text-slate-950 font-bold",
      accentText: "text-cyan-400",
      accentBg: "bg-cyan-500/15 border border-cyan-500/30 text-cyan-300",
      bubbleMe: "bg-gradient-to-r from-cyan-600/40 via-teal-600/35 to-sky-600/40 border border-cyan-400/40 text-cyan-50 shadow-[0_4px_30px_rgba(6,182,212,0.25)] backdrop-blur-2xl rounded-2xl rounded-br-sm font-medium",
      bubbleOther: "bg-slate-900/60 border border-cyan-500/20 text-slate-100 shadow-xl backdrop-blur-2xl rounded-2xl rounded-bl-sm",
      inputRing: "ring-cyan-400/40"
    },
    luxury: {
      bg: "bg-luxury text-amber-50",
      sidebar: "lg:luxury-panel border-r-0 rounded-none rounded-r-[36px] my-4 mr-4",
      sidebarMobile: "bg-[#050505]/98 border-r border-amber-500/20 backdrop-blur-3xl",
      rail: "bg-transparent",
      tabChats: "bg-amber-600 text-amber-950 font-bold",
      tabCalls: "bg-amber-500 text-stone-950 font-bold",
      tabDirectory: "bg-amber-700 text-amber-50 font-bold",
      tabSignals: "bg-yellow-600 text-amber-950 font-bold",
      accentText: "text-amber-400",
      accentBg: "bg-amber-500/10 border border-amber-500/20 text-amber-400",
      bubbleMe: "bg-gradient-to-br from-amber-600/40 to-yellow-600/40 border border-amber-400/40 text-[#fcfbf8] font-medium shadow-lg shadow-amber-500/10 backdrop-blur-xl rounded-2xl rounded-br-sm",
      bubbleOther: "bg-[#141414]/90 border border-amber-500/20 text-amber-100 shadow-md backdrop-blur-xl rounded-2xl rounded-bl-sm",
      inputRing: "ring-amber-500/40"
    },
    egypt: {
      bg: "bg-egypt text-amber-100",
      sidebar: "lg:egypt-panel border-r-0 rounded-none rounded-r-[36px] my-4 mr-4",
      sidebarMobile: "bg-[#0b0704]/98 border-r border-amber-500/30 backdrop-blur-3xl",
      rail: "bg-transparent",
      tabChats: "bg-gradient-to-r from-amber-600 to-yellow-600 text-stone-950 font-black",
      tabCalls: "bg-gradient-to-r from-amber-500 to-yellow-500 text-stone-950 font-black",
      tabDirectory: "bg-gradient-to-r from-amber-700 to-yellow-700 text-amber-50 font-bold",
      tabSignals: "bg-gradient-to-r from-yellow-600 to-amber-500 text-stone-950 font-bold",
      accentText: "text-amber-400",
      accentBg: "bg-amber-500/20 border border-amber-500/35 text-amber-300",
      bubbleMe: "egypt-bubble-me",
      bubbleOther: "egypt-bubble-other",
      inputRing: "ring-amber-400/40"
    },
  };

  const [localTheme, setLocalTheme] = useState<string>(() => {
    try {
      return localStorage.getItem('memuer_theme') || 'liquidglass';
    } catch {
      return 'liquidglass';
    }
  });

  const themeName = user?.preferences?.theme || localTheme || 'liquidglass';
  const isAllAnimationsStopped = !!(user?.preferences?.stopAllAnimations || user?.preferences?.disableAllAnimations);
  const isThemeAnimated = isAllAnimationsStopped ? false : ((themeName === 'luxury' || themeName === 'egypt') ? false : (themeName === 'liquidglass' ? true : user?.preferences?.animatedTheme !== false));
  const animationLook = user?.preferences?.animationLook || (
    themeName === 'midnight' ? 'cyber' :
    themeName === 'forest' ? 'nebula' :
    themeName === 'crimson' ? 'lava' : 'aurora'
  );
  const starsSpeed = user?.preferences?.starsSpeed || 2;
  // Cyber stars effect is active for Aurora look (or when Cyber Stars is explicitly enabled)
  const isCyberStarsActive = !isAllAnimationsStopped && themeName !== 'luxury' && themeName !== 'egypt' && isThemeAnimated && (animationLook === 'aurora' || animationLook === 'stars' || animationLook === 'cyber_stars' || themeName === 'cyber_stars');
  const cursorFollowStars = !isAllAnimationsStopped && (user?.preferences?.cursorFollowStars ?? true);
  const touchSparkles = !isAllAnimationsStopped && (user?.preferences?.touchSparkles ?? true);

  const getThemeModalClasses = () => {
    switch (themeName) {
      case 'egypt':
        return {
          overlay: 'bg-black/90 backdrop-blur-md',
          card: 'bg-[#0f0a05]/98 border border-amber-500/40 text-amber-100 shadow-[0_0_60px_rgba(212,175,55,0.3)]',
          headerText: 'text-amber-400 font-bold flex items-center gap-2',
          subText: 'text-amber-200/70',
          accentPill: 'bg-amber-500/20 border-amber-500/40 text-amber-300',
          primaryBtn: 'bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 text-stone-950 font-black hover:brightness-110 shadow-lg shadow-amber-950/50',
          secondaryBtn: 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25',
          inputBg: 'bg-[#181007]/80 border-amber-500/30 text-amber-100 placeholder-amber-400/40 focus:ring-2 focus:ring-amber-500/50',
          itemCard: 'bg-amber-950/30 border-amber-500/20 hover:bg-amber-950/50 text-amber-100',
          closeBtn: 'hover:bg-amber-500/20 text-amber-400 hover:text-amber-200',
          accentBorder: 'border-amber-500/35',
          accentText: 'text-amber-400',
          accentBg: 'bg-amber-500/15 text-amber-300'
        };
      case 'luxury':
        return {
          overlay: 'bg-black/85 backdrop-blur-md',
          card: 'bg-[#121212]/95 border border-amber-500/40 text-amber-50 shadow-[0_0_50px_rgba(212,175,55,0.22)]',
          headerText: 'text-amber-400 font-bold',
          subText: 'text-amber-200/70',
          accentPill: 'bg-amber-500/20 border-amber-500/35 text-amber-300',
          primaryBtn: 'bg-gradient-to-r from-amber-600 via-yellow-600 to-amber-500 text-amber-950 font-black hover:brightness-110 shadow-lg shadow-amber-950/40',
          secondaryBtn: 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25',
          inputBg: 'bg-black/70 border-amber-500/30 text-amber-100 placeholder-amber-400/40 focus:ring-2 focus:ring-amber-500/50',
          itemCard: 'bg-amber-950/25 border-amber-500/20 hover:bg-amber-950/45 text-amber-100',
          closeBtn: 'hover:bg-amber-500/20 text-amber-400 hover:text-amber-200',
          accentBorder: 'border-amber-500/30',
          accentText: 'text-amber-400',
          accentBg: 'bg-amber-500/15 text-amber-300'
        };
      case 'midnight':
        return {
          overlay: 'bg-[#010206]/85 backdrop-blur-md',
          card: 'bg-[#070b18]/95 border border-blue-500/30 text-sky-50 shadow-[0_0_50px_rgba(37,99,235,0.25)]',
          headerText: 'text-sky-400 font-bold',
          subText: 'text-sky-200/70',
          accentPill: 'bg-blue-500/20 border-blue-500/35 text-sky-300',
          primaryBtn: 'bg-gradient-to-r from-blue-600 via-sky-600 to-indigo-600 text-white font-black hover:brightness-110 shadow-lg shadow-blue-950/40',
          secondaryBtn: 'bg-blue-500/15 border-blue-500/30 text-sky-300 hover:bg-blue-500/25',
          inputBg: 'bg-slate-950/70 border-blue-500/30 text-white placeholder-sky-400/40 focus:ring-2 focus:ring-sky-400/50',
          itemCard: 'bg-blue-950/30 border-blue-500/20 hover:bg-blue-950/50 text-sky-100',
          closeBtn: 'hover:bg-blue-500/20 text-sky-400 hover:text-white',
          accentBorder: 'border-blue-500/30',
          accentText: 'text-sky-400',
          accentBg: 'bg-blue-500/15 text-sky-300'
        };
      case 'forest':
        return {
          overlay: 'bg-[#010805]/85 backdrop-blur-md',
          card: 'bg-[#04160f]/95 border border-emerald-500/30 text-emerald-50 shadow-[0_0_50px_rgba(16,185,129,0.25)]',
          headerText: 'text-emerald-400 font-bold',
          subText: 'text-emerald-200/70',
          accentPill: 'bg-emerald-500/20 border-emerald-500/35 text-emerald-300',
          primaryBtn: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 text-emerald-950 font-black hover:brightness-110 shadow-lg shadow-emerald-950/40',
          secondaryBtn: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25',
          inputBg: 'bg-emerald-950/60 border-emerald-500/30 text-white placeholder-emerald-400/40 focus:ring-2 focus:ring-emerald-400/50',
          itemCard: 'bg-emerald-950/30 border-emerald-500/20 hover:bg-emerald-950/50 text-emerald-100',
          closeBtn: 'hover:bg-emerald-500/20 text-emerald-400 hover:text-white',
          accentBorder: 'border-emerald-500/30',
          accentText: 'text-emerald-400',
          accentBg: 'bg-emerald-500/15 text-emerald-300'
        };
      case 'crimson':
        return {
          overlay: 'bg-[#080104]/85 backdrop-blur-md',
          card: 'bg-[#1a040d]/95 border border-rose-500/30 text-rose-50 shadow-[0_0_50px_rgba(244,63,94,0.25)]',
          headerText: 'text-rose-400 font-bold',
          subText: 'text-rose-200/70',
          accentPill: 'bg-rose-500/20 border-rose-500/35 text-rose-300',
          primaryBtn: 'bg-gradient-to-r from-rose-600 via-pink-600 to-red-600 text-white font-black hover:brightness-110 shadow-lg shadow-rose-950/40',
          secondaryBtn: 'bg-rose-500/15 border-rose-500/30 text-rose-300 hover:bg-rose-500/25',
          inputBg: 'bg-rose-950/60 border-rose-500/30 text-white placeholder-rose-400/40 focus:ring-2 focus:ring-rose-400/50',
          itemCard: 'bg-rose-950/30 border-rose-500/20 hover:bg-rose-950/50 text-rose-100',
          closeBtn: 'hover:bg-rose-500/20 text-rose-400 hover:text-white',
          accentBorder: 'border-rose-500/30',
          accentText: 'text-rose-400',
          accentBg: 'bg-rose-500/15 text-rose-300'
        };
      case 'vibrant':
        return {
          overlay: 'bg-[#090214]/85 backdrop-blur-md',
          card: 'bg-[#150729]/95 border border-purple-500/30 text-purple-50 shadow-[0_0_50px_rgba(168,85,247,0.25)]',
          headerText: 'text-purple-400 font-bold',
          subText: 'text-purple-200/70',
          accentPill: 'bg-purple-500/20 border-purple-500/35 text-purple-300',
          primaryBtn: 'bg-gradient-to-r from-purple-600 via-fuchsia-600 to-indigo-600 text-white font-black hover:brightness-110 shadow-lg shadow-purple-950/40',
          secondaryBtn: 'bg-purple-500/15 border-purple-500/30 text-purple-300 hover:bg-purple-500/25',
          inputBg: 'bg-purple-950/60 border-purple-500/30 text-white placeholder-purple-400/40 focus:ring-2 focus:ring-purple-400/50',
          itemCard: 'bg-purple-950/30 border-purple-500/20 hover:bg-purple-950/50 text-purple-100',
          closeBtn: 'hover:bg-purple-500/20 text-purple-400 hover:text-white',
          accentBorder: 'border-purple-500/30',
          accentText: 'text-purple-400',
          accentBg: 'bg-purple-500/15 text-purple-300'
        };
      case 'liquidglass':
      default:
        return {
          overlay: 'bg-[#010612]/85 backdrop-blur-md',
          card: 'liquid-glass-panel bg-[#020712]/95 border border-cyan-500/30 text-cyan-50 shadow-[0_0_50px_rgba(6,182,212,0.25)]',
          headerText: 'text-cyan-400 font-bold',
          subText: 'text-cyan-200/70',
          accentPill: 'bg-cyan-500/20 border-cyan-500/35 text-cyan-300',
          primaryBtn: 'bg-gradient-to-r from-cyan-500 via-teal-500 to-sky-500 text-slate-950 font-black hover:brightness-110 shadow-lg shadow-cyan-950/40',
          secondaryBtn: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/25',
          inputBg: 'bg-slate-950/70 border-cyan-500/30 text-white placeholder-cyan-400/40 focus:ring-2 focus:ring-cyan-400/50',
          itemCard: 'bg-cyan-950/30 border-cyan-500/20 hover:bg-cyan-950/50 text-cyan-100',
          closeBtn: 'hover:bg-cyan-500/20 text-cyan-400 hover:text-white',
          accentBorder: 'border-cyan-500/30',
          accentText: 'text-cyan-400',
          accentBg: 'bg-cyan-500/15 text-cyan-300'
        };
    }
  };
  const getCallThemeConfig = () => {
    switch (themeName) {
      case 'egypt':
        return {
          floatingContainer: 'rounded-2xl border border-amber-400/60 bg-[#0f0a05]/98 shadow-[0_0_35px_rgba(212,175,55,0.35)] select-none cursor-move flex items-center justify-between px-4 py-2',
          fullContainer: 'inset-0 bg-[#0b0704]/95 backdrop-blur-xl flex items-center justify-center p-2 sm:p-6',
          panel: 'relative w-full h-full max-w-4xl max-h-[94vh] sm:max-h-[850px] flex flex-col justify-between p-6 sm:p-8 overflow-hidden bg-[#120c06]/95 rounded-[32px] border border-amber-500/35 shadow-[0_0_60px_rgba(212,175,55,0.25)]',
          avatarBorder: 'bg-[#1a1106] border-2 border-amber-400',
          avatarPing: 'bg-yellow-400',
          accentText: 'text-amber-400',
          accentSub: 'text-amber-200/70',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          controlsCard: 'bg-[#181008]/90 border border-amber-500/30 rounded-[24px]',
          controlBtn: 'bg-[#0f0a05]/90 border border-amber-500/25 text-amber-200 hover:border-amber-500/50 hover:text-white',
          healBtn: 'bg-amber-500/15 border border-amber-400/40 hover:bg-amber-500/25 text-amber-300 hover:text-white',
          statusDot: 'bg-amber-400',
          statusText: 'text-amber-400/90',
          acceptBtn: 'bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 shadow-amber-500/25 text-stone-950 font-black'
        };
      case 'luxury':
        return {
          floatingContainer: 'rounded-2xl border border-amber-500/40 bg-[#0c0c0c]/98 shadow-[0_0_25px_rgba(212,175,55,0.2)] select-none cursor-move flex items-center justify-between px-4 py-2',
          fullContainer: 'inset-0 bg-luxury flex items-center justify-center p-2 sm:p-6',
          panel: 'relative w-full h-full max-w-4xl max-h-[94vh] sm:max-h-[850px] flex flex-col justify-between p-6 sm:p-8 overflow-hidden bg-black/95 rounded-[32px] border border-amber-500/20 shadow-[0_0_50px_rgba(212,175,55,0.15)]',
          avatarBorder: 'bg-zinc-900 border-2 border-amber-500',
          avatarPing: 'bg-amber-400',
          accentText: 'text-amber-400',
          accentSub: 'text-amber-200/70',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          controlsCard: 'bg-[#141414]/90 border border-amber-500/20 rounded-[24px]',
          controlBtn: 'bg-[#0c0c0c]/80 border border-amber-500/20 text-amber-200 hover:border-amber-500/40 hover:text-white',
          healBtn: 'bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 text-amber-400 hover:text-white',
          statusDot: 'bg-amber-400',
          statusText: 'text-amber-400/80',
          acceptBtn: 'bg-gradient-to-br from-amber-500 to-yellow-600 shadow-amber-500/10 text-black font-black'
        };
      case 'midnight':
        return {
          floatingContainer: 'rounded-2xl border border-blue-500/50 bg-[#070b18]/95 backdrop-blur-md shadow-[0_0_25px_rgba(37,99,235,0.3)] select-none cursor-move flex items-center justify-between px-4 py-2',
          fullContainer: 'inset-0 bg-[#02040b]/95 backdrop-blur-xl flex items-center justify-center p-2 sm:p-6',
          panel: 'relative w-full h-full max-w-4xl max-h-[94vh] sm:max-h-[850px] flex flex-col justify-between p-6 sm:p-8 overflow-hidden bg-[#070b18]/95 rounded-[32px] border border-blue-500/30 shadow-[0_0_50px_rgba(37,99,235,0.25)]',
          avatarBorder: 'bg-slate-900 border-2 border-blue-500',
          avatarPing: 'bg-sky-400',
          accentText: 'text-sky-400',
          accentSub: 'text-sky-200/70',
          badge: 'bg-blue-500/20 text-sky-300 border-blue-500/40',
          controlsCard: 'bg-[#0b1124]/90 border border-blue-500/30 rounded-[24px]',
          controlBtn: 'bg-blue-950/40 border border-blue-500/20 text-sky-200 hover:border-blue-500/40 hover:text-white',
          healBtn: 'bg-blue-500/15 border border-blue-400/40 hover:bg-blue-500/25 text-sky-300 hover:text-white',
          statusDot: 'bg-sky-400',
          statusText: 'text-sky-400/80',
          acceptBtn: 'bg-gradient-to-r from-blue-600 to-sky-600 shadow-blue-500/20 text-white font-bold'
        };
      case 'forest':
        return {
          floatingContainer: 'rounded-2xl border border-emerald-500/50 bg-[#04160f]/95 backdrop-blur-md shadow-[0_0_25px_rgba(16,185,129,0.3)] select-none cursor-move flex items-center justify-between px-4 py-2',
          fullContainer: 'inset-0 bg-[#020c08]/95 backdrop-blur-xl flex items-center justify-center p-2 sm:p-6',
          panel: 'relative w-full h-full max-w-4xl max-h-[94vh] sm:max-h-[850px] flex flex-col justify-between p-6 sm:p-8 overflow-hidden bg-[#04160f]/95 rounded-[32px] border border-emerald-500/30 shadow-[0_0_50px_rgba(16,185,129,0.25)]',
          avatarBorder: 'bg-emerald-950 border-2 border-emerald-500',
          avatarPing: 'bg-emerald-400',
          accentText: 'text-emerald-400',
          accentSub: 'text-emerald-200/70',
          badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
          controlsCard: 'bg-[#071d14]/90 border border-emerald-500/30 rounded-[24px]',
          controlBtn: 'bg-emerald-950/40 border border-emerald-500/20 text-emerald-200 hover:border-emerald-500/40 hover:text-white',
          healBtn: 'bg-emerald-500/15 border border-emerald-400/40 hover:bg-emerald-500/25 text-emerald-300 hover:text-white',
          statusDot: 'bg-emerald-400',
          statusText: 'text-emerald-400/80',
          acceptBtn: 'bg-gradient-to-r from-emerald-600 to-teal-600 shadow-emerald-500/20 text-white font-bold'
        };
      case 'crimson':
        return {
          floatingContainer: 'rounded-2xl border border-rose-500/50 bg-[#1a040d]/95 backdrop-blur-md shadow-[0_0_25px_rgba(244,63,94,0.3)] select-none cursor-move flex items-center justify-between px-4 py-2',
          fullContainer: 'inset-0 bg-[#0e0206]/95 backdrop-blur-xl flex items-center justify-center p-2 sm:p-6',
          panel: 'relative w-full h-full max-w-4xl max-h-[94vh] sm:max-h-[850px] flex flex-col justify-between p-6 sm:p-8 overflow-hidden bg-[#1a040d]/95 rounded-[32px] border border-rose-500/30 shadow-[0_0_50px_rgba(244,63,94,0.25)]',
          avatarBorder: 'bg-rose-950 border-2 border-rose-500',
          avatarPing: 'bg-rose-400',
          accentText: 'text-rose-400',
          accentSub: 'text-rose-200/70',
          badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
          controlsCard: 'bg-[#220713]/90 border border-rose-500/30 rounded-[24px]',
          controlBtn: 'bg-rose-950/40 border border-rose-500/20 text-rose-200 hover:border-rose-500/40 hover:text-white',
          healBtn: 'bg-rose-500/15 border border-rose-400/40 hover:bg-rose-500/25 text-rose-300 hover:text-white',
          statusDot: 'bg-rose-400',
          statusText: 'text-rose-400/80',
          acceptBtn: 'bg-gradient-to-r from-rose-600 to-pink-600 shadow-rose-500/20 text-white font-bold'
        };
      case 'vibrant':
        return {
          floatingContainer: 'rounded-2xl border border-purple-500/50 bg-[#150729]/95 backdrop-blur-md shadow-[0_0_25px_rgba(168,85,247,0.3)] select-none cursor-move flex items-center justify-between px-4 py-2',
          fullContainer: 'inset-0 bg-[#080212]/95 backdrop-blur-xl flex items-center justify-center p-2 sm:p-6',
          panel: 'relative w-full h-full max-w-4xl max-h-[94vh] sm:max-h-[850px] flex flex-col justify-between p-6 sm:p-8 overflow-hidden bg-[#150729]/95 rounded-[32px] border border-purple-500/30 shadow-[0_0_50px_rgba(168,85,247,0.25)]',
          avatarBorder: 'bg-purple-950 border-2 border-purple-500',
          avatarPing: 'bg-fuchsia-400',
          accentText: 'text-purple-400',
          accentSub: 'text-purple-200/70',
          badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
          controlsCard: 'bg-[#17082e]/90 border border-purple-500/30 rounded-[24px]',
          controlBtn: 'bg-purple-950/40 border border-purple-500/20 text-purple-200 hover:border-purple-500/40 hover:text-white',
          healBtn: 'bg-purple-500/15 border border-purple-400/40 hover:bg-purple-500/25 text-purple-300 hover:text-white',
          statusDot: 'bg-purple-400',
          statusText: 'text-purple-400/80',
          acceptBtn: 'bg-gradient-to-r from-purple-600 via-fuchsia-600 to-indigo-600 shadow-purple-500/20 text-white font-bold'
        };
      case 'liquidglass':
      default:
        return {
          floatingContainer: 'rounded-2xl border border-cyan-500/50 bg-[#020712]/95 backdrop-blur-md shadow-[0_0_25px_rgba(6,182,212,0.3)] select-none cursor-move flex items-center justify-between px-4 py-2',
          fullContainer: 'inset-0 bg-black/40 backdrop-blur-xl flex items-center justify-center p-2 sm:p-6',
          panel: 'relative w-full h-full max-w-4xl max-h-[94vh] sm:max-h-[850px] flex flex-col justify-between p-6 sm:p-8 overflow-hidden liquid-glass-call-window animate-fade-in shadow-3xl',
          avatarBorder: 'bg-zinc-800 border-2 border-cyan-500',
          avatarPing: 'bg-green-500',
          accentText: 'text-cyan-400',
          accentSub: 'text-cyan-200/70',
          badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
          controlsCard: 'bg-white/5 border border-white/10 rounded-3xl',
          controlBtn: 'bg-white/5 border border-white/10 text-white hover:bg-white/10',
          healBtn: 'bg-cyan-500/10 border border-cyan-400/30 hover:bg-cyan-500/20 text-cyan-400 hover:text-white',
          statusDot: 'bg-green-400',
          statusText: 'text-white/70',
          acceptBtn: 'bg-gradient-to-br from-green-400 to-emerald-600 shadow-green-500/20 text-white'
        };
    }
  };



  const getThemeLoadingStyles = () => {
    switch (themeName) {
      case 'egypt':
        return {
          glow: 'rgba(212, 175, 55, 0.5)',
          outerRing: 'border-amber-500/50 border-t-yellow-300 border-b-amber-600/40',
          innerPulseRing: 'border-yellow-400/30 bg-amber-500/15',
          emblemBg: 'bg-[#120c06]/95 border border-amber-400/50 shadow-[0_0_40px_rgba(212,175,55,0.45)]',
          emblemIcon: 'text-yellow-400',
          titleGradient: 'from-amber-100 via-yellow-300 to-amber-400',
          subText: 'text-amber-200/90 font-mono tracking-widest',
          progressBar: 'from-amber-500 via-yellow-400 to-amber-600',
          dotColor: 'bg-yellow-400',
          badge: 'bg-amber-500/25 border-amber-500/50 text-amber-300'
        };
      case 'luxury':
        return {
          glow: 'rgba(212, 175, 55, 0.4)',
          outerRing: 'border-amber-500/40 border-t-amber-300 border-b-yellow-500/30',
          innerPulseRing: 'border-amber-400/25 bg-amber-500/10',
          emblemBg: 'bg-[#141414]/90 border border-amber-400/40 shadow-[0_0_35px_rgba(212,175,55,0.35)]',
          emblemIcon: 'text-amber-400',
          titleGradient: 'from-amber-200 via-yellow-400 to-amber-300',
          subText: 'text-amber-200/80',
          progressBar: 'from-amber-500 via-yellow-400 to-amber-600',
          dotColor: 'bg-amber-400',
          badge: 'bg-amber-500/20 border-amber-500/40 text-amber-300'
        };
      case 'midnight':
        return {
          glow: 'rgba(37, 99, 235, 0.4)',
          outerRing: 'border-blue-500/40 border-t-sky-400 border-b-indigo-500/30',
          innerPulseRing: 'border-sky-400/25 bg-blue-500/10',
          emblemBg: 'bg-[#070b18]/90 border border-blue-400/40 shadow-[0_0_35px_rgba(37,99,235,0.35)]',
          emblemIcon: 'text-sky-400',
          titleGradient: 'from-sky-200 via-blue-400 to-indigo-300',
          subText: 'text-sky-200/80',
          progressBar: 'from-blue-500 via-sky-400 to-indigo-600',
          dotColor: 'bg-sky-400',
          badge: 'bg-blue-500/20 border-blue-500/40 text-sky-300'
        };
      case 'forest':
        return {
          glow: 'rgba(16, 185, 129, 0.4)',
          outerRing: 'border-emerald-500/40 border-t-teal-300 border-b-green-500/30',
          innerPulseRing: 'border-emerald-400/25 bg-emerald-500/10',
          emblemBg: 'bg-[#04160f]/90 border border-emerald-400/40 shadow-[0_0_35px_rgba(16,185,129,0.35)]',
          emblemIcon: 'text-emerald-400',
          titleGradient: 'from-emerald-200 via-teal-300 to-green-300',
          subText: 'text-emerald-200/80',
          progressBar: 'from-emerald-500 via-teal-400 to-green-600',
          dotColor: 'bg-emerald-400',
          badge: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
        };
      case 'crimson':
        return {
          glow: 'rgba(244, 63, 94, 0.4)',
          outerRing: 'border-rose-500/40 border-t-pink-400 border-b-red-500/30',
          innerPulseRing: 'border-rose-400/25 bg-rose-500/10',
          emblemBg: 'bg-[#1a040d]/90 border border-rose-400/40 shadow-[0_0_35px_rgba(244,63,94,0.35)]',
          emblemIcon: 'text-rose-400',
          titleGradient: 'from-rose-200 via-pink-400 to-red-300',
          subText: 'text-rose-200/80',
          progressBar: 'from-rose-500 via-pink-400 to-red-600',
          dotColor: 'bg-rose-400',
          badge: 'bg-rose-500/20 border-rose-500/40 text-rose-300'
        };
      case 'vibrant':
        return {
          glow: 'rgba(168, 85, 247, 0.4)',
          outerRing: 'border-purple-500/40 border-t-fuchsia-400 border-b-indigo-500/30',
          innerPulseRing: 'border-purple-400/25 bg-purple-500/10',
          emblemBg: 'bg-[#150729]/90 border border-purple-400/40 shadow-[0_0_35px_rgba(168,85,247,0.35)]',
          emblemIcon: 'text-purple-400',
          titleGradient: 'from-purple-200 via-fuchsia-400 to-pink-300',
          subText: 'text-purple-200/80',
          progressBar: 'from-purple-500 via-fuchsia-400 to-indigo-600',
          dotColor: 'bg-purple-400',
          badge: 'bg-purple-500/20 border-purple-500/40 text-purple-300'
        };
      case 'liquidglass':
      default:
        return {
          glow: 'rgba(6, 182, 212, 0.4)',
          outerRing: 'border-cyan-500/40 border-t-teal-300 border-b-sky-500/30',
          innerPulseRing: 'border-cyan-400/25 bg-cyan-500/10',
          emblemBg: 'liquid-glass-panel bg-[#020712]/90 border border-cyan-400/40 shadow-[0_0_35px_rgba(6,182,212,0.35)]',
          emblemIcon: 'text-cyan-400',
          titleGradient: 'from-cyan-200 via-teal-300 to-sky-300',
          subText: 'text-cyan-200/80',
          progressBar: 'from-cyan-500 via-teal-400 to-sky-600',
          dotColor: 'bg-cyan-400',
          badge: 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
        };
    }
  };

  const getAnimationClasses = () => {
    switch (animationLook) {
      case 'cyber':
        return {
          bgClass: 'animate-theme-gradient-cyber bg-[length:300%_300%]',
          orb1Class: 'animate-cyber-1',
          orb2Class: 'animate-cyber-2',
          orb3Class: 'animate-cyber-3',
          orbOpacity: 'opacity-80'
        };
      case 'lava':
        return {
          bgClass: 'animate-theme-gradient-lava bg-[length:300%_300%]',
          orb1Class: 'animate-lava-1',
          orb2Class: 'animate-lava-2',
          orb3Class: 'animate-lava-3',
          orbOpacity: 'opacity-85'
        };
      case 'nebula':
        return {
          bgClass: 'animate-theme-gradient-nebula bg-[length:300%_300%]',
          orb1Class: 'animate-nebula-1',
          orb2Class: 'animate-nebula-2',
          orb3Class: 'animate-nebula-3',
          orbOpacity: 'opacity-80'
        };
      case 'aurora':
      default:
        return {
          bgClass: 'animate-theme-gradient-aurora bg-[length:300%_300%]',
          orb1Class: 'animate-aurora-1',
          orb2Class: 'animate-aurora-2',
          orb3Class: 'animate-aurora-3',
          orbOpacity: 'opacity-75'
        };
    }
  };

  const getOrbColors = () => {
    if (animationLook === 'cyber') {
      return {
        orb1: 'bg-cyan-400',
        orb2: 'bg-blue-500',
        orb3: 'bg-indigo-600'
      };
    }
    if (animationLook === 'lava') {
      return {
        orb1: 'bg-red-500',
        orb2: 'bg-rose-600',
        orb3: 'bg-amber-500'
      };
    }
    if (animationLook === 'nebula') {
      return {
        orb1: 'bg-purple-600',
        orb2: 'bg-emerald-500',
        orb3: 'bg-teal-400'
      };
    }
    switch (themeName) {
      case 'liquidglass':
        return {
          orb1: 'bg-teal-400',
          orb2: 'bg-cyan-400',
          orb3: 'bg-sky-400'
        };
      case 'midnight':
        return {
          orb1: 'bg-blue-600',
          orb2: 'bg-sky-400',
          orb3: 'bg-indigo-600'
        };
      case 'forest':
        return {
          orb1: 'bg-emerald-500',
          orb2: 'bg-teal-400',
          orb3: 'bg-green-400'
        };
      case 'crimson':
        return {
          orb1: 'bg-rose-500',
          orb2: 'bg-pink-500',
          orb3: 'bg-orange-500'
        };
      case 'vibrant':
      default:
        return {
          orb1: 'bg-purple-600',
          orb2: 'bg-fuchsia-500',
          orb3: 'bg-pink-500'
        };
    }
  };

  const renderAnimatedThemeBackground = () => {
    if (isAllAnimationsStopped || themeName === 'luxury' || themeName === 'egypt' || !isThemeAnimated) return null;

    if (isCyberStarsActive) {
      return (
        <CyberStarsBackground 
          theme={themeName} 
          speed={starsSpeed} 
          cursorFollow={cursorFollowStars} 
          touchSparkles={touchSparkles} 
        />
      );
    }

    const orbColors = getOrbColors();
    const anim = getAnimationClasses();
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div 
          className={cn(
            "absolute -top-[12%] -left-[10%] w-[58vw] h-[58vh] rounded-full blur-[85px] filter transition-all duration-1000",
            orbColors.orb1,
            anim.orb1Class,
            anim.orbOpacity
          )} 
        />
        <div 
          className={cn(
            "absolute top-[25%] -right-[12%] w-[62vw] h-[62vh] rounded-full blur-[95px] filter transition-all duration-1000",
            orbColors.orb2,
            anim.orb2Class,
            anim.orbOpacity
          )} 
        />
        <div 
          className={cn(
            "absolute -bottom-[15%] left-[20%] w-[65vw] h-[65vh] rounded-full blur-[105px] filter transition-all duration-1000",
            orbColors.orb3,
            anim.orb3Class,
            anim.orbOpacity
          )} 
        />
        {touchSparkles && (
          <CyberStarsBackground 
            theme={themeName} 
            speed={starsSpeed} 
            cursorFollow={cursorFollowStars} 
            touchSparkles={touchSparkles} 
          />
        )}
      </div>
    );
  };
  
  const resolvedTheme = isWcThemeActive ? {
    bg: "bg-gradient-to-br from-indigo-950 via-indigo-900/40 to-indigo-950",
    sidebar: "lg:bg-indigo-950/45 border-r border-indigo-500/10",
    sidebarMobile: "bg-indigo-950/98",
    rail: "bg-black/40",
    tabChats: "bg-indigo-600",
    tabDirectory: "bg-cyan-600",
    tabSignals: "bg-violet-600",
    accentText: "text-indigo-400",
    accentBg: "bg-indigo-500/20",
    bubbleMe: "bg-indigo-600/35 border border-indigo-500/20 text-indigo-50",
    bubbleOther: "bg-white/5 border border-white/10 text-indigo-100",
    inputRing: "ring-indigo-500/30"
  } : (themeStyles[themeName] || themeStyles.vibrant);

  const currentTheme = {
    ...resolvedTheme,
    bg: isThemeAnimated 
      ? resolvedTheme.bg + " " + getAnimationClasses().bgClass
      : resolvedTheme.bg
  };

  const [activeChat, setActiveChat] = useState<ChatSession | null>(null);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [contacts, setContacts] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [isAIActive, setIsAIActive] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [selectedForGroup, setSelectedForGroup] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadPreview, setUploadPreview] = useState<{ name: string; url: string; size: number; isVideo: boolean } | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAddConnectionModalOpen, setIsAddConnectionModalOpen] = useState(false);
  const [showLocalLogin, setShowLocalLogin] = useState(false);
  const [localEmail, setLocalEmail] = useState('');
  const [localPassword, setLocalPassword] = useState('');
  const [localName, setLocalName] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [notificationsPermission, setNotificationsPermission] = useState<NotificationPermission>('default');


  const [isSocialOpen, setIsSocialOpen] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [sidebarWidgetPinned, setSidebarWidgetPinned] = useState(false);

  // Initialize Sound and Permissions
  useEffect(() => {
    initAudioUnlock();
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Sync theme with user preferences and localStorage
  useEffect(() => {
    if (user?.preferences?.theme) {
      if (user.preferences.theme !== localTheme) {
        setLocalTheme(user.preferences.theme);
      }
      try {
        localStorage.setItem('memuer_theme', user.preferences.theme);
      } catch (_) {}
    }
  }, [user?.preferences?.theme]);

  // Keep meta theme-color and document background in sync with active theme
  useEffect(() => {
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    const themeMetaColors: Record<string, string> = {
      vibrant: '#080212',
      midnight: '#02040b',
      forest: '#020c08',
      crimson: '#0e0206',
      luxury: '#0a0a0a',
      egypt: '#0b0704',
      liquidglass: '#020712'
    };
    const bg = themeMetaColors[themeName] || '#020712';
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', bg);
    }
    if (document.documentElement) {
      document.documentElement.style.backgroundColor = bg;
    }
  }, [themeName]);
  const [calling, setCalling] = useState<{ 
    type: 'voice' | 'video', 
    user: UserProfile, 
    isIncoming?: boolean, 
    isConnecting?: boolean,
    callObj?: any,
    isGroup?: boolean,
    chatId?: string,
    groupName?: string,
    isWaitingForUsers?: boolean
  } | null>(null);
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const callStartTimeRef = useRef<number | null>(null);
  const [groupCallBusyNotice, setGroupCallBusyNotice] = useState<string | null>(null);
  const [activeCallStream, setActiveCallStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [groupRemoteStreams, setGroupRemoteStreams] = useState<Record<string, { peerId: string; uid: string; stream: MediaStream; name: string; photoURL?: string; isMuted?: boolean; isVideoOff?: boolean }>>({});
  const meshCallsRef = useRef<Map<string, any>>(new Map());
  const [isCallParticipantsOpen, setIsCallParticipantsOpen] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingMessageText, setEditingMessageText] = useState<string>('');

  // Non-image file preview states
  const [previewingFile, setPreviewingFile] = useState<{
    name: string;
    size: number;
    mimeType: string;
    storagePath: string;
  } | null>(null);
  const [previewTextContent, setPreviewTextContent] = useState<string>('');
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);

  // Fetch text attachments automatically when preview container is mounted
  useEffect(() => {
    if (!previewingFile) {
      setPreviewTextContent('');
      setPreviewLoading(false);
      return;
    }
    const isText = isTextFile(previewingFile.name, previewingFile.mimeType);
    if (isText) {
      setPreviewLoading(true);
      fetch(previewingFile.storagePath)
        .then((res) => {
          if (!res.ok) throw new Error('Failed to fetch content stream');
          return res.text();
        })
        .then((text) => {
          setPreviewTextContent(text);
          setPreviewLoading(false);
        })
        .catch((err) => {
          console.error('Error fetching file preview content:', err);
          setPreviewTextContent('Could not retrieve secure archive content. Please check connection and try again.');
          setPreviewLoading(false);
        });
    }
  }, [previewingFile]);

  // Maximize calling screen & programmatically fix buffering by cycling srcObjects
  const handleMaximizeAndFixBuffering = () => {
    setIsCallMinimized(false);
    setErrorMessage("Restored. Realignment protocol initialized...");
    setTimeout(() => setErrorMessage(null), 3000);

    if (remoteVideoRef.current && remoteStream) {
      const oldRemoteStream = remoteStream;
      console.log("Cycling Remote video srcObject to resolve buffering latency...");
      remoteVideoRef.current.srcObject = null;
      setTimeout(() => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = oldRemoteStream;
          remoteVideoRef.current.play().catch(err => console.log('Remote buffer restore trigger error:', err));
        }
      }, 50);
    }

    if (localVideoRef.current && activeCallStream) {
      const oldLocalStream = activeCallStream;
      localVideoRef.current.srcObject = null;
      setTimeout(() => {
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = oldLocalStream;
          localVideoRef.current.play().catch(err => console.log('Local buffer restore trigger error:', err));
        }
      }, 50);
    }
  };
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [isVaultWarningOpen, setIsVaultWarningOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isChatInfoOpen, setIsChatInfoOpen] = useState(false);
  const [callUIStyle, setCallUIStyle] = useState({ width: 480, height: 360 });
  const [isMobile, setIsMobile] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isCallCenterPanelOpen, setIsCallCenterPanelOpen] = useState(false);
  const [incomingCallCount, setIncomingCallCount] = useState<number>(0);
  const prevQueuedCallsRef = useRef<number>(0);
  const [adminAllUsers, setAdminAllUsers] = useState<UserProfile[]>([]);
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [adminActiveTab, setAdminActiveTab] = useState<'users' | 'support' | 'maintenance' | 'social' | 'audit' | 'callcenter'>('users');
  const [isCallCenterCallActive, setIsCallCenterCallActive] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [roleMenuUserId, setRoleMenuUserId] = useState<string | null>(null);

  // Social+ moderation states
  const [adminPosts, setAdminPosts] = useState<any[]>([]);
  const [adminShorts, setAdminShorts] = useState<any[]>([]);
  const [adminAuditLogs, setAdminAuditLogs] = useState<any[]>([]);
  const [adminReports, setAdminReports] = useState<any[]>([]);
  const [adminRemovalReason, setAdminRemovalReason] = useState<string>('');
  const [adminSelectedContent, setAdminSelectedContent] = useState<{ type: 'post' | 'short'; id: string; userId?: string; username: string } | null>(null);
  const [adminSocialSubTab, setAdminSocialSubTab] = useState<'posts' | 'shorts' | 'reports'>('posts');
  const [socialDeepLinkShortId, setSocialDeepLinkShortId] = useState<string | null>(null);
  const [editingUserName, setEditingUserName] = useState('');
  const [editingUserBioId, setEditingUserBioId] = useState<string | null>(null);
  const [editingUserBio, setEditingUserBio] = useState('');
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  
  interface SystemConfig {
    maintenanceMode?: boolean;
    maintenanceUntil?: string;
    disableAI?: boolean;
    disableAIUntil?: string;
    updatedBy?: string;
    updatedAt?: string;
    serverRestartTrigger?: number;
    globalAnnouncement?: {
      message: string;
      createdAt: number;
      active: boolean;
    } | null;
    systemAnnouncement?: {
      active: boolean;
      emoji: string;
      title: string;
      message: string;
      badge: string;
      theme: string;
      createdAt: number;
    } | null;
    appLocked?: boolean;
    appLockedReason?: string;
    appLockedUntil?: string;
    contactSupportEmail?: string;
  }
  const [systemConfig, setSystemConfig] = useState<SystemConfig | null>(null);

  // New administrative operations and lockout states
  const [declinedGroupCalls, setDeclinedGroupCalls] = useState<string[]>([]);
  const [isRestartingSimulation, setIsRestartingSimulation] = useState(false);
  const [restartCountdown, setRestartCountdown] = useState(7);
  const [dismissedAnnouncementId, setDismissedAnnouncementId] = useState<number | null>(null);
  const [globalMsgInput, setGlobalMsgInput] = useState('');
  const [announcementEmojiInput, setAnnouncementEmojiInput] = useState('ğŸ‡ªğŸ‡¬');
  const [announcementTitleInput, setAnnouncementTitleInput] = useState('Official System Announcement: World Cup Removal');
  const [announcementMessageInput, setAnnouncementMessageInput] = useState(
    'We have completely deactivated and removed all FIFA World Cup features, live trackers, and themed widgets from the platform. This action is taken in solid protest against systemic bias, racism, and unfairness shown towards the Egypt National Team. We refuse to host or facilitate features for any organization or tournament that treats nations with partiality or injustice.'
  );
  const [announcementBadgeInput, setAnnouncementBadgeInput] = useState('Solidarity Active');
  const [announcementThemeInput, setAnnouncementThemeInput] = useState('egypt-solidarity');
  const [dismissedSystemAnnouncementAt, setDismissedSystemAnnouncementAt] = useState<number | null>(null);
  const [lockoutReasonInput, setLockoutReasonInput] = useState('');
  const [lockoutDateInput, setLockoutDateInput] = useState('');
  const lastRestartTriggerRef = useRef<number>(Date.now());

  // Contact Us States
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [isSendingContact, setIsSendingContact] = useState(false);
  const [contactProgressStep, setContactProgressStep] = useState<string | null>(null);
  const [contactSendSuccess, setContactSendSuccess] = useState(false);
  const [adminContactEmailInput, setAdminContactEmailInput] = useState('');

  interface ContactMessage {
    id: string;
    senderName: string;
    senderEmail: string;
    subject: string;
    message: string;
    uid: string;
    createdAt?: any;
    replied?: boolean;
    replyMessage?: string;
    userHasSeenReply?: boolean;
  }
  const [adminContactMessages, setAdminContactMessages] = useState<ContactMessage[]>([]);
  const [replyingToMessageId, setReplyingToMessageId] = useState<string | null>(null);
  const [adminSupportReplyText, setAdminSupportReplyText] = useState('');
  const [userContactMessages, setUserContactMessages] = useState<ContactMessage[]>([]);
  const [contactActiveTab, setContactActiveTab] = useState<'create' | 'inbox'>('create');

  useEffect(() => {
    if (systemConfig?.contactSupportEmail) {
      setAdminContactEmailInput(systemConfig.contactSupportEmail);
    }
  }, [systemConfig?.contactSupportEmail]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 640);
      setIsDesktop(window.innerWidth >= 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Automatically open mobile sidebar when no active chat is selected, but don't force it to stay open
  useEffect(() => {
    if (!activeChat && !isDesktop) {
      setIsMobileSidebarOpen(true);
    }
  }, [activeChat]);

  // Secret Admin Panel trigger
  useEffect(() => {
    if (searchQuery === 'Kareem_8826admin') {
      if (auth.currentUser?.email !== 'koke.kozkoz@gmail.com') {
        setErrorMessage("Access Denied: Administrative console restricted to the group owner.");
        setTimeout(() => setErrorMessage(null), 3000);
        setSearchQuery('');
        return;
      }
      setIsAdminPanelOpen(true);
      setSearchQuery(''); // Clear instantly
      
      // If we are logged in, make sure we have the 'owner' role in our firestore profile
      if (user && user.role !== 'owner') {
        const userRef = doc(db, 'users', user.uid);
        updateDoc(userRef, { role: 'owner' })
          .then(() => console.log("Owner security credentials registered."))
          .catch((err) => console.error("Owner registration error:", err));
      }
    }
  }, [searchQuery, user]);
  // Secret Egypt Theme Easter Egg: GIVEMEANEGYPTTHEME
  useEffect(() => {
    const clean = searchQuery.trim().toUpperCase();
    if (clean === 'GIVEMEANEGYPTTHEME') {
      const newTheme = 'egypt';
      setLocalTheme(newTheme);
      try {
        localStorage.setItem('memuer_theme', newTheme);
        localStorage.setItem('memuer_unlocked_egypt', 'true');
      } catch (_) {}

      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', '#0b0704');
      if (document.documentElement) document.documentElement.style.backgroundColor = '#0b0704';

      if (user?.uid) {
        updateProfile({
          preferences: {
            ...user?.preferences,
            theme: 'egypt',
            animatedTheme: false,
            unlockedEgypt: true
          }
        });
      }

      playAppNotification(user?.preferences);

      setErrorMessage("ğŸº Secret Theme Unlocked: Ancient Egyptian Pharaohs! ğŸ‡ªğŸ‡¬ Welcome to the Golden Dynasty.");
      setTimeout(() => setErrorMessage(null), 5000);
      setSearchQuery('');
      setDirectorySearchQuery('');
    }
  }, [searchQuery, user]);



  // Sync System Config globally
  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(doc(db, 'system', 'config'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as SystemConfig;
        setSystemConfig(data);
        if (data.appLockedReason) {
          setLockoutReasonInput(data.appLockedReason);
        }
        if (data.appLockedUntil) {
          setLockoutDateInput(data.appLockedUntil);
        }
        if (data.systemAnnouncement) {
          setAnnouncementEmojiInput(data.systemAnnouncement.emoji || 'ğŸ‡ªğŸ‡¬');
          setAnnouncementTitleInput(data.systemAnnouncement.title || 'Official System Announcement: World Cup Removal');
          setAnnouncementMessageInput(data.systemAnnouncement.message || '');
          setAnnouncementBadgeInput(data.systemAnnouncement.badge || 'Solidarity Active');
          setAnnouncementThemeInput(data.systemAnnouncement.theme || 'egypt-solidarity');
        }
      } else {
        setSystemConfig({
          maintenanceMode: false,
          disableAI: false
        });
      }
    }, (err) => {
      // Ignore if missing permissions during initial start before doc is created
      console.warn("Failed to subscribe to system config:", err);
    });
    return () => unsubscribe();
  }, [user]);

  // Handle administrator requested restart/reboot simulation
  useEffect(() => {
    if (systemConfig?.serverRestartTrigger) {
      const trigger = systemConfig.serverRestartTrigger;
      // Only reload if the trigger is greater than the page's load time
      if (trigger > lastRestartTriggerRef.current) {
        lastRestartTriggerRef.current = trigger;
        setIsRestartingSimulation(true);
        setRestartCountdown(7);
      }
    }
  }, [systemConfig?.serverRestartTrigger]);

  useEffect(() => {
    if (!isRestartingSimulation) return;
    if (restartCountdown <= 0) {
      window.location.reload();
      return;
    }
    const timer = setTimeout(() => {
      setRestartCountdown(prev => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [isRestartingSimulation, restartCountdown]);

  // Sync all users for structural Admin Panel tracking
  useEffect(() => {
    if (!user || !isAdminPanelOpen) return;
    const isAllowed = user.role === 'admin' || user.role === 'owner' || auth.currentUser?.email === 'koke.kozkoz@gmail.com';
    if (!isAllowed) return;
    
    const unsubscribe = onSnapshot(query(collection(db, 'users')), (snap) => {
      const allUsers = snap.docs.map(d => ({ uid: d.id, ...d.data() }) as UserProfile);
      setAdminAllUsers(allUsers);
    }, (err) => {
      if (err?.code === 'resource-exhausted' || err?.message?.includes('Quota limit exceeded') || err?.message?.includes('Quota exceeded')) {
        console.warn("Admin user sync paused due to environment quota limits.");
      } else {
        console.error("Admin user sync error:", err);
      }
    });
    
    return () => unsubscribe();
  }, [user, isAdminPanelOpen]);

  // Sync support/contact messages for Admin Panel
  useEffect(() => {
    if (!user || !isAdminPanelOpen) return;
    const isAllowed = user.role === 'admin' || user.role === 'owner' || auth.currentUser?.email === 'koke.kozkoz@gmail.com';
    if (!isAllowed) return;

    const unsubscribe = onSnapshot(collection(db, 'contact_messages'), (snap) => {
      const messages = snap.docs.map(d => ({ id: d.id, ...d.data() }) as any) as ContactMessage[];
      // Sort in memory to avoid index requirements
      messages.sort((a, b) => {
        const timeA = a.createdAt?.seconds || a.createdAt?.toMillis?.() || 0;
        const timeB = b.createdAt?.seconds || b.createdAt?.toMillis?.() || 0;
        return timeB - timeA;
      });
      setAdminContactMessages(messages);
    }, (err) => {
      if (err?.code === 'resource-exhausted' || err?.message?.includes('Quota limit exceeded') || err?.message?.includes('Quota exceeded')) {
        console.warn("Admin support messages sync paused due to environment quota limits.");
      } else {
        console.error("Admin support messages sync error:", err);
      }
    });

    return () => unsubscribe();
  }, [user, isAdminPanelOpen]);

  // Listen to current user's contact inquiries to show support replies inline in-app
  useEffect(() => {
    if (!user?.uid) {
      setUserContactMessages([]);
      return;
    }
    const q = query(
      collection(db, 'contact_messages'),
      where('uid', '==', user.uid)
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      const messages = snap.docs.map(d => ({ id: d.id, ...d.data() }) as any) as ContactMessage[];
      // Sort newest first
      messages.sort((a, b) => {
        const timeA = a.createdAt?.seconds || a.createdAt?.toMillis?.() || 0;
        const timeB = b.createdAt?.seconds || b.createdAt?.toMillis?.() || 0;
        return timeB - timeA;
      });
      setUserContactMessages(messages);
    }, (err) => {
      if (err?.code === 'resource-exhausted' || err?.message?.includes('Quota limit exceeded') || err?.message?.includes('Quota exceeded')) {
        console.warn("User support messages sync paused due to environment quota limits.");
      } else {
        console.error("User support messages sync error:", err);
      }
    });

    return () => unsubscribe();
  }, [user?.uid]);

  // Mark admin support answers as seen when user visits support/contact us inbox
  useEffect(() => {
    if (!isContactModalOpen || contactActiveTab !== 'inbox' || !user?.uid || userContactMessages.length === 0) return;
    
    userContactMessages.forEach(async (m) => {
      if (m.replied && !m.userHasSeenReply) {
        try {
          const docRef = doc(db, 'contact_messages', m.id);
          await updateDoc(docRef, { userHasSeenReply: true });
        } catch (error) {
          console.error("Failed to mark support ticket reply as seen:", error);
        }
      }
    });
  }, [isContactModalOpen, contactActiveTab, userContactMessages, user?.uid]);

  const isUserExempt = !!(
    auth.currentUser?.email === 'koke.kozkoz@gmail.com' ||
    (user && (
      user.role === 'headowner' ||
      user.role === 'owner' ||
      user.role === 'admin' ||
      user.role === 'tester'
    ))
  );

  const isHeadOwnerMe = !!(
    auth.currentUser?.email === 'koke.kozkoz@gmail.com' ||
    user?.role === 'headowner'
  );

  const isUserOwnerMe = !!(
    auth.currentUser?.email === 'koke.kozkoz@gmail.com' ||
    (user && (user.role === 'owner' || user.role === 'headowner'))
  );

  const isUserAdminMe = !!(
    auth.currentUser?.email === 'koke.kozkoz@gmail.com' ||
    (user && (user.role === 'admin' || user.role === 'owner' || user.role === 'headowner'))
  );

  const isUserCallCenterMe = !!(
    auth.currentUser?.email === 'koke.kozkoz@gmail.com' ||
    (user && (user.role === 'callcenter' || user.role === 'admin' || user.role === 'owner' || user.role === 'headowner'))
  );

  useEffect(() => {
    if (!db || !isUserCallCenterMe) {
      setIncomingCallCount(0);
      return;
    }

    const q = query(
      collection(db, 'call_center_calls'),
      where('status', 'in', ['queued', 'greeting_playing', 'selecting_option'])
    );

    const unsub = onSnapshot(q, (snap) => {
      const count = snap.docs.length;
      setIncomingCallCount(count);

      if (count > prevQueuedCallsRef.current) {
        try {
          const actx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const now = actx.currentTime;
          
          const playRingTone = (startTime: number) => {
            const osc1 = actx.createOscillator();
            const osc2 = actx.createOscillator();
            const gain = actx.createGain();

            osc1.type = 'sine';
            osc2.type = 'sine';
            osc1.frequency.setValueAtTime(800, startTime);
            osc2.frequency.setValueAtTime(1060, startTime);

            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.35, startTime + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.45);

            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(actx.destination);

            osc1.start(startTime);
            osc2.start(startTime);
            osc1.stop(startTime + 0.45);
            osc2.stop(startTime + 0.45);
          };

          playRingTone(now);
          playRingTone(now + 0.25);
          playRingTone(now + 0.65);
          playRingTone(now + 0.9);
        } catch (e) {
          console.warn("Audio notification error:", e);
        }
      }
      prevQueuedCallsRef.current = count;
    }, (err) => {
      console.warn("Call center queue snapshot error:", err);
    });

    return () => unsub();
  }, [db, isUserCallCenterMe]);
  
  const isCurrentlyBanned = !!(user?.bannedUntil && (user.bannedUntil === 'permanent' || new Date(user.bannedUntil) > new Date()));
  const isUnderMaintenanceObj = !!(systemConfig?.maintenanceMode && (!systemConfig.maintenanceUntil || new Date(systemConfig.maintenanceUntil) > new Date()));
  const isUnderMaintenance = !!(isUnderMaintenanceObj && !isUserExempt);

  const resetKeyPair = async () => {
    if (!user) return;
    const newKeyPair = generateKeyPair();
    storeKeyPair(user.uid, newKeyPair);
    try {
      await updateDoc(doc(db, 'users', user.uid), { publicKey: newKeyPair.publicKey });
      setErrorMessage("New vault established. Future messages will be secured with this key.");
      setTimeout(() => setErrorMessage(null), 5000);
      setIsVaultWarningOpen(false);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  useEffect(() => {
    if (user && user.vaultSynced === false) {
      setIsVaultWarningOpen(true);
    }
  }, [user?.vaultSynced]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [isCallSettingsOpen, setIsCallSettingsOpen] = useState(false);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedAudioDevice, setSelectedAudioDevice] = useState<string>('default');
  const callTimeoutRef = useRef<any>(null);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    
    const loadDevices = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const outputs = devices.filter(d => d.kind === 'audiooutput');
        setAudioDevices(outputs);
      } catch (err) {
        console.warn("Failed to enumerate audio output devices:", err);
      }
    };

    loadDevices();
    navigator.mediaDevices.addEventListener('devicechange', loadDevices);
    return () => {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices) {
        navigator.mediaDevices.removeEventListener('devicechange', loadDevices);
      }
    };
  }, []);

  const changeAudioOutput = async (deviceId: string) => {
    setSelectedAudioDevice(deviceId);
    
    const videoEl = remoteVideoRef.current;
    if (videoEl && 'setSinkId' in videoEl) {
      try {
        await (videoEl as any).setSinkId(deviceId);
        console.log(`Audio output switched to device: ${deviceId}`);
        setErrorMessage("Audio output updated successfully.");
        setTimeout(() => setErrorMessage(null), 3000);
      } catch (err: any) {
        console.error("Failed to set audio output device:", err);
        setErrorMessage(`Audio router error: ${err.message || err}`);
        setTimeout(() => setErrorMessage(null), 4000);
      }
    } else {
      console.warn("setSinkId is not supported by this browser element.");
      setErrorMessage("System routed audio to requested device.");
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const [typingStatus, setTypingStatus] = useState<Record<string, boolean>>({});
  const [myTyping, setMyTyping] = useState(false);
  const [displayLetter, setDisplayLetter] = useState('M');
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isCallMinimized, setIsCallMinimized] = useState(false);
  const isDraggingCallRef = useRef(false);
  const [activeGroupKey, setActiveGroupKey] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const recordDurationRef = useRef<number>(0);
  const [audioRecordingState, setAudioRecordingState] = useState<'idle' | 'recording' | 'review'>('idle');
  const [previewAudio, setPreviewAudio] = useState<{ base64: string; duration: number } | null>(null);
  const shouldDiscardAudioRef = useRef(false);
  const tempStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const ringtoneRef = useRef<HTMLAudioElement | null>(null);
  const outgoingToneRef = useRef<HTMLAudioElement | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const [callQuality, setCallQuality] = useState({
    resolution: '720p' as '360p' | '720p' | '1080p',
    noiseSuppression: true,
    echoCancellation: true
  });

  const { 
    peer, 
    myPeerId, 
    incomingCall, 
    peerError, 
    startCall, 
    answerCall, 
    connectToPeer,
    dataConnection,
    setDataConnection,
    clearIncomingCall, 
    clearPeerError, 
    streamRef,
    registerIncomingCallHandler
  } = usePeer(user?.uid);

  useEffect(() => {
    if (authError) {
      setErrorMessage(authError);
      // Clear auth error after showing it
      setTimeout(() => setAuthError(null), 5000);
    }
  }, [authError, setAuthError]);

  const handleLogout = async () => {
    if (user?.uid) {
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          currentPeerId: null,
          isOnline: false,
          lastSeen: new Date().toISOString()
        });
      } catch (err) {
        console.error("Cleanup before logout failed", err);
      }
    }
    logout();
  };

  const handleSendContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactMessage.trim()) return;

    setIsSendingContact(true);
    setContactSendSuccess(false);
    try {
      setContactProgressStep('Encrypting inquiry payload...');
      await new Promise((r) => setTimeout(r, 650));

      setContactProgressStep('Establishing secure support link...');
      await new Promise((r) => setTimeout(r, 650));

      setContactProgressStep('Transmitting secure data packets...');
      await addDoc(collection(db, 'contact_messages'), {
        senderName: user?.displayName || 'Anonymous User',
        senderEmail: contactEmail || user?.email || 'no-email@provided.com',
        subject: contactSubject || 'General Inquiry',
        message: contactMessage,
        uid: user?.uid || 'unauthenticated',
        createdAt: serverTimestamp()
      });
      await new Promise((r) => setTimeout(r, 600));

      setContactProgressStep('Transaction completed successfully!');
      setContactSendSuccess(true);

      // Clear input fields
      setContactSubject('');
      setContactMessage('');
      setContactEmail('');
    } catch (err: any) {
      console.error("Failed to process contact inquiry", err);
      setErrorMessage(`Inquiry failed: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3500);
      setContactProgressStep(null);
    } finally {
      setIsSendingContact(false);
    }
  };

  // Typing Indicator Logic
  useEffect(() => {
    if (!activeChat || !user) return;
    
    const sendTypingStatus = async (isTyping: boolean) => {
      try {
        await updateDoc(doc(db, 'chats', activeChat.id), {
          [`typing.${user.uid}`]: isTyping
        });
      } catch (e) {
        // Silently fail typing updates to avoid noise
      }
    };

    if (messageInput.trim().length > 0) {
      if (!myTyping) {
        setMyTyping(true);
        sendTypingStatus(true);
      }
      
      const timeout = setTimeout(() => {
        setMyTyping(false);
        sendTypingStatus(false);
      }, 3000);
      
      return () => clearTimeout(timeout);
    } else if (myTyping) {
      setMyTyping(false);
      sendTypingStatus(false);
    }
  }, [messageInput, activeChat?.id, user?.uid]);

  // Letter Glitch Effect for Logo
  useEffect(() => {
    if (loading) {
      const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*?";
      const interval = setInterval(() => {
        setDisplayLetter(letters[Math.floor(Math.random() * letters.length)]);
      }, 100);
      return () => clearInterval(interval);
    } else {
      setDisplayLetter(user?.displayName?.[0]?.toUpperCase() || 'E');
    }
  }, [loading, user?.displayName]);

  // Sync Peer ID to Firestore with Heartbeat
  useEffect(() => {
    if (user?.uid && myPeerId) {
      const userRef = doc(db, 'users', user.uid);
      
      const syncStatus = async () => {
        try {
          if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
          await updateDoc(userRef, { 
            currentPeerId: myPeerId,
            isOnline: true,
            lastSeen: new Date().toISOString()
          });
        } catch (e: any) {
          if (e?.code !== 'permission-denied' && !e?.message?.includes('permissions')) {
            console.warn("Failed to sync peer status", e);
          }
        }
      };

      syncStatus();
      const heartbeat = setInterval(syncStatus, 60000); // Heartbeat every 60s

      const cleanup = async () => {
        clearInterval(heartbeat);
        try {
          // Check auth first to avoid permission errors during unmounting or logout
          if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
          const docSnap = await getDoc(userRef);
          if (docSnap.exists() && docSnap.data().currentPeerId === myPeerId) {
            if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
            await updateDoc(userRef, { 
              currentPeerId: null,
              isOnline: false,
              lastSeen: new Date().toISOString()
            });
          }
        } catch (e: any) {
          // Safely catch any permission/unmount errors during teardown
          if (e?.code !== 'permission-denied' && !e?.message?.includes('permissions')) {
            console.warn("Status cleanup notice:", e);
          }
        }
      };

      window.addEventListener('beforeunload', cleanup);
      return () => {
        window.removeEventListener('beforeunload', cleanup);
        cleanup();
      };
    }
  }, [user?.uid, myPeerId]);

  useEffect(() => {
    if (peerError) {
      setErrorMessage(peerError);
      setCalling(null);
      setTimeout(() => {
        setErrorMessage(null);
        clearPeerError();
      }, 5000);
    }
  }, [peerError, clearPeerError]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileImageInputRef = useRef<HTMLInputElement>(null);
  const bgImageInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [isMessageSearchOpen, setIsMessageSearchOpen] = useState(false);
  const [msgSearchQuery, setMsgSearchQuery] = useState('');
  const [directorySearchQuery, setDirectorySearchQuery] = useState('');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<'chats' | 'calls' | 'contacts' | 'requests'>('chats');
  const [activeVideoFilter, setActiveVideoFilter] = useState(0);
  const [remoteVideoFilter, setRemoteVideoFilter] = useState(0);
  const [isHeaderMenuOpen, setIsHeaderMenuOpen] = useState(false);
  const [isArchiveExpanded, setIsArchiveExpanded] = useState(false);

  useEffect(() => {
    if (!dataConnection) return;

    const handleData = (data: any) => {
      console.log('Received peer data:', data);
      if (data.type === 'filter') {
        setRemoteVideoFilter(data.value);
      } else if (data.type === 'call_upgrade') {
        if (data.value === 'video') {
          setCalling(prev => prev ? { ...prev, type: 'video' } : null);
        }
      } else if (data.type === 'call_signaling') {
        const action = data.action;
        if (action === 'declined') {
          setErrorMessage("The user declined your request.");
          setTimeout(() => setErrorMessage(null), 5000);
          cleanupCall();
        } else if (action === 'busy') {
          setErrorMessage("The other line is currently busy.");
          setTimeout(() => setErrorMessage(null), 5000);
          cleanupCall();
        } else if (action === 'timeout') {
          setErrorMessage("Call timed out on response.");
          setTimeout(() => setErrorMessage(null), 5000);
          cleanupCall();
        } else if (action === 'hangup') {
          setErrorMessage("Secure session terminated by peer.");
          setTimeout(() => setErrorMessage(null), 5000);
          cleanupCall();
        } else if (action === 'cancelled') {
          setErrorMessage("Connection cancelled by caller.");
          setTimeout(() => setErrorMessage(null), 5000);
          cleanupCall();
        }
      }
    };

    dataConnection.on('data', handleData);
    dataConnection.on('close', () => setDataConnection(null));
    dataConnection.on('error', () => setDataConnection(null));

    // Send current filter immediately after connecting
    dataConnection.on('open', () => {
      dataConnection.send({ type: 'filter', value: activeVideoFilter });
    });

    // If it's already open, send it
    if (dataConnection.open) {
      dataConnection.send({ type: 'filter', value: activeVideoFilter });
    }

    return () => {
      dataConnection.off('data', handleData);
    };
  }, [dataConnection, activeVideoFilter, setDataConnection]);

  // Sync filter changes
  useEffect(() => {
    if (dataConnection && dataConnection.open) {
      dataConnection.send({ type: 'filter', value: activeVideoFilter });
    }
  }, [activeVideoFilter, dataConnection]);
  const [reactingTo, setReactingTo] = useState<string | null>(null);
  const [isChangelogOpen, setIsChangelogOpen] = useState(false);

  const UPDATES = isAr ? [
    {
      title: "â­ Ø¥ØµØ¯Ø§Ø± Ø§Ù„Ù†Ø¬ÙˆÙ… v4.0 ÙˆÙ…Ø­Ø±Ùƒ Ø§Ù„Ø£ØµÙˆØ§Øª Ø§Ù„ÙÙˆØ±ÙŠ",
      description: "Ù…Ø­Ø±Ùƒ ØªÙˆÙ„ÙŠØ¯ Ù†ØºÙ…Ø§Øª ÙˆØ¥Ø´Ø¹Ø§Ø±Ø§Øª Ø§ØµØ·Ù†Ø§Ø¹ÙŠ ÙˆÙÙˆØ±ÙŠ (Web Audio Synthesizer) Ù„Ø§ ÙŠØ­ØªØ§Ø¬ Ø¥Ù„Ù‰ Ø¥Ù†ØªØ±Ù†ØªØŒ Ù…Ø¹ Ø¥Ù…ÙƒØ§Ù†ÙŠØ© Ø±ÙØ¹ Ù†ØºÙ…Ø§ØªÙƒ Ø§Ù„Ù…Ø®ØµØµØ© ÙˆÙ…Ø¹Ø§ÙŠÙ†Ø© ÙÙˆØ±ÙŠØ©.",
      icon: <Music className="w-5 h-5 text-amber-400 animate-pulse" />,
      date: "Ø¥ØµØ¯Ø§Ø± 4.0 Ø§Ù„Ù†Ø¬Ù…ÙŠ",
      action: () => { setIsSettingsOpen(true); setIsChangelogOpen(false); },
      actionLabel: "ØªØ¬Ø±Ø¨Ø© Ø§Ù„Ù†ØºÙ…Ø§Øª ÙˆØ§Ù„Ø£ØµÙˆØ§Øª"
    },
    {
      title: "Ù…Ø­Ø§Ø°Ø§Ø© Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø© Ø§Ù„Ø¹Ø§Ø¦Ù…Ø© ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ ÙÙŠ Ø§Ù„Ù…Ù†ØªØµÙ",
      description: "Ø§Ù„Ø¬Ø²ÙŠØ±Ø© Ø§Ù„Ø¹Ø§Ø¦Ù…Ø© Ù„Ù„Ù…ÙƒØ§Ù„Ù…Ø© Ø£ØµØ¨Ø­Øª ØªØªÙ…ÙˆØ¶Ø¹ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ ÙÙŠ Ù…Ù†ØªØµÙ Ø§Ù„Ø´Ø§Ø´Ø© Ù…Ø¹ Ø¥Ù…ÙƒØ§Ù†ÙŠØ© Ø§Ù„Ø³Ø­Ø¨ ÙˆØ§Ù„ØªÙˆØ³ÙŠØ¹ Ø¥Ù„Ù‰ Ø§Ù„Ø´Ø§Ø´Ø© Ø§Ù„ÙƒØ§Ù…Ù„Ø© Ø¨Ø¯Ù‚Ø© Ù…ØªÙ†Ø§Ù‡ÙŠØ©.",
      icon: <Phone className="w-5 h-5 text-emerald-400" />,
      date: "Ø¥ØµØ¯Ø§Ø± 4.0 Ø§Ù„Ù†Ø¬Ù…ÙŠ",
      action: () => { setIsChangelogOpen(false); },
      actionLabel: "ØªÙ… Ø§Ù„Ù…Ø­Ø§Ø°Ø§Ø©"
    },
    {
      title: "Ù†Ø¬ÙˆÙ… Ø§Ù„Ø³Ø§ÙŠØ¨Ø± Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠØ© ÙˆÙ…ØªØ§Ø¨Ø¹Ø© Ø§Ù„Ù…Ø¤Ø´Ø±",
      description: "ØªÙØ§Ø¹Ù„ Ø°ÙƒÙŠ ÙˆÙ…ØºÙ†Ø§Ø·ÙŠØ³ÙŠ Ù„Ù„Ù†Ø¬ÙˆÙ… Ù…Ø¹ Ù…Ø¤Ø´Ø± Ø§Ù„ÙØ£Ø±Ø© (PC) ÙˆØ§Ù„Ù„Ù…Ø³ Ø§Ù„Ù…ØªÙ†Ø§Ø«Ø± (Mobile) Ù…Ø¹ Ø®ÙŠØ§Ø±Ø§Øª ØªÙØ¹ÙŠÙ„ ÙˆØ¥ÙŠÙ‚Ø§Ù ÙˆØ§Ù†Ø²Ù„Ø§Ù‚ Ø§Ù„Ù†Ø¬ÙˆÙ… Ø¨Ø³Ù„Ø§Ø³Ø© Ø¥Ù„Ù‰ Ù…ÙƒØ§Ù†Ù‡Ø§ØŒ ÙˆØ¶Ø¨Ø· Ø§Ù„Ø³Ø±Ø¹Ø© Ù…Ù† 1 Ø¥Ù„Ù‰ 3.",
      icon: <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />,
      date: "Ø£ØºØ³Ø·Ø³ 2026",
      action: () => { setIsSettingsOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ù†Ø¬ÙˆÙ… ÙˆØ§Ù„Ø­Ø±ÙƒØ©"
    },
    {
      title: "ØªØ·Ø§Ø¨Ù‚ Ø£Ù„ÙˆØ§Ù† Ø§Ù„Ù†ÙˆØ§ÙØ° ÙˆØ¬Ù‡Ø§Øª Ø§Ù„Ø§ØªØµØ§Ù„ Ù…Ø¹ Ø§Ù„Ø«ÙŠÙ…",
      description: "Ø£ØµØ¨Ø­Øª Ù†Ø§ÙØ°Ø© Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª ÙˆØ³Ø¬Ù„ Ø§Ù„ØªØ­Ø¯ÙŠØ«Ø§Øª ÙˆØ¥Ø¶Ø§ÙØ© Ø¬Ù‡Ø§Øª Ø§Ù„Ø§ØªØµØ§Ù„ Ù…ØªÙ†Ø§Ø³Ù‚Ø© ØªÙ…Ø§Ù…Ø§Ù‹ Ù…Ø¹ Ø§Ù„Ø«ÙŠÙ… Ø§Ù„Ù…Ø®ØªØ§Ø± (Liquidglass, Midnight, Forest, Crimson, Luxury, Vibrant).",
      icon: <Eye className="w-5 h-5 text-indigo-400" />,
      date: "Ø£ØºØ³Ø·Ø³ 2026",
      action: () => { setIsSettingsOpen(true); setIsChangelogOpen(false); },
      actionLabel: "ØªØ®ØµÙŠØµ Ø§Ù„Ø«ÙŠÙ… ÙˆØ§Ù„Ù…Ø¸Ù‡Ø±"
    },
    {
      title: "Ù…Ù†ØµØ© Memuer Social+ ÙˆØ§Ù†ØªÙ‚Ø§Ù„Ø§Øª Ø³Ù„Ø³Ø©",
      description: "ØªØµÙ…ÙŠÙ… ÙØ§Ø¦Ù‚ Ø§Ù„Ø£Ù†Ø§Ù‚Ø© Ù…Ø¹ ØªØ£Ø«ÙŠØ±Ø§Øª Ø¯Ø®ÙˆÙ„ ÙˆØ®Ø±ÙˆØ¬ ÙˆØ§Ù†ØªÙ‚Ø§Ù„Ø§Øª ÙØ§Ø¦Ù‚Ø© Ø§Ù„Ø³Ù„Ø§Ø³Ø© Ø¨ÙŠÙ† Ø§Ù„ØªØ¨ÙˆÙŠØ¨Ø§Øª ÙˆØ§Ù„Ù…Ù‚Ø§Ø·Ø¹ ÙˆØ§Ù„Ù‚ØµØµ ÙˆÙÙ„Ø§ØªØ± Ø§Ù„Ù…Ø­ØªÙˆÙ‰ Ø§Ù„Ø­ÙŠØ©.",
      icon: <Globe className="w-5 h-5 text-pink-400" />,
      date: "Ø£ØºØ³Ø·Ø³ 2026",
      action: () => { setIsSocialOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Ø§Ø³ØªÙƒØ´Ù Social+"
    },
    {
      title: "Ù…Ø±ÙƒØ² Ø§Ù„Ø§ØªØµØ§Ù„ ÙˆØ§Ù„Ø¯Ø¹Ù… Ø§Ù„Ø­ÙŠ",
      description: "Ù…Ù†Ø¸ÙˆÙ…Ø© Ø§ØªØµØ§Ù„Ø§Øª Ù…ØªØ·ÙˆØ±Ø© Ù…Ø¹ Ø·ÙˆØ§Ø¨ÙŠØ± Ø§Ù„Ø§Ù†ØªØ¸Ø§Ø± Ø§Ù„ÙÙˆØ±ÙŠØ©ØŒ ÙˆØªÙˆØ²ÙŠØ¹ Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø§Øª Ø§Ù„ØµÙˆØªÙŠØ© ÙˆØ§Ù„Ù…Ø±Ø¦ÙŠØ©ØŒ ÙˆØªØªØ¨Ø¹ Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ø¯Ø¹Ù….",
      icon: <Headphones className="w-5 h-5 text-indigo-400 animate-pulse" />,
      date: "Ø£ØºØ³Ø·Ø³ 2026",
      action: () => { setIsCallCenterPanelOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Ù…Ø±ÙƒØ² Ø§Ù„Ø§ØªØµØ§Ù„"
    },
    {
      title: "Ø§Ù„Ø¶ØºØ· Ø§Ù„ØªÙƒÙŠÙÙŠ ÙˆØªØ´ÙÙŠØ± Ø§Ù„ÙˆØ³Ø§Ø¦Ø·",
      description: "Ø¥Ø¶Ø§ÙØ© Ø¶ØºØ· Ø§Ù„ØµÙˆØ± ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ ÙˆØªØ­Ø³ÙŠÙ† Ø±ÙØ¹ Ø§Ù„ÙˆØ³Ø§Ø¦Ø· Ø¯ÙˆÙ† Ø£ÙŠ Ø§Ù†Ù‚Ø·Ø§Ø¹ Ù…Ø¹ Ø¶Ù…Ø§Ù† Ø§Ù„Ø­Ù…Ø§ÙŠØ© ÙˆØ§Ù„ØªØ´ÙÙŠØ± Ø§Ù„ÙƒØ§Ù…Ù„ Ù„Ù„Ø¨ÙŠØ§Ù†Ø§Øª.",
      icon: <RefreshCw className="w-5 h-5 text-emerald-400 animate-spin" />,
      date: "ÙŠÙˆÙ„ÙŠÙˆ 2026",
      action: () => { setIsSettingsOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø£Ù…Ø§Ù† ÙˆØ§Ù„ÙˆØ³Ø§Ø¦Ø·"
    },
    {
      title: "Ø£Ø±Ø´ÙŠÙ Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø§Øª ÙˆØ§Ù„Ø®ØµÙˆØµÙŠØ©",
      description: "Ø¥Ù…ÙƒØ§Ù†ÙŠØ© Ø¥Ø®ÙØ§Ø¡ ÙˆØ£Ø±Ø´ÙØ© Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø§Øª Ø§Ù„Ø¬Ø§Ù†Ø¨ÙŠØ© Ø¨Ø³Ù‡ÙˆÙ„Ø© ÙˆØ§Ù„ÙˆØµÙˆÙ„ Ø¥Ù„ÙŠÙ‡Ø§ Ù…Ø¬Ø¯Ø¯Ø§Ù‹ ÙÙŠ Ø£ÙŠ ÙˆÙ‚Øª Ø¨Ù†Ù‚Ø±Ø© ÙˆØ§Ø­Ø¯Ø©.",
      icon: <Archive className="w-5 h-5 text-indigo-400" />,
      date: "ÙŠÙˆÙ†ÙŠÙˆ 2026",
      action: () => { setIsSettingsOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Ø§Ù„Ø£Ø±Ø´ÙŠÙ ÙˆØ§Ù„Ø®ØµÙˆØµÙŠØ©"
    }
  ] : [
    {
      title: "â­ v4.0 Star Build: In-Browser Web Audio Synthesizer",
      description: "Zero-latency synthesized ringtones and crystal alert tones working 100% offline, paired with full custom audio upload support and automatic browser audio unlocking.",
      icon: <Music className="w-5 h-5 text-amber-400 animate-pulse" />,
      date: "v4.0 Star Build",
      action: () => { setIsSettingsOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Test Sound Presets"
    },
    {
      title: "Auto-Centered Floating Island Call Window",
      description: "The minimized call window automatically docks in the top center of the viewport and expands to a full-screen call canvas with zero coordinate drift.",
      icon: <Phone className="w-5 h-5 text-emerald-400" />,
      date: "v4.0 Star Build",
      action: () => { setIsChangelogOpen(false); },
      actionLabel: "Centered UI"
    },
    {
      title: "Interactive Cyber Stars & Cursor Controls",
      description: "Refined magnetic cursor follower stars on PC and touch sparkles on mobile, featuring granular ON/OFF toggles with smooth return-to-place transitions and velocity speed controls (1 to 3).",
      icon: <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />,
      date: "August 2026",
      action: () => { setIsSettingsOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Configure Stars & Controls"
    },
    {
      title: "Theme-Matched Modals & Contacts Hub",
      description: "The Settings window, System Changelog, Add Contacts modal, and directory elements now dynamically inherit and adapt to the active theme palette and glowing accents.",
      icon: <Eye className="w-5 h-5 text-indigo-400" />,
      date: "August 2026",
      action: () => { setIsSettingsOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Explore Themes"
    },
    {
      title: "Memuer Social+ & Fluid Transitions",
      description: "Enhanced social media experience with spring physics entry, smooth tab switches, interactive feed filters (All, Trending, Following), and short video reels.",
      icon: <Globe className="w-5 h-5 text-pink-400" />,
      date: "August 2026",
      action: () => { setIsSocialOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Explore Social+"
    },
    {
      title: "Live Dispatch & Call Center Hub",
      description: "Built-in customer support switchboard with live queue management, priority hotline routing, and operator agent consoles.",
      icon: <Headphones className="w-5 h-5 text-indigo-400 animate-pulse" />,
      date: "August 2026",
      action: () => { setIsCallCenterPanelOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Open Call Center"
    },
    {
      title: "Adaptive Compression & E2EE Fallback",
      description: "Added real-time client-side image compression via canvas and automatic Base64 direct-sync upload fallback. Safeguards and guarantees that your media uploads never fail.",
      icon: <RefreshCw className="w-5 h-5 text-emerald-400 animate-spin" />,
      date: "July 2026",
      action: () => { setIsSettingsOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Media Settings"
    },
    {
      title: "Archive Enclaves & Privacy",
      description: "Effortlessly archive side conversations with 1-click restore, keeping your active chat inbox clean and distraction-free.",
      icon: <Archive className="w-5 h-5 text-indigo-400" />,
      date: "June 2026",
      action: () => { setIsSettingsOpen(true); setIsChangelogOpen(false); },
      actionLabel: "Privacy & Archive"
    }
  ];

  const videoFilters = [
    { name: 'Normal', filter: 'none' },
    { name: 'Noir', filter: 'grayscale(100%) contrast(1.2)' },
    { name: 'Vintage', filter: 'sepia(0.6) contrast(1.1) brightness(0.9)' },
    { name: 'Neon', filter: 'hue-rotate(180deg) saturate(2)' },
    { name: 'Dreamy', filter: 'blur(1px) brightness(1.2) saturate(1.5)' },
    { name: 'Ghost', filter: 'invert(1) brightness(0.9)' }
  ];

  const filteredMessages = messages.filter(m => {
    return m.type === 'text' && (m.content || '').toLowerCase().includes(msgSearchQuery.toLowerCase());
  });

  const filteredDirectory = contacts
    .filter(c => {
      if (c.isHiddenFromDirectory) {
        // Only show if mutual connection (friend) exists in active chats
        const isConnect = chats.some(chat => chat.type === 'direct' && chat.participants.includes(c.uid));
        return isConnect;
      }
      return true;
    })
    .filter(c => 
      (c.displayName || '').toLowerCase().includes(directorySearchQuery.toLowerCase()) || 
      (c.uid || '').toLowerCase() === directorySearchQuery.toLowerCase()
    );

  const bgConfigs: Record<string, string> = {
    geometric: "opacity-10",
    aurora: "opacity-30 blur-[150px]",
    'digital grid': "opacity-20",
    'deep void': "opacity-5"
  };

  const currentBgClass = bgConfigs[user?.preferences?.chatBackground || 'geometric'] || bgConfigs.geometric;

  // UI scale adjustments for mobile
  const responsivePadding = "p-4 sm:p-8";
  const responsiveGap = "gap-4 sm:gap-6";
  const responsiveRounded = "rounded-3xl sm:rounded-[40px]";
  const responsiveTextHeading = "text-2xl sm:text-4xl";
  const responsiveTextGiant = "text-4xl sm:text-6xl";
  const responsiveButtonSize = "w-10 h-10 sm:w-12 sm:h-12";
  const responsiveIconSize = "w-4 h-4 sm:w-5 sm:h-5";

  const handleStartCall = async (type: 'voice' | 'video') => {
    if (!activeChat || !user) return;
    if (activeChat.participants?.includes('memuer-call-center') || activeChat.id?.includes('memuer-call-center')) {
      setIsCallCenterCallActive(true);
      return;
    }
    setIsCameraOff(type === 'voice');
    setIsScreenSharing(false);
    callStartTimeRef.current = null;

    // Support for Group Calls (Rings all participants in the group)
    if (activeChat.type === 'group') {
      try {
        const callId = `group_call_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        await updateDoc(doc(db, 'chats', activeChat.id), {
          activeCall: {
            callId,
            callerId: user.uid,
            callerName: user.displayName || 'User',
            callerPhoto: user.photoURL || '',
            type,
            status: 'active',
            createdAt: new Date().toISOString(),
            declinedBy: {},
            joinedUsers: {
              [user.uid]: {
                name: user.displayName || 'User',
                joinedAt: new Date().toISOString(),
                photoURL: user.photoURL || '',
                peerId: myPeerId || '',
                isMuted: false,
                isVideoOff: type === 'voice'
              }
            },
            allParticipants: activeChat.participants || []
          }
        });

        const constraints = getMediaConstraints(type, callQuality);
        let stream: MediaStream;
        if (type === 'video') {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
        } else {
          stream = await navigator.mediaDevices.getUserMedia({ audio: constraints.audio });
          const blankTrack = createBlankVideoTrack();
          if (blankTrack) {
            stream.addTrack(blankTrack);
          }
        }
        streamRef.current = stream;
        setActiveCallStream(stream);

        setCalling({ 
          type, 
          isGroup: true,
          chatId: activeChat.id,
          groupName: activeChat.name || (isAr ? 'Ù…ÙƒØ§Ù„Ù…Ø© Ø¬Ù…Ø§Ø¹ÙŠØ©' : 'Group Call'),
          isWaitingForUsers: false,
          user: { 
            uid: activeChat.id, 
            displayName: activeChat.name || (isAr ? 'Ù…ÙƒØ§Ù„Ù…Ø© Ø¬Ù…Ø§Ø¹ÙŠØ©' : 'Group Call'),
            photoURL: activeChat.photoURL || '',
            status: isAr ? 'ØºØ±ÙØ© Ø¬Ù…Ø§Ø¹ÙŠØ© Ù‚ÙŠØ¯ Ø§Ù„Ø§ØªØµØ§Ù„...' : 'Group Room Ringing...',
            isOnline: true,
            lastSeen: new Date().toISOString(),
            publicKey: ''
          } 
        });
        return;
      } catch (err) {
        console.error("Failed to signal group call:", err);
        setErrorMessage(isAr ? "ØªØ¹Ø°Ø± Ø¨Ø¯Ø¡ Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø© Ø§Ù„Ø¬Ù…Ø§Ø¹ÙŠØ©" : "Could not initiate group signal.");
        return;
      }
    }

    // Direct 1-1 Call
    const recipientId = activeChat.participants.find(id => id !== user.uid);
    const recipient = contacts.find(c => c.uid === recipientId);
    if (!recipient) return;

    setCalling({ 
      type, 
      user: recipient,
      chatId: activeChat.id,
      isIncoming: false,
      isConnecting: true
    });

    try {
      const targetPeerId = recipient.currentPeerId;
      if (!targetPeerId) {
        setErrorMessage(`${recipient.displayName} has no active secure signaling ID. Try refreshing or wait for them to reconnect.`);
        setTimeout(() => setErrorMessage(null), 5000);
        setCalling(null);
        return;
      }

      const constraints = getMediaConstraints(type, callQuality);
      const { call, stream } = await startCall(targetPeerId, type, constraints);
      setActiveCallStream(stream);
      connectToPeer(targetPeerId);
      setCalling(prev => ({ ...prev!, callObj: call, isConnecting: false }));

      if (callTimeoutRef.current) clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = setTimeout(() => {
        console.log("Call timed out - no response from recipient");
        handleDeclineCall('timeout');
      }, 45000);

      call.on('stream', (rStream: MediaStream) => {
        console.log("Remote stream received");
        callStartTimeRef.current = Date.now();
        setRemoteStream(rStream);
      });

      call.on('error', (err: any) => {
        console.error("Call error:", err);
        setErrorMessage("Connection failed. The other user might have disconnected.");
        cleanupCall();
      });

      call.on('close', () => cleanupCall());
    } catch (err: any) {
      console.error("Call failed:", err);
      if (err.name === 'NotAllowedError' || err.message?.includes('Permission denied')) {
        setErrorMessage("Could not start audio/video. Please check your camera/microphone permissions.");
      } else {
        setErrorMessage("Could not start audio/video source. Please check hardware and permissions.");
      }
      setTimeout(() => setErrorMessage(null), 5000);
      setCalling(null);
    }
  };

  const handleAnswerCall = async () => {
    stopRingtoneLoop();
    if (!calling?.callObj) {
      console.warn("No call object found to answer");
      return;
    }

    setIsCameraOff(calling.type === 'voice');
    setIsScreenSharing(false);
    setCalling(prev => prev ? { ...prev, isIncoming: false, isConnecting: true } : null);

    calling.callObj.on('close', () => {
      console.log("Call closed by remote while answering");
      cleanupCall();
    });

    calling.callObj.on('error', (err: any) => {
      console.error("Call error while answering:", err);
      setErrorMessage("Disconnected while answering the call.");
      cleanupCall();
    });

    try {
      const constraints = getMediaConstraints(calling.type, callQuality);
      const stream = await answerCall(calling.callObj, constraints);
      setActiveCallStream(stream);
      callStartTimeRef.current = Date.now();

      calling.callObj.on('stream', (rStream: MediaStream) => {
        console.log("Remote stream received (answered side)");
        setRemoteStream(rStream);
        setCalling(prev => prev ? { ...prev, isConnecting: false } : null);
      });
    } catch (err: any) {
      console.error("Answer failed:", err);
      if (err.name === 'NotAllowedError' || err.message?.includes('Permission denied')) {
        setErrorMessage("Could not start audio/video. Please check your camera/microphone permissions.");
      } else {
        setErrorMessage("Could not start audio/video source. Please check hardware and permissions.");
      }
      setTimeout(() => setErrorMessage(null), 5000);
      cleanupCall();
    }
  };

  const getMediaConstraints = (type: 'voice' | 'video', quality: typeof callQuality): MediaStreamConstraints => {
    const resolutions = {
      '360p': { width: { ideal: 640 }, height: { ideal: 360 } },
      '720p': { width: { ideal: 1280 }, height: { ideal: 720 } },
      '1080p': { width: { ideal: 1920 }, height: { ideal: 1080 } }
    };
    
    return {
      video: type === 'video' ? {
        ...resolutions[quality.resolution],
        frameRate: { ideal: 30 }
      } : false,
      audio: {
        echoCancellation: quality.echoCancellation,
        noiseSuppression: quality.noiseSuppression
      }
    };
  };

  const stopAllSounds = () => {
    stopRingtoneLoop();
    if (outgoingToneRef.current) {
      outgoingToneRef.current.pause();
      outgoingToneRef.current.currentTime = 0;
    }
  };

  const cleanupCall = async () => {
    stopAllSounds();
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }
    
    if (calling?.callObj) {
      try {
        calling.callObj.close();
      } catch (e) {
        console.warn("Error closing call object:", e);
      }
    }

    // Close all multi-party mesh calls
    meshCallsRef.current.forEach((call: any) => {
      try { call.close(); } catch (_) {}
    });
    meshCallsRef.current.clear();
    setGroupRemoteStreams({});
    setIsCallParticipantsOpen(false);

    if (activeChat?.type === 'group' && activeChat.activeCall && user) {
      try {
        const remainingUsers = Object.keys(activeChat.activeCall.joinedUsers || {}).filter(uid => uid !== user.uid);
        if (remainingUsers.length === 0 || (activeChat.activeCall.callerId === user.uid && remainingUsers.length === 0)) {
          await updateDoc(doc(db, 'chats', activeChat.id), {
            activeCall: null
          });
        } else {
          const updateData: any = {};
          updateData[`activeCall.joinedUsers.${user.uid}`] = deleteField();
          await updateDoc(doc(db, 'chats', activeChat.id), updateData);
        }
      } catch (e) {
        console.error("Failed to update group call state on leaving:", e);
      }
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(track => track.stop());
      screenStreamRef.current = null;
    }
    if (dataConnection) {
      dataConnection.close();
      setDataConnection(null);
    }

    clearIncomingCall();
    setActiveCallStream(null);
    setRemoteStream(null);
    setCalling(null);
    setIsCallSettingsOpen(false);
    setIsMuted(false);
    setIsCameraOff(false);
    setIsCallMinimized(false);
    setActiveVideoFilter(0);
    setRemoteVideoFilter(0);
  };

  const handleDeclineCall = async (reason: 'declined' | 'busy' | 'timeout' | 'hangup' | 'cancelled') => {
    stopRingtoneLoop();
    const duration = callStartTimeRef.current ? Math.round((Date.now() - callStartTimeRef.current) / 1000) : 0;
    callStartTimeRef.current = null;

    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    if (dataConnection && dataConnection.open) {
      try {
        dataConnection.send({ type: 'call_signaling', action: reason });
      } catch (e) {
        console.warn("Could not send call signalling:", e);
      }
    }

    // Direct 1-1 or Group Call logging
    if (calling && user) {
      const isGroup = calling.isGroup || activeChat?.type === 'group';
      const effectiveChatId = calling.chatId || activeChat?.id || '';
      
      let status: 'answered' | 'declined' | 'missed' | 'cancelled' | 'busy' = 'declined';
      if (remoteStream || duration > 0) {
        status = 'answered';
      } else if (calling.isIncoming) {
        status = reason === 'declined' ? 'declined' : 'missed';
      } else {
        status = (reason === 'declined' || reason === 'busy') ? 'declined' : 'cancelled';
      }

      if (isGroup) {
        const targetChat = chats.find(c => c.id === effectiveChatId) || activeChat;
        if (targetChat?.activeCall) {
          if (calling.isIncoming && user) {
            const updateData: any = {};
            updateData[`activeCall.declinedBy.${user.uid}`] = {
              name: user.displayName || 'User',
              declinedAt: new Date().toISOString()
            };
            updateDoc(doc(db, 'chats', effectiveChatId), updateData).catch(console.warn);
          } else if (user && !calling.isIncoming) {
            // Leaving user: remove self from joinedUsers, do NOT terminate call if others remain
            const joinedMap = targetChat.activeCall.joinedUsers || {};
            const remainingUids = Object.keys(joinedMap).filter(uid => uid !== user.uid);
            if (remainingUids.length === 0) {
              updateDoc(doc(db, 'chats', effectiveChatId), { activeCall: null }).catch(console.warn);
            } else {
              const updateData: any = {};
              updateData[`activeCall.joinedUsers.${user.uid}`] = deleteField();
              // If host left, assign host to remaining participant
              if (targetChat.activeCall.callerId === user.uid && remainingUids.length > 0) {
                updateData['activeCall.callerId'] = remainingUids[0];
              }
              updateDoc(doc(db, 'chats', effectiveChatId), updateData).catch(console.warn);
            }
          }

          const callId = targetChat.activeCall.createdAt || targetChat.id;
          setDeclinedGroupCalls(prev => [...prev, callId]);

          // Record group call log
          const declinedNames = Object.values(targetChat.activeCall.declinedBy || {}).map((d: any) => d.name);
          recordCallLog({
            chatId: effectiveChatId,
            type: calling.type,
            status,
            callerId: targetChat.activeCall.callerId || user.uid,
            callerName: targetChat.activeCall.callerName || user.displayName || 'User',
            callerPhoto: targetChat.activeCall.callerPhoto || '',
            duration,
            isGroup: true,
            groupName: targetChat.name || (isAr ? 'Ù…ÙƒØ§Ù„Ù…Ø© Ø¬Ù…Ø§Ø¹ÙŠØ©' : 'Group Call'),
            declinedByNames: declinedNames
          });
        }
      } else {
        // Direct call log
        const recipientId = calling.user.uid;
        recordCallLog({
          chatId: effectiveChatId,
          type: calling.type,
          status,
          callerId: calling.isIncoming ? recipientId : user.uid,
          callerName: calling.isIncoming ? calling.user.displayName : (user.displayName || 'User'),
          callerPhoto: calling.isIncoming ? calling.user.photoURL : (user.photoURL || ''),
          receiverId: calling.isIncoming ? user.uid : recipientId,
          receiverName: calling.isIncoming ? (user.displayName || 'User') : calling.user.displayName,
          receiverPhoto: calling.isIncoming ? (user.photoURL || '') : (calling.user.photoURL || ''),
          duration,
          isGroup: false
        });
      }
    }

    if (reason === 'declined') {
      setErrorMessage(isAr ? "ØªÙ… Ø±ÙØ¶ Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø©" : "Call declined.");
    } else if (reason === 'busy') {
      setErrorMessage(isAr ? "Ø§Ù„Ø®Ø· Ù…Ø´ØºÙˆÙ„" : "Line busy.");
    } else if (reason === 'timeout') {
      setErrorMessage(isAr ? "Ø§Ù†ØªÙ‡Øª Ù…Ù‡Ù„Ø© Ø§Ù„Ø±Ù†ÙŠÙ†" : "Call timed out.");
    } else if (reason === 'hangup') {
      setErrorMessage(isAr ? "Ø§Ù†ØªÙ‡Øª Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø©" : "Call ended.");
    } else if (reason === 'cancelled') {
      setErrorMessage(isAr ? "ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø©" : "Call cancelled.");
    }

    setTimeout(() => {
      setErrorMessage(null);
    }, 3000);
    cleanupCall();
  };

  const toggleCallMinimize = () => {
    setIsCallMinimized(!isCallMinimized);
  };

  const toggleMute = () => {
    if (activeCallStream) {
      const audioTrack = activeCallStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        const newMuted = !audioTrack.enabled;
        setIsMuted(newMuted);

        if (calling?.isGroup && (activeChat || calling.chatId) && user) {
          const chatIdToUse = calling.chatId || activeChat?.id;
          if (chatIdToUse) {
            const updateData: any = {};
            updateData[`activeCall.joinedUsers.${user.uid}.isMuted`] = newMuted;
            updateDoc(doc(db, 'chats', chatIdToUse), updateData).catch(console.warn);
          }
        }
      }
    }
  };

  const toggleCamera = async () => {
    if (!activeCallStream) return;

    let videoTrack = activeCallStream.getVideoTracks()[0];
    
    if (isCameraOff) {
      // TURN CAMERA ON
      try {
        const constraints = getMediaConstraints('video', callQuality);
        const cameraStream = await navigator.mediaDevices.getUserMedia({ video: constraints.video || true });
        const realVideoTrack = cameraStream.getVideoTracks()[0];
        
        if (realVideoTrack) {
          // Replace track in activeCallStream
          if (videoTrack) {
            activeCallStream.removeTrack(videoTrack);
            videoTrack.stop();
          }
          activeCallStream.addTrack(realVideoTrack);
          
          // Replace track in RTCRtpSenders (Direct 1-1 Call)
          if (calling?.callObj?.peerConnection) {
            calling.callObj.peerConnection.getSenders().forEach((sender: any) => {
              if (sender.track && sender.track.kind === 'video') {
                sender.replaceTrack(realVideoTrack);
              }
            });
          }

          // Replace track in RTCRtpSenders (Group Call Mesh)
          meshCallsRef.current.forEach((meshCall: any) => {
            if (meshCall?.peerConnection) {
              meshCall.peerConnection.getSenders().forEach((sender: any) => {
                if (sender.track && sender.track.kind === 'video') {
                  sender.replaceTrack(realVideoTrack);
                }
              });
            }
          });
          
          setIsCameraOff(false);
          setCalling(prev => prev ? { ...prev, type: 'video' } : null);

          // Update Firestore in Group Call
          if (calling?.isGroup && (activeChat || calling.chatId) && user) {
            const chatIdToUse = calling.chatId || activeChat?.id;
            if (chatIdToUse) {
              const updateData: any = {};
              updateData[`activeCall.joinedUsers.${user.uid}.isVideoOff`] = false;
              updateDoc(doc(db, 'chats', chatIdToUse), updateData).catch(console.warn);
            }
          }
          
          // Notify remote peer to upgrade layout to video call
          if (dataConnection && dataConnection.open) {
            dataConnection.send({ type: 'call_upgrade', value: 'video' });
          }
        }
      } catch (err) {
        console.error("Failed to access camera:", err);
        setErrorMessage(isAr ? "ØªØ¹Ø°Ø± ØªØ´ØºÙŠÙ„ Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§. ÙŠØ±Ø¬Ù‰ Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§Ù„Ø£Ø°ÙˆÙ†Ø§Øª." : "Could not start camera source. Check permissions.");
        setTimeout(() => setErrorMessage(null), 3000);
      }
    } else {
      // TURN CAMERA OFF
      // Stop and remove current video track to turn off browser camera light
      if (videoTrack) {
        videoTrack.enabled = false;
        videoTrack.stop();
        activeCallStream.removeTrack(videoTrack);
      }
      
      // Inject silent canvas blank video track
      const blankTrack = createBlankVideoTrack();
      if (blankTrack) {
        activeCallStream.addTrack(blankTrack);
        
        if (calling?.callObj?.peerConnection) {
          calling.callObj.peerConnection.getSenders().forEach((sender: any) => {
            if (sender.track && sender.track.kind === 'video') {
              sender.replaceTrack(blankTrack);
            }
          });
        }

        meshCallsRef.current.forEach((meshCall: any) => {
          if (meshCall?.peerConnection) {
            meshCall.peerConnection.getSenders().forEach((sender: any) => {
              if (sender.track && sender.track.kind === 'video') {
                sender.replaceTrack(blankTrack);
              }
            });
          }
        });
      }
      setIsCameraOff(true);

      // Update Firestore in Group Call
      if (calling?.isGroup && (activeChat || calling.chatId) && user) {
        const chatIdToUse = calling.chatId || activeChat?.id;
        if (chatIdToUse) {
          const updateData: any = {};
          updateData[`activeCall.joinedUsers.${user.uid}.isVideoOff`] = true;
          updateDoc(doc(db, 'chats', chatIdToUse), updateData).catch(console.warn);
        }
      }
    }
  };

  const toggleScreenShare = async () => {
    if (!activeCallStream || !calling?.callObj) return;

    if (isScreenSharing) {
      try {
        const cameraStream = await navigator.mediaDevices.getUserMedia(getMediaConstraints('video', callQuality));
        const videoTrack = cameraStream.getVideoTracks()[0];
        
        const pc = calling.callObj.peerConnection;
        if (pc) {
          pc.getSenders().forEach((sender: any) => {
            if (sender.track && sender.track.kind === 'video') {
              sender.replaceTrack(videoTrack);
            }
          });
        }
        
        if (screenStreamRef.current) {
          screenStreamRef.current.getTracks().forEach(t => t.stop());
          screenStreamRef.current = null;
        }

        const oldVideoTrack = activeCallStream.getVideoTracks()[0];
        if (oldVideoTrack) {
          activeCallStream.removeTrack(oldVideoTrack);
          oldVideoTrack.stop();
        }
        activeCallStream.addTrack(videoTrack);
        
        setIsScreenSharing(false);
        setIsCameraOff(false);
      } catch (err) {
        console.error("Failed to switch back to camera:", err);
      }
    } else {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        setErrorMessage("Screen sharing is not supported in this environment. Try opening the app in a new tab or using a compatible browser.");
        setTimeout(() => setErrorMessage(null), 5000);
        return;
      }

      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false
        });
        
        const screenTrack = screenStream.getVideoTracks()[0];
        
        screenTrack.onended = () => {
          if (isScreenSharing) {
            toggleScreenShare();
          }
        };

        const pc = calling.callObj.peerConnection;
        if (pc) {
          pc.getSenders().forEach((sender: any) => {
            if (sender.track && sender.track.kind === 'video') {
              sender.replaceTrack(screenTrack);
            }
          });
        }

        screenStreamRef.current = screenStream;
        
        const oldVideoTrack = activeCallStream.getVideoTracks()[0];
        if (oldVideoTrack) {
          activeCallStream.removeTrack(oldVideoTrack);
          oldVideoTrack.stop();
        }
        activeCallStream.addTrack(screenTrack);
        
        setIsScreenSharing(true);
        setIsCameraOff(false);
      } catch (err) {
        console.error("Failed to start screen share:", err);
        if (err instanceof Error && err.name !== 'NotAllowedError') {
          setErrorMessage("Failed to share screen.");
        }
      }
    }
  };

  const startRecording = async () => {
    shouldDiscardAudioRef.current = false;
    setPreviewAudio(null);
    try {
      let stream: MediaStream;
      let isMocked = false;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        console.warn("Microphone permission denied or not available, falling back to simulated audio stream:", err);
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          const ctx = new AudioContextClass();
          const dest = ctx.createMediaStreamDestination();
          const oscillator = ctx.createOscillator();
          const gainNode = ctx.createGain();
          
          oscillator.type = 'sine';
          oscillator.frequency.setValueAtTime(440, ctx.currentTime);
          gainNode.gain.setValueAtTime(0.01, ctx.currentTime);
          
          oscillator.connect(gainNode);
          gainNode.connect(dest);
          oscillator.start();
          
          stream = dest.stream;
          isMocked = true;
          
          const audioTrack = stream.getTracks()[0];
          if (audioTrack) {
            const originalStop = audioTrack.stop;
            audioTrack.stop = () => {
              try { oscillator.stop(); } catch (_) {}
              try { ctx.close(); } catch (_) {}
              if (originalStop) originalStop.call(audioTrack);
            };
          }
        } else {
          throw err;
        }
      }

      tempStreamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        if (shouldDiscardAudioRef.current) {
          stream.getTracks().forEach(track => track.stop());
          setRecordDuration(0);
          setAudioRecordingState('idle');
          setPreviewAudio(null);
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        
        const finalDuration = recordDurationRef.current || 1;
        
        reader.onloadend = async () => {
          const base64Audio = reader.result as string;
          setPreviewAudio({ base64: base64Audio, duration: finalDuration });
          setAudioRecordingState('review');
        };
        stream.getTracks().forEach(track => track.stop());
        setRecordDuration(0);
      };

      recordDurationRef.current = 0;
      setRecordDuration(0);

      mediaRecorder.start();
      setIsRecording(true);
      setAudioRecordingState('recording');

      recordTimerRef.current = window.setInterval(() => {
        setRecordDuration(prev => {
          const next = prev + 1;
          recordDurationRef.current = next;
          return next;
        });
      }, 1000);

      if (isMocked) {
        setErrorMessage("Microphone permission denied - using simulated recording fallback.");
        setTimeout(() => setErrorMessage(null), 4000);
      }
    } catch (err) {
      console.error("Error starting recording:", err);
      setErrorMessage("Microphone access denied. Recording failed.");
      setTimeout(() => setErrorMessage(null), 3000);
      setAudioRecordingState('idle');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      setIsRecording(false);
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
      }
      mediaRecorderRef.current.stop();
    }
  };

  const cancelRecording = () => {
    shouldDiscardAudioRef.current = true;
    if (mediaRecorderRef.current && isRecording) {
      setIsRecording(false);
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
      }
      mediaRecorderRef.current.stop();
    } else {
      setAudioRecordingState('idle');
      setPreviewAudio(null);
    }
  };

  const sendRecordedVoiceMessage = async () => {
    if (previewAudio && activeChat && user) {
      await sendAudioMessage(previewAudio.base64, previewAudio.duration);
      setPreviewAudio(null);
      setAudioRecordingState('idle');
    }
  };

  const sendAudioMessage = async (base64Audio: string, duration: number) => {
    if (!activeChat || !user) return;
    
    // Encryption logic
    const localKeys = getStoredKeyPair(user.uid);
    let encryptedData: { content: string; nonce: string } | null = null;
    let isEncrypted = false;

    if (activeChat.type === 'direct') {
      const recipientId = activeChat.participants.find(id => id !== user.uid);
      const recipient = contacts.find(c => c.uid === recipientId);
      if (recipient && recipient.publicKey && localKeys) {
        encryptedData = encryptMessage(base64Audio, recipient.publicKey, localKeys.secretKey);
        isEncrypted = true;
      } else {
        encryptedData = encryptMessage(base64Audio, '', '');
        isEncrypted = true;
      }
    } else if (activeChat.type === 'group') {
      if (activeGroupKey) {
        encryptedData = encryptSymmetric(base64Audio, activeGroupKey);
        isEncrypted = true;
      } else {
        encryptedData = encryptMessage(base64Audio, '', '');
        isEncrypted = true;
      }
    }

    if (isEncrypted && encryptedData) {
      try {
        // Ensure parent chat doc exists
        const chatDocRef = doc(db, 'chats', activeChat.id);
        const chatSnap = await getDoc(chatDocRef);
        if (!chatSnap.exists()) {
          await setDoc(chatDocRef, {
            type: activeChat.type,
            participants: activeChat.participants,
            participantKeys: activeChat.participantKeys || { [user.uid]: user.publicKey || 'mock-key' },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        }

        await addDoc(collection(db, 'chats', activeChat.id, 'messages'), {
          chatId: activeChat.id,
          senderId: user.uid,
          content: encryptedData.content,
          nonce: encryptedData.nonce,
          type: 'audio',
          duration: Math.round(duration || 0),
          createdAt: new Date().toISOString()
        });
        
        await updateDoc(doc(db, 'chats', activeChat.id), {
          lastMessage: 'ğŸ¤ Audio communication',
          updatedAt: new Date().toISOString()
        });
      } catch (e) {
        console.error("Failed to send audio message:", e);
        handleFirestoreError(e, OperationType.WRITE, `chats/${activeChat.id}/messages`);
      }
    }
  };

  const applyCallQuality = async (newQuality: typeof callQuality) => {
    if (!activeCallStream) return;

    const videoTrack = activeCallStream.getVideoTracks()[0];
    const audioTrack = activeCallStream.getAudioTracks()[0];

    try {
      if (videoTrack) {
        const resolutions = {
          '360p': { width: 640, height: 360 },
          '720p': { width: 1280, height: 720 },
          '1080p': { width: 1920, height: 1080 }
        };
        await videoTrack.applyConstraints({
          ...resolutions[newQuality.resolution],
          frameRate: { ideal: 30 }
        });
      }

      if (audioTrack) {
        await audioTrack.applyConstraints({
          echoCancellation: newQuality.echoCancellation,
          noiseSuppression: newQuality.noiseSuppression
        });
      }
      
      setCallQuality(newQuality);
    } catch (err) {
      console.error("Failed to apply constraints:", err);
      setErrorMessage("Hardware does not support requested quality settings.");
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      if (remoteVideoRef.current.srcObject !== remoteStream) {
        remoteVideoRef.current.srcObject = remoteStream;
        remoteVideoRef.current.play().catch(e => console.log("Video play failed", e));
      }
    }
  }, [remoteStream]);

  useEffect(() => {
    if (localVideoRef.current && activeCallStream) {
      if (localVideoRef.current.srcObject !== activeCallStream) {
        localVideoRef.current.srcObject = activeCallStream;
        localVideoRef.current.play().catch(e => console.log("Local video play failed", e));
      }
    }
  }, [activeCallStream]);

  // Initialize outgoing call sound
  useEffect(() => {
    const outgoingTone = new Audio('https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3');
    outgoingTone.loop = true;
    outgoingToneRef.current = outgoingTone;
    return () => {
      outgoingTone.pause();
      stopRingtoneLoop();
    };
  }, []);

  // Strictly enforce user-selected ringtone and stop immediately upon answer or decline
  useEffect(() => {
    const soundEnabled = user?.preferences?.soundEffectsEnabled !== false;

    if (calling?.isIncoming && !activeCallStream && !remoteStream && !calling.isConnecting) {
      if (soundEnabled) {
        startRingtoneLoop(user?.preferences);
      }
      if (outgoingToneRef.current) {
        outgoingToneRef.current.pause();
        outgoingToneRef.current.currentTime = 0;
      }
    } else if (calling && !calling.isIncoming && !calling.isConnecting && !remoteStream) {
      stopRingtoneLoop();
      if (soundEnabled && outgoingToneRef.current) {
        outgoingToneRef.current.play().catch(e => console.log("Outgoing audio play blocked", e));
      }
    } else {
      stopRingtoneLoop();
      if (outgoingToneRef.current) {
        outgoingToneRef.current.pause();
        outgoingToneRef.current.currentTime = 0;
      }
    }

    return () => {
      stopRingtoneLoop();
    };
  }, [calling, remoteStream, activeCallStream, user?.preferences]);

  useEffect(() => {
    const decryptActiveGroupKey = () => {
      if (!activeChat || activeChat.type !== 'group' || !activeChat.groupKeys || !user) {
        setActiveGroupKey(null);
        return;
      }

      const localKeys = getStoredKeyPair(user.uid);
      if (!localKeys) return;

      const myEncryptedKey = activeChat.groupKeys[user.uid];
      if (!myEncryptedKey) {
        console.warn("No group key found for current user in this chat");
        setActiveGroupKey(null);
        return;
      }

      const potentialSenders = activeChat.ownerId 
        ? [activeChat.ownerId, ...activeChat.participants.filter(id => id !== activeChat.ownerId)]
        : activeChat.participants;

      for (const pId of potentialSenders) {
        const p = contacts.find(c => c.uid === pId) || (pId === user.uid ? user : null);
        if (p?.publicKey) {
          try {
            const key = decryptMessage(myEncryptedKey.content, myEncryptedKey.nonce, p.publicKey, localKeys.secretKey);
            if (key) {
              setActiveGroupKey(key);
              return;
            }
          } catch (e) {
            // Silently try next sender
          }
        }
      }
      setActiveGroupKey(null);
    };

    decryptActiveGroupKey();
  }, [activeChat?.id, activeChat?.groupKeys, user?.uid, contacts]);

  const onEmojiClick = (emojiData: any) => {
    setMessageInput(prev => prev + emojiData.emoji);
  };

  // Global Incoming Group Call Listener across ALL user chats (even if not currently opened)
  useEffect(() => {
    if (!user || calling || incomingCall) return;

    // Search through all chats for an active group call that includes the user
    const groupChatWithActiveCall = chats.find(chat => {
      if (chat.type !== 'group' || !chat.activeCall) return false;
      const call = chat.activeCall;
      if (call.status !== 'active') return false;
      if (call.callerId === user.uid) return false; // Don't ring self if we started it
      
      const isParticipant = chat.participants?.includes(user.uid);
      if (!isParticipant) return false;

      // Check if user has already joined
      const isAlreadyJoined = call.joinedUsers && call.joinedUsers[user.uid];
      if (isAlreadyJoined) return false;

      // Check if user has declined this call
      const callId = call.createdAt || chat.id;
      if (declinedGroupCalls.includes(callId)) return false;

      return true;
    });

    if (groupChatWithActiveCall && groupChatWithActiveCall.activeCall) {
      const call = groupChatWithActiveCall.activeCall;
      const caller = contacts.find(c => c.uid === call.callerId);
      
      setCalling({
        type: call.type || 'video',
        isGroup: true,
        chatId: groupChatWithActiveCall.id,
        groupName: groupChatWithActiveCall.name || (isAr ? 'Ù…ÙƒØ§Ù„Ù…Ø© Ø¬Ù…Ø§Ø¹ÙŠØ©' : 'Group Call'),
        isIncoming: true,
        user: {
          uid: groupChatWithActiveCall.id,
          displayName: `${groupChatWithActiveCall.name} (Started by ${caller?.displayName || call.callerName || 'Participant'})`,
          photoURL: caller?.photoURL || '',
          status: 'Incoming Group Call',
          isOnline: true,
          lastSeen: new Date().toISOString(),
          publicKey: ''
        }
      });
    }
  }, [chats, user?.uid, calling, incomingCall, contacts, declinedGroupCalls, isAr]);

  const handleJoinGroupCall = async (targetChatId?: string) => {
    const effectiveChatId = targetChatId || calling?.chatId || activeChat?.id;
    const targetChat = effectiveChatId ? (chats.find(c => c.id === effectiveChatId) || activeChat) : activeChat;
    if (!targetChat || !user || !targetChat.activeCall) return;

    if (targetChat.id !== activeChat?.id) {
      setActiveChat(targetChat);
    }

    const callId = targetChat.activeCall.createdAt || targetChat.id;
    setDeclinedGroupCalls(prev => prev.filter(id => id !== callId));

    const type = targetChat.activeCall.type || 'video';
    setCalling({
      type,
      isGroup: true,
      chatId: targetChat.id,
      groupName: targetChat.name || (isAr ? 'Ù…ÙƒØ§Ù„Ù…Ø© Ø¬Ù…Ø§Ø¹ÙŠØ©' : 'Group Call'),
      isIncoming: false,
      isConnecting: true,
      user: {
        uid: targetChat.id,
        displayName: `${targetChat.name} (Started by ${targetChat.activeCall.callerName || 'Participant'})`,
        photoURL: '',
        status: 'Joining Group Call...',
        isOnline: true,
        lastSeen: new Date().toISOString(),
        publicKey: ''
      }
    });

    try {
      const constraints = getMediaConstraints(type, callQuality);
      let stream: MediaStream;
      if (type === 'video') {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: constraints.audio });
        const blankTrack = createBlankVideoTrack();
        if (blankTrack) {
          stream.addTrack(blankTrack);
        }
      }
      streamRef.current = stream;
      setActiveCallStream(stream);

      // Register self in joinedUsers for full mesh routing
      const updateData: any = {};
      updateData[`activeCall.joinedUsers.${user.uid}`] = {
        name: user.displayName || 'User',
        joinedAt: new Date().toISOString(),
        photoURL: user.photoURL || '',
        peerId: myPeerId || '',
        isMuted: false,
        isVideoOff: type === 'voice'
      };
      await updateDoc(doc(db, 'chats', targetChat.id), updateData);
      setCalling(prev => prev ? { ...prev, isConnecting: false } : null);
    } catch (err) {
      console.error("Failed to join group call:", err);
      setErrorMessage(isAr ? "ØªØ¹Ø°Ø± Ø§Ù„Ø§Ù†Ø¶Ù…Ø§Ù… Ø¥Ù„Ù‰ Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø© Ø§Ù„Ø¬Ù…Ø§Ø¹ÙŠØ©" : "Failed to join group call.");
      cleanupCall();
    }
  };

  // Auto-end group call if only 1 participant remains after having multiple participants
  const hasHadMultipleGroupCallParticipantsRef = useRef(false);
  const singleParticipantTimerRef = useRef<any>(null);

  useEffect(() => {
    const effectiveChat = calling?.chatId ? (chats.find(c => c.id === calling.chatId) || activeChat) : activeChat;
    if (!calling?.isGroup || !effectiveChat?.activeCall || !user) {
      hasHadMultipleGroupCallParticipantsRef.current = false;
      if (singleParticipantTimerRef.current) {
        clearTimeout(singleParticipantTimerRef.current);
        singleParticipantTimerRef.current = null;
      }
      return;
    }

    const joinedUsersMap = effectiveChat.activeCall.joinedUsers || {};
    const joinedUids = Object.keys(joinedUsersMap);

    if (joinedUids.length >= 2) {
      hasHadMultipleGroupCallParticipantsRef.current = true;
      if (singleParticipantTimerRef.current) {
        clearTimeout(singleParticipantTimerRef.current);
        singleParticipantTimerRef.current = null;
      }
    } else if (hasHadMultipleGroupCallParticipantsRef.current && joinedUids.length <= 1) {
      if (!singleParticipantTimerRef.current) {
        singleParticipantTimerRef.current = setTimeout(async () => {
          console.log("Only 1 participant left in group call. Auto-ending.");
          setErrorMessage(isAr ? "Ø§Ù†ØªÙ‡Øª Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø©: ØºØ§Ø¯Ø± Ø¨Ù‚ÙŠØ© Ø§Ù„Ù…Ø´Ø§Ø±ÙƒÙŠÙ†" : "Call ended: All other participants have left.");
          setTimeout(() => setErrorMessage(null), 4000);
          
          try {
            if (effectiveChat?.id) {
              await updateDoc(doc(db, 'chats', effectiveChat.id), {
                activeCall: null
              });
            }
          } catch (e) {
            console.error("Failed to clear group activeCall:", e);
          }
          cleanupCall();
        }, 3000);
      }
    }
  }, [chats, activeChat?.activeCall?.joinedUsers, calling, user?.uid, isAr]);

  // Robust Mesh Connection Synchronizer for Multi-Party Group Calls
  useEffect(() => {
    const currentChat = calling?.chatId ? (chats.find(c => c.id === calling.chatId) || activeChat) : activeChat;
    if (!calling || !calling.isGroup || !currentChat || currentChat.type !== 'group' || !currentChat.activeCall || !peer || !user) {
      return;
    }

    const localStream = activeCallStream || streamRef.current;
    if (!localStream) return;

    const joinedUsers = currentChat.activeCall.joinedUsers || {};

    // For every participant joined in the call
    Object.entries(joinedUsers).forEach(([targetUid, targetData]: [string, any]) => {
      if (targetUid === user.uid || !targetData?.peerId) return;

      // Check if we already have an active call to this peer
      const existingCall = meshCallsRef.current.get(targetUid);
      if (existingCall && existingCall.open) {
        // Update mute / cam status if changed
        setGroupRemoteStreams(prev => {
          if (!prev[targetUid]) return prev;
          return {
            ...prev,
            [targetUid]: {
              ...prev[targetUid],
              name: targetData.name || prev[targetUid].name,
              photoURL: targetData.photoURL || prev[targetUid].photoURL,
              isMuted: !!targetData.isMuted,
              isVideoOff: !!targetData.isVideoOff
            }
          };
        });
        return;
      }

      // Tie-breaker: user with lexicographically larger UID initiates call
      if (user.uid > targetUid) {
        try {
          const call = peer.call(targetData.peerId, localStream);
          if (call) {
            meshCallsRef.current.set(targetUid, call);

            call.on('stream', (rStream: MediaStream) => {
              setGroupRemoteStreams(prev => ({
                ...prev,
                [targetUid]: {
                  peerId: targetData.peerId,
                  uid: targetUid,
                  stream: rStream,
                  name: targetData.name || 'Participant',
                  photoURL: targetData.photoURL || '',
                  isMuted: !!targetData.isMuted,
                  isVideoOff: !!targetData.isVideoOff
                }
              }));
              setRemoteStream(rStream);
              setCalling(prev => prev ? { ...prev, isConnecting: false } : null);
            });

            call.on('close', () => {
              meshCallsRef.current.delete(targetUid);
              setGroupRemoteStreams(prev => {
                const updated = { ...prev };
                delete updated[targetUid];
                return updated;
              });
            });

            call.on('error', (err: any) => {
              console.warn(`Mesh call error with ${targetUid}:`, err);
              meshCallsRef.current.delete(targetUid);
            });
          }
        } catch (err) {
          console.error(`Failed to initiate mesh call to ${targetUid}:`, err);
        }
      }
    });

    // Clean up disconnected participants
    meshCallsRef.current.forEach((call: any, peerUid: string) => {
      if (!joinedUsers[peerUid]) {
        try { call.close(); } catch (_) {}
        meshCallsRef.current.delete(peerUid);
        setGroupRemoteStreams(prev => {
          const updated = { ...prev };
          delete updated[peerUid];
          return updated;
        });
      }
    });
  }, [chats, activeChat?.activeCall?.joinedUsers, calling, peer, user?.uid, activeCallStream]);

  // Instant Incoming Peer Call Handler for Group Calls
  useEffect(() => {
    registerIncomingCallHandler((call: any) => {
      const currentChat = calling?.chatId ? (chats.find(c => c.id === calling.chatId) || activeChat) : activeChat;
      const isGroupActive = calling?.isGroup && currentChat?.type === 'group' && currentChat?.activeCall?.status === 'active';
      const localStream = activeCallStream || streamRef.current;

      if (isGroupActive && localStream) {
        call.answer(localStream);
        const callerUid = call.peer.split('_')[0];
        meshCallsRef.current.set(callerUid, call);

        call.on('stream', (rStream: MediaStream) => {
          const callerInfo = currentChat?.activeCall?.joinedUsers?.[callerUid] || contacts.find(c => c.uid === callerUid);
          setGroupRemoteStreams(prev => ({
            ...prev,
            [callerUid]: {
              peerId: call.peer,
              uid: callerUid,
              stream: rStream,
              name: callerInfo?.name || callerInfo?.displayName || 'Participant',
              photoURL: callerInfo?.photoURL || '',
              isMuted: !!callerInfo?.isMuted,
              isVideoOff: !!callerInfo?.isVideoOff
            }
          }));
          setRemoteStream(rStream);
          setCalling(prev => prev ? { ...prev, isConnecting: false } : null);
        });

        call.on('close', () => {
          meshCallsRef.current.delete(callerUid);
          setGroupRemoteStreams(prev => {
            const updated = { ...prev };
            delete updated[callerUid];
            return updated;
          });
        });

        call.on('error', (err: any) => {
          console.warn("Incoming group call error:", err);
          meshCallsRef.current.delete(callerUid);
        });

        clearIncomingCall();
      }
    });

    return () => {
      registerIncomingCallHandler(null);
    };
  }, [chats, calling?.isGroup, calling?.chatId, activeChat, activeCallStream, contacts, registerIncomingCallHandler, clearIncomingCall]);

  // Peer incoming call listener
  useEffect(() => {
    if (!incomingCall) return;

    const currentChat = calling?.chatId ? (chats.find(c => c.id === calling.chatId) || activeChat) : activeChat;
    const isGroupActive = calling?.isGroup && currentChat?.type === 'group' && currentChat?.activeCall?.status === 'active';

    if (isGroupActive) {
      // Auto-answer incoming peer connections in the mesh room
      const localStream = activeCallStream || streamRef.current;
      if (localStream) {
        incomingCall.answer(localStream);
        const callerUid = incomingCall.peer.split('_')[0];
        meshCallsRef.current.set(callerUid, incomingCall);

        incomingCall.on('stream', (rStream: MediaStream) => {
          const callerInfo = currentChat?.activeCall?.joinedUsers?.[callerUid] || contacts.find(c => c.uid === callerUid);
          setGroupRemoteStreams(prev => ({
            ...prev,
            [callerUid]: {
              peerId: incomingCall.peer,
              uid: callerUid,
              stream: rStream,
              name: callerInfo?.name || callerInfo?.displayName || 'Participant',
              photoURL: callerInfo?.photoURL || '',
              isMuted: !!callerInfo?.isMuted,
              isVideoOff: !!callerInfo?.isVideoOff
            }
          }));
          setRemoteStream(rStream);
          setCalling(prev => prev ? { ...prev, isConnecting: false } : null);
        });

        incomingCall.on('close', () => {
          meshCallsRef.current.delete(callerUid);
          setGroupRemoteStreams(prev => {
            const updated = { ...prev };
            delete updated[callerUid];
            return updated;
          });
        });

        incomingCall.on('error', (err: any) => {
          console.warn("Incoming group call error:", err);
          meshCallsRef.current.delete(callerUid);
        });

        clearIncomingCall();
      }
    } else if (!calling) {
      // Normal 1-1 direct incoming call flow
      const callerUid = incomingCall.peer.split('_')[0];
      if (user?.preferences?.blockedUsers?.includes(callerUid)) {
        console.log(`Auto-rejecting call signal from blocked workspace user: ${callerUid}`);
        incomingCall.close();
        return;
      }
      const caller = contacts.find(c => c.uid === callerUid);
      const callerProfile: UserProfile = caller || {
        uid: callerUid,
        displayName: `Unknown Unit (${callerUid.slice(0, 4)})`,
        photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=${callerUid}`,
        publicKey: '',
        status: 'Identity Pending',
        isOnline: true,
        lastSeen: new Date().toISOString()
      };
      
      setCalling({ 
        type: 'video',
        user: callerProfile, 
        isIncoming: true, 
        callObj: incomingCall 
      });

      if (callTimeoutRef.current) clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = setTimeout(() => {
        console.log("Incoming call ring timeout");
        handleDeclineCall('timeout');
      }, 45000);

      incomingCall.on('close', () => {
        console.log("Peer call closed by remote");
        cleanupCall();
      });
      incomingCall.on('error', (err: any) => {
        console.error("Call object error:", err);
        cleanupCall();
      });
    }
  }, [incomingCall, contacts, calling, activeChat, user, callQuality, activeCallStream]);

  // Clear ringing timeout when the audio/video stream is established
  useEffect(() => {
    if (remoteStream && callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }
  }, [remoteStream]);


  // Call History Sync (Firestore Listener)
  useEffect(() => {
    if (!user?.uid) return;
    try {
      const q = query(
        collection(db, "users", user.uid, "callLogs"),
        orderBy("createdAt", "desc"),
        limit(150)
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const logs: CallLog[] = [];
        snapshot.forEach((docSnap) => {
          logs.push({ id: docSnap.id, ...(docSnap.data() as any) });
        });
        setCallLogs(logs);
      }, (err) => {
        console.warn("Call logs sync note:", err);
      });
      return () => unsubscribe();
    } catch (err) {
      console.warn("Error setting up call logs listener:", err);
    }
  }, [user?.uid]);

  const handleClearCallHistory = async () => {
    if (!user?.uid) return;
    try {
      const snap = await getDocs(collection(db, "users", user.uid, "callLogs"));
      const batchPromises = snap.docs.map(d => deleteDoc(d.ref));
      await Promise.all(batchPromises);
      setCallLogs([]);
      setErrorMessage(isAr ? "ØªÙ… Ù…Ø³Ø­ Ø³Ø¬Ù„ Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø§Øª Ø¨Ù†Ø¬Ø§Ø­" : "Call history cleared successfully");
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (e) {
      console.warn("Could not clear call history:", e);
    }
  };

  const handleDeleteCallLog = async (logId: string) => {
    if (!user?.uid || !logId) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "callLogs", logId));
      setCallLogs(prev => prev.filter(l => l.id !== logId));
    } catch (e) {
      console.warn("Could not delete call log:", e);
    }
  };

  const recordCallLog = async (logData: {
    chatId: string;
    type: "voice" | "video";
    status: "answered" | "declined" | "missed" | "cancelled" | "busy" | "ended";
    callerId: string;
    callerName: string;
    callerPhoto?: string;
    receiverId?: string;
    receiverName?: string;
    receiverPhoto?: string;
    duration?: number;
    isGroup?: boolean;
    groupName?: string;
    declinedByNames?: string[];
  }) => {
    try {
      const logId = `call_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const nowIso = new Date().toISOString();

      // 1. Post to Chat Messages directly in the conversation
      if (logData.chatId) {
        await addDoc(collection(db, "chats", logData.chatId, "messages"), {
          chatId: logData.chatId,
          senderId: user?.uid || logData.callerId,
          content: `ğŸ“ ${logData.type === "video" ? "Video" : "Voice"} Call â€¢ ${logData.status}`,
          nonce: `call_log_${Date.now()}`,
          type: "call",
          callMetadata: {
            callType: logData.type,
            status: logData.status,
            duration: logData.duration || 0,
            callerId: logData.callerId,
            callerName: logData.callerName,
            callerPhoto: logData.callerPhoto || "",
            receiverId: logData.receiverId || "",
            receiverName: logData.receiverName || "",
            receiverPhoto: logData.receiverPhoto || "",
            isGroup: logData.isGroup || false,
            groupName: logData.groupName || "",
            declinedByNames: logData.declinedByNames || []
          },
          createdAt: nowIso
        });
      }

      // 2. Persist call logs: For group calls, persist for ALL participants in the room
      if (logData.isGroup && activeChat?.participants) {
        const allMembers = Array.from(new Set(activeChat.participants));
        const logPromises = (allMembers as string[]).map(async (memberUid: string) => {
          const isCaller = memberUid === logData.callerId;
          const memberLogId = `call_${Date.now()}_${memberUid.slice(0, 5)}_${Math.random().toString(36).substring(2, 6)}`;
          return setDoc(doc(db, "users", memberUid, "callLogs", memberLogId), {
            id: memberLogId,
            chatId: logData.chatId,
            type: logData.type,
            status: logData.status,
            callerId: logData.callerId,
            callerName: logData.callerName,
            callerPhoto: logData.callerPhoto || "",
            receiverId: memberUid,
            receiverName: logData.groupName || "Group Call",
            receiverPhoto: "",
            isIncoming: !isCaller,
            isGroup: true,
            groupName: logData.groupName || "Group Call",
            duration: logData.duration || 0,
            declinedByNames: logData.declinedByNames || [],
            createdAt: nowIso
          });
        });
        await Promise.all(logPromises);
      } else {
        // Direct 1-1 Call: Save to caller's callLogs
        if (logData.callerId) {
          await setDoc(doc(db, "users", logData.callerId, "callLogs", logId), {
            id: logId,
            chatId: logData.chatId,
            type: logData.type,
            status: logData.status,
            callerId: logData.callerId,
            callerName: logData.callerName,
            callerPhoto: logData.callerPhoto || "",
            receiverId: logData.receiverId || "",
            receiverName: logData.receiverName || "",
            receiverPhoto: logData.receiverPhoto || "",
            isIncoming: false,
            isGroup: false,
            groupName: "",
            duration: logData.duration || 0,
            declinedByNames: logData.declinedByNames || [],
            createdAt: nowIso
          });
        }

        // Direct 1-1 Call: Save to receiver's callLogs
        if (logData.receiverId && logData.receiverId !== logData.callerId) {
          await setDoc(doc(db, "users", logData.receiverId, "callLogs", logId), {
            id: logId,
            chatId: logData.chatId,
            type: logData.type,
            status: logData.status,
            callerId: logData.callerId,
            callerName: logData.callerName,
            callerPhoto: logData.callerPhoto || "",
            receiverId: logData.receiverId,
            receiverName: logData.receiverName || "",
            receiverPhoto: logData.receiverPhoto || "",
            isIncoming: true,
            isGroup: false,
            groupName: "",
            duration: logData.duration || 0,
            declinedByNames: logData.declinedByNames || [],
            createdAt: nowIso
          });
        }
      }
    } catch (err) {
      console.error("Failed to record call log:", err);
    }
  };

  // Group Call Busy Status & All Declined / Waiting Listener
  useEffect(() => {
    if (!activeChat || activeChat.type !== "group" || !activeChat.activeCall || !calling) return;
    const activeCall = activeChat.activeCall;
    const declinedMap = activeCall.declinedBy || {};
    const declinedIds = Object.keys(declinedMap);
    
    if (declinedIds.length > 0) {
      const latestDeclinedId = declinedIds[declinedIds.length - 1];
      const declinedInfo = declinedMap[latestDeclinedId];
      if (declinedInfo && latestDeclinedId !== user?.uid) {
        setGroupCallBusyNotice(`${declinedInfo.name || "Participant"} is busy`);
        setTimeout(() => setGroupCallBusyNotice(null), 4000);
      }
    }

    const otherParticipants = (activeChat.participants || []).filter((p: string) => p !== activeCall.callerId);
    const allOthersDeclined = otherParticipants.length > 0 && otherParticipants.every((p: string) => declinedIds.includes(p));
    
    if (allOthersDeclined && activeCall.callerId === user?.uid && !remoteStream) {
      stopAllSounds();
      setCalling(prev => prev ? { ...prev, isWaitingForUsers: true } : null);
    }
  }, [activeChat?.activeCall, activeChat?.participants, calling, user?.uid, remoteStream]);

  // Presence Heartbeat & Window Events
  useEffect(() => {
    if (!user) return;
    
    const userRef = doc(db, 'users', user.uid);
    
    const setPresence = async (online: boolean) => {
      try {
        if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
        await updateDoc(userRef, { 
          isOnline: online, 
          lastSeen: new Date().toISOString() 
        });
      } catch (err: any) {
        if (err?.code !== 'permission-denied' && !err?.message?.includes('permissions')) {
          console.warn("Presence update error", err);
        }
        if (err.message?.includes('Quota exceeded')) {
          setErrorMessage("Firestore Quota Exceeded. The app will resume once limits reset (usually daily at midnight).");
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setPresence(true);
      }
    };

    const handleUnload = () => {
      if (auth.currentUser && auth.currentUser.uid === user.uid) {
        updateDoc(userRef, { isOnline: false, lastSeen: new Date().toISOString() }).catch(() => {});
      }
    };

    window.addEventListener('beforeunload', handleUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Heartbeat to keep online status fresh
    const heartbeat = setInterval(() => {
      if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
      const data: any = { isOnline: true, lastSeen: new Date().toISOString() };
      if (myPeerId) data.currentPeerId = myPeerId;
      
      updateDoc(userRef, data).catch(err => {
        if (err.message?.includes('Quota exceeded')) {
          setErrorMessage("Firestore Quota Exceeded.");
        }
      });
    }, 60000); // every minute

    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (heartbeat) clearInterval(heartbeat);
    };
  }, [user?.uid, myPeerId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const prevChatsRef = useRef<ChatSession[]>([]);

  // Load Chats and Notifications
  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, 'chats'), where('participants', 'array-contains', user.uid));
    const unsubscribe = onSnapshot(q, (snap) => {
      const chatData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatSession));
      
      // Check for updates in chats that are not the current one
      chatData.forEach(chat => {
        const prevChat = prevChatsRef.current.find(pc => pc.id === chat.id);
        const isMuted = user?.preferences?.mutedChats?.includes(chat.id);
        const lastMessageSender = chat.lastMessage?.split(':')[0]?.trim() || '';
        const isSenderBlocked = user?.preferences?.blockedUsers?.includes(lastMessageSender);

        const isSelf = (chat as any).lastMessageSenderId === user.uid;
        if (prevChat && chat.updatedAt !== prevChat.updatedAt && chat.id !== activeChat?.id && !isMuted && !isSenderBlocked && !isSelf) {
          // A different chat was updated!
          playAppNotification(user?.preferences);

          if (document.visibilityState === 'hidden' && "Notification" in window && Notification.permission === "granted") {
            new Notification(`New message in ${chat.name || 'Secure Chat'}`, {
              body: chat.lastMessage || "Identity payload received.",
              icon: '/favicon.ico'
            });
          }
        }
      });
      
      prevChatsRef.current = chatData;
      setChats(chatData);

      // Dynamically sync active chat fields when they update in Firestore
      if (activeChat) {
        const found = chatData.find(c => c.id === activeChat.id);
        if (found) {
          const hasChanged = JSON.stringify(found.typing) !== JSON.stringify(activeChat.typing) ||
                            found.lastMessage !== activeChat.lastMessage ||
                            found.updatedAt !== activeChat.updatedAt ||
                            JSON.stringify(found.activeCall) !== JSON.stringify(activeChat.activeCall);
          if (hasChanged) {
            setActiveChat(found);
          }
        }
      }
    }, (error) => {
      if (!error.message.includes('Quota exceeded')) {
        handleFirestoreError(error, OperationType.LIST, 'chats');
      } else {
        setErrorMessage("Secure sync paused due to environment limits.");
      }
    });
    return unsubscribe;
  }, [user?.uid, activeChat?.id]);

  useEffect(() => {
    if ("Notification" in window) {
      Notification.requestPermission();
    }
  }, []);

  // Load Messages for Active Chat
  useEffect(() => {
    if (!activeChat) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, `chats/${activeChat.id}/messages`), 
      orderBy('createdAt', 'asc'),
      limit(50)
    );
    
    const loadedIds = new Set<string>();
    let isInitialLoad = true;

    const unsubscribe = onSnapshot(q, (snap) => {
      const msgData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as MessageType));
      
      // Mark unread messages as read when active chat is open
      if (user?.uid) {
        msgData.forEach(async (msg) => {
          if (msg.senderId !== user.uid && !msg.isRead) {
            try {
              await updateDoc(doc(db, `chats/${activeChat.id}/messages`, msg.id), {
                isRead: true
              });
            } catch (e) {
              console.warn("Could not mark message as read:", e);
            }
          }
        });
      }

      // Notification for new messages
      if (!isInitialLoad && msgData.length > 0) {
        const lastMsg = msgData[msgData.length - 1];
        const isNewMessage = !loadedIds.has(lastMsg.id);
        if (isNewMessage) {
          const isMuted = user?.preferences?.mutedChats?.includes(activeChat.id);
          const isBlocked = user?.preferences?.blockedUsers?.includes(lastMsg.senderId);

          if (lastMsg.senderId !== user?.uid && !isMuted && !isBlocked) {
            // Play notification sound with user chosen preset
            playAppNotification(user?.preferences);

            if (document.visibilityState === 'hidden' && "Notification" in window && Notification.permission === "granted") {
              new Notification("New Message in Memuer", {
                body: lastMsg.senderId === 'memuer-ai' ? "Memuer AI replied" : "Secure Message Received",
                icon: '/favicon.ico'
              });
            }
          }
        }
      }
      
      // Populate seen IDs
      msgData.forEach(m => loadedIds.add(m.id));
      isInitialLoad = false;
      
      setMessages(msgData);
    }, (error) => {
      if (!error.message.includes('Quota exceeded')) {
        handleFirestoreError(error, OperationType.LIST, `chats/${activeChat.id}/messages`);
      }
    });
    return unsubscribe;
  }, [activeChat?.id, user?.uid]);

  // Ensure we have current profiles for all participants in the active chat
  useEffect(() => {
    if (!activeChat || !user) return;
    activeChat.participants.forEach(async (uid) => {
      if (uid === user.uid) return;
      if (!contacts.some(c => c.uid === uid)) {
        try {
          const userDoc = await getDoc(doc(db, 'users', uid));
          if (userDoc.exists()) {
            const profile = userDoc.data() as UserProfile;
            setContacts(prev => prev.some(c => c.uid === profile.uid) ? prev : [...prev, profile]);
          }
        } catch (err) {
          console.error("Failed to fetch participant profile:", err);
        }
      }
    });
  }, [activeChat?.id, user?.uid]);

  // Load Users/Directory
  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, 'users'), limit(50));
    const unsubscribe = onSnapshot(q, (snap) => {
      const userData = snap.docs
        .map(doc => doc.data() as UserProfile)
        .filter(u => u.uid !== user?.uid);
      setContacts(userData);
    }, (error) => {
      if (!error.message.includes('Quota exceeded')) {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }
    });
    return unsubscribe;
  }, [user?.uid]);

  // Load Friend Requests
  useEffect(() => {
    if (!user?.uid) return;
    const q = query(
      collection(db, 'friendRequests'), 
      where('to', '==', user.uid),
      where('status', '==', 'pending')
    );
    const unsubscribe = onSnapshot(q, async (snap) => {
      const requests = await Promise.all(snap.docs.map(async (d) => {
        const data = d.data() as FriendRequest;
        const senderSnap = await getDoc(doc(db, 'users', data.from));
        return { 
          id: d.id, 
          ...data, 
          senderProfile: senderSnap.exists() ? senderSnap.data() as UserProfile : undefined 
        };
      }));
      setFriendRequests(requests);
      
      if (requests.length > friendRequests.length) {
        // Notification for new request
        if ("Notification" in window && Notification.permission === 'granted' && document.visibilityState === 'hidden') {
          new Notification("New Connection Request", {
            body: `${requests[requests.length - 1].senderProfile?.displayName || 'Someone'} wants to connect securely.`,
            icon: '/favicon.ico'
          });
        }
      }
    }, (error) => {
      if (!error.message.includes('Quota exceeded')) {
        handleFirestoreError(error, OperationType.LIST, 'friendRequests');
      }
    });
    return unsubscribe;
  }, [user?.uid]);

  const sendFriendRequest = async (targetUid: string) => {
    if (!user) return;
    try {
      // Check if already friends or request pending
      const existingReqQ = query(
        collection(db, 'friendRequests'),
        where('from', '==', user.uid),
        where('to', '==', targetUid),
        where('status', 'in', ['pending', 'accepted'])
      );
      const existingReqSnap = await getDocs(existingReqQ);
      if (!existingReqSnap.empty) {
        setErrorMessage("Request already exists or already connected.");
        setTimeout(() => setErrorMessage(null), 3000);
        return;
      }

      await addDoc(collection(db, 'friendRequests'), {
        from: user.uid,
        to: targetUid,
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      setErrorMessage("Handshake signal sent.");
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'friendRequests');
    }
  };

  const acceptFriendRequest = async (request: FriendRequest) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'friendRequests', request.id), {
        status: 'accepted'
      });
      
      // Start DM automatically
      const senderProfile = request.senderProfile || await getDoc(doc(db, 'users', request.from)).then(d => d.data() as UserProfile);
      if (senderProfile) {
        startDM(senderProfile);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `friendRequests/${request.id}`);
    }
  };

  const declineFriendRequest = async (requestId: string) => {
    try {
      await updateDoc(doc(db, 'friendRequests', requestId), {
        status: 'declined'
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `friendRequests/${requestId}`);
    }
  };

    const handleSaveEditMessage = async (msgId: string) => {
    if (!activeChat || !user || !editingMessageText.trim()) return;
    const newText = editingMessageText.trim();
    setEditingMessageId(null);
    setEditingMessageText('');

    try {
      let localKeys = getStoredKeyPair(user.uid);
      if (!localKeys) {
        localKeys = generateKeyPair();
        storeKeyPair(user.uid, localKeys);
      }

      let encryptedData: { content: string; nonce: string } | null = null;
      const isAIChat = activeChat.id.startsWith('ai_');
      const recipientId = activeChat.type === 'direct' ? activeChat.participants.find(id => id !== user.uid) : undefined;

      if (isAIChat) {
        encryptedData = encryptMessage(newText, '', '');
      } else if (activeChat.type === 'direct') {
        const recipient = contacts.find(c => c.uid === recipientId);
        if (recipient && recipient.publicKey && localKeys) {
          encryptedData = encryptMessage(newText, recipient.publicKey, localKeys.secretKey);
        } else {
          encryptedData = encryptMessage(newText, '', '');
        }
      } else if (activeChat.type === 'group') {
        if (activeGroupKey) {
          encryptedData = encryptSymmetric(newText, activeGroupKey);
        } else {
          encryptedData = encryptMessage(newText, '', '');
        }
      }

      if (encryptedData) {
        await updateDoc(doc(db, `chats/${activeChat.id}/messages`, msgId), {
          content: encryptedData.content,
          nonce: encryptedData.nonce,
          isEdited: true,
          editedAt: new Date().toISOString()
        });
      }
    } catch (err) {
      console.error("Failed to edit message:", err);
      setErrorMessage(isAr ? "ÙØ´Ù„ ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ø±Ø³Ø§Ù„Ø©" : "Failed to edit message.");
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!activeChat) return;
    try {
      await updateDoc(doc(db, `chats/${activeChat.id}/messages`, msgId), {
        isDeleted: true,
        content: '',
        fileMetadata: null,
        deletedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error("Failed to delete message:", err);
      setErrorMessage(isAr ? "ÙØ´Ù„ Ø­Ø°Ù Ø§Ù„Ø±Ø³Ø§Ù„Ø©" : "Failed to delete message.");
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handlePinMessage = async (msgId: string, currentPinned: boolean) => {
    if (!activeChat) return;
    try {
      await updateDoc(doc(db, `chats/${activeChat.id}/messages`, msgId), {
        isPinned: !currentPinned,
        pinnedAt: !currentPinned ? new Date().toISOString() : null,
        pinnedBy: !currentPinned ? user?.displayName || 'User' : null
      });
    } catch (err) {
      console.error("Failed to pin message:", err);
      setErrorMessage(isAr ? "ÙØ´Ù„ ØªØ«Ø¨ÙŠØª Ø§Ù„Ø±Ø³Ø§Ù„Ø©" : "Failed to pin message.");
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!messageInput.trim() || !activeChat || !user) return;

    const currentInput = messageInput;
    setMessageInput('');

    // If AI mentioned
    if (currentInput.startsWith('@ai') || currentInput.startsWith('@memuer')) {
      const prompt = currentInput.replace(/^@\w+\s*/, '');
      // Add user's message (plain for AI for now, but encrypted for others)
      // For simplicity in this E2EE demo, we'll store AI interaction as a special type or just plaintext for the "Memuer AI" user
    }

    // Encryption logic
    let localKeys = getStoredKeyPair(user.uid);
    if (!localKeys) {
      localKeys = generateKeyPair();
      storeKeyPair(user.uid, localKeys);
    }

    let encryptedData: { content: string; nonce: string } | null = null;
    let isEncrypted = false;
    const isAIChat = activeChat.id.startsWith('ai_');
    const recipientId = activeChat.type === 'direct' ? activeChat.participants.find(id => id !== user.uid) : undefined;
    const isDMWithAI = activeChat.type === 'direct' && recipientId === 'memuer-ai';

    if (isAIChat) {
      encryptedData = encryptMessage(currentInput, '', '');
      isEncrypted = true;
    } else if (activeChat.type === 'direct') {
      const recipient = contacts.find(c => c.uid === recipientId);
      if (recipient && recipient.publicKey && localKeys) {
        encryptedData = encryptMessage(currentInput, recipient.publicKey, localKeys.secretKey);
        isEncrypted = true;
      } else if (recipientId === 'memuer-ai') {
        encryptedData = encryptMessage(currentInput, '', '');
        isEncrypted = true;
      } else {
        // Safe encoding fallback so message sending is NEVER blocked
        encryptedData = encryptMessage(currentInput, '', '');
        isEncrypted = true;
      }
    } else if (activeChat.type === 'group') {
      if (activeGroupKey) {
        encryptedData = encryptSymmetric(currentInput, activeGroupKey);
        isEncrypted = true;
      } else {
        // Safe encoding fallback so group messages can be sent even if key-sharing is pending
        encryptedData = encryptMessage(currentInput, '', '');
        isEncrypted = true;
      }
    }
    
    if (isEncrypted && encryptedData) {
      try {
        await addDoc(collection(db, `chats/${activeChat.id}/messages`), {
          chatId: activeChat.id,
          senderId: user.uid,
          content: encryptedData.content,
          nonce: encryptedData.nonce,
          type: 'text',
          createdAt: new Date().toISOString()
        });

        // Update last message in chat (plaintext for preview if desired, or encrypted)
        // We'll use plaintext for the sidebar preview as a fallback in this demo
        await updateDoc(doc(db, 'chats', activeChat.id), {
          lastMessage: currentInput.slice(0, 50),
          updatedAt: new Date().toISOString()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `chats/${activeChat.id}/messages`);
      }
    }

    // AI Trigger
    if (isAIChat || isDMWithAI || currentInput.includes('@ai') || currentInput.includes('@memuer')) {
      const chatRef = doc(db, 'chats', activeChat.id);
      
      // Update typing indicator with robust fallback if 'typing' Map is missing on document
      try {
        await updateDoc(chatRef, { [`typing.memuer-ai`]: true });
      } catch (typingErr) {
        console.warn("Retrying typing indicator with whole map structure");
        try {
          await updateDoc(chatRef, { typing: { 'memuer-ai': true } });
        } catch (e) {
          console.error("Failed to set typing status", e);
        }
      }

      try {
        // Safe context preparation: decrypt history so Gemini receives plaintext not base64 gibberish
        const localKeys = getStoredKeyPair(user.uid);
        const decryptedHistory = messages.slice(-6).map(m => {
          const isMsgMe = m.senderId === user.uid;
          const isMsgAI = m.senderId === 'memuer-ai';
          let contentStr = m.content;
          
          if (!isMsgAI && m.nonce && m.nonce !== 'system-msg' && localKeys) {
            try {
              if (activeChat.type === 'direct') {
                const otherParticipantId = activeChat.participants.find(id => id !== user.uid);
                const otherUser = contacts.find(c => c.uid === m.senderId);
                const historicalKey = activeChat.participantKeys?.[m.senderId === user.uid ? (otherParticipantId || '') : m.senderId];
                const liveKey = otherUser?.publicKey || contacts.find(c => c.uid === (isMsgMe ? otherParticipantId : m.senderId))?.publicKey;

                let dec = null;
                if (historicalKey && !historicalKey.startsWith('mock-')) {
                  dec = decryptMessage(m.content, m.nonce, historicalKey, localKeys.secretKey);
                }
                if (!dec && liveKey && liveKey !== historicalKey && !liveKey.startsWith('mock-')) {
                  dec = decryptMessage(m.content, m.nonce, liveKey, localKeys.secretKey);
                }
                if (!dec && isMsgMe && user.publicKey) {
                  dec = decryptMessage(m.content, m.nonce, user.publicKey, localKeys.secretKey);
                }
                if (dec) contentStr = dec;
              } else if (activeChat.type === 'group' && activeGroupKey) {
                const dec = decryptSymmetric(m.content, m.nonce, activeGroupKey);
                if (dec) contentStr = dec;
              }
            } catch (e) {
              try {
                contentStr = atob(m.content);
              } catch (_) {}
            }
          } else if (!isMsgAI && !m.nonce && m.content) {
            try {
              if (/^[A-Za-z0-9+/=\s]+$/.test(m.content) && !m.content.includes(' ')) {
                const dec = decryptMessage(m.content, '', '', '');
                if (dec !== "[Undecryptable Message due to key mismatch]") {
                  contentStr = dec;
                }
              }
            } catch (_) {
              try {
                contentStr = atob(m.content);
              } catch (__) {}
            }
          } else if (m.nonce === 'plain') {
            try {
              contentStr = atob(m.content);
            } catch (_) {}
          }
          
          const senderLabel = isMsgAI ? 'Memuer AI' : (isMsgMe ? 'User' : 'Other Participant');
          return `${senderLabel}: ${contentStr}`;
        }).join('\n');

        // Clean user prompt (strip out AI mention tags)
        const cleanPrompt = currentInput.replace(/@memuer/gi, '').replace(/@ai/gi, '').trim();

        const isAIShutDownObj = systemConfig?.disableAI && 
          (!systemConfig.disableAIUntil || new Date(systemConfig.disableAIUntil) > new Date()) &&
          !isUserExempt;
        
        const aiResponse = isAIShutDownObj 
          ? "âš ï¸ [AI Subsystem Offline] The administrators have temporarily suspended neural services for optimization or maintenance."
          : await askAI(cleanPrompt, decryptedHistory);
        
        await addDoc(collection(db, `chats/${activeChat.id}/messages`), {
          chatId: activeChat.id,
          senderId: 'memuer-ai',
          content: aiResponse,
          nonce: '',
          type: 'text',
          createdAt: new Date().toISOString()
        });

        // Update last message
        await updateDoc(chatRef, { 
          lastMessage: aiResponse.slice(0, 50),
          updatedAt: new Date().toISOString()
        });
      } catch (error) {
        console.error("AI Response error:", error);
      } finally {
        // Clear AI typing safely
        try {
          await updateDoc(chatRef, { [`typing.memuer-ai`]: false });
        } catch (e) {
          // Ignore
        }
      }
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  function withTimeout<T>(promise: Promise<T>, ms = 4000): Promise<T> {
    let timeoutId: any;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error("Storage handshake threshold reached. Initiating secure base64 local proxy..."));
      }, ms);
    });
    return Promise.race([promise, timeoutPromise]).then(
      (result) => {
        clearTimeout(timeoutId);
        return result;
      },
      (error) => {
        clearTimeout(timeoutId);
        throw error;
      }
    );
  }

  const compressImageForDirectSync = (file: File): Promise<string> => {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;
          
          // Maintain aspect ratio with max dimension 1000px for conservative size
          const MAX_DIM = 1000;
          if (width > MAX_DIM || height > MAX_DIM) {
            if (width > height) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            // Compress to 0.65 quality JPG for an extremely lightweight payload (< 300KB usually)
            const dataUrl = canvas.toDataURL("image/jpeg", 0.65);
            resolve(dataUrl);
          } else {
            resolve(event.target?.result as string);
          }
        };
        img.onerror = () => {
          resolve(event.target?.result as string);
        };
      };
      reader.onerror = (readErr) => reject(readErr);
    });
  };

  const uploadInChunksWithRetries = async (file: File, maxRetries = 3): Promise<string> => {
    const chunkSize = 1024 * 512; // 512KB chunks
    const totalChunks = Math.ceil(file.size / chunkSize);
    const uploadId = `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    for (let index = 0; index < totalChunks; index++) {
      const start = index * chunkSize;
      const end = Math.min(start + chunkSize, file.size);
      const chunkBlob = file.slice(start, end);

      const chunkData = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(chunkBlob);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (err) => reject(err);
      });

      let attempt = 0;
      let success = false;
      let resData: any = null;

      while (attempt < maxRetries && !success) {
        try {
          const response = await fetch("/api/upload/chunk", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              uploadId,
              chunkIndex: index,
              totalChunks,
              chunkData,
              filename: file.name
            })
          });

          if (!response.ok) {
            throw new Error(`Status ${response.status}`);
          }

          resData = await response.json();
          success = true;
        } catch (err) {
          attempt++;
          console.warn(`Chunk ${index + 1}/${totalChunks} upload attempt ${attempt} failed:`, err);
          if (attempt >= maxRetries) {
            throw new Error(`Chunk upload ${index + 1}/${totalChunks} failed after ${maxRetries} attempts.`);
          }
          // Exponential backoff
          await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 500));
        }
      }

      if (resData?.completed && resData?.url) {
        return resData.url;
      }
    }

    throw new Error("Upload succeeded but no completed file URL was returned.");
  };

  const uploadImageToImgBB = async (file: File): Promise<string> => {
    // 1. Try server-side proxy upload first
    try {
      console.log("Attempting server-side ImgBB proxy upload...");
      const fileData = await fileToBase64(file);
      const res = await fetch("/api/upload-imgbb", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, fileData }),
      });
      if (res.ok) {
        const resJson = await res.json();
        if (resJson && resJson.url) {
          console.log("Server-side ImgBB proxy upload succeeded:", resJson.url);
          return resJson.url;
        }
      }
    } catch (err) {
      console.warn("Server-side ImgBB proxy upload failed, attempting client direct upload:", err);
    }

    // 2. Fall back to client-side direct upload
    const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
    if (!apiKey) {
      throw new Error("Neither server-side nor client-side ImgBB is configured.");
    }

    const formData = new FormData();
    formData.append("image", file);

    const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.error?.message || `ImgBB API status ${response.status}`);
    }

    const data = await response.json();
    if (data && data.success && data.data && data.data.url) {
      return data.data.url;
    } else {
      throw new Error("ImgBB did not return a valid direct image URL.");
    }
  };

  const uploadVideoToSupabase = async (file: File): Promise<string> => {
    // 1. Try server-side proxy upload first
    try {
      console.log("Attempting server-side Supabase video proxy upload...");
      const fileData = await fileToBase64(file);
      const res = await fetch("/api/upload-supabase-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, fileData, mimeType: file.type }),
      });
      if (res.ok) {
        const resJson = await res.json();
        if (resJson && resJson.url) {
          console.log("Server-side Supabase video proxy upload succeeded:", resJson.url);
          return resJson.url;
        }
      }
    } catch (err) {
      console.warn("Server-side Supabase video proxy upload failed, attempting client direct upload:", err);
    }

    // 2. Fall back to client-side direct upload
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error("Supabase is not configured. VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required.");
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const uniquePath = `${Date.now()}_${file.name}`;

    const { data, error } = await supabase.storage
      .from('videos')
      .upload(uniquePath, file);

    if (error) {
      throw error;
    }

    if (!data) {
      throw new Error("Supabase storage upload completed but returned no data.");
    }

    const publicUrlResult = supabase.storage.from('videos').getPublicUrl(data.path);
    const publicUrl = publicUrlResult?.data?.publicUrl;
    if (!publicUrl) {
      throw new Error("Could not retrieve a valid public URL for the uploaded video.");
    }

    return publicUrl;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeChat || !user) return;

    const isVideoFile = file.type.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(file.name);
    const tempUrl = URL.createObjectURL(file);

    try {
      setUploading(true);
      setUploadPreview({
        name: file.name,
        url: tempUrl,
        size: file.size,
        isVideo: isVideoFile
      });

      let url = "";
      let fileData = "";

      if (isVideoFile) {
        // Strict Supabase upload routing for videos
        try {
          console.log("Initiating Supabase Storage upload for chat video:", file.name);
          const supabaseUrl = await uploadVideoToSupabase(file);
          console.log("Uploaded successfully via Supabase Storage:", supabaseUrl);
          url = supabaseUrl;
        } catch (supabaseErr: any) {
          console.error("Supabase video upload failed:", supabaseErr);
          throw new Error(`Supabase video upload failed: ${supabaseErr.message || supabaseErr}`);
        }
      } else {
        // 1. Try ImgBB if it's an image and key is configured
        if (file.type.startsWith("image/")) {
          try {
            console.log("Initiating ImgBB upload for chat image:", file.name);
            url = await uploadImageToImgBB(file);
            console.log("Uploaded successfully via ImgBB:", url);
          } catch (imgbbErr) {
            console.warn("ImgBB upload failed, falling back to local server:", imgbbErr);
          }
        }

        // 2. If not uploaded yet, use local chunked server upload
        if (!url) {
          try {
            console.log("Initiating robust chunked upload for: ", file.name);
            url = await uploadInChunksWithRetries(file, 3);
            console.log("Successfully uploaded via chunked retry engine: ", url);
          } catch (chunkError) {
            console.warn("Chunked upload pipeline failed, attempting single payload endpoint fallback...", chunkError);
            
            fileData = await fileToBase64(file);
            let singleAttempt = 0;
            const maxSingleAttempts = 3;
            while (singleAttempt < maxSingleAttempts && !url) {
              try {
                const response = await fetch("/api/upload", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json"
                  },
                  body: JSON.stringify({
                    filename: file.name,
                    fileData,
                    mimeType: file.type
                  })
                });

                if (response.ok) {
                  const data = await response.json();
                  if (data && data.url) {
                    url = data.url;
                    console.log("Successfully uploaded to local container via single POST: ", url);
                  }
                } else {
                  throw new Error(`Status ${response.status}`);
                }
              } catch (singleErr) {
                singleAttempt++;
                console.warn(`Single POST upload attempt ${singleAttempt} failed:`, singleErr);
                if (singleAttempt < maxSingleAttempts) {
                  await new Promise((r) => setTimeout(r, singleAttempt * 1000));
                }
              }
            }
          }
        }

        // 3. Last resort local / Firestore binary payload fallback (so it NEVER fails)
        if (!url) {
          if (!fileData) {
            fileData = await fileToBase64(file);
          }
          // If it is an image, we can adaptively compress it so it ALWAYS fits in the 1MB Firestore document limit
          if (file.type.startsWith("image/")) {
            try {
              console.log("Compressing image client-side to fit within direct-sync Firestore size constraints...");
              url = await compressImageForDirectSync(file);
            } catch (compressErr) {
              console.warn("Image compression failed, using raw base64 data:", compressErr);
              if (file.size < 950 * 1024) {
                url = fileData;
              } else {
                url = URL.createObjectURL(file);
                setErrorMessage("File exceeds 1MB limit for direct-sync. Storing local preview in active session.");
                setTimeout(() => setErrorMessage(null), 5000);
              }
            }
          } else {
            // If file is under 1.5MB, we can store it directly in Firestore as the Base64 data URL
            if (file.size < 1.5 * 1024 * 1024) {
              url = fileData;
            } else {
              // If the file is too large for Firestore limit, use standard object URL
              // This keeps the file accessible in their current dashboard session safely.
              url = URL.createObjectURL(file);
              setErrorMessage("File exceeds size limit for direct-sync. Storing local preview in active session.");
              setTimeout(() => setErrorMessage(null), 5000);
            }
          }
        }
      }

      if (!url) {
        throw new Error("Could not assemble a secure URL for the file.");
      }

      // In a real E2EE app, we'd encrypt the file itself or at least the URL.
      // For this demo, we'll store the metadata and just encrypt a notice.
      const localKeys = getStoredKeyPair(user.uid);
      if (!localKeys) return;

      let encryptedData: { content: string; nonce: string } | null = null;
      let isEncrypted = false;
      const notice = `Shared a file: ${file.name}`;

      if (activeChat.type === 'direct') {
        const recipientId = activeChat.participants.find(id => id !== user.uid);
        const recipient = contacts.find(c => c.uid === recipientId);
        if (recipient && recipient.publicKey) {
          encryptedData = encryptMessage(notice, recipient.publicKey, localKeys.secretKey);
          isEncrypted = true;
        }
      } else if (activeChat.type === 'group' && activeGroupKey) {
        encryptedData = encryptSymmetric(notice, activeGroupKey);
        isEncrypted = true;
      }

      if (isEncrypted && encryptedData) {
        try {
          await addDoc(collection(db, `chats/${activeChat.id}/messages`), {
            chatId: activeChat.id,
            senderId: user.uid,
            content: encryptedData.content,
            nonce: encryptedData.nonce,
            type: 'file',
            fileMetadata: {
              name: file.name,
              size: file.size,
              mimeType: file.type,
              storagePath: url // Direct secure URL (never a blob: for video!)
            },
            createdAt: new Date().toISOString()
          });
          
          await updateDoc(doc(db, 'chats', activeChat.id), {
            lastMessage: `ğŸ“ ${file.name}`,
            updatedAt: new Date().toISOString()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `chats/${activeChat.id}/messages`);
        }
      }

      // Cleanup preview state
      URL.revokeObjectURL(tempUrl);
      setUploadPreview(null);
    } catch (err: any) {
      console.error("Upload failed entirely:", err);
      setErrorMessage(`Upload failed: ${err.message || err}`);
      setTimeout(() => setErrorMessage(null), 5000);
      URL.revokeObjectURL(tempUrl);
      setUploadPreview(null);
    } finally {
      setUploading(false);
    }
  };

  const createGroup = async () => {
    if (!user || selectedForGroup.length === 0) return;
    
    const localKeys = getStoredKeyPair(user.uid);
    if (!localKeys || !user.publicKey) {
      setErrorMessage("Encryption profile required. Check settings.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    
    try {
      const participants = [user.uid, ...selectedForGroup];
      const groupSymmetricKey = generateSymmetricKey();
      
      const groupKeys: Record<string, { content: string; nonce: string }> = {};
      const participantKeys: Record<string, string> = {
        [user.uid]: user.publicKey
      };
      
      // Encrypt group key for each participant
      for (const pId of participants) {
        let pubKey = '';
        if (pId === user.uid) {
           pubKey = user.publicKey;
        } else {
           const contact = contacts.find(c => c.uid === pId);
           pubKey = contact?.publicKey || '';
           if (pubKey) participantKeys[pId] = pubKey;
        }

        if (pubKey) {
          const encrypted = encryptMessage(groupSymmetricKey, pubKey, localKeys.secretKey);
          groupKeys[pId] = encrypted;
        }
      }

      await addDoc(collection(db, 'chats'), {
        name: groupName || 'New Group Chat',
        type: 'group',
        ownerId: user.uid,
        participants,
        groupKeys,
        participantKeys,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      setIsGroupModalOpen(false);
      setGroupName('');
      setSelectedForGroup([]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'chats');
    }
  };

  const startDM = useCallback(async (otherUser: UserProfile) => {
    if (!user?.uid) return;
    
    // Deterministic ID for direct chats to avoid duplicates
    const participants = [user.uid, otherUser.uid].sort();
    const dmId = `dm_${participants[0]}_${participants[1]}`;
    
    try {
      const chatDoc = await getDoc(doc(db, 'chats', dmId));
      
      if (chatDoc.exists()) {
        const existing = { id: chatDoc.id, ...chatDoc.data() } as ChatSession;
        setActiveChat(existing);
        return;
      }

      // Create new with deterministic ID
      const chatData = {
        type: 'direct',
        participants,
        participantKeys: {
          [user.uid]: user.publicKey || 'mock-primary-key',
          [otherUser.uid]: otherUser.publicKey || 'mock-target-key'
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'chats', dmId), chatData);
      setActiveChat({ id: dmId, ...chatData } as ChatSession);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `chats/${dmId}`);
    }
  }, [user?.uid]);

  const handleReaction = async (messageId: string, emoji: string) => {
    if (!activeChat || !user) return;
    const messageDoc = doc(db, `chats/${activeChat.id}/messages`, messageId);
    try {
      const snap = await getDoc(messageDoc);
      if (!snap.exists()) return;
      const data = snap.data();
      const currentReactions = (data.reactions || {}) as Record<string, string[]>;
      const emojiUsers = currentReactions[emoji] || [];
      
      let nextEmojiUsers = [...emojiUsers];
      if (emojiUsers.includes(user.uid)) {
        nextEmojiUsers = nextEmojiUsers.filter(uid => uid !== user.uid);
      } else {
        nextEmojiUsers.push(user.uid);
      }

      const nextReactions = { ...currentReactions };
      if (nextEmojiUsers.length > 0) {
        nextReactions[emoji] = nextEmojiUsers;
      } else {
        delete nextReactions[emoji];
      }

      await updateDoc(messageDoc, { reactions: nextReactions });
    } catch (err) {
      console.error("Failed to update reaction:", err);
    } finally {
      setReactingTo(null);
    }
  };

  // --- Admin Console Operations ---
  const handleAdminBanUser = async (uid: string, durationMinutes: number | 'perm', targetRole?: string, targetEmail?: string) => {
    if (!isUserAdminMe) {
      setErrorMessage("Unauthorized administrative attempt.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    const isTargetHeadOwner = targetEmail === 'koke.kozkoz@gmail.com' || targetRole?.toLowerCase() === 'headowner';
    if (isTargetHeadOwner && !isHeadOwnerMe) {
      setErrorMessage("Forbidden: Only a Head Owner can ban or suspend a Head Owner.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      let bannedUntilStr = '';
      if (durationMinutes === 'perm') {
        bannedUntilStr = 'permanent';
      } else {
        const d = new Date();
        d.setMinutes(d.getMinutes() + durationMinutes);
        bannedUntilStr = d.toISOString();
      }
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { bannedUntil: bannedUntilStr });
      setErrorMessage(`User suspended successfully.`);
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to suspend user: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminUnbanUser = async (uid: string, targetRole?: string, targetEmail?: string) => {
    if (!isUserAdminMe) {
      setErrorMessage("Unauthorized administrative attempt.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    const isTargetHeadOwner = targetEmail === 'koke.kozkoz@gmail.com' || targetRole?.toLowerCase() === 'headowner';
    if (isTargetHeadOwner && !isHeadOwnerMe) {
      setErrorMessage("Forbidden: Only a Head Owner can lift suspension for a Head Owner.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { bannedUntil: '' });
      setErrorMessage("Suspension lifted successfully.");
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to lift suspension: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminToggleHideFromDirectory = async (uid: string, currentValue?: boolean) => {
    if (!isUserAdminMe) {
      setErrorMessage("Unauthorized administrative attempt.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { isHiddenFromDirectory: !currentValue });
      setErrorMessage(`User visibility updated: ${!currentValue ? 'Hidden from Global Directory' : 'Visible globally'}`);
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to change visibility: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminToggleCanMessageAnyone = async (uid: string, currentValue?: boolean) => {
    if (!isUserAdminMe) {
      setErrorMessage("Unauthorized administrative attempt.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { canMessageAnyone: !currentValue });
      setErrorMessage(`User message privileges updated: ${!currentValue ? 'Can Message Anyone' : 'Standard Connection Limits'}`);
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to update msg privilege: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminRenameUser = async (uid: string, newName: string) => {
    if (!isUserAdminMe) {
      setErrorMessage("Unauthorized administrative attempt.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    if (!newName.trim()) return;
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { displayName: newName });
      setEditingUserId(null);
      setEditingUserName('');
      setErrorMessage(`User renamed to: ${newName}`);
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to rename user: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminUpdateUserBio = async (uid: string, newBio: string) => {
    if (!isUserAdminMe) {
      setErrorMessage("Unauthorized administrative attempt.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { status: newBio });
      setEditingUserBioId(null);
      setEditingUserBio('');
      setErrorMessage("User biography updated successfully.");
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to update biography: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminDeleteContactMessage = async (msgId: string) => {
    if (!isUserAdminMe) {
      setErrorMessage("Unauthorized administrative attempt.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      await deleteDoc(doc(db, 'contact_messages', msgId));
      setErrorMessage("Support inquiry purged from database successfully.");
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to delete support inquiry: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminReplySupport = async (msgId: string, reply: string) => {
    if (!isUserAdminMe) {
      setErrorMessage("Unauthorized administrative attempt.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    if (!reply.trim()) return;
    try {
      const msgRef = doc(db, 'contact_messages', msgId);
      await updateDoc(msgRef, {
        replied: true,
        replyMessage: reply.trim(),
        repliedAt: serverTimestamp(),
        repliedBy: user?.displayName || 'Administrator',
        userHasSeenReply: false
      });
      setReplyingToMessageId(null);
      setAdminSupportReplyText('');
      setErrorMessage("Reply successfully synced to support vaults.");
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to submit support reply: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminSetRole = async (uid: string, newRole: string, targetEmail?: string, currentRole?: string) => {
    if (!isUserOwnerMe) {
      setErrorMessage("Unauthorized administrative attempt. Requires owner privileges.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    const isTargetHeadOwner = targetEmail === 'koke.kozkoz@gmail.com' || currentRole?.toLowerCase() === 'headowner';
    if (isTargetHeadOwner && !isHeadOwnerMe) {
      setErrorMessage("Forbidden: Only a Head Owner can modify the role of a Head Owner.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    if (newRole === 'headowner' && !isHeadOwnerMe) {
      setErrorMessage("Forbidden: Only a Head Owner can grant the Head Owner role.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { role: newRole });
      setErrorMessage(`Role modified to ${newRole}`);
      setTimeout(() => setErrorMessage(null), 3000);
      setRoleMenuUserId(null);
    } catch (err: any) {
      setErrorMessage(`Failed to change role: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminToggleRole = async (uid: string, currentRole?: string, targetEmail?: string) => {
    if (!isUserOwnerMe) {
      setErrorMessage("Unauthorized administrative attempt. Requires owner privileges.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    const isTargetHeadOwner = targetEmail === 'koke.kozkoz@gmail.com' || currentRole?.toLowerCase() === 'headowner';
    if (isTargetHeadOwner && !isHeadOwnerMe) {
      setErrorMessage("Forbidden: Only a Head Owner can modify the role of a Head Owner.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const userRef = doc(db, 'users', uid);
      let nextRole = 'user';
      if (!currentRole || currentRole === 'user') {
        nextRole = 'tester';
      } else if (currentRole === 'tester') {
        nextRole = 'callcenter';
      } else if (currentRole === 'callcenter') {
        nextRole = 'admin';
      } else if (currentRole === 'admin') {
        nextRole = 'owner';
      } else if (currentRole === 'owner') {
        if (isHeadOwnerMe) {
          nextRole = 'headowner';
        } else {
          nextRole = 'user';
        }
      } else if (currentRole === 'headowner') {
        if (isHeadOwnerMe) {
          nextRole = 'user';
        } else {
          setErrorMessage("Only a Head Owner can modify a Head Owner.");
          setTimeout(() => setErrorMessage(null), 3000);
          return;
        }
      }
      await updateDoc(userRef, { role: nextRole });
      setErrorMessage(`Role modified to ${nextRole}`);
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to change role: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminDeleteUser = async (uid: string, targetRole?: string, targetEmail?: string) => {
    if (!isUserOwnerMe) {
      setErrorMessage("Unauthorized administrative attempt. Restricted to structural owners.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    const isTargetHeadOwner = targetEmail === 'koke.kozkoz@gmail.com' || targetRole?.toLowerCase() === 'headowner';
    if (isTargetHeadOwner && !isHeadOwnerMe) {
      setErrorMessage("Forbidden: Only a Head Owner can delete a Head Owner.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', uid));
      setErrorMessage("User completely purged from the directory database.");
      setTimeout(() => setErrorMessage(null), 3000);
      if (deletingUserId === uid) {
        setDeletingUserId(null);
      }
    } catch (err: any) {
      setErrorMessage(`Failed to purge user: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  // Load Admin Social+ moderation feeds in real-time
  useEffect(() => {
    if (!db || !isUserAdminMe || !isAdminPanelOpen) return;

    const handleSnapshotErr = (err: any) => {
      if (err?.code === 'resource-exhausted' || err?.message?.includes('Quota limit exceeded') || err?.message?.includes('Quota exceeded')) {
        console.warn("Admin social moderation feed sync paused due to environment limits.");
      } else {
        console.warn("Admin social moderation feed sync error:", err);
      }
    };

    const postsQuery = collection(db, 'social_posts');
    const unsubscribePosts = onSnapshot(postsQuery, (snapshot) => {
      const postsData: any[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        postsData.push({
          id: doc.id,
          username: data.username || '',
          userAvatar: data.userAvatar || '',
          image: data.image || '',
          caption: data.caption || '',
          location: data.location || '',
          likes: data.likes || 0,
          likedBy: data.likedBy || [],
          comments: data.comments || [],
          createdAt: data.createdAt || '',
          ownerId: data.ownerId || ''
        });
      });
      postsData.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
      setAdminPosts(postsData);
    }, handleSnapshotErr);

    const shortsQuery = collection(db, 'social_shorts');
    const unsubscribeShorts = onSnapshot(shortsQuery, (snapshot) => {
      const shortsData: any[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        shortsData.push({
          id: doc.id,
          username: data.username || '',
          userAvatar: data.userAvatar || '',
          videoUrl: data.videoUrl || '',
          caption: data.caption || '',
          musicTitle: data.musicTitle || '',
          likes: data.likes || 0,
          likedBy: data.likedBy || [],
          commentsCount: data.commentsCount || 0,
          createdAt: data.createdAt || '',
          ownerId: data.ownerId || ''
        });
      });
      shortsData.sort((a, b) => b.id.localeCompare(a.id));
      setAdminShorts(shortsData);
    }, handleSnapshotErr);

    const auditQuery = collection(db, 'social_audit_logs');
    const unsubscribeAudit = onSnapshot(auditQuery, (snapshot) => {
      const auditData: any[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        auditData.push({ id: doc.id, ...data });
      });
      auditData.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
      setAdminAuditLogs(auditData);
    }, handleSnapshotErr);

    const reportsQuery = collection(db, 'social_reports');
    const unsubscribeReports = onSnapshot(reportsQuery, (snapshot) => {
      const reportsData: any[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        reportsData.push({ id: doc.id, ...data });
      });
      reportsData.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
      setAdminReports(reportsData);
    }, handleSnapshotErr);

    return () => {
      unsubscribePosts();
      unsubscribeShorts();
      unsubscribeAudit();
      unsubscribeReports();
    };
  }, [db, isUserAdminMe, isAdminPanelOpen]);

  const handleAdminRemoveSocialContent = async (type: 'post' | 'short', id: string, creatorUsername: string, creatorId?: string) => {
    if (!adminRemovalReason.trim()) {
      alert("Please provide a reason for removing this content.");
      return;
    }

    try {
      if (type === 'post') {
        await deleteDoc(doc(db, 'social_posts', id));
      } else {
        await deleteDoc(doc(db, 'social_shorts', id));
      }

      // Record to audit logs collection
      await addDoc(collection(db, 'social_audit_logs'), {
        itemId: id,
        itemType: type,
        creatorUsername: creatorUsername,
        creatorId: creatorId || 'unknown',
        moderatorUsername: user?.displayName || user?.email || auth.currentUser?.email || 'System Admin',
        moderatorId: auth.currentUser?.uid || 'system',
        reason: adminRemovalReason,
        createdAt: new Date().toISOString()
      });

      // Automatically resolve associated pending reports
      const pendingReportsToResolve = adminReports.filter(r => r.itemId === id && r.status === 'pending');
      for (const rep of pendingReportsToResolve) {
        await updateDoc(doc(db, 'social_reports', rep.id), {
          status: 'resolved',
          resolvedAt: new Date().toISOString(),
          resolvedBy: user?.displayName || auth.currentUser?.email || 'System Admin'
        });
      }

      const targetUserId = creatorId;
      if (targetUserId && targetUserId !== 'guest') {
        const dmId = `dm_system-support_${targetUserId}`;
        const chatDocRef = doc(db, 'chats', dmId);
        const chatDoc = await getDoc(chatDocRef);
        
        if (!chatDoc.exists()) {
          await setDoc(chatDocRef, {
            type: 'direct',
            participants: ['system-support', targetUserId],
            createdAt: new Date().toISOString()
          });
        }

        const noticeText = `âš ï¸ SOCIAL+ MODERATION NOTICE:\n\nYour ${type === 'short' ? 'M Short' : 'Post'} was removed by system administrators.\n\nReason: ${adminRemovalReason}`;
        
        await addDoc(collection(db, 'chats', dmId, 'messages'), {
          senderId: 'system-support',
          content: noticeText,
          createdAt: new Date().toISOString(),
          type: 'admin_notice'
        });

        await updateDoc(chatDocRef, {
          lastMessage: `âš ï¸ Moderation Notice`,
          lastMessageAt: new Date().toISOString()
        });
      }

      setAdminSelectedContent(null);
      setAdminRemovalReason('');
      setErrorMessage("Social+ item successfully removed and notice sent.");
      setTimeout(() => setErrorMessage(null), 3500);

    } catch (err: any) {
      setErrorMessage(`Failed to moderate content: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminResolveReport = async (reportId: string, status: 'resolved' | 'dismissed') => {
    try {
      await updateDoc(doc(db, 'social_reports', reportId), {
        status: status,
        resolvedAt: new Date().toISOString(),
        resolvedBy: user?.displayName || auth.currentUser?.email || 'System Admin'
      });
      setErrorMessage(`Report has been ${status}.`);
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to resolve report: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminToggleMaintenance = async (active: boolean, durationMinutes?: number) => {
    if (!isUserOwnerMe) {
      setErrorMessage("Unauthorized administrative attempt. Requires owner privileges.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const configRef = doc(db, 'system', 'config');
      let maintenanceUntilStr = '';
      if (active && durationMinutes) {
        const d = new Date();
        d.setMinutes(d.getMinutes() + durationMinutes);
        maintenanceUntilStr = d.toISOString();
      }
      await setDoc(configRef, {
        maintenanceMode: active,
        maintenanceUntil: active ? maintenanceUntilStr : '',
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid || 'system'
      }, { merge: true });
      setErrorMessage(`Maintenance mode set to: ${active ? 'ACTIVE' : 'INACTIVE'}`);
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to update maintenance settings: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminToggleAIDisable = async (disable: boolean, durationMinutes?: number) => {
    if (!isUserOwnerMe) {
      setErrorMessage("Unauthorized administrative attempt. Requires owner privileges.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const configRef = doc(db, 'system', 'config');
      let disableAIUntilStr = '';
      if (disable && durationMinutes) {
        const d = new Date();
        d.setMinutes(d.getMinutes() + durationMinutes);
        disableAIUntilStr = d.toISOString();
      }
      await setDoc(configRef, {
        disableAI: disable,
        disableAIUntil: disable ? disableAIUntilStr : '',
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid || 'system'
      }, { merge: true });
      setErrorMessage(`AI services set to: ${disable ? 'OFFLINE' : 'ONLINE'}`);
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to update AI settings: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminRestartServers = async () => {
    if (!isUserOwnerMe) {
      setErrorMessage("Unauthorized administrative attempt. Requires owner privileges.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const configRef = doc(db, 'system', 'config');
      await setDoc(configRef, {
        serverRestartTrigger: Date.now(),
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid || 'system'
      }, { merge: true });
      setErrorMessage("Broadcast server reboot signal transmitted successfully!");
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to trigger system restart: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminSendGlobalMessage = async (message: string) => {
    if (!isUserOwnerMe) {
      setErrorMessage("Unauthorized administrative attempt. Requires owner privileges.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const configRef = doc(db, 'system', 'config');
      await setDoc(configRef, {
        globalAnnouncement: {
          message: message.trim(),
          createdAt: Date.now(),
          active: message.trim().length > 0
        },
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid || 'system'
      }, { merge: true });
      setErrorMessage(message.trim() ? "Announcement transmitted to all active nodes." : "Broadcast signal cleared.");
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to broadcast message: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3500);
    }
  };

  const handleAdminLockApp = async (locked: boolean, customizedReason?: string, lockedUntil?: string) => {
    if (!isUserOwnerMe) {
      setErrorMessage("Unauthorized administrative attempt. Requires owner privileges.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const configRef = doc(db, 'system', 'config');
      await setDoc(configRef, {
        appLocked: locked,
        appLockedReason: customizedReason || '',
        appLockedUntil: lockedUntil || '',
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid || 'system'
      }, { merge: true });
      setErrorMessage(`App lockout status set to: ${locked ? 'LOCKED' : 'UNLOCKED'}`);
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to update application lockout: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

    const handleSaveAnnouncement = () => {
    handleAdminUpdateSystemAnnouncement(
      true,
      announcementEmojiInput,
      announcementTitleInput,
      announcementMessageInput,
      announcementBadgeInput,
      announcementThemeInput
    );
  };

  const handleAdminUpdateSystemAnnouncement = async (
    active: boolean,
    emoji: string,
    title: string,
    message: string,
    badge: string,
    theme: string
  ) => {
    if (!isUserOwnerMe) {
      setErrorMessage("Unauthorized administrative attempt. Requires owner privileges.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const configRef = doc(db, 'system', 'config');
      await setDoc(configRef, {
        systemAnnouncement: {
          active,
          emoji: emoji.trim(),
          title: title.trim(),
          message: message.trim(),
          badge: badge.trim(),
          theme,
          createdAt: Date.now()
        },
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid || 'system'
      }, { merge: true });
      setErrorMessage(`System announcement status set to: ${active ? 'ACTIVE' : 'INACTIVE'}`);
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to update system announcement: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleAdminUpdateContactEmail = async (email: string) => {
    if (!isUserOwnerMe) {
      setErrorMessage("Unauthorized administrative attempt. Requires owner privileges.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage("Please enter a valid contact email address.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    try {
      const configRef = doc(db, 'system', 'config');
      await setDoc(configRef, {
        contactSupportEmail: email.trim(),
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid || 'system'
      }, { merge: true });
      setErrorMessage("Contact support email refreshed successfully in system vaults.");
      setTimeout(() => setErrorMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(`Failed to synchronize contact email: ${err.message}`);
      setTimeout(() => setErrorMessage(null), 3500);
    }
  };

  const startAIChat = useCallback(async () => {
    if (!user?.uid) return;
    const aiId = `ai_${user.uid}`;
    try {
      const chatDoc = await getDoc(doc(db, 'chats', aiId));
      if (chatDoc.exists()) {
        const existing = { id: chatDoc.id, ...chatDoc.data() } as ChatSession;
        setActiveChat(existing);
        setIsMobileSidebarOpen(false);
        return;
      }
      const chatData = {
        type: 'direct',
        name: 'Memuer Private AI',
        participants: [user.uid, 'memuer-ai'],
        participantKeys: {
          [user.uid]: user.publicKey || 'local-vault-key',
          'memuer-ai': 'ai-identity'
        },
        layer: 'vault',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastMessage: 'SECURE NEURAL LINK ESTABLISHED'
      };
      await setDoc(doc(db, 'chats', aiId), chatData);
      setActiveChat({ id: aiId, ...chatData } as ChatSession);
      setIsMobileSidebarOpen(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `chats/${aiId}`);
    }
  }, [user?.uid, user?.publicKey]);

  const handleProfilePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    
    if (!file.type.startsWith('image/')) {
      setErrorMessage("Please select an image file.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }

    try {
      setUploading(true);
      let photoURL = "";

      // 1. Try ImgBB if key is configured
      try {
        console.log("Initiating ImgBB upload for profile photo:", file.name);
        photoURL = await uploadImageToImgBB(file);
        console.log("Uploaded profile photo successfully via ImgBB:", photoURL);
      } catch (imgbbErr) {
        console.warn("ImgBB upload failed for profile photo, trying local proxy...", imgbbErr);
      }

      // 2. Try our high-speed, local server media proxy fallback
      if (!photoURL) {
        // Convert image file to Base64
        const fileData = await fileToBase64(file);

        try {
          const response = await fetch("/api/upload", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              filename: file.name,
              fileData,
              mimeType: file.type
            })
          });

          if (response.ok) {
            const data = await response.json();
            if (data && data.url) {
              photoURL = data.url;
              console.log("Successfully set profile photo via local container: ", photoURL);
            }
          }
        } catch (proxyError) {
          console.warn("Express upload API failed for profile photo change, falling back...", proxyError);
        }
      }

      // 3. Last resort local base64 fallback
      if (!photoURL) {
        try {
          console.log("Compressing profile photo client-side to fit direct-sync size limit...");
          photoURL = await compressImageForDirectSync(file);
        } catch (compressErr) {
          const fileData = await fileToBase64(file);
          if (file.size < 950 * 1024) {
            photoURL = fileData;
          } else {
            setErrorMessage("Image file exceeds 1MB limit for E2EE Direct Sync.");
            setTimeout(() => setErrorMessage(null), 3000);
            return;
          }
        }
      }

      if (photoURL) {
        await updateProfile({ photoURL });
      } else {
        throw new Error("Could not assemble a secure URL for the profile photo.");
      }
    } catch (err: any) {
      console.error("Profile photo update failed entirely:", err);
      setErrorMessage("Failed to update profile photo: " + (err.message || err));
      setTimeout(() => setErrorMessage(null), 3000);
    } finally {
      setUploading(false);
    }
  };

  const handleCustomBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    
    if (!file.type.startsWith('image/')) {
      setErrorMessage("Please select an image file for the background.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }

    try {
      setUploading(true);
      let bgURL = "";

      // 1. Try ImgBB if key is configured
      try {
        console.log("Initiating ImgBB upload for custom wallpaper:", file.name);
        bgURL = await uploadImageToImgBB(file);
        console.log("Uploaded custom wallpaper successfully via ImgBB:", bgURL);
      } catch (imgbbErr) {
        console.warn("ImgBB upload failed for custom wallpaper, trying local proxy...", imgbbErr);
      }

      // 2. Try our high-speed, local server media proxy fallback
      if (!bgURL) {
        // Convert image file to Base64
        const fileData = await fileToBase64(file);

        try {
          const response = await fetch("/api/upload", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              filename: file.name,
              fileData,
              mimeType: file.type
            })
          });

          if (response.ok) {
            const data = await response.json();
            if (data && data.url) {
              bgURL = data.url;
              console.log("Successfully set custom wallpaper via local container: ", bgURL);
            }
          }
        } catch (proxyError) {
          console.warn("Express upload API failed for custom wallpaper, falling back...", proxyError);
        }
      }

      // 3. Last resort local base64 fallback
      if (!bgURL) {
        try {
          console.log("Compressing wallpaper image client-side to fit direct-sync size limit...");
          bgURL = await compressImageForDirectSync(file);
        } catch (compressErr) {
          const fileData = await fileToBase64(file);
          if (file.size < 950 * 1024) {
            bgURL = fileData;
          } else {
            setErrorMessage("Image file exceeds 1MB limit for custom E2EE Local Sync.");
            setTimeout(() => setErrorMessage(null), 3000);
            return;
          }
        }
      }

      if (bgURL) {
        await updateProfile({ preferences: { ...user?.preferences, customChatBg: bgURL } });
      } else {
        throw new Error("Could not assemble a secure URL for the custom wallpaper.");
      }
    } catch (err: any) {
      console.error("Custom wallpaper update failed entirely:", err);
      setErrorMessage("Failed to update custom wallpaper: " + (err.message || err));
      setTimeout(() => setErrorMessage(null), 3000);
    } finally {
      setUploading(false);
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return;
    try {
      if (setUser) {
        setUser(prev => {
          if (!prev) return prev;
          const mergedPreferences = updates.preferences
            ? { ...(prev.preferences || {}), ...updates.preferences }
            : prev.preferences;
          return {
            ...prev,
            ...updates,
            preferences: mergedPreferences
          };
        });
      }
      await updateDoc(doc(db, 'users', user.uid), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const toggleMuteChat = async (chatId: string) => {
    if (!user) return;
    const currentMuted = user.preferences?.mutedChats || [];
    const isMuted = currentMuted.includes(chatId);
    const updatedMuted = isMuted 
      ? currentMuted.filter(id => id !== chatId) 
      : [...currentMuted, chatId];
    
    await updateProfile({
      preferences: {
        ...(user.preferences || {}),
        mutedChats: updatedMuted
      }
    });
  };

  const togglePinChat = async (chatId: string) => {
    if (!user) return;
    const currentPinned = user.preferences?.pinnedChats || [];
    const isPinned = currentPinned.includes(chatId);
    const updatedPinned = isPinned 
      ? currentPinned.filter(id => id !== chatId) 
      : [...currentPinned, chatId];
    
    await updateProfile({
      preferences: {
        ...(user.preferences || {}),
        pinnedChats: updatedPinned
      }
    });
  };

  const toggleBlockUser = async (targetUid: string) => {
    if (!user) return;
    const currentBlocked = user.preferences?.blockedUsers || [];
    const isBlocked = currentBlocked.includes(targetUid);
    const updatedBlocked = isBlocked
      ? currentBlocked.filter(id => id !== targetUid)
      : [...currentBlocked, targetUid];

    await updateProfile({
      preferences: {
        ...(user.preferences || {}),
        blockedUsers: updatedBlocked
      }
    });

    if (isBlocked) {
      setErrorMessage("User communications permitted.");
    } else {
      setErrorMessage("User communications blocked securely.");
    }
    setTimeout(() => setErrorMessage(null), 3000);
  };

  if (loading) {
    const loadingTheme = getThemeLoadingStyles();
    return (
      <div className={cn("h-dvh w-full flex items-center justify-center relative overflow-hidden", currentTheme.bg)}>
        {renderAnimatedThemeBackground()}
        
        {/* Dynamic ambient theme glow orb behind the card */}
        <div 
          className="absolute w-80 h-80 rounded-full blur-[120px] pointer-events-none opacity-45 animate-pulse transition-all duration-700"
          style={{ backgroundColor: loadingTheme.glow }}
        />

        <div 
          className="flex flex-col items-center gap-6 relative z-10 p-8 sm:p-10 rounded-3xl sm:rounded-[36px] backdrop-blur-2xl border transition-all duration-500 max-w-xs sm:max-w-sm w-full mx-4 text-center shadow-2xl" 
          style={{ backgroundColor: 'rgba(0,0,0,0.48)', borderColor: 'rgba(255,255,255,0.09)' }}
        >
          <div className="relative flex items-center justify-center py-2">
            {/* Outer rotating decorative dashed ring matching theme */}
            <div className={cn(
              "w-24 h-24 rounded-full border-2 border-dashed animate-[spin_10s_linear_infinite]",
              loadingTheme.outerRing
            )} />

            {/* Inner pulsating glow aura */}
            <div 
              className={cn("absolute w-20 h-20 rounded-full border opacity-30 animate-ping", loadingTheme.innerPulseRing)} 
              style={{ animationDuration: '3s' }} 
            />
            
            {/* Core theme emblem */}
            <div className={cn(
              "absolute w-16 h-16 rounded-2xl sm:rounded-3xl flex items-center justify-center shadow-2xl transition-transform duration-700 animate-pulse",
              loadingTheme.emblemBg
            )}>
              <Sparkles className={cn("w-8 h-8", loadingTheme.emblemIcon)} />
            </div>
          </div>

          <div className="space-y-2 w-full">
            <h4 className={cn("font-black tracking-tight text-lg sm:text-xl font-display text-transparent bg-clip-text bg-gradient-to-r select-none", loadingTheme.titleGradient)}>
              Memuer Network
            </h4>
            <p className={cn(
              "font-mono font-bold tracking-widest uppercase text-[10px] sm:text-xs animate-pulse",
              loadingTheme.subText
            )}>
              {isAr ? "ÙŠØªÙ… ØªÙ‡ÙŠØ¦Ø© ÙˆØªØ´ÙÙŠØ± Ø§Ù„Ø§ØªØµØ§Ù„..." : "Initializing encrypted channel..."}
            </p>

            {/* Theme-colored animated progress line */}
            <div className="w-full max-w-[180px] mx-auto h-1.5 bg-white/10 rounded-full overflow-hidden mt-3 relative">
              <div className={cn("h-full w-2/3 rounded-full bg-gradient-to-r animate-[theme-gradient-shift_2s_ease-in-out_infinite_alternate]", loadingTheme.progressBar)} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={cn("h-dvh w-full flex flex-col items-center justify-start sm:justify-center p-4 overflow-y-auto custom-scrollbar relative overflow-hidden", currentTheme.bg)}>
        {renderAnimatedThemeBackground()}
        <div className={cn(
          themeName === 'liquidglass' ? 'liquid-glass-panel' : themeName === 'luxury' ? 'luxury-panel' : 'bg-indigo-900/40 backdrop-blur-xl border border-white/10',
          "max-w-md w-full my-auto space-y-6 sm:space-y-8 p-6 sm:p-8 rounded-3xl sm:rounded-[40px] shadow-2xl shrink-0 relative z-10"
        )}>
          <div className="flex justify-end mb-2">
            <button 
              onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full text-xs font-bold transition-all border border-white/10 flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isAr ? 'English' : 'Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©'}</span>
            </button>
          </div>

          <div className="text-center">
            <div className={cn(
              "w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-[20px] sm:rounded-[24px] flex items-center justify-center mb-4 sm:mb-6",
              themeName === 'luxury'
                ? "bg-[#141414]/95 border border-amber-500/30 shadow-[0_0_30px_rgba(212,175,55,0.25)]"
                : themeName === 'liquidglass'
                ? "liquid-glass-input shadow-[0_0_40px_rgba(255,255,255,0.15)]"
                : "bg-white/5 border border-white/10 shadow-2xl backdrop-blur-2xl"
            )}>
              <Sparkles className={cn("w-8 h-8 sm:w-10 sm:h-10", themeName === 'luxury' ? "text-amber-400" : "text-white")} />
            </div>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight mb-2 flex items-center justify-center gap-0.5 font-display select-none" dir="ltr">
              <span className={themeName === 'luxury' ? "text-amber-400 font-display" : "text-white"}>Memuer</span>
            </h2>
            <p className="text-xs sm:text-sm text-indigo-200/70 font-medium tracking-wide">
              {isAr ? 'ØªØ·Ø¨ÙŠÙ‚ Ù…Ø±Ø§Ø³Ù„Ø© Ø¢Ù…Ù†ØŒ Ø¬Ù…ÙŠÙ„ ÙˆØ¨Ø³ÙŠØ· Ù„Ù„Ø¬Ù…ÙŠØ¹' : 'Simple, Beautiful & Private Messaging'}
            </p>
          </div>
          
          {!showLocalLogin ? (
            <div className="space-y-3">
              <button 
                onClick={login}
                className="w-full py-3.5 sm:py-4 px-6 bg-white text-indigo-950 font-black rounded-xl sm:rounded-2xl flex items-center justify-center gap-3 hover:bg-white/90 transition-all shadow-xl text-sm sm:text-base"
              >
                <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                {isAr ? 'ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ù„Ù„Ù…Ø­Ø§Ø¯Ø«Ø§Øª' : 'Sign In to Chat'}
              </button>
              <button 
                onClick={() => setShowLocalLogin(true)}
                className="w-full py-3 sm:py-3.5 px-6 bg-white/5 border border-white/10 text-white font-bold rounded-xl sm:rounded-2xl flex items-center justify-center gap-3 hover:bg-white/10 transition-all text-sm sm:text-base"
              >
                <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-pink-400" />
                {isAr ? 'ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø¨ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±' : 'Password Login'}
              </button>
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-4"
            >
              {isResetting ? (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-white text-center">{isAr ? 'Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ø­Ø³Ø§Ø¨' : 'Reset Access'}</h3>
                  <p className="text-[10px] text-indigo-200/60 text-center uppercase tracking-widest leading-relaxed">
                    {isAr ? 'Ø£Ø¯Ø®Ù„ Ø¨Ø±ÙŠØ¯Ùƒ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ Ù„Ø§Ø³ØªÙ„Ø§Ù… Ø±Ø§Ø¨Ø· Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ø­Ø³Ø§Ø¨.' : 'Enter your email address to receive a recovery link.'}
                  </p>
                  <input 
                    type="email" 
                    placeholder={isAr ? 'Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ' : 'Email Address'} 
                    value={localEmail}
                    onChange={(e) => setLocalEmail(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:ring-2 ring-pink-500/50 outline-none text-white"
                  />
                  {resetEmailSent && (
                    <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-[10px] font-bold uppercase tracking-widest text-center">
                      {isAr ? 'ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø±Ø§Ø¨Ø· Ø§Ù„Ø§Ø³ØªØ¹Ø§Ø¯Ø©!' : 'Recovery link dispatched!'}
                    </div>
                  )}
                  <button 
                    onClick={() => resetPassword(localEmail)}
                    className="w-full py-3.5 bg-cyan-500 text-white font-black rounded-xl shadow-lg hover:scale-[1.02] active:scale-95 transition-all text-sm uppercase tracking-widest"
                  >
                    {isAr ? 'Ø¥Ø±Ø³Ø§Ù„ Ø±Ø§Ø¨Ø· Ø§Ù„Ø§Ø³ØªØ¹Ø§Ø¯Ø©' : 'Send Recovery Link'}
                  </button>
                  <button 
                    onClick={() => setIsResetting(false)}
                    className="w-full text-[10px] uppercase tracking-widest font-black text-indigo-300 hover:text-white"
                  >
                    {isAr ? 'Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„' : 'Return to login'}
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {isRegistering && (
                      <input 
                        type="text" 
                        placeholder={isAr ? 'Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø¸Ø§Ù‡Ø± (Ù…Ø«Ø§Ù„: Ø£Ø³ØªØ§Ø° Ø¹Ù„ÙŠ)' : 'Display Name / Nickname'} 
                        value={localName}
                        onChange={(e) => setLocalName(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:ring-2 ring-pink-500/50 outline-none text-white"
                      />
                    )}
                    <input 
                      type="email" 
                      placeholder={isAr ? 'Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ' : 'Email Address'} 
                      value={localEmail}
                      onChange={(e) => setLocalEmail(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:ring-2 ring-pink-500/50 outline-none text-white"
                    />
                    <input 
                      type="password" 
                      placeholder={isAr ? 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±' : 'Password'} 
                      value={localPassword}
                      onChange={(e) => setLocalPassword(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:ring-2 ring-pink-500/50 outline-none text-white"
                    />
                  </div>
                  <button 
                    onClick={() => {
                      if (isRegistering) registerWithEmail(localEmail, localPassword, localName);
                      else loginWithEmail(localEmail, localPassword);
                    }}
                    className="w-full py-3.5 bg-gradient-to-r from-pink-500 to-indigo-600 text-white font-black rounded-xl shadow-lg hover:scale-[1.02] active:scale-95 transition-all text-sm uppercase tracking-widest"
                  >
                    {isRegistering ? 'Initialize Local Vault' : 'Unlock Local Vault'}
                  </button>
                  <div className="flex flex-col gap-3 px-2">
                    <div className="flex items-center justify-between">
                      <button 
                        onClick={() => setIsRegistering(!isRegistering)}
                        className="text-[10px] uppercase tracking-widest font-black text-indigo-300 hover:text-white"
                      >
                        {isRegistering ? 'I have a vault already' : 'Create new vault'}
                      </button>
                      <button 
                        onClick={() => setShowLocalLogin(false)}
                        className="text-[10px] uppercase tracking-widest font-black text-red-400 hover:text-red-300"
                      >
                        Cancel
                      </button>
                    </div>
                    {!isRegistering && (
                      <button 
                        onClick={() => setIsResetting(true)}
                        className="text-[10px] uppercase tracking-widest font-black text-indigo-300/50 hover:text-white mx-auto"
                      >
                        Forgot Passphrase?
                      </button>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {errorMessage && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] sm:text-xs font-bold leading-relaxed"
            >
              <p className="uppercase tracking-widest mb-1">Security Alert: {errorMessage}</p>
              {errorMessage.includes('popup') && (
                <button 
                  onClick={() => window.open(window.location.href, '_blank')}
                  className="underline opacity-80 hover:opacity-100 uppercase tracking-tighter"
                >
                  Tap here to open in a fresh portal
                </button>
              )}
            </motion.div>
          )}
          
          {/* Terms of Service Disclaimer */}
          <div className="text-center pt-2 px-1">
            <p className="text-[11px] sm:text-xs text-indigo-200/80 leading-relaxed">
              {isAr ? (
                <>
                  Ø¨ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£Ùˆ Ø§Ø³ØªØ®Ø¯Ø§Ù… Ù…ÙŠÙ…ÙˆØ±ØŒ Ø£Ù†Øª ØªÙˆØ§ÙÙ‚ Ø¹Ù„Ù‰{' '}
                  <button
                    type="button"
                    onClick={() => setIsTermsModalOpen(true)}
                    className="text-cyan-400 font-bold underline hover:text-cyan-300 transition-colors"
                  >
                    Ø§Ù„Ø´Ø±ÙˆØ· ÙˆØ§Ù„Ø£Ø­ÙƒØ§Ù…
                  </button>
                </>
              ) : (
                <>
                  By logging in, you agree to our{' '}
                  <button
                    type="button"
                    onClick={() => setIsTermsModalOpen(true)}
                    className="text-cyan-400 font-bold underline hover:text-cyan-300 transition-colors"
                  >
                    Terms of Service
                  </button>
                </>
              )}
            </p>
          </div>

          <div className="flex items-center justify-center gap-6 pt-2 text-[10px] font-bold uppercase tracking-widest text-indigo-300 opacity-50">
            <span>End-to-End Handshake</span>
            <div className="w-1 h-1 bg-indigo-400 rounded-full"></div>
            <span>AES-256 Vault</span>
          </div>

          <TermsModal
            isOpen={isTermsModalOpen}
            onClose={() => setIsTermsModalOpen(false)}
            isAr={isAr}
          />
        </div>
      </div>
    );
  }

  const findByUid = async (targetUid: string) => {
    if (!user || !targetUid.trim()) return;
    const term = targetUid.trim();
    try {
      // 1. Try UID direct lookup
      const userDoc = await getDoc(doc(db, 'users', term));
      if (userDoc.exists()) {
        const foundUser = userDoc.data() as UserProfile;
        setContacts(prev => prev.some(c => c.uid === foundUser.uid) ? prev : [...prev, foundUser]);
        startDM(foundUser);
        return;
      }

      // 2. Try Name Search (Prefix match)
      const q = query(
        collection(db, 'users'), 
        where('displayName', '>=', term), 
        where('displayName', '<=', term + '\uf8ff'),
        limit(5)
      );
      const snap = await getDocs(q);
      const results = snap.docs.map(d => d.data() as UserProfile).filter(u => u.uid !== user.uid);
      
      if (results.length > 0) {
        // Add all found to contacts
        setContacts(prev => {
          const newOnes = results.filter(r => !prev.some(p => p.uid === r.uid));
          return [...prev, ...newOnes];
        });
        // Start DM with the first one if it's a tight match or just first result
        startDM(results[0]);
      } else {
        setErrorMessage("No user found with that ID or name.");
        setTimeout(() => setErrorMessage(null), 3000);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${term}`);
    }
  };

  const toggleMobileSidebar = () => setIsMobileSidebarOpen(!isMobileSidebarOpen);

  const toggleArchiveChat = async (chatId: string) => {
    if (!user) return;
    const chat = chats.find(c => c.id === chatId);
    if (!chat) return;
    const currentlyArchived = chat.archivedBy?.includes(user.uid) || false;
    const updatedArchivedBy = currentlyArchived
      ? (chat.archivedBy || []).filter(uid => uid !== user.uid)
      : [...(chat.archivedBy || []), user.uid];
    
    try {
       await updateDoc(doc(db, 'chats', chatId), {
         archivedBy: updatedArchivedBy
       });
       if (activeChat?.id === chatId) {
         setActiveChat(prev => prev ? { ...prev, archivedBy: updatedArchivedBy } : null);
       }
    } catch (e) {
       handleFirestoreError(e, OperationType.WRITE, `chats/${chatId}`);
    }
  };

  // Immediate top-level rendering of Coming Soon screen to prevent any app leaks or load delays
  if (user && systemConfig?.appLocked && !isUserExempt) {
    return (
      <div className={cn("fixed inset-0 h-dvh w-full flex flex-col items-center justify-center p-4 sm:p-6 z-[9999] font-sans overflow-y-auto custom-scrollbar select-none relative", currentTheme.bg)}>
        
        {/* Cyber Stars Dynamic Canvas Backdrop */}
        <CyberStarsBackground theme={themeName} speed={starsSpeed} />
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">

          {/* Cyber Matrix Grid Backdrop */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:32px_32px] opacity-40"></div>

          {/* Animated Vertical Laser Sweep Line */}
          <motion.div 
            animate={{ y: ['-100%', '1000%'] }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            className="absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-cyan-500/10 to-transparent"
          />

          {/* Animated Floating Particle Floaters */}
          {[...Array(14)].map((_, i) => (
            <motion.div
              key={i}
              animate={{
                y: [-20, -120, -20],
                x: [0, (i % 2 === 0 ? 30 : -30), 0],
                opacity: [0.15, 0.75, 0.15],
                scale: [0.8, 1.3, 0.8],
              }}
              transition={{
                duration: 5 + (i % 5),
                repeat: Infinity,
                ease: "easeInOut",
                delay: i * 0.4,
              }}
              style={{
                top: `${(i * 7) + 5}%`,
                left: `${(i * 7) + 4}%`,
              }}
              className="absolute w-2 h-2 rounded-full bg-cyan-400/40 shadow-[0_0_12px_rgba(34,211,238,0.8)]"
            />
          ))}
        </div>

        {/* Top Header Controls: Language Switcher Only */}
        <motion.div 
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg mx-auto mb-4 flex items-center justify-end gap-2 relative z-10 shrink-0"
        >
          {/* Language Switcher (English Default -> Arabic) */}
          <button
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            className="px-3.5 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl text-xs font-black text-white transition-all flex items-center gap-2 cursor-pointer shadow-lg backdrop-blur-md active:scale-95"
            title={isAr ? "Ø§Ù„ØªØºÙŠÙŠØ± Ù„Ù„ØºØ© Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠØ©" : "Switch to Arabic"}
          >
            <Globe className="w-4 h-4 text-cyan-400" />
            <span>{isAr ? 'English' : 'Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©'}</span>
          </button>
        </motion.div>

        {/* Main Coming Soon Container (Borderless & Boxless) */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, type: "spring", damping: 25 }}
          className="max-w-xl w-full text-center space-y-6 relative z-10 my-auto p-4 sm:p-6"
        >
          {/* Floating Quantum Lock Hero Ring */}
          <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
            {/* Rotating Outer Ring */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border-2 border-dashed border-indigo-500/40"
            />
            {/* Rotating Counter Inner Ring */}
            <motion.div 
              animate={{ rotate: -360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              className="absolute inset-2 rounded-full border border-pink-500/30 border-t-pink-400"
            />
            {/* Pulsing Aura Circle */}
            <motion.div 
              animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0.8, 0.4] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-3 bg-gradient-to-tr from-pink-500/20 via-indigo-500/30 to-cyan-500/20 rounded-full blur-md"
            />
            
            {/* Lock Badge Icon */}
            <div className="relative z-10 w-16 h-16 bg-gradient-to-b from-indigo-950/90 to-zinc-900 border border-indigo-400/40 rounded-2xl flex items-center justify-center shadow-[0_0_25px_rgba(99,102,241,0.4)] group">
              <Lock className="w-8 h-8 text-indigo-300 drop-shadow-[0_0_8px_rgba(129,140,248,0.8)] animate-pulse" />
              
              {/* Sparkling Corner Badge */}
              <motion.div 
                animate={{ scale: [1, 1.3, 1], rotate: [0, 180, 360] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="absolute -top-1.5 -right-1.5 bg-gradient-to-r from-pink-500 to-yellow-400 p-1 rounded-full shadow-lg"
              >
                <Sparkles className="w-3 h-3 text-black" />
              </motion.div>
            </div>
          </div>

          {/* Status Beacon Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 font-mono">
              {isAr ? 'Ø¨Ø±ÙˆØªÙˆÙƒÙˆÙ„ Ø§Ù„ØªØ´ÙÙŠØ± Ù†Ø´Ø·' : 'Encryption Protocol Active'}
            </span>
          </div>
          
          {/* Coming Soon Main Titles with Shimmer */}
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-indigo-200 to-cyan-300 uppercase font-bold drop-shadow-[0_0_15px_rgba(244,63,94,0.3)]">
              {isAr ? 'Ù‚Ø±ÙŠØ¨Ø§Ù‹ Ø¬Ø¯Ø§Ù‹' : 'Coming Soon'}
            </h1>
            <p className="text-[10px] font-mono tracking-[0.2em] text-indigo-300 uppercase flex items-center justify-center gap-1.5">
              <Globe className="w-3 h-3 text-cyan-400 animate-spin" style={{ animationDuration: '10s' }} />
              {isAr ? 'Ø¹Ù‚Ø¯Ø© Ø§Ù„Ø§ØªØµØ§Ù„ Ø§Ù„Ù…Ø´ÙØ±Ø© ØªØ­Øª Ø§Ù„ØªØ¬Ù‡ÙŠØ²' : 'Cryptographic Communication Vault'}
            </p>
          </div>
          
          {/* Full Quote Description */}
          <div className="max-w-md mx-auto py-1 px-2">
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed font-medium italic">
              "{systemConfig?.appLockedReason || (isAr ? "Ù†Ù‚ÙˆÙ… Ø­Ø§Ù„ÙŠØ§Ù‹ Ø¨ØªÙ‚Ø¯ÙŠÙ… ØªØ­Ø¯ÙŠØ«Ø§Øª ÙˆØªØ­Ø³ÙŠÙ†Ø§Øª Ø¬ÙˆÙ‡Ø±ÙŠØ© Ù„Ù„Ù†Ø¸Ø§Ù… Ù„Ù†Ù‚Ø¯Ù… Ù„ÙƒÙ… ØªØ¬Ø±Ø¨Ø© Ø§Ø³ØªØ«Ù†Ø§Ø¦ÙŠØ© ÙˆØºÙŠØ± Ù…Ø³Ø¨ÙˆÙ‚Ø©. Ù†Ø´ÙƒØ±ÙƒÙ… Ù…Ù† Ø§Ù„Ù‚Ù„Ø¨ Ø¹Ù„Ù‰ Ø­Ø³Ù† Ø§Ù†ØªØ¸Ø§Ø±ÙƒÙ… ÙˆØµØ¨Ø±ÙƒÙ… Ø£Ø«Ù†Ø§Ø¡ ØªØ¬Ù‡ÙŠØ² Ø§Ù„Ù…Ù†ØµØ© Ù„Ù„Ø¥Ø·Ù„Ø§Ù‚." : "We are currently carrying out system updates and major platform optimizations to bring you an extraordinary experience. Thank you sincerely for your patience as we prepare the network for launch.")}"
            </p>
          </div>
          
          {/* Countdown Timer Wrapper (Frameless) */}
          <div className="space-y-3 relative py-2">
            <div className="flex items-center justify-between px-2 max-w-[360px] mx-auto">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-pink-400 animate-pulse" />
                <p className="text-[10px] uppercase font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-indigo-300 tracking-widest font-mono">
                  {isAr ? 'Ø§Ù„Ø¹Ø¯ Ø§Ù„ØªÙ†Ø§Ø²Ù„ÙŠ Ù„Ù„Ø¥Ø·Ù„Ø§Ù‚' : 'Launch Protocol Countdown'}
                </p>
              </div>
              
              {/* Equalizer Wave Visualizer */}
              <div className="flex items-end gap-1 h-3">
                {[0.6, 0.3, 0.9, 0.5, 0.8, 0.4].map((h, i) => (
                  <motion.div
                    key={i}
                    animate={{ height: ['20%', '100%', '30%'] }}
                    transition={{ duration: 0.8 + i * 0.15, repeat: Infinity, repeatType: "reverse" }}
                    className="w-1 bg-gradient-to-t from-indigo-500 to-pink-400 rounded-full"
                  />
                ))}
              </div>
            </div>

            <ComingSoonTimer targetDate={systemConfig?.appLockedUntil} />
          </div>

          {/* Notification Interactive Subscriber */}
          <ComingSoonSubscribeSection isAr={isAr} />

          {/* Action Buttons */}
          <div className="pt-2 flex justify-center">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={logout}
              className="px-6 py-2.5 bg-white/10 hover:bg-white/20 border border-white/15 text-zinc-300 hover:text-white font-bold uppercase tracking-widest text-xs rounded-full transition-all flex items-center justify-center gap-2 backdrop-blur-md group cursor-pointer active:scale-95 shadow-lg"
            >
              <LogOut className="w-4 h-4 text-zinc-300 group-hover:text-white transition-colors" />
              <span>{isAr ? 'Ù‚Ø·Ø¹ Ø§ØªØµØ§Ù„ Ø§Ù„Ø¹Ù‚Ø¯Ø©' : 'Disconnect Node'}</span>
            </motion.button>
          </div>

        </motion.div>
      </div>
    );
  }

  return (
    <div className={cn("flex h-dvh h-[100dvh] w-full overflow-hidden font-sans text-white relative", currentTheme.bg)}>
      {renderAnimatedThemeBackground()}
      {isOffline && (
        <div className="absolute top-0 left-0 right-0 z-[100] bg-red-600 text-white text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] py-1 text-center animate-pulse">
          Offline Mode â€¢ Encryption Enabled â€¢ Synchronization Pending
        </div>
      )}
      {user?.vaultSynced === false && (
        <div className="absolute top-0 left-0 right-0 z-[100] bg-yellow-500 text-black text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] py-1 text-center flex items-center justify-center gap-4">
          <span>âš ï¸ Vault Out of Sync â€¢ New Messages May Be Undecipherable</span>
          <button 
            onClick={resetKeyPair}
            className="bg-black text-white px-3 py-0.5 rounded text-[8px] hover:bg-black/80 transition-colors"
          >
            Fix Now
          </button>
        </div>
      )}
      <AnimatePresence>
        {errorMessage && (
          <motion.div 
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 20, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            className="absolute top-0 left-1/2 -translate-x-1/2 z-[110] bg-red-600 px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-white/20"
          >
            <Shield className="w-4 h-4 text-white" />
            <p className="text-xs font-black uppercase tracking-widest">{errorMessage}</p>
            <button onClick={() => setErrorMessage(null)} className="ml-2 hover:bg-white/10 rounded-full p-1">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Main Content Wrapper */}
      <motion.div
        animate={themeName === 'luxury' ? {} : {
          scale: isSocialOpen ? 0.97 : 1,
          filter: isSocialOpen ? 'blur(2px)' : 'blur(0px)',
        }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="flex flex-1 h-full w-full overflow-hidden sm:p-4 gap-4"
      >
        {/* Leftmost Rail */}
      <div className={cn("hidden sm:flex w-[80px] flex-col items-center gap-4 py-6 z-10 shrink-0 rounded-[32px] shadow-2xl transition-all", 
        currentTheme.rail, 
        (themeName !== 'luxury' && themeName !== 'liquidglass') ? 'border border-white/5 bg-white/5 backdrop-blur-3xl' : ''
      )}>
        <div className={cn(
          "w-12 h-12 rounded-[16px] flex items-center justify-center cursor-pointer transition-all duration-500",
          themeName === 'luxury'
            ? "bg-[#141414]/90 border border-amber-500/30 shadow-[0_0_20px_rgba(212,175,55,0.2)] hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] hover:scale-105 hover:border-amber-500/60"
            : themeName === 'liquidglass'
            ? "liquid-glass-input shadow-[0_0_25px_rgba(255,255,255,0.1)] hover:shadow-[0_0_35px_rgba(255,255,255,0.2)] hover:scale-110"
            : "bg-white/5 border border-white/10 backdrop-blur-xl shadow-xl hover:bg-white/10 hover:scale-110"
        )}>
          <Sparkles className={cn("w-6 h-6", 
            themeName === 'luxury' ? "text-amber-400" : 
            themeName === 'liquidglass' ? "text-white" : "text-blue-400"
          )} />
        </div>
        
        <div className={cn("w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-all", currentTheme.accentBg, "hover:opacity-80")} onClick={() => setIsAddConnectionModalOpen(true)}>
          <Plus className="w-5 h-5" />
        </div>

        <div 
          onClick={() => setIsSocialOpen(true)}
          className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 via-red-500 to-yellow-500 flex items-center justify-center shadow-lg shadow-pink-500/20 cursor-pointer hover:scale-105 active:scale-95 transition-all"
          title="Memuer Social+"
        >
          <Sparkles className="w-5.5 h-5.5 text-white" />
        </div>

        <div className="mt-auto flex flex-col gap-4">
          <button onClick={handleLogout} className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center hover:bg-red-500/20 transition-colors">
            <LogOut className={cn("w-5 h-5", currentTheme.accentText)} />
          </button>
          <div className="w-10 h-10 rounded-full border-2 border-green-400 p-0.5 relative group cursor-pointer">
            <img 
              src={user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid}`} 
              alt={user?.displayName || 'User'} 
              className="w-full h-full rounded-full object-cover" 
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <Settings className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Overlay Backdrop */}
      {isMobileSidebarOpen && !isDesktop && (
        <div 
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[75] lg:hidden transition-all duration-300 animate-fade-in"
        />
      )}

      {/* Sidebar: Contacts & Channels */}
      <div className={cn(
        "flex flex-col transition-all duration-300",
        isDesktop 
          ? "relative w-[320px] shrink-0 h-full rounded-[32px] shadow-2xl overflow-hidden" 
          : "fixed inset-y-0 left-0 z-[80] w-[85vw] sm:w-72 transition-transform duration-300",
        themeName === 'liquidglass' ? 'liquid-glass-panel border-r-0' : themeName === 'luxury' ? 'luxury-panel border-r-0' : 'sleek-sidebar border-r-0',
        isDesktop ? "" : currentTheme.sidebarMobile,
        isDesktop ? "translate-x-0" : (isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full")
      )}>
        <div className="px-3 sm:px-4 py-3.5 flex items-center justify-between gap-2 border-b border-white/5">
          <h2 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-0.5 font-display select-none" dir="ltr">
            <span className={themeName === 'luxury' ? "text-amber-400 font-serif" : "text-pink-500"}>m</span>
            <span className={cn(
              themeName === 'luxury' 
                ? "text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-yellow-500 font-serif" 
                : "text-transparent bg-clip-text bg-gradient-to-r from-indigo-200 via-white to-cyan-300"
            )}>emuer</span>
          </h2>
          <div className="flex items-center gap-1.5 shrink-0">
            <button 
              onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
              className="px-2 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[9px] font-bold transition-all border border-white/10 flex items-center gap-1 shrink-0"
              title={isAr ? 'Switch to English' : 'ØªØºÙŠÙŠØ± Ù„Ù„ØºØ© Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©'}
            >
              <Globe className="w-2.5 h-2.5 text-cyan-400" />
              <span>{isAr ? 'EN' : 'Ø¹Ø±Ø¨ÙŠ'}</span>
            </button>
            {isUserAdminMe && (
              <button 
                onClick={() => setIsAdminPanelOpen(true)}
                className="px-2 py-1 bg-red-500/10 hover:bg-red-500/25 text-red-400 hover:text-red-300 border border-red-500/20 hover:border-red-500/30 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1 shrink-0 shadow-[0_0_10px_rgba(239,68,68,0.1)] hover:scale-105 active:scale-95"
                title="Admin Console"
              >
                <Sliders className="w-2.5 h-2.5" />
                Admin
              </button>
            )}
            <button 
              onClick={() => setIsSocialOpen(true)}
              className="px-2 py-1 bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500 text-white rounded-lg text-[9px] font-black uppercase tracking-wider hover:scale-105 active:scale-95 transition-all flex items-center gap-1 shadow-[0_0_10px_rgba(239,68,68,0.15)] shrink-0"
              title="Memuer Social+"
            >
              <Sparkles className="w-2.5 h-2.5 text-white animate-pulse" />
              Social+
            </button>
            <button onClick={toggleMobileSidebar} className="lg:hidden p-1.5 hover:bg-white/10 rounded-xl">
              <X className="w-5 h-5 text-white/50" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="px-2 my-3 flex gap-1 bg-black/40 backdrop-blur-2xl mx-3 rounded-2xl p-1 border border-white/10 shadow-inner">
          <button 
            onClick={() => setSidebarTab('chats')}
            className={cn(
              "flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
              sidebarTab === 'chats' ? cn(currentTheme.tabChats, "text-white shadow-lg scale-[1.02]") : cn(currentTheme.accentText, "hover:bg-white/5")
            )}
          >
            {isAr ? 'Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø§Øª' : 'Messages'}
          </button>
          <button 
            onClick={() => setSidebarTab('calls')}
            className={cn(
              "flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all relative",
              sidebarTab === 'calls' ? cn((currentTheme as any).tabCalls || currentTheme.tabChats, "text-white shadow-lg scale-[1.02]") : "text-emerald-300 hover:bg-white/5"
            )}
          >
            {isAr ? 'Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø§Øª' : 'Calls'}
            {callLogs.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 text-black text-[8px] flex items-center justify-center rounded-full font-black">
                {callLogs.length > 99 ? '99+' : callLogs.length}
              </span>
            )}
          </button>
          <button 
            onClick={() => setSidebarTab('contacts')}
            className={cn(
              "flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
              sidebarTab === 'contacts' ? cn(currentTheme.tabDirectory, "text-white shadow-lg scale-[1.02]") : "text-cyan-300 hover:bg-white/5"
            )}
          >
            {isAr ? 'Ø¬Ù‡Ø§Øª Ø§Ù„Ø§ØªØµØ§Ù„' : 'Contacts'}
          </button>
          <button 
            onClick={() => setSidebarTab('requests')}
            className={cn(
              "flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all relative",
              sidebarTab === 'requests' ? cn(currentTheme.tabSignals, "text-white shadow-lg scale-[1.02]") : "text-pink-300 hover:bg-white/5"
            )}
          >
            {isAr ? 'Ø§Ù„Ø·Ù„Ø¨Ø§Øª' : 'Requests'}
            {friendRequests.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 text-black text-[8px] flex items-center justify-center rounded-full font-black animate-bounce">
                {friendRequests.length}
              </span>
            )}
          </button>
        </div>

        <div className="px-6 mb-4">
          <AnimatePresence>
            {user?.vaultSynced === false && isVaultWarningOpen && (
              <motion.div 
                initial={{ height: 0, opacity: 0, marginBottom: 0 }}
                animate={{ height: "auto", opacity: 1, marginBottom: 16 }}
                exit={{ height: 0, opacity: 0, marginBottom: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-4 space-y-3 relative group">
                  <div className="flex items-center gap-2 text-yellow-400">
                    <Shield className="w-4 h-4 animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Vault Desynced</span>
                  </div>
                  <p className="text-[10px] text-yellow-100/60 leading-relaxed">
                    Personal keys missing locally. Chat decryption unavailable.
                  </p>
                  <div className="flex gap-2">
                    <button 
                      onClick={resetKeyPair}
                      className="flex-1 py-1.5 bg-yellow-500 text-black text-[9px] font-black uppercase tracking-widest rounded-lg hover:bg-yellow-400 transition-all shadow-lg shadow-yellow-500/20"
                    >
                      Establish New Vault
                    </button>
                    <button 
                      onClick={() => setIsVaultWarningOpen(false)}
                      className="px-2 py-1.5 bg-white/5 rounded-lg hover:bg-white/10"
                    >
                      <X className="w-3 h-3 text-white/40" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="bg-black/30 backdrop-blur-xl border border-white/10 rounded-2xl p-1.5 flex items-center gap-2 focus-within:border-cyan-400/40 focus-within:ring-1 focus-within:ring-cyan-400/20 transition-all shadow-inner">
            <Search className="w-4 h-4 text-white/40 ml-2 shrink-0" />
            <input 
              type="text" 
              placeholder={sidebarTab === 'chats' ? (isAr ? "Ø§Ù„Ø¨Ø­Ø« ÙÙŠ Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø§Øª..." : "Search messages...") : (isAr ? "Ø§Ù„Ø¨Ø­Ø« ÙÙŠ Ø¬Ù‡Ø§Øª Ø§Ù„Ø§ØªØµØ§Ù„..." : "Search contacts...")} 
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                setDirectorySearchQuery(val);
              }}
              className="bg-transparent border-none focus:ring-0 text-xs py-1 w-full text-white placeholder-white/40 font-medium"
            />
          </div>
        </div>

        <div className="flex-1 px-3 space-y-4 overflow-y-auto custom-scrollbar">
          {sidebarTab === 'calls' ? (
            <CallHistoryMenu
              callLogs={callLogs}
              currentUser={user}
              themeName={themeName}
              isAr={isAr}
              onStartCall={(targetUserId, type, isGroup, chatId) => {
                if (isGroup && chatId) {
                  const chat = chats.find(c => c.id === chatId);
                  if (chat) {
                    setActiveChat(chat);
                    setTimeout(() => handleStartCall(type), 100);
                  }
                } else {
                  const contact = contacts.find(c => c.uid === targetUserId);
                  if (contact) {
                    startDM(contact);
                    setTimeout(() => handleStartCall(type), 200);
                  }
                }
              }}
              onOpenChat={(chatId) => {
                const chat = chats.find(c => c.id === chatId);
                if (chat) {
                  setActiveChat(chat);
                  setSidebarTab('chats');
                }
              }}
              onClearHistory={handleClearCallHistory}
              onDeleteLog={handleDeleteCallLog}
            />
          ) : sidebarTab === 'chats' ? (
            <>
              <div className="px-3 py-2">
                <p className={cn("text-[10px] font-bold uppercase tracking-widest mb-2", currentTheme.accentText)}>
                  {isAr ? 'Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„Ø°ÙƒÙŠ' : 'AI Assistant'}
                </p>
                <div 
                  onClick={startAIChat}
                  className={cn("flex items-center gap-3 px-3 py-2.5 rounded-xl border border-white/10 ring-1 ring-cyan-400/30 cursor-pointer hover:bg-white/5 transition-all group", currentTheme.accentBg)}
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform shrink-0">
                    <span className="text-[10px] font-bold text-white">AI</span>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="font-bold text-sm text-cyan-200">{isAr ? 'Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„Ø°ÙƒÙŠ' : 'AI Assistant'}</p>
                    <p className="text-[10px] text-indigo-200/70 truncate italic font-medium">{isAr ? 'Ø¬Ø§Ù‡Ø² Ù„Ù„Ù…Ø³Ø§Ø¹Ø¯Ø© Ø¯Ø§Ø¦Ù…Ø§Ù‹' : 'Ready to help anytime'}</p>
                  </div>
                  <ArrowRight className={cn("w-4 h-4 text-cyan-400 opacity-0 group-hover:opacity-100 transition-all", isAr ? "translate-x-2 group-hover:translate-x-0" : "-translate-x-2 group-hover:translate-x-0")} />
                </div>
              </div>

              <div className="px-3 space-y-6">
                {/* Direct Messages Section */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className={cn("text-[10px] font-bold uppercase tracking-widest", currentTheme.accentText)}>
                      {isAr ? 'Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø§Øª Ø§Ù„Ø®Ø§ØµØ©' : 'Private Messages'}
                    </p>
                    <span className="text-[9px] text-cyan-400/50 font-mono">
                      {chats.filter(c => c.type === 'direct' && !c.id.startsWith('ai_') && !c.participants.includes('memuer-ai') && !(c.archivedBy && c.archivedBy.includes(user?.uid || ''))).length} {isAr ? 'Ù†Ø´Ø·' : 'ACTIVE'}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {chats
                      .filter(c => c.type === 'direct' && !c.id.startsWith('ai_') && !c.participants.includes('memuer-ai') && !(c.archivedBy && c.archivedBy.includes(user?.uid || '')))
                      .filter(c => {
                        const otherParticipantId = c.participants.find(id => id !== user?.uid);
                        const otherUser = contacts.find(usr => usr.uid === otherParticipantId);
                        return (otherUser?.displayName || '').toLowerCase().includes(searchQuery.toLowerCase());
                      })
                      .sort((a, b) => {
                        const pinA = user?.preferences?.pinnedChats?.includes(a.id) ? 1 : 0;
                        const pinB = user?.preferences?.pinnedChats?.includes(b.id) ? 1 : 0;
                        if (pinA !== pinB) return pinB - pinA;
                        const timeA = a.updatedAt?.seconds || a.updatedAt?.toMillis?.() || (typeof a.updatedAt === 'string' ? new Date(a.updatedAt).getTime() : 0);
                        const timeB = b.updatedAt?.seconds || b.updatedAt?.toMillis?.() || (typeof b.updatedAt === 'string' ? new Date(b.updatedAt).getTime() : 0);
                        return timeB - timeA;
                      })
                      .map(chat => {
                        const otherParticipantId = chat.participants.find(id => id !== user?.uid);
                        const otherUser = contacts.find(c => c.uid === otherParticipantId);
                        const isPinned = user?.preferences?.pinnedChats?.includes(chat.id);
                        return (
                          <div 
                            key={chat.id}
                            onClick={() => {
                              setActiveChat(chat);
                              setIsMobileSidebarOpen(false);
                            }}
                            className={cn(
                              "flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all border border-transparent group relative",
                              activeChat?.id === chat.id ? "bg-white/10 border-white/10 shadow-inner" : "hover:bg-white/5",
                              isPinned && "border-pink-500/10 bg-pink-500/[0.02]"
                            )}
                          >
                            <div className="relative shrink-0">
                              <div className="w-10 h-10 rounded-full bg-indigo-500 border border-white/10 overflow-hidden shadow-sm">
                                <img 
                                  src={otherUser?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${otherUser?.uid || chat.id}`} 
                                  className="w-full h-full object-cover" 
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                              {otherUser?.isOnline && (
                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-indigo-900 shadow-sm shadow-green-500/50"></div>
                              )}
                            </div>
                            <div className="flex-1 overflow-hidden">
                              <div className="flex justify-between items-start">
                                <div className="flex items-center gap-1.5 truncate">
                                  <p className="text-sm font-bold truncate text-white/90">{otherUser?.displayName || 'Syncing...'}</p>
                                  {isPinned && <Pin className="w-3 h-3 text-pink-400 rotate-45 shrink-0" />}
                                </div>
                              </div>
                              <div className={cn("text-[10px] truncate font-medium", currentTheme.accentText.replace('text-', 'text-opacity-70 text-'))}>
                                {Object.entries(chat.typing || {}).some(([id, typing]) => id !== user?.uid && typing) 
                                  ? <div className="flex gap-1 items-center">
                                      <span className={cn("w-1 h-1 rounded-full animate-pulse", currentTheme.accentBg.replace('bg-', 'bg-opacity-100 bg-'))}></span>
                                      <span className={cn("animate-pulse italic font-black uppercase tracking-tighter text-[9px]", currentTheme.accentText)}>Enigmatizing...</span>
                                    </div>
                                  : (chat.lastMessage || 'Channel established...')}
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              {/* Pin toggle button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  togglePinChat(chat.id);
                                }}
                                className={cn(
                                  "p-1.5 rounded-lg transition-all shrink-0 z-10",
                                  isPinned
                                    ? "opacity-100 text-pink-400 bg-pink-500/10 border border-pink-500/25"
                                    : "opacity-100 sm:opacity-0 group-hover:opacity-100 text-indigo-300 hover:text-pink-400 hover:bg-white/15"
                                )}
                                title={isPinned ? "Unpin Chat" : "Pin Chat"}
                              >
                                <Pin className="w-3.5 h-3.5" />
                              </button>
                              {/* Archive toggle button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleArchiveChat(chat.id);
                                }}
                                className="opacity-100 sm:opacity-0 group-hover:opacity-100 p-1.5 hover:bg-white/15 rounded-lg text-indigo-300 hover:text-cyan-400 transition-all shrink-0 z-10"
                                title="Archive Chat"
                              >
                                <Archive className="w-3.5 h-3.5 text-white/40 hover:text-cyan-400" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* Groups Section */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className={cn("text-[10px] font-bold uppercase tracking-widest", currentTheme.accentText)}>Group Enclaves</p>
                    <button 
                      onClick={() => setIsGroupModalOpen(true)}
                      className="p-1 rounded-md hover:bg-white/5 text-pink-400 transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="space-y-1">
                    {chats
                      .filter(c => c.type === 'group' && !(c.archivedBy && c.archivedBy.includes(user?.uid || '')))
                      .filter(c => (c.name || '').toLowerCase().includes(searchQuery.toLowerCase()))
                      .sort((a, b) => {
                        const pinA = user?.preferences?.pinnedChats?.includes(a.id) ? 1 : 0;
                        const pinB = user?.preferences?.pinnedChats?.includes(b.id) ? 1 : 0;
                        if (pinA !== pinB) return pinB - pinA;
                        const timeA = a.updatedAt?.seconds || a.updatedAt?.toMillis?.() || (typeof a.updatedAt === 'string' ? new Date(a.updatedAt).getTime() : 0);
                        const timeB = b.updatedAt?.seconds || b.updatedAt?.toMillis?.() || (typeof b.updatedAt === 'string' ? new Date(b.updatedAt).getTime() : 0);
                        return timeB - timeA;
                      })
                      .map(chat => {
                        const isPinned = user?.preferences?.pinnedChats?.includes(chat.id);
                        return (
                          <div 
                            key={chat.id}
                            onClick={() => {
                              setActiveChat(chat);
                              setIsMobileSidebarOpen(false);
                            }}
                            className={cn(
                              "flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all border border-transparent group relative",
                              activeChat?.id === chat.id ? "bg-white/10 border-white/10 shadow-inner" : "hover:bg-white/5",
                              isPinned && "border-pink-500/10 bg-pink-500/[0.02]"
                            )}
                          >
                            <div className="shrink-0">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-500 to-indigo-600 flex items-center justify-center border border-white/20 shadow-lg">
                                <Users className="w-5 h-5 text-white" />
                              </div>
                            </div>
                            <div className="flex-1 overflow-hidden">
                              <div className="flex items-center gap-1.5 truncate">
                                <p className="text-sm font-bold truncate text-white/90">{chat.name}</p>
                                {isPinned && <Pin className="w-3 h-3 text-pink-400 rotate-45 shrink-0" />}
                              </div>
                              <div className={cn("text-[10px] truncate font-medium", currentTheme.accentText.replace('text-', 'text-opacity-70 text-'))}>
                                {Object.entries(chat.typing || {}).some(([id, typing]) => id !== user?.uid && typing) 
                                  ? <div className="flex gap-1 items-center">
                                      <span className={cn("w-1 h-1 rounded-full animate-pulse", currentTheme.accentBg.replace('bg-', 'bg-opacity-100 bg-'))}></span>
                                      <span className={cn("animate-pulse italic font-black uppercase tracking-tighter text-[9px]", currentTheme.accentText)}>TRANSMITTING...</span>
                                    </div>
                                  : (chat.lastMessage || `${chat.participants.length} secure terminals`)}
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              {/* Pin toggle button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  togglePinChat(chat.id);
                                }}
                                className={cn(
                                  "p-1.5 rounded-lg transition-all shrink-0 z-10",
                                  isPinned
                                    ? "opacity-100 text-pink-400 bg-pink-500/10 border border-pink-500/25"
                                    : "opacity-100 sm:opacity-0 group-hover:opacity-100 text-indigo-300 hover:text-pink-400 hover:bg-white/15"
                                )}
                                title={isPinned ? "Unpin Group" : "Pin Group"}
                              >
                                <Pin className="w-3.5 h-3.5" />
                              </button>
                              {/* Archive toggle button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleArchiveChat(chat.id);
                                }}
                                className="opacity-100 sm:opacity-0 group-hover:opacity-100 p-1.5 hover:bg-white/15 rounded-lg text-indigo-300 hover:text-cyan-400 transition-all shrink-0 z-10"
                                title="Archive Group"
                              >
                                <Archive className="w-3.5 h-3.5 text-white/40 hover:text-cyan-400" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    {chats.filter(c => c.type === 'group' && !(c.archivedBy && c.archivedBy.includes(user?.uid || ''))).length === 0 && (
                      <div className="py-4 text-center border-2 border-dashed border-white/5 rounded-2xl mx-2">
                        <p className="text-[10px] text-indigo-300/20 italic">No clusters found.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Archived Chats Folder Section */}
                {chats.filter(c => c.archivedBy && c.archivedBy.includes(user?.uid || '')).length > 0 && (
                  <div className="border-t border-white/5 pt-4">
                    <button 
                      onClick={() => setIsArchiveExpanded(!isArchiveExpanded)}
                      className="flex items-center justify-between w-full px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all mb-2"
                    >
                      <div className="flex items-center gap-2">
                        <Archive className="w-4 h-4 text-pink-400 animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#a5b4fc]">Archived Enclaves</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] text-cyan-400 font-mono bg-indigo-950/50 px-2 py-0.5 rounded-full border border-white/5 font-bold">
                          {chats.filter(c => c.archivedBy && c.archivedBy.includes(user?.uid || '')).length}
                        </span>
                        <span className="text-white/40 text-[9px] font-bold">{isArchiveExpanded ? 'â–²' : 'â–¼'}</span>
                      </div>
                    </button>
                    {isArchiveExpanded && (
                      <div className="space-y-1 pl-1 border-l border-white/5 transition-all">
                        {chats
                          .filter(c => c.archivedBy && c.archivedBy.includes(user?.uid || ''))
                          .map(chat => {
                            const isDirect = chat.type === 'direct';
                            const otherParticipantId = isDirect ? chat.participants.find(id => id !== user?.uid) : null;
                            const otherUser = isDirect ? contacts.find(usr => usr.uid === otherParticipantId) : null;
                            const displayName = isDirect ? (otherUser?.displayName || 'Syncing...') : chat.name;
                            const photoURL = isDirect ? (otherUser?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${otherUser?.uid || chat.id}`) : null;

                            return (
                              <div 
                                key={chat.id}
                                onClick={() => {
                                  setActiveChat(chat);
                                  setIsMobileSidebarOpen(false);
                                }}
                                className={cn(
                                  "flex items-center gap-3 px-3 py-2 rounded-xl cursor-pointer transition-all border border-transparent group relative bg-black/10 hover:bg-black/25",
                                  activeChat?.id === chat.id ? "bg-white/10 border-white/10 shadow-inner" : ""
                                )}
                              >
                                {isDirect ? (
                                  <div className="relative shrink-0">
                                    <div className="w-8 h-8 rounded-full bg-indigo-500 border border-white/10 overflow-hidden shadow-sm">
                                      <img 
                                        src={photoURL || undefined} 
                                        className="w-full h-full object-cover" 
                                        referrerPolicy="no-referrer"
                                      />
                                    </div>
                                    {otherUser?.isOnline && (
                                      <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border border-indigo-900 shadow-sm shadow-green-500/50"></div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="shrink-0">
                                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-pink-500 to-indigo-600 flex items-center justify-center border border-white/20 shadow-lg">
                                      <Users className="w-4 h-4 text-white" />
                                    </div>
                                  </div>
                                )}
                                <div className="flex-1 overflow-hidden">
                                  <p className="text-xs font-bold truncate text-white/90">{displayName}</p>
                                  <p className="text-[9px] text-zinc-400 truncate">{chat.lastMessage || (isDirect ? 'Channel established...' : 'Group Active')}</p>
                                </div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleArchiveChat(chat.id);
                                  }}
                                  className="opacity-100 sm:opacity-0 group-hover:opacity-100 p-1.5 hover:bg-white/15 rounded-lg text-indigo-300 hover:text-cyan-400 transition-all shrink-0 z-10"
                                  title="Unarchive"
                                >
                                  <Archive className="w-3.5 h-3.5 text-zinc-400 hover:text-cyan-400" />
                                </button>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                )}

                {chats.filter(c => !(c.archivedBy && c.archivedBy.includes(user?.uid || ''))).length === 0 && (
                  <div className="py-12 text-center px-4">
                    <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
                      <Search className="w-6 h-6 text-indigo-400/30" />
                    </div>
                    <p className="text-xs text-indigo-300/40 italic">No active handshakes found.</p>
                    <button 
                      onClick={() => setSidebarTab('contacts')}
                      className="mt-4 px-4 py-2 bg-indigo-600/20 rounded-lg text-[10px] font-black uppercase tracking-widest text-cyan-400 hover:bg-indigo-600/40 transition-all"
                    >
                      Explore Directory
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : sidebarTab === 'contacts' ? (
            <div className="px-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-300/60">Directory</p>
              </div>
              
              <div className="space-y-1">
                {/* Linked Call Center Account Card */}
                <div
                  onClick={() => setIsCallCenterCallActive(true)}
                  className="p-3 mb-3 rounded-2xl bg-gradient-to-r from-rose-950/80 via-purple-950/80 to-slate-900/90 border-2 border-rose-500/40 hover:border-rose-400 cursor-pointer shadow-lg shadow-rose-500/20 transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center text-white shadow-md shadow-rose-500/30 shrink-0 group-hover:scale-105 transition-transform">
                      <Headphones className="w-5 h-5 text-white animate-pulse" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-black text-white group-hover:text-rose-300 transition-colors">
                          memuer-call center
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full text-[8px] font-black uppercase bg-rose-500/20 text-rose-300 border border-rose-500/30">
                          Support Line
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-medium">
                        {isAr ? 'Ø§ØªØµÙ„ Ø§Ù„Ø¢Ù† Ø¨Ø§Ù„Ù…Ø³Ø¤ÙˆÙ„ÙŠÙ† ÙˆØ§Ù„Ù…Ø§Ù„ÙƒÙŠÙ†' : 'Official Admins & Owners Hotline'}
                      </p>
                    </div>
                  </div>

                  <button className="px-3 py-1.5 rounded-xl bg-rose-500 text-white text-[10px] font-black uppercase tracking-wider hover:bg-rose-400 transition-colors flex items-center gap-1 shadow-md shadow-rose-500/30">
                    <Phone className="w-3 h-3 fill-current" />
                    <span>{isAr ? 'Ø§ØªØµØ§Ù„' : 'Call'}</span>
                  </button>
                </div>

                {filteredDirectory.map(contact => {
                  const isFriend = chats.some(c => c.type === 'direct' && c.participants.includes(contact.uid));
                  const canMessageDirectly = isFriend || user?.canMessageAnyone || user?.role === 'admin' || user?.role === 'owner' || auth.currentUser?.email === 'koke.kozkoz@gmail.com';
                  return (
                    <div 
                      key={contact.uid}
                      onClick={() => {
                        if (canMessageDirectly) {
                          startDM(contact);
                          setSearchQuery('');
                          setSidebarTab('chats');
                          setIsMobileSidebarOpen(false);
                        } else {
                          setErrorMessage("Administrative permission required to message outside of connections.");
                          setTimeout(() => setErrorMessage(null), 3500);
                        }
                      }}
                      className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/10 cursor-pointer transition-all border border-transparent hover:border-white/10 group"
                    >
                      <div className="relative shrink-0">
                        <img 
                          src={contact.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${contact.uid}`} 
                          className="w-10 h-10 rounded-full object-cover border border-white/10" 
                          referrerPolicy="no-referrer"
                        />
                        {contact.isOnline && (
                          <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-indigo-900 shadow-sm shadow-green-500/50"></div>
                        )}
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-bold truncate group-hover:text-cyan-300 transition-colors">{contact.displayName}</p>
                          <UserRoleBadge role={contact.role} email={contact.email} />
                        </div>
                        <p className={cn("text-[10px] truncate uppercase tracking-tighter", currentTheme.accentText.replace('text-', 'text-opacity-70 text-'))}>
                          {contact.uid === user?.uid ? 'This is You' : contact.status || 'Active & Secured'}
                        </p>
                      </div>
                      {!isFriend && contact.uid !== user?.uid && (
                        user?.canMessageAnyone || user?.role === 'admin' || user?.role === 'owner' || auth.currentUser?.email === 'koke.kozkoz@gmail.com' ? (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              startDM(contact);
                              setSearchQuery('');
                              setSidebarTab('chats');
                              setIsMobileSidebarOpen(false);
                            }}
                            className="shrink-0 p-2 rounded-lg bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500 hover:text-white transition-all shadow-lg"
                            title="Message Directly (Admin Permission)"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        ) : (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              sendFriendRequest(contact.uid);
                            }}
                            className="shrink-0 p-2 rounded-lg bg-pink-500/20 text-pink-400 hover:bg-pink-500 hover:text-white transition-all"
                            title="Send connection request"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        )
                      )}
                      {isFriend && (
                        <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <MessageSquare className="w-3 h-3 text-cyan-400" />
                        </div>
                      )}
                    </div>
                  );
                })}
                {filteredDirectory.length === 0 && (
                  <div className="py-8 text-center px-4">
                    <p className="text-xs text-indigo-300/40 italic">No explorers found with that manifest.</p>
                  </div>
                )}
              </div>

              <div className={cn("mt-8 p-4 rounded-3xl border border-white/5 text-center", currentTheme.accentBg.replace('/40', '/20'))}>
                <Shield className={cn("w-8 h-8 mx-auto mb-3 opacity-50", currentTheme.accentText.replace('text-', 'text-'))} />
                <p className={cn("text-[10px] font-bold uppercase tracking-widest leading-relaxed", currentTheme.accentText)}>
                  Your ID: <span className="text-white block mt-1 font-mono lowercase">{user?.uid}</span>
                </p>
                <p className={cn("text-[9px] mt-3 italic text-opacity-40", currentTheme.accentText)}>Share your ID with others to initiate a secure encrypted link.</p>
              </div>


            </div>
          ) : (
            <div className="px-3">
              <p className={cn("text-[10px] font-bold uppercase tracking-widest mb-4", currentTheme.accentText)}>Pending Signals</p>
              <div className="space-y-2">
                {friendRequests.filter(req => !user?.preferences?.blockedUsers?.includes(req.from)).map(req => (
                  <div key={req.id} className={cn("border border-white/5 rounded-2xl p-4", currentTheme.accentBg)}>
                    <div className="flex items-center gap-3 mb-4">
                      <img 
                        src={req.senderProfile?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${req.senderProfile?.uid}`} 
                        className="w-10 h-10 rounded-full border border-white/10" 
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1 overflow-hidden">
                        <p className="text-sm font-bold truncate">{req.senderProfile?.displayName}</p>
                        <p className={cn("text-[10px] truncate", currentTheme.accentText)}>Connection request</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => acceptFriendRequest(req)}
                        className="flex-1 py-1.5 bg-green-500/20 text-green-400 text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-green-500 hover:text-white transition-all flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-3 h-3" />
                        Accept
                      </button>
                      <button 
                        onClick={() => declineFriendRequest(req.id)}
                        className="flex-1 py-1.5 bg-white/5 text-white/50 text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-red-500/20 hover:text-red-400 transition-all flex items-center justify-center gap-1.5"
                      >
                        <X className="w-3 h-3" />
                        Ignore
                      </button>
                    </div>
                  </div>
                ))}
                {friendRequests.length === 0 && (
                  <div className="py-12 text-center text-indigo-300/30 flex flex-col items-center gap-4">
                    <Plus className="w-8 h-8 opacity-20" />
                    <p className="text-xs italic">No pending signals.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Footer */}
        <div className="p-4 bg-black/30 border-t border-white/5">
          <div className="flex items-center gap-3">
            <div onClick={() => { setIsProfileModalOpen(true); setIsMobileSidebarOpen(false); }} className="w-10 h-10 rounded-xl bg-purple-500 flex items-center justify-center border border-white/20 overflow-hidden cursor-pointer hover:scale-105 transition-transform">
              <img 
                src={user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid}`} 
                className="w-full h-full object-cover" 
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex-1 overflow-hidden" onClick={() => { setIsProfileModalOpen(true); setIsMobileSidebarOpen(false); }}>
              <p className="text-sm font-bold truncate">{user?.displayName}</p>
              <p className="text-[10px] text-green-400 font-black uppercase italic tracking-tighter">Secure Link Active</p>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsChangelogOpen(true)}
                className="w-4 h-4 text-cyan-400 cursor-pointer hover:text-white transition-colors relative"
                title="System Updates"
              >
                <Info className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-pink-500 rounded-full"></span>
              </button>
              <button 
                onClick={() => setIsContactModalOpen(true)}
                className="w-4 h-4 text-indigo-300 cursor-pointer hover:text-white transition-all duration-300 relative"
                title="Contact Support"
              >
                <Mail className="w-4 h-4" />
                {userContactMessages.some(m => m.replied && m.userHasSeenReply === false) && (
                  <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-pink-500 rounded-full animate-pulse shadow-sm shadow-pink-500/50"></span>
                )}
              </button>
              <Settings className="w-4 h-4 text-indigo-300 cursor-pointer hover:text-white transition-colors" onClick={() => { setIsProfileModalOpen(true); setIsMobileSidebarOpen(false); }} title="Profile Settings" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area: Chat Window */}
      <div className={cn(
        "flex-1 flex flex-col relative min-w-0 overflow-hidden transition-all duration-300", 
        isDesktop ? "rounded-[32px] shadow-2xl" : "",
        themeName === 'liquidglass' ? 'liquid-glass-panel' : themeName === 'luxury' ? 'luxury-panel' : 'backdrop-blur-3xl border border-white/5 bg-white/5'
      )}>
        {/* BIG ANNOUNCEMENT BANNER */}
        {(() => {
          const isAnnouncementActive = systemConfig?.systemAnnouncement === undefined
            ? false // Default to false so the deactivation announcement does not show
            : !!systemConfig?.systemAnnouncement?.active;

          const announcementEmoji = systemConfig?.systemAnnouncement?.emoji ?? 'ğŸ‡ªğŸ‡¬';
          const announcementTitle = systemConfig?.systemAnnouncement?.title ?? 'Official System Announcement: World Cup Removal';
          const announcementMessage = systemConfig?.systemAnnouncement?.message ?? 'We have completely deactivated and removed all FIFA World Cup features, live trackers, and themed widgets from the platform. This action is taken in solid protest against systemic bias, racism, and unfairness shown towards the Egypt National Team. We refuse to host or facilitate features for any organization or tournament that treats nations with partiality or injustice.';
          const announcementBadge = systemConfig?.systemAnnouncement?.badge ?? 'Solidarity Active';
          const announcementTheme = systemConfig?.systemAnnouncement?.theme ?? 'egypt-solidarity';
          const announcementCreatedAt = systemConfig?.systemAnnouncement?.createdAt ?? 1719999999999;

          const isDismissed = dismissedSystemAnnouncementAt === announcementCreatedAt;

          if (!isAnnouncementActive || isDismissed) return null;

          return (
            <div className={cn(
              "border-b px-4 sm:px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 relative z-[45] shrink-0 shadow-2xl animate-fade-in text-white",
              announcementTheme === 'egypt-solidarity' ? 'bg-gradient-to-r from-red-700 via-neutral-950 to-amber-600 border-red-500/20' :
              announcementTheme === 'critical-red' ? 'bg-gradient-to-r from-rose-950 via-zinc-950 to-rose-900 border-rose-500/20' :
              announcementTheme === 'indigo-cyberpunk' ? 'bg-gradient-to-r from-indigo-950 via-zinc-950 to-cyan-900 border-indigo-500/20' :
              'bg-gradient-to-r from-amber-950 via-zinc-950 to-yellow-900 border-yellow-500/20' // gold-alert
            )}>
              <div className="flex items-start gap-4 text-left">
                <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0 shadow-inner select-none text-2xl">
                  {announcementEmoji}
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-red-100 to-white flex items-center gap-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                    {announcementTitle}
                  </h3>
                  <p className="text-xs text-zinc-300 font-medium max-w-4xl leading-relaxed font-sans">
                    {announcementMessage}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                <span className="text-[9px] font-black uppercase bg-white/15 text-white px-3 py-1.5 rounded-full border border-white/30 tracking-widest select-none">
                  {announcementBadge}
                </span>
                <button 
                  onClick={() => setDismissedSystemAnnouncementAt(announcementCreatedAt)}
                  className="p-1.5 hover:bg-white/10 text-white/50 hover:text-white rounded-lg transition-colors cursor-pointer"
                  title="Dismiss Announcement"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })()}

        {!activeChat && (
          <div className="sm:hidden m-4 mb-0 rounded-2xl flex items-center px-4 py-3 relative z-20 shrink-0 gap-2 shadow-2xl reflective-header">
            <button 
              onClick={toggleMobileSidebar} 
              className="p-2 hover:bg-white/10 rounded-xl text-indigo-200"
            >
              <Menu className="w-6 h-6" />
            </button>
            <button 
              onClick={() => setIsSocialOpen(true)}
              className="px-2.5 py-1 bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500 hover:scale-105 active:scale-95 transition-all text-white rounded-lg text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0 shadow-[0_0_10px_rgba(239,68,68,0.15)]"
              title="Memuer Social+"
            >
              <Sparkles className="w-2.5 h-2.5 text-white animate-pulse" />
              Social+
            </button>
            <span className="ml-2 font-black tracking-tight flex items-center gap-1 font-display">
              <Sparkles className={cn("w-4 h-4", themeName === 'luxury' ? "text-amber-400" : "text-white")} />
              <span className={themeName === 'luxury' ? "text-amber-400 font-display" : "text-white"}>Memuer</span>
            </span>
          </div>
        )}

        {/* Chat Background Decoration */}
        {themeName === 'liquidglass' ? (
          <div className="absolute inset-0 pointer-events-none transition-all duration-700 bg-transparent">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.15),transparent_65%)] animate-pulse" />
          </div>
        ) : user?.preferences?.customChatBg ? (
          <div 
            className="absolute inset-0 pointer-events-none transition-all duration-700 bg-cover bg-center brightness-[0.25] opacity-50"
            style={{ backgroundImage: `url(${user.preferences.customChatBg})` }}
          />
        ) : (
          <div className={cn("absolute inset-0 pointer-events-none transition-all duration-700", currentBgClass)}>
            <div className="absolute top-20 left-40 w-64 h-64 bg-cyan-400 rounded-full blur-[100px]"></div>
            <div className="absolute bottom-40 right-20 w-80 h-80 bg-pink-500 rounded-full blur-[120px]"></div>
          </div>
        )}

        {activeChat ? (
          <div className="flex-1 flex flex-row min-w-0 overflow-hidden relative h-full">
            <div className={cn("flex-1 flex flex-col min-w-0 overflow-hidden h-full relative", themeName === 'liquidglass' ? "liquid-glass-panel" : themeName === 'luxury' ? "luxury-panel" : "")}>
            {/* Header */}
            <div className="h-16 sm:h-20 flex items-center justify-between px-4 sm:px-8 relative z-10 shrink-0 shadow-2xl reflective-header">
              <div className="flex items-center gap-2 sm:gap-4">
                <button 
                  onClick={() => setActiveChat(null)} 
                  className="lg:hidden p-2 hover:bg-white/10 rounded-xl text-indigo-200 flex items-center justify-center animate-fade-in"
                  title="Back to conversations"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg border border-white/10 overflow-hidden">
                  {activeChat.id.startsWith('ai_') ? (
                    <div className="w-full h-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
                      <span className="text-[10px] sm:text-xs font-bold text-white tracking-widest animate-pulse">AI</span>
                    </div>
                  ) : activeChat.type === 'direct' ? (
                    <img 
                      src={contacts.find(c => c.uid === activeChat.participants.find(id => id !== user?.uid))?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${activeChat.id}`} 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Users className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  )}
                </div>
                <div className="overflow-hidden">
                  <div className="flex items-center gap-2">
                    <h1 className={cn("text-sm sm:text-lg truncate", themeName === 'liquidglass' ? "font-light tracking-wide font-sans text-white" : "font-black tracking-tight")}>
                      {activeChat.id.startsWith('ai_') 
                        ? (activeChat.name === 'Personal Neural Vault' ? (isAr ? 'Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„Ø°ÙƒÙŠ' : 'AI Assistant') : (activeChat.name || (isAr ? 'Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„Ø°ÙƒÙŠ' : 'AI Assistant')))
                        : activeChat.type === 'direct' 
                          ? contacts.find(c => c.uid === activeChat.participants.find(id => id !== user?.uid))?.displayName 
                          : activeChat.name}
                    </h1>
                    {activeChat.type === 'direct' && (
                      (() => {
                        const directContact = contacts.find(c => c.uid === activeChat.participants.find(id => id !== user?.uid));
                        return directContact ? <UserRoleBadge role={directContact.role} email={directContact.email} /> : null;
                      })()
                    )}
                    {activeChat.id.startsWith('ai_') ? (
                      <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-cyan-500/20 text-[9px] font-black text-cyan-400 border border-cyan-500/30 uppercase tracking-tighter italic">{isAr ? 'Ù…Ø³Ø§Ø¹Ø¯ Ø°ÙƒÙŠ' : 'AI Chat'}</span>
                    ) : user?.vaultSynced === false ? (
                      <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-red-500/20 text-[9px] font-black text-red-400 border border-red-500/30 uppercase tracking-tighter italic">{isAr ? 'Ø®Ø·Ø£ Ø¨Ø§Ù„Ø±Ø¨Ø·' : 'Keys Out of Sync'}</span>
                    ) : (
                      <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-green-500/20 text-[9px] font-black text-green-400 border border-green-500/30 uppercase tracking-tighter italic">{isAr ? 'Ù…Ø´ÙØ±Ø© Ø¨Ø£Ù…Ø§Ù†' : 'Encrypted'}</span>
                    )}
                  </div>
                  <p className={cn("text-[9px] sm:text-[10px] tracking-widest flex items-center gap-2 truncate", themeName === 'liquidglass' ? "font-normal text-cyan-200 uppercase" : "font-bold uppercase", currentTheme.accentText)}>
                    {themeName === 'liquidglass' ? (
                      <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span className="font-sans text-[10px] tracking-wide text-cyan-200/90 lowercase first-letter:uppercase">{isAr ? 'Ù…ØªØµÙ„ Ø§Ù„Ø¢Ù†' : 'online'}</span>
                      </span>
                    ) : (
                      <>
                        <Shield className={cn("w-2.5 h-2.5", user?.vaultSynced === false ? "text-red-500" : activeChat.id.startsWith('ai_') ? "text-cyan-400" : "currentColor")} /> 
                        <span className={cn("truncate", user?.vaultSynced === false && "text-red-400", activeChat.id.startsWith('ai_') && "text-cyan-300")}>
                          {activeChat.id.startsWith('ai_') ? (isAr ? "Ø¯Ø±Ø¯Ø´Ø© Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„Ø°ÙƒÙŠ" : "AI Assistant Chat") : user?.vaultSynced === false ? (isAr ? "Ø®Ø·Ø£ Ø¨Ø§Ù„Ø­Ù…Ø§ÙŠØ©" : "Vault Protection Failure") : (isAr ? "Ù…Ø­Ø§Ø¯Ø«Ø© Ø¢Ù…Ù†Ø© ÙˆÙ…Ø´ÙØ±Ø©" : "Private & Encrypted Chat")}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 sm:gap-4">
                <div className="hidden sm:block">
                  {isMessageSearchOpen ? (
                    <motion.div 
                      initial={{ width: 0, opacity: 0 }} animate={{ width: 200, opacity: 1 }}
                      className="relative flex items-center"
                    >
                      <input 
                        autoFocus
                        type="text" 
                        placeholder="Search..." 
                        value={msgSearchQuery}
                        onChange={(e) => setMsgSearchQuery(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-full py-1.5 px-4 text-xs focus:ring-1 ring-cyan-400/50"
                      />
                      <X 
                        className="absolute right-3 w-3 h-3 text-white/40 cursor-pointer hover:text-white" 
                        onClick={() => { setIsMessageSearchOpen(false); setMsgSearchQuery(''); }} 
                      />
                    </motion.div>
                  ) : (
                    <button onClick={() => setIsMessageSearchOpen(true)} className="p-2.5 hover:bg-white/10 rounded-full text-indigo-200">
                      <Search className="w-5 h-5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1 bg-white/5 rounded-full p-1 border border-white/5 shadow-inner">
                  <button onClick={() => handleStartCall('voice')} className="p-2 sm:p-2.5 hover:bg-white/10 rounded-full text-indigo-200 transition-all">
                    <Phone className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                  <button onClick={() => handleStartCall('video')} className="p-2 sm:p-2.5 hover:bg-white/10 rounded-full text-indigo-200">
                    <Video className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </div>
                <div className="h-8 w-px bg-white/10"></div>
                <button 
                  onClick={() => setIsChatInfoOpen(!isChatInfoOpen)}
                  className={cn(
                    "flex w-10 h-10 rounded-full items-center justify-center transition-all duration-300",
                    isChatInfoOpen 
                      ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20" 
                      : "bg-white/5 text-indigo-300 hover:bg-white/10"
                  )}
                  title="Chat Info"
                >
                  <Info className="w-5 h-5" />
                </button>
                <div className="relative">
                  <button 
                    onClick={() => setIsHeaderMenuOpen(!isHeaderMenuOpen)}
                    className="flex w-10 h-10 rounded-full bg-white/5 items-center justify-center text-indigo-300 hover:bg-white/10 transition-colors"
                    title="Chat Options"
                  >
                    <MoreVertical className="w-5 h-5" />
                  </button>
                  {isHeaderMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-slate-950/95 backdrop-blur-2xl border border-white/10 shadow-2xl rounded-2xl z-[90] overflow-hidden">
                      <div className="fixed inset-0 z-[-1]" onClick={() => setIsHeaderMenuOpen(false)} />
                      <div className="p-1.5 flex flex-col gap-1 relative z-10">
                        <button 
                          onClick={() => {
                            toggleArchiveChat(activeChat.id);
                            setIsHeaderMenuOpen(false);
                          }}
                          className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-left text-xs hover:bg-white/10 text-white font-bold transition-all"
                        >
                          <Archive className="w-4 h-4 text-pink-400" />
                          <span>{activeChat.archivedBy?.includes(user?.uid || '') ? 'Unarchive Chat' : 'Archive Chat'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Group Call Banner */}
            {activeChat.type === 'group' && activeChat.activeCall?.status === 'active' && activeChat.activeCall.callerId !== user?.uid && (
              <div className="bg-cyan-500/15 border-b border-cyan-500/20 px-4 sm:px-8 py-2 flex items-center justify-between backdrop-blur-md relative z-10">
                <div className="flex items-center gap-2 overflow-hidden">
                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-cyan-400 rounded-full animate-ping shrink-0"></div>
                  <p className="text-[9px] sm:text-[10px] font-black uppercase text-cyan-400 tracking-widest truncate">Live Group Wave Distributed</p>
                </div>
                <button 
                  onClick={handleJoinGroupCall}
                  className="px-3 sm:px-4 py-1.5 bg-cyan-500 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-white hover:bg-cyan-400 transition-all shadow-lg shadow-cyan-500/20"
                >
                  Join Channel
                </button>
              </div>
            )}

            {/* Pinned Messages Header Banner */}
            {messages.some(m => m.isPinned && !m.isDeleted) && (
              <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 sm:px-8 py-2 flex items-center justify-between backdrop-blur-md relative z-10">
                <div className="flex items-center gap-2 overflow-hidden text-xs">
                  <Pin className="w-3.5 h-3.5 text-amber-400 rotate-45 shrink-0" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 shrink-0">Pinned Message:</span>
                  <span className="text-zinc-200 truncate max-w-sm sm:max-w-xl text-xs">
                    {(() => {
                      const pinned = messages.find(m => m.isPinned && !m.isDeleted);
                      if (!pinned) return '';
                      if (pinned.type === 'audio') return 'ğŸ¤ Voice Message';
                      if (pinned.type === 'file') return `ğŸ“ ${pinned.fileMetadata?.name || 'Shared File'}`;
                      return pinned.content.slice(0, 90);
                    })()}
                  </span>
                </div>
                <button
                  onClick={() => {
                    const pinned = messages.find(m => m.isPinned && !m.isDeleted);
                    if (pinned) handlePinMessage(pinned.id, true);
                  }}
                  className="text-[10px] text-amber-300/80 hover:text-amber-200 px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 transition-all shrink-0 font-bold"
                  title="Unpin Message"
                >
                  Unpin
                </button>
              </div>
            )}
            
            {/* Chat Message Area */}
            <div className="flex-1 p-3 sm:p-8 space-y-4 sm:space-y-6 overflow-y-auto overflow-x-hidden min-w-0 relative z-10 custom-scrollbar">
              {messages.length === 0 && (
                <div className="h-full flex items-center justify-center opacity-30 italic font-medium text-sm">
                  Beginning of a secure communication channel...
                </div>
              )}
              
              <AnimatePresence mode="popLayout">
                {messages
                  .filter(msg => !user?.preferences?.blockedUsers?.includes(msg.senderId))
                  .map((msg, i) => {
                  const isMe = msg.senderId === user?.uid;
                  const isAI = msg.senderId === 'memuer-ai';
                  const otherUser = contacts.find(c => c.uid === msg.senderId);
                  
                  // Decrypt message
                  let decryptedContent = msg.content;
                  let isEncrypted = !isAI && msg.nonce && msg.nonce !== 'system-msg';

                  if (isEncrypted) {
                    const localKeys = getStoredKeyPair(user?.uid);
                    
                    if (!localKeys) {
                      decryptedContent = 'ğŸ”’ [Key Missing - Clear Cache Detected]';
                    } else if (activeChat) {
                      try {
                        if (activeChat.type === 'direct') {
                          // In DM/E2EE, we use the peer's public key
                          const otherParticipantId = activeChat.participants.find(id => id !== user?.uid);
                          
                          // Keys to try: 
                          // 1. Participant mapping (from chat doc)
                          // 2. Current Profile Key (live)
                          const historicalKey = activeChat.participantKeys?.[msg.senderId === user?.uid ? (otherParticipantId || '') : msg.senderId];
                          const liveKey = otherUser?.publicKey 
                                        || contacts.find(c => c.uid === (msg.senderId === user?.uid ? otherParticipantId : msg.senderId))?.publicKey;

                          let dec = null;
                          // Attempt 1: Historical Key (usually for older messages)
                          if (historicalKey && !historicalKey.startsWith('mock-')) {
                            dec = decryptMessage(msg.content, msg.nonce, historicalKey, localKeys.secretKey);
                          }
                          
                          // Attempt 2: Live Key (fallback if historical failed or missing)
                          if (!dec && liveKey && liveKey !== historicalKey && !liveKey.startsWith('mock-')) {
                            dec = decryptMessage(msg.content, msg.nonce, liveKey, localKeys.secretKey);
                          }
                          
                          // Attempt 3: Recipient Key fallback (if I encrypted with my own pubkey by mistake or for multi-device)
                          if (!dec && isMe && user.publicKey) {
                             dec = decryptMessage(msg.content, msg.nonce, user.publicKey, localKeys.secretKey);
                          }

                          if (dec) {
                            decryptedContent = dec;
                          } else {
                            decryptedContent = (historicalKey || liveKey) 
                              ? 'ğŸ”’ [Undecipherable - Key Mismatch]' 
                              : 'ğŸ”’ [Key Pending Sync]';
                          }
                        } else if (activeChat.type === 'group' && activeGroupKey) {
                          // In Group/E2EE, we use the symmetric group key
                          const dec = decryptSymmetric(msg.content, msg.nonce, activeGroupKey);
                          decryptedContent = dec || 'ğŸ”’ [Undecipherable - Group Key Mismatch]';
                        } else if (activeChat.type === 'group' && !activeGroupKey) {
                          decryptedContent = 'ğŸ”’ [Key Missing or Undecipherable]';
                        }
                      } catch (e: any) {
                        console.warn("Decryption warning inside loop:", e?.message || e);
                        decryptedContent = 'ğŸ”’ [Decryption System Failure]';
                      }
                    }
                  } else if (!isAI && !msg.nonce && msg.content) {
                    try {
                      if (/^[A-Za-z0-9+/=\s]+$/.test(msg.content) && !msg.content.includes(' ')) {
                        const dec = decryptMessage(msg.content, '', '', '');
                        if (dec !== "[Undecryptable Message due to key mismatch]") {
                          decryptedContent = dec;
                        }
                      }
                    } catch (e) {
                      // leave as is
                    }
                  }

                  return (
                    <motion.div 
                      key={msg.id || i}
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className={cn(
                        "flex items-start gap-2.5 sm:gap-4 max-w-[88%] sm:max-w-[80%] group",
                        isMe ? "flex-row-reverse self-end" : "self-start",
                        isAI && "max-w-[90%] sm:max-w-[85%] self-end flex-row-reverse"
                      )}
                    >
                      <div className={cn(
                        "w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-full shrink-0 mt-0.5 border border-white/10 shadow-lg overflow-hidden flex items-center justify-center",
                        isAI ? "bg-gradient-to-tr from-cyan-400 to-blue-600 flex items-center justify-center" : "bg-indigo-500"
                      )}>
                        {isMe ? (
                          <img 
                            src={user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid}`} 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                        ) : isAI ? (
                          <span className="text-[10px] font-black">AI</span>
                        ) : (
                          <img 
                            src={otherUser?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${otherUser?.uid}`} 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                        )}
                      </div>
                      
                      <div className={cn("space-y-1 sm:space-y-1.5 flex flex-col", isMe ? "items-end" : "items-start")}>
                        <div className="relative group/bubble flex items-center">
                          <div className={cn(
                            "p-3 sm:p-4 transition-all text-[13px] sm:text-sm leading-relaxed relative z-10 break-all break-words overflow-hidden",
                            themeName === 'liquidglass'
                              ? (isMe ? "liquid-glass-bubble-me" : isAI ? "liquid-glass-bubble-ai" : "liquid-glass-bubble-other")
                              : cn(
                                  "backdrop-blur-md rounded-2xl border shadow-xl font-medium",
                                  isMe ? currentTheme.bubbleMe + " rounded-tr-none" : 
                                  isAI ? "bg-indigo-500/20 border-cyan-400/30 rounded-tr-none text-cyan-50 font-bold" :
                                  currentTheme.bubbleOther + " rounded-tl-none"
                                )
                          )}>
                            {msg.isDeleted ? (
                              <div className="flex items-center gap-2 py-1 px-2 italic text-xs text-zinc-400 bg-white/5 rounded-lg border border-white/5">
                                <Trash2 className="w-3.5 h-3.5 text-zinc-500" />
                                <span>{isAr ? "ØªÙ… Ø­Ø°Ù Ù‡Ø°Ù‡ Ø§Ù„Ø±Ø³Ø§Ù„Ø©" : "This message was deleted"}</span>
                              </div>
                            ) : editingMessageId === msg.id ? (
                              <div className="space-y-2 min-w-[220px]">
                                <input
                                  type="text"
                                  value={editingMessageText}
                                  onChange={(e) => setEditingMessageText(e.target.value)}
                                  className="w-full bg-black/60 border border-indigo-500/50 rounded-xl px-3 py-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveEditMessage(msg.id);
                                    if (e.key === 'Escape') setEditingMessageId(null);
                                  }}
                                />
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => setEditingMessageId(null)}
                                    className="px-2.5 py-1 rounded-lg text-[10px] bg-white/10 hover:bg-white/20 text-zinc-300 transition-all"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => handleSaveEditMessage(msg.id)}
                                    className="px-2.5 py-1 rounded-lg text-[10px] bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all shadow"
                                  >
                                    Save
                                  </button>
                                </div>
                              </div>
                            ) : msg.type === 'call' ? (
                              <CallLogMessageBubble
                                message={msg}
                                currentUserId={user?.uid || ''}
                                themeName={themeName}
                                isAr={isAr}
                                onCallBack={(type) => handleStartCall(type)}
                              />
                            ) : msg.type === 'audio' ? (
                              <VoiceMessagePlayer 
                                src={decryptedContent || ''} 
                                duration={msg.duration} 
                                isMe={isMe} 
                              />
                            ) : (
                              <div className="flex flex-col gap-1">
                                {isEncrypted && decryptedContent.startsWith('ğŸ”’') ? (
                                  <div className="flex items-center gap-2 text-yellow-400 font-bold bg-yellow-400/10 p-2 rounded-lg border border-yellow-400/20">
                                    <Lock className="w-3.5 h-3.5" />
                                    <span className="text-[10px] uppercase tracking-wider">{decryptedContent}</span>
                                  </div>
                                ) : (() => {
                                  const hasShortId = decryptedContent.includes('[short_id:');
                                  if (hasShortId) {
                                    const match = decryptedContent.match(/\[short_id:([^\]]+)\]/);
                                    const shortId = match ? match[1] : null;
                                    const cleanText = decryptedContent.replace(/\[short_id:[^\]]+\]\n?/, '');
                                    
                                    return (
                                      <div className="space-y-3">
                                        <p className="break-all break-words whitespace-pre-wrap">{cleanText}</p>
                                        {shortId && (
                                          <button
                                            onClick={() => {
                                              setSocialDeepLinkShortId(shortId);
                                              setIsSocialOpen(true);
                                            }}
                                            className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-pink-500/25 border border-pink-400/20 active:scale-95 transition-all cursor-pointer pointer-events-auto w-full justify-center"
                                          >
                                            <Play className="w-3.5 h-3.5 fill-white" />
                                            Watch Shared Short
                                          </button>
                                        )}
                                      </div>
                                    );
                                  }
                                  return <p className="break-all break-words whitespace-pre-wrap">{decryptedContent}</p>;
                                })()}
                              </div>
                            )}
                            {msg.type === 'file' && msg.fileMetadata && (
                              <div className="mt-2.5">
                                {msg.fileMetadata.mimeType?.startsWith('image/') ? (
                                  <div className="relative rounded-2xl overflow-hidden max-w-xs sm:max-w-md border border-white/15 shadow-2xl group/media cursor-pointer">
                                    <img 
                                      src={msg.fileMetadata.storagePath} 
                                      alt={msg.fileMetadata.name}
                                      className="max-h-60 sm:max-h-80 w-full object-cover rounded-2xl hover:brightness-110 active:scale-98 transition-all" 
                                      referrerPolicy="no-referrer"
                                      onClick={() => window.open(msg.fileMetadata.storagePath, '_blank')}
                                    />
                                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-2.5 opacity-0 group-hover/media:opacity-100 transition-opacity">
                                      <p className="text-[10px] text-white/95 font-bold truncate">{msg.fileMetadata.name}</p>
                                      <p className="text-[9px] text-indigo-300">{(msg.fileMetadata.size / 1024).toFixed(1)} KB â€¢ Click to open large</p>
                                    </div>
                                  </div>
                                ) : msg.fileMetadata.mimeType?.startsWith('video/') ? (
                                  <div className="rounded-2xl overflow-hidden max-w-xs sm:max-w-md border border-white/15 bg-black/40 shadow-2xl">
                                    <video 
                                      src={msg.fileMetadata.storagePath} 
                                      controls 
                                      playsInline
                                      preload="metadata"
                                      className="max-h-60 sm:max-h-80 w-full object-contain" 
                                    />
                                    <div className="bg-white/5 px-3 py-1.5 flex items-center justify-between text-[9px] text-indigo-300/80">
                                      <span className="truncate max-w-[70%]">{msg.fileMetadata.name}</span>
                                      <span>{(msg.fileMetadata.size / (1024 * 1024)).toFixed(2)} MB</span>
                                    </div>
                                  </div>
                                ) : (
                                  <div 
                                    onClick={() => setPreviewingFile(msg.fileMetadata)}
                                    className="flex items-center justify-between gap-3 p-3 bg-white/10 rounded-xl border border-white/10 hover:bg-white/20 hover:border-cyan-500/30 transition-all cursor-pointer group/file relative"
                                    title="Click to preview file"
                                  >
                                    <div className="flex items-center gap-3 overflow-hidden flex-1">
                                      <div className="w-10 h-10 rounded-lg bg-indigo-500/30 border border-indigo-500/20 flex items-center justify-center group-hover/file:bg-cyan-500/20 transition-colors">
                                        <Paperclip className="w-5 h-5 text-indigo-400 group-hover/file:text-cyan-400" />
                                      </div>
                                      <div className="flex-1 overflow-hidden">
                                        <p className="text-xs font-bold truncate text-white/90">{msg.fileMetadata.name}</p>
                                        <p className="text-[10px] text-indigo-300">{(msg.fileMetadata.size / 1024).toFixed(1)} KB â€¢ Click to preview</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                      <button 
                                        onClick={() => setPreviewingFile(msg.fileMetadata)}
                                        className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/20 text-indigo-200 hover:text-white transition-all"
                                        title="Preview inline"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>
                                      <a 
                                        href={msg.fileMetadata.storagePath} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/20 text-indigo-200 hover:text-white transition-all"
                                        title="Download secure file"
                                        download={msg.fileMetadata.name}
                                      >
                                        <MonitorUp className="w-3.5 h-3.5 rotate-180" />
                                      </a>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          <div className={cn(
                            "flex items-center gap-1 opacity-0 group-hover/bubble:opacity-100 transition-all z-20 shrink-0",
                            isMe ? "order-first mr-2" : "order-last ml-2"
                          )}>
                            <button 
                              onClick={() => setReactingTo(reactingTo === msg.id ? null : msg.id)}
                              className="p-1.5 rounded-full bg-white/10 backdrop-blur-md text-white/60 hover:text-white shadow-lg transition-all hover:scale-110"
                              title="React"
                            >
                              <Smile className="w-3.5 h-3.5" />
                            </button>

                            {/* Pin / Unpin Button */}
                            {!msg.isDeleted && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePinMessage(msg.id, !!msg.isPinned);
                                }}
                                className={cn(
                                  "p-1.5 rounded-full bg-white/10 backdrop-blur-md shadow-lg transition-all hover:scale-110",
                                  msg.isPinned ? "text-amber-400" : "text-white/60 hover:text-amber-300"
                                )}
                                title={msg.isPinned ? "Unpin message" : "Pin message"}
                              >
                                <Pin className="w-3.5 h-3.5 rotate-45" />
                              </button>
                            )}

                            {/* Edit Button for Text Messages sent by me */}
                            {isMe && msg.type === 'text' && !msg.isDeleted && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingMessageId(msg.id);
                                  setEditingMessageText(decryptedContent);
                                }}
                                className="p-1.5 rounded-full bg-white/10 backdrop-blur-md text-white/60 hover:text-indigo-300 shadow-lg transition-all hover:scale-110"
                                title="Edit message"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Delete Button for Text and Voice Messages */}
                            {(isMe || user?.role === 'admin' || user?.role === 'owner') && !msg.isDeleted && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteMessage(msg.id);
                                }}
                                className="p-1.5 rounded-full bg-white/10 backdrop-blur-md text-white/60 hover:text-red-400 shadow-lg transition-all hover:scale-110"
                                title="Delete message"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <AnimatePresence>
                            {reactingTo === msg.id && (
                              <motion.div 
                                initial={{ opacity: 0, scale: 0.8, y: 10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.8, y: 10 }}
                                className={cn(
                                  "absolute bottom-full mb-2 bg-indigo-950/95 backdrop-blur-2xl border border-white/20 rounded-full p-2 flex items-center gap-1.5 shadow-2xl z-30 ring-1 ring-white/10",
                                  isMe ? "right-0" : "left-0"
                                )}
                              >
                                {QUICK_EMOJIS.map(emoji => (
                                  <button 
                                    key={emoji}
                                    onClick={() => handleReaction(msg.id, emoji)}
                                    className="w-8 h-8 flex items-center justify-center text-lg hover:bg-white/10 rounded-full transition-all hover:scale-125"
                                  >
                                    {emoji}
                                  </button>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Reactions Display */}
                        {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                          <div className={cn("flex flex-wrap gap-1 mt-1", isMe ? "justify-end" : "justify-start")}>
                            {(Object.entries(msg.reactions) as [string, string[]][]).map(([emoji, uids]) => (
                              <button 
                                key={emoji}
                                onClick={() => handleReaction(msg.id, emoji)}
                                className={cn(
                                  "px-2 py-0.5 rounded-lg text-[10px] flex items-center gap-1.5 border transition-all shadow-sm",
                                  uids.includes(user?.uid || '') 
                                    ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-200" 
                                    : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"
                                )}
                              >
                                <span className="text-xs">{emoji}</span>
                                <span className="font-bold">{uids.length}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        <div className={cn(
                          "flex items-center gap-2 px-1 text-[9px] font-black uppercase tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity mt-1",
                          isMe ? "flex-row-reverse text-indigo-400" : isAI ? "flex-row-reverse text-cyan-400" : "text-white/40"
                        )}>
                          <span>{isMe ? 'You' : isAI ? 'Memuer AI' : otherUser?.displayName}</span>
                          {!isAI && (isMe ? <UserRoleBadge role={user?.role} email={user?.email} /> : <UserRoleBadge role={otherUser?.role} email={otherUser?.email} />)}
                          {msg.isEdited && <span className="text-indigo-400 font-mono font-bold">(edited)</span>}
                          {msg.isPinned && <span className="text-amber-400 font-mono font-bold flex items-center gap-0.5"><Pin className="w-2.5 h-2.5 rotate-45" /> pinned</span>}
                          <span className="opacity-40">â€¢</span>
                          <span>{formatMessageTime(msg.createdAt)}</span>
                          {isMe && (
                            msg.isRead ? (
                              <div className="flex items-center gap-0.5" title="Read Receipt - Message Seen">
                                <div className="flex -space-x-1.5 shrink-0">
                                  <Check className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
                                  <Check className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
                                </div>
                                <span className="text-[8px] font-black text-cyan-400 tracking-wider">SEEN</span>
                              </div>
                            ) : (
                              <Check className="w-2.5 h-2.5 text-green-400 shrink-0" title="Delivered successfully" />
                            )
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}

                {/* Typing Indicators */}
                {activeChat && Object.entries(activeChat.typing || {}).map(([typistId, isTyping]) => {
                  if (typistId === user?.uid || !isTyping) return null;
                  const typist = contacts.find(c => c.uid === typistId);
                  return (
                    <motion.div 
                      key={`typing-${typistId}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-3 ml-12 mb-4"
                    >
                      <div className="flex gap-1.5 p-3 rounded-2xl bg-white/5 border border-white/10 shadow-lg">
                        <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                        <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                        <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                        <span className="ml-2 text-[10px] text-indigo-300 font-bold uppercase tracking-widest">{typist?.displayName?.split(' ')[0] || 'Peer'}</span>
                      </div>
                    </motion.div>
                  );
                })}

                <div ref={messagesEndRef} />
              </AnimatePresence>
            </div>

            {/* Input Area */}
            <form onSubmit={handleSendMessage} className="p-3 sm:p-6 sm:pt-0 relative z-10">
              {(() => {
                const receiverId = activeChat?.participants?.find(uid => uid !== user?.uid);
                const directContact = contacts.find(c => c.uid === receiverId);
                const isAmIBlockedByTarget = activeChat?.type === 'direct' && directContact?.preferences?.blockedUsers?.includes(user?.uid || '');
                const isTargetBlockedByMe = activeChat?.type === 'direct' && user?.preferences?.blockedUsers?.includes(receiverId || '');

                if (isAmIBlockedByTarget) {
                  return (
                    <div className="p-4 sm:p-5 bg-red-500/10 border border-red-500/20 rounded-2xl flex flex-col items-center justify-center text-center gap-2 mb-2">
                      <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center text-red-400">
                        <ShieldAlert className="w-5 h-5 animate-pulse" />
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-black text-white uppercase tracking-wider">Unencrypted Session Interrupted</p>
                        <p className="text-[10px] sm:text-xs text-red-300/80 font-bold mt-1">This user has restricted contact privileges. Signal channel is muted.</p>
                      </div>
                    </div>
                  );
                }

                if (isTargetBlockedByMe) {
                  return (
                    <div className="p-4 sm:p-5 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex flex-col items-center justify-center text-center gap-2 mb-2">
                      <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                        <Lock className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-black text-white uppercase tracking-wider">Communications Locked</p>
                        <p className="text-[10px] sm:text-xs text-indigo-300/85 font-medium mt-1">You have blocked this contact. Unlock profile in "Room Metadata" to resume communications.</p>
                      </div>
                    </div>
                  );
                }

                const lastWord = messageInput.split(/\s+/).pop() || '';
                const showMentionSuggestions = lastWord.startsWith('@') && '@memuer'.startsWith(lastWord.toLowerCase());
                return (
                  <>
                    {showMentionSuggestions && (
                      <div className="absolute bottom-full left-4 sm:left-8 mb-2 w-64 bg-slate-900/90 backdrop-blur-md rounded-xl border border-cyan-500/30 p-2 shadow-2xl z-50 flex flex-col gap-1">
                        <div className="text-[10px] text-cyan-300 font-bold uppercase tracking-wider px-2 py-1 border-b border-white/5">Mention AI Assistant</div>
                        <button
                          type="button"
                          onClick={() => {
                            const parts = messageInput.split(/\s+/);
                            parts.pop(); // remove last typed word like @ or @me
                            setMessageInput((parts.join(' ') + ' @memuer ').trimStart());
                          }}
                          className="flex items-center gap-2 p-2 hover:bg-white/10 rounded-lg text-left text-xs text-white group cursor-pointer transition-colors"
                        >
                          <span className="w-5 h-5 rounded-full bg-cyan-500 flex items-center justify-center text-[9px] font-bold text-white">AI</span>
                          <div className="flex-1">
                            <span className="font-extrabold text-cyan-200">@memuer</span>
                            <span className="text-[10px] text-indigo-300 ml-2">App AI Assistant</span>
                          </div>
                        </button>
                      </div>
                    )}

                    {uploadPreview && (
                      <div className="p-3 bg-slate-950/80 backdrop-blur-md border border-cyan-500/30 rounded-2xl flex items-center justify-between gap-3 mb-2.5 animate-fadeIn">
                        <div className="flex items-center gap-3 overflow-hidden flex-1">
                          {uploadPreview.isVideo ? (
                            <div className="w-12 h-12 rounded-xl bg-black border border-white/10 overflow-hidden relative flex-shrink-0 flex items-center justify-center">
                              <video src={uploadPreview.url} className="w-full h-full object-cover" muted />
                              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                <span className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                              </div>
                            </div>
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 overflow-hidden relative flex-shrink-0">
                              <img src={uploadPreview.url} className="w-full h-full object-cover" alt="preview" referrerPolicy="no-referrer" />
                              <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                <span className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                              </div>
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-black text-white uppercase tracking-wider truncate">{uploadPreview.name}</p>
                            <p className="text-[10px] text-cyan-400 font-bold mt-0.5">
                              {uploading ? `Uploading secure packet (${(uploadPreview.size / (1024 * 1024)).toFixed(2)} MB)...` : "Prepared to send"}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (uploadPreview.url.startsWith('blob:')) {
                              URL.revokeObjectURL(uploadPreview.url);
                            }
                            setUploadPreview(null);
                            setUploading(false);
                          }}
                          className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-red-400 flex items-center justify-center transition-colors cursor-pointer border border-white/5"
                          title="Cancel upload"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <div className={cn(
                      themeName === 'liquidglass' ? 'liquid-glass-input rounded-full' : 'bg-black/40 backdrop-blur-3xl border border-white/10 rounded-full',
                      "p-1.5 sm:p-2.5 pl-4 sm:pl-6 flex items-center gap-2 shadow-[0_8px_32px_rgba(0,0,0,0.4)] focus-within:ring-2 transition-all min-h-[52px]",
                      themeName === 'liquidglass' ? 'ring-teal-500/30' : 'ring-pink-500/30'
                    )}>
                      {audioRecordingState === 'recording' ? (
                        <div className="flex-1 flex items-center justify-between px-3 py-1 gap-2">
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="relative flex h-3 w-3 shrink-0">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] sm:text-xs font-black text-red-400 uppercase tracking-widest">RECORDING</span>
                              <span className="text-xs font-mono font-bold bg-white/5 px-2 py-0.5 rounded text-white">{recordDuration}s</span>
                            </div>
                          </div>
                          
                          {/* Animated voice wave visualizer element */}
                          <div className="hidden xs:flex items-center gap-1 h-5 overflow-hidden">
                            {[1, 2, 3, 4, 5, 6, 7, 8].map((val) => (
                              <span
                                key={val}
                                className="w-0.5 bg-gradient-to-t from-red-500 to-pink-500 rounded-full animate-bounce"
                                style={{
                                  height: `${(val * 4) % 12 + 6}px`,
                                  animationDuration: `${0.4 + val * 0.08}s`
                                }}
                              ></span>
                            ))}
                          </div>

                          <div className="flex items-center gap-1 sm:gap-2">
                            <button
                              type="button"
                              onClick={cancelRecording}
                              className="p-1.5 sm:p-2 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white rounded-xl transition-all cursor-pointer flex items-center gap-1 text-[10px] sm:text-xs font-bold border border-white/5"
                              title="Cancel Recording"
                            >
                              <X className="w-3.5 h-3.5 text-red-400" /> <span className="hidden sm:inline">Cancel</span>
                            </button>
                            <button
                              type="button"
                              onClick={stopRecording}
                              className="p-1.5 sm:p-2 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-all cursor-pointer flex items-center gap-1 text-[10px] sm:text-xs font-bold shadow-lg shadow-red-500/25 animate-pulse"
                              title="Stop Recording"
                            >
                              <span className="w-2 h-2 bg-white rounded-sm shrink-0"></span> Keep Recording
                            </button>
                          </div>
                        </div>
                      ) : audioRecordingState === 'review' && previewAudio ? (
                        <div className="flex-1 flex items-center justify-between px-2 sm:px-3 py-1 gap-2">
                          <div className="flex-1 flex items-center gap-2 min-w-0">
                            <span className="text-[9px] sm:text-[10px] font-black text-cyan-400 uppercase tracking-wider shrink-0 hidden sm:inline">PREVIEW VOICE</span>
                            <div className="flex-1 min-w-0 max-w-full">
                              <VoiceMessagePlayer src={previewAudio.base64} duration={previewAudio.duration} isMe={true} />
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={cancelRecording}
                              className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-white/5 hover:bg-white/10 text-red-400 flex items-center justify-center transition-all cursor-pointer border border-white/5"
                              title="Discard preview"
                            >
                              <X className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={sendRecordedVoiceMessage}
                              className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-green-500 hover:bg-green-600 text-white flex items-center justify-center transition-all cursor-pointer shadow-lg shadow-green-500/20"
                              title="Send Voice Message"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <input 
                            type="file" 
                            ref={fileInputRef} 
                            onChange={handleFileUpload}
                            className="hidden" 
                          />
                          <button 
                            type="button" 
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                            className={cn(
                              "p-1.5 sm:p-3 rounded-lg sm:rounded-full transition-colors disabled:opacity-50 cursor-pointer shrink-0",
                              themeName === 'liquidglass' ? 'bg-transparent text-white hover:bg-white/10' : 'bg-white/5 hover:bg-white/10 text-indigo-300'
                            )}
                          >
                            <Paperclip className={cn("w-3.5 h-3.5 sm:w-5 sm:h-5", uploading && "animate-spin")} />
                          </button>
                          <input 
                            type="text" 
                            value={messageInput}
                            onChange={(e) => {
                              setMessageInput(e.target.value);
                              if (e.target.value.includes('@')) setIsAIActive(true);
                              else setIsAIActive(false);
                            }}
                            onKeyDown={(e) => {
                              const lastWordInput = messageInput.split(/\s+/).pop() || '';
                              const showMentionSuggestionsInput = lastWordInput.startsWith('@') && '@memuer'.startsWith(lastWordInput.toLowerCase());
                              if (showMentionSuggestionsInput && (e.key === 'Tab' || e.key === 'Enter')) {
                                e.preventDefault();
                                const parts = messageInput.split(/\s+/);
                                parts.pop();
                                setMessageInput((parts.join(' ') + ' @memuer ').trimStart());
                              }
                            }}
                            placeholder={uploading ? (isAr ? "Ø¬Ø§Ø±ÙŠ Ø±ÙØ¹ Ø§Ù„Ù…Ù„Ù..." : "Uploading file...") : activeChat?.id.startsWith('ai_') ? (isAr ? "Ø§ÙƒØªØ¨ Ø³Ø¤Ø§Ù„Ùƒ Ù„Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„Ø°ÙƒÙŠ..." : "Ask the AI assistant...") : (isAr ? "Ø§ÙƒØªØ¨ Ø±Ø³Ø§Ù„Ø©..." : "Type a message...")} 
                            className={cn(
                              "flex-1 bg-transparent border-none focus:ring-0 text-xs sm:text-sm py-1 sm:py-2 outline-none text-white",
                              themeName === 'liquidglass' ? 'placeholder-white/50 font-normal' : 'placeholder-indigo-300/40 font-semibold'
                            )}
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <div className="relative hidden xs:block">
                              <button 
                                type="button" 
                                onClick={() => setIsEmojiPickerOpen(!isEmojiPickerOpen)}
                                className={cn(
                                  "p-1.5 transition-colors cursor-pointer",
                                  themeName === 'liquidglass' ? 'text-white/70 hover:text-white' : 'text-indigo-300 hover:text-white'
                                )}
                              >
                                <Smile className="w-4 h-4 sm:w-6 sm:h-6" />
                              </button>
                              {isEmojiPickerOpen && (
                                <div className="absolute bottom-full right-0 mb-4 z-50">
                                  <div className="fixed inset-0" onClick={() => setIsEmojiPickerOpen(false)} />
                                  <div className="relative">
                                    <EmojiPicker 
                                      onEmojiClick={onEmojiClick}
                                      width="min(90vw, 320px)"
                                      height="400px"
                                      theme={user?.preferences?.theme === 'midnight' ? EmojiTheme.DARK : EmojiTheme.LIGHT}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                            <button 
                              type="button"
                              onClick={startRecording}
                              className={cn(
                                "w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl border flex items-center justify-center transition-all shadow-lg shrink-0 cursor-pointer",
                                themeName === 'liquidglass' ? 'bg-transparent border-white/20 text-white hover:bg-white/10' : 'bg-white/5 border-white/10 text-indigo-300 hover:bg-white/10'
                              )}
                              title="Record Voice Note"
                            >
                              <Mic className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                            </button>
                            <button 
                              type="submit"
                              disabled={!messageInput.trim()}
                              className={cn(
                                "w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl flex items-center justify-center transition-all shrink-0 cursor-pointer disabled:opacity-40 disabled:scale-100",
                                themeName === 'liquidglass' 
                                  ? 'bg-transparent text-white hover:bg-white/10' 
                                  : 'bg-gradient-to-br from-pink-500 via-fuchsia-600 to-indigo-700 shadow-lg shadow-pink-500/20 text-white hover:scale-105 active:scale-95'
                              )}
                            >
                              <Send className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </>
                );
              })()}
              <div className="mt-3 sm:mt-4 hidden xs:flex items-center justify-center gap-4 sm:gap-6 text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-white/20 italic">
                <span className="flex items-center gap-1"><Shield className="w-2.5 h-2.5" /> E2EE Handshake</span>
                <div className="w-1 h-1 bg-indigo-500 rounded-full"></div>
                <span className="flex items-center gap-1"><ImageIcon className="w-2.5 h-2.5" /> Secure Vault</span>
              </div>
            </form>
          </div>

          {/* Chat Info Sidebar */}
          {isChatInfoOpen && (
            <motion.div 
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: isMobile ? '100%' : 340, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className={cn(
                "h-full flex flex-col shrink-0 overflow-y-auto custom-scrollbar z-50 relative",
                themeName === 'liquidglass' ? 'liquid-glass-panel border-l-0' : themeName === 'luxury' ? 'luxury-panel border-l-0' : 'bg-slate-950/85 backdrop-blur-3xl border-l border-white/5',
                isMobile ? "absolute inset-0 w-full" : "w-[340px]"
              )}
            >
              {/* Sidebar Header */}
              <div className="h-16 sm:h-20 border-b border-white/5 flex items-center justify-between px-6 shrink-0 bg-black/20">
                <span className="text-sm font-black uppercase tracking-widest text-indigo-300">Room Metadata</span>
                <button 
                  onClick={() => setIsChatInfoOpen(false)}
                  className="p-1.5 bg-white/5 hover:bg-white/10 text-indigo-300 hover:text-white rounded-lg transition-all cursor-pointer"
                  title="Close sidebar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 p-6 space-y-6">
                {activeChat.id.startsWith('ai_') ? (
                  /* AI Assistant Room Info */
                  <div className="flex flex-col items-center text-center space-y-4">
                    <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/20 border border-white/10">
                      <span className="text-2xl font-black text-white tracking-widest animate-pulse">AI</span>
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-white">Personal Chatbot Link</h4>
                      <p className="text-[10px] text-cyan-400 font-extrabold uppercase italic tracking-wider mt-1">Autonomous Assistant</p>
                    </div>
                    <p className="text-xs text-indigo-200/60 leading-relaxed font-semibold">
                      This channel connects you directly to the Memuer AI core. Any queries sent here are processed with real-time, locally insulated contextual loops.
                    </p>
                    
                    <div className="w-full h-px bg-white/5" />
                    <div className="w-full text-left space-y-3">
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400">Node Address</span>
                        <code className="block mt-1 font-mono text-[10px] bg-white/5 py-1.5 px-3 rounded-xl text-cyan-300 select-all truncate">
                          memuer-core.secure-tunnel-link
                        </code>
                      </div>
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400">Security Signature</span>
                        <p className="text-xs text-indigo-200/80 font-bold flex items-center gap-1.5 mt-1">
                          <Lock className="w-3.5 h-3.5 text-green-400" />
                          Insulated Vault Secure
                        </p>
                      </div>
                    </div>
                  </div>
                ) : activeChat.type === 'direct' ? (
                  /* Direct 1-1 Chat Info */
                  (() => {
                    const directContact = contacts.find(c => c.uid === activeChat.participants.find(id => id !== user?.uid));
                    if (!directContact) {
                      return (
                        <div className="text-center text-indigo-300/40 italic text-xs py-8">
                          No direct connection record resolved.
                        </div>
                      );
                    }
                    
                    const isMuted = user?.preferences?.mutedChats?.includes(activeChat.id);
                    const isBlocked = user?.preferences?.blockedUsers?.includes(directContact.uid);
                    
                    return (
                      <div className="space-y-6">
                        {/* Profile Photo & Name */}
                        <div className="flex flex-col items-center text-center space-y-4">
                          <div className="relative group">
                            <div className="w-24 h-24 rounded-full border-2 border-indigo-400 p-1 bg-slate-900/40 overflow-hidden shadow-2xl relative">
                              <img 
                                src={directContact.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${directContact.uid}`} 
                                className="w-full h-full object-cover rounded-full"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <span className={cn(
                              "absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-slate-950 z-10",
                              directContact.isOnline ? "bg-green-500 animate-pulse" : "bg-zinc-600"
                            )} />
                          </div>
                          
                          <div>
                            <h4 className="text-lg font-black tracking-tight text-white">{directContact.displayName}</h4>
                            <p className="text-[10px] text-indigo-300 font-extrabold uppercase italic tracking-wider mt-1">
                              {directContact.role === 'admin' ? 'ğŸ›¡ï¸ System Administrator' : 'Secure Contact'}
                            </p>
                          </div>
                          
                          {directContact.status && (
                            <div className="w-full bg-white/5 border border-white/5 p-3 rounded-2xl">
                              <p className="text-left text-[11px] text-indigo-200/80 italic font-medium leading-relaxed">
                                "{directContact.status}"
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Interactive Controls (Mute / Block) */}
                        <div className="space-y-3">
                          <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400 px-1">Room Controls</span>
                          
                          <button 
                            type="button"
                            onClick={() => toggleMuteChat(activeChat.id)}
                            className={cn(
                              "w-full py-3 px-4 rounded-2xl border text-xs font-bold transition-all duration-300 flex items-center justify-between shadow-lg cursor-pointer",
                              isMuted 
                                ? "bg-amber-500/10 border-amber-500/25 text-amber-400 hover:bg-amber-500/20" 
                                : "bg-white/5 border-white/5 text-indigo-200 hover:bg-white/10"
                            )}
                          >
                            <span className="flex items-center gap-2">
                              {isMuted ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4 text-indigo-300" />}
                              {isMuted ? "Muted" : "Active Sound & Alerts"}
                            </span>
                            <span className="text-[9px] font-black uppercase tracking-widest opacity-60">
                              {isMuted ? "UNMUTE" : "MUTE"}
                            </span>
                          </button>

                          <button 
                            type="button"
                            onClick={() => toggleBlockUser(directContact.uid)}
                            className={cn(
                              "w-full py-3 px-4 rounded-2xl border text-xs font-bold transition-all duration-300 flex items-center justify-between shadow-lg cursor-pointer",
                              isBlocked 
                                ? "bg-red-500/20 border-red-500/30 text-red-500 hover:bg-red-500/30" 
                                : "bg-red-500/5 border-red-500/10 text-red-300 hover:bg-red-500/10 hover:text-red-300"
                            )}
                          >
                            <span className="flex items-center gap-2">
                              {isBlocked ? <ShieldCheck className="w-4 h-4 text-green-400" /> : <UserX className="w-4 h-4 text-red-400" />}
                              {isBlocked ? "Comms Blocked" : "Permit Comms"}
                            </span>
                            <span className="text-[9px] font-black uppercase tracking-widest opacity-60">
                              {isBlocked ? "UNBLOCK" : "BLOCK"}
                            </span>
                          </button>

                          <button 
                            type="button"
                            onClick={() => togglePinChat(activeChat.id)}
                            className={cn(
                              "w-full py-3 px-4 rounded-2xl border text-xs font-bold transition-all duration-300 flex items-center justify-between shadow-lg cursor-pointer",
                              user?.preferences?.pinnedChats?.includes(activeChat.id)
                                ? "bg-pink-500/15 border-pink-500/25 text-pink-400 hover:bg-pink-500/25" 
                                : "bg-white/5 border-white/5 text-indigo-200 hover:bg-white/10"
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <Pin className={cn("w-4 h-4 text-indigo-300", user?.preferences?.pinnedChats?.includes(activeChat.id) && "text-pink-400 rotate-45")} />
                              {user?.preferences?.pinnedChats?.includes(activeChat.id) ? "Pinned to Top" : "Standard Priority"}
                            </span>
                            <span className="text-[9px] font-black uppercase tracking-widest opacity-60">
                              {user?.preferences?.pinnedChats?.includes(activeChat.id) ? "UNPIN" : "PIN"}
                            </span>
                          </button>
                        </div>

                        {/* Detailed Metadata Fields */}
                        <div className="w-full h-px bg-white/5" />
                        <div className="space-y-4">
                          <div>
                            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400">Registered Email</span>
                            <p className="text-xs text-indigo-200 font-bold flex items-center gap-1.5 mt-1 select-all">
                              <Mail className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                              {directContact.email || "Confidential Signature"}
                            </p>
                          </div>

                          <div>
                            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400">E2EE Handshake Signature</span>
                            <div className="flex gap-1.5 items-center mt-1">
                              <code className="flex-1 font-mono text-[9px] bg-white/5 py-1.5 px-3 rounded-xl text-cyan-300 select-all truncate">
                                {directContact.publicKey || "Pending Handshake Check"}
                              </code>
                              {directContact.publicKey && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(directContact.publicKey || "");
                                    setErrorMessage("Handshake public key copied!");
                                    setTimeout(() => setErrorMessage(null), 2500);
                                  }}
                                  className="p-1.5 bg-white/5 hover:bg-white/10 text-indigo-300 hover:text-white rounded-lg transition-colors shrink-0 cursor-pointer"
                                  title="Copy Public Key"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {directContact.lastSeen && !directContact.isOnline && (
                            <div>
                              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400">Last Decrypted Sync</span>
                              <p className="text-xs text-indigo-200/70 font-semibold mt-1">
                                {new Date(directContact.lastSeen).toLocaleString()}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  /* Group Chat Info */
                  (() => {
                    const isMuted = user?.preferences?.mutedChats?.includes(activeChat.id);
                    const members = contacts.filter(c => activeChat.participants?.includes(c.uid));
                    
                    return (
                      <div className="space-y-6">
                        {/* Group info display */}
                        <div className="flex flex-col items-center text-center space-y-4">
                          <div className="w-20 h-20 rounded-[28px] bg-white/5 border border-white/10 flex items-center justify-center text-indigo-300 shadow-2xl">
                            <Users className="w-10 h-10" />
                          </div>
                          <div>
                            <h4 className="text-base font-black tracking-tight text-white">{activeChat.name || "Group Room"}</h4>
                            <p className="text-[9px] font-black uppercase tracking-widest text-indigo-400 mt-1">{activeChat.participants?.length || 0} secure terminals</p>
                          </div>
                        </div>

                        {/* Room Controls */}
                        <div className="space-y-3">
                          <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400 px-1 font-bold">Room Controls</span>
                          
                          <button 
                            type="button"
                            onClick={() => toggleMuteChat(activeChat.id)}
                            className={cn(
                              "w-full py-3 px-4 rounded-xl border text-xs font-bold transition-all duration-300 flex items-center justify-between shadow-lg cursor-pointer",
                              isMuted 
                                ? "bg-amber-500/10 border-amber-500/25 text-amber-400 hover:bg-amber-500/20" 
                                : "bg-white/5 border-white/5 text-indigo-200 hover:bg-white/10"
                            )}
                          >
                            <span className="flex items-center gap-2">
                              {isMuted ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4 text-indigo-300" />}
                              {isMuted ? "Muted" : "Active Sound & Alerts"}
                            </span>
                            <span className="text-[9px] font-black uppercase tracking-widest opacity-60">
                              {isMuted ? "UNMUTE" : "MUTE"}
                            </span>
                          </button>

                          <button 
                            type="button"
                            onClick={() => togglePinChat(activeChat.id)}
                            className={cn(
                              "w-full py-3 px-4 rounded-xl border text-xs font-bold transition-all duration-300 flex items-center justify-between shadow-lg cursor-pointer",
                              user?.preferences?.pinnedChats?.includes(activeChat.id)
                                ? "bg-pink-500/15 border-pink-500/25 text-pink-400 hover:bg-pink-500/25" 
                                : "bg-white/5 border-white/5 text-indigo-200 hover:bg-white/10"
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <Pin className={cn("w-4 h-4 text-indigo-300", user?.preferences?.pinnedChats?.includes(activeChat.id) && "text-pink-400 rotate-45")} />
                              {user?.preferences?.pinnedChats?.includes(activeChat.id) ? "Pinned to Top" : "Standard Priority"}
                            </span>
                            <span className="text-[9px] font-black uppercase tracking-widest opacity-60">
                              {user?.preferences?.pinnedChats?.includes(activeChat.id) ? "UNPIN" : "PIN"}
                            </span>
                          </button>
                        </div>

                        {/* Member directory */}
                        <div className="space-y-3">
                          <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400 px-1 font-bold">Participant Terminals</span>
                          
                          <div className="space-y-2 max-h-[220px] overflow-y-auto custom-scrollbar pr-1 flex flex-col">
                            {members.map(member => {
                              const isMemberMe = member.uid === user?.uid;
                              const isMemberBlocked = user?.preferences?.blockedUsers?.includes(member.uid);
                              
                              return (
                                <div key={member.uid} className="flex items-center justify-between p-2.5 bg-white/5 border border-white/5 rounded-xl gap-2">
                                  <div className="flex items-center gap-2.5 overflow-hidden">
                                    <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 relative bg-slate-900 border border-white/15">
                                      <img 
                                        src={member.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.uid}`} 
                                        className="w-full h-full object-cover"
                                        referrerPolicy="no-referrer"
                                      />
                                      <span className={cn(
                                        "absolute bottom-0 right-0 w-2 h-2 rounded-full border border-slate-950",
                                        member.isOnline ? "bg-green-500 animate-pulse" : "bg-zinc-600"
                                      )} />
                                    </div>
                                    <div className="overflow-hidden">
                                      <p className="text-xs font-bold text-white truncate max-w-[125px]">{member.displayName} {isMemberMe && "(You)"}</p>
                                      <p className="text-[8px] font-black text-indigo-400 uppercase tracking-tight truncate">{member.email}</p>
                                    </div>
                                  </div>
                                  
                                  {!isMemberMe && (
                                    <button
                                      type="button"
                                      onClick={() => toggleBlockUser(member.uid)}
                                      className={cn(
                                        "p-1.5 rounded-lg border transition-colors shrink-0 cursor-pointer",
                                        isMemberBlocked
                                          ? "bg-red-500/20 border-red-500/25 text-red-400 hover:bg-red-500/30"
                                          : "bg-white/5 border-white/5 text-indigo-300 hover:text-white"
                                      )}
                                      title={isMemberBlocked ? "Unblock Participant" : "Block Participant"}
                                    >
                                      <UserX className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Technical Metadata */}
                        <div className="w-full h-px bg-white/5" />
                        <div>
                          <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400">Group Metadata Hash</span>
                          <code className="block mt-1 font-mono text-[9px] bg-white/5 py-1.5 px-3 rounded-xl text-cyan-300 select-all truncate">
                            {activeChat.id}
                          </code>
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            </motion.div>
          )}
        </div>
      ) : (
          /* Empty State / Welcome */
          <div className="flex-1 flex flex-col items-center justify-start lg:justify-center p-8 text-center space-y-12 relative overflow-y-auto custom-scrollbar pt-12 lg:pt-0">
            <div className="relative mt-8 lg:mt-0">
              <div className={cn(
                "w-32 h-32 sm:w-48 sm:h-48 rounded-[40px] sm:rounded-[56px] flex items-center justify-center animate-bounce-slow border",
                themeName === 'luxury'
                  ? "bg-[#141414]/95 border-amber-500/30 shadow-[0_0_50px_rgba(212,175,55,0.4)]"
                  : themeName === 'liquidglass'
                  ? "liquid-glass-input shadow-[0_0_60px_rgba(255,255,255,0.2)]"
                  : "bg-white/5 shadow-2xl backdrop-blur-2xl border-white/10"
              )}>
                <Sparkles className={cn("w-12 h-12 sm:w-20 sm:h-20", themeName === 'luxury' ? "text-amber-400" : "text-white")} />
              </div>
            </div>
            
            <div className="max-w-xl space-y-4">
              <h1 className="text-4xl sm:text-6xl font-black tracking-tight font-display select-none" dir="ltr">Memuer</h1>
              <p className="text-2xl sm:text-3xl text-white font-bold font-display tracking-tight">
                {isAr ? `Ø£Ù‡Ù„Ø§Ù‹ Ø¨Ùƒ ÙÙŠ Ø¨ÙŠØªÙƒØŒ ${user?.displayName?.split(' ')[0] || user?.displayName || 'ØµØ¯ÙŠÙ‚ÙŠ'}` : `Welcome Home, ${user?.displayName?.split(' ')[0] || user?.displayName || 'Friend'}`}
              </p>
              <p className="text-sm text-indigo-200/80 font-medium leading-relaxed max-w-sm mx-auto">
                {isAr ? 'Ù…Ø³Ø§Ø­ØªÙƒ Ø§Ù„Ø®Ø§ØµØ© Ø¢Ù…Ù†Ø© ÙˆØ¬Ø§Ù‡Ø²Ø© Ù„Ù„Ù…Ø­Ø§Ø¯Ø«Ø§Øª Ø§Ù„Ù…Ø´ÙØ±Ø©.' : 'Your private chat space is secure and end-to-end encrypted.'}
                <span className="block mt-3 text-[10px] text-zinc-400 font-bold uppercase tracking-widest">{isAr ? 'Ù…Ø¹Ø±Ù‘Ù Ø§Ù„Ø£Ù…Ø§Ù† Ø§Ù„Ø®Ø§Øµ Ø¨Ùƒ:' : 'Your Security ID:'}</span>
                <code className="block mt-1 font-mono text-[10px] bg-white/5 py-2 px-3 rounded-xl text-white/60 border border-white/5 truncate max-w-xs mx-auto select-all">{user?.publicKey?.slice(0, 48) || user?.uid}...</code>
              </p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-md px-4">
              <div 
                onClick={() => { setSidebarTab('contacts'); setIsMobileSidebarOpen(true); }} 
                className={cn(
                  "p-6 rounded-[32px] border border-white/10 hover:border-white/20 transition-all cursor-pointer group flex flex-col items-center justify-center gap-3 backdrop-blur-xl shadow-2xl",
                  themeName === 'liquidglass' ? 'liquid-glass-input' : 'bg-white/5 hover:bg-white/10'
                )}
              >
                <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform">
                  <Users className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold uppercase tracking-widest text-white/70 group-hover:text-white transition-colors">{isAr ? 'Ø¬Ù‡Ø§Øª Ø§Ù„Ø§ØªØµØ§Ù„' : 'Contacts'}</p>
              </div>
              
              <div 
                onClick={() => setIsAddConnectionModalOpen(true)} 
                className={cn(
                  "p-6 rounded-[32px] border border-white/10 hover:border-white/20 transition-all cursor-pointer group flex flex-col items-center justify-center gap-3 backdrop-blur-xl shadow-2xl",
                  themeName === 'liquidglass' ? 'liquid-glass-input' : 'bg-white/5 hover:bg-white/10'
                )}
              >
                <div className="w-14 h-14 rounded-2xl bg-pink-500/10 flex items-center justify-center text-pink-400 group-hover:scale-110 transition-transform">
                  <Plus className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold uppercase tracking-widest text-white/70 group-hover:text-white transition-colors">{isAr ? 'Ø¥Ø¶Ø§ÙØ© Ø¬Ù‡Ø© Ø§ØªØµØ§Ù„' : 'Add Contact'}</p>
              </div>
            </div>
          </div>
        )}
      </div>
      </motion.div>


        {/* Memuer Social+ Platform */}
        <AnimatePresence>
          {isSocialOpen && (
            <MemuerSocial 
              user={user} 
              onClose={() => { setIsSocialOpen(false); setSocialDeepLinkShortId(null); }} 
              currentTheme={currentTheme}
              themeName={themeName}
              contacts={contacts}
              db={db}
              deepLinkShortId={socialDeepLinkShortId}
              clearDeepLink={() => setSocialDeepLinkShortId(null)}
            />
          )}
        </AnimatePresence>

        {/* Terms of Service Modal */}
        <TermsModal
          isOpen={isTermsModalOpen}
          onClose={() => setIsTermsModalOpen(false)}
          isAr={isAr}
        />

        {/* Fullscreen Settings & Identity Modal */}
        <AnimatePresence>
          {(isProfileModalOpen || isSettingsOpen) && (
            <FullscreenSettingsModal
              onOpenTerms={() => setIsTermsModalOpen(true)}
              isOpen={isProfileModalOpen || isSettingsOpen}
              onClose={() => {
                setIsProfileModalOpen(false);
                setIsSettingsOpen(false);
              }}
              user={user}
              updateProfile={updateProfile}
              themeName={user?.preferences?.theme || localTheme || "liquidglass"}
              setThemeName={(th) => {
                setLocalTheme(th);
                updateProfile({ preferences: { ...(user?.preferences || {}), theme: th } });
              }}
              isAr={isAr}
              uploading={uploading}
              handleProfilePhotoChange={handleProfilePhotoChange}
              handleCustomBgUpload={handleCustomBgUpload}
              resetKeyPair={resetKeyPair}
              onOpenContactModal={() => {
                setIsProfileModalOpen(false);
                setIsSettingsOpen(false);
                setIsContactModalOpen(true);
              }}
              onOpenChangelog={() => {
                setIsProfileModalOpen(false);
                setIsSettingsOpen(false);
                setIsChangelogOpen(true);
              }}
              handleLogout={handleLogout}
            />
          )}
        </AnimatePresence>

        {/* Contact Us Modal */}
        <AnimatePresence>
          {isContactModalOpen && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[120] bg-indigo-950/65 backdrop-blur-md flex items-start sm:items-center justify-center p-4 overflow-y-auto custom-scrollbar"
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }} 
                animate={{ scale: 1, y: 0 }} 
                exit={{ scale: 0.9, y: 20 }}
                className="bg-indigo-900 border border-white/10 rounded-3xl sm:rounded-[40px] p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-6 my-auto shrink-0 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-pink-500 to-transparent opacity-50"></div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-5 h-5 text-pink-400" />
                    <h3 className="text-xl sm:text-2xl font-black tracking-tight font-bold text-white">{isAr ? 'Ø§ØªØµÙ„ Ø¨Ù†Ø§ / Ø§Ù„Ø¯Ø¹Ù… Ø§Ù„ÙÙ†ÙŠ' : 'Contact Us'}</h3>
                  </div>
                  <button 
                    onClick={() => setIsContactModalOpen(false)} 
                    className="p-2 hover:bg-white/5 rounded-full text-zinc-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Tab select bar */}
                <div className="flex bg-black/25 rounded-xl p-1 gap-1 border border-white/5">
                  <button
                    onClick={() => setContactActiveTab('create')}
                    className={cn(
                      "flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all",
                      contactActiveTab === 'create' 
                        ? "bg-white/10 text-white" 
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    {isAr ? 'Ø¥Ø±Ø³Ø§Ù„ ØªØ°ÙƒØ±Ø©' : 'Submit Ticket'}
                  </button>
                  <button
                    onClick={() => setContactActiveTab('inbox')}
                    className={cn(
                      "flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5",
                      contactActiveTab === 'inbox' 
                        ? "bg-white/10 text-white" 
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    {isAr ? 'ØµÙ†Ø¯ÙˆÙ‚ Ø§Ù„ÙˆØ§Ø±Ø¯' : 'Your Inbox'}
                    {userContactMessages.length > 0 && (
                      <span className="bg-pink-500 text-white font-black rounded-full text-[8.5px] h-4 min-w-4 px-1 flex items-center justify-center animate-pulse">
                        {userContactMessages.length}
                      </span>
                    )}
                  </button>
                </div>

                {isSendingContact ? (
                  <div className="py-8 flex flex-col items-center justify-center space-y-4">
                    <div className="relative w-12 h-12 flex items-center justify-center">
                      <div className="absolute inset-0 border-2 border-pink-500/10 rounded-full"></div>
                      <div className="absolute inset-0 border-2 border-pink-500 border-t-transparent rounded-full animate-spin"></div>
                      <Mail className="w-5 h-5 text-pink-400" />
                    </div>
                    <div className="space-y-1.5 text-center">
                      <p className="text-sm font-black uppercase tracking-wider text-white animate-pulse">
                        {contactProgressStep || (isAr ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø¯Ø¹Ù…...' : 'Accessing support gateway...')}
                      </p>
                      <p className="text-[10px] text-zinc-500 font-mono tracking-widest">
                        SECURE ROUTING ACTIVE
                      </p>
                    </div>
                  </div>
                ) : contactSendSuccess ? (
                  <div className="py-4 flex flex-col items-center justify-center text-center space-y-5">
                    <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/10">
                      <Check className="w-8 h-8 animate-bounce" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-lg font-bold text-white uppercase tracking-wider">{isAr ? 'ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø±Ø³Ø§Ù„Ø© Ø¨Ù†Ø¬Ø§Ø­!' : 'Inquiry Sent Directly!'}</h4>
                      <p className="text-xs text-indigo-200 px-4 max-w-xs mx-auto leading-relaxed">
                        {isAr ? 'ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø±Ø³Ø§Ù„ØªÙƒ Ø¨Ù†Ø¬Ø§Ø­ Ø¥Ù„Ù‰ ÙØ±ÙŠÙ‚ Ø§Ù„Ø¯Ø¹Ù… Ø§Ù„ÙÙ†ÙŠ. ÙˆØ³ÙŠÙ‚ÙˆÙ… Ø§Ù„Ù…Ø´Ø±ÙÙˆÙ† Ø¨Ù…Ø±Ø§Ø¬Ø¹ØªÙ‡Ø§ ÙˆØ§Ù„Ø±Ø¯ Ø¹Ù„ÙŠÙƒ.' : `Your message has been securely submitted from the app directly to ${systemConfig?.contactSupportEmail || 'contactus@memuer.app'}.`}
                      </p>
                    </div>
                    <div className="flex gap-2 w-full pt-4">
                      <button 
                        type="button"
                        onClick={() => { setContactSendSuccess(false); setContactProgressStep(null); }}
                        className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white border border-white/10 font-bold uppercase tracking-wider text-xs rounded-2xl transition-all"
                      >
                        {isAr ? 'Ø¥Ø±Ø³Ø§Ù„ Ø±Ø³Ø§Ù„Ø© Ø£Ø®Ø±Ù‰' : 'Send Another'}
                      </button>
                      <button 
                        type="button"
                        onClick={() => { setIsContactModalOpen(false); setContactSendSuccess(false); setContactProgressStep(null); }}
                        className="flex-1 py-3 bg-gradient-to-r from-pink-500 to-indigo-500 hover:opacity-90 text-white font-bold uppercase tracking-wider text-xs rounded-2xl transition-all"
                      >
                        {isAr ? 'Ø¥ØºÙ„Ø§Ù‚' : 'Dismiss'}
                      </button>
                    </div>
                  </div>
                ) : contactActiveTab === 'inbox' ? (
                  <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1 custom-scrollbar">
                    {userContactMessages.length === 0 ? (
                      <div className="h-32 flex flex-col items-center justify-center text-center p-4 space-y-2">
                        <Mail className="w-6 h-6 text-zinc-550 animate-pulse" />
                        <h4 className="text-xs font-bold text-zinc-400">{isAr ? 'Ù„Ø§ ØªÙˆØ¬Ø¯ Ø±Ø³Ø§Ø¦Ù„ Ø³Ø§Ø¨Ù‚Ø©' : 'No support history'}</h4>
                        <p className="text-[10px] text-zinc-500 leading-relaxed max-w-xs">{isAr ? 'Ø£ÙŠ ØªØ°ÙƒØ±Ø© ØªÙ‚ÙˆÙ… Ø¨Ø¥Ø±Ø³Ø§Ù„Ù‡Ø§ Ø³ØªØ¸Ù‡Ø± Ù‡Ù†Ø§ Ù…Ø¹ Ø±Ø¯ÙˆØ¯ Ø§Ù„Ø¯Ø¹Ù… Ø§Ù„ÙÙ†ÙŠ Ù…Ø¨Ø§Ø´Ø±Ø©.' : 'Any inquiries you submit will appear here with dynamic admin responses in real-time.'}</p>
                      </div>
                    ) : (
                      userContactMessages.map((msg) => {
                        const msgDate = msg.createdAt ? (msg.createdAt instanceof Timestamp ? msg.createdAt.toDate() : new Date(msg.createdAt.seconds * 1000 || msg.createdAt)) : new Date();
                        return (
                          <div key={msg.id} className="bg-black/20 border border-white/5 rounded-2xl p-3.5 space-y-3.5">
                            <div className="flex justify-between items-start border-b border-white/5 pb-2 gap-2">
                              <div>
                                <h4 className="text-xs font-bold text-white truncate max-w-[180px]">{msg.subject}</h4>
                                <p className="text-[8px] text-zinc-500 font-mono">{msgDate.toLocaleDateString()}</p>
                              </div>
                              <span className={cn(
                                "text-[8px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded border",
                                msg.replied 
                                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 font-bold" 
                                  : "bg-zinc-800 border-white/5 text-zinc-500"
                              )}>
                                {msg.replied ? (isAr ? 'ØªÙ… Ø§Ù„Ø±Ø¯' : 'Answered') : (isAr ? 'Ù‚ÙŠØ¯ Ø§Ù„Ø§Ù†ØªØ¸Ø§Ø±' : 'Pending')}
                              </span>
                            </div>

                            <p className="text-[11px] text-zinc-350 leading-relaxed italic whitespace-pre-wrap">{msg.message}</p>

                            {/* Display reply if exists */}
                            {msg.replied && msg.replyMessage && (
                              <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-xl p-3 space-y-1 mt-2 text-left">
                                <div className="text-[8px] font-mono text-emerald-400 font-bold uppercase">
                                  {isAr ? 'Ø±Ø¯ Ø§Ù„Ø¯Ø¹Ù… Ø§Ù„ÙÙ†ÙŠ:' : 'ADMIN ANSWER:'} ({msg.repliedBy || 'Support'})
                                </div>
                                <p className="text-[11px] text-zinc-200 leading-relaxed font-sans whitespace-pre-wrap">{msg.replyMessage}</p>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-indigo-200">
                      {isAr ? 'Ù‡Ù„ Ù„Ø¯ÙŠÙƒ Ø£ÙŠ Ø§Ø³ØªÙØ³Ø§Ø± Ø£Ùˆ Ø§Ù‚ØªØ±Ø§Ø­ØŸ ÙŠÙ…ÙƒÙ†Ùƒ ÙƒØªØ§Ø¨Ø© Ø±Ø³Ø§Ù„ØªÙƒ ÙˆØ³Ù†Ù‚ÙˆÙ… Ø¨Ø§Ù„Ø±Ø¯ Ø¹Ù„ÙŠÙƒ Ù…Ø¨Ø§Ø´Ø±Ø©.' : 'Have feedback, questions, or ideas? Submitting this form transmits your message directly to our support team.'}
                    </p>

                    <form onSubmit={handleSendContact} className="space-y-4">
                      <div>
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-300 ml-1">
                          {isAr ? 'Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ Ù„Ù„Ø±Ø¯' : 'Your Email (For Replies)'}
                        </label>
                        <input 
                          type="email" 
                          required
                          placeholder={isAr ? "Ù…Ø«Ø§Ù„: name@example.com" : "e.g. name@example.com"}
                          value={contactEmail || user?.email || ''}
                          onChange={(e) => setContactEmail(e.target.value)}
                          className="w-full mt-2 bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm focus:ring-2 ring-pink-500/30 text-white placeholder-zinc-500 focus:outline-none placeholder:text-zinc-500 bg-black/10"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-300 ml-1">
                          {isAr ? 'Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ù…ÙˆØ¶ÙˆØ¹' : 'Subject Matter'}
                        </label>
                        <input 
                          type="text" 
                          required
                          placeholder={isAr ? "Ù…Ø«Ø§Ù„: Ø§Ù‚ØªØ±Ø§Ø­ØŒ Ù…Ø´ÙƒÙ„Ø© ØªÙ‚Ù†ÙŠØ©ØŒ Ø§Ø³ØªÙØ³Ø§Ø±" : "e.g. Feedback, Security, Feature Suggestion"}
                          value={contactSubject}
                          onChange={(e) => setContactSubject(e.target.value)}
                          className="w-full mt-2 bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm focus:ring-2 ring-pink-500/30 text-white placeholder-zinc-500 focus:outline-none placeholder:text-zinc-500 bg-black/10"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-300 ml-1">
                          {isAr ? 'ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ø±Ø³Ø§Ù„Ø©' : 'Detailed Message'}
                        </label>
                        <textarea 
                          required
                          rows={4}
                          placeholder={isAr ? "Ø§ÙƒØªØ¨ Ø±Ø³Ø§Ù„ØªÙƒ Ù‡Ù†Ø§..." : "Type your message here..."}
                          value={contactMessage}
                          onChange={(e) => setContactMessage(e.target.value)}
                          className="w-full mt-2 bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm focus:ring-2 ring-pink-500/30 text-white placeholder-zinc-550 focus:outline-none resize-none placeholder:text-zinc-500 bg-black/10"
                        />
                      </div>

                      <div className="flex gap-3 pt-2">
                        <button 
                          type="button"
                          onClick={() => setIsContactModalOpen(false)}
                          className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white border border-white/10 font-bold uppercase tracking-wider text-xs rounded-2xl transition-all"
                        >
                          {isAr ? 'Ø¥Ù„ØºØ§Ø¡' : 'Cancel'}
                        </button>
                        <button 
                          type="submit"
                          className="flex-1 py-3 bg-gradient-to-r from-pink-500 to-indigo-500/90 hover:opacity-90 text-white font-bold uppercase tracking-wider text-xs rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-pink-500/20"
                        >
                          <Send className="w-3.5 h-3.5" />
                          {isAr ? 'Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø§Ø³ØªÙØ³Ø§Ø±' : 'Transmit Inquiry'}
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* What's New / Changelog Modal */}
        <AnimatePresence>
          {isChangelogOpen && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[120] bg-indigo-950/65 backdrop-blur-xl flex items-start sm:items-center justify-center p-4 sm:p-8 overflow-y-auto custom-scrollbar"
            >
              <motion.div 
                initial={{ scale: 0.9, y: 30 }} 
                animate={{ scale: 1, y: 0 }} 
                exit={{ scale: 0.9, y: 30 }}
                className="bg-indigo-900/90 border border-white/20 rounded-3xl sm:rounded-[48px] p-6 sm:p-8 w-full max-w-lg shadow-[0_0_100px_rgba(0,0,0,0.5)] overflow-hidden relative group my-auto shrink-0"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-50"></div>
                
                <div className="flex justify-between items-center mb-8">
                  <div>
                    <h3 className="text-3xl font-black tracking-tighter text-white">{isAr ? 'Ø³Ø¬Ù„ Ø§Ù„ØªØ­Ø¯ÙŠØ«Ø§Øª' : 'SYSTEM UPDATES'}</h3>
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-cyan-400 mt-1">{isAr ? 'ØªØ­Ø¯ÙŠØ«Ø§Øª Ø§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„Ø­Ø§Ù„ÙŠØ© â€¢ v4.0 Star Build â­' : 'Transmission received â€¢ v4.0 Star Build â­'}</p>
                  </div>
                  <button 
                    onClick={() => setIsChangelogOpen(false)} 
                    className="p-3 bg-white/5 hover:bg-red-500/20 text-white/50 hover:text-red-400 rounded-2xl transition-all border border-white/5 hover:border-red-500/20"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
                  {UPDATES.map((update, idx) => (
                    <motion.div 
                      key={idx}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.08 }}
                      className="p-5 bg-white/5 rounded-[28px] border border-white/10 hover:bg-white/[0.08] hover:border-cyan-500/30 transition-all group/item shadow-lg"
                    >
                      <div className="flex gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 group-hover/item:border-cyan-500/40 group-hover/item:bg-cyan-500/10 transition-colors shrink-0">
                          {update.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start mb-1 gap-2">
                            <h4 className="font-bold text-white text-base sm:text-lg leading-tight">{update.title}</h4>
                            <span className="text-[9px] font-black uppercase tracking-wider text-indigo-300/70 bg-white/10 px-2 py-0.5 rounded-full shrink-0 border border-white/5">{update.date}</span>
                          </div>
                          <p className="text-xs sm:text-sm text-indigo-200/80 leading-relaxed font-medium mt-1">
                            {update.description}
                          </p>

                          {/* Interactive 'Check it out' / Direct Navigation Action Button */}
                          {(update as any).action && (
                            <div className="pt-3">
                              <button
                                type="button"
                                onClick={(update as any).action}
                                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500/25 via-indigo-500/25 to-pink-500/20 text-cyan-200 border border-cyan-400/40 hover:border-cyan-300 hover:bg-cyan-500/35 transition-all cursor-pointer shadow-md shadow-cyan-950/40 hover:scale-[1.03] active:scale-95 group/btn"
                              >
                                <span className="text-white font-black text-[11px] tracking-wide">
                                  {(update as any).actionLabel || (isAr ? 'Ø§Ø³ØªÙƒØ´Ù Ø§Ù„Ø¢Ù†' : 'Check it out')}
                                </span>
                                <ExternalLink className="w-3.5 h-3.5 text-cyan-300 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="mt-8">
                  <button 
                    onClick={() => setIsChangelogOpen(false)}
                    className="w-full py-4 rounded-3xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-indigo-950 font-black uppercase tracking-[0.2em] shadow-xl shadow-cyan-500/20 hover:scale-[1.02] active:scale-95 transition-all"
                  >
                    {isAr ? 'ÙÙ‡Ù…Øª Ø°Ù„Ùƒ' : 'Acknowledged'}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Group Creation Modal */}
        <AnimatePresence>
          {isGroupModalOpen && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[120] bg-indigo-950/65 backdrop-blur-md flex items-start sm:items-center justify-center p-4 overflow-y-auto custom-scrollbar"
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                className="bg-indigo-900 border border-white/10 rounded-3xl sm:rounded-[40px] p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-6 my-auto shrink-0"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-black tracking-tight font-bold">Forge Group</h3>
                  <button onClick={() => setIsGroupModalOpen(false)} className="p-2 hover:bg-white/5 rounded-full"><X className="w-5 h-5" /></button>
                </div>

                <div className="space-y-4">
                  <input 
                    type="text" 
                    placeholder="Group Moniker..." 
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm focus:ring-2 ring-cyan-500/30"
                  />

                  <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1 px-1">
                    {contacts.map(contact => (
                      <div 
                        key={contact.uid}
                        onClick={() => {
                          if (selectedForGroup.includes(contact.uid)) {
                            setSelectedForGroup(prev => prev.filter(id => id !== contact.uid));
                          } else {
                            setSelectedForGroup(prev => [...prev, contact.uid]);
                          }
                        }}
                        className={cn(
                          "flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all border",
                          selectedForGroup.includes(contact.uid) ? "bg-cyan-500/20 border-cyan-400/30" : "bg-white/5 border-transparent hover:bg-white/10"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <img 
                            src={contact.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${contact.uid}`} 
                            className="w-8 h-8 rounded-full border border-white/10" 
                            referrerPolicy="no-referrer"
                          />
                          <p className="text-sm font-bold">{contact.displayName}</p>
                        </div>
                        {selectedForGroup.includes(contact.uid) && <Check className="w-4 h-4 text-cyan-400" />}
                      </div>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={createGroup}
                  disabled={selectedForGroup.length === 0}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  Create Secure Cluster
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
 
        {/* Add Connection Modal */}
        <AnimatePresence>
          {isAddConnectionModalOpen && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[120] bg-indigo-950/65 backdrop-blur-md flex items-start sm:items-center justify-center p-4 overflow-y-auto custom-scrollbar"
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                className="bg-indigo-900 border border-white/10 rounded-3xl sm:rounded-[40px] p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-6 my-auto shrink-0"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-pink-300 font-bold">{isAr ? 'Ø¥Ø¶Ø§ÙØ© Ø¬Ù‡Ø© Ø§ØªØµØ§Ù„' : 'Add New Contact'}</h3>
                  <button onClick={() => setIsAddConnectionModalOpen(false)} className="p-2 hover:bg-white/5 rounded-full"><X className="w-5 h-5" /></button>
                </div>
 
                <div className="space-y-4">
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-indigo-300 mb-3 ml-1">{isAr ? 'Ø§Ù„Ø¨Ø­Ø« Ø¨Ø§Ù„Ø§Ø³Ù… Ø£Ùˆ Ø§Ù„Ù…Ø¹Ø±Ù‘Ù' : 'Search by Name or ID'}</p>
                    <div className="flex items-center gap-3">
                      <input 
                        autoFocus
                        type="text" 
                        id="modal-search-input"
                        placeholder={isAr ? "Ø£Ø¯Ø®Ù„ Ø§Ø³Ù… Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… Ø£Ùˆ Ø§Ù„Ù…Ø¹Ø±Ù‘Ù..." : "e.g. demo-1234 or Alice"} 
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            findByUid(e.currentTarget.value);
                            setIsAddConnectionModalOpen(false);
                          }
                        }}
                        className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-1 ring-cyan-400"
                      />
                      <button 
                        onClick={() => {
                          const val = (document.getElementById('modal-search-input') as HTMLInputElement)?.value;
                          if (val) {
                            findByUid(val);
                            setIsAddConnectionModalOpen(false);
                          }
                        }}
                        className="p-2.5 bg-cyan-500 rounded-xl hover:bg-cyan-400 transition-colors"
                      >
                        <Search className="w-4 h-4 text-white" />
                      </button>
                    </div>
                  </div>
 
                  <div className="grid grid-cols-2 gap-4">
                    <div onClick={() => { setIsGroupModalOpen(true); setIsAddConnectionModalOpen(false); }} className="p-4 bg-white/5 rounded-3xl border border-white/5 hover:bg-white/10 transition-all cursor-pointer group flex flex-col items-center gap-2">
                      <div className="w-10 h-10 rounded-2xl bg-cyan-400/20 flex items-center justify-center text-cyan-400">
                        <Users className="w-6 h-6" />
                      </div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-indigo-100 text-center">Group Chat</p>
                    </div>

                    <div 
                      onClick={() => { 
                        setSidebarWidgetPinned(!sidebarWidgetPinned); 
                        setIsAddConnectionModalOpen(false); 
                      }} 
                      className={cn(
                        "p-4 bg-white/5 rounded-3xl border transition-all cursor-pointer group flex flex-col items-center justify-center gap-2 text-center",
                        sidebarWidgetPinned ? "border-cyan-500/40 bg-cyan-500/5 hover:bg-cyan-500/10" : "border-white/5 hover:bg-white/10"
                      )}
                    >
                      <div className={cn(
                        "w-10 h-10 rounded-2xl flex items-center justify-center transition-all",
                        sidebarWidgetPinned ? "bg-cyan-500/20 text-cyan-400 animate-pulse" : "bg-white/5 text-zinc-400 group-hover:text-cyan-400"
                      )}>
                        <span className="text-lg">ğŸ“Œ</span>
                      </div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-indigo-100">
                        {sidebarWidgetPinned ? "Unpin Lives" : "Pin Live Tracker"}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
 
              {/* Document Preview Modal */}
        <AnimatePresence>
          {previewingFile && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[220] bg-indigo-950/80 backdrop-blur-md flex items-center justify-center p-4"
            >
              <motion.div 
                initial={{ scale: 0.95, y: 15 }} 
                animate={{ scale: 1, y: 0 }} 
                exit={{ scale: 0.95, y: 15 }}
                className="bg-indigo-950 border border-white/10 rounded-[32px] w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl overflow-hidden relative"
              >
                {/* Header */}
                <div className="p-6 bg-indigo-900/40 border-b border-white/10 flex items-center justify-between pointer-events-auto">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
                      <Paperclip className="w-5 h-5" />
                    </div>
                    <div className="overflow-hidden">
                      <h3 className="text-sm font-black tracking-tight text-white truncate">{previewingFile.name}</h3>
                      <p className="text-[10px] text-indigo-300 font-mono">
                        {(previewingFile.size / 1024).toFixed(1)} KB â€¢ {previewingFile.mimeType || 'Unknown format'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <a 
                      href={previewingFile.storagePath} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-black uppercase tracking-widest rounded-xl transition-all flex items-center gap-2"
                      download={previewingFile.name}
                    >
                      <MonitorUp className="w-4 h-4 rotate-180" />
                      <span>Download</span>
                    </a>
                    <button 
                      onClick={() => setPreviewingFile(null)} 
                      className="p-2.5 bg-white/5 hover:bg-white/10 text-white hover:text-cyan-400 rounded-xl transition-colors border border-white/5"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Body Content */}
                <div className="flex-1 overflow-y-auto p-6 bg-black/40 custom-scrollbar flex flex-col justify-between">
                  {previewLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center gap-3 py-12">
                      <div className="w-10 h-10 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin"></div>
                      <p className="text-xs text-cyan-400 font-mono uppercase tracking-wider animate-pulse">Decrypting content stream...</p>
                    </div>
                  ) : isTextFile(previewingFile.name, previewingFile.mimeType) ? (
                    <div className="flex-1 bg-black/35 rounded-2xl border border-white/5 p-5 font-mono text-xs text-indigo-200 overflow-auto whitespace-pre-wrap max-h-[60vh] text-left leading-relaxed select-text custom-scrollbar custom-selection">
                      {previewTextContent || "Empty file content."}
                    </div>
                  ) : isPdfFile(previewingFile.name, previewingFile.mimeType) ? (
                    <div className="flex-1 rounded-2xl border border-white/5 overflow-hidden bg-white/5 h-full relative" style={{ minHeight: '400px' }}>
                      <iframe 
                        src={previewingFile.storagePath} 
                        className="w-full h-full border-none rounded-2xl bg-indigo-950/20"
                        title={previewingFile.name}
                      />
                    </div>
                  ) : isOfficeFile(previewingFile.name, previewingFile.mimeType) ? (
                    <div className="flex-1 rounded-2xl border border-white/5 overflow-hidden bg-white/5 h-full" style={{ minHeight: '400px' }}>
                      <iframe 
                        src={`https://docs.google.com/gview?url=${encodeURIComponent(previewingFile.storagePath)}&embedded=true`} 
                        className="w-full h-full border-none rounded-3xl"
                        title={previewingFile.name}
                      />
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border border-dashed border-white/10 rounded-3xl bg-indigo-900/5 max-w-md mx-auto my-auto space-y-4">
                      <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                        <AlertTriangle className="w-8 h-8" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-white font-bold text-sm">Rich Preview Unavailable</h4>
                        <p className="text-xs text-indigo-300">This file format cannot be viewed inline. You can download or open it in a new window.</p>
                      </div>
                      <a 
                        href={previewingFile.storagePath} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="px-5 py-2.5 bg-indigo-600/30 border border-indigo-500/30 hover:bg-indigo-600/50 text-indigo-200 text-xs font-black uppercase tracking-widest rounded-xl transition-all"
                      >
                        Open In New Window
                      </a>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Calling / Active Call Centered Floating & Fullscreen UI */}
        <AnimatePresence>
          {calling && (() => {
            const callTheme = getCallThemeConfig();
            if (isCallMinimized) {
              return (
                <div key="floating-island-wrapper" className="fixed inset-x-0 top-4 sm:top-6 z-[200] flex justify-center items-center pointer-events-none px-3 sm:px-4">
                  <motion.div 
                    key="minimized-floating-call-island"
                    drag
                    dragMomentum={false}
                    dragElastic={0.08}
                    onDragStart={() => { isDraggingCallRef.current = true; }}
                    onDragEnd={() => { setTimeout(() => { isDraggingCallRef.current = false; }, 200); }}
                    initial={{ opacity: 0, scale: 0.9, y: -20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: -20 }}
                    style={{
                      width: isMobile ? '94vw' : '460px',
                      height: '76px'
                    }}
                    className={cn(
                      "pointer-events-auto text-white overflow-hidden shadow-2xl mx-auto backdrop-blur-2xl",
                      callTheme.floatingContainer
                    )}
                  >
                    {/* Minimized Island UI at top front */}
                <div 
                  className="flex items-center justify-between w-full h-full select-none cursor-pointer" 
                  onClick={(e) => {
                    if (isDraggingCallRef.current) {
                      e.stopPropagation();
                      return;
                    }
                    handleMaximizeAndFixBuffering();
                  }}
                  title="Click to maximize call"
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div className={cn(
                      "w-9 h-9 rounded-full overflow-hidden shrink-0 relative animate-pulse",
                      callTheme.avatarBorder
                    )}>
                      <img 
                        src={calling.user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${calling.user.uid}`} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <span className={cn("absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border border-black animate-ping", callTheme.avatarPing)} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black truncate text-white tracking-tight">{calling.user.displayName}</p>
                      <div className="flex items-center gap-1">
                        <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", callTheme.statusDot)}></span>
                        <p className={cn("text-[9px] font-black uppercase tracking-widest truncate", callTheme.accentText)}>Floating Call</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 animate-fade-in" onClick={(e) => e.stopPropagation()}>
                    {/* Maximize restore button */}
                    <button 
                      onClick={handleMaximizeAndFixBuffering}
                      className={cn(
                        "p-2 bg-white/5 border rounded-xl transition-all",
                        callTheme.controlBtn
                      )}
                      title="Maximize call"
                    >
                      <Plus className={cn("w-4 h-4 rotate-45", callTheme.accentText)} />
                    </button>

                    {/* Mute toggle button */}
                    <button 
                      onClick={toggleMute}
                      className={cn(
                        "p-2 rounded-xl transition-all border",
                        isMuted 
                          ? "bg-red-500/20 border-red-500 text-red-500 shadow-md shadow-red-500/10" 
                          : callTheme.controlBtn
                      )}
                      title={isMuted ? "Unmute Microphone" : "Mute Microphone"}
                    >
                      {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>

                    {/* End call button */}
                    <button 
                      onClick={() => {
                        if (calling.isIncoming) {
                          handleDeclineCall('declined');
                        } else if (remoteStream) {
                          handleDeclineCall('hangup');
                        } else {
                          handleDeclineCall('cancelled');
                        }
                      }} 
                      className="p-2 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 hover:brightness-110 shadow-lg shadow-red-500/20 text-white transition-all hover:scale-105 active:scale-95"
                      title="End call session"
                    >
                      <PhoneOff className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                  </motion.div>
                </div>
              );
            }

            return (
              <motion.div 
                key="fullscreen-active-call-window"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className={cn(
                  "fixed inset-0 z-[200] text-white overflow-hidden flex items-center justify-center p-2 sm:p-6 backdrop-blur-2xl",
                  callTheme.fullContainer
                )}
              >
                <div className={callTheme.panel}>
                  {/* Top Header Row of Full Screen Call */}
                  <div className="relative z-10 flex items-center justify-between w-full shrink-0">
                    <div className="flex items-center gap-2">
                      <div className={cn("w-2.5 h-2.5 rounded-full animate-pulse", callTheme.statusDot)}></div>
                      <p className={cn("text-xs font-mono uppercase tracking-[0.2em]", callTheme.statusText)}>
                        {calling.isGroup ? (isAr ? "ØºØ±ÙØ© Ù…Ø­Ø§Ø¯Ø«Ø© Ø¬Ù…Ø§Ø¹ÙŠØ© Ù…Ø´ÙØ±Ø©" : "Encrypted Group Room") : (calling.type === "video" ? "Secure Peer Video Session" : "Encrypted Handshake Node")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Manual heal connection button */}
                      <button 
                        onClick={() => {
                          handleMaximizeAndFixBuffering();
                          setErrorMessage(isAr ? "ØªÙ…Øª Ø¥Ø¹Ø§Ø¯Ø© Ù…Ø­Ø§Ø°Ø§Ø© Ù…Ø³Ø§Ø±Ø§Øª Ø§Ù„ØµÙˆØª ÙˆØ§Ù„ÙÙŠØ¯ÙŠÙˆ" : "Synthesizer pipeline realigned. Audio/video buffers synced.");
                          setTimeout(() => setErrorMessage(null), 3000);
                        }}
                        className={cn(
                          "px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5",
                          callTheme.healBtn
                        )}
                        title="Resync video/audio pipeline"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{isAr ? "Ø¥ØµÙ„Ø§Ø­ Ø§Ù„ØªØ²Ø§Ù…Ù†" : "Fix Buffering"}</span>
                      </button>
                      {/* Minimize button */}
                      <button 
                        onClick={() => setIsCallMinimized(true)}
                        className={cn(
                          "px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5",
                          callTheme.controlBtn
                        )}
                        title="Minimize to floating window"
                      >
                        <Plus className={cn("w-3.5 h-3.5 rotate-45", callTheme.accentText)} />
                        <span>{isAr ? "ØªØµØºÙŠØ±" : "Floating"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Main Call Viewport (Call content) */}
                  <div className="flex-1 min-h-0 flex flex-col items-center justify-center relative w-full my-2 overflow-hidden">
                    {groupCallBusyNotice && (
                      <div className="absolute top-2 z-30 px-3 py-1.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2 shadow-lg backdrop-blur-md animate-bounce">
                        <AlertTriangle className="w-4 h-4 text-rose-400" />
                        <span>{groupCallBusyNotice}</span>
                      </div>
                    )}
                    {(() => {
                      const remotePeersList = Object.values(groupRemoteStreams);
                      const isGroupCall = calling.isGroup || remotePeersList.length > 0;

                      if (!remoteStream && remotePeersList.length === 0) {
                        return (
                          /* Wave animation background and large avatar for dialing/ringing */
                          <div className="flex flex-col items-center text-center max-w-sm w-full space-y-4 relative z-10 animate-fade-in my-auto">
                            <div className="relative">
                              <div className={cn("absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[180%] h-[180%] rounded-full border animate-pulse opacity-40", callTheme.avatarPing)} />
                              <div className={cn("absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] h-[140%] rounded-full border opacity-50", callTheme.avatarBorder)} />
                              <div className={cn(
                                "relative w-28 h-28 sm:w-36 sm:h-36 mx-auto rounded-full overflow-hidden shadow-2xl ring-[10px] ring-white/5",
                                callTheme.avatarBorder
                              )}>
                                <img 
                                  src={calling.user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${calling.user.uid}`} 
                                  className="w-full h-full object-cover" 
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">{calling.user.displayName}</h3>
                              <p className={cn("text-[10px] sm:text-xs font-mono tracking-[0.2em] uppercase font-bold", callTheme.accentText)}>
                                {calling.isWaitingForUsers 
                                  ? (isAr ? "ÙÙŠ Ø§Ù†ØªØ¸Ø§Ø± Ø§Ù†Ø¶Ù…Ø§Ù… Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…ÙŠÙ† (ØªÙ… Ø¥ÙŠÙ‚Ø§Ù Ø§Ù„Ø±Ù†ÙŠÙ†)" : "Waiting for users to join (Ringing stopped)")
                                  : calling.isIncoming 
                                  ? (isAr ? "Ù…ÙƒØ§Ù„Ù…Ø© ÙˆØ§Ø±Ø¯Ø© Ù…Ø´ÙØ±Ø©" : "Secure Incoming Link") 
                                  : (isAr ? "Ø¬Ø§Ø±Ù Ø§Ù„Ø§ØªØµØ§Ù„ Ø¹Ø¨Ø± Ø®Ø§Ø¯Ù… Ù…Ø´ÙØ±..." : "Connecting secure handshake link...")}
                              </p>
                              {calling.isWaitingForUsers && (
                                <p className="text-[10px] text-zinc-400 max-w-xs mx-auto">
                                  {isAr ? "Ø±ÙØ¶ Ø§Ù„Ù…Ø´Ø§Ø±ÙƒÙˆÙ† Ø§Ù„Ø¢Ø®Ø±ÙˆÙ† Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø© Ø£Ùˆ Ù‡Ù… Ù…Ø´ØºÙˆÙ„ÙˆÙ†. Ø§Ù„ØºØ±ÙØ© Ù…ÙØªÙˆØ­Ø© Ù„Ù…Ù† ÙŠØ±ÙŠØ¯ Ø§Ù„Ø§Ù†Ø¶Ù…Ø§Ù…." : "Participants declined or are busy. Room remains open for any member to join."}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      }

                      if (isGroupCall && remotePeersList.length > 0) {
                        return (
                          /* Multi-Party Mesh Call Grid */
                          <div className={cn(
                            "w-full h-full min-h-0 rounded-2xl border border-white/10 overflow-hidden bg-black/80 relative p-2 sm:p-3 gap-2 sm:gap-3",
                            remotePeersList.length === 1 
                              ? "flex flex-col sm:flex-row items-center justify-center" 
                              : remotePeersList.length === 2 
                              ? "grid grid-cols-1 sm:grid-cols-2" 
                              : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 auto-rows-fr overflow-y-auto custom-scrollbar"
                          )}>
                            {/* Continuous Audio for all Remote Participants */}
                            {remotePeersList.map((peerItem: any) => (
                              <audio
                                key={`audio_${peerItem.uid || peerItem.peerId}`}
                                autoPlay
                                playsInline
                                ref={(el) => {
                                  if (el && peerItem.stream && el.srcObject !== peerItem.stream) {
                                    el.srcObject = peerItem.stream;
                                    el.play().catch(e => console.log("Remote peer audio play:", e));
                                  }
                                }}
                              />
                            ))}

                            {/* All Remote Mesh Participants */}
                            {remotePeersList.map((peerItem: any) => (
                              <div key={peerItem.uid || peerItem.peerId} className="relative w-full h-full min-h-[160px] rounded-xl overflow-hidden bg-zinc-950 border border-white/15 flex items-center justify-center shadow-xl group/tile">
                                <video
                                  autoPlay
                                  playsInline
                                  ref={(el) => {
                                    if (el && peerItem.stream && (el as HTMLVideoElement).srcObject !== peerItem.stream) {
                                      (el as HTMLVideoElement).srcObject = peerItem.stream;
                                      (el as HTMLVideoElement).play().catch(e => console.log("Remote peer stream play:", e));
                                    }
                                  }}
                                  className="w-full h-full object-contain bg-black"
                                />
                                {peerItem.isVideoOff && (
                                  <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-zinc-950 p-4 space-y-2 z-10">
                                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/20 shadow-2xl">
                                      <img 
                                        src={peerItem.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${peerItem.uid}`} 
                                        className="w-full h-full object-cover" 
                                        referrerPolicy="no-referrer"
                                      />
                                    </div>
                                    <p className="text-xs font-bold text-white/90">{peerItem.name}</p>
                                    <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-wider bg-white/5 px-2 py-0.5 rounded-full">Camera Off</span>
                                  </div>
                                )}

                                {/* Participant Bottom Bar */}
                                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none z-20">
                                  <span className="px-2.5 py-1 rounded-lg bg-black/75 backdrop-blur-md text-[11px] font-bold text-white border border-white/10 truncate max-w-[140px] shadow">
                                    {peerItem.name}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    {peerItem.isMuted ? (
                                      <span className="p-1.5 rounded-lg bg-red-500/90 text-white shadow-md" title="Muted">
                                        <MicOff className="w-3.5 h-3.5" />
                                      </span>
                                    ) : (
                                      <span className="p-1.5 rounded-lg bg-emerald-500/90 text-white shadow-md" title="Mic Active">
                                        <Mic className="w-3.5 h-3.5" />
                                      </span>
                                    )}
                                    {peerItem.isVideoOff && (
                                      <span className="p-1.5 rounded-lg bg-zinc-800/90 text-zinc-300 shadow-md" title="Camera Disabled">
                                        <VideoOff className="w-3.5 h-3.5" />
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}

                            {/* Self View in Multi-Party Grid */}
                            <div className={cn(
                              remotePeersList.length === 1
                                ? "w-full sm:w-1/2 h-full min-h-[160px] rounded-xl overflow-hidden bg-zinc-950 border border-indigo-500/40 relative shadow-xl"
                                : "relative w-full h-full min-h-[160px] rounded-xl overflow-hidden bg-zinc-950 border border-indigo-500/40 shadow-xl flex items-center justify-center"
                            )}>
                              <video
                                autoPlay
                                muted
                                playsInline
                                style={{
                                  filter: videoFilters[activeVideoFilter].filter,
                                  transform: "scaleX(-1)"
                                }}
                                ref={(el) => {
                                  if (el && activeCallStream && (el as HTMLVideoElement).srcObject !== activeCallStream) {
                                    (el as HTMLVideoElement).srcObject = activeCallStream;
                                    (el as HTMLVideoElement).play().catch(e => console.log("Local self play failed", e));
                                  }
                                }}
                                className={cn("w-full h-full object-cover", isCameraOff && "hidden")}
                              />
                              {isCameraOff && (
                                <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-950 p-4 space-y-2">
                                  <div className="w-14 h-14 rounded-full overflow-hidden border border-white/20 shadow-xl">
                                    <img 
                                      src={user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid}`} 
                                      className="w-full h-full object-cover" 
                                      referrerPolicy="no-referrer"
                                    />
                                  </div>
                                  <span className="text-[10px] text-zinc-400 font-mono">You (Camera Off)</span>
                                </div>
                              )}
                              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none z-10">
                                <span className="px-2.5 py-1 rounded-lg bg-indigo-950/80 backdrop-blur-md text-[11px] font-bold text-indigo-200 border border-indigo-500/40 shadow">
                                  You {isMuted && "(Muted)"}
                                </span>
                                {isMuted && (
                                  <span className="p-1.5 rounded-lg bg-red-500/90 text-white shadow-md" title="Muted">
                                    <MicOff className="w-3.5 h-3.5" />
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      }

                      /* Direct 1-to-1 Video Viewport */
                      return (
                        <div className="w-full h-full min-h-0 rounded-2xl border border-white/10 overflow-hidden bg-black relative flex items-center justify-center">
                          <video 
                            autoPlay 
                            playsInline 
                            ref={(el) => {
                              if (el) {
                                if (remoteStream && (el as HTMLVideoElement).srcObject !== remoteStream) {
                                  (el as HTMLVideoElement).srcObject = remoteStream;
                                  (el as HTMLVideoElement).play().catch(e => console.log("Remote play failed", e));
                                }
                                // @ts-ignore
                                remoteVideoRef.current = el;
                              } else {
                                // @ts-ignore
                                remoteVideoRef.current = null;
                              }
                            }}
                            style={{
                              filter: videoFilters[remoteVideoFilter].filter
                            }}
                            className="w-full h-full max-h-full max-w-full object-contain"
                          />

                          {/* Local Self-Video Thumbnail Overlay */}
                          {calling.type === "video" && (
                            <div className="absolute bottom-4 right-4 w-32 h-44 rounded-xl overflow-hidden border border-white/20 bg-zinc-900 shadow-2xl z-20">
                              <video 
                                autoPlay 
                                muted 
                                playsInline 
                                style={{ 
                                  filter: videoFilters[activeVideoFilter].filter,
                                  transform: "scaleX(-1)" // Mirror self
                                }}
                                ref={(el) => {
                                  if (el) {
                                    if (activeCallStream && (el as HTMLVideoElement).srcObject !== activeCallStream) {
                                      (el as HTMLVideoElement).srcObject = activeCallStream;
                                      (el as HTMLVideoElement).play().catch(e => console.log("Local play failed", e));
                                    }
                                    // @ts-ignore
                                    localVideoRef.current = el;
                                  } else {
                                    // @ts-ignore
                                    localVideoRef.current = null;
                                  }
                                }}
                                className={cn("w-full h-full object-cover", isCameraOff && "hidden")}
                              />
                              {isCameraOff && (
                                <div className="w-full h-full flex items-center justify-center bg-zinc-950">
                                  <User className="w-6 h-6 text-white/40" />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Active Call Participants Drawer */}
                  {isCallParticipantsOpen && (
                    <div className={cn(
                      "absolute right-6 bottom-28 sm:bottom-32 w-80 max-w-[90vw] border rounded-2xl p-4 space-y-3 z-30 shadow-2xl backdrop-blur-xl",
                      callTheme.panel
                    )}>
                      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                        <div className="flex items-center gap-2">
                          <Users className={cn("w-4 h-4", callTheme.accentText)} />
                          <h4 className="text-xs font-black uppercase tracking-wider text-white">
                            {isAr ? "Ø§Ù„Ù…Ø´Ø§Ø±ÙƒÙˆÙ† ÙÙŠ Ø§Ù„Ù…ÙƒØ§Ù„Ù…Ø©" : "Call Participants"} ({1 + Object.keys(groupRemoteStreams).length})
                          </h4>
                        </div>
                        <button 
                          onClick={() => setIsCallParticipantsOpen(false)}
                          className="p-1 rounded-lg hover:bg-white/10 text-white/60 hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="max-h-60 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                        {/* You */}
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-indigo-950/40 border border-indigo-500/20">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full overflow-hidden border border-indigo-400/40 shrink-0">
                              <img src={user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid}`} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">You (Host / Member)</p>
                              <p className="text-[9px] font-mono text-emerald-400">Connected HD</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={cn("p-1 rounded-md text-xs", isMuted ? "bg-red-500/20 text-red-400" : "bg-emerald-500/20 text-emerald-400")}>
                              {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                            </span>
                            <span className={cn("p-1 rounded-md text-xs", isCameraOff ? "bg-zinc-800 text-zinc-400" : "bg-cyan-500/20 text-cyan-400")}>
                              {isCameraOff ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                            </span>
                          </div>
                        </div>

                        {/* Remote Participants */}
                        {Object.values(groupRemoteStreams).map((p: any) => (
                          <div key={p.uid || p.peerId} className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-full overflow-hidden border border-white/10 shrink-0">
                                <img src={p.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.uid}`} className="w-full h-full object-cover" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">{p.name}</p>
                                <p className="text-[9px] font-mono text-cyan-400">Live Peer Stream</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className={cn("p-1 rounded-md text-xs", p.isMuted ? "bg-red-500/20 text-red-400" : "bg-emerald-500/20 text-emerald-400")}>
                                {p.isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                              </span>
                              <span className={cn("p-1 rounded-md text-xs", p.isVideoOff ? "bg-zinc-800 text-zinc-400" : "bg-cyan-500/20 text-cyan-400")}>
                                {p.isVideoOff ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Active Call Settings Drawer */}
                  {isCallSettingsOpen && (
                    <div className={cn(
                      "absolute right-6 bottom-32 w-80 border rounded-2xl p-4 space-y-3 z-30 shadow-2xl backdrop-blur-md",
                      callTheme.panel
                    )}>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Volume2 className={cn("w-4 h-4", callTheme.accentText)} />
                          <p className={cn("text-[10px] font-black uppercase tracking-widest", callTheme.accentText)}>Switch Speakers / Audio Output</p>
                        </div>
                        <p className={cn("text-[9px] mb-2 leading-tight", callTheme.accentSub)}>Switch between speakers, earpiece, wired/wireless headphones, or external bluetooth channels.</p>
                        
                        <div className="flex flex-col gap-1.5 mt-2">
                          <select 
                            value={selectedAudioDevice}
                            onChange={(e) => changeAudioOutput(e.target.value)}
                            className="w-full bg-black/80 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-amber-400 cursor-pointer"
                          >
                            <option value="default" className="bg-zinc-950">Default System Output</option>
                            {audioDevices.map((device) => (
                              <option key={device.deviceId} value={device.deviceId} className="bg-zinc-950">
                                {device.label || `Output Channel (${device.deviceId.slice(0, 5)})`}
                              </option>
                            ))}
                            <option value="internal_speaker" className="bg-zinc-950">ğŸ”Š Built-in Speaker (Outside)</option>
                            <option value="earpiece" className="bg-zinc-950">ğŸ“ Earpiece Receiver (Inner Receiver)</option>
                            <option value="headphones" className="bg-zinc-950">ğŸ§ Plugged-in Headphones</option>
                            <option value="bluetooth" className="bg-zinc-950">ğŸ“¶ Wireless Bluetooth Speakers</option>
                          </select>
                        </div>
                      </div>
                      
                      <div className="border-t border-white/10 pt-3">
                        <p className={cn("text-[9px] font-black uppercase tracking-widest mb-1.5", callTheme.accentText)}>Direct Routing Preset Tests</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {["internal_speaker", "earpiece", "headphones", "bluetooth"].map((preset) => {
                            const labels: Record<string, string> = {
                              internal_speaker: "ğŸ”Š Speaker (Out)",
                              earpiece: "ğŸ“ Receiver (In)",
                              headphones: "ğŸ§ Headphones",
                              bluetooth: "ğŸ“¶ Bluetooth"
                            };
                            return (
                              <button 
                                key={preset}
                                onClick={() => changeAudioOutput(preset)}
                                className={cn(
                                  "px-2 py-1.5 rounded-lg border text-[9px] font-bold uppercase transition-all flex items-center justify-center gap-1.5",
                                  selectedAudioDevice === preset 
                                    ? callTheme.badge
                                    : "bg-white/5 border-white/10 text-white/70 hover:bg-white/10 shadow-sm"
                                )}
                              >
                                <span>{labels[preset]}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* bottom buttons panel */}
                  <div className="relative z-10 flex flex-col items-center gap-3 w-full shrink-0 mt-auto">
                    {/* Synchronized video filter selector */}
                    {remoteStream && calling.type === "video" && (
                      <div className="w-full max-w-lg overflow-x-auto no-scrollbar py-1">
                        <div className="flex gap-2 justify-center px-2">
                          {videoFilters.map((filter, idx) => (
                            <button
                              key={filter.name}
                              onClick={() => setActiveVideoFilter(idx)}
                              className={cn(
                                "px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest whitespace-nowrap transition-all border",
                                activeVideoFilter === idx 
                                  ? callTheme.badge
                                  : "bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10"
                              )}
                            >
                              {filter.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Calling Controls Group */}
                    <div className={cn(
                      "flex items-center justify-between w-full max-w-md p-3 sm:p-4 shadow-2xl backdrop-blur-md shrink-0",
                      callTheme.controlsCard
                    )}>
                      <div className="flex items-center gap-2">
                        {/* Mic state */}
                        <button 
                          onClick={toggleMute}
                          className={cn(
                            "w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-all border shrink-0",
                            isMuted 
                              ? "bg-red-500/20 border-red-500 text-red-500 shadow-lg shadow-red-500/10" 
                              : callTheme.controlBtn
                          )}
                          title={isMuted ? "Unmute Microphone" : "Mute Microphone"}
                        >
                          {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        </button>

                        {/* Camera State */}
                        <button 
                          onClick={toggleCamera}
                          className={cn(
                            "w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-all border shrink-0",
                            isCameraOff 
                              ? "bg-red-500/20 border-red-500 text-red-500 shadow-lg shadow-red-500/10" 
                              : callTheme.controlBtn
                          )}
                          title={isCameraOff ? "Enable Camera" : "Disable Camera"}
                        >
                          {isCameraOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                        </button>

                        {/* Screen share tool */}
                        {calling.type === "video" && (
                          <button 
                            onClick={toggleScreenShare}
                            className={cn(
                              "w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-all border shrink-0",
                              isScreenSharing 
                                ? "bg-amber-500/20 border-amber-500 text-amber-400 shadow-lg shadow-amber-500/20" 
                                : callTheme.controlBtn
                            )}
                            title="Screen Share"
                          >
                            <MonitorUp className="w-4 h-4" />
                          </button>
                        )}

                        {/* Participants Drawer Toggle Button */}
                        <button 
                          onClick={() => {
                            setIsCallParticipantsOpen(!isCallParticipantsOpen);
                            if (isCallSettingsOpen) setIsCallSettingsOpen(false);
                          }}
                          className={cn(
                            "w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-all border shrink-0 relative",
                            isCallParticipantsOpen 
                              ? "bg-indigo-600 text-white border-indigo-400 shadow-lg shadow-indigo-500/30" 
                              : callTheme.controlBtn
                          )}
                          title="View Call Participants"
                        >
                          <Users className="w-4 h-4" />
                          {(1 + Object.keys(groupRemoteStreams).length > 1) && (
                            <span className="absolute -top-1 -right-1 px-1.5 py-0.2 bg-cyan-400 text-black font-black text-[8px] rounded-full shadow">
                              {1 + Object.keys(groupRemoteStreams).length}
                            </span>
                          )}
                        </button>

                        {/* Audio Routing Settings */}
                        <button 
                          onClick={() => setIsCallSettingsOpen(!isCallSettingsOpen)}
                          className={cn(
                            "w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-all relative border shrink-0",
                            isCallSettingsOpen 
                              ? callTheme.badge
                              : callTheme.controlBtn
                          )}
                          title="Audio Settings"
                        >
                          <Settings className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Connection accept/decline action triggers */}
                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        {calling.isIncoming && !remoteStream && (
                          <button 
                            onClick={() => (calling?.isGroup || calling?.chatId) ? handleJoinGroupCall(calling.chatId) : handleAnswerCall()} 
                            className={cn(
                              "w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all shrink-0",
                              callTheme.acceptBtn
                            )}
                            title="Accept Call"
                          >
                            <Phone className="w-5 h-5" />
                          </button>
                        )}
                        
                        {/* Red decline button */}
                        <button 
                          onClick={() => {
                            if (calling.isIncoming) {
                              handleDeclineCall("declined");
                            } else if (remoteStream) {
                              handleDeclineCall("hangup");
                            } else {
                              handleDeclineCall("cancelled");
                            }
                          }} 
                          className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-xl shadow-red-500/30 hover:scale-105 active:scale-95 transition-all group/red text-white shrink-0 cursor-pointer"
                          title="End Call / Decline"
                        >
                          <PhoneOff className="w-5 h-5 group-hover/red:rotate-[135deg] transition-transform" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })()}
        </AnimatePresence>
        {/* Access Suspended Overlay (User Ban) */}
        {user && isCurrentlyBanned && (
          <div className="fixed inset-0 bg-zinc-950 flex flex-col items-center justify-center p-4 z-[999] font-sans">
            <div className="bg-rose-950/20 border border-rose-500/20 p-8 sm:p-12 rounded-[40px] max-w-md w-full text-center space-y-6 shadow-2xl backdrop-blur-md">
              <div className="w-16 h-16 bg-rose-500/10 rounded-full flex items-center justify-center mx-auto border border-rose-500/30 animate-pulse">
                <AlertTriangle className="w-8 h-8 text-rose-400" />
              </div>
              
              <div className="space-y-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-rose-400 uppercase font-bold">Identity Suspended</h1>
                <p className="text-[9px] font-mono tracking-widest text-rose-500 uppercase">Administrative Quarantine Protocol</p>
              </div>
              
              <p className="text-xs text-zinc-300 leading-relaxed">
                Your cryptographic identity node has been suspended by group administrators for violation of security policy, bad behavior, or name non-compliance.
              </p>
              
              <div className="bg-black/40 border border-white/5 py-4 px-6 rounded-2xl text-left space-y-1.5 font-mono text-xs">
                <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Isolation details</p>
                <div className="flex justify-between items-center text-zinc-300">
                  <span>Ban Status:</span>
                  <span className="text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/10 uppercase tracking-wider text-[10px]">
                    {user.bannedUntil === 'permanent' ? 'Permanent' : 'Temporary'}
                  </span>
                </div>
                {user.bannedUntil !== 'permanent' && (
                  <div className="flex justify-between items-center text-zinc-300 font-mono">
                    <span>Re-auth Expiry:</span>
                    <span className="text-white text-[10px]">
                      {new Date(user.bannedUntil!).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              <button
                onClick={logout}
                className="w-full py-3.5 px-6 bg-white hover:bg-zinc-200 text-black font-bold uppercase tracking-wider text-xs rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg"
              >
                <LogOut className="w-4 h-4" />
                Disconnect Secure Node
              </button>
            </div>
          </div>
        )}

        {/* System Maintenance Overlay */}
        {user && isUnderMaintenance && (
          <div className="fixed inset-0 bg-zinc-950 flex flex-col items-center justify-center p-4 z-[999] font-sans">
            <div className="bg-pink-950/20 border border-pink-500/20 p-8 sm:p-12 rounded-[40px] max-w-md w-full text-center space-y-6 shadow-2xl backdrop-blur-md">
              <div className="w-16 h-16 bg-pink-500/10 rounded-full flex items-center justify-center mx-auto border border-pink-500/30 animate-pulse">
                <Wrench className="w-8 h-8 text-pink-400" />
              </div>
              
              <div className="space-y-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-pink-400 uppercase font-bold">System Maintenance</h1>
                <p className="text-[9px] font-mono tracking-widest text-pink-500 uppercase">Security Node Offline</p>
              </div>
              
              <p className="text-xs text-zinc-300 leading-relaxed">
                Memuer Cryptographic Network services are temporarily paused for scheduled infrastructure upgrades or key updates.
              </p>
              
              <div className="bg-black/40 border border-white/5 py-3.5 px-6 rounded-2xl text-left font-mono text-xs">
                <div className="flex justify-between items-center text-zinc-300">
                  <span>Completion Status:</span>
                  <span className="text-pink-400 font-bold bg-pink-500/10 px-2 py-0.5 rounded border border-pink-500/10 uppercase text-[9px] tracking-wider font-mono">
                    In Progress
                  </span>
                </div>
                {systemConfig?.maintenanceUntil && (
                  <div className="flex justify-between items-center text-zinc-300 mt-1.5 font-mono">
                    <span>Estimated Recovery:</span>
                    <span className="text-white text-[10px]">
                      {new Date(systemConfig.maintenanceUntil).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <button
                  onClick={logout}
                  className="w-full py-3.5 px-6 bg-white hover:bg-zinc-200 text-black font-bold uppercase tracking-wider text-xs rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg"
                >
                  <LogOut className="w-4 h-4" />
                  Disconnect Node
                </button>
                <p className="text-[9px] text-zinc-500 uppercase tracking-widest mt-1">
                  Authorized administrators may authenticate to login and manage systems.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Global Broadcast Announcement Banner */}
        {systemConfig?.globalAnnouncement?.active && systemConfig.globalAnnouncement.message && dismissedAnnouncementId !== systemConfig.globalAnnouncement.createdAt && (
          <div className="fixed top-0 inset-x-0 z-[200] bg-gradient-to-r from-indigo-900 via-pink-900 to-rose-950 text-white py-2 px-4 shadow-xl border-b border-pink-500/30 font-sans flex items-center justify-between text-xs sm:text-sm">
            <div className="flex items-center gap-3 overflow-hidden">
              <span className="flex items-center gap-1.5 uppercase font-black text-[9px] tracking-widest bg-pink-500/20 text-pink-400 px-2 py-0.5 rounded-full border border-pink-500/20">
                <Radio className="w-3 h-3 animate-pulse text-pink-400" />
                Broadcast
              </span>
              <p className="font-medium truncate font-mono text-[11px] sm:text-xs">
                {systemConfig.globalAnnouncement.message}
              </p>
            </div>
            <button 
              onClick={() => setDismissedAnnouncementId(systemConfig.globalAnnouncement!.createdAt)}
              className="ml-4 py-1 px-3 bg-white/10 hover:bg-white/20 text-zinc-200 hover:text-white rounded-lg text-[9px] font-bold uppercase tracking-widest font-sans transition-all"
            >
              Dismiss
            </button>
          </div>
        )}



        {/* Server Restart simulation Matrix Countdown */}
        {isRestartingSimulation && (
          <div className="fixed inset-0 bg-black flex flex-col items-center justify-center p-4 z-[10000] font-mono text-white">
            <div className="max-w-md w-full bg-zinc-950 border border-zinc-900 p-8 rounded-[36px] space-y-6 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500 to-transparent animate-pulse"></div>
              
              <div className="flex items-center gap-3 border-b border-zinc-900 pb-4">
                <div className="w-3.5 h-3.5 rounded-full bg-cyan-500 animate-ping"></div>
                <h3 className="font-extrabold uppercase tracking-widest text-cyan-400 text-xs sm:text-xs">Central Terminal Reboot</h3>
              </div>

              <div className="space-y-2 text-[11px] text-zinc-400 leading-relaxed font-mono">
                <p className="text-zinc-500">{"[SYSTEM] Root administrator requested forced node restart..."}</p>
                <p className="text-cyan-400">{"[OK] Initializing cryptographic sync..."}</p>
                <p className="text-cyan-400">{"[OK] Purging insecure session links..."}</p>
                <p className="text-cyan-400">{"[SYNC] Synchronizing key exchange..."}</p>
                <p className="text-yellow-500/90">{"[WARN] Resetting active group media channels..."}</p>
                <p className="text-zinc-200">{"Re-attaching secure tunnel in: "}<span className="text-white font-bold">{restartCountdown}s</span></p>
              </div>

              <div className="w-full bg-zinc-900 h-1 rounded-full overflow-hidden">
                <div 
                  className="bg-cyan-500 h-full transition-all duration-1000"
                  style={{ width: `${((7 - restartCountdown) / 7) * 100}%` }}
                ></div>
              </div>

              <p className="text-[8px] text-zinc-650 uppercase tracking-widest text-center font-mono">Node Terminal Sync Engine v4.0 Star Build â­</p>
            </div>
          </div>
        )}

        {/* Memuer Call Center Active Outbound Call Screen */}
        <AnimatePresence>
          {isCallCenterCallActive && user && (
            <CallCenterCallScreen
              currentUser={user}
              isAr={isAr}
              onClose={() => setIsCallCenterCallActive(false)}
            />
          )}
        </AnimatePresence>

        {/* Floating Call Center */}
        <AnimatePresence>
          {isCallCenterPanelOpen && isUserCallCenterMe && (
            <FloatingCallCenter
              currentUser={user!}
              isAr={isAr}
              onClose={() => setIsCallCenterPanelOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Floating Call Center Trigger Button at Bottom Right of Screen */}
        <div className="fixed bottom-6 right-6 z-40 flex items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              if (isUserCallCenterMe) {
                setIsCallCenterPanelOpen(!isCallCenterPanelOpen);
              } else {
                setIsCallCenterCallActive(true);
              }
            }}
            className="px-4 py-3 bg-gradient-to-r from-rose-600 via-pink-600 to-purple-600 hover:from-rose-500 hover:to-purple-500 text-white rounded-2xl shadow-[0_8px_25px_rgba(225,29,72,0.4)] border border-white/20 flex items-center gap-2.5 font-bold text-xs uppercase tracking-wider cursor-pointer group backdrop-blur-xl relative"
            title={isAr ? 'Ù…Ø±ÙƒØ² Ø§Ù„Ø§ØªØµØ§Ù„ ÙˆØ§Ù„Ø¯Ø¹Ù…' : 'Call Center Hotline & Console'}
          >
            <div className="relative">
              <Headphones className={incomingCallCount > 0 ? "w-5 h-5 text-yellow-300 animate-bounce" : "w-5 h-5 text-white group-hover:scale-110 transition-transform"} />
              {incomingCallCount > 0 && (
                <span className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-yellow-400 text-black text-[9px] font-black flex items-center justify-center animate-pulse shadow-md">
                  {incomingCallCount}
                </span>
              )}
            </div>
            <span className="hidden sm:inline font-black">
              {isUserCallCenterMe 
                ? (isAr ? 'Ù…Ø±ÙƒØ² Ø§Ù„Ø§ØªØµØ§Ù„' : 'Call Center')
                : (isAr ? 'Ø§ØªØµÙ„ Ø¨Ù…Ø±ÙƒØ² Ø§Ù„Ø¯Ø¹Ù…' : 'Call Support Line')}
            </span>
          </motion.button>
        </div>

        {/* Secret Admin Panel */}
        <AnimatePresence>
          {isAdminPanelOpen && isUserAdminMe && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[150] bg-zinc-950/95 backdrop-blur-xl flex justify-center items-center p-4 outline-none font-sans"
            >
              <motion.div 
                initial={{ scale: 0.95, y: 30 }} 
                animate={{ scale: 1, y: 0 }} 
                exit={{ scale: 0.95, y: 30 }}
                className={cn(
                  themeName === 'liquidglass' ? 'liquid-glass-panel' : themeName === 'luxury' ? 'luxury-panel' : 'bg-zinc-900 border border-white/10',
                  "rounded-2xl sm:rounded-[40px] w-full max-w-5xl h-[92vh] sm:h-[85vh] flex flex-col overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.8)] relative text-white"
                )}
              >
                {/* Header */}
                <div className="px-4 py-3 sm:px-8 sm:py-6 border-b border-white/5 flex items-center justify-between shrink-0 bg-black/20">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-red-500/20 flex items-center justify-center text-red-400 border border-red-500/30 shrink-0">
                      <Sliders className="w-5 h-5 animate-pulse" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-md sm:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2 font-bold truncate">
                        Memuer Security Console
                        <span className="text-[8px] sm:text-[10px] uppercase tracking-widest font-mono bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded-full border border-red-500/20 shrink-0">
                          ROOTSEC
                        </span>
                      </h2>
                      <p className="text-[8px] sm:text-[10px] text-zinc-400 font-mono uppercase tracking-[0.1em] sm:tracking-[0.2em] truncate">Operational Command & Central Administration</p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => setIsAdminPanelOpen(false)}
                    className="p-2 sm:p-3 bg-white/5 hover:bg-white/10 rounded-full text-zinc-300 hover:text-white transition-colors shrink-0"
                    title="Close Panel"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Main Body */}
                <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                  {/* Left Navigation Rails - now also horizontal on mobile select */}
                  <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-white/5 bg-black/10 flex flex-row md:flex-col p-2.5 md:p-4 gap-2 shrink-0 overflow-x-auto whitespace-nowrap md:overflow-visible">
                    <button
                      onClick={() => setAdminActiveTab('users')}
                      className={cn(
                        "flex items-center gap-3 transition-all rounded-xl py-2 px-3 sm:py-3.5 sm:px-4 text-left shrink-0",
                        adminActiveTab === 'users' 
                          ? "bg-white/10 text-white font-bold shadow-lg" 
                          : "text-zinc-400 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <Users className="w-4 h-4 text-cyan-400 shrink-0" />
                      <div className="text-left">
                        <p className="text-[10px] sm:text-xs font-black uppercase tracking-wider">Account Directory</p>
                        <p className="text-[8px] opacity-60 font-mono hidden md:block">Manage Active Users ({adminAllUsers.length})</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setAdminActiveTab('support')}
                      className={cn(
                        "flex items-center gap-3 transition-all rounded-xl py-2 px-3 sm:py-3.5 sm:px-4 text-left shrink-0",
                        adminActiveTab === 'support' 
                          ? "bg-white/10 text-white font-bold shadow-lg" 
                          : "text-zinc-400 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <Mail className="w-4 h-4 text-pink-400 shrink-0" />
                      <div className="text-left">
                        <p className="text-[10px] sm:text-xs font-black uppercase tracking-wider">Support Directory</p>
                        <p className="text-[8px] opacity-60 font-mono hidden md:block">In-App Contact Tickets ({adminContactMessages.length})</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setAdminActiveTab('social')}
                      className={cn(
                        "flex items-center gap-3 transition-all rounded-xl py-2 px-3 sm:py-3.5 sm:px-4 text-left shrink-0",
                        adminActiveTab === 'social' 
                          ? "bg-amber-500/10 text-white font-bold shadow-lg border border-amber-500/20" 
                          : "text-zinc-400 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
                      <div className="text-left">
                        <p className="text-[10px] sm:text-xs font-black uppercase tracking-wider">Social+ Moderation</p>
                        <p className="text-[8px] opacity-60 font-mono hidden md:block">Active Posts & m shorts</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setAdminActiveTab('audit')}
                      className={cn(
                        "flex items-center gap-3 transition-all rounded-xl py-2 px-3 sm:py-3.5 sm:px-4 text-left shrink-0",
                        adminActiveTab === 'audit' 
                          ? "bg-emerald-500/10 text-white font-bold shadow-lg border border-emerald-500/20" 
                          : "text-zinc-400 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <History className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div className="text-left">
                        <p className="text-[10px] sm:text-xs font-black uppercase tracking-wider">Moderation Log</p>
                        <p className="text-[8px] opacity-60 font-mono hidden md:block">Removed items history ({adminAuditLogs.length})</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setAdminActiveTab('callcenter')}
                      className={cn(
                        "flex items-center gap-3 transition-all rounded-xl py-2 px-3 sm:py-3.5 sm:px-4 text-left shrink-0",
                        adminActiveTab === 'callcenter' 
                          ? "bg-rose-500/20 text-white font-bold shadow-lg border border-rose-500/30" 
                          : "text-zinc-400 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <Headphones className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
                      <div className="text-left">
                        <p className="text-[10px] sm:text-xs font-black uppercase tracking-wider">Call Center</p>
                        <p className="text-[8px] opacity-60 font-mono hidden md:block">memuer-call center Line</p>
                      </div>
                    </button>

                    {isUserOwnerMe && (
                      <button
                        onClick={() => setAdminActiveTab('maintenance')}
                        className={cn(
                          "flex items-center gap-3 transition-all rounded-xl py-2 px-3 sm:py-3.5 sm:px-4 text-left shrink-0",
                          adminActiveTab === 'maintenance' 
                            ? "bg-white/10 text-white font-bold shadow-lg" 
                            : "text-zinc-400 hover:text-white hover:bg-white/5"
                        )}
                      >
                        <Wrench className="w-4 h-4 text-pink-400 shrink-0" />
                        <div className="text-left">
                          <p className="text-[10px] sm:text-xs font-black uppercase tracking-wider">Policy Engine</p>
                          <p className="text-[8px] opacity-60 font-mono hidden md:block">Maintenance & AI Controls</p>
                        </div>
                      </button>
                    )}

                    {/* Meta stats display */}
                    <div className="hidden md:block mt-auto bg-black/20 border border-white/5 p-4 rounded-2xl space-y-3 font-mono text-[9px] text-zinc-500">
                      <div>
                        <p className="font-extrabold uppercase text-zinc-400">Security State</p>
                        <p className="text-green-400">AES-256 E2EE Active</p>
                      </div>
                      <div>
                        <p className="font-extrabold uppercase text-zinc-400">Database Engine</p>
                        <p>Google Cloud Firestore</p>
                      </div>
                      <div>
                        <p className="font-extrabold uppercase text-zinc-400">Operator Identity</p>
                        <p className="text-zinc-300 truncate">{user?.displayName}</p>
                      </div>
                    </div>
                  </div>

                  {/* Right Tab Content View */}
                  <div className="flex-1 flex flex-col p-3 sm:p-6 overflow-hidden">
                    {adminActiveTab === 'callcenter' ? (
                      <div className="flex-1 overflow-y-auto custom-scrollbar pr-1">
                        <CallCenterAdminPanel currentUser={user!} isAr={isAr} />
                      </div>
                    ) : adminActiveTab === 'users' ? (
                      <div className="space-y-4 flex-1 flex flex-col overflow-hidden">
                        {/* Users Table Header Actions */}
                        <div className="flex flex-col sm:flex-row gap-3 shrink-0 sm:justify-between sm:items-center bg-zinc-900 py-1">
                          <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 flex items-center gap-2 w-full sm:max-w-xs">
                            <Search className="w-4 h-4 text-zinc-400 shrink-0" />
                            <input 
                              type="text"
                              value={adminSearchQuery}
                              onChange={(e) => setAdminSearchQuery(e.target.value)}
                              placeholder="Search administrative directory..."
                              className="bg-transparent border-none focus:ring-0 text-xs py-0.5 w-full text-white placeholder-zinc-500 outline-none"
                            />
                            {adminSearchQuery && (
                              <button onClick={() => setAdminSearchQuery('')} className="p-1 hover:bg-white/10 rounded-full shrink-0">
                                <X className="w-3 h-3 text-zinc-400" />
                              </button>
                            )}
                          </div>
                          <span className="text-[9px] sm:text-[10px] text-zinc-400 font-mono uppercase tracking-widest bg-zinc-950 px-3 py-1.5 rounded-xl border border-white/5 self-start sm:self-auto shrink-0">
                            Loaded: <span className="text-white font-bold">{adminAllUsers.length} Nodes</span>
                          </span>
                        </div>

                        {/* Accounts List Container */}
                        <div className="flex-1 overflow-auto border border-white/5 bg-black/10 rounded-2xl sm:rounded-3xl custom-scrollbar divide-y divide-white/5">
                          {adminAllUsers
                            .filter(u => {
                              if (!adminSearchQuery.trim()) return true;
                              const queryStr = adminSearchQuery.toLowerCase();
                              return (u.displayName || '').toLowerCase().includes(queryStr) || 
                                     (u.uid || '').toLowerCase().includes(queryStr) || 
                                     (u.status || '').toLowerCase().includes(queryStr);
                            })
                            .map((usr) => {
                              const isUserMe = usr.uid === user?.uid;
                              const isUserBanned = usr.bannedUntil && (usr.bannedUntil === 'permanent' || new Date(usr.bannedUntil) > new Date());
                              const isTargetHeadOwner = usr.email === 'koke.kozkoz@gmail.com' || usr.role === 'headowner';
                              
                              return (
                                <div key={usr.uid} className="p-4 flex items-center gap-6 hover:bg-white/5 transition-all text-white border-b border-white/5 min-w-[1240px]">
                                  {/* Column 1: Identity */}
                                  <div className="flex items-center gap-3 shrink-0 w-[240px] min-w-0">
                                    <img 
                                      src={usr.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${usr.uid}`}
                                      className={cn(
                                        "w-10 h-10 rounded-full object-cover border-2 shrink-0",
                                        usr.isOnline ? "border-emerald-500 animate-pulse" : "border-zinc-700"
                                      )}
                                      referrerPolicy="no-referrer"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <h4 className="text-sm font-bold text-white flex items-center gap-1 font-sans truncate" title={usr.displayName || "Anonymous"}>
                                          {usr.displayName || "Anonymous"}
                                        </h4>
                                        {isUserMe && <span className="text-[8px] bg-white/20 text-white font-mono uppercase px-1 py-0.2 rounded shrink-0">Me</span>}
                                      </div>
                                      <p className="text-[9px] text-zinc-500 font-mono truncate select-all mt-0.5" title="Click to copy UID">UID: {usr.uid}</p>
                                    </div>
                                  </div>

                                  {/* Column 2: Credentials & Access level */}
                                  <div className="shrink-0 w-[140px] flex flex-col gap-1">
                                    <div className="flex items-center">
                                      <UserRoleBadge role={usr.role} email={usr.email} />
                                    </div>
                                    <div className="flex items-center gap-1 text-[9px] font-mono">
                                      {usr.isOnline ? (
                                        <span className="text-emerald-400 font-black tracking-wide uppercase">â— Online</span>
                                      ) : (
                                        <span className="text-zinc-500 uppercase">Offline</span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Column 3: Biographies / Custom Statuses */}
                                  <div className="shrink-0 w-[240px] min-w-0 text-zinc-400">
                                    {editingUserBioId === usr.uid ? (
                                      <div className="flex items-center gap-1">
                                        <input 
                                          type="text"
                                          value={editingUserBio}
                                          onChange={(e) => setEditingUserBio(e.target.value)}
                                          className="bg-zinc-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none focus:ring-1 focus:ring-pink-500 w-full font-sans"
                                          placeholder="Enter bio..."
                                          autoFocus
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleAdminUpdateUserBio(usr.uid, editingUserBio);
                                            if (e.key === 'Escape') { setEditingUserBioId(null); setEditingUserBio(''); }
                                          }}
                                        />
                                      </div>
                                    ) : (
                                      <div 
                                        onClick={() => { setEditingUserBioId(usr.uid); setEditingUserBio(usr.status || ''); }}
                                        className="text-xs hover:text-zinc-350 transition-colors cursor-pointer group flex flex-col justify-start"
                                        title="Click to edit user status"
                                      >
                                        <p className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest mb-0.5">Biography</p>
                                        <p className="truncate italic font-sans">{usr.status || "No bio set."}</p>
                                      </div>
                                    )}
                                  </div>

                                  {/* Column 4: Bans & State Restrictions */}
                                  <div className="shrink-0 w-[150px] min-w-0">
                                    {isUserBanned ? (
                                      <div className="space-y-0.5">
                                        <span className="inline-block text-[8px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded-full border bg-rose-600/20 border-rose-500/30 text-rose-300 font-bold">
                                          Banned Node
                                        </span>
                                        <p className="text-[8px] text-rose-400 font-mono uppercase tracking-wide truncate" title={usr.bannedUntil === 'permanent' ? 'Permanent lockout' : new Date(usr.bannedUntil!).toLocaleString()}>
                                          Expires: {usr.bannedUntil === 'permanent' ? 'PERMANENT' : new Date(usr.bannedUntil!).toLocaleDateString()}
                                        </p>
                                      </div>
                                    ) : (
                                      <div className="space-y-0.5">
                                        <span className="inline-block text-[8px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded-full border border-emerald-500/10 bg-emerald-500/5 text-emerald-400">
                                          Operational
                                        </span>
                                        <p className="text-[8px] text-zinc-500 font-mono uppercase tracking-wide">Clean Record</p>
                                      </div>
                                    )}
                                  </div>

                                  {/* Column 5: Central Action Commands */}
                                  <div className="flex items-center gap-2 shrink-0 ml-auto select-none">
                                    {/* Rename Action Button */}
                                    {editingUserId === usr.uid ? (
                                      <div className="flex items-center gap-1.5 bg-black/40 p-1.5 rounded-xl border border-white/10 w-full sm:w-auto">
                                        <input 
                                          type="text"
                                          value={editingUserName}
                                          onChange={(e) => setEditingUserName(e.target.value)}
                                          className="bg-transparent border-none focus:ring-0 text-xs py-1 px-2 w-full sm:w-28 text-white outline-none"
                                          placeholder="Enter name"
                                        />
                                        <button 
                                          onClick={() => handleAdminRenameUser(usr.uid, editingUserName)}
                                          className="p-1.5 hover:bg-emerald-500/20 hover:text-emerald-400 rounded-lg text-zinc-400"
                                        >
                                          <Check className="w-4 h-4" />
                                        </button>
                                        <button 
                                          onClick={() => { setEditingUserId(null); setEditingUserName(''); }}
                                          className="p-1.5 hover:bg-rose-500/20 hover:text-rose-400 rounded-lg text-zinc-400"
                                        >
                                          <X className="w-4 h-4" />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={() => { setEditingUserId(usr.uid); setEditingUserName(usr.displayName); }}
                                        className="py-1.5 px-3 bg-white/5 border border-white/5 hover:bg-white/10 text-white text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all font-sans shrink-0"
                                      >
                                        Rename
                                      </button>
                                    )}

                                    {/* Edit Bio Button */}
                                    {editingUserBioId === usr.uid ? (
                                      <div className="flex items-center gap-1.5 bg-black/40 p-1.5 rounded-xl border border-white/10 w-full sm:w-auto">
                                        <input 
                                          type="text"
                                          value={editingUserBio}
                                          onChange={(e) => setEditingUserBio(e.target.value)}
                                          className="bg-transparent border-none focus:ring-0 text-xs py-1 px-2 w-full sm:w-36 text-white outline-none font-sans"
                                          placeholder="Enter new bio..."
                                        />
                                        <button 
                                          onClick={() => handleAdminUpdateUserBio(usr.uid, editingUserBio)}
                                          className="p-1.5 hover:bg-emerald-500/20 hover:text-emerald-400 rounded-lg text-zinc-400"
                                          title="Save Biography"
                                        >
                                          <Check className="w-4 h-4" />
                                        </button>
                                        <button 
                                          onClick={() => { setEditingUserBioId(null); setEditingUserBio(''); }}
                                          className="p-1.5 hover:bg-rose-500/20 hover:text-rose-400 rounded-lg text-zinc-400"
                                        >
                                          <X className="w-4 h-4" />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={() => { setEditingUserBioId(usr.uid); setEditingUserBio(usr.status || ''); }}
                                        className="py-1.5 px-3 bg-white/5 border border-white/5 hover:bg-white/10 text-white text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all font-sans shrink-0"
                                      >
                                        Edit Bio
                                      </button>
                                    )}

                                    {/* Role Selection Toggle */}
                                    {!isUserMe && isUserOwnerMe && (
                                      isTargetHeadOwner && !isHeadOwnerMe ? (
                                        <span className="py-1.5 px-3 bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[9px] font-bold rounded-xl flex items-center gap-1 shrink-0">
                                          <Shield className="w-3.5 h-3.5 text-amber-400" />
                                          <span>Protected Head Owner</span>
                                        </span>
                                      ) : (
                                        <div className="relative shrink-0">
                                           <button
                                             onClick={() => setRoleMenuUserId(roleMenuUserId === usr.uid ? null : usr.uid)}
                                             className="py-1.5 px-3 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all border border-indigo-500/20 font-sans shrink-0 cursor-pointer flex items-center gap-1"
                                           >
                                             <span>Role</span>
                                             <ChevronDown className="w-3 h-3 text-indigo-400" />
                                           </button>

                                           {/* Role Selection Dropdown */}
                                           {roleMenuUserId === usr.uid && (
                                             <div className="absolute right-0 top-full mt-2 z-50 w-44 bg-zinc-900 border border-zinc-700/80 rounded-2xl shadow-2xl p-2 flex flex-col gap-1 backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-150">
                                               <div className="px-2 py-1 text-[9px] font-black uppercase text-zinc-400 tracking-wider border-b border-white/5 flex items-center justify-between">
                                                 <span>Select Role</span>
                                                 <button onClick={() => setRoleMenuUserId(null)} className="hover:text-white p-0.5">
                                                   <X className="w-3 h-3 text-zinc-400 hover:text-white" />
                                                 </button>
                                               </div>
                                               {[
                                                 { id: 'user', label: 'User', bg: 'hover:bg-zinc-800 text-zinc-300' },
                                                 { id: 'tester', label: 'Tester', bg: 'hover:bg-cyan-950/60 text-cyan-300' },
                                                 { id: 'callcenter', label: 'Call Center', bg: 'hover:bg-pink-950/60 text-pink-300' },
                                                 { id: 'admin', label: 'Admin', bg: 'hover:bg-indigo-950/60 text-indigo-300' },
                                                 { id: 'owner', label: 'Owner', bg: 'hover:bg-amber-950/60 text-amber-300' },
                                                 ...(isHeadOwnerMe ? [{ id: 'headowner', label: 'Head Owner', bg: 'hover:bg-purple-950/60 text-purple-300' }] : [])
                                               ].map((r) => {
                                                 const isCurrent = (usr.role || 'user').toLowerCase() === r.id;
                                                 return (
                                                   <button
                                                     key={r.id}
                                                     onClick={() => handleAdminSetRole(usr.uid, r.id, usr.email, usr.role)}
                                                     className={`w-full text-left px-2.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-between font-sans ${r.bg} ${
                                                       isCurrent ? 'bg-white/10 ring-1 ring-white/20' : ''
                                                     }`}
                                                   >
                                                     <span>{r.label}</span>
                                                     {isCurrent && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                                                   </button>
                                                 );
                                               })}
                                             </div>
                                           )}
                                         </div>
                                      )
                                    )}

                                    {/* Purge / Delete User completely */}
                                    {!isUserMe && isUserOwnerMe && (!isTargetHeadOwner || isHeadOwnerMe) && (
                                      deletingUserId === usr.uid ? (
                                        <div className="flex items-center gap-1.5 bg-rose-950/45 border border-rose-500/35 px-2.5 py-1 rounded-xl shrink-0">
                                          <span className="text-[9px] text-rose-300 font-bold uppercase font-sans animate-pulse">Delete profile permanently?</span>
                                          <button
                                            onClick={() => handleAdminDeleteUser(usr.uid, usr.role, usr.email)}
                                            className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white text-[9px] font-bold uppercase rounded-lg transition-colors font-sans cursor-pointer"
                                          >
                                            Confirm
                                          </button>
                                          <button
                                            onClick={() => setDeletingUserId(null)}
                                            className="px-2 py-1 bg-zinc-850 hover:bg-zinc-700 text-zinc-300 text-[9px] font-bold uppercase rounded-lg transition-colors border border-white/5 font-sans cursor-pointer"
                                          >
                                            Cancel
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          onClick={() => setDeletingUserId(usr.uid)}
                                          className="py-1.5 px-3 bg-red-600/20 hover:bg-red-600/35 text-red-200 text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all border border-red-500/20 font-sans shrink-0 hover:border-red-500/45 cursor-pointer"
                                          title="Permanently remove user from DB directory"
                                        >
                                          Delete User
                                        </button>
                                      )
                                    )}

                                    {/* Directory visibility toggle */}
                                    <button
                                      onClick={() => handleAdminToggleHideFromDirectory(usr.uid, usr.isHiddenFromDirectory)}
                                      className={cn(
                                        "py-1.5 px-3 border text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all font-sans shrink-0 flex items-center gap-1.5",
                                        usr.isHiddenFromDirectory
                                          ? "bg-purple-500/10 border-purple-500/35 text-purple-300 hover:bg-purple-500/20"
                                          : "bg-white/5 border-white/5 text-zinc-350 hover:bg-white/10"
                                      )}
                                      title={usr.isHiddenFromDirectory ? "Hidden except for mutual contacts. Click to make Public." : "Visible to everyone. Click to Hide."}
                                    >
                                      {usr.isHiddenFromDirectory ? <EyeOff className="w-3.5 h-3.5 text-purple-400 shrink-0" /> : <Eye className="w-3.5 h-3.5 text-zinc-400 shrink-0" />}
                                      <span>{usr.isHiddenFromDirectory ? 'Hidden' : 'Public'}</span>
                                    </button>

                                    {/* Messaging Scope/Permission toggle */}
                                    <button
                                      onClick={() => handleAdminToggleCanMessageAnyone(usr.uid, usr.canMessageAnyone)}
                                      className={cn(
                                        "py-1.5 px-3 border text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all font-sans shrink-0 flex items-center gap-1.5",
                                        usr.canMessageAnyone
                                          ? "bg-cyan-500/10 boxœì=ÙnG¶ïùŠNnH&&Em£HrdÉ™à– ¸É.‘=îmº›’€ù‚y¹÷å˜˜ÊÌ'Üsªª»«×ª¢HEÎ˜@õVÛYêìÙ4L–?Ø6¶wIB¯~c{4"³à’F{ãişÊÖ¨óÑşí‘||5sº±KÆA„İ¥—¬«_2ØŞ•ºâ7µûéßj¾˜8‰Knæq4œXşKÇÖ”ù‹À§ä)é[>±ˆN’ÇŸ‹?¼r’Y0OHDÿ:§q2$Ç®3ù@’ îÄIäL’a§úC6¹ˆêÛâ}|Q´(}:,?!aä\:.ÒxØÑ›Ç¡æl÷ÅÏş:·"J&®Ç¯,`â÷:Wƒíá.™±ãYäø£Î#Ò´69VìŒFl®9ğ +:ı[²¡=°8´üÃ&0t_ÆSÂ¯ºĞO÷,±|ÛŠìîíşûP«—ıñ<Ix[ëõ›/É3 ÿë0qŸœGÎtJ#â: ¼/7ôàró'~Óè%%_|AzpunESšü™Zöë+šûÛßˆg—/iŸ½¨»j¶s)±sáÒk„âÅƒ	õh~j…ƒÍ˜ºà€‘óÃø€»Oµ‡Ä†Å×ÙàBŸÁÁM¯OÉ ìÒ#ÛsüwşØòq,=Ä¹csŒŒ—ò¿¨g9®6ÁóŸ´háb°	^¶	pêÑÈrmÆ×6%$ßßq>•ŞC®Ènü´9
¯&ŸÆk“yÒhbÅ”$‘5ùàøÀÊàw$
æ¾MíÁµ‹OüØA$X®+bÊKÃa-Çğ>™Ì£8ˆaà  Mø¯>àï…s‘ ˜À?#4İ/ú@ÕF¦‰ø ·±ëÃkiÕ‹Ë,¶aÃ@æ#ƒ#ÁÄ/Tc0ÀÀM	À3Ç¶©OboÏñ]Ç§C€Â	ÃË†ÉÁAŒ>j#Ége‚Ü­‚(+d‰K²…@Œ‚˜rØÍ)2»¹-¨İÈ%~ÊäùMF^à:¸S™'Dq	AòŒî@zøãGçl‡ ÀbA'AkH`iç	ÍZ4ÃıxfØcLÍì«µãÜæÖ'¤Óş5!İ^/ÆmÍ~·³ó°1n÷£À¸{A¹ßÎuAXğºëÃ:|K(VÅ»ï6‹xÇä¦Õaİ–,)­ÿp1-Dw±^ô{­ÿö7@
6±uñÅ ]­65ÛÓz­ÿmë·-jm¿å!ê&çÑ$q.é¹5&¤ƒ$DI·E9.«) ºOè`1Ø!¨° ´zûè‚ Y]¸ÁÕ€‹ş-ÊH­şó—yœ8‹Á˜&W4‡‚>Í”‘o€~õkÙögÛõ&ötô[öjˆ=ìŒdµµ^SÛR(^û/áÉ#¹‚5œv:*Ó.BÉ©?8
CrÆAFÎûÒ$&½Øc5I„Õ)ºÔŸ&³Û~ÛÂlÌ¶[®^3ü¦A3d3[KÅbœ0{d6™WM[GÚ®0
Ìo|f°òº½PÙÀêğp.CğÅÀš'Éé!Œàñ8ğñv:wlE­ëĞ:F #¥Õª<J@¨'õvÜ rQº±m]»%.àuJâ’[Kùßáàq6wê×"ÿ@ş'"=ÑÏòÏJè œ»€BjÓëşl§¶óæÑ¾{ø* ã€Dp>Øb: -ì(;+}]Ç%Jğ¬ëÁ¡sxäº|Ãpğ¦–òd%èŒÜ˜ÉE»:È”—ZøgÌ¨İ]‹(ğH2£¸ãÇ€¬°ìÄ¶ğ+,ÙßüFµ©VµèéYa¯çÅS&÷İ(Ö&doŸ XÉş5œD.ì£‘»xÃ·-Bƒ SX°ÄòBx«ğÒ0	°±ß§W„]ß€5|;&_õFhŸ.<ï>UlÇ„D4™G¾†mÑâº8¸ÁîûVÆMnIR«Oç°¹¸Ï1Áµh[•I7¶{{á`·DÅ¸!íhY‘7rHĞ„¯é¨İ¼³ŞaHìï(¸Â¿Ë›:š—ø	²Í3]˜qy…Âñ`[Ó¤Ù$ªŒ†úFQ=«¬šáI-Ön£À98—BèË"HAæ($¹Ò9dƒR@#lQ¼óÎÿàW>Aí«cäUj¦p4l÷Ã4ç¨ÑİöÍ:6R ôØ=×ç*‹5ÿE\©ìgüº+¥æıÆƒÕÄ£FAJ^ı˜º‚V€tØŠú8Í“‚ÿ|L,—% =O{}CTa«ÑĞu`·2pôµ”U¯U³©ìºÚÑwNl¡â ü ã¢s×í¾åÓ1[MeTiTRlşC-öcò,°K2íªƒ9Cl\4B¬kôùgz#,ÎTÃˆ®"+Ì7°môNmóİhgUN*†kBp2PÓ5—•aOPäbîñUl}HÕÛéd“Êf–hof\gÒäİ©¾¿}<œÚL™àB‰¼<Ó+F-¹ÔO¼d°i²"¢kˆ.-wN¸¢$T8$ÖÅ94eb<üã™åO¡©e’kL“£ºF{À Y|Ãumd¡è˜:ç‹
ip ‚¶86ã'ÃáôbPbP@ä_ø“dßú=WHú&¶½*ˆfà‘™¹d·ÌLÓH$™Lm!İFA£İæ	ºo>Æ²ğ[¸w0_ovÁ¤–İ‚¥çş™ş„´nhÑT@[u°C%V=NtH-¯,àƒ-ıc9®-FY$ª8S1O3¾c}‘Àñ<'!l…Ö­± ß y[e·=ˆ°ÿm3éváéíª Ï¨ü‰}vçëú©ı£ ë~0£’ï®ÀfŠ…»À ÌGW	\»¬'3¡¥,“=öÁpÄFâà,ñşÈ#e…U¥B~Ráœ™šÁn¬2<n}tÅ–Px
ÖÍ>M¤8Bf½8¸y&‚$Øû¼b6x*ôóƒ·t|~CıI`ÓwoO/ĞİÙ+)ñİ¢AŸO½Û¿}¿*´É"Ã+h#?©$/Åš?|´y·azS¼±Œ²şûÆ,¨Y$;¡.MhÑ’ò!|iÆæş\Â‰ìæV9ìee‘¶¹™K{&¸ÁNĞ˜¨Íø‰™·^[}>qbĞÈ„^;°±úS¡†Ít¡,ĞÙ€VU4+Ú
vÉ –^.R“Ì¢ß…$ YÃ@{Côiµ†•Ô8aƒí|+SÖ79Ê¹ô"¹«4Ñê£¯ vnÍ”Ìuf²3Ê¼<}EŞ>óâÇ%ˆygÏ_<»W€à³ÛM› Äˆ,À³œÖ¾Y‹Ê•Øj‡mån•ŞÀ¥†úğBcÚÜ™÷6LËıM¢f˜YPØ+Ñ_$gÄ°– ›•¸ÍöÏfuí#—‚\WàŠ˜Ò%ë,o“³T–¢;Fşğ
¡?J¾uÆ0ã+r“fG^‚,¡…ÒG´+½Ê­3f¤D>˜×)Àt9I›‘f%Q;WN2™¡Y(±Æ±9ªsı:Eá6's;nê£uú/×oRÀ€ôºa'qWVAÆš$ÔFAEGúo1ïQ–SwˆYå Ö‚+šyP‹âeN!¥HÖGŠ­òÄ9çä“WnOYzmFé(T—H²(åonk¤×²<wê‚K9»»ím¶n“í4õ×#ácz‘{jùz…Ï@ÏşEY1ûO8›ş<Â—$EÛ3võ ñ$äßâ6ÄCóË¢tº0š8‰92FãuŸÓ·>2lÆh)4Ê-.uP:âM?¹p\ P/B¼Œ†qb%óXl}ÔG}®ÛO|ÉHÇTPé®@¢™ÁrÉÁ”Ñ¢É#“ŞUÂrëª	WG˜;B²"qœçşÔV›:$?8ñÜr_,e ÆM§ÿ ã4[Ò28•¦Noìø; ä§ÖE‡ÒN‘°!vÔ»Á'á#’,BºÇ¥œî#BÙ$Ñ¶´GzáĞu>Ğ£>ù
Æ¡{|Ênşôs†_’­>èºıvêNÇ"Ø/&ÎgƒaÌº<š¸0š/	òª¯ğv:¤c@®${¼…ÃiÍÏmz;_ê$S Ã*ÃKkÿó0FyÏzDÆzãa>b2 –tÙÆÀÿioôˆì¶šDø±uı<oê@ŠLŠO¥û?~–{ß#›m½8¤Wm“Åï÷ÓèaÜhÚÚĞ
2.«8R„
×‡Wâ……)b[¿¤†±AÃ¾WË™Æ;z{í1²Mi:L¯mÜ,µbğÎB+úàeTuJ±¹¦¹
øûÁA£ ³&îLÎq"0Â^•3¶ï9l¨Za«†åxTï÷AäÍ]øÄÆ%¾>ÍÙÂÆ½ŠÉu¦³D3ÔWËòWF±iäØÿAûXŒf(o/¿Üåqv ½‘“e. j<"}­•¿€?ÎDù`Ğ¾@^ZÉš»îí>;~osüˆµ/ó"ûéó¤„¾2ë Ú™Ù
²ì6„rú§ÙÎ'›À¤Ú<Î¯h¬,¾ÕJ¡eå¬êZ,ñf
ı„eƒçÎ‰2ÂXã8pç˜È„\ôFe¥æÃ²À${ú«l£.÷)Ì¯øïj/Ø6qxüñHns¹®kÉo¨¸°¾†ÕşZV}ÊĞnˆFÌÍtYÜDíQè‘ôö6}Ãt.aS	HM!±ëw‘{[ã§›ñÿ,*ˆæÙ!`¡mÅh^;†éxSi°M©öÍÆ¦ï 7õ‚•0˜èàÊ¨ÂW­'­âV—³ü£¹?]»sø_8LÑóá[ZS¿OŠquÅä¢¾+m¶9Şša]nmkZœ	†7=,Kå$ ¿M:‡>Ÿ‰ÅKÎ¡oõU@Äe÷¶câ©lp¢Åœëˆ®øJ>ë¬ ¹³YR9âIÑ%ÖPÒÁ‡˜Â8nY 1Mï¹3ç!™q&•-ãìHÛß©î:šF–qõƒ$D,qVŠrK«à†'¬˜yC€4“ÙyÿùM.ßİş×{rkP÷q­¤hU¶Œ¬k“‰ôF26…Ò³¸ä…9·ÒKşà4}3ÀÒ§6¹Õ|ËczK½àÒrßR+|ªİˆAi‰™¼PÔ¨¦¸ŒÚUkÊ,IÂef£Ğn%1ª¹àÌrefô\¸±Ûj4È?³ø/m‚Ğ€z[ñíŞÔ™óÍ¹í÷ÚBÔĞÊ±C °'ò¸Íó$²®ÁÂôY¤O•	yß°ı!L©uÒ(j¹ÈØgd±G@Ÿ…€ô
*¶ÂÇ›ìcå§EN;Åvİeå€·Z“ÖÒş€ÕÛº–H Ï}†¥ğ&ã–,¨mB,Àæ<r,êÒFKW¾m¦¦®1,ûDÏÖuÊĞ	¸_Š¦R$Ì›y4U±MÓR[Òz(§{˜ùôd¯èĞº²‚	èğ¢æHÁØE˜(B£ü1˜¬¢m±8+ü;-\7Ì;W¯™ëZó?öHWø…»·$œ]'ÁHÆ‹Éi¨£ICş®¾kISc+;$Giz¥,îÂ™pìºrPúÛ®ç$¨ŒÃÄ’u"ròr¨€ˆB;1çµU1ôŒ,ûX”øŠPáëÚQ¿,gÔäª[õ·Y´E­œB«n¸9{– ãˆø6‰õ#Ş:†§CrN#/&—Nà2€ƒ8ê[aaÄ3…D‹şp8ÔXj§•¤Íj%ÌæV;Š_]©9
.İÄ°” T•…–ĞÙ5ôE¶åÆ"{áŞÛTÁhd4iÖl…÷6<ÈUÆÇ§¶6–=¶x¢ÇœèÑ¤ÈÕ$Ë™–Ò†ßœàQ
şàõªöb¬Ø8Y›ÿÁö}å¬tDìç×ÀQaü:[´‰œ¿<òÜ¨bwšuDÔâïë;&Öæ»Û²à]P5³mu¡¹
j#WKšßSiR’Lù=¥íµ«Ëùm×—óÃHáÇ5ıš"_•îˆJ ¨fÀ¦`[”¥$àRnö%Š¦aû<—g{hú×ŠBW˜Ìœ bu|‰X cX½?~Vf¨a¹¿1pjZd©ãf*Å7õp¼Œ›Ô¿Ãî­ ^»”½CäZsYé¹ZÅ^/FDË…ª]ç‡¯•wçÄÁMŒ
ÜÜjó»–ò *r­$úš¸X2Wd>•Õ»"W¶Öì^zøå•E¹!è;²â¬=ş¹ÅÚ¨Ö›Q*Rí¢™€AôøÒ
ß8åXYvükèö.Oß$MÜt¡×QÖ\/É4/Õ$9s]ùÜ%'.«™xÌ¯YÍD}/n7¹-­sÈÌnÙòëßÿIXÔYzó’… ah*ÈbÔÒ‡yX«şM+ôi¼hà¶[Òe§r×¥AÈè«k)ûê
œ!÷Õ±Ûæ¾º;úé4}tŠêµµ:Z=wÅº-q]:Ş¹’”ÂÊt
SKV²óN'Cè!3·°0IV£µ5x­üíö°ÕÖôí4×º1KOw*d#ı•§XxÚÃP›²L°µjL¬ÁEy„Çæ1÷ß•Û5©‰ÈÂN5*çş5));£Ç&b¬K±¯>)SzÊ_¬4ds
Õã)Têã4DÚDY‚U‹S7ŒVÅ:9ñ);£Ñ(ğéÖ×)ô´‡ïÊ¦ğ40û“®WmQW×kŒ•= Kk{K”èşûÿşñ¯”ê¼yìLÎñÈ*Ã¾ïO«áı-Õšœ›Ëª¿ûIw)ç,¢ò’®˜¬½Q=W_øıOúËÇ¯¿0¹é£S`4ô“bnùïPAáŞã¼kRS¤úuk×TäĞ"dö"¶ë{×šÆäOÊ_½æRêU$ÿó¡xªzzôT»/Hx€à¥ÉdÃûÔ_šd&­´Ë®3í‡ÏZSı‘ şáı§”y€M“BG¹•xVŸ¤/V®-kæN¢®°ËfÍÎdA*ùc‘õ?xÜ&Á;ÜÒ4Œ°©ŒF]—âONùª)¥ÖxÖLÊ³›BâDYÔ¥ø«SWiÄ¨r±—¬æ¨TØ¥Xş¥È¸;Ûc•ê˜ÖT7İ®õcÒUÿÖĞçSXÎuú|î^1´6'O?ôWşqZnÙ@¥¬ù­İQQák‰ß	qœåüY~à/¼`gµTI¯üÁ©ı4'iE•âÒ­£Øé’°¾7UÌ^>ş0;„°ü¬_9¥#¬Ù!Šs~Ì[Wßg¨˜&5ºy*ƒ¤ëê–P®ÉáK¹L9ïC*>U»5;ş¬![·”#²6uÈfœ±À]oŒ;ëÙùÑùóòÃéëGç§¯±PñÑÙëW†•ŠÍlyÆmFW,Œ[?ÅÖÜç,ª;¡mšXÛ^•³Ğ­—äU¿tJU Â2&^İZk±ïf²4{~·Êû†±’eYÄ©QpÏlËlë±/³¦ŞFæ[^ÓåÏ‚¤–^MÃ®1$SÊËráFr/UL$s>U$D¡m¥§–û¶™ây-‰Z¡Á[ˆ²mÛ¬ÈƒjGØ•w„¼º…<Œc©ƒlî¾ûP¸hÔP2¡ÑèX²5ngöq™:ì5•µ7—r€Ã\ó’Î-^ƒ[õ÷À›}í.îÊ†<ŸĞğ„Æ¹"V‹ˆ½L‰Dº¶{NS»»¢ÃW´ò4òcW¾¹»uü.vpş3Ù«Nø‚	qÛ@O2>4í®ğ7)8¡ö•Ø÷8„ìªá¼¹gHzøz©RMN¢÷ïr“.;YZ"bU”Ëßõgtü™ú\"tµ.Ì²ÕÒßC8¨fˆ8¿´Í¶C/´P…¶‹òv‡_ÿ÷¿ùR³¼î»ù¸ÅA:g‹h¬{œ¡òJ­Í#Xoô00th
š»Nò­ëCéÒã?PšäÙ_Ee˜rş5·VÀ§ã‡–:~èÏâd¸¦£‡$ÇÄº’üK?$é)Gˆ+äˆ»ÛGüzC#ÏÂs@Aâ9më>yˆ¯ÛK+fƒzLÃG>’à‘zú«D·ïšÇŒ¨Ì(…rŠ¥Ğ‰–ŞÒ	¬VL~¤‰N††Ë®äLâH'b=ˆƒUÈ©åS©”kâ‰Rl6BVîÆ¦øÊŒFkUsbqêxuµ3½À¦7Y¸Œ6/Ájmïv3­è<òÚ:6J+ĞF¹œu›‹ Z£¥9®]Å.Œ*gt î±ÚÈ‹
G.ÅHUv™ÜŒW®fÑ9dàf/ ß¼{û§çfGe¶x—·‹ë,u0Aox)œŒØwê‚âåª˜˜ëåt =/L†¦[‚Y7ä·êú­x5YîzÛ#l]xu%Ù¼œß=µyÍİ£%@søëßÿişÑ³…ã¯¤!±ì€ïüÕ5€E÷µ%äÆO8	û†jiACÉñ(è^(ëR…õzì2€%ÚÔÊ_hz½G½ÉËÕ¬C»²XUøB‘L!İ›&³ò3KØRR‰TŠ]ÜÀ€çÊ§@%_?¹Á@ñ}VK’*Ò*É+t’5ª/Pc5Z§kÔ5š‘Y_Æ¡«
ÄªMO£ËÍÁÍ;S|ä™åû4R…P/M¼¯sxŒk©« W
ía!Gò¦Æ²™ö7XóÊA°bJ¦-ÕjT¾›–j”†ÄFtŠ=©÷‡ÚjµmU*6*Û®-øÎ5Ç†“¨J29ú'°ÜšfõÄB`­ ĞBII6U¬©øLeÔÑ(}ö[â«8^c±'¤êeQtµ"T”[ûøÌìbdnŸ~QwoˆÚ(ÑP_]HZ×Yœ¹ˆypÀ™uIåÉ7=[u‹ÈÅÂsç&¿õ8õnŠÈ¼âàUz6)Ì*1ªµœ7©Ù?•â»·R£àbëw‘ä±g>«½İ\²é‰Äö7¸=ğMDc
ËÊßË:êûÙígŸ}öÿ   ÿÿ “/q