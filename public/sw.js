// Memuer PWA Service Worker for Background System Notifications & Web Push Events
const CACHE_NAME = 'memuer-pwa-v2';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Listen for messages from main thread to show system background notifications
self.addEventListener('message', (event) => {
  if (!event.data) return;
  const { type, title, body, icon, tag, data, requireInteraction, actions } = event.data;

  if (type === 'SHOW_NOTIFICATION') {
    const options = {
      body: body || 'You have a new update on Memuer',
      icon: icon || '/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png',
      badge: '/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png',
      tag: tag || 'memuer-notification',
      data: data || {},
      requireInteraction: !!requireInteraction,
      actions: actions || [],
      vibrate: [200, 100, 200]
    };

    self.registration.showNotification(title || 'Memuer Alert', options);
  }
});

// Handle notification tap in device system tray / lockscreen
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

// Handle incoming background push notifications (works when browser/app tab is completely closed)
self.addEventListener('push', (event) => {
  let payload = { title: 'Memuer Notification', body: 'New encrypted message or call update' };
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
    body: payload.body || 'You have received a secure update.',
    icon: payload.icon || '/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png',
    badge: payload.badge || '/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png',
    tag: payload.tag || 'memuer-push-alert',
    data: payload.data || {},
    requireInteraction: payload.type === 'call' || !!payload.requireInteraction,
    vibrate: [300, 150, 300]
  };

  event.waitUntil(self.registration.showNotification(payload.title || 'Memuer Alert', options));
});
