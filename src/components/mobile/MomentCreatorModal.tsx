import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Camera, Sparkles, Lock, Send, Image as ImageIcon } from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { UserProfile } from '../../types';
import { uploadMomentImage, isArabicDominant } from './types';

interface MomentCreatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  isAr: boolean;
  onPublished?: () => void;
}

const MOMENT_BACKDROPS = [
  'bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#6D28D9]',
  'bg-gradient-to-br from-[#0B1326] via-[#0284C7] to-[#A855F7]',
  'bg-gradient-to-br from-[#131b2e] via-[#0f766e] to-[#2563eb]',
  'bg-gradient-to-br from-[#1e1b4b] via-[#be185d] to-[#7c3aed]',
  'bg-gradient-to-br from-[#060e20] via-[#312e81] to-[#0891b2]',
];

export const MomentCreatorModal: React.FC<MomentCreatorModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  isAr,
  onPublished,
}) => {
  const [caption, setCaption] = useState('');
  const [selectedBackdropIdx, setSelectedBackdropIdx] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const resetAndClose = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setCaption('');
    setErrorMsg('');
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg(isAr ? 'يرجى اختيار صورة صالحة' : 'Please select an image file');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setErrorMsg('');
  };

  const handlePublish = async () => {
    if (!currentUser?.uid) return;
    if (!selectedFile && !caption.trim()) {
      setErrorMsg(isAr ? 'أضف صورة أو نصاً لمشاركة اللحظة' : 'Add a photo or caption to share a Moment');
      return;
    }

    try {
      setPublishing(true);
      setErrorMsg('');
      let mediaOrGradient = MOMENT_BACKDROPS[selectedBackdropIdx];

      if (selectedFile) {
        mediaOrGradient = await uploadMomentImage(selectedFile);
      }

      const now = Date.now();
      const expiresAt = new Date(now + 24 * 60 * 60 * 1000).toISOString();

      await addDoc(collection(db, 'social_stories'), {
        username: currentUser.displayName || 'Memuer User',
        avatar: currentUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.uid}`,
        imageUrl: mediaOrGradient,
        text: caption.trim(),
        hasViewed: false,
        viewedBy: [currentUser.uid],
        likedBy: [],
        likes: 0,
        createdAt: new Date(now).toISOString(),
        expiresAt,
        ownerId: currentUser.uid,
      });

      onPublished?.();
      resetAndClose();
    } catch (err: any) {
      setErrorMsg(err?.message || (isAr ? 'تعذر نشر اللحظة' : 'Failed to publish Moment'));
    } finally {
      setPublishing(false);
    }
  };

  const isCaptionRtl = isArabicDominant(caption);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ type: 'spring', damping: 30, stiffness: 310 }}
          className="fixed inset-0 z-[130] bg-black flex flex-col justify-between font-montserrat select-none"
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Canvas Preview */}
          <div className="absolute inset-0 p-2 pb-3 z-0">
            <div className="w-full h-full rounded-[26px] overflow-hidden relative bg-[#0b1326] border border-white/10">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={previewUrl || selectedBackdropIdx}
                  initial={{ opacity: 0.6 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.6 }}
                  transition={{ duration: 0.2 }}
                  className="w-full h-full"
                >
                  {previewUrl ? (
                    <img src={previewUrl} alt="Moment preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className={`w-full h-full ${MOMENT_BACKDROPS[selectedBackdropIdx]} flex items-center justify-center p-8`}>
                      <p
                        dir={isCaptionRtl ? 'rtl' : 'ltr'}
                        className="text-2xl font-bold text-white text-center leading-relaxed break-words max-w-sm drop-shadow-lg"
                      >
                        {caption || (isAr ? 'شارك لحظة تختفي خلال 24 ساعة...' : 'Share a 24h encrypted Moment...')}
                      </p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
              <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0b1326]/90 via-[#0b1326]/40 to-transparent pointer-events-none" />
              <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#0b1326]/95 via-[#0b1326]/70 to-transparent pointer-events-none" />
            </div>
          </div>

          {/* Top Bar */}
          <div className="relative z-10 pt-safe px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#131b2e]/80 backdrop-blur-md border border-white/15 flex items-center justify-center text-[#5EC8FF]">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">
                  {isAr ? 'لحظة جديدة' : 'New Moment'}
                </h2>
                <p className="text-[11px] font-medium text-[#5EC8FF]">
                  {isAr ? 'تختفي تلقائياً بعد 24 ساعة' : '24h Ephemeral · Encrypted'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={resetAndClose}
              aria-label="Close"
              className="w-11 h-11 rounded-full bg-[#131b2e]/80 backdrop-blur-md border border-white/15 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Bottom Controls */}
          <div className="relative z-10 px-4 pb-safe pb-6 space-y-3">
            {errorMsg && (
              <div className="px-4 py-2 rounded-2xl bg-rose-500/20 border border-rose-400/30 text-rose-200 text-xs font-medium text-center">
                {errorMsg}
              </div>
            )}

            {/* Backdrop Swatches (when no photo chosen) + Upload Photo button */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                {MOMENT_BACKDROPS.map((cls, idx) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => {
                      if (previewUrl) URL.revokeObjectURL(previewUrl);
                      setSelectedFile(null);
                      setPreviewUrl('');
                      setSelectedBackdropIdx(idx);
                    }}
                    aria-label={`Backdrop ${idx + 1}`}
                    className={`w-9 h-9 rounded-full ${cls} shrink-0 border-2 transition-transform cursor-pointer ${
                      !previewUrl && selectedBackdropIdx === idx ? 'border-[#5EC8FF] scale-110' : 'border-white/25'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="h-10 px-3.5 rounded-full bg-[#131b2e]/90 border border-white/15 text-xs font-semibold text-[#dae2fd] flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {previewUrl ? <ImageIcon className="w-4 h-4 text-[#5EC8FF]" /> : <Camera className="w-4 h-4 text-[#5EC8FF]" />}
                <span>{previewUrl ? (isAr ? 'تغيير الصورة' : 'Change Photo') : (isAr ? 'اختر صورة' : 'Add Photo')}</span>
              </button>
            </div>

            {/* Caption + Publish Row */}
            <div className="flex items-center gap-2.5">
              <div className="flex-1 h-12 rounded-full bg-[#0F172A]/85 backdrop-blur-xl border border-white/15 px-4 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#5EC8FF] shrink-0" />
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  dir="auto"
                  placeholder={isAr ? 'أضف وصفاً للحظة...' : 'Add a caption to your Moment...'}
                  className="w-full bg-transparent text-sm font-medium text-[#E5EAF2] placeholder:text-[#E5EAF2]/45 focus:outline-none"
                />
              </div>

              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="h-12 px-5 rounded-full liquid-privacy-gradient text-white font-bold text-xs flex items-center gap-1.5 shadow-[0_4px_16px_rgba(59,130,246,0.45)] active:scale-95 transition-transform disabled:opacity-50 shrink-0 cursor-pointer"
              >
                {publishing ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{isAr ? 'نشر' : 'Share'}</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
