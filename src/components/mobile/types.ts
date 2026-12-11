import { ChatSession, Message as MessageType, UserProfile } from '../../types';
import { decryptMessage, decryptSymmetric, getStoredKeyPair } from '../../lib/crypto';

export interface MomentItem {
  id: string;
  username: string;
  avatar: string;
  imageUrl: string;
  text: string;
  hasViewed?: boolean;
  viewedBy?: string[];
  likedBy?: string[];
  likes?: number;
  createdAt: string;
  expiresAt?: string;
  ownerId: string;
}

export interface UserMomentGroup {
  ownerId: string;
  username: string;
  avatar: string;
  isOnline: boolean;
  moments: MomentItem[];
  hasUnviewed: boolean;
}

export type MobileTabId = 'chats' | 'moments' | 'calls' | 'ai' | 'privacy';

export const isArabicDominant = (text?: string): boolean => {
  if (!text) return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  const arabicChars = (trimmed.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length;
  const latinChars = (trimmed.match(/[A-Za-z]/g) || []).length;
  return arabicChars > 0 && arabicChars >= latinChars;
};

export const formatSafetyNumber = (publicKey?: string, uid?: string): string => {
  const source = `${publicKey || ''}:${uid || 'memuer-enclave'}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < source.length; i++) {
    const ch = source.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  const block1 = String((h1 % 9000) + 1000);
  const block2 = String(((h1 >>> 12) % 9000) + 1000);
  const block3 = String((h2 % 9000) + 1000);
  const block4 = String(((h2 >>> 12) % 9000) + 1000);
  return `${block1} ${block2} ${block3} ${block4}`;
};

export const getMomentRemainingHours = (createdAt: string, expiresAt?: string): number => {
  const expMs = expiresAt
    ? new Date(expiresAt).getTime()
    : new Date(createdAt).getTime() + 24 * 60 * 60 * 1000;
  const diff = Math.max(0, expMs - Date.now());
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60)));
};

export const formatRelativeMomentTime = (iso: string): string => {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Just now';
  const mins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return '1d ago';
};

export const formatChatRowTimestamp = (ts: any): string => {
  if (!ts) return '';
  const date = typeof ts?.toDate === 'function' ? ts.toDate() : new Date(ts);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'long' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

export const decryptChatText = (
  msg: MessageType,
  chat: ChatSession | null,
  user: UserProfile | null,
  contacts: UserProfile[],
  activeGroupKey?: string | null
): { text: string; isEncrypted: boolean } => {
  if (!msg) return { text: '', isEncrypted: false };
  const isAI = msg.senderId === 'memuer-ai';
  let decryptedContent = msg.content || '';
  let isEncrypted = !isAI && Boolean(msg.nonce) && msg.nonce !== 'system-msg' && msg.nonce !== 'plain';

  if (chat?.id.startsWith('ai_') || isAI || msg.nonce === 'plain' || msg.nonce === 'poll-msg' || msg.nonce === 'scheduled-msg') {
    return { text: msg.content || '', isEncrypted: false };
  }

  if (isEncrypted) {
    const localKeys = getStoredKeyPair(user?.uid);
    if (!localKeys) {
      return { text: '🔒 [Key Missing - Clear Cache Detected]', isEncrypted: true };
    }
    if (chat) {
      try {
        if (chat.type === 'direct') {
          const isMe = msg.senderId === user?.uid;
          const otherParticipantId = chat.participants.find((id) => id !== user?.uid);
          const otherUser = contacts.find((c) => c.uid === otherParticipantId);
          const historicalKey = chat.participantKeys?.[isMe ? otherParticipantId || '' : msg.senderId];
          const liveKey =
            otherUser?.publicKey ||
            contacts.find((c) => c.uid === (isMe ? otherParticipantId : msg.senderId))?.publicKey;

          let dec: string | null = null;
          if (historicalKey && !historicalKey.startsWith('mock-')) {
            dec = decryptMessage(msg.content, msg.nonce, historicalKey, localKeys.secretKey);
          }
          if (!dec && liveKey && liveKey !== historicalKey && !liveKey.startsWith('mock-')) {
            dec = decryptMessage(msg.content, msg.nonce, liveKey, localKeys.secretKey);
          }
          if (!dec && isMe && user?.publicKey) {
            dec = decryptMessage(msg.content, msg.nonce, user.publicKey, localKeys.secretKey);
          }
          if (dec) {
            decryptedContent = dec;
          } else {
            decryptedContent = historicalKey || liveKey
              ? '🔒 [Undecipherable - Key Mismatch]'
              : '🔒 [Key Pending Sync]';
          }
        } else if (chat.type === 'group' && activeGroupKey) {
          const dec = decryptSymmetric(msg.content, msg.nonce, activeGroupKey);
          decryptedContent = dec || '🔒 [Undecipherable - Group Key Mismatch]';
        } else if (chat.type === 'group' && !activeGroupKey) {
          decryptedContent = '🔒 [Key Missing or Undecipherable]';
        } else if (chat.type === 'saved' && user?.publicKey) {
          const dec = decryptMessage(msg.content, msg.nonce, user.publicKey, localKeys.secretKey);
          if (dec) decryptedContent = dec;
        }
      } catch {
        decryptedContent = '🔒 [Decryption System Failure]';
      }
    }
  } else if (!isAI && !msg.nonce && msg.content) {
    try {
      if (/^[A-Za-z0-9+/=\s]+$/.test(msg.content) && !msg.content.includes(' ')) {
        const dec = decryptMessage(msg.content, '', '', '');
        if (dec !== '[Undecryptable Message due to key mismatch]') {
          decryptedContent = dec;
        }
      }
    } catch {
      // ignore
    }
  }

  return { text: decryptedContent, isEncrypted };
};

export const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
  });

export const compressImageClientSide = (file: File, maxDim = 1080, quality = 0.82): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (ev) => {
      const img = new Image();
      img.src = ev.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });

export const uploadMomentImage = async (file: File): Promise<string> => {
  try {
    const base64 = await fileToDataUrl(file);
    const res = await fetch('/api/upload-imgbb', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name, fileData: base64 }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.url) return json.url;
    }
  } catch {
    // fallback below
  }

  const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
  if (apiKey) {
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, { method: 'POST', body: fd });
      if (res.ok) {
        const json = await res.json();
        if (json?.data?.url) return json.data.url;
      }
    } catch {
      // fallback below
    }
  }

  try {
    const base64 = await fileToDataUrl(file);
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name, fileData: base64, mimeType: file.type }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.url) return json.url;
    }
  } catch {
    // fallback below
  }

  return compressImageClientSide(file, 960, 0.78);
};
