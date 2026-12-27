import React, { useEffect, useRef } from 'react';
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
  const c = Math.max(0, Math.min(1, t));
  const r = Math.round(a[0] + (b[0] - a[0]) * c);
  const g = Math.round(a[1] + (b[1] - a[1]) * c);
  const bl = Math.round(a[2] + (b[2] - a[2]) * c);
  return `rgb(${r}, ${g}, ${bl})`;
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

  // Keep latest props available inside the rAF physics loop without restarting it
  const latestRef = useRef({
    items,
    activeIndex,
    isAr,
    isWinterThemeActive,
    onSelectTab,
  });
  latestRef.current = { items, activeIndex, isAr, isWinterThemeActive, onSelectTab };

  // Dual-edge spring state (in visual pixels along the track)
  const physRef = useRef({
    initialized: false,
    trackWidth: 0,
    slotWidth: 0,
    left: 0,
    right: 0,
    vLeft: 0,
    vRight: 0,
    targetLeft: 0,
    targetRight: 0,
    dir: 1, // +1 moving right, -1 moving left
    dragging: false,
    pointerId: -1,
    lastSlotIdx: activeIndex,
    lastPointerX: 0,
    pointerVel: 0,
    lastFrameTs: 0,
    rafId: null as number | null,
    reducedMotion: false,
  });

  const indexToVisualIndex = (idx: number, ar: boolean, total: number) =>
    ar ? total - 1 - idx : idx;

  const paintDom = () => {
    const s = physRef.current;
    const pill = pillRef.current;
    if (!pill || s.slotWidth <= 0) return;

    const pillLeft = s.left;
    const pillRight = s.right;
    const width = Math.max(s.slotWidth * 0.92, pillRight - pillLeft);

    // Pure compositor-friendly transform + width (preserves perfect pill semicircles)
    pill.style.transform = `translate3d(${pillLeft.toFixed(2)}px, 0, 0)`;
    pill.style.width = `${width.toFixed(2)}px`;

    // Real-time color cross-fade synced with indicator overlap across every tab
    const { isAr: ar, isWinterThemeActive: winter, items: list } = latestRef.current;
    const activeRgb = winter ? ACTIVE_RGB_WINTER : ACTIVE_RGB_DEFAULT;
    const stretchAmount = Math.max(0, width / s.slotWidth - 1);

    for (let i = 0; i < list.length; i++) {
      const btn = btnRefs.current[i];
      const iconEl = iconRefs.current[i];
      const visIdx = indexToVisualIndex(i, ar, list.length);
      const tabLeft = visIdx * s.slotWidth;
      const tabRight = tabLeft + s.slotWidth;

      const overlapPx = Math.max(0, Math.min(tabRight, pillRight) - Math.max(tabLeft, pillLeft));
      const overlap = Math.max(0, Math.min(1, overlapPx / s.slotWidth));
      // Smooth S-curve for graceful color transition
      const eased = overlap * overlap * (3 - 2 * overlap);

      if (btn) {
        btn.style.color = mixRgb(INACTIVE_RGB, activeRgb, eased);
      }
      if (iconEl) {
        const scale = 1 + eased * 0.1 + (eased > 0.15 ? Math.min(0.12, stretchAmount * 0.16) * eased : 0);
        iconEl.style.transform = `translate3d(0, ${(-eased * 1.1).toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
      }
    }
  };

  const stepPhysics = (now: number) => {
    const s = physRef.current;
    const rawDt = s.lastFrameTs ? (now - s.lastFrameTs) / 1000 : 1 / 60;
    const dt = Math.min(0.032, Math.max(0.001, rawDt));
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

    // Determine leading vs trailing edge so the pill stretches in the direction of travel,
    // proportional to jump distance, then smoothly contracts back to the exact tab width.
    const movingRight = s.dir >= 0;
    const leadK = s.dragging ? 560 : 420;
    const leadD = s.dragging ? 34 : 26;
    const trailK = s.dragging ? 310 : 215;
    const trailD = s.dragging ? 28 : 23;

    const kLeft = movingRight ? trailK : leadK;
    const dLeft = movingRight ? trailD : leadD;
    const kRight = movingRight ? leadK : trailK;
    const dRight = movingRight ? leadD : trailD;

    const aLeft = -kLeft * (s.left - s.targetLeft) - dLeft * s.vLeft;
    const aRight = -kRight * (s.right - s.targetRight) - dRight * s.vRight;

    s.vLeft += aLeft * dt;
    s.vRight += aRight * dt;
    s.left += s.vLeft * dt;
    s.right += s.vRight * dt;

    // Prevent edges from ever collapsing inside each other during extreme rebound
    const minW = s.slotWidth * 0.92;
    if (s.right - s.left < minW) {
      const center = (s.left + s.right) * 0.5;
      s.left = center - minW * 0.5;
      s.right = center + minW * 0.5;
    }

    paintDom();

    const settled =
      !s.dragging &&
      Math.abs(s.left - s.targetLeft) < 0.25 &&
      Math.abs(s.right - s.targetRight) < 0.25 &&
      Math.abs(s.vLeft) < 0.8 &&
      Math.abs(s.vRight) < 0.8;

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
    const currentCenter = (s.left + s.right) * 0.5;
    const nextCenter = (nextLeft + nextRight) * 0.5;

    if (Math.abs(nextCenter - currentCenter) > 0.5) {
      s.dir = nextCenter > currentCenter ? 1 : -1;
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

  // Measure dock track & respond to resizes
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
      s.trackWidth = rect.width;
      s.slotWidth = rect.width / count;
      if (!s.initialized) {
        s.initialized = true;
        setTargetIndex(latestRef.current.activeIndex, true);
      } else {
        setTargetIndex(latestRef.current.activeIndex, true);
      }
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

  // Animate indicator smoothly whenever activeTab or direction/theme changes
  useEffect(() => {
    const s = physRef.current;
    if (!s.initialized || s.dragging) return;
    s.lastSlotIdx = activeIndex;
    setTargetIndex(activeIndex, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, isAr]);

  useEffect(() => {
    if (physRef.current.initialized) paintDom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWinterThemeActive]);

  // Pointer & touch coordinate helper with subtle rubber-band edges
  const pointerToCenter = (clientX: number) => {
    const track = trackRef.current;
    const s = physRef.current;
    if (!track || s.slotWidth <= 0) {
      return { left: 0, right: s.slotWidth, nearestIdx: latestRef.current.activeIndex };
    }
    const rect = track.getBoundingClientRect();
    const halfSlot = s.slotWidth * 0.5;
    const minCenter = halfSlot;
    const maxCenter = rect.width - halfSlot;
    const rawCenter = clientX - rect.left;

    // Gentle rubber-band overshoot past outer left/right slots
    let center = rawCenter;
    if (rawCenter < minCenter) center = minCenter - (minCenter - rawCenter) * 0.22;
    if (rawCenter > maxCenter) center = maxCenter + (rawCenter - maxCenter) * 0.22;

    // Subtle velocity-proportional stretch while dragging
    const dragStretch = Math.min(s.slotWidth * 0.34, Math.abs(s.pointerVel) * 0.025);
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

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const s = physRef.current;
    s.dragging = true;
    s.pointerId = e.pointerId;
    s.lastPointerX = e.clientX;
    s.pointerVel = 0;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const { left, right, nearestIdx } = pointerToCenter(e.clientX);
    const currentCenter = (s.left + s.right) * 0.5;
    const nextCenter = (left + right) * 0.5;
    if (Math.abs(nextCenter - currentCenter) > 0.5) {
      s.dir = nextCenter > currentCenter ? 1 : -1;
    }
    s.targetLeft = left;
    s.targetRight = right;
    ensureLoop();

    if (nearestIdx !== s.lastSlotIdx) {
      s.lastSlotIdx = nearestIdx;
      latestRef.current.onSelectTab(latestRef.current.items[nearestIdx].id);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = physRef.current;
    if (!s.dragging || s.pointerId !== e.pointerId) return;

    const dx = e.clientX - s.lastPointerX;
    s.pointerVel = s.pointerVel * 0.55 + dx * 18;
    s.lastPointerX = e.clientX;
    if (Math.abs(dx) > 0.4) {
      s.dir = dx > 0 ? 1 : -1;
    }

    const { left, right, nearestIdx } = pointerToCenter(e.clientX);
    s.targetLeft = left;
    s.targetRight = right;
    ensureLoop();

    if (nearestIdx !== s.lastSlotIdx) {
      s.lastSlotIdx = nearestIdx;
      latestRef.current.onSelectTab(latestRef.current.items[nearestIdx].id);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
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
    const { nearestIdx } = pointerToCenter(e.clientX);
    s.lastSlotIdx = nearestIdx;
    setTargetIndex(nearestIdx, false);
    if (latestRef.current.items[nearestIdx].id !== activeTab) {
      latestRef.current.onSelectTab(latestRef.current.items[nearestIdx].id);
    }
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
        className={`pointer-events-auto mx-auto max-w-[336px] rounded-full p-1.5 border shadow-[0_14px_40px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.08)] ${
          isWinterThemeActive
            ? 'bg-[#0b1326] border-amber-200/20'
            : 'bg-[#0f182e] border-white/[0.11]'
        }`}
      >
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="relative flex items-center touch-none select-none"
        >
          {/* Solid Stretchy Sliding Pill Indicator (no blur/glass, dual-edge rAF spring physics) */}
          <span
            ref={pillRef}
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 left-0 h-12 rounded-full border z-10 will-change-transform ${
              isWinterThemeActive
                ? 'bg-[#3b2818] border-amber-300/35'
                : 'bg-[#1d2f56] border-[#5EC8FF]/30'
            }`}
          />

          {/* Existing Icon-Only Tabs with Real-Time Overlap Color Sync */}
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
                  // Pointer clicks already fire via pointerdown/up; keep keyboard activation working.
                  if (e.detail === 0) onSelectTab(item.id);
                }}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                title={item.label}
                style={{
                  color: isActive
                    ? isWinterThemeActive
                      ? 'rgb(252, 211, 77)'
                      : 'rgb(94, 200, 255)'
                    : 'rgb(100, 116, 139)',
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
