import React, { startTransition, useEffect, useRef } from 'react';
import { MobileTabId } from './types';

export interface FluidDockItem {
  id: MobileTabId;
  label: string;
  icon: React.ReactNode;
}

interface FluidTabDockProps {
  items: FluidDockItem[];
  activeTab: MobileTabId;
  onSelectTab: (id: MobileTabId) => void;
  isAr?: boolean;
  isWinterThemeActive?: boolean;
}

type RGB = [number, number, number];

const INACTIVE_RGB: RGB = [100, 116, 139]; // #64748B
const ACTIVE_RGB_DEFAULT: RGB = [94, 200, 255]; // #5EC8FF
const ACTIVE_RGB_WINTER: RGB = [252, 211, 77]; // #FCD34D

function mixRgb(a: RGB, b: RGB, t: number): string {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return `rgb(${(a[0] + (b[0] - a[0]) * c) | 0},${(a[1] + (b[1] - a[1]) * c) | 0},${(a[2] + (b[2] - a[2]) * c) | 0})`;
}

export const FluidTabDock: React.FC<FluidTabDockProps> = ({
  items,
  activeTab,
  onSelectTab,
  isAr = false,
  isWinterThemeActive = false,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const iconRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const count = items.length;
  const activeIndex = Math.max(0, items.findIndex((i) => i.id === activeTab));

  const latestRef = useRef({
    items,
    activeIndex,
    isAr,
    isWinterThemeActive,
    onSelectTab,
  });
  latestRef.current = { items, activeIndex, isAr, isWinterThemeActive, onSelectTab };

  // Pure GPU dual-edge spring state (zero React state updates during drag or glide)
  const physRef = useRef({
    initialized: false,
    trackLeft: 0,
    trackWidth: 0,
    slotWidth: 0,
    left: 0,
    right: 0,
    vLeft: 0,
    vRight: 0,
    targetLeft: 0,
    targetRight: 0,
    dir: 1, // +1 right, -1 left
    dragging: false,
    pointerId: -1,
    lastPointerX: 0,
    pointerVel: 0,
    lastFrameTs: 0,
    rafId: null as number | null,
    reducedMotion: false,
    lastColors: [] as string[],
  });

  const indexToVisualIndex = (idx: number, ar: boolean, total: number) =>
    ar ? total - 1 - idx : idx;

  const paintDom = () => {
    const s = physRef.current;
    const pill = pillRef.current;
    if (!pill || s.slotWidth <= 0) return;

    const pillLeft = s.left;
    const pillRight = s.right;
    const width = Math.max(s.slotWidth, pillRight - pillLeft);
    const center = (pillLeft + pillRight) * 0.5;
    const tx = center - s.slotWidth * 0.5;
    // Cap horizontal stretch subtly so rounded ends stay crisp and smooth
    const scaleX = Math.min(1.58, Math.max(0.96, width / s.slotWidth));

    // 100% GPU compositor-only transform (zero layout/width reflow — locked 120fps)
    pill.style.transform = `translate3d(${tx.toFixed(2)}px,0,0) scaleX(${scaleX.toFixed(4)})`;

    // Real-time overlap color & gentle lift sync across icons
    const { isAr: ar, isWinterThemeActive: winter, items: list } = latestRef.current;
    const activeRgb = winter ? ACTIVE_RGB_WINTER : ACTIVE_RGB_DEFAULT;
    const stretchBoost = Math.max(0, scaleX - 1);

    for (let i = 0; i < list.length; i++) {
      const visIdx = indexToVisualIndex(i, ar, list.length);
      const tabLeft = visIdx * s.slotWidth;
      const tabRight = tabLeft + s.slotWidth;
      const overlapPx = Math.min(tabRight, pillRight) - Math.max(tabLeft, pillLeft);
      const raw = overlapPx <= 0 ? 0 : overlapPx >= s.slotWidth ? 1 : overlapPx / s.slotWidth;
      const eased = raw * raw * (3 - 2 * raw);

      const btn = btnRefs.current[i];
      if (btn) {
        const nextColor = mixRgb(INACTIVE_RGB, activeRgb, eased);
        if (s.lastColors[i] !== nextColor) {
          s.lastColors[i] = nextColor;
          btn.style.color = nextColor;
        }
      }

      const iconEl = iconRefs.current[i];
      if (iconEl) {
        const scale = 1 + eased * 0.12 + (eased > 0.1 ? Math.min(0.14, stretchBoost * 0.22) * eased : 0);
        const liftY = -(eased * 1.3);
        iconEl.style.transform = `translate3d(0,${liftY.toFixed(2)}px,0) scale(${scale.toFixed(3)})`;
      }
    }
  };

  const stepPhysics = (now: number) => {
    const s = physRef.current;
    const rawDt = s.lastFrameTs ? (now - s.lastFrameTs) * 0.001 : 0.0083;
    const dt = rawDt > 0.032 ? 0.032 : rawDt < 0.001 ? 0.001 : rawDt;
    s.lastFrameTs = now;

    if (s.reducedMotion) {
      s.left = s.targetLeft;
      s.right = s.targetRight;
      s.vLeft = 0;
      s.vRight = 0;
      paintDom();
      s.rafId = null;
      return;
    }

    // Crisp, fast, high-frequency dual-edge springs for locked 120fps responsiveness
    const movingRight = s.dir >= 0;
    const leadK = s.dragging ? 1500 : 920;
    const leadD = s.dragging ? 72 : 44;
    const trailK = s.dragging ? 760 : 460;
    const trailD = s.dragging ? 50 : 34;

    const kLeft = movingRight ? trailK : leadK;
    const dLeft = movingRight ? trailD : leadD;
    const kRight = movingRight ? leadK : trailK;
    const dRight = movingRight ? leadD : trailD;

    const subSteps = 2;
    const h = dt / subSteps;
    for (let step = 0; step < subSteps; step++) {
      s.vLeft += (-kLeft * (s.left - s.targetLeft) - dLeft * s.vLeft) * h;
      s.vRight += (-kRight * (s.right - s.targetRight) - dRight * s.vRight) * h;
      s.left += s.vLeft * h;
      s.right += s.vRight * h;

      if (s.right - s.left < s.slotWidth * 0.94) {
        const c = (s.left + s.right) * 0.5;
        const half = s.slotWidth * 0.47;
        s.left = c - half;
        s.right = c + half;
      }
    }

    paintDom();

    const settled =
      !s.dragging &&
      Math.abs(s.left - s.targetLeft) < 0.15 &&
      Math.abs(s.right - s.targetRight) < 0.15 &&
      Math.abs(s.vLeft) < 0.5 &&
      Math.abs(s.vRight) < 0.5;

    if (settled) {
      s.left = s.targetLeft;
      s.right = s.targetRight;
      s.vLeft = 0;
      s.vRight = 0;
      paintDom();
      s.rafId = null;
      s.lastFrameTs = 0;
    } else {
      s.rafId = requestAnimationFrame(stepPhysics);
    }
  };

  const ensureLoop = () => {
    const s = physRef.current;
    if (s.rafId === null) {
      s.lastFrameTs = performance.now();
      s.rafId = requestAnimationFrame(stepPhysics);
    }
  };

  const setTargetIndex = (idx: number, instant = false) => {
    const s = physRef.current;
    if (s.slotWidth <= 0) return;
    const { isAr: ar, items: list } = latestRef.current;
    const visIdx = indexToVisualIndex(idx, ar, list.length);
    const nextLeft = visIdx * s.slotWidth;
    const nextRight = nextLeft + s.slotWidth;
    const curCenter = (s.left + s.right) * 0.5;
    const nextCenter = (nextLeft + nextRight) * 0.5;

    if (Math.abs(nextCenter - curCenter) > 0.5) {
      s.dir = nextCenter > curCenter ? 1 : -1;
    }
    s.targetLeft = nextLeft;
    s.targetRight = nextRight;

    if (instant || s.reducedMotion) {
      s.left = nextLeft;
      s.right = nextRight;
      s.vLeft = 0;
      s.vRight = 0;
      paintDom();
      return;
    }
    ensureLoop();
  };

  // Measure track once and on resize (never during drag frames!)
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    physRef.current.reducedMotion = Boolean(
      typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );

    const measure = () => {
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0 || count <= 0) return;
      const s = physRef.current;
      s.trackLeft = rect.left;
      s.trackWidth = rect.width;
      s.slotWidth = rect.width / count;
      if (pillRef.current) {
        pillRef.current.style.width = `${s.slotWidth.toFixed(2)}px`;
      }
      s.initialized = true;
      setTargetIndex(latestRef.current.activeIndex, true);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => {
      ro.disconnect();
      if (physRef.current.rafId !== null) {
        cancelAnimationFrame(physRef.current.rafId);
        physRef.current.rafId = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  useEffect(() => {
    const s = physRef.current;
    if (!s.initialized || s.dragging) return;
    setTargetIndex(activeIndex, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, isAr]);

  useEffect(() => {
    physRef.current.lastColors = [];
    if (physRef.current.initialized) paintDom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWinterThemeActive]);

  // Cached-rect pointer calculation (zero layout thrash during 120Hz dragging)
  const pointerToSlotBounds = (clientX: number) => {
    const s = physRef.current;
    const halfSlot = s.slotWidth * 0.5;
    const minCenter = halfSlot;
    const maxCenter = s.trackWidth - halfSlot;
    const rawCenter = clientX - s.trackLeft;

    let center = rawCenter;
    if (rawCenter < minCenter) center = minCenter - (minCenter - rawCenter) * 0.22;
    if (rawCenter > maxCenter) center = maxCenter + (rawCenter - maxCenter) * 0.22;

    const dragStretch = Math.min(s.slotWidth * 0.36, Math.abs(s.pointerVel) * 0.022);
    const halfW = halfSlot + dragStretch * 0.5;

    const visFloat = Math.max(0, Math.min(count - 1, (rawCenter - halfSlot) / s.slotWidth));
    const visNearest = Math.round(visFloat);
    const nearestIdx = latestRef.current.isAr ? count - 1 - visNearest : visNearest;

    return {
      left: center - halfW,
      right: center + halfW,
      nearestIdx: Math.max(0, Math.min(count - 1, nearestIdx)),
    };
  };

  // Dragging moves ONLY the pill indicator at 120fps. Menu switches ONLY on finger/pointer release.
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const track = trackRef.current;
    if (!track) return;

    const rect = track.getBoundingClientRect();
    const s = physRef.current;
    s.trackLeft = rect.left;
    s.trackWidth = rect.width;
    s.slotWidth = rect.width / count;
    s.dragging = true;
    s.pointerId = e.pointerId;
    s.lastPointerX = e.clientX;
    s.pointerVel = 0;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const { left, right } = pointerToSlotBounds(e.clientX);
    const curCenter = (s.left + s.right) * 0.5;
    const nextCenter = (left + right) * 0.5;
    if (Math.abs(nextCenter - curCenter) > 0.5) {
      s.dir = nextCenter > curCenter ? 1 : -1;
    }
    s.targetLeft = left;
    s.targetRight = right;
    ensureLoop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = physRef.current;
    if (!s.dragging || s.pointerId !== e.pointerId) return;

    const dx = e.clientX - s.lastPointerX;
    s.pointerVel = s.pointerVel * 0.55 + dx * 18;
    s.lastPointerX = e.clientX;
    if (Math.abs(dx) > 0.35) {
      s.dir = dx > 0 ? 1 : -1;
    }

    const { left, right } = pointerToSlotBounds(e.clientX);
    s.targetLeft = left;
    s.targetRight = right;
    ensureLoop();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = physRef.current;
    if (!s.dragging || s.pointerId !== e.pointerId) return;
    s.dragging = false;
    s.pointerId = -1;
    s.pointerVel = 0;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    const { nearestIdx } = pointerToSlotBounds(e.clientX);
    setTargetIndex(nearestIdx, false);

    // Switch menu ONLY when the user releases their finger / pointer;
    // wrap in startTransition so React never blocks the pill's 120fps snap animation.
    const targetItem = latestRef.current.items[nearestIdx];
    if (targetItem && nearestIdx !== latestRef.current.activeIndex) {
      startTransition(() => {
        latestRef.current.onSelectTab(targetItem.id);
      });
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = physRef.current;
    if (!s.dragging || s.pointerId !== e.pointerId) return;
    s.dragging = false;
    s.pointerId = -1;
    s.pointerVel = 0;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    // Revert cleanly back to the active tab without switching menus on cancel
    setTargetIndex(latestRef.current.activeIndex, false);
  };

  return (
    <div
      className={`fixed bottom-0 inset-x-0 z-30 pointer-events-none px-4 pt-6 pb-[max(14px,env(safe-area-inset-bottom,14px))] ${
        isWinterThemeActive
          ? 'bg-gradient-to-t from-[#060c1b] via-[#060c1b]/88 to-transparent'
          : 'bg-gradient-to-t from-[#0b1326] via-[#0b1326]/95 to-transparent'
      }`}
    >
      <nav
        aria-label="Primary navigation"
        style={{ contain: 'layout style paint', transform: 'translate3d(0,0,0)' }}
        className={`pointer-events-auto mx-auto max-w-[336px] rounded-full p-1.5 border shadow-[0_10px_28px_rgba(0,0,0,0.62)] ${
          isWinterThemeActive
            ? 'bg-[#0b1326] border-amber-200/20'
            : 'bg-[#0f182e] border-white/[0.11]'
        }`}
      >
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          className="relative flex items-center touch-none select-none"
        >
          {/* Solid GPU-only sliding pill (translate3d + scaleX, zero width reflow, zero blur) */}
          <span
            ref={pillRef}
            aria-hidden="true"
            style={{ transformOrigin: 'center center' }}
            className={`pointer-events-none absolute top-0 left-0 h-12 rounded-full border z-10 will-change-transform ${
              isWinterThemeActive
                ? 'bg-[#3b2818] border-amber-300/35'
                : 'bg-[#1d2f56] border-[#5EC8FF]/30'
            }`}
          />

          {/* Existing Icon-Only Tabs */}
          {items.map((item, idx) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  btnRefs.current[idx] = el;
                }}
                type="button"
                onClick={(e) => {
                  if (e.detail === 0) onSelectTab(item.id);
                }}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                title={item.label}
                style={{
                  color: isActive
                    ? isWinterThemeActive
                      ? 'rgb(252,211,77)'
                      : 'rgb(94,200,255)'
                    : 'rgb(100,116,139)',
                }}
                className="relative z-20 flex-1 h-12 rounded-full flex items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-[#5EC8FF]/60 cursor-pointer select-none"
              >
                <span
                  ref={(el) => {
                    iconRefs.current[idx] = el;
                  }}
                  className="inline-flex items-center justify-center will-change-transform"
                >
                  {item.icon}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
