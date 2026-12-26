import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export const KEY_BACKUP_DOC_VERSION = 1;
export const KEY_BACKUP_KDF = 'PBKDF2-SHA256';
export const KEY_BACKUP_ITERATIONS = 210000;
const LOCKOUT_MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30_000;

export interface EncryptedKeyBackupDoc {
  version: number;
  kdf: string;
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
  publicKeyFingerprint: string;
  updatedAt: string;
}

export interface KeyPairData {
  publicKey: string;
  secretKey: string;
}

export function isValidSixDigitPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export async function computeKeyFingerprint(publicKey: string): Promise<string> {
  const encoded = new TextEncoder().encode(publicKey);
  const digest = await crypto.subtle.digest('SHA-256', toArrayBuffer(encoded));
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return hex.slice(0, 12);
}

async function deriveAesKeyFromPin(
  pin: string,
  salt: Uint8Array,
  iterations: number,
  usage: KeyUsage[]
): Promise<CryptoKey> {
  const pinBytes = new TextEncoder().encode(pin);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(pinBytes),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    usage
  );
}

export async function encryptKeyBackup(
  keyPair: KeyPairData,
  pin: string
): Promise<EncryptedKeyBackupDoc> {
  if (!isValidSixDigitPin(pin)) {
    throw new Error('Backup PIN must be exactly 6 digits.');
  }
  if (!keyPair.publicKey || !keyPair.secretKey) {
    throw new Error('Encryption key pair is missing.');
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aesKey = await deriveAesKeyFromPin(pin, salt, KEY_BACKUP_ITERATIONS, ['encrypt']);

  const payload = JSON.stringify({
    v: KEY_BACKUP_DOC_VERSION,
    publicKey: keyPair.publicKey,
    secretKey: keyPair.secretKey,
  });
  const payloadBytes = new TextEncoder().encode(payload);

  const encryptedBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    toArrayBuffer(payloadBytes)
  );

  const publicKeyFingerprint = await computeKeyFingerprint(keyPair.publicKey);
  const docData: EncryptedKeyBackupDoc = {
    version: KEY_BACKUP_DOC_VERSION,
    kdf: KEY_BACKUP_KDF,
    iterations: KEY_BACKUP_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuf)),
    publicKeyFingerprint,
    updatedAt: new Date().toISOString(),
  };

  if (
    docData.salt.length < 16 ||
    docData.salt.length > 64 ||
    docData.iv.length < 12 ||
    docData.iv.length > 64 ||
    docData.ciphertext.length < 32 ||
    docData.ciphertext.length > 2048 ||
    docData.publicKeyFingerprint.length !== 12
  ) {
    throw new Error('Encrypted key backup failed size validation.');
  }

  return docData;
}

export async function decryptKeyBackup(
  backup: EncryptedKeyBackupDoc,
  pin: string
): Promise<KeyPairData> {
  if (!isValidSixDigitPin(pin)) {
    throw new Error('Enter your 6-digit backup PIN.');
  }
  if (
    !backup ||
    backup.version !== KEY_BACKUP_DOC_VERSION ||
    backup.kdf !== KEY_BACKUP_KDF ||
    !backup.salt ||
    !backup.iv ||
    !backup.ciphertext
  ) {
    throw new Error('Backup data is invalid or corrupted.');
  }

  const iterations = Math.min(Math.max(Number(backup.iterations) || KEY_BACKUP_ITERATIONS, 100000), 500000);
  const salt = base64ToBytes(backup.salt);
  const iv = base64ToBytes(backup.iv);
  const ciphertext = base64ToBytes(backup.ciphertext);

  const aesKey = await deriveAesKeyFromPin(pin, salt, iterations, ['decrypt']);

  let decryptedBuf: ArrayBuffer;
  try {
    decryptedBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      aesKey,
      toArrayBuffer(ciphertext)
    );
  } catch {
    throw new Error('Incorrect PIN. Please try again.');
  }

  const parsed = JSON.parse(new TextDecoder().decode(new Uint8Array(decryptedBuf)));
  if (typeof parsed?.publicKey !== 'string' || typeof parsed?.secretKey !== 'string') {
    throw new Error('Decrypted backup payload is malformed.');
  }

  return {
    publicKey: parsed.publicKey,
    secretKey: parsed.secretKey,
  };
}

function backupDocRef(uid: string) {
  return doc(db, 'users', uid, 'privateVault', 'keyBackup');
}

export async function saveCloudKeyBackup(uid: string, backup: EncryptedKeyBackupDoc): Promise<void> {
  try {
    await setDoc(backupDocRef(uid), backup);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/privateVault/keyBackup`);
  }
}

export async function loadCloudKeyBackup(uid: string): Promise<EncryptedKeyBackupDoc | null> {
  try {
    const snap = await getDoc(backupDocRef(uid));
    if (!snap.exists()) return null;
    const data = snap.data() as EncryptedKeyBackupDoc;
    if (!data?.ciphertext || !data?.salt || !data?.iv) return null;
    return data;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/privateVault/keyBackup`);
    return null;
  }
}

export async function deleteCloudKeyBackup(uid: string): Promise<void> {
  try {
    await deleteDoc(backupDocRef(uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/privateVault/keyBackup`);
  }
}

// Client-side rate limit helper to slow repeated wrong PIN attempts
function lockoutStorageKey(uid: string) {
  return `memuer_backup_pin_guard_${uid}`;
}

export function getPinRestoreLockoutRemainingMs(uid: string): number {
  try {
    const raw = localStorage.getItem(lockoutStorageKey(uid));
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { lockedUntil?: number };
    const remaining = (parsed.lockedUntil || 0) - Date.now();
    return remaining > 0 ? remaining : 0;
  } catch {
    return 0;
  }
}

export function recordFailedPinAttempt(uid: string): number {
  try {
    const raw = localStorage.getItem(lockoutStorageKey(uid));
    const current = raw ? (JSON.parse(raw) as { attempts?: number }) : {};
    const attempts = (current.attempts || 0) + 1;
    if (attempts >= LOCKOUT_MAX_ATTEMPTS) {
      const lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
      localStorage.setItem(lockoutStorageKey(uid), JSON.stringify({ attempts: 0, lockedUntil }));
      return LOCKOUT_DURATION_MS;
    }
    localStorage.setItem(lockoutStorageKey(uid), JSON.stringify({ attempts, lockedUntil: 0 }));
    return 0;
  } catch {
    return 0;
  }
}

export function clearPinAttemptGuard(uid: string): void {
  try {
    localStorage.removeItem(lockoutStorageKey(uid));
  } catch {
    // ignore
  }
}
