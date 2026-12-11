import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ZoomIn, ZoomOut, RotateCcw, Loader2 } from 'lucide-react';

interface BannerCropModalProps {
  isOpen: boolean;
  file: File | null;
  imageUrl?: string | null;
  isAr: boolean;
  onCancel: () => void;
  onSaveCropped: (croppedFile: File) => Promise<void> | void;
}

// Wide contact-cover aspect ratio (3.6 : 1) matching Chats contact buttons & Profile cards
const CROP_ASPECT = 3.6;
const OUTPUT_WIDTH = 1260;
const OUTPUT_HEIGHT = 350;

export const BannerCropModal: React.FC<BannerCropModalProps> = ({
  isOpen,
  file,
  imageUrl,
  isAr,
  onCancel,
  onSaveCropped,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [srcUrl, setSrcUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({ width: 390, height: 520 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cropError, setCropError] = useState<string | null>(null);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const dragLastRef = useRef<{ x: number; y: number } | null>(null);

  // Create object URL for local File or load provided URL
  useEffect(() => {
    if (!isOpen) {
      setSrcUrl(null);
      setNaturalSize(null);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setCropError(null);
      return;
    }

    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setSrcUrl(objectUrl);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setCropError(null);
      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    }

    if (imageUrl) {
      setSrcUrl(imageUrl);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setCropError(null);
    }
  }, [isOpen, file, imageUrl]);

  // Measure center workspace dynamically
  useEffect(() => {
    if (!isOpen || !stageRef.current) return;
    const el = stageRef.current;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen]);

  // Compute centered crop box matching contact cover aspect ratio
  const cropBox = useMemo(() => {
    const maxW = Math.min(stageSize.width, 760);
    let w = Math.max(200, maxW);
    let h = w / CROP_ASPECT;
    const maxAllowedH = Math.max(90, stageSize.height * 0.65);
    if (h > maxAllowedH) {
      h = maxAllowedH;
      w = h * CROP_ASPECT;
    }
    return {
      width: Math.round(w),
      height: Math.round(h),
    };
  }, [stageSize.width, stageSize.height]);

  // Minimum scale ensuring image ALWAYS covers 100% of cropBox (zero gaps)
  const baseScale = useMemo(() => {
    if (!naturalSize) return 1;
    return Math.max(
      cropBox.width / Math.max(1, naturalSize.width),
      cropBox.height / Math.max(1, naturalSize.height)
    );
  }, [naturalSize, cropBox.width, cropBox.height]);

  const currentScale = baseScale * zoom;
  const dispWidth = naturalSize ? naturalSize.width * currentScale : cropBox.width;
  const dispHeight = naturalSize ? naturalSize.height * currentScale : cropBox.height;

  const clampOffset = useCallback(
    (nextX: number, nextY: number, scaleOverride?: number) => {
      if (!naturalSize) return { x: 0, y: 0 };
      const s = scaleOverride ?? currentScale;
      const w = naturalSize.width * s;
      const h = naturalSize.height * s;
      const maxX = Math.max(0, (w - cropBox.width) / 2);
      const maxY = Math.max(0, (h - cropBox.height) / 2);
      return {
        x: Math.max(-maxX, Math.min(maxX, nextX)),
        y: Math.max(-maxY, Math.min(maxY, nextY)),
      };
    },
    [naturalSize, currentScale, cropBox.width, cropBox.height]
  );

  // Re-clamp whenever zoom or window size changes
  useEffect(() => {
    setOffset((prev) => clampOffset(prev.x, prev.y));
  }, [clampOffset]);

  const handleZoomChange = (nextZoomRaw: number) => {
    const nextZoom = Math.max(1, Math.min(3.5, Number(nextZoomRaw.toFixed(2))));
    const nextScale = baseScale * nextZoom;
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextScale));
  };

  const getPinchDistance = (pts: Array<{ x: number; y: number }>) => {
    if (pts.length < 2) return 0;
    const dx = pts[0].x - pts[1].x;
    const dy = pts[0].y - pts[1].y;
    return Math.hypot(dx, dy);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (saving) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      setIsDragging(true);
      dragLastRef.current = { x: e.clientX, y: e.clientY };
      pinchStartRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts: Array<{ x: number; y: number }> = [...pointersRef.current.values()];
      pinchStartRef.current = {
        dist: getPinchDistance(pts),
        zoom,
      };
      dragLastRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts: Array<{ x: number; y: number }> = [...pointersRef.current.values()];
      const dist = getPinchDistance(pts);
      if (pinchStartRef.current.dist > 10) {
        const ratio = dist / pinchStartRef.current.dist;
        handleZoomChange(pinchStartRef.current.zoom * ratio);
      }
      return;
    }

    if (pointersRef.current.size === 1 && dragLastRef.current) {
      const dx = e.clientX - dragLastRef.current.x;
      const dy = e.clientY - dragLastRef.current.y;
      dragLastRef.current = { x: e.clientX, y: e.clientY };
      setOffset((prev) => clampOffset(prev.x + dx, prev.y + dy));
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 1) {
      const remaining: { x: number; y: number } = [...pointersRef.current.values()][0];
      dragLastRef.current = remaining;
      pinchStartRef.current = null;
    } else if (pointersRef.current.size === 0) {
      setIsDragging(false);
      dragLastRef.current = null;
      pinchStartRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!naturalSize) return;
    const delta = -e.deltaY * 0.0018;
    handleZoomChange(zoom + delta);
  };

  const handleSave = async () => {
    if (!imgRef.current || !naturalSize || saving) return;
    setSaving(true);
    setCropError(null);

    try {
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_WIDTH;
      canvas.height = OUTPUT_HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable');

      // Map cropBox rectangle onto natural image pixel coordinates
      const cropLeftInDisp = dispWidth / 2 - cropBox.width / 2 - offset.x;
      const cropTopInDisp = dispHeight / 2 - cropBox.height / 2 - offset.y;

      const sx = Math.max(0, cropLeftInDisp / currentScale);
      const sy = Math.max(0, cropTopInDisp / currentScale);
      const sWidth = Math.min(naturalSize.width - sx, cropBox.width / currentScale);
      const sHeight = Math.min(naturalSize.height - sy, cropBox.height / currentScale);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        imgRef.current,
        sx,
        sy,
        Math.max(1, sWidth),
        Math.max(1, sHeight),
        0,
        0,
        OUTPUT_WIDTH,
        OUTPUT_HEIGHT
      );

      const blob = await new Promise<Blob | null>((resolve) => {
        try {
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92);
        } catch {
          resolve(null);
        }
      });

      if (!blob) {
        throw new Error(
          isAr
            ? 'تعذر قص الصورة الحالية بسبب حماية المصدر. اختر صورة من جهازك.'
            : 'Could not crop this remote image due to host restrictions. Please choose a photo from your device.'
        );
      }

      const croppedFile = new File([blob], 'banner-cropped.jpg', { type: 'image/jpeg' });
      await onSaveCropped(croppedFile);
    } catch (err: any) {
      setCropError(err?.message || 'Failed to crop image');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && srcUrl && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[260] bg-black flex flex-col justify-between select-none font-montserrat text-white"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          {/* Top Bar: X + Centered "Crop" + Reset */}
          <header className="relative z-20 shrink-0 px-4 pt-safe py-3.5 flex items-center justify-between">
            <button
              type="button"
              disabled={saving}
              onClick={onCancel}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="w-10 h-10 rounded-full flex items-center justify-center text-white/90 hover:bg-white/10 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              <X className="w-6 h-6" />
            </button>

            <h2 className="text-[17px] font-bold tracking-tight text-white">
              {isAr ? 'قص الغلاف' : 'Crop'}
            </h2>

            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              aria-label={isAr ? 'إعادة ضبط القص' : 'Reset crop'}
              title={isAr ? 'إعادة ضبط' : 'Reset'}
              className="w-10 h-10 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-4.5 h-4.5" />
            </button>
          </header>

          {/* Center Interactive Crop Workspace */}
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            onWheel={handleWheel}
            className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden touch-none cursor-grab active:cursor-grabbing"
          >
            {/* Full Photo Layer (dimmed outside crop box) */}
            <img
              ref={imgRef}
              src={srcUrl}
              alt=""
              crossOrigin={file ? undefined : 'anonymous'}
              draggable={false}
              onLoad={(e) => {
                const target = e.currentTarget;
                if (target.naturalWidth && target.naturalHeight) {
                  setNaturalSize({ width: target.naturalWidth, height: target.naturalHeight });
                }
              }}
              onError={() => {
                setCropError(
                  isAr
                    ? 'تعذر تحميل الصورة للقص. اختر ملف صورة من جهازك.'
                    : 'Could not load this photo for cropping. Please select an image file.'
                );
              }}
              style={{
                width: `${dispWidth}px`,
                height: `${dispHeight}px`,
                maxWidth: 'none',
                maxHeight: 'none',
                transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
              }}
              className="shrink-0 pointer-events-none select-none will-change-transform"
            />

            {/* Bright Crop Window with Dark Dimmed Cutout Around It */}
            <div
              aria-hidden="true"
              style={{
                width: `${cropBox.width}px`,
                height: `${cropBox.height}px`,
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.72)',
              }}
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border border-white/85"
            >
              {/* Subtle Rule-of-Thirds Guides while dragging */}
              <div
                className={`absolute inset-0 transition-opacity duration-150 ${
                  isDragging ? 'opacity-70' : 'opacity-25'
                }`}
              >
                <div className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
                <div className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-white/35" />
              </div>
            </div>

            {cropError && (
              <div className="absolute bottom-4 left-4 right-4 z-30 mx-auto max-w-sm rounded-2xl bg-rose-950/90 border border-rose-500/40 px-4 py-2.5 text-center text-xs font-medium text-rose-200">
                {cropError}
              </div>
            )}
          </div>

          {/* Bottom Controls: Subtle Zoom Bar + Cancel / Save Pills */}
          <footer className="relative z-20 shrink-0 px-5 pt-3 pb-safe pb-6 space-y-4 bg-gradient-to-t from-black via-black/95 to-transparent">
            {/* Compact Zoom Control */}
            <div className="max-w-xs mx-auto flex items-center gap-3 text-white/75">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleZoomChange(zoom - 0.2)}
                aria-label="Zoom out"
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={1}
                max={3.5}
                step={0.02}
                value={zoom}
                disabled={saving}
                aria-label={isAr ? 'تكبير وتصغير' : 'Zoom'}
                onChange={(e) => handleZoomChange(Number(e.target.value))}
                className="flex-1 accent-white h-1 cursor-pointer"
              />
              <button
                type="button"
                disabled={saving}
                onClick={() => handleZoomChange(zoom + 0.2)}
                aria-label="Zoom in"
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            {/* Cancel & Save Pill Buttons (Matching Reference Layout) */}
            <div className="max-w-md mx-auto grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={onCancel}
                className="h-12 rounded-full bg-[#242429] hover:bg-[#303036] text-white text-[15px] font-semibold flex items-center justify-center active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>

              <button
                type="button"
                disabled={saving || !naturalSize}
                onClick={handleSave}
                className="h-12 rounded-full bg-[#FE2C55] hover:bg-[#ff4268] text-white text-[15px] font-bold flex items-center justify-center gap-2 shadow-[0_6px_22px_rgba(254,44,85,0.35)] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ' : 'Save'}</span>
              </button>
            </div>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
