import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Check, X, ShieldAlert, Radio, RefreshCw, ChevronUp, ChevronDown, Bell, Megaphone, Terminal } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export interface MonthlyAnnouncementData {
  active: boolean;
  title: string;
  status: 'loading' | 'announced';
  createdAt: number;
  monthKey: string;
  author?: string;
}

interface MonthlyUpdateReminderProps {
  currentUserEmail?: string | null;
  systemConfigAnnouncement?: MonthlyAnnouncementData | null;
  onAnnounceSuccess?: () => void;
}

export const MonthlyUpdateReminder: React.FC<MonthlyUpdateReminderProps> = ({
  currentUserEmail,
  systemConfigAnnouncement,
  onAnnounceSuccess,
}) => {
  const isDev = currentUserEmail?.toLowerCase() === 'koke.kozkoz@gmail.com';

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const isFirstDayOfMonth = now.getDate() === 1;

  // Dev Reminder State
  const [showDevPrompt, setShowDevPrompt] = useState(false);
  const [promptStep, setPromptStep] = useState<'prompt' | 'making_announcement' | 'declined'>('prompt');
  const [isPublishing, setIsPublishing] = useState(false);
  
  // Public Announcement State
  const [isAnnouncementMinimized, setIsAnnouncementMinimized] = useState(false);
  const [isDismissedByPublicSession, setIsDismissedByPublicSession] = useState(false);

  // Check whether to show the dev reminder automatically on the 1st of the month
  useEffect(() => {
    if (!isDev) {
      setShowDevPrompt(false);
      return;
    }

    const dismissedKey = `memuer_monthly_reminder_${currentMonthKey}`;
    const storedStatus = localStorage.getItem(dismissedKey);

    // If today is the 1st of the month and dev hasn't answered yet, show it automatically!
    if (isFirstDayOfMonth && !storedStatus) {
      setShowDevPrompt(true);
      setPromptStep('prompt');
    }
  }, [isDev, isFirstDayOfMonth, currentMonthKey]);

  // Dev Action: Click "No"
  const handleNo = () => {
    setPromptStep('declined');
    const dismissedKey = `memuer_monthly_reminder_${currentMonthKey}`;
    localStorage.setItem(dismissedKey, 'declined');

    setTimeout(() => {
      setShowDevPrompt(false);
      setPromptStep('prompt');
    }, 2200);
  };

  // Dev Action: Click "Yes"
  const handleYes = async () => {
    setPromptStep('making_announcement');
    setIsPublishing(true);

    try {
      // Step 1: Smooth delay showing "ok making announcement..." with the glowing loading state
      await new Promise((resolve) => setTimeout(resolve, 1400));

      // Step 2: Publish official announcement to Firestore so it shows to public & dev
      const configRef = doc(db, 'system', 'config');
      await setDoc(
        configRef,
        {
          monthlyUpdateAnnouncement: {
            active: true,
            title: 'A new updates is coming to Memuer',
            status: 'loading',
            createdAt: Date.now(),
            monthKey: currentMonthKey,
            author: currentUserEmail || 'koke.kozkoz@gmail.com',
          },
        },
        { merge: true }
      );

      const dismissedKey = `memuer_monthly_reminder_${currentMonthKey}`;
      localStorage.setItem(dismissedKey, 'announced');

      if (onAnnounceSuccess) {
        onAnnounceSuccess();
      }

      // Smoothly hide dev prompt dialog as the public announcement appears
      setTimeout(() => {
        setShowDevPrompt(false);
        setPromptStep('prompt');
        setIsPublishing(false);
      }, 1000);
    } catch (err) {
      console.error('Error publishing monthly update announcement:', err);
      setIsPublishing(false);
    }
  };

  // Dev Action: Manually dismiss / end the public announcement
  const handleDevDismissPublicAnnouncement = async () => {
    try {
      const configRef = doc(db, 'system', 'config');
      await setDoc(
        configRef,
        {
          monthlyUpdateAnnouncement: {
            active: false,
            title: 'A new updates is coming to Memuer',
            status: 'loading',
            createdAt: Date.now(),
            monthKey: currentMonthKey,
            author: currentUserEmail || 'koke.kozkoz@gmail.com',
          },
        },
        { merge: true }
      );
    } catch (err) {
      console.error('Error deactivating announcement:', err);
    }
  };

  // Dev Action: Re-trigger test prompt anytime
  const handleDevTriggerTestPrompt = () => {
    setPromptStep('prompt');
    setShowDevPrompt(true);
  };

  const isPublicAnnouncementActive =
    !!systemConfigAnnouncement?.active && !isDismissedByPublicSession;

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. DEV ONLY: AUTOMATIC / TEST MONTHLY REMINDER ("Can I get an update boss?🥺") */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {isDev && showDevPrompt && (
          <motion.div
            initial={{ opacity: 0, y: -70, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -70, scale: 0.95 }}
            transition={{ type: 'spring', damping: 22, stiffness: 280 }}
            className="fixed top-3 sm:top-5 left-1/2 -translate-x-1/2 w-[94%] max-w-lg z-[10000] pointer-events-auto"
          >
            <div className="relative rounded-3xl bg-zinc-950/95 border border-emerald-500/80 shadow-[0_0_40px_rgba(34,197,94,0.65),0_0_90px_rgba(34,197,94,0.25)] backdrop-blur-2xl p-5 sm:p-6 overflow-hidden animate-green-glow-loading text-white">
              {/* Animated Glowing Loading Scanline Bar on Top */}
              <div className="absolute top-0 inset-x-0 h-1.5 overflow-hidden bg-emerald-950/50">
                <div className="w-full h-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-loading-scanline" />
              </div>

              {/* Ambient radial green halo */}
              <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-48 h-48 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

              {promptStep === 'prompt' && (
                <div className="space-y-4 relative z-10">
                  {/* Top Badge & Close button */}
                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] sm:text-[11px] font-black uppercase tracking-widest shadow-[0_0_12px_rgba(34,197,94,0.4)]">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      <span>👑 Dev Protocol • 1st of Month</span>
                    </div>

                    <button
                      onClick={() => setShowDevPrompt(false)}
                      className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                      title="Close"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Main Boss Prompt Message */}
                  <div className="text-center sm:text-left space-y-1.5 pt-1">
                    <h2 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center justify-center sm:justify-start gap-2 drop-shadow-[0_0_16px_rgba(74,222,128,0.7)]">
                      <span>Can I get an update boss?🥺</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-300 font-medium leading-relaxed font-sans">
                      It's time for the monthly release check-in. Would you like to broadcast the official upcoming update announcement to all Memuer users?
                    </p>
                  </div>

                  {/* Two Options: YES and NO */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    {/* NO Option */}
                    <button
                      onClick={handleNo}
                      className="py-2.5 px-4 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-95 border border-white/15 text-zinc-300 hover:text-white text-xs sm:text-sm font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <X className="w-4 h-4 text-zinc-400" />
                      <span>No</span>
                    </button>

                    {/* YES Option with glowing green aura */}
                    <button
                      onClick={handleYes}
                      className="py-2.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-400 hover:from-emerald-400 hover:to-green-300 active:scale-95 text-zinc-950 font-black text-xs sm:text-sm uppercase tracking-wider transition-all cursor-pointer shadow-[0_0_25px_rgba(34,197,94,0.7)] flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Yes</span>
                    </button>
                  </div>
                </div>
              )}

              {/* State when YES is pressed: "ok making announcement" with green-to-white loading */}
              {promptStep === 'making_announcement' && (
                <div className="py-6 px-2 flex flex-col items-center justify-center text-center space-y-4 relative z-10">
                  <div className="relative w-14 h-14 rounded-2xl bg-emerald-950/80 border border-emerald-400 flex items-center justify-center shadow-[0_0_30px_rgba(34,197,94,0.8)]">
                    <RefreshCw className="w-7 h-7 text-emerald-300 animate-spin" />
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full animate-ping" />
                  </div>

                  <div className="space-y-1">
                    <p className="text-base sm:text-lg font-black tracking-wide text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.8)] animate-pulse">
                      Ok making announcement...
                    </p>
                    <p className="text-xs text-emerald-300 font-medium">
                      Publishing official update pipeline to public feed...
                    </p>
                  </div>

                  {/* Transitioning Loading Progress Bar */}
                  <div className="w-full max-w-xs h-2 bg-zinc-900 rounded-full overflow-hidden border border-emerald-500/30 p-0.5">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-white to-emerald-400 animate-loading-scanline" />
                  </div>
                </div>
              )}

              {/* State when NO is pressed */}
              {promptStep === 'declined' && (
                <div className="py-5 px-2 flex flex-col items-center justify-center text-center space-y-2 relative z-10">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-xl">
                    🫡
                  </div>
                  <p className="text-sm font-bold text-white">
                    Understood boss! 🫡
                  </p>
                  <p className="text-xs text-zinc-400">
                    Will check back on the 1st of next month.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 2. OFFICIAL PUBLIC ANNOUNCEMENT (FOR PUBLIC AND FOR DEV)                  */}
      {/* "A new updates is coming to Memuer" with green glow to white loading anim */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {isPublicAnnouncementActive && (
          <motion.div
            initial={{ opacity: 0, y: -60 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -60 }}
            transition={{ type: 'spring', damping: 24, stiffness: 260 }}
            className="fixed top-2 sm:top-3 left-1/2 -translate-x-1/2 w-[95%] max-w-3xl z-[9990] pointer-events-auto"
          >
            {/* Minimized Pill View */}
            {isAnnouncementMinimized ? (
              <div className="relative rounded-2xl bg-zinc-950/90 border border-emerald-400/60 shadow-[0_0_25px_rgba(34,197,94,0.45)] backdrop-blur-xl px-4 py-2 flex items-center justify-between gap-3 text-white animate-green-to-white-glow">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                  <span className="text-xs font-black tracking-wide truncate">
                    A new updates is coming to Memuer
                  </span>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-white/15 text-white shrink-0 animate-pulse">
                    Loading...
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setIsAnnouncementMinimized(false)}
                    className="p-1 hover:bg-white/15 rounded-lg text-zinc-300 hover:text-white transition-colors"
                    title="Expand announcement"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setIsDismissedByPublicSession(true)}
                    className="p-1 hover:bg-white/15 rounded-lg text-zinc-400 hover:text-white transition-colors"
                    title="Dismiss"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              /* Full Official Announcement Card */
              <div className="relative rounded-3xl bg-zinc-950/95 border border-emerald-400/90 shadow-[0_0_35px_rgba(34,197,94,0.55),0_0_70px_rgba(255,255,255,0.25)] backdrop-blur-2xl p-4 sm:p-5 overflow-hidden text-white animate-green-to-white-glow">
                {/* Green-Glow to White Animated Scanline Loading Bar */}
                <div className="absolute top-0 inset-x-0 h-1.5 overflow-hidden bg-black/60">
                  <div className="w-full h-full animate-green-to-white-scanline" />
                </div>

                {/* Subtle Ambient Shimmer */}
                <div className="absolute -top-12 -right-12 w-48 h-48 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-white/10 rounded-full blur-3xl pointer-events-none" />

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left Side: Official Icon + Announcement Header & Loading Status */}
                  <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
                    {/* Glowing Emblemed Badge with Green-to-White Aura */}
                    <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-950/90 via-zinc-900 to-black border border-emerald-400/70 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(34,197,94,0.5)]">
                      <Sparkles className="w-6 h-6 text-emerald-400 animate-pulse" />
                      <div className="absolute inset-0 rounded-2xl border border-white/30 animate-ping opacity-25 pointer-events-none" />
                    </div>

                    <div className="space-y-1">
                      {/* Top Meta Line: Official Badges */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                          <Radio className="w-3 h-3 animate-pulse text-emerald-400" />
                          Official Announcement
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest hidden sm:inline">
                          • System Broadcast
                        </span>
                      </div>

                      {/* Primary Announcement Title */}
                      <h2 className="text-base sm:text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-white to-emerald-200 drop-shadow-[0_0_18px_rgba(255,255,255,0.7)] flex items-center gap-2">
                        <span>A new updates is coming to Memuer</span>
                      </h2>

                      {/* Smooth Transition to "Loading" Status Bar */}
                      <div className="flex items-center gap-3 pt-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-zinc-200">
                          <RefreshCw className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
                          <span className="tracking-wide">loading</span>
                          <span className="inline-flex gap-0.5 text-emerald-400">
                            <span className="animate-bounce delay-100">.</span>
                            <span className="animate-bounce delay-200">.</span>
                            <span className="animate-bounce delay-300">.</span>
                          </span>
                        </div>
                        <span className="text-[11px] text-zinc-400 hidden sm:inline">
                          Deployment and feature packages preparing
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Dev Controls & User Window Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center pt-2 md:pt-0 border-t md:border-t-0 border-white/10 w-full md:w-auto justify-between md:justify-end">
                    {/* Special Dev Controls (Visible ONLY to koke.kozkoz@gmail.com) */}
                    {isDev && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleDevDismissPublicAnnouncement}
                          className="px-2.5 py-1 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1"
                          title="Dev Only: End announcement in Firestore"
                        >
                          <X className="w-3 h-3" />
                          <span>End Broadcast</span>
                        </button>
                      </div>
                    )}

                    {/* Window Controls */}
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setIsAnnouncementMinimized(true)}
                        className="p-1.5 hover:bg-white/15 text-zinc-300 hover:text-white rounded-xl transition-colors cursor-pointer"
                        title="Minimize"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => setIsDismissedByPublicSession(true)}
                        className="p-1.5 hover:bg-white/15 text-zinc-400 hover:text-white rounded-xl transition-colors cursor-pointer"
                        title="Dismiss for session"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Animated Loading Track (Green Glow to White Loading Transition) */}
                <div className="mt-3.5 pt-2.5 border-t border-white/10">
                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 mb-1.5">
                    <span className="flex items-center gap-1.5 text-emerald-300 font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Update Engine Status
                    </span>
                    <span className="text-zinc-300 font-semibold uppercase tracking-wider">
                      Transitioning: Loading
                    </span>
                  </div>
                  <div className="w-full h-2 bg-zinc-900/90 rounded-full overflow-hidden border border-emerald-500/30 p-[1px]">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-white to-emerald-400 animate-green-to-white-scanline" />
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 3. DEV ONLY: QUICK TRIGGER FLOATING BADGE FOR TESTING ANYTIME             */}
      {/* ========================================================================= */}
      {isDev && !showDevPrompt && (
        <div className="fixed bottom-4 left-4 z-[9999] pointer-events-auto">
          <button
            onClick={handleDevTriggerTestPrompt}
            className="group px-3 py-1.5 rounded-2xl bg-zinc-950/90 hover:bg-zinc-900 border border-emerald-500/40 hover:border-emerald-400 text-emerald-400 text-[10px] font-black uppercase tracking-wider shadow-[0_0_18px_rgba(34,197,94,0.35)] hover:shadow-[0_0_25px_rgba(34,197,94,0.6)] backdrop-blur-xl transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            title="Simulate / Test Monthly 1st of Month Update Prompt"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span>Test 1st Month Prompt</span>
          </button>
        </div>
      )}
    </>
  );
};
