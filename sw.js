/* MindVault service worker — offline caching + installability */
const CACHE = 'mindvault-v6';
const APP_SHELL = ['./', './index.html', './manifest.json', './icon.png', './img/bizai-strip.jpg'];
const CDN = [
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/lucide@0.469.0/dist/umd/lucide.min.js',
  'https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(APP_SHELL);
    // CDN files are cached best-effort (opaque responses are fine for scripts)
    await Promise.all(CDN.map(url => fetch(url, { mode: 'no-cors' }).then(res => cache.put(url, res)).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Page navigations: network first, fall back to cached app shell when offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // Everything else (own files + CDN): stale-while-revalidate
  if (url.origin === location.origin || CDN.some(c => req.url.startsWith(c.split('?')[0])) || /cdn\.tailwindcss\.com|unpkg\.com|cdn\.jsdelivr\.net/.test(url.host)) {
    event.respondWith(
      caches.match(req).then(cached => {
        const network = fetch(req).then(res => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy));
          }
          return res;
        }).catch(() => cached);
        return cached || network;
      })
    );
  }
});

// Alarm pushed from the server (works when the app is closed)
self.addEventListener('push', event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { title: 'MindVault', body: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(d.title || 'MindVault reminder', {
    body: d.body || '', icon: 'icon.png', badge: 'icon.png', tag: d.tag || 'mindvault', renotify: true,
    requireInteraction: true, vibrate: [200, 100, 200, 100, 400], data: { url: d.url || './index.html' }
  }));
});

// Focus the app when a reminder notification is tapped
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (all.length) return all[0].focus();
    return self.clients.openWindow('./index.html');
  })());
});
