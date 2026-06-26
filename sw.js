/* ═══════════════════════════════════════════════════════════════════════
   sw.js — Opti-Flux SEDIS22
   Met en cache l'application (HTML/JS/police/JsBarcode) pour qu'elle
   continue de s'ouvrir même sans réseau (réseau quai coupé, rechargement
   accidentel, mode avion sur tablette).

   IMPORTANT : ne touche jamais aux appels Firebase/Firestore — Firestore
   gère déjà sa propre persistance hors-ligne (enablePersistence) et sa
   file d'écriture différée ; ce service worker ne s'occupe que de l'app
   shell (HTML/JS/CSS/polices), jamais des données.
═══════════════════════════════════════════════════════════════════════ */

const CACHE_NAME = 'optiflux-shell-v5'; // ↑ incrémenté : v5 = outil de réparation du journal de création

const SHELL_ASSETS = [
  './',
  './index.html',
  // Police
  'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@300;400;600;700;900&family=Space+Mono:wght@400;700&display=swap',
  // Code-barres
  'https://cdnjs.cloudflare.com/ajax/libs/JsBarcode/3.11.5/JsBarcode.all.min.js',
  // React / ReactDOM — indispensables pour monter l'application
  'https://unpkg.com/react@18/umd/react.production.min.js',
  'https://unpkg.com/react-dom@18/umd/react-dom.production.min.js',
  // SDK Firebase compat — indispensables pour que store.db() se résolve hors-ligne
  // (les données elles-mêmes restent servies par le cache IndexedDB de Firestore,
  // mais le SDK lui-même doit pouvoir se charger pour y accéder)
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js',
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth-compat.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch((e) => console.warn('SW install — mise en cache partielle :', e))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Laisse passer Firebase/Firestore sans interception — géré par la file
  // d'attente applicative (store.set), pas par le service worker.
  if (req.url.includes('firestore.googleapis.com') || req.url.includes('firebaseio.com')) return;
  if (req.method !== 'GET') return;

  // Stratégie stale-while-revalidate : sert le cache immédiatement s'il
  // existe (donc instantané, même hors-ligne), tout en rafraîchissant le
  // cache en tâche de fond dès que le réseau est disponible.
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached); // hors-ligne → on retombe sur le cache

      return cached || networkFetch;
    })
  );
});
