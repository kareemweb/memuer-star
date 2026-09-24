import React, { useState, useEffect } from 'react';
import { Sparkles, Check, X, Bell, RefreshCw, Radio, ShieldCheck, ChevronRight, Info, AlertCircle, Wrench, ArrowUpRight, Flame, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, updateDoc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { MonthlyUpdateAnnouncement, MonthlyUpdateReminder } from '../types';

interface MonthlyUpdateManagerProps {
  currentUserEmail?: string | null;
  userRole?: string;
  monthlyAnnouncement?: MonthlyUpdateAnnouncement | null;
  monthlyReminder?: MonthlyUpdateReminder | null;
}

const DEV_EMAIL = 'koke.kozkoz@gmail.com';

export function MonthlyUpdateManager({
  currentUserEmail,
  userRole,
  monthlyAnnouncement,
  monthlyReminder
}: MonthlyUpdateManagerProps) {
  // Check if current user is the Head Owner (strictly koke.kozkoz@gmail.com or role 'headowner')
  const isHeadOwner = (
    currentUserEmail?.trim().toLowerCase() === DEV_EMAIL.toLowerCase() ||
    userRole?.toLowerCase() === 'headowner'
  );

  // Date and monthly cycle detection
  const currentDate = new Date();
  const currentDay = currentDate.getDate(); // 1-31
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const currentMonthName = monthNames[currentDate.getMonth()];
  const currentYear = currentDate.getFullYear();
  const currentMonthKey = `${currentMonthName}-${currentYear}`;

  // Dev simulation state for testing regardless of calendar date
  const [simulateFirstOfMonth, setSimulateFirstOfMonth] = useState<boolean>(() => {
    return localStorage.getItem('memuer_simulate_first_of_month') === 'true';
  });

  // Reminder interaction state: 'idle' | 'making_announcement' | 'snoozed_10_days' | 'dismissed'
  const [reminderState, setReminderState] = useState<'idle' | 'making_announcement' | 'snoozed_10_days' | 'dismissed'>('idle');
  const [showDevControls, setShowDevControls] = useState<boolean>(false);
  const [isOfficialModalOpen, setIsOfficialModalOpen] = useState<boolean>(false);
  const [isAnnouncementMinimized, setIsAnnouncementMinimized] = useState<boolean>(false);

  // Transition state for public announcement: morphing between title and "loading"
  const [announcementPhase, setAnnouncementPhase] = useState<'title' | 'loading'>('title');

  // Determine if reminder prompt should show to dev / head owner:
  const [isDevReminderVisible, setIsDevReminderVisible] = useState<boolean>(false);

  // Listen for custom trigger event (e.g. from Admin Panel Head Owner testing tool)
  useEffect(() => {
    const handleTrigger = () => {
      localStorage.removeItem('memuer_reminder_snoozed_until');
      localStorage.removeItem(`memuer_reminder_dismissed_${currentMonthKey}`);
      setReminderState('idle');
      setIsDevReminderVisible(true);
    };

    window.addEventListener('memuer:trigger-monthly-reminder', handleTrigger);
    return () => window.removeEventListener('memuer:trigger-monthly-reminder', handleTrigger);
  }, [currentMonthKey]);

  useEffect(() => {
    if (!isHeadOwner) {
      setIsDevReminderVisible(false);
      return;
    }

    const snoozedUntilStr = localStorage.getItem('memuer_reminder_snoozed_until');
    const snoozedUntil = snoozedUntilStr ? parseInt(snoozedUntilStr, 10) : 0;
    const now = Date.now();

    const isSnoozed = snoozedUntil > 0 && now < snoozedUntil;
    const tenDaysPassed = snoozedUntil > 0 && now >= snoozedUntil;
    const isFirstDay = currentDay === 1;
    const dismissedForMonth = localStorage.getItem(`memuer_reminder_dismissed_${currentMonthKey}`);

    if (reminderState === 'idle') {
      if (simulateFirstOfMonth) {
        setIsDevReminderVisible(true);
      } else if (tenDaysPassed) {
        // 10 days elapsed! Prompt boss again
        localStorage.removeItem('memuer_reminder_snoozed_until');
        setIsDevReminderVisible(true);
      } else if (isFirstDay && !isSnoozed && dismissedForMonth !== 'dismissed') {
        setIsDevReminderVisible(true);
      }
    }
  }, [isHeadOwner, currentDay, simulateFirstOfMonth, reminderState, currentMonthKey]);

  // Smooth cycling transition between "A new updates is coming to Memuer" and "loading"
  useEffect(() => {
    if (!monthlyAnnouncement?.active) return;

    // Cycle smoothly between title and loading representation
    const interval = setInterval(() => {
      setAnnouncementPhase((prev) => (prev === 'title' ? 'loading' : 'title'));
    }, 4000);

    return () => clearInterval(interval);
  }, [monthlyAnnouncement?.active]);

  // Handle "Yes" clicked by Boss / Dev
  const handleDevYes = async () => {
    setReminderState('making_announcement');

    try {
      // 1. Prepare target announcement payload
      const upcomingMonth = currentDay >= 25 ? monthNames[(currentDate.getMonth() + 1) % 12] : currentMonthName;
      const releaseTitle = "A new updates is coming to Memuer";

      const announcementPayload: MonthlyUpdateAnnouncement = {
        active: true,
        title: releaseTitle,
        status: 'loading',
        subtitle: `Official ${upcomingMonth} ${currentYear} Major Release`,
        monthKey: `${upcomingMonth} ${currentYear}`,
        version: "Memuer v4.5 Star Build",
        createdAt: Date.now(),
        createdBy: DEV_EMAIL,
        features: [
          "End-to-End Encryption protocol hardening (E2EE v3)",
          "Ultra-low latency audio/video WebRTC mesh engine",
          "Liquid Glass & Cyber Star ambient UI enhancements",
          "Enhanced Social+ reels, stories, and feed interactions",
          "Next-Gen AI Core & intelligent chat assistant upgrades"
        ]
      };

      // 2. Save to Firestore system config
      const systemRef = doc(db, 'system', 'config');
      await updateDoc(systemRef, {
        monthlyUpdateAnnouncement: announcementPayload,
        monthlyUpdateReminder: {
          lastPromptedMonth: currentMonthKey,
          status: 'announced',
          updatedAt: new Date().toISOString()
        }
      });

      // 3. Mark as announced in localStorage for this month
      localStorage.setItem(`memuer_reminder_dismissed_${currentMonthKey}`, 'dismissed');

      // 4. Brief delay to display "Ok making announcement..." animation before closing reminder
      setTimeout(() => {
        setIsDevReminderVisible(false);
        setReminderState('idle');
        setIsAnnouncementMinimized(false);
      }, 2200);

    } catch (err) {
      console.error("Failed to publish monthly update announcement:", err);
      // Fallback update
      try {
        const systemRef = doc(db, 'system', 'config');
        await setDoc(systemRef, {
          monthlyUpdateAnnouncement: {
            active: true,
            title: "A new updates is coming to Memuer",
            status: 'loading',
            monthKey: `${currentMonthName} ${currentYear}`,
            createdAt: Date.now(),
            createdBy: DEV_EMAIL
          }
        }, { merge: true });
        setIsDevReminderVisible(false);
      } catch (innerErr) {
        handleFirestoreError(innerErr, OperationType.UPDATE, 'system/config');
      }
    }
  };

  // Handle "No" clicked by Boss / Dev - tells boss it will remind after 10 days
  const handleDevNo = async () => {
    setReminderState('snoozed_10_days');
    const tenDaysFromNow = Date.now() + (10 * 24 * 60 * 60 * 1000);
    localStorage.setItem('memuer_reminder_snoozed_until', String(tenDaysFromNow));
    localStorage.setItem(`memuer_reminder_dismissed_${currentMonthKey}`, 'dismissed');

    try {
      const systemRef = doc(db, 'system', 'config');
      await updateDoc(systemRef, {
        'monthlyUpdateReminder.status': 'snoozed_10_days',
        'monthlyUpdateReminder.nextReminderAt': tenDaysFromNow,
        'monthlyUpdateReminder.lastDeclinedAt': Date.now()
      });
    } catch (err) {
      console.error("Failed to update reminder status in Firestore:", err);
    }

    setTimeout(() => {
      setIsDevReminderVisible(false);
      setReminderState('idle');
    }, 2800);
  };

  // Dev: Manually trigger reminder again anytime
  const handleForceTriggerReminder = () => {
    localStorage.removeItem('memuer_reminder_snoozed_until');
    localStorage.removeItem(`memuer_reminder_dismissed_${currentMonthKey}`);
    setReminderState('idle');
    setIsDevReminderVisible(true);
  };

  // Dev: Toggle simulation of 1st of Month
  const handleToggleSimulateFirst = () => {
    const nextVal = !simulateFirstOfMonth;
    setSimulateFirstOfMonth(nextVal);
    localStorage.setItem('memuer_simulate_first_of_month', String(nextVal));
    if (nextVal) {
      localStorage.removeItem('memuer_reminder_snoozed_until');
      localStorage.removeItem(`memuer_reminder_dismissed_${currentMonthKey}`);
      setReminderState('idle');
      setIsDevReminderVisible(true);
    }
  };

  // Dev: Deactivate / Remove Announcement
  const handleDeactivateAnnouncement = async () => {
    try {
      const systemRef = doc(db, 'system', 'config');
      await updateDoc(systemRef, {
        'monthlyUpdateAnnouncement.active': false
      });
    } catch (err) {
      console.error("Failed to deactivate announcement:", err);
    }
  };

  return (
    <>
      {/* ============================================================== */}
      {/* 1. DEV AUTOMATIC MONTHLY UPDATE REMINDER (koke.kozkoz@gmail.com) */}
      {/* Pinned strictly on top of the screen with vibrant green glow   */}
      {/* ============================================================== */}
      <AnimatePresence>
        {isHeadOwner && isDevReminderVisible && (
          <motion.div
            initial={{ y: -90, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -90, opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
            className="fixed top-3 sm:top-5 left-1/2 -translate-x-1/2 w-[95%] max-w-lg z-[10000] pointer-events-auto"
          >
            <div className="relative rounded-3xl p-[2px] bg-gradient-to-r from-emerald-500 via-green-400 to-emerald-600 animate-green-glow-loading shadow-[0_0_40px_rgba(34,197,94,0.7),0_0_80px_rgba(34,197,94,0.3)] overflow-hidden">
              {/* Animated top/bottom loading scanline */}
              <div className="absolute top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-transparent via-white to-transparent animate-loading-scanline opacity-95" />
              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-200 to-transparent animate-loading-scanline opacity-75" />

              <div className="relative bg-zinc-950/95 backdrop-blur-3xl rounded-[22px] p-5 sm:p-6 flex flex-col gap-3.5 text-white border border-emerald-500/40">
                {/* Header bar */}
                <div className="flex items-center justify-between gap-2 border-b border-emerald-500/20 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 font-mono flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                      Monthly Update Protocol • {currentDay === 1 ? '1st of Month Detected' : 'Dev 1st-of-Month Cycle'}
                    </span>
                  </div>

                  <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/40">
                    Head Owner: {DEV_EMAIL}
                  </span>
                </div>

                {/* Main message area */}
                {reminderState === 'making_announcement' ? (
                  <div className="py-3 flex items-center gap-4 animate-fade-in">
                    <div className="relative w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center shrink-0 animate-green-to-white-glow">
                      <RefreshCw className="w-6 h-6 text-emerald-300 animate-spin" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-base sm:text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-white to-emerald-200 animate-pulse flex items-center gap-2 font-display">
                        ok making announcement...
                      </h4>
                      <p className="text-xs text-emerald-300/90 font-medium">
                        Broadcasting official announcement to all Memuer users...
                      </p>
                    </div>
                  </div>
                ) : reminderState === 'snoozed_10_days' ? (
                  <div className="py-3.5 px-1 flex items-center gap-4 animate-fade-in">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0 text-2xl shadow-inner select-none animate-bounce">
                      🫡
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-base sm:text-lg font-black text-white font-display">
                        Understood boss! 🫡
                      </h4>
                      <p className="text-xs sm:text-sm text-emerald-300 font-semibold">
                        I will remind you again in 10 days.
                      </p>
                      <p className="text-[10px] text-zinc-400 font-mono">
                        Next check: {new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start sm:items-center gap-3.5 py-1">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center shrink-0 text-2xl shadow-inner select-none animate-pulse">
                      🥺
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base sm:text-lg font-black tracking-tight text-white font-display flex items-center gap-2 drop-shadow-[0_0_15px_rgba(74,222,128,0.6)]">
                        <span>"Can I get an update boss?🥺"</span>
                      </h3>
                      <p className="text-xs text-zinc-300 font-medium leading-relaxed font-sans mt-0.5">
                        It's the 1st of the month! Should we broadcast the official upcoming update announcement to public users?
                      </p>
                    </div>
                  </div>
                )}

                {/* Two Options: Yes and No */}
                {reminderState === 'idle' && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={handleDevNo}
                      className="py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider text-zinc-300 hover:text-white bg-white/10 hover:bg-white/15 border border-white/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <X className="w-4 h-4 text-zinc-400" />
                      <span>No</span>
                    </button>
                    <button
                      onClick={handleDevYes}
                      className="py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider text-black bg-gradient-to-r from-emerald-400 to-green-400 hover:from-emerald-300 hover:to-green-300 shadow-[0_0_25px_rgba(34,197,94,0.7)] transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 hover:shadow-[0_0_35px_rgba(34,197,94,0.9)]"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Yes</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============================================================== */}
      {/* 2. PUBLIC & DEV OFFICIAL ANNOUNCEMENT BANNER                     */}
      {/* ============================================================== */}
      {monthlyAnnouncement?.active && (
        <div className="fixed top-2 sm:top-3 left-1/2 -translate-x-1/2 w-[96%] max-w-5xl z-[990] pointer-events-auto">
          <AnimatePresence>
            {!isAnnouncementMinimized ? (
              <motion.div
                initial={{ opacity: 0, y: -40, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -40, scale: 0.97 }}
                transition={{ duration: 0.35, ease: "easeInOut" }}
                className="relative overflow-hidden rounded-2xl sm:rounded-3xl border bg-zinc-950/95 backdrop-blur-2xl text-white animate-green-to-white-glow shadow-[0_12px_45px_rgba(0,0,0,0.7),0_0_40px_rgba(34,197,94,0.4)] border-emerald-400/60"
              >
                {/* Continuous glowing sweep animation line */}
                <div className="absolute top-0 left-0 right-0 h-[2px] animate-green-to-white-scanline opacity-95" />
                <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent opacity-40" />

                {/* Cyber grid shimmer backdrop */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,197,94,0.12),transparent_60%)] pointer-events-none" />

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4">
                  {/* Left: Official Badge & Text with Smooth Transition */}
                  <div className="flex items-center gap-3.5 sm:gap-4 flex-1 min-w-0">
                    <div className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-zinc-900 border border-emerald-400/40 flex items-center justify-center shrink-0 shadow-lg select-none">
                      <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-300 animate-pulse" />
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full animate-ping opacity-75" />
                    </div>

                    <div className="space-y-1 min-w-0 flex-1">
                      {/* Sub-label with month cycle */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[9px] font-black uppercase tracking-widest font-mono">
                          <Radio className="w-2.5 h-2.5 text-emerald-400 animate-pulse" />
                          Official Memuer Broadcast
                        </span>
                        <span className="text-[10px] text-zinc-400 font-mono">
                          {monthlyAnnouncement.monthKey || `${currentMonthName} ${currentYear}`}
                        </span>
                      </div>

                      {/* Smooth Transition Area between Title & "loading" */}
                      <div className="relative h-6 sm:h-7 overflow-hidden flex items-center">
                        <AnimatePresence mode="wait">
                          {announcementPhase === 'title' ? (
                            <motion.div
                              key="announcement-title"
                              initial={{ y: 16, opacity: 0 }}
                              animate={{ y: 0, opacity: 1 }}
                              exit={{ y: -16, opacity: 0 }}
                              transition={{ duration: 0.4, ease: "easeOut" }}
                              className="flex items-center gap-2"
                            >
                              <h2 className="text-sm sm:text-base md:text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-200 via-white to-emerald-300 drop-shadow-[0_0_12px_rgba(255,255,255,0.7)] font-display truncate">
                                "{monthlyAnnouncement.title || 'A new updates is coming to Memuer'}"
                              </h2>
                            </motion.div>
                          ) : (
                            <motion.div
                              key="announcement-loading"
                              initial={{ y: 16, opacity: 0 }}
                              animate={{ y: 0, opacity: 1 }}
                              exit={{ y: -16, opacity: 0 }}
                              transition={{ duration: 0.4, ease: "easeOut" }}
                              className="flex items-center gap-2 sm:gap-3"
                            >
                              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white/10 border border-white/20 text-white font-mono text-xs font-black tracking-wider uppercase shadow-[0_0_12px_rgba(255,255,255,0.4)]">
                                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                                loading...
                              </div>
                              <span className="text-xs sm:text-sm text-zinc-300 font-medium truncate font-sans">
                                Deploying next-gen core packages & performance upgrades
                              </span>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions & Official Modal Trigger */}
                  <div className="flex items-center gap-2.5 shrink-0 self-end md:self-center">
                    {/* View Official Announcement Details */}
                    <button
                      onClick={() => setIsOfficialModalOpen(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20 flex items-center gap-1.5 cursor-pointer shadow-sm hover:border-emerald-400/50"
                    >
                      <Info className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Official Notice</span>
                    </button>

                    {/* Dev Only Controls Trigger */}
                    {isHeadOwner && (
                      <button
                        onClick={() => setShowDevControls(!showDevControls)}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900/90 text-emerald-300 text-xs font-mono font-bold border border-emerald-500/40 transition-all flex items-center gap-1 cursor-pointer"
                        title="Dev Controls (koke.kozkoz@gmail.com only)"
                      >
                        <Wrench className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="hidden sm:inline">Dev Tools</span>
                      </button>
                    )}

                    {/* Minimize banner */}
                    <button
                      onClick={() => setIsAnnouncementMinimized(true)}
                      className="p-1.5 hover:bg-white/10 text-zinc-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                      title="Minimize Announcement Banner"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Dev Quick Action Bar inside Banner (koke.kozkoz@gmail.com only) */}
                {isHeadOwner && showDevControls && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border-t border-emerald-500/30 bg-emerald-950/40 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs flex-wrap"
                  >
                    <div className="flex items-center gap-2 text-emerald-300 font-mono text-[11px]">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Developer Console • Authenticated as {DEV_EMAIL}</span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={handleForceTriggerReminder}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 text-[11px] font-bold transition-all flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Re-trigger "Can I get an update?"
                      </button>

                      <button
                        onClick={handleToggleSimulateFirst}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1 ${
                          simulateFirstOfMonth
                            ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                            : 'bg-white/5 border-white/20 text-zinc-300'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        Simulate 1st of Month: {simulateFirstOfMonth ? 'ON' : 'OFF'}
                      </button>

                      <button
                        onClick={handleDeactivateAnnouncement}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[11px] font-bold transition-all flex items-center gap-1"
                      >
                        <X className="w-3 h-3" />
                        Archive Announcement
                      </button>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ) : (
              /* Minimized floating pill so users can restore the banner */
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-1 px-4 flex justify-center"
              >
                <button
                  onClick={() => setIsAnnouncementMinimized(false)}
                  className="px-3.5 py-1 rounded-full bg-zinc-900/90 border border-emerald-400/40 text-emerald-300 text-[11px] font-mono font-bold shadow-lg hover:bg-zinc-800 transition-all flex items-center gap-2 cursor-pointer animate-green-to-white-glow"
                >
                  <Sparkles className="w-3 h-3 text-emerald-400 animate-pulse" />
                  <span>A new updates is coming to Memuer [loading...]</span>
                  <ChevronRight className="w-3 h-3 text-zinc-400" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Dev helper button if reminder was dismissed or not trigger day, so dev can test at will */}
      {isHeadOwner && !isDevReminderVisible && !monthlyAnnouncement?.active && (
        <div className="fixed bottom-4 right-4 z-40">
          <button
            onClick={handleForceTriggerReminder}
            className="px-3.5 py-2 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 text-emerald-300 border border-emerald-500/40 shadow-[0_0_20px_rgba(34,197,94,0.3)] text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95"
            title="Head Owner Testing: Trigger Monthly Reminder"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>Test Update Reminder (Head Owner)</span>
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. OFFICIAL ANNOUNCEMENT MODAL FOR PUBLIC AND DEV               */}
      {/* ============================================================== */}
      <AnimatePresence>
        {isOfficialModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              className="relative w-full max-w-2xl rounded-3xl bg-zinc-950 p-[2px] animate-green-to-white-glow shadow-[0_0_60px_rgba(34,197,94,0.4)] overflow-hidden"
            >
              <div className="relative bg-zinc-950/95 rounded-[22px] p-6 sm:p-8 flex flex-col gap-6 text-white border border-emerald-500/30 max-h-[85vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500/30 to-zinc-900 border border-emerald-400/50 flex items-center justify-center text-3xl shadow-inner select-none animate-green-glow-loading">
                      🚀
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-black uppercase tracking-widest text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30">
                          Official Announcement
                        </span>
                        <span className="text-xs text-zinc-400 font-mono">
                          {monthlyAnnouncement?.version || "Memuer v4.5"}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight font-display mt-1">
                        A new updates is coming to Memuer
                      </h3>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsOfficialModalOpen(false)}
                    className="p-2 rounded-xl hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Animated Status Bar */}
                <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-emerald-300 font-mono font-bold">
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                      Deployment Status: [ LOADING... ]
                    </div>
                    <span className="text-zinc-400 font-mono text-[11px]">
                      Cycle: {monthlyAnnouncement?.monthKey || `${currentMonthName} ${currentYear}`}
                    </span>
                  </div>

                  {/* Progress bar with green to white shimmer */}
                  <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden relative border border-white/10">
                    <div className="h-full rounded-full w-[88%] bg-gradient-to-r from-emerald-500 via-green-300 to-white animate-green-to-white-scanline" />
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-zinc-400">
                    <span>Compiling modules</span>
                    <span className="text-emerald-300 font-bold">88% Final Validation</span>
                  </div>
                </div>

                {/* Announcement Message Body */}
                <div className="space-y-4 text-zinc-300 text-sm leading-relaxed font-sans">
                  <p>
                    Attention Memuer community: The development team has confirmed the scheduled monthly update release. Our engineering pipeline is compiling and deploying performance upgrades, security patches, and interface improvements.
                  </p>

                  <div className="space-y-2.5 pt-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400 font-mono flex items-center gap-2">
                      <Flame className="w-3.5 h-3.5 text-emerald-400" />
                      Key Highlights in this Update:
                    </h4>
                    <ul className="space-y-2 text-xs text-zinc-300 font-mono">
                      {(monthlyAnnouncement?.features || [
                        "End-to-End Encryption protocol hardening (E2EE v3)",
                        "Ultra-low latency audio/video WebRTC mesh engine",
                        "Liquid Glass & Cyber Star ambient UI enhancements",
                        "Enhanced Social+ reels, stories, and feed interactions",
                        "Next-Gen AI Core & intelligent chat assistant upgrades"
                      ]).map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 p-2 rounded-xl bg-white/5 border border-white/5">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-white/10 pt-4 flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-2 text-zinc-400 text-[11px] font-mono">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Verified Lead Developer: {DEV_EMAIL}</span>
                  </div>

                  <button
                    onClick={() => setIsOfficialModalOpen(false)}
                    className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer"
                  >
                    Got it, can't wait!
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
