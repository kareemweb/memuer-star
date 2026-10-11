import React from 'react';
import popcornLogoImg from '../assets/popcorn_logo.jpg';

interface PopcornLogoProps {
  className?: string;
  size?: number | string;
  variant?: 'image' | 'vector';
  showGlow?: boolean;
}

export function PopcornLogo({ 
  className = '', 
  size = 40, 
  variant = 'image', 
  showGlow = true 
}: PopcornLogoProps) {
  const pixelSize = typeof size === 'number' ? `${size}px` : size;

  if (variant === 'image') {
    return (
      <div 
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
        style={{ width: pixelSize, height: pixelSize }}
      >
        {showGlow && (
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-purple-600/40 via-amber-500/30 to-yellow-400/20 blur-md pointer-events-none" />
        )}
        <img 
          src={popcornLogoImg} 
          alt="Popcorn Premium Cinema" 
          className="w-full h-full object-cover rounded-xl border border-amber-500/40 shadow-lg relative z-10"
          onError={(e) => {
            // Fallback to vector if image path has trouble
            const target = e.currentTarget;
            target.style.display = 'none';
            if (target.nextElementSibling) {
              (target.nextElementSibling as HTMLElement).style.display = 'block';
            }
          }}
        />
        {/* Hidden fallback vector */}
        <div style={{ display: 'none' }} className="w-full h-full relative z-10">
          <PopcornVectorLogo size={pixelSize} />
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: pixelSize, height: pixelSize }}
    >
      {showGlow && (
        <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-purple-600/30 to-amber-500/30 blur-md pointer-events-none" />
      )}
      <PopcornVectorLogo size={pixelSize} />
    </div>
  );
}

export function PopcornVectorLogo({ size = 36 }: { size?: number | string }) {
  return (
    <svg 
      viewBox="0 0 64 64" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: size, height: size }}
      className="drop-shadow-[0_2px_10px_rgba(217,119,6,0.35)]"
    >
      <defs>
        <linearGradient id="popcornGoldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="popcornPurpleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="50%" stopColor="#6B21A8" />
          <stop offset="100%" stopColor="#3B0764" />
        </linearGradient>
        <linearGradient id="popcornKernelGlow" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="70%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Fluffy Golden Popcorn Kernels Cloud */}
      <circle cx="24" cy="20" r="7" fill="url(#popcornKernelGlow)" />
      <circle cx="34" cy="16" r="8" fill="url(#popcornKernelGlow)" />
      <circle cx="44" cy="21" r="7" fill="url(#popcornKernelGlow)" />
      <circle cx="18" cy="24" r="6" fill="#F59E0B" />
      <circle cx="28" cy="18" r="7" fill="#FEF08A" />
      <circle cx="38" cy="19" r="6.5" fill="#FEF08A" />
      <circle cx="48" cy="25" r="5.5" fill="#F59E0B" />
      <circle cx="32" cy="22" r="5" fill="#FDE68A" />

      {/* Golden Kernel Highlights */}
      <circle cx="26" cy="16" r="1.5" fill="#FFFBEB" opacity="0.9" />
      <circle cx="35" cy="13" r="2" fill="#FFFBEB" opacity="0.9" />
      <circle cx="43" cy="18" r="1.5" fill="#FFFBEB" opacity="0.9" />

      {/* Popcorn Bucket Upper Rim (Metallic Gold) */}
      <rect x="13" y="27" width="38" height="5" rx="2.5" fill="url(#popcornGoldGradient)" stroke="#78350F" strokeWidth="0.8" />

      {/* Bucket Body: Trapeze with Purple & Gold Stripes */}
      <path 
        d="M16 32 L20 57 C20.5 59 22 60 24 60 L40 60 C42 60 43.5 59 44 57 L48 32 Z" 
        fill="url(#popcornPurpleGradient)" 
        stroke="url(#popcornGoldGradient)"
        strokeWidth="1.2"
      />

      {/* Vertical Gold Accent Stripes */}
      <path d="M22 32 L25 59" stroke="url(#popcornGoldGradient)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M32 32 L32 60" stroke="url(#popcornGoldGradient)" strokeWidth="3" strokeLinecap="round" />
      <path d="M42 32 L39 59" stroke="url(#popcornGoldGradient)" strokeWidth="2.5" strokeLinecap="round" />

      {/* Center Royal Gold Crest Shield */}
      <ellipse cx="32" cy="46" rx="5" ry="6" fill="url(#popcornGoldGradient)" stroke="#FFFBEB" strokeWidth="0.6" />
      <path d="M30 46 L32 43 L34 46 L32 49 Z" fill="#4C1D95" />

      {/* Bottom Gold Base Rim */}
      <rect x="22" y="58" width="20" height="3" rx="1.5" fill="url(#popcornGoldGradient)" />
    </svg>
  );
}
