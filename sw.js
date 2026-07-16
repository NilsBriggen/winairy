// La Cave - Service Worker
const CACHE_NAME = 'lacave-v7';
const RUNTIME_CACHE = 'lacave-runtime';

// Files to cache immediately on install
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/css/style.css',
  '/js/app.js',
  '/js/auth.js',
  '/js/i18n.js',
  '/js/render.js',
  '/js/sync.js',
  '/js/utils.js',
  '/js/charts.js',
  '/config.js',
  '/manifest.json'
];

// External CDN assets to cache for offline use
const CDN_URLS = [
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js',
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore-compat.js',
];

// Install event - cache core app files
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => {
        // Pre-cache CDN assets in runtime cache
        return caches.open(RUNTIME_CACHE).then(runtimeCache => {
          return Promise.all(CDN_URLS.map(url => {
            return fetch(url, { mode: 'no-cors' })
              .then(response => runtimeCache.put(url, response))
              .catch(err => console.warn('SW failed to cache CDN asset:', url, err));
          }));
        });
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== CACHE_NAME && cacheName !== RUNTIME_CACHE) {
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', event => {
  // Skip Firebase dynamic API requests - always go to network
  if (
    event.request.url.includes('firebasestorage.googleapis.com') ||
    event.request.url.includes('firestore.googleapis.com') ||
    event.request.url.includes('firebaseauth.googleapis.com')
  ) {
    return;
  }

  // Cache-first for known CDN assets
  if (CDN_URLS.includes(event.request.url)) {
    event.respondWith(
      caches.match(event.request)
        .then(cached => cached || fetch(event.request).then(response => {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then(cache => cache.put(event.request, copy));
          return response;
        }))
    );
    return;
  }

  // Skip other cross-origin requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  const req = event.request;
  const path = new URL(req.url).pathname;
  const isAppShellRequest = req.mode === 'navigate'
    || path === '/'
    || path === '/index.html'
    || path === '/manifest.json'
    || path === '/config.js'
    || path.startsWith('/js/')
    || path.startsWith('/css/');

  // Network-first for app shell assets so code updates are picked up reliably.
  if (isAppShellRequest) {
    event.respondWith(
      fetch(req)
        .then(response => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('/index.html');
          throw new Error('offline');
        })
    );
    return;
  }

  // Cache-first for other same-origin assets.
  event.respondWith(
    caches.match(req)
      .then(cachedResponse => {
        if (cachedResponse) {
          return cachedResponse;
        }

        return caches.open(RUNTIME_CACHE).then(cache => {
          return fetch(req).then(response => {
            if (response.status === 200) {
              cache.put(req, response.clone());
            }
            return response;
          });
        });
      })
      .catch(() => {
        if (req.mode === 'navigate') {
          return caches.match('/index.html');
        }
      })
  );
});

// Background sync for offline changes
self.addEventListener('sync', event => {
  if (event.tag === 'sync-wines') {
    event.waitUntil(syncWines());
  }
});

async function syncWines() {
  // This would sync any pending changes when back online
  // The actual implementation is handled by sync.js
  console.log('Background sync triggered');
}

// Push notifications support (optional, for future use)
self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'La Cave';
  const options = {
    body: data.body || 'You have a notification',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-72x72.png',
    vibrate: [200, 100, 200],
    data: data
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/')
  );
});
