import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Play, Pause, RotateCcw, RotateCw, Volume2, VolumeX, Maximize2, 
  Minimize2, PictureInPicture2, Crown, Sparkles, AlertCircle, Tv,
  Clock, ShieldAlert, Send
} from 'lucide-react';
import { PopcornVideoSource, PopcornPlaybackState } from '../../types';
import { extractYouTubeId } from '../../lib/youtube';

interface PopcornCustomPlayerProps {
  videoSource?: PopcornVideoSource | null;
  mediaStream?: MediaStream | null;
  isLeader: boolean;
  leaderName: string;
  playbackState: PopcornPlaybackState;
  hangoutMode: boolean;
  onPlaybackChange?: (state: Partial<PopcornPlaybackState>) => void;
  onRequestControl?: (type: 'pause' | 'rewind_10' | 'rewind_30' | 'play') => void;
  isAr?: boolean;
  themeName?: string;
}

export function PopcornCustomPlayer({
  videoSource,
  mediaStream,
  isLeader,
  leaderName,
  playbackState,
  hangoutMode,
  onPlaybackChange,
  onRequestControl,
  isAr = false,
  themeName = 'liquidglass'
}: PopcornCustomPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // YouTube detection and references
  const youtubeId = (videoSource?.type === 'youtube' && videoSource.youtubeId)
    ? videoSource.youtubeId
    : extractYouTubeId(videoSource?.url || '');
  const isYouTube = Boolean(youtubeId);
  const ytPlayerRef = useRef<any>(null);
  const ytIframeId = useRef(`yt_player_${Math.random().toString(36).substring(2, 9)}`);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const controlsTimeoutRef = useRef<any>(null);

  // Set mediaStream if screen share is active
  useEffect(() => {
    if (videoRef.current && mediaStream) {
      videoRef.current.srcObject = mediaStream;
      videoRef.current.play().catch(e => console.log('Autoplay blocked:', e));
    }
  }, [mediaStream]);

  // Initialize YouTube IFrame API Player
  useEffect(() => {
    if (!isYouTube || !youtubeId) return;

    let isMounted = true;

    const setupPlayer = () => {
      if (!isMounted) return;
      if (typeof (window as any).YT === 'undefined' || !(window as any).YT.Player) {
        return;
      }

      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch (e) {}
      }

      try {
        ytPlayerRef.current = new (window as any).YT.Player(ytIframeId.current, {
          videoId: youtubeId,
          playerVars: {
            autoplay: 1,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            origin: window.location.origin
          },
          events: {
            onReady: (e: any) => {
              if (!isMounted) return;
              const dur = e.target.getDuration();
              if (dur) setDuration(dur);
              if (playbackState.isPlaying) {
                e.target.playVideo();
              } else {
                e.target.pauseVideo();
              }
              if (playbackState.currentTime > 0) {
                e.target.seekTo(playbackState.currentTime, true);
              }
            },
            onStateChange: (e: any) => {
              if (!isMounted) return;
              if (e.data === 1) { // Playing
                setIsPlaying(true);
                setIsBuffering(false);
                if (isLeader && onPlaybackChange) {
                  const t = e.target.getCurrentTime() || 0;
                  onPlaybackChange({
                    isPlaying: true,
                    currentTime: t,
                    updatedAt: Date.now()
                  });
                }
              } else if (e.data === 2) { // Paused
                setIsPlaying(false);
                if (isLeader && onPlaybackChange) {
                  const t = e.target.getCurrentTime() || 0;
                  onPlaybackChange({
                    isPlaying: false,
                    currentTime: t,
                    updatedAt: Date.now()
                  });
                }
              } else if (e.data === 3) { // Buffering
                setIsBuffering(true);
              }
            }
          }
        });
      } catch (err) {
        console.warn('Error instantiating YouTube player:', err);
      }
    };

    if (!(window as any).YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);

      const prevCallback = (window as any).onYouTubeIframeAPIReady;
      (window as any).onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        setupPlayer();
      };
    } else {
      setupPlayer();
    }

    return () => {
      isMounted = false;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch (e) {}
      }
    };
  }, [isYouTube, youtubeId]);

  // YouTube Periodic Time Tracker
  useEffect(() => {
    if (!isYouTube) return;
    const interval = setInterval(() => {
      if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
        const t = ytPlayerRef.current.getCurrentTime() || 0;
        setCurrentTime(t);
        const d = ytPlayerRef.current.getDuration();
        if (d && d > 0) setDuration(d);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isYouTube]);

  // Synchronize YouTube player with leader's broadcasted playback state
  useEffect(() => {
    if (!isYouTube || !ytPlayerRef.current || typeof ytPlayerRef.current.getCurrentTime !== 'function') return;
    const player = ytPlayerRef.current;

    const leaderPlaying = playbackState.isPlaying;
    const leaderTime = playbackState.currentTime;
    const updatedAt = playbackState.updatedAt || Date.now();

    let expectedTime = leaderTime;
    if (leaderPlaying) {
      const elapsed = Math.max(0, (Date.now() - updatedAt) / 1000);
      expectedTime += elapsed;
    }

    const currTime = player.getCurrentTime() || 0;
    const drift = Math.abs(currTime - expectedTime);

    if (drift > 2.5) {
      setIsSyncing(true);
      player.seekTo(expectedTime, true);
      setTimeout(() => setIsSyncing(false), 800);
    }

    if (player.getPlayerState) {
      const state = player.getPlayerState();
      if (leaderPlaying && state !== 1) {
        player.playVideo();
        setIsPlaying(true);
      } else if (!leaderPlaying && state === 1) {
        player.pauseVideo();
        setIsPlaying(false);
      }
    }

    if (playbackState.playbackRate && player.getPlaybackRate && playbackState.playbackRate !== player.getPlaybackRate()) {
      player.setPlaybackRate(playbackState.playbackRate);
      setPlaybackRate(playbackState.playbackRate);
    }
  }, [playbackState, isYouTube]);

  // Synchronize player with leader's broadcasted playback state
  useEffect(() => {
    const video = videoRef.current;
    if (!video || mediaStream) return;

    const leaderPlaying = playbackState.isPlaying;
    const leaderTime = playbackState.currentTime;
    const updatedAt = playbackState.updatedAt || Date.now();

    // Calculate current expected time considering latency
    let expectedTime = leaderTime;
    if (leaderPlaying) {
      const elapsedSeconds = Math.max(0, (Date.now() - updatedAt) / 1000);
      expectedTime += elapsedSeconds;
    }

    // Check drift
    const timeDrift = Math.abs(video.currentTime - expectedTime);

    if (timeDrift > 1.8) {
      setIsSyncing(true);
      video.currentTime = expectedTime;
      setTimeout(() => setIsSyncing(false), 800);
    }

    if (leaderPlaying && video.paused) {
      video.play().catch(err => {
        console.warn('Playback play request prevented:', err);
      });
      setIsPlaying(true);
    } else if (!leaderPlaying && !video.paused) {
      video.pause();
      setIsPlaying(false);
    }

    if (playbackState.playbackRate && playbackState.playbackRate !== video.playbackRate) {
      video.playbackRate = playbackState.playbackRate;
      setPlaybackRate(playbackState.playbackRate);
    }
  }, [playbackState, mediaStream]);

  // Auto-hide controls
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
      }
    }, 3500);
  };

  // Trigger feedback banner
  const triggerFeedback = (msg: string) => {
    setFeedbackNotice(msg);
    setTimeout(() => setFeedbackNotice(null), 3000);
  };

  // Play / Pause Toggle
  const togglePlayPause = () => {
    if (isYouTube && ytPlayerRef.current) {
      const player = ytPlayerRef.current;
      if (isLeader) {
        if (typeof player.getPlayerState === 'function') {
          const state = player.getPlayerState();
          if (state === 1) { // Currently Playing -> Pause
            player.pauseVideo();
            setIsPlaying(false);
            if (onPlaybackChange) {
              onPlaybackChange({
                isPlaying: false,
                currentTime: player.getCurrentTime ? player.getCurrentTime() : currentTime,
                updatedAt: Date.now()
              });
            }
          } else { // Currently Paused -> Play
            player.playVideo();
            setIsPlaying(true);
            if (onPlaybackChange) {
              onPlaybackChange({
                isPlaying: true,
                currentTime: player.getCurrentTime ? player.getCurrentTime() : currentTime,
                updatedAt: Date.now()
              });
            }
          }
        }
      } else {
        if (onRequestControl) {
          onRequestControl('pause');
          triggerFeedback(isAr ? 'تم إرسال طلب إيقاف مؤقت للقائد' : 'Sent pause request to leader');
        }
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    if (isLeader) {
      if (video.paused) {
        video.play().catch(e => console.log(e));
        setIsPlaying(true);
        if (onPlaybackChange) {
          onPlaybackChange({
            isPlaying: true,
            currentTime: video.currentTime,
            updatedAt: Date.now()
          });
        }
      } else {
        video.pause();
        setIsPlaying(false);
        if (onPlaybackChange) {
          onPlaybackChange({
            isPlaying: false,
            currentTime: video.currentTime,
            updatedAt: Date.now()
          });
        }
      }
    } else {
      // Viewer clicks play/pause: offer to request pause from leader
      if (onRequestControl) {
        onRequestControl('pause');
        triggerFeedback(isAr ? 'تم إرسال طلب إيقاف مؤقت للقائد' : 'Sent pause request to leader');
      }
    }
  };

  // Jump forwards / backwards
  const handleJump = (seconds: number) => {
    if (isYouTube && ytPlayerRef.current) {
      if (isLeader) {
        const curr = ytPlayerRef.current.getCurrentTime ? ytPlayerRef.current.getCurrentTime() : currentTime;
        const newTime = Math.max(0, Math.min(duration || 9999, curr + seconds));
        if (typeof ytPlayerRef.current.seekTo === 'function') {
          ytPlayerRef.current.seekTo(newTime, true);
        }
        setCurrentTime(newTime);
        if (onPlaybackChange) {
          onPlaybackChange({
            currentTime: newTime,
            updatedAt: Date.now()
          });
        }
        triggerFeedback(seconds < 0 ? `-10s` : `+10s`);
      } else {
        if (seconds < 0 && onRequestControl) {
          onRequestControl('rewind_10');
          triggerFeedback(isAr ? 'تم إرسال طلب ترجيع 10 ثوانٍ' : 'Requested leader to rewind 10s');
        }
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    if (isLeader) {
      const newTime = Math.max(0, Math.min(duration, video.currentTime + seconds));
      video.currentTime = newTime;
      setCurrentTime(newTime);
      if (onPlaybackChange) {
        onPlaybackChange({
          currentTime: newTime,
          updatedAt: Date.now()
        });
      }
      triggerFeedback(seconds < 0 ? `-10s` : `+10s`);
    } else {
      // Viewer asks to go back
      if (seconds < 0 && onRequestControl) {
        onRequestControl('rewind_10');
        triggerFeedback(isAr ? 'تم إرسال طلب ترجيع 10 ثوانٍ' : 'Requested leader to rewind 10s');
      }
    }
  };

  // Seekbar change
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetTime = parseFloat(e.target.value);

    if (isYouTube && ytPlayerRef.current) {
      if (isLeader) {
        if (typeof ytPlayerRef.current.seekTo === 'function') {
          ytPlayerRef.current.seekTo(targetTime, true);
        }
        setCurrentTime(targetTime);
        if (onPlaybackChange) {
          onPlaybackChange({
            currentTime: targetTime,
            updatedAt: Date.now()
          });
        }
      } else {
        triggerFeedback(isAr ? 'القائد هو من يتحكم في شريط الوقت' : 'Leader controls timeline seeking');
      }
      return;
    }

    const video = videoRef.current;
    if (!video || !duration) return;

    if (isLeader) {
      video.currentTime = targetTime;
      setCurrentTime(targetTime);
      if (onPlaybackChange) {
        onPlaybackChange({
          currentTime: targetTime,
          updatedAt: Date.now()
        });
      }
    } else {
      triggerFeedback(isAr ? 'القائد هو من يتحكم في شريط الوقت' : 'Leader controls timeline seeking');
    }
  };

  // Volume & Mute
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (isYouTube && ytPlayerRef.current && typeof ytPlayerRef.current.setVolume === 'function') {
      ytPlayerRef.current.setVolume(val * 100);
      if (val === 0 && typeof ytPlayerRef.current.mute === 'function') {
        ytPlayerRef.current.mute();
        setIsMuted(true);
      } else if (val > 0 && typeof ytPlayerRef.current.unMute === 'function') {
        ytPlayerRef.current.unMute();
        setIsMuted(false);
      }
    }
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
      setIsMuted(val === 0);
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (isYouTube && ytPlayerRef.current) {
      if (nextMuted && typeof ytPlayerRef.current.mute === 'function') {
        ytPlayerRef.current.mute();
      } else if (!nextMuted && typeof ytPlayerRef.current.unMute === 'function') {
        ytPlayerRef.current.unMute();
      }
    }
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  // Fullscreen
  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.log('Fullscreen error:', err);
    }
  };

  // Picture in picture
  const togglePiP = async () => {
    if (!videoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await videoRef.current.requestPictureInPicture();
      }
    } catch (err) {
      console.log('PiP error:', err);
    }
  };

  // Rate change
  const handleRateChange = (rate: number) => {
    if (!isLeader) {
      triggerFeedback(isAr ? 'القائد فقط يمكنه تغيير السرعة' : 'Only leader can alter speed');
      return;
    }
    setPlaybackRate(rate);
    if (isYouTube && ytPlayerRef.current && typeof ytPlayerRef.current.setPlaybackRate === 'function') {
      ytPlayerRef.current.setPlaybackRate(rate);
    }
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    if (onPlaybackChange) {
      onPlaybackChange({ playbackRate: rate });
    }
  };

  // Format seconds to hh:mm:ss
  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const isScreenShare = videoSource?.type === 'screenshare' || !!mediaStream;

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className={`relative w-full aspect-video max-h-[75vh] bg-black rounded-xl sm:rounded-3xl overflow-hidden select-none group transition-all duration-300 shadow-2xl flex items-center justify-center ${
        hangoutMode 
          ? 'shadow-[0_0_50px_rgba(168,85,247,0.3),0_0_90px_rgba(245,158,11,0.18)] border border-amber-500/30' 
          : 'border border-purple-500/20'
      }`}
    >
      {/* Ambient Theater Backlight Glow for Hangout Mode */}
      {hangoutMode && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute -top-1/4 -left-1/4 w-[150%] h-[150%] bg-[radial-gradient(ellipse_at_center,rgba(147,51,234,0.18)_0%,rgba(217,119,6,0.12)_45%,transparent_70%)] animate-pulse" />
        </div>
      )}

      {/* Synchronized Notice Banner */}
      {feedbackNotice && (
        <div className="absolute top-3 sm:top-6 left-1/2 -translate-x-1/2 z-40 bg-zinc-950/90 border border-amber-500/50 text-amber-300 text-[10px] sm:text-xs font-bold px-3 py-1.5 sm:px-4 sm:py-2 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-1.5 sm:gap-2 animate-fade-in pointer-events-none max-w-[90%] text-center truncate">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">{feedbackNotice}</span>
        </div>
      )}

      {/* Syncing Indicator */}
      {isSyncing && (
        <div className="absolute top-3 sm:top-6 right-3 sm:right-6 z-40 bg-purple-950/90 border border-purple-400/50 text-purple-200 text-[9px] sm:text-[11px] font-bold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full backdrop-blur-md flex items-center gap-1.5 animate-pulse">
          <Clock className="w-3 h-3 text-amber-400" />
          <span>{isAr ? 'جاري المزامنة...' : 'Syncing...'}</span>
        </div>
      )}

      {/* YouTube or Standard Video Element */}
      {isYouTube ? (
        <div className="w-full h-full relative z-10 flex items-center justify-center bg-black">
          <div id={ytIframeId.current} className="w-full h-full" />
        </div>
      ) : (
        <video
          ref={videoRef}
          src={videoSource?.url}
          playsInline
          preload="metadata"
          onTimeUpdate={() => {
            if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
          }}
          onDurationChange={() => {
            if (videoRef.current) setDuration(videoRef.current.duration);
          }}
          onWaiting={() => setIsBuffering(true)}
          onPlaying={() => {
            setIsBuffering(false);
            setIsPlaying(true);
          }}
          onPause={() => setIsPlaying(false)}
          className="w-full h-full object-contain relative z-10"
          onClick={togglePlayPause}
        />
      )}

      {/* Buffering Spinner */}
      {isBuffering && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-xs pointer-events-none">
          <div className="w-10 h-10 sm:w-12 sm:h-12 border-3 sm:border-4 border-amber-500/20 border-t-amber-400 rounded-full animate-spin" />
        </div>
      )}

      {/* YouTube Watermark Badge */}
      {isYouTube && (
        <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 z-30 flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-rose-950/90 border border-rose-500/40 text-rose-300 text-[10px] sm:text-xs font-bold backdrop-blur-md shadow-lg pointer-events-none">
          <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded bg-rose-600 flex items-center justify-center text-white text-[8px] sm:text-[9px] font-black">
            ▶
          </div>
          <span>YouTube</span>
        </div>
      )}

      {/* Screen Sharing Watermark Badge */}
      {isScreenShare && (
        <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 z-30 flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-purple-950/80 border border-amber-500/40 text-amber-300 text-[10px] sm:text-xs font-bold backdrop-blur-md shadow-lg pointer-events-none">
          <Tv className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
          <span className="truncate max-w-[120px] sm:max-w-none">{isAr ? 'بث مباشر' : `Live: ${leaderName}`}</span>
        </div>
      )}

      {/* Leader Crown Badge in Top Right */}
      <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 z-30 hidden sm:flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-zinc-950/70 border border-white/10 text-white text-[10px] sm:text-[11px] font-bold backdrop-blur-md pointer-events-none">
        <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400" />
        <span className="text-zinc-400">{isAr ? 'القائد:' : 'Leader:'}</span>
        <span className="text-amber-300 font-black truncate max-w-[80px] sm:max-w-none">{leaderName}</span>
      </div>

      {/* Central Big Play/Pause Watermark Overlay on Hover or Pause */}
      {(!isPlaying || showControls) && !isBuffering && (
        <div 
          onClick={togglePlayPause}
          className="absolute inset-0 z-20 flex items-center justify-center cursor-pointer pointer-events-auto"
        >
          {!isPlaying && (
            <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-purple-700/80 via-amber-500/80 to-yellow-400/80 p-0.5 shadow-[0_0_35px_rgba(245,158,11,0.45)] transform transition-transform hover:scale-110 active:scale-95 flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-zinc-950/85 backdrop-blur-md flex items-center justify-center">
                <Play className="w-6 h-6 sm:w-8 sm:h-8 text-amber-300 ml-0.5 sm:ml-1 fill-amber-300" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* CUSTOM LUXURY VIDEO CONTROLS BAR (PURPLE & GOLD THEME)    */}
      {/* ======================================================== */}
      <div 
        className={`absolute bottom-0 inset-x-0 z-30 p-2 sm:p-4 bg-gradient-to-t from-black via-zinc-950/90 to-transparent transition-opacity duration-300 ${
          showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Timeline Seekbar with Golden Progress */}
        {!isScreenShare && duration > 0 && (
          <div className="w-full flex items-center gap-2 mb-1.5 sm:mb-2">
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              disabled={!isLeader}
              className={`w-full h-1 sm:h-1.5 rounded-lg appearance-none bg-white/20 accent-amber-400 transition-all ${
                isLeader ? 'cursor-pointer hover:h-2' : 'cursor-not-allowed opacity-80'
              }`}
              style={{
                background: `linear-gradient(to right, #F59E0B ${(currentTime / (duration || 1)) * 100}%, rgba(255,255,255,0.2) ${(currentTime / (duration || 1)) * 100}%)`
              }}
            />
          </div>
        )}

        {/* Control Buttons Row */}
        <div className={`flex items-center justify-between gap-1.5 sm:gap-2 ${themeName === 'liquidglass' ? 'liquid-glass-lens liquid-glass-panel p-2 sm:p-2.5 rounded-2xl border border-cyan-400/30' : ''}`}>
          {/* Left Controls: Play/Pause, Rewind, Forward, Time */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <button
              onClick={togglePlayPause}
              className="p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-gradient-to-r from-purple-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-black font-black transition-transform active:scale-90 shadow-md shadow-amber-500/20 cursor-pointer shrink-0"
              title={isPlaying ? (isAr ? 'إيقاف مؤقت' : 'Pause') : (isAr ? 'تشغيل' : 'Play')}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-black" /> : <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-black ml-0.5" />}
            </button>

            {/* Jump -10s */}
            <button
              onClick={() => handleJump(-10)}
              className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition-all cursor-pointer shrink-0"
              title={isLeader ? (isAr ? 'ترجيع 10 ثوانٍ' : 'Rewind 10s') : (isAr ? 'طلب ترجيع 10 ثوانٍ' : 'Request Rewind 10s')}
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            {/* Jump +10s (Leader only) */}
            {isLeader && (
              <button
                onClick={() => handleJump(10)}
                className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition-all cursor-pointer shrink-0"
                title={isAr ? 'تقديم 10 ثوانٍ' : 'Forward 10s'}
              >
                <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}

            {/* Volume Control: Slider visible on sm+, mute button always */}
            <div className="flex items-center gap-1 sm:gap-1.5 group/vol shrink-0">
              <button
                onClick={toggleMute}
                className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                {isMuted || volume === 0 ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="hidden sm:block w-14 sm:w-20 h-1 bg-white/20 rounded-lg appearance-none accent-amber-400 cursor-pointer"
              />
            </div>

            {/* Time Indicator */}
            {!isScreenShare && (
              <div className="text-[10px] sm:text-xs font-mono text-zinc-300 ml-0.5 sm:ml-1 shrink-0 truncate">
                <span className="text-amber-300 font-bold">{formatTime(currentTime)}</span>
                <span className="text-zinc-500"> / </span>
                <span>{formatTime(duration)}</span>
              </div>
            )}
          </div>

          {/* Right Controls: Viewer Request Buttons, Rate, PiP, Fullscreen */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Non-leader quick request buttons */}
            {!isLeader && onRequestControl && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    onRequestControl('pause');
                    triggerFeedback(isAr ? 'تم إرسال طلب إيقاف' : 'Pause requested');
                  }}
                  className="px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-xl bg-purple-950/80 border border-purple-400/40 hover:bg-purple-900 text-purple-200 text-[9px] sm:text-xs font-bold transition-all cursor-pointer shadow-sm"
                  title={isAr ? 'طلب إيقاف مؤقت من القائد' : 'Request pause from leader'}
                >
                  <span className="hidden xs:inline">{isAr ? 'طلب إيقاف' : 'Request Pause'}</span>
                  <span className="xs:hidden">{isAr ? 'إيقاف' : 'Pause'}</span>
                </button>
                <button
                  onClick={() => {
                    onRequestControl('rewind_10');
                    triggerFeedback(isAr ? 'تم إرسال طلب ترجيع' : 'Rewind requested');
                  }}
                  className="px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-xl bg-amber-950/80 border border-amber-500/40 hover:bg-amber-900 text-amber-200 text-[9px] sm:text-xs font-bold transition-all cursor-pointer shadow-sm"
                  title={isAr ? 'طلب ترجيع من القائد' : 'Request rewind 10s from leader'}
                >
                  <span className="hidden xs:inline">{isAr ? 'طلب ترجيع' : 'Request -10s'}</span>
                  <span className="xs:hidden">-10s</span>
                </button>
              </div>
            )}

            {/* Playback speed selector */}
            {!isScreenShare && isLeader && (
              <div className="relative group/speed">
                <button className="px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] sm:text-[11px] font-bold text-amber-300">
                  {playbackRate}x
                </button>
                <div className="absolute bottom-full right-0 mb-2 hidden group-hover/speed:flex flex-col bg-zinc-900 border border-white/10 rounded-xl p-1 shadow-2xl z-50">
                  {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                    <button
                      key={r}
                      onClick={() => handleRateChange(r)}
                      className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors ${
                        playbackRate === r ? 'bg-amber-500 text-black font-bold' : 'text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Picture-in-Picture: hidden on small screens */}
            <button
              onClick={togglePiP}
              className="hidden sm:flex p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-white/5 hover:bg-white/15 text-zinc-300 hover:text-white transition-all cursor-pointer"
              title={isAr ? 'صورة داخل صورة' : 'Picture in Picture'}
            >
              <PictureInPicture2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-white/5 hover:bg-white/15 text-zinc-300 hover:text-white transition-all cursor-pointer"
              title={isFullscreen ? (isAr ? 'خروج من ملء الشاشة' : 'Exit Fullscreen') : (isAr ? 'ملء الشاشة' : 'Fullscreen')}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
