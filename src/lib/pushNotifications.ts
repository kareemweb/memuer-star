import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Retrieves the server VAPID public key
 */
export async function getVapidPublicKey(): Promise<string | null> {
  try {
    const res = await fetch('/api/push/vapid-public-key');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.publicKey || null;
  } catch (err) {
    console.warn('Failed to retrieve VAPID public key from backend:', err);
    return null;
  }
}

/**
 * Registers device for background Web Push and Firebase Cloud Messaging
 */
export async function registerPushSubscription(userId?: string): Promise<{ success: boolean; subscription?: PushSubscription | null; error?: string }> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { success: false, error: 'Push notifications are not supported in this browser environment.' };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return { success: false, error: 'Notification permission denied by user.' };
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();

    const vapidKey = await getVapidPublicKey();
    if (!vapidKey) {
      return { success: false, error: 'VAPID public key unavailable from push server.' };
    }

    const convertedKey = urlBase64ToUint8Array(vapidKey);

    // If a subscription already exists, ensure its applicationServerKey matches the current server VAPID key
    if (subscription) {
      const currentRawKey = subscription.options?.applicationServerKey;
      let keyMismatch = false;
      if (currentRawKey) {
        const currentBytes = new Uint8Array(currentRawKey);
        if (currentBytes.length !== convertedKey.length || !currentBytes.every((b, i) => b === convertedKey[i])) {
          keyMismatch = true;
        }
      }
      if (keyMismatch) {
        console.log('Push subscription key mismatch detected. Unsubscribing stale subscription...');
        try {
          await subscription.unsubscribe();
          subscription = null;
        } catch (unsubErr) {
          console.warn('Failed to unsubscribe stale push subscription:', unsubErr);
        }
      }
    }

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedKey
      });
    }

    // Register subscription on backend
    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: userId || 'anonymous',
        subscription
      })
    });

    // Also persist token/endpoint in Firestore if user is logged in
    if (userId && db) {
      try {
        await updateDoc(doc(db, 'users', userId), {
          pushEndpoint: subscription.endpoint,
          pushEnabled: true,
          pushUpdatedAt: new Date().toISOString()
        });
      } catch (firestoreErr) {
        console.warn('Failed to save push token to Firestore user document:', firestoreErr);
      }
    }

    return { success: true, subscription };
  } catch (err: any) {
    console.error('Error during push registration:', err);
    return { success: false, error: err.message || 'Push registration failed.' };
  }
}

/**
 * Triggers a test push notification to this user/device via the backend
 */
export async function triggerTestPush(userId?: string, title?: string, body?: string): Promise<boolean> {
  try {
    const res = await fetch('/api/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        title: title || '🔔 Memuer Closed-App Test Push',
        body: body || 'Background push delivered successfully even when the app is closed!',
        tag: 'test-closed-push',
        requireInteraction: false
      })
    });
    return res.ok;
  } catch (err) {
    console.error('Failed to trigger test push:', err);
    return false;
  }
}

/**
 * Generates an automated AI response with Gemini and delivers it directly to user's device via Push
 */
export async function triggerAIGeneratedPush(userId: string, prompt: string): Promise<{ success: boolean; reply?: string; error?: string }> {
  try {
    const res = await fetch('/api/trigger-ai-push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        prompt
      })
    });

    const data = await res.json();
    if (!res.ok) {
      return { success: false, error: data.error || 'Failed to dispatch AI push' };
    }
    return { success: true, reply: data.reply };
  } catch (err: any) {
    return { success: false, error: err.message || 'Network exception during AI push' };
  }
}
