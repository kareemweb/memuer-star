// Firebase Cloud Messaging & Background Push Service Worker
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

// Initialize Firebase App in Service Worker context
firebase.initializeApp({
  apiKey: "AIzaSyD872iKH9U4FgufVY1xlRuDBfX6V5spOQQ",
  authDomain: "gen-lang-client-0695111722.firebaseapp.com",
  projectId: "gen-lang-client-0695111722",
  storageBucket: "gen-lang-client-0695111722.firebasestorage.app",
  messagingSenderId: "79719209657",
  appId: "1:79719209657:web:181b1fafb45d03a5b45968"
});

const messaging = firebase.messaging();

// Handle background FCM push notifications when app/browser tab is closed
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message:', payload);
  const notificationTitle = payload.notification?.title || payload.data?.title || 'Memuer Notification';
  const notificationOptions = {
    body: payload.notification?.body || payload.data?.body || 'New encrypted message or call update',
    icon: payload.notification?.icon || '/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png',
    badge: '/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png',
    tag: payload.data?.tag || 'memuer-fcm',
    data: payload.data || {},
    requireInteraction: payload.data?.requireInteraction === 'true',
    vibrate: [200, 100, 200]
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

// Standard Web Push event listener fallback for non-FCM / direct VAPID web-push triggers
self.addEventListener('push', (event) => {
  let payload = { title: 'Memuer Notification', body: 'New secure transmission received' };
  try {
    if (event.data) {
      payload = event.data.json();
    }
  } catch (e) {
    if (event.data) {
      payload.body = event.data.text();
    }
  }

  const options = {
    body: payload.body || 'You received a new update on Memuer',
    icon: payload.icon || '/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png',
    badge: payload.badge || '/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png',
    tag: payload.tag || 'memuer-push-alert',
    data: payload.data || {},
    requireInteraction: payload.type === 'call' || !!payload.requireInteraction,
    vibrate: [200, 100, 200]
  };

  event.waitUntil(self.registration.showNotification(payload.title || 'Memuer Alert', options));
});

// Handle tap on background notification in OS system tray or lockscreen
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const clickData = event.notification.data || {};

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({ type: 'NOTIFICATION_CLICKED', data: clickData });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        const targetUrl = clickData.chatId ? `/?chatId=${encodeURIComponent(clickData.chatId)}` : '/';
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
