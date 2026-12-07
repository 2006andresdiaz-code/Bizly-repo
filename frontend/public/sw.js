// frontend/public/sw.js
// Service Worker ligero de Bizly — Estrategia Network-First para App Shell y assets estáticos.
// NO intercepta peticiones mutadoras (POST/PUT/PATCH/DELETE) ni endpoints dinámicos de /api/.

const CACHE_NAME = 'bizly-shell-v1';
const APP_SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/logo-bizly.png',
];

const DEV_BYPASS_PREFIXES = [
  '/@vite',
  '/@react-refresh',
  '/@fs',
  '/@id',
  '/node_modules',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_ASSETS))
      .catch(() => {
        // Ignorar si algún asset opcional aún no existe en modo desarrollo
      })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('bizly-shell-') && key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // 1. Nunca interceptar métodos distintos de GET (POST, PUT, PATCH, DELETE, etc.)
  if (request.method !== 'GET') {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // 2. Ignorar esquemas no HTTP(S) (ej. chrome-extension://) y orígenes externos (ej. API en :5000)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }
  if (url.origin !== self.location.origin) {
    return;
  }

  // 3. Nunca interceptar llamadas a /api/ ni internals de Vite HMR en desarrollo
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/api' ||
    DEV_BYPASS_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))
  ) {
    return;
  }

  // 4. Estrategia Network-First: siempre prioriza la red y recurre a caché solo si falla la conexión
  const esNavegacion = request.mode === 'navigate';

  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone).catch(() => {});
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cachedMatch = await caches.match(request);
        if (cachedMatch) {
          return cachedMatch;
        }
        if (esNavegacion) {
          const cachedShell =
            (await caches.match('/index.html')) || (await caches.match('/'));
          if (cachedShell) {
            return cachedShell;
          }
        }
        return new Response('Sin conexión a internet', {
          status: 503,
          statusText: 'Offline',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      })
  );
});
