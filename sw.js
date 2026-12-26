// Conserva l'app sul dispositivo: dopo la prima apertura funziona senza rete.
// I dati dei pazienti NON passano di qui: stanno, cifrati, in IndexedDB.
const VERSIONE = 'myambu-1.1.0';
const FILE = ['./','index.html','manifest.webmanifest','css/app.css','js/store.js','js/contenuti.js','js/scale.js','js/regole.js','js/pdf.js','js/app.js',
 'vendor/pdf-lib.min.js','vendor/fontkit.umd.min.js','vendor/pdfjs.min.js','vendor/pdfjs.worker.min.js','assets/logo.png','assets/icon-180.png','assets/icon-192.png','assets/icon-512.png',
 'assets/gelasio-400.ttf','assets/gelasio-700.ttf','assets/gelasio-i.ttf','assets/inter-400.woff2','assets/inter-500.woff2','assets/inter-600.woff2','assets/inter-700.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE.map(f => new Request(f, {cache:'reload'}))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('myambu-') && x !== VERSIONE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'aggiorna') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, {ignoreSearch:true}).then(r => r || fetch(e.request)));
});
