import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { KeyRound, ShieldCheck, X, CheckCircle2, AlertCircle, Lock, RefreshCw } from 'lucide-react';
import {
  EncryptedKeyBackupDoc,
  clearPinAttemptGuard,
  decryptKeyBackup,
  encryptKeyBackup,
  getPinRestoreLockoutRemainingMs,
  isValidSixDigitPin,
  loadCloudKeyBackup,
  recordFailedPinAttempt,
  saveCloudKeyBackup,
} from '../lib/keyBackup';
import { generateKeyPair, getStoredKeyPair, storeKeyPair } from '../lib/crypto';

export type ChatBackupPinMode = 'setup' | 'restore';

interface ChatBackupPinModalProps {
  isOpen: boolean;
  mode: ChatBackupPinMode;
  uid: string;
  expectedPublicKey?: string;
  existingBackup?: EncryptedKeyBackupDoc | null;
  isAr: boolean;
  isWinterThemeActive?: boolean;
  onClose: () => void;
  onSuccess: (result: { mode: ChatBackupPinMode; backup?: EncryptedKeyBackupDoc; publicKey: string }) => void;
  onSyncPublicKey?: (publicKey: string) => Promise<void>;
}

const PinBoxes: React.FC<{
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  isWinter?: boolean;
  hasError?: boolean;
  ariaLabel: string;
}> = ({ value, onChange, disabled, autoFocus, isWinter, hasError, ariaLabel }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (autoFocus && !disabled) {
      const id = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(id);
    }
  }, [autoFocus, disabled]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
    onChange(digitsOnly);
  };

  return (
    <div
      className="relative flex items-center justify-center gap-2 sm:gap-2.5 cursor-text"
      onClick={() => inputRef.current?.focus()}
    >
      <input
        ref={inputRef}
        type="password"
        inputMode="numeric"
        pattern="\d*"
        autoComplete="one-time-code"
        maxLength={6}
        disabled={disabled}
        value={value}
        onChange={handleChange}
        aria-label={ariaLabel}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
      />
      {[0, 1, 2, 3, 4, 5].map((idx) => {
        const filled = idx < value.length;
        const active = idx === value.length && !disabled;
        return (
          <div
            key={idx}
            className={`w-11 h-12 sm:w-12 sm:h-14 rounded-2xl border flex items-center justify-center transition-all duration-150 ${
              hasError
                ? 'bg-rose-500/12 border-rose-400/70'
                : filled
                ? isWinter
                  ? 'bg-amber-500/18 border-amber-300/75 shadow-[0_0_12px_rgba(251,191,36,0.22)]'
                  : 'bg-[#5EC8FF]/15 border-[#5EC8FF]/75 shadow-[0_0_12px_rgba(94,200,255,0.2)]'
                : active
                ? isWinter
                  ? 'bg-[#0b1326] border-amber-300/55 ring-2 ring-amber-400/20'
                  : 'bg-[#0b1326] border-[#5EC8FF]/55 ring-2 ring-[#5EC8FF]/20'
                : 'bg-[#0b1326]/90 border-white/12'
            }`}
          >
            {filled ? (
              <span
                className={`w-3 h-3 rounded-full ${
                  hasError ? 'bg-rose-400' : isWinter ? 'bg-amber-300' : 'bg-[#5EC8FF]'
                }`}
              />
            ) : (
              <span className="w-1.5 h-1.5 rounded-full bg-white/15" />
            )}
          </div>
        );
      })}
    </div>
  );
};

export const ChatBackupPinModal: React.FC<ChatBackupPinModalProps> = ({
  isOpen,
  mode,
  uid,
  expectedPublicKey,
  existingBackup = null,
  isAr,
  isWinterThemeActive = false,
  onClose,
  onSuccess,
  onSyncPublicKey,
}) => {
  const [step, setStep] = useState<'enter' | 'confirm' | 'done'>('enter');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setStep('enter');
    setPin('');
    setConfirmPin('');
    setError(null);
    setBusy(false);
    if (mode === 'restore' && uid) {
      const rem = Math.ceil(getPinRestoreLockoutRemainingMs(uid) / 1000);
      setLockoutSeconds(rem > 0 ? rem : 0);
    } else {
      setLockoutSeconds(0);
    }
  }, [isOpen, mode, uid]);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const t = setTimeout(() => setLockoutSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [lockoutSeconds]);

  const handleSubmitSetup = async () => {
    setError(null);
    if (step === 'enter') {
      if (!isValidSixDigitPin(pin)) {
        setError(isAr ? 'أدخل 6 أرقام بالضبط.' : 'Please enter exactly 6 digits.');
        return;
      }
      setStep('confirm');
      return;
    }

    if (confirmPin !== pin) {
      setError(isAr ? 'الرقمان غير متطابقين. حاول مرة أخرى.' : 'PINs do not match. Try again.');
      setConfirmPin('');
      return;
    }

    setBusy(true);
    try {
      let localKeys = getStoredKeyPair(uid);
      if (!localKeys) {
        localKeys = generateKeyPair();
        storeKeyPair(uid, localKeys);
        if (onSyncPublicKey) {
          await onSyncPublicKey(localKeys.publicKey);
        }
      }
      const backupDoc = await encryptKeyBackup(localKeys, pin);
      await saveCloudKeyBackup(uid, backupDoc);
      clearPinAttemptGuard(uid);
      setStep('done');
      setTimeout(() => {
        onSuccess({ mode: 'setup', backup: backupDoc, publicKey: localKeys!.publicKey });
      }, 950);
    } catch (err: any) {
      setError(err?.message || (isAr ? 'تعذر حفظ النسخة الاحتياطية.' : 'Could not save encrypted backup.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitRestore = async () => {
    setError(null);
    if (lockoutSeconds > 0) {
      setError(
        isAr
          ? `انتظر ${lockoutSeconds} ثانية قبل المحاولة مجدداً.`
          : `Wait ${lockoutSeconds}s before trying again.`
      );
      return;
    }
    if (!isValidSixDigitPin(pin)) {
      setError(isAr ? 'أدخل رمز النسخ الاحتياطي المكون من 6 أرقام.' : 'Enter your 6-digit backup PIN.');
      return;
    }

    setBusy(true);
    try {
      const backupDoc = existingBackup || (await loadCloudKeyBackup(uid));
      if (!backupDoc) {
        setError(isAr ? 'لم يتم العثور على نسخة احتياطية لهذا الحساب.' : 'No backup found for this account.');
        return;
      }
      const restored = await decryptKeyBackup(backupDoc, pin);
      clearPinAttemptGuard(uid);
      storeKeyPair(uid, restored);
      if (onSyncPublicKey && (!expectedPublicKey || expectedPublicKey !== restored.publicKey)) {
        await onSyncPublicKey(restored.publicKey);
      }
      setStep('done');
      setTimeout(() => {
        onSuccess({ mode: 'restore', backup: backupDoc, publicKey: restored.publicKey });
      }, 950);
    } catch (err: any) {
      const lockMs = recordFailedPinAttempt(uid);
      if (lockMs > 0) {
        setLockoutSeconds(Math.ceil(lockMs / 1000));
      }
      setPin('');
      setError(
        err?.message ||
          (isAr ? 'الرمز غير صحيح. حاول مرة أخرى.' : 'Incorrect PIN. Please try again.')
      );
    } finally {
      setBusy(false);
    }
  };

  // Auto-advance / submit cleanly when 6th digit is entered
  useEffect(() => {
    if (!isOpen || busy || step === 'done') return;
    if (mode === 'setup' && step === 'enter' && pin.length === 6) {
      const t = setTimeout(() => {
        setError(null);
        setStep('confirm');
      }, 140);
      return () => clearTimeout(t);
    }
  }, [pin, mode, step, isOpen, busy]);

  const title =
    step === 'done'
      ? mode === 'setup'
        ? isAr
          ? 'تم حفظ النسخة الاحتياطية!'
          : 'Backup PIN Saved!'
        : isAr
        ? 'تمت استعادة المحادثات!'
        : 'Chats Restored!'
      : mode === 'restore'
      ? isAr
        ? 'استعادة محادثاتك المشفرة'
        : 'Restore Encrypted Chats'
      : step === 'confirm'
      ? isAr
        ? 'تأكيد الرمز المكون من 6 أرقام'
        : 'Confirm 6-Digit PIN'
      : isAr
      ? 'إنشاء رمز نسخ احتياطي'
      : 'Create 6-Digit Backup PIN';

  const subtitle =
    step === 'done'
      ? mode === 'setup'
        ? isAr
          ? 'تم تشفير مفتاح محادثاتك وحفظه بأمان. استخدم هذا الرمز عند تغيير الجهاز.'
          : 'Your chat key is encrypted and backed up safely. Use this PIN on any new device.'
        : isAr
        ? 'تم فك تشفير مفتاحك بنجاح. جميع رسائلك السابقة أصبحت مقروءة الآن.'
        : 'Your original encryption key is restored. Past messages are unlocked on this device.'
      : mode === 'restore'
      ? isAr
        ? 'أدخل الرمز المكون من 6 أرقام لاستعادة مفتاح محادثاتك على هذا الجهاز حتى لا تظهر الرسائل غير قابلة للفك.'
        : 'Enter your 6-digit backup PIN to unlock your past messages on this device so chats stay decrypted.'
      : step === 'confirm'
      ? isAr
        ? 'أعد إدخال نفس الرمز للتأكيد.'
        : 'Re-enter the same 6-digit PIN to confirm.'
      : isAr
      ? 'سيُستخدم هذا الرمز لتشفير مفتاحك وحفظه بأمان لاستعادة محادثاتك عند تغيير الجهاز.'
      : 'This PIN locks a backup of your chat encryption key so you can move to a new device without losing history.';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[160] bg-[#040814]/82 flex items-center justify-center p-4 font-montserrat"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className={`relative w-full max-w-sm rounded-[30px] border p-6 shadow-[0_28px_70px_rgba(0,0,0,0.65)] ${
              isWinterThemeActive
                ? 'bg-[#0d162a] border-amber-300/25'
                : 'bg-[#10192e] border-white/[0.11]'
            }`}
          >
            {/* Close Button */}
            {step !== 'done' && (
              <button
                type="button"
                onClick={onClose}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className={`absolute top-4 ${isAr ? 'left-4' : 'right-4'} w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-[#94A3B8] hover:text-white transition-colors cursor-pointer`}
              >
                <X className="w-4 h-4" />
              </button>
            )}

            <div className="flex flex-col items-center text-center space-y-4">
              {/* Top Icon Badge */}
              <div
                className={`w-16 h-16 rounded-[22px] flex items-center justify-center border ${
                  step === 'done'
                    ? 'bg-emerald-500/18 border-emerald-400/40 text-emerald-300'
                    : isWinterThemeActive
                    ? 'bg-gradient-to-br from-amber-500/28 to-orange-600/20 border-amber-300/35 text-amber-200'
                    : 'liquid-privacy-gradient border-white/15 text-white shadow-[0_8px_24px_rgba(59,130,246,0.35)]'
                }`}
              >
                {step === 'done' ? (
                  <CheckCircle2 className="w-8 h-8" />
                ) : mode === 'restore' ? (
                  <KeyRound className="w-7 h-7" />
                ) : (
                  <ShieldCheck className="w-7 h-7" />
                )}
              </div>

              {/* Title + Subtitle */}
              <div className="space-y-1.5 px-1">
                <h3 className="text-[19px] font-extrabold tracking-tight text-[#F1F5F9]">
                  {title}
                </h3>
                <p className="text-[12.5px] leading-relaxed text-[#94A3B8]">
                  {subtitle}
                </p>
              </div>

              {/* 6-Digit PIN Boxes */}
              {step !== 'done' && (
                <div className="w-full pt-2 space-y-3">
                  <PinBoxes
                    value={mode === 'setup' && step === 'confirm' ? confirmPin : pin}
                    onChange={(next) => {
                      setError(null);
                      if (mode === 'setup' && step === 'confirm') {
                        setConfirmPin(next);
                      } else {
                        setPin(next);
                      }
                    }}
                    disabled={busy || lockoutSeconds > 0}
                    autoFocus
                    isWinter={isWinterThemeActive}
                    hasError={Boolean(error)}
                    ariaLabel={
                      mode === 'setup' && step === 'confirm'
                        ? 'Confirm 6-digit backup PIN'
                        : '6-digit backup PIN'
                    }
                  />

                  {error && (
                    <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-rose-300">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {lockoutSeconds > 0 && !error && (
                    <p className="text-xs font-medium text-amber-300">
                      {isAr
                        ? `محاولات كثيرة. انتظر ${lockoutSeconds} ثانية.`
                        : `Too many tries. Wait ${lockoutSeconds}s.`}
                    </p>
                  )}
                </div>
              )}

              {/* Actions */}
              {step !== 'done' && (
                <div className="w-full pt-2 space-y-2">
                  <button
                    type="button"
                    disabled={
                      busy ||
                      lockoutSeconds > 0 ||
                      (mode === 'setup' && step === 'confirm'
                        ? confirmPin.length !== 6
                        : pin.length !== 6)
                    }
                    onClick={mode === 'restore' ? handleSubmitRestore : handleSubmitSetup}
                    className={`w-full h-12 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      isWinterThemeActive
                        ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white shadow-[0_8px_22px_rgba(217,119,6,0.35)]'
                        : 'liquid-privacy-gradient text-white shadow-[0_8px_22px_rgba(59,130,246,0.35)]'
                    }`}
                  >
                    {busy ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : mode === 'restore' ? (
                      <KeyRound className="w-4 h-4" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                    <span>
                      {busy
                        ? isAr
                          ? 'جاري المعالجة...'
                          : mode === 'restore'
                          ? 'Unlocking...'
                          : 'Encrypting...'
                        : mode === 'restore'
                        ? isAr
                          ? 'استعادة المحادثات'
                          : 'Unlock & Restore'
                        : step === 'confirm'
                        ? isAr
                          ? 'حفظ النسخة الاحتياطية'
                          : 'Save Backup PIN'
                        : isAr
                        ? 'متابعة'
                        : 'Continue'}
                    </span>
                  </button>

                  {mode === 'setup' && step === 'confirm' ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setStep('enter');
                        setConfirmPin('');
                        setError(null);
                      }}
                      className="w-full h-10 rounded-full text-xs font-semibold text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                    >
                      {isAr ? 'تعديل الرمز' : 'Change PIN'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onClose}
                      className="w-full h-10 rounded-full text-xs font-semibold text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                    >
                      {mode === 'restore'
                        ? isAr
                          ? 'تخطي الآن'
                          : 'Skip for now'
                        : isAr
                        ? 'إلغاء'
                        : 'Cancel'}
                    </button>
                  )}
                </div>
              )}

              {/* Zero-knowledge footer note */}
              <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-[#64748B] pt-1">
                <Lock className="w-3 h-3 shrink-0" />
                <span>
                  {isAr
                    ? 'مشفّر محلياً على جهازك (PBKDF2 + AES-256)'
                    : 'Encrypted on your device · PBKDF2 + AES-256'}
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
