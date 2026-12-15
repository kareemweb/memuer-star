import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  Maximize2,
  Minimize2,
  ChevronDown,
  RefreshCw,
  Phone,
  PhoneOff,
  Lock,
  User,
  Sparkles,
  Volume2
} from 'lucide-react';
import { LimitedDropsConfig, UserProfile } from '../types';
import { resolveBannerAppearance, shouldShowBannerOnSurface } from '../lib/bannerAppearance';
import { applySinkIdToElement } from '../lib/callAudioRouting';

export interface CallingSessionState {
  type: 'voice' | 'video';
  user: UserProfile;
  isIncoming?: boolean;
  isConnecting?: boolean;
  callObj?: any;
}

export interface VideoFilterOption {
  name: string;
  filter: string;
}

const formatCallDurationMMSS = (totalSeconds: number) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const CallDurationText: React.FC<{ startedAt: number | null }> = React.memo(({ startedAt }) => {
  const [elapsedSec, setElapsedSec] = useState(() =>
    startedAt ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000)) : 0
  );

  useEffect(() => {
    if (!startedAt) {
      setElapsedSec(0);
      return;
    }
    const update = () => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  return <>{formatCallDurationMMSS(elapsedSec)}</>;
});

interface LiquidPrivacyCallOverlayProps {
  calling: CallingSessionState | null;
  activeCallStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isCallMinimized: boolean;
  setIsCallMinimized: (val: boolean) => void;
  isCallFullScreen: boolean;
  setIsCallFullScreen: (val: boolean) => void;
  isMuted: boolean;
  isSpeakerOn: boolean;
  speakerToast?: string | null;
  audioSinkId?: string | null;
  isCameraOff: boolean;
  isScreenSharing: boolean;
  isMobile: boolean;
  isAr: boolean;
  isGroupCall: boolean;
  callTimerStartedAt: number | null;
  videoFilters: VideoFilterOption[];
  activeVideoFilter: number;
  setActiveVideoFilter: (idx: number) => void;
  remoteVideoFilter: number;
  remoteAudioRef?: React.MutableRefObject<HTMLAudioElement | null>;
  remoteVideoRef: React.MutableRefObject<HTMLVideoElement | null>;
  localVideoRef: React.MutableRefObject<HTMLVideoElement | null>;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onToggleCamera: () => void;
  onToggleScreenShare: () => void;
  onAcceptCall: () => void;
  onEndCall: () => void;
  onFixBuffering: () => void;
  isWinterThemeActive?: boolean;
  limitedDrops?: LimitedDropsConfig | null;
}

export const LiquidPrivacyCallOverlay: React.FC<LiquidPrivacyCallOverlayProps> = ({
  calling,
  activeCallStream,
  remoteStream,
  isCallMinimized,
  setIsCallMinimized,
  isCallFullScreen,
  setIsCallFullScreen,
  isMuted,
  isSpeakerOn,
  speakerToast = null,
  audioSinkId = null,
  isCameraOff,
  isScreenSharing,
  isMobile,
  isAr,
  isGroupCall,
  callTimerStartedAt,
  videoFilters,
  activeVideoFilter,
  setActiveVideoFilter,
  remoteVideoFilter,
  remoteAudioRef,
  remoteVideoRef,
  localVideoRef,
  onToggleMute,
  onToggleSpeaker,
  onToggleCamera,
  onToggleScreenShare,
  onAcceptCall,
  onEndCall,
  onFixBuffering,
  isWinterThemeActive = false,
  limitedDrops = null,
}) => {
  const hasActiveRemoteVideo = Boolean(
    remoteStream &&
      (isScreenSharing ||
        calling?.type === 'video' ||
        remoteStream.getVideoTracks().some((t) => t.enabled))
  );

  const remoteCameraEnabled = Boolean(
    remoteStream?.getVideoTracks().some((t) => t.enabled)
  );

  const avatarSrc =
    calling?.user?.photoURL ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${calling?.user?.uid || 'peer'}`;

  const showCallBanner = Boolean(
    calling?.user && shouldShowBannerOnSurface(calling.user, limitedDrops, 'calls')
  );
  const callBannerAppearance = calling?.user
    ? resolveBannerAppearance(calling.user, limitedDrops)
    : null;

  const renderCallStatus = (): React.ReactNode => {
    if (!calling) return null;
    if (isScreenSharing) {
      return (
        <>
          {isAr ? 'مشاركة الشاشة · ' : 'Screen Sharing · '}
          <CallDurationText startedAt={callTimerStartedAt} />
        </>
      );
    }
    if (remoteStream) {
      return (
        <>
          {calling.type === 'video'
            ? isAr
              ? 'مكالمة فيديو مشفرة · '
              : 'Encrypted Video · '
            : isAr
            ? 'مكالمة صوتية مشفرة · '
            : 'Encrypted Voice · '}
          <CallDurationText startedAt={callTimerStartedAt} />
        </>
      );
    }
    if (calling.isIncoming) {
      return calling.type === 'video'
        ? isAr
          ? 'مكالمة فيديو واردة...'
          : 'Incoming encrypted video call...'
        : isAr
          ? 'مكالمة صوتية واردة...'
          : 'Incoming encrypted voice call...';
    }
    if (calling.isConnecting) {
      return isAr ? 'جاري تأسيس القناة المشفرة...' : 'Establishing encrypted channel...';
    }
    return isAr ? 'جاري الاتصال...' : 'Ringing securely...';
  };

  const fallbackAudioRef = React.useRef<HTMLAudioElement | null>(null);
  const effectiveAudioRef = remoteAudioRef || fallbackAudioRef;

  const bindRemoteAudioEl = useCallback(
    (el: HTMLAudioElement | null) => {
      effectiveAudioRef.current = el;
      if (el && remoteStream) {
        if (el.srcObject !== remoteStream) {
          el.srcObject = remoteStream;
        }
        if (el.paused) {
          el.play().catch((e) => console.log('Remote audio play failed', e));
        }
      }
    },
    [remoteStream, effectiveAudioRef]
  );

  const bindRemoteVideoEl = useCallback(
    (el: HTMLVideoElement | null) => {
      remoteVideoRef.current = el;
      if (el && remoteStream) {
        el.muted = true;
        if (el.srcObject !== remoteStream) {
          el.srcObject = remoteStream;
        }
        if (el.paused) {
          el.play().catch((e) => console.log('Remote video play failed', e));
        }
      }
    },
    [remoteStream, remoteVideoRef]
  );

  const bindLocalVideoEl = useCallback(
    (el: HTMLVideoElement | null) => {
      localVideoRef.current = el;
      if (el && activeCallStream && el.srcObject !== activeCallStream) {
        el.srcObject = activeCallStream;
        el.play().catch((e) => console.log('Local play failed', e));
      }
    },
    [activeCallStream, localVideoRef]
  );

  useEffect(() => {
    if (audioSinkId && effectiveAudioRef.current) {
      applySinkIdToElement(effectiveAudioRef.current, audioSinkId);
    }
  }, [audioSinkId, remoteStream, isCallMinimized, calling?.type, effectiveAudioRef]);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {calling && (
          <motion.div
            drag={isCallMinimized && !isMobile}
            dragMomentum={false}
            dragElastic={0.06}
            initial={{ opacity: 0, scale: 0.96, y: isCallMinimized ? -32 : 0 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: isCallMinimized ? 14 : 0,
              x: 0,
            }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            dir={isAr ? 'rtl' : 'ltr'}
            className={`${isWinterThemeActive ? 'theme-winter-cabin ' : ''}${
              isCallMinimized
                ? 'fixed top-0 left-1/2 -translate-x-1/2 z-[220] w-[min(92vw,440px)] h-[74px] rounded-[24px] liquid-privacy-bar border border-white/12 shadow-[0_18px_48px_rgba(0,0,0,0.55)] px-3.5 flex items-center justify-between gap-3 cursor-pointer select-none font-montserrat text-[#dae2fd]'
                : isCallFullScreen || isScreenSharing
                ? 'fixed inset-0 z-[250] bg-[#060a14] flex flex-col justify-between overflow-hidden font-montserrat text-[#dae2fd]'
                : isWinterThemeActive
                ? 'fixed inset-0 z-[220] bg-[#070d1d] flex items-center justify-center p-0 sm:p-5 overflow-hidden font-montserrat text-[#dae2fd]'
                : 'fixed inset-0 z-[220] bg-[#0b1326] flex items-center justify-center p-0 sm:p-5 overflow-hidden font-montserrat text-[#dae2fd]'
            }`}
          >
            {/* Persistent audio element keeps WebRTC voice routing & sinkId intact across views */}
            {remoteStream && (
              <audio autoPlay playsInline ref={bindRemoteAudioEl} className="sr-only" />
            )}

            {isCallMinimized ? (
              /* Minimized Floating Liquid Privacy Island */
              <div
                onClick={onFixBuffering}
                className="flex items-center justify-between w-full h-full gap-3 min-w-0"
                title={isAr ? 'اضغط لتكبير المكالمة' : 'Click to expand call'}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full p-[2px] liquid-privacy-gradient shrink-0 shadow-[0_0_14px_rgba(94,200,255,0.35)]">
                    <img
                      src={avatarSrc}
                      alt={calling.user.displayName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover bg-[#0b1326]"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[#dae2fd] truncate">
                      {calling.user.displayName}
                    </p>
                    <p className="text-[11px] font-medium text-[#5EC8FF] truncate tabular-nums">
                      {remoteStream ? (
                        <>
                          {calling.type === 'video' ? (isAr ? 'فيديو' : 'Video') : isAr ? 'صوت' : 'Voice'} ·{' '}
                          <CallDurationText startedAt={callTimerStartedAt} />
                        </>
                      ) : calling.isIncoming ? (
                        isAr ? (
                          'مكالمة واردة'
                        ) : (
                          'Incoming call'
                        )
                      ) : isAr ? (
                        'جاري الاتصال...'
                      ) : (
                        'Connecting...'
                      )}
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-center gap-2 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={onFixBuffering}
                    aria-label={isAr ? 'تكبير المكالمة' : 'Expand call'}
                    title={isAr ? 'تكبير المكالمة' : 'Expand call'}
                    className="w-10 h-10 rounded-full bg-[#171f33] border border-white/10 flex items-center justify-center text-[#dae2fd] hover:bg-[#1E293B] active:scale-95 transition-all cursor-pointer"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
                    title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
                    className={`w-10 h-10 rounded-full border flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
                      isMuted
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                        : 'bg-[#171f33] border-white/10 text-[#dae2fd] hover:bg-[#1E293B]'
                    }`}
                  >
                    {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={onEndCall}
                    aria-label={isAr ? 'إنهاء المكالمة' : 'End call'}
                    title={isAr ? 'إنهاء المكالمة' : 'End call'}
                    className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center shadow-[0_4px_14px_rgba(244,63,94,0.4)] hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                  >
                    <PhoneOff className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              /* Expanded Liquid Privacy Call Stage */
              <div
                className={
                  isCallFullScreen || isScreenSharing
                    ? 'relative w-full h-full flex flex-col justify-between bg-[#060a14] overflow-hidden'
                    : `relative w-full h-full sm:max-w-4xl sm:max-h-[760px] sm:rounded-[32px] ${
                        isWinterThemeActive ? 'bg-[#091124] sm:border sm:border-[#FDE68A]/20' : 'bg-[#0b1326] sm:border sm:border-white/[0.08]'
                      } flex flex-col justify-between overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.65)]`
                }
              >
                {/* Full-Cover Call Banner when active */}
                {!hasActiveRemoteVideo && showCallBanner && calling.user.bannerURL && (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
                    <img
                      src={calling.user.bannerURL}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      style={{ objectPosition: callBannerAppearance?.objectPosition || '50% 50%' }}
                      className={
                        callBannerAppearance?.photoCoverClass ||
                        'absolute -inset-px w-[calc(100%+2px)] h-[calc(100%+2px)] max-w-none pointer-events-none select-none object-cover'
                      }
                    />
                    <div
                      className={`absolute inset-0 ${
                        callBannerAppearance?.overlayClass ||
                        'bg-gradient-to-b from-[#060b18]/55 via-[#080f22]/40 to-[#060b18]/65'
                      }`}
                    />
                  </div>
                )}

                {/* Top Liquid Glass Header */}
                <header className="relative z-20 shrink-0 px-4 sm:px-6 pt-safe py-3.5 flex items-center justify-between gap-3 bg-gradient-to-b from-[#0b1326]/90 via-[#0b1326]/55 to-transparent">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#171f33]/90 border border-white/10 flex items-center justify-center text-[#5EC8FF] shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#dae2fd] truncate">
                        {isGroupCall
                          ? isAr
                            ? 'مكالمة جماعية مشفرة'
                            : 'Encrypted Group Call'
                          : isScreenSharing
                          ? isAr
                            ? 'مشاركة شاشة مشفرة'
                            : 'Encrypted Screen Share'
                          : calling.type === 'video'
                          ? isAr
                            ? 'مكالمة فيديو مشفرة'
                            : 'Encrypted Video Call'
                          : isAr
                          ? 'مكالمة صوتية مشفرة'
                          : 'Encrypted Voice Call'}
                      </p>
                      <p className="text-[11px] font-medium text-[#94A3B8] truncate tabular-nums">
                        {remoteStream ? (
                          <>
                            <CallDurationText startedAt={callTimerStartedAt} /> · E2EE WebRTC
                          </>
                        ) : (
                          'NaCl ECDH-256 · Zero-Knowledge'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={onFixBuffering}
                      aria-label={isAr ? 'مزامنة الاتصال' : 'Resync stream'}
                      title={isAr ? 'مزامنة الاتصال وإصلاح التقطيع' : 'Fix Buffering & Resync'}
                      className="w-10 h-10 rounded-full bg-[#171f33]/85 border border-white/10 flex items-center justify-center text-[#c2c6d6] hover:text-white hover:bg-[#1E293B] active:scale-95 transition-all cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCallFullScreen(!isCallFullScreen)}
                      aria-label={isCallFullScreen ? 'Exit Fullscreen' : 'Fullscreen'}
                      title={isCallFullScreen ? 'Exit Fullscreen' : 'Fullscreen'}
                      className={`w-10 h-10 rounded-full border flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
                        isCallFullScreen
                          ? 'liquid-privacy-gradient border-transparent text-white shadow-[0_4px_14px_rgba(59,130,246,0.35)]'
                          : 'bg-[#171f33]/85 border-white/10 text-[#c2c6d6] hover:text-white hover:bg-[#1E293B]'
                      }`}
                    >
                      {isCallFullScreen ? (
                        <Minimize2 className="w-4 h-4" />
                      ) : (
                        <Maximize2 className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsCallFullScreen(false);
                        setIsCallMinimized(true);
                      }}
                      aria-label={isAr ? 'تصغير إلى الأعلى' : 'Minimize call'}
                      title={isAr ? 'تصغير المكالمة' : 'Minimize call'}
                      className="w-10 h-10 rounded-full bg-[#171f33]/85 border border-white/10 flex items-center justify-center text-[#c2c6d6] hover:text-white hover:bg-[#1E293B] active:scale-95 transition-all cursor-pointer"
                    >
                      <ChevronDown className="w-4.5 h-4.5" />
                    </button>
                  </div>
                </header>

                {/* Center Stage: Video Viewport or Voice/Ringing Avatar */}
                <div className="relative z-10 flex-1 min-h-0 px-3 sm:px-5 flex items-center justify-center">
                  {hasActiveRemoteVideo && remoteStream ? (
                    <div className="relative w-full h-full rounded-[26px] overflow-hidden bg-[#060a14] border border-white/10 shadow-2xl flex items-center justify-center">
                      <video
                        autoPlay
                        muted
                        playsInline
                        ref={bindRemoteVideoEl}
                        style={{
                          filter: videoFilters[remoteVideoFilter]?.filter || 'none',
                        }}
                        className={`w-full h-full transition-all duration-200 ${
                          isScreenSharing || isCallFullScreen
                            ? 'object-contain bg-black'
                            : 'object-cover'
                        }`}
                      />

                      {isScreenSharing && (
                        <div className="absolute top-3.5 left-3.5 z-20 px-3 py-1.5 rounded-full liquid-privacy-bar border border-[#5EC8FF]/35 flex items-center gap-2 text-xs font-semibold text-[#7dd0ff] shadow-lg">
                          <MonitorUp className="w-3.5 h-3.5 text-[#5EC8FF]" />
                          <span>
                            {isAr ? 'مشاركة الشاشة نشطة' : 'Screen Share Active'}
                          </span>
                        </div>
                      )}

                      {!remoteCameraEnabled && !isScreenSharing && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0b1326]">
                          <div className="w-24 h-24 rounded-full p-[3px] liquid-privacy-gradient shadow-[0_0_28px_rgba(94,200,255,0.28)]">
                            <img
                              src={avatarSrc}
                              alt={calling.user.displayName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full rounded-full object-cover bg-[#0b1326]"
                            />
                          </div>
                          <div className="text-center space-y-1 px-4">
                            <p className="text-lg font-bold text-[#dae2fd]">
                              {calling.user.displayName}
                            </p>
                            <p className="text-xs font-medium text-[#94A3B8] flex items-center justify-center gap-1.5">
                              <VideoOff className="w-3.5 h-3.5 text-[#5EC8FF]" />
                              <span>
                                {isAr ? 'الكاميرا متوقفة مؤقتاً' : 'Camera paused'}
                              </span>
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Picture-in-Picture Self View */}
                      {activeCallStream && (
                        <div className="absolute bottom-3.5 right-3.5 w-26 sm:w-36 h-36 sm:h-48 rounded-[20px] overflow-hidden border border-white/20 bg-[#131b2e] shadow-2xl z-20">
                          <video
                            autoPlay
                            muted
                            playsInline
                            style={{
                              filter: videoFilters[activeVideoFilter]?.filter || 'none',
                              transform: 'scaleX(-1)',
                            }}
                            ref={bindLocalVideoEl}
                            className={`w-full h-full object-cover ${isCameraOff ? 'hidden' : ''}`}
                          />
                          {isCameraOff && (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-[#131b2e]">
                              <User className="w-6 h-6 text-[#64748B]" />
                              <span className="text-[10px] font-semibold text-[#64748B]">
                                {isAr ? 'مغلقة' : 'Off'}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Voice Call / Ringing / Connecting Stage */
                    <div className="flex flex-col items-center justify-center text-center max-w-sm w-full px-4 py-6 relative">
                      <div className="relative z-10 flex items-center justify-center mb-7">
                        <div className="w-40 h-40 rounded-full bg-[#131b2e] border border-white/[0.08] flex items-center justify-center p-2.5 shadow-[0_16px_48px_rgba(0,0,0,0.45)]">
                          <div className="w-full h-full rounded-full p-[3px] liquid-privacy-gradient">
                            <img
                              src={avatarSrc}
                              alt={calling.user.displayName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full rounded-full object-cover bg-[#0b1326]"
                            />
                          </div>
                        </div>
                      </div>

                      <h2
                        style={
                          showCallBanner && callBannerAppearance?.nameColor
                            ? { color: callBannerAppearance.nameColor }
                            : undefined
                        }
                        className="relative z-10 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#dae2fd] text-balance drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
                      >
                        {calling.user.displayName}
                      </h2>

                      <p className="relative z-10 mt-2 text-sm font-medium text-[#5EC8FF] tabular-nums">
                        {renderCallStatus()}
                      </p>

                      {remoteStream && (
                        <div className="relative z-10 mt-5 flex items-center justify-center gap-1.5 h-7">
                          {[0, 1, 2, 3, 4].map((bar) => (
                            <motion.span
                              key={bar}
                              animate={{ scaleY: [0.35, 1, 0.45] }}
                              transition={{
                                repeat: Infinity,
                                duration: 0.9,
                                delay: bar * 0.12,
                                ease: 'easeInOut',
                              }}
                              className="w-1 h-6 rounded-full liquid-privacy-gradient origin-center"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Bottom Liquid Privacy Controls Dock */}
                <footer className="relative z-20 shrink-0 px-4 sm:px-6 pt-3 pb-safe pb-5 flex flex-col items-center gap-3 bg-gradient-to-t from-[#0b1326]/95 via-[#0b1326]/70 to-transparent">
                  {/* Subtle non-intrusive toast for browsers requiring OS output control */}
                  <AnimatePresence>
                    {speakerToast && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.96 }}
                        transition={{ duration: 0.2 }}
                        role="status"
                        aria-live="polite"
                        className="max-w-sm px-4 py-2 rounded-full liquid-privacy-bar border border-[#5EC8FF]/30 text-[11px] font-medium text-[#dae2fd] text-center shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                      >
                        {speakerToast}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Video Filters Strip */}
                  {remoteStream && calling.type === 'video' && (
                    <div className="w-full max-w-md overflow-x-auto no-scrollbar">
                      <div className="flex items-center justify-center gap-2 px-1">
                        <span className="text-[#94A3B8] shrink-0" aria-hidden="true">
                          <Sparkles className="w-3.5 h-3.5" />
                        </span>
                        {videoFilters.map((vf, idx) => {
                          const active = activeVideoFilter === idx;
                          return (
                            <button
                              key={vf.name}
                              type="button"
                              onClick={() => setActiveVideoFilter(idx)}
                              className={`h-8 px-3.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                                active
                                  ? 'liquid-privacy-gradient text-white shadow-[0_2px_12px_rgba(59,130,246,0.35)]'
                                  : 'bg-[#171f33]/90 border border-white/[0.08] text-[#94A3B8] hover:text-[#dae2fd]'
                              }`}
                            >
                              {vf.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Primary Action Dock */}
                  {calling.isIncoming && !remoteStream ? (
                    <div className="liquid-privacy-bar border border-white/10 rounded-[28px] px-5 py-3 flex items-center justify-center gap-5 shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={onEndCall}
                        aria-label={isAr ? 'رفض' : 'Decline'}
                        className="h-12 px-6 rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white font-semibold text-sm flex items-center gap-2 shadow-[0_6px_22px_rgba(244,63,94,0.4)] cursor-pointer"
                      >
                        <PhoneOff className="w-4.5 h-4.5" />
                        <span>{isAr ? 'رفض' : 'Decline'}</span>
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={onAcceptCall}
                        aria-label={isAr ? 'رد' : 'Accept'}
                        className="h-12 px-7 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-[0_6px_22px_rgba(16,185,129,0.45)] cursor-pointer"
                      >
                        <Phone className="w-4.5 h-4.5" />
                        <span>{isAr ? 'رد' : 'Accept'}</span>
                      </motion.button>
                    </div>
                  ) : (
                    <div className="liquid-privacy-bar border border-white/10 rounded-[28px] px-4 py-2.5 flex items-center justify-center gap-2.5 sm:gap-3 shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={onToggleMute}
                        aria-label={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
                        title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
                        className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                          isMuted
                            ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                            : 'bg-[#171f33] border-white/10 text-[#dae2fd] hover:bg-[#1E293B]'
                        }`}
                      >
                        {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={onToggleSpeaker}
                        aria-pressed={isSpeakerOn}
                        aria-label={
                          isSpeakerOn
                            ? isAr
                              ? 'التبديل إلى سماعة الأذن'
                              : 'Switch to Earpiece'
                            : isAr
                            ? 'التبديل إلى مكبر الصوت'
                            : 'Switch to Speaker'
                        }
                        title={
                          isSpeakerOn
                            ? isAr
                              ? 'مكبر الصوت مفعّل (اضغط لسماعة الأذن)'
                              : 'Speaker On (Tap for Earpiece)'
                            : isAr
                            ? 'سماعة الأذن (اضغط لمكبر الصوت)'
                            : 'Earpiece Mode (Tap for Speaker)'
                        }
                        className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                          isSpeakerOn
                            ? 'liquid-privacy-gradient border-transparent text-white shadow-[0_4px_14px_rgba(59,130,246,0.4)]'
                            : 'bg-[#171f33] border-white/10 text-[#dae2fd] hover:bg-[#1E293B]'
                        }`}
                      >
                        <Volume2 className="w-5 h-5" />
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={onToggleCamera}
                        aria-label={isCameraOff ? 'Enable Camera' : 'Disable Camera'}
                        title={isCameraOff ? 'Enable Camera' : 'Disable Camera'}
                        className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                          isCameraOff
                            ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                            : 'bg-[#171f33] border-white/10 text-[#dae2fd] hover:bg-[#1E293B]'
                        }`}
                      >
                        {isCameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                      </motion.button>

                      {calling.type === 'video' && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          onClick={onToggleScreenShare}
                          aria-label={isScreenSharing ? 'Stop Screen Share' : 'Share Screen'}
                          title={isScreenSharing ? 'Stop Screen Share' : 'Share Screen'}
                          className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                            isScreenSharing
                              ? 'liquid-privacy-gradient border-transparent text-white shadow-[0_4px_14px_rgba(59,130,246,0.4)]'
                              : 'bg-[#171f33] border-white/10 text-[#dae2fd] hover:bg-[#1E293B]'
                          }`}
                        >
                          <MonitorUp className="w-5 h-5" />
                        </motion.button>
                      )}

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={onEndCall}
                        aria-label={isAr ? 'إنهاء المكالمة' : 'End Call'}
                        title={isAr ? 'إنهاء المكالمة' : 'End Call'}
                        className="h-12 px-5 rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white font-semibold text-xs flex items-center gap-2 shadow-[0_6px_22px_rgba(244,63,94,0.45)] hover:brightness-110 transition-all cursor-pointer"
                      >
                        <PhoneOff className="w-4.5 h-4.5" />
                        <span className="hidden sm:inline">{isAr ? 'إنهاء' : 'End'}</span>
                      </motion.button>
                    </div>
                  )}
                </footer>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
};
