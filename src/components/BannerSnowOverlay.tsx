import React, { useEffect, useMemo, useRef } from 'react';

interface BannerSnowOverlayProps {
  compact?: boolean;
  seed?: string | number;
}

interface ChatCardSnowCapProps {
  variant?: number;
  seed?: string | number;
  radius?: number;
}

// --- Shared photographic macro snow grain texture cache ---
let cachedSnowImg: HTMLImageElement | null = null;
let snowImgListeners: Array<() => void> = [];
let snowImgLoading = false;

function getSnowGrainImage(onLoad: () => void): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  if (cachedSnowImg && cachedSnowImg.complete && cachedSnowImg.naturalWidth > 0) {
    return cachedSnowImg;
  }
  snowImgListeners.push(onLoad);
  if (!snowImgLoading) {
    snowImgLoading = true;
    const img = new Image();
    img.decoding = 'async';
    img.src = '/assets/snow-grain.webp';
    img.onload = () => {
      cachedSnowImg = img;
      const cbs = snowImgListeners.slice();
      snowImgListeners = [];
      cbs.forEach((cb) => cb());
    };
    img.onerror = () => {
      snowImgLoading = false;
      snowImgListeners = [];
    };
  }
  return null;
}

// Hash any string or number into a stable 32-bit unsigned seed
function hashSeed(input: string | number): number {
  const str = String(input);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1337;
}

// Fast deterministic PRNG (mulberry32) so every card keeps its own unique random pattern
function createRng(seedInt: number): () => number {
  let a = seedInt >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Exact mathematical top contour for a CSS rounded-[R] card
function cardTopY(x: number, width: number, radius: number, baseY: number): number {
  const r = Math.min(radius, width / 2);
  if (x < r) {
    const dx = r - x;
    return baseY + r - Math.sqrt(Math.max(0, r * r - dx * dx));
  }
  if (x > width - r) {
    const dx = x - (width - r);
    return baseY + r - Math.sqrt(Math.max(0, r * r - dx * dx));
  }
  return baseY;
}

// Build smooth, uneven, wind-sculpted marshmallow-like pillow mounds unique to each card
interface SnowMoundProfile {
  mounds: Array<{ center: number; width: number; amp: number; skew: number }>;
  lipMounds: Array<{ center: number; width: number; amp: number }>;
  baseThickness: number;
  windDir: number; // -1 = wind from left, +1 = wind from right
  texOffsetX: number;
  texOffsetY: number;
  startProgress: number;
  durationMs: number;
  sparklePoints: Array<{ u: number; v: number; r: number; a: number }>;
  coverageInset: number;
}

function buildCardSnowProfile(seedInt: number): SnowMoundProfile {
  const rng = createRng(seedInt);
  const windDir = rng() > 0.5 ? 1 : -1;

  // 2 to 4 uneven smooth rolling snow pillows across the card
  const moundCount = 2 + Math.floor(rng() * 3);
  const mounds: SnowMoundProfile['mounds'] = [];
  for (let i = 0; i < moundCount; i++) {
    const slot = (i + 0.5) / moundCount;
    const center = Math.max(0.1, Math.min(0.9, slot + (rng() - 0.5) * 0.24));
    const width = 0.14 + rng() * 0.18; // broad smooth pillows
    const amp = 4.2 + rng() * 9.8; // uneven asymmetric heights
    const skew = (rng() - 0.5) * 0.35 + windDir * 0.12;
    mounds.push({ center, width, amp, skew });
  }

  // Gentle organic overhanging snow cornice lip waves
  const lipCount = 3 + Math.floor(rng() * 3);
  const lipMounds: SnowMoundProfile['lipMounds'] = [];
  for (let i = 0; i < lipCount; i++) {
    lipMounds.push({
      center: 0.08 + (i / Math.max(1, lipCount - 1)) * 0.84 + (rng() - 0.5) * 0.09,
      width: 0.11 + rng() * 0.14,
      amp: 1.0 + rng() * 2.8,
    });
  }

  const sparkleCount = 6 + Math.floor(rng() * 6);
  const sparklePoints: SnowMoundProfile['sparklePoints'] = [];
  for (let s = 0; s < sparkleCount; s++) {
    sparklePoints.push({
      u: 0.08 + rng() * 0.84,
      v: 0.14 + rng() * 0.45,
      r: 0.7 + rng() * 0.85,
      a: 0.42 + rng() * 0.48,
    });
  }

  return {
    mounds,
    lipMounds,
    baseThickness: 4.5 + rng() * 3.2,
    windDir,
    texOffsetX: Math.floor(rng() * 320),
    texOffsetY: Math.floor(rng() * 320),
    // Start lightly dusted at slightly different depths so cards feel alive & organic
    startProgress: 0.07 + rng() * 0.18,
    // Very calm, slow, gradual buildup (~105–135 seconds per card)
    durationMs: 105_000 + Math.floor(rng() * 30_000),
    sparklePoints,
    coverageInset: 2 + rng() * 5,
  };
}

function sampleMoundHeight(u: number, profile: SnowMoundProfile): number {
  let h = profile.baseThickness;
  for (let i = 0; i < profile.mounds.length; i++) {
    const m = profile.mounds[i];
    const du = u - m.center;
    // Slight windward/leeward asymmetry for authentic wind-drifted snow
    const sideScale = du < 0 ? 1 + m.skew : 1 - m.skew;
    const norm = du / (m.width * Math.max(0.55, sideScale));
    h += m.amp * Math.exp(-norm * norm * 1.85);
  }
  return h;
}

function sampleLipOverhang(u: number, profile: SnowMoundProfile): number {
  let lip = 1.1;
  for (let i = 0; i < profile.lipMounds.length; i++) {
    const l = profile.lipMounds[i];
    const du = (u - l.center) / l.width;
    lip += l.amp * Math.exp(-du * du * 2.1);
  }
  return lip;
}

// Smooth cubic ease-out for calm, continuous accumulation
function easeAccumulate(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 2.1);
}

// Trace a silky quadratic spline through sampled points
function traceSmoothPolyline(ctx: CanvasRenderingContext2D, xs: number[], ys: number[]) {
  if (xs.length < 2) return;
  ctx.moveTo(xs[0], ys[0]);
  for (let i = 1; i < xs.length - 1; i++) {
    const midX = (xs[i] + xs[i + 1]) * 0.5;
    const midY = (ys[i] + ys[i + 1]) * 0.5;
    ctx.quadraticCurveTo(xs[i], ys[i], midX, midY);
  }
  const last = xs.length - 1;
  ctx.lineTo(xs[last], ys[last]);
}

function renderSmoothSnowPillow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  radius: number,
  baseY: number,
  profile: SnowMoundProfile,
  progress: number,
  snowImg: HTMLImageElement | null
) {
  ctx.clearRect(0, 0, width, height);
  if (width < 48 || progress <= 0.005) return;

  const p = easeAccumulate(progress);
  // Snow slowly spreads down the curved rounded shoulders as it deepens
  const maxInset = profile.coverageInset;
  const inset = Math.max(maxInset, 22 - p * (22 - maxInset));
  const leftEdge = inset;
  const rightEdge = width - inset;
  const span = rightEdge - leftEdge;
  if (span < 16) return;

  const sampleCount = Math.max(40, Math.min(96, Math.round(span / 4)));
  const xs: number[] = [];
  const baseYs: number[] = [];
  const topYs: number[] = [];
  const botYs: number[] = [];
  const heights: number[] = [];

  for (let i = 0; i <= sampleCount; i++) {
    const t = i / sampleCount; // 0..1 across snow cap span
    const x = leftEdge + t * span;
    const u = x / width; // 0..1 across card width (keeps asymmetric mounds anchored)
    const bY = cardTopY(x, width, radius, baseY);

    // Smooth pillowy shoulder taper wrapping gracefully along the rounded-[28px] arc
    const distNorm = Math.min(t, 1 - t) * 2; // 0 at tips, 1 in middle
    const shoulder = Math.min(1, distNorm / 0.24);
    const taper = Math.sin(shoulder * Math.PI * 0.5);
    const smoothTaper = taper * taper * (3 - 2 * taper);

    const rawHeight = sampleMoundHeight(u, profile);
    const h = Math.max(0.4, rawHeight * (0.08 + 0.92 * p) * smoothTaper);

    const rawLip = sampleLipOverhang(u, profile);
    const lip = rawLip * (0.28 + 0.72 * p) * smoothTaper;

    xs.push(x);
    baseYs.push(bY);
    heights.push(h);
    topYs.push(bY - h);
    botYs.push(bY + lip);
  }

  const traceClosedSnow = () => {
    ctx.beginPath();
    traceSmoothPolyline(ctx, xs, topYs);
    const revXs = xs.slice().reverse();
    const revBot = botYs.slice().reverse();
    for (let i = 0; i < revXs.length - 1; i++) {
      const midX = (revXs[i] + revXs[i + 1]) * 0.5;
      const midY = (revBot[i] + revBot[i + 1]) * 0.5;
      ctx.quadraticCurveTo(revXs[i], revBot[i], midX, midY);
    }
    ctx.lineTo(revXs[revXs.length - 1], revBot[revBot.length - 1]);
    ctx.closePath();
  };

  // Pass 1: Soft ambient contact shadow cast onto the curved card rim below
  ctx.save();
  ctx.shadowColor = `rgba(3, 8, 22, ${(0.34 + 0.34 * p).toFixed(3)})`;
  ctx.shadowBlur = 9;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3;
  traceClosedSnow();
  ctx.fillStyle = '#dde7f4';
  ctx.fill();
  ctx.restore();

  // Pass 2: Smooth volumetric snow body with cool arctic subsurface scattering gradient
  ctx.save();
  traceClosedSnow();
  ctx.clip();

  // Base pillowy gradient (pure moonlit white crest → cool ice-blue/lavender shadow belly)
  const minTop = Math.min(...topYs);
  const maxBot = Math.max(...botYs);
  const bodyGrad = ctx.createLinearGradient(0, minTop, 0, maxBot);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.32, '#f5f9ff');
  bodyGrad.addColorStop(0.62, '#dce7f5');
  bodyGrad.addColorStop(0.86, '#b8cae0');
  bodyGrad.addColorStop(1, '#98b0ce');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle unstretched macro photographic snow texture blended delicately inside
  if (snowImg && snowImg.naturalWidth > 0) {
    const pattern = ctx.createPattern(snowImg, 'repeat');
    if (pattern) {
      const mat = new DOMMatrix();
      mat.translateSelf(-profile.texOffsetX, -profile.texOffsetY);
      mat.scaleSelf(0.32, 0.32);
      pattern.setTransform(mat);
      ctx.globalAlpha = 0.42;
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
  }

  // Smooth directional mound highlights & soft blue concave valley shading (NO vertical stripes)
  for (let i = 0; i < profile.mounds.length; i++) {
    const m = profile.mounds[i];
    const cx = m.center * width;
    const rx = Math.max(22, m.width * width * 0.92);
    const localIdx = Math.max(0, Math.min(xs.length - 1, Math.round(((cx - leftEdge) / span) * (xs.length - 1))));
    const topY = topYs[localIdx];
    const moundH = heights[localIdx];

    // Luminous top highlight puff (slight windward offset)
    const hx = cx + profile.windDir * rx * 0.14;
    const hy = topY + Math.max(1.5, moundH * 0.24);
    const hGrad = ctx.createRadialGradient(hx, hy, 1, hx, hy, rx * 0.78);
    hGrad.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
    hGrad.addColorStop(0.55, 'rgba(244, 249, 255, 0.26)');
    hGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(hx - rx, Math.max(0, hy - rx), rx * 2, rx * 2);

    // Subtle cool sky-blue leeward shadow hugging the lower flank
    const sx = cx - profile.windDir * rx * 0.32;
    const sy = baseYs[localIdx] - moundH * 0.1;
    const sGrad = ctx.createRadialGradient(sx, sy, 1, sx, sy, rx * 0.65);
    sGrad.addColorStop(0, 'rgba(130, 158, 198, 0.28)');
    sGrad.addColorStop(1, 'rgba(130, 158, 198, 0)');
    ctx.fillStyle = sGrad;
    ctx.fillRect(sx - rx, Math.max(0, sy - rx), rx * 2, rx * 2);
  }

  // Soft contact ambient occlusion band curving strictly along the bottom cornice lip
  ctx.beginPath();
  traceSmoothPolyline(ctx, xs, botYs);
  ctx.strokeStyle = 'rgba(110, 138, 178, 0.48)';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Translucent luminous subsurface rim glow along the upper silhouette crest
  ctx.beginPath();
  traceSmoothPolyline(ctx, xs, topYs);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Soft subtle crystalline sparkles on sunlit crests
  for (let s = 0; s < profile.sparklePoints.length; s++) {
    const sp = profile.sparklePoints[s];
    const x = sp.u * width;
    if (x <= leftEdge + 12 || x >= rightEdge - 12) continue;
    const idx = Math.max(0, Math.min(xs.length - 1, Math.round(((x - leftEdge) / span) * (xs.length - 1))));
    if (heights[idx] < 4) continue;
    const sy = topYs[idx] + heights[idx] * sp.v;
    ctx.fillStyle = `rgba(255, 255, 255, ${(sp.a * p).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, sy, sp.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Smooth, uneven, wind-sculpted photorealistic snow drift cap that traces the EXACT
 * rounded-[28px] curve of each chat card with its own unique pattern and grows slowly.
 */
export const ChatCardSnowCap: React.FC<ChatCardSnowCapProps> = ({
  variant = 0,
  seed,
  radius = 28,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const seedInt = useMemo(() => hashSeed(seed ?? `card-${variant}`), [seed, variant]);
  const profile = useMemo(() => buildCardSnowProfile(seedInt), [seedInt]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseY = 26;
    const totalH = 62;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (startTimeRef.current === null) {
      startTimeRef.current = performance.now() - profile.startProgress * profile.durationMs;
    }

    let currentWidth = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let snowImg: HTMLImageElement | null = null;
    let rafId: number | null = null;
    let lastDrawTs = 0;

    const drawFrame = (now: number, force = false) => {
      if (currentWidth < 48) return;
      const elapsed = now - (startTimeRef.current ?? now);
      const progress = reducedMotion
        ? 1
        : Math.min(1, Math.max(profile.startProgress, elapsed / profile.durationMs));

      // Throttle canvas redraws gently (~6-7 fps) since snow accumulates very slowly
      if (!force && now - lastDrawTs < 150 && progress < 1) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      lastDrawTs = now;
      renderSmoothSnowPillow(ctx, currentWidth, totalH, radius, baseY, profile, progress, snowImg);

      if (progress < 1) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const sizeAndDraw = () => {
      const rect = wrap.getBoundingClientRect();
      const nextW = Math.round(rect.width);
      if (nextW < 48) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (nextW !== currentWidth || canvas.width !== Math.round(nextW * dpr)) {
        currentWidth = nextW;
        canvas.width = Math.round(nextW * dpr);
        canvas.height = Math.round(totalH * dpr);
        canvas.style.width = `${nextW}px`;
        canvas.style.height = `${totalH}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      drawFrame(performance.now(), true);
    };

    snowImg = getSnowGrainImage(() => {
      snowImg = cachedSnowImg;
      drawFrame(performance.now(), true);
    });

    sizeAndDraw();

    const ro = new ResizeObserver(() => {
      sizeAndDraw();
    });
    ro.observe(wrap);

    return () => {
      ro.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [profile, radius]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none select-none absolute -top-[26px] inset-x-0 h-[62px] z-[12]"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};

// --- Per-card randomized falling snowflakes & powdery specks ---
const MiniCrystalFlake: React.FC<{ className?: string; size?: number }> = ({
  className = '',
  size = 10,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <line x1="12" y1="2" x2="12" y2="22" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
      <line x1="19.07" y1="4.93" x2="4.93" y2="19.07" />
      <path d="M9.5 4.8L12 7.2L14.5 4.8" />
      <path d="M9.5 19.2L12 16.8L14.5 19.2" />
      <path d="M4.8 9.5L7.2 12L4.8 14.5" />
      <path d="M19.2 9.5L16.8 12L19.2 14.5" />
    </g>
  </svg>
);

/**
 * Randomly distributed falling snow dust and delicate 6-point crystal flakes.
 * Every card receives its own unique random pattern when given a unique `seed`.
 */
export const BannerSnowOverlay: React.FC<BannerSnowOverlayProps> = ({
  compact = false,
  seed = 'default-banner',
}) => {
  const { flakes, speckles } = useMemo(() => {
    const rng = createRng(hashSeed(`flakes-${seed}`));
    const flakeCount = compact ? 7 + Math.floor(rng() * 5) : 10 + Math.floor(rng() * 5);
    const windBias = (rng() - 0.5) * 14; // gentle card-specific breeze direction

    const genFlakes = Array.from({ length: flakeCount }, () => {
      const isStar = rng() < 0.28;
      const durationSec = 5.2 + rng() * 4.6;
      const delaySec = -(rng() * durationSec);
      const driftPx = Math.round(windBias + (rng() - 0.5) * 18);
      return {
        left: `${(3 + rng() * 94).toFixed(1)}%`,
        size: isStar ? 7 + rng() * 3.2 : 1.3 + rng() * 1.8,
        delay: `${delaySec.toFixed(2)}s`,
        duration: `${durationSec.toFixed(2)}s`,
        drift: `${driftPx}px`,
        opacity: Number((isStar ? 0.45 + rng() * 0.35 : 0.4 + rng() * 0.45).toFixed(2)),
        isStar,
      };
    });

    const specCount = 5 + Math.floor(rng() * 5);
    const genSpecs = Array.from({ length: specCount }, () => ({
      left: `${(6 + rng() * 88).toFixed(1)}%`,
      top: `${(6 + rng() * 9).toFixed(1)}px`,
      size: Number((1.1 + rng() * 1.0).toFixed(1)),
      opacity: Number((0.35 + rng() * 0.32).toFixed(2)),
    }));

    return { flakes: genFlakes, speckles: genSpecs };
  }, [compact, seed]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[4] rounded-[inherit]"
    >
      {/* Subtle cool frost mist beneath the curved snow ledge */}
      <div className="absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-slate-100/10 via-sky-100/3 to-transparent" />

      {/* Randomized static micro snow dust clinging right under the cornice lip */}
      {speckles.map((s, idx) => (
        <span
          key={`sp-${idx}`}
          className="absolute rounded-full bg-white"
          style={{
            left: s.left,
            top: s.top,
            width: `${s.size}px`,
            height: `${s.size}px`,
            opacity: s.opacity,
          }}
        />
      ))}

      {/* Unique randomized drifting flakes & delicate crystal stars */}
      {flakes.map((flake, idx) =>
        flake.isStar ? (
          <span
            key={idx}
            className="wc-bar-snowflake absolute top-0 text-white/90"
            style={
              {
                left: flake.left,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
                '--snow-drift': flake.drift,
                '--snow-opacity': flake.opacity,
              } as React.CSSProperties
            }
          >
            <MiniCrystalFlake size={flake.size} />
          </span>
        ) : (
          <span
            key={idx}
            className="wc-bar-snowflake absolute top-0 rounded-full bg-white shadow-[0_0_3px_rgba(255,255,255,0.65)]"
            style={
              {
                left: flake.left,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
                '--snow-drift': flake.drift,
                '--snow-opacity': flake.opacity,
              } as React.CSSProperties
            }
          />
        )
      )}
    </div>
  );
};
