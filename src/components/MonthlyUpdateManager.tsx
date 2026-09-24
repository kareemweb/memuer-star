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

export function LoadingTube({ className = "h-5 sm:h-6 w-full" }: { className?: string }) {
  return (
    <div className={`loading-capsule-track ${className}`}>
      <div className="loading-green-inside">
        <div className="loading-white-stripes" />
        <div className="loading-white-travel" />
        <div className="loading-glass-reflection" />
      </div>
    </div>
  );
}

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

  // Smooth cycling transition between "New updates are coming to Memuer" and "loading"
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
      const releaseTitle = "New updates are coming to Memuer";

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
          "Intelligent chat assistant & core performance upgrades"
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
            title: "New updates are coming to Memuer",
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
      {/* Pinned strictly on top of the screen                            */}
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
            {/* Rich green container: green theme with crisp internal loading tube */}
            <div className="relative rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-green-800 backdrop-blur-3xl p-5 sm:p-6 flex flex-col gap-3.5 text-white border border-emerald-300/40 shadow-[0_16px_50px_rgba(5,150,105,0.6)] overflow-hidden">
              {/* Header bar */}
              <div className="flex items-center justify-between gap-2 border-b border-emerald-400/30 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-100 font-mono flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                    Monthly Update Protocol • {currentDay === 1 ? '1st of Month Detected' : 'Dev Test Cycle'}
                  </span>
                </div>

                <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-200 border border-emerald-400/30">
                  Head Owner: {DEV_EMAIL}
                </span>
              </div>

              {/* Main message area */}
              {reminderState === 'making_announcement' ? (
                <div className="py-2.5 space-y-3 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <h4 className="text-base sm:text-lg font-black text-white font-display drop-shadow-sm">
                      ok making announcement...
                    </h4>
                    <span className="text-xs font-mono font-bold lowercase tracking-wider text-emerald-100">
                      loading...
                    </span>
                  </div>
                  {/* Clean Loading Tube: Green strictly inside, white animated moving */}
                  <LoadingTube className="h-7 sm:h-8 w-full" />
                </div>
              ) : reminderState === 'snoozed_10_days' ? (
                <div className="py-3.5 px-1 flex items-center gap-4 animate-fade-in">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-950/60 border border-emerald-400/30 flex items-center justify-center shrink-0 text-2xl shadow-inner select-none animate-bounce">
                    🫡
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base sm:text-lg font-black text-white font-display drop-shadow-sm">
                      Understood boss! 🫡
                    </h4>
                    <p className="text-xs sm:text-sm text-emerald-100 font-semibold">
                      I will remind you again in 10 days.
                    </p>
                    <p className="text-[10px] text-emerald-200/80 font-mono">
                      Next check: {new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 py-1">
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-white/20 border border-white/30 backdrop-blur-md flex items-center justify-center shrink-0 text-2xl shadow-inner select-none animate-pulse">
                      🥺
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base sm:text-lg font-black tracking-tight text-white font-display flex items-center gap-2 drop-shadow-sm">
                        <span>"Can I get an update boss?🥺"</span>
                      </h3>
                      <p className="text-xs text-emerald-100 font-medium leading-relaxed font-sans mt-0.5">
                        It's the 1st of the month! Should we broadcast the official upcoming update announcement to public users?
                      </p>
                    </div>
                  </div>

                  {/* Clean Loading Tube: Green strictly inside, white animated moving */}
                  <LoadingTube className="h-5 sm:h-6 w-full" />
                </div>
              )}

              {/* Two Options: Yes and No */}
              {reminderState === 'idle' && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    onClick={handleDevNo}
                    className="py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider text-emerald-100 hover:text-white bg-emerald-950/50 hover:bg-emerald-950/70 border border-emerald-400/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <X className="w-4 h-4 text-emerald-300" />
                    <span>No</span>
                  </button>
                  <button
                    onClick={handleDevYes}
                    className="py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider text-emerald-950 bg-white hover:bg-emerald-50 border border-white shadow-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Yes</span>
                  </button>
                </div>
              )}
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
                className="relative overflow-hidden rounded-2xl sm:rounded-3xl border bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-700 backdrop-blur-2xl text-white shadow-[0_14px_45px_rgba(16,185,129,0.55),0_0_50px_rgba(34,197,94,0.35)] border-emerald-300/50"
              >
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4">
                  {/* Left: Clean announcement with Smooth Transition */}
                  <div className="flex items-center gap-3.5 sm:gap-4 flex-1 min-w-0 w-full">
                    <AnimatePresence mode="wait">
                      {announcementPhase === 'title' ? (
                        <motion.div
                          key="banner-title-mode"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.3 }}
                          className="flex items-center gap-3.5 min-w-0 flex-1"
                        >
                          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 shadow-lg select-none text-white backdrop-blur-md">
                            <Sparkles className="w-5 h-5 text-white" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h2 className="text-sm sm:text-base md:text-lg font-black tracking-tight text-white font-display truncate drop-shadow-sm">
                              New updates are coming to Memuer
                            </h2>
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="banner-loading-mode"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.3 }}
                          className="flex items-center gap-3.5 min-w-0 flex-1 w-full"
                        >
                          <span className="text-sm sm:text-base font-mono font-bold lowercase tracking-wider text-white shrink-0 drop-shadow-sm">
                            loading...
                          </span>
                          {/* Loading tube: green inside, white animated moving like it's loading */}
                          <LoadingTube className="h-6 sm:h-7 flex-1 max-w-sm sm:max-w-md" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Right: Actions & Official Modal Trigger */}
                  <div className="flex items-center gap-2.5 shrink-0 self-end md:self-center">
                    {/* View Official Announcement Details */}
                    <button
                      onClick={() => setIsOfficialModalOpen(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all border border-white/35 flex items-center gap-1.5 cursor-pointer shadow-md hover:border-white/60 backdrop-blur-sm"
                    >
                      <Info className="w-3.5 h-3.5 text-white" />
                      <span>Official Notice</span>
                    </button>

                    {/* Dev Only Controls Trigger */}
                    {isHeadOwner && (
                      <button
                        onClick={() => setShowDevControls(!showDevControls)}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-950/60 text-white text-xs font-mono font-bold border border-emerald-300/30 transition-all flex items-center gap-1 cursor-pointer"
                        title="Dev Controls (koke.kozkoz@gmail.com only)"
                      >
                        <Wrench className="w-3.5 h-3.5 text-white" />
                        <span className="hidden sm:inline">Dev Tools</span>
                      </button>
                    )}

                    {/* Minimize banner */}
                    <button
                      onClick={() => setIsAnnouncementMinimized(true)}
                      className="p-1.5 hover:bg-white/20 text-white/80 hover:text-white rounded-lg transition-colors cursor-pointer"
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
                    className="border-t border-emerald-400/30 bg-emerald-900/90 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs flex-wrap text-white"
                  >
                    <div className="flex items-center gap-2 text-emerald-100 font-mono text-[11px]">
                      <ShieldCheck className="w-4 h-4 text-white shrink-0" />
                      <span>Developer Console • Authenticated as {DEV_EMAIL}</span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={handleForceTriggerReminder}
                        className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white border border-white/25 text-[11px] font-bold transition-all flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Re-trigger "Can I get an update?"
                      </button>

                      <button
                        onClick={handleToggleSimulateFirst}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1 ${
                          simulateFirstOfMonth
                            ? 'bg-amber-400/30 border-amber-300 text-amber-100'
                            : 'bg-white/10 border-white/20 text-white'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        Simulate 1st of Month: {simulateFirstOfMonth ? 'ON' : 'OFF'}
                      </button>

                      <button
                        onClick={handleDeactivateAnnouncement}
                        className="px-2.5 py-1 rounded-lg bg-rose-600/40 hover:bg-rose-600/60 text-white border border-rose-300/40 text-[11px] font-bold transition-all flex items-center gap-1"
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
                  className="px-4 py-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 border border-emerald-300/50 text-white text-[11px] font-mono font-bold shadow-[0_8px_30px_rgba(16,185,129,0.55)] hover:from-emerald-500 hover:to-green-500 transition-all flex items-center gap-3 cursor-pointer"
                >
                  <span className="text-white font-bold">New updates are coming to Memuer</span>
                  <span className="text-emerald-100 font-mono text-[10px]">loading...</span>
                  <LoadingTube className="h-3.5 w-16" />
                  <ChevronRight className="w-3.5 h-3.5 text-white" />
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
            className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white border border-emerald-300/40 shadow-2xl text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-[0_8px_25px_rgba(16,185,129,0.4)]"
            title="Head Owner Testing: Trigger Monthly Reminder"
          >
            <Sparkles className="w-3.5 h-3.5 text-white" />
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
              className="relative w-full max-w-2xl rounded-3xl bg-gradient-to-b from-emerald-500 via-green-600 to-emerald-700 p-[1.5px] shadow-[0_25px_65px_rgba(5,150,105,0.7)] overflow-hidden border border-emerald-300/50"
            >
              <div className="relative bg-gradient-to-br from-emerald-700 via-emerald-800 to-green-900 rounded-[23px] p-6 sm:p-8 flex flex-col gap-6 text-white max-h-[85vh] overflow-y-auto shadow-2xl">
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-emerald-400/25 pb-5">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 backdrop-blur-md flex items-center justify-center text-3xl shadow-inner select-none">
                      🚀
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-black uppercase tracking-widest text-emerald-100 px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-400/30">
                          Official Announcement
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight font-display mt-1 drop-shadow-sm">
                        New updates are coming to Memuer
                      </h3>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsOfficialModalOpen(false)}
                    className="p-2 rounded-xl hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Animated Status Bar */}
                <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-400/30 flex flex-col gap-3 backdrop-blur-md">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-white font-mono font-bold">
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-white animate-pulse"></span>
                      loading...
                    </div>
                  </div>

                  {/* Clean Loading Tube: Green strictly inside, white animated moving */}
                  <LoadingTube className="h-8 sm:h-9 w-full" />
                </div>

                {/* Announcement Message Body */}
                <div className="space-y-4 text-emerald-50 text-sm leading-relaxed font-sans">
                  <p>
                    Attention Memuer community: The development team has confirmed the scheduled monthly update release. The update deployment is currently in progress.
                  </p>

                  <div className="space-y-2.5 pt-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-emerald-100 font-mono flex items-center gap-2">
                      <Flame className="w-3.5 h-3.5 text-white" />
                      Key Highlights in this Update:
                    </h4>
                    <ul className="space-y-2 text-xs text-emerald-50 font-mono">
                      {(monthlyAnnouncement?.features || [
                        "End-to-End Encryption protocol hardening (E2EE v3)",
                        "Ultra-low latency audio/video WebRTC mesh engine",
                        "Liquid Glass & Cyber Star ambient UI enhancements",
                        "Enhanced Social+ reels, stories, and feed interactions",
                        "Intelligent chat assistant & core performance upgrades"
                      ]).map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 p-2 rounded-xl bg-emerald-900/60 border border-emerald-400/25">
                          <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-emerald-400/25 pt-4 flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-2 text-emerald-200 text-[11px] font-mono">
                    <ShieldCheck className="w-4 h-4 text-white" />
                    <span>Verified Lead Developer: {DEV_EMAIL}</span>
                  </div>

                  <button
                    onClick={() => setIsOfficialModalOpen(false)}
                    className="px-5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-900 font-black text-xs uppercase tracking-wider transition-all border border-white shadow-lg cursor-pointer active:scale-95"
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
