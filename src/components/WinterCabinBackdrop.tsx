import React, { useEffect, useRef } from 'react';
import { WINTER_CABIN_VIDEO_PATH } from '../lib/limitedDrops';

interface WinterCabinBackdropProps {
  isLiteMode?: boolean;
}

export const WinterCabinBackdrop: React.FC<WinterCabinBackdropProps> = ({ isLiteMode = false }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isLiteMode || prefersReduced) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }, [isLiteMode]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060d1c]"
    >
      <video
        ref={videoRef}
        src={WINTER_CABIN_VIDEO_PATH}
        autoPlay={!isLiteMode}
        muted
        loop
        playsInline
        preload="auto"
        className="w-full h-full object-cover object-center scale-[1.02]"
      />
      {/* Measured Midnight Pine Scrim & Warm Cabin Glow for >= 4.5:1 Contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 62%, rgba(217, 119, 6, 0.14) 0%, rgba(7, 13, 29, 0.58) 54%, rgba(5, 10, 22, 0.82) 100%)',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#060c1b]/65 via-transparent to-[#050a17]/80" />
    </div>
  );
};
