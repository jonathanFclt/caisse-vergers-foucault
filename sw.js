// Fait fonctionner la caisse sans internet : les fichiers sont gardés sur l'appareil.
// Changer VERSION à chaque mise à jour de l'application.
const VERSION = "caisse-v34";
const FICHIERS = ["./", "index.html", "bilan.html", "manifest.webmanifest", "manifest-bilan.webmanifest", "ecran.html", "manifest-ecran.webmanifest", "icone-192.png", "icone-512.png", "icone-maskable-512.png"];
const VIDEO = "video-fond.mp4";
const CACHE_VIDEO = "caisse-video-v1";   // gardé d'une version à l'autre (la vidéo change rarement)
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
  // La vidéo est téléchargée à part : si elle échoue, la caisse s'installe quand même.
  caches.open(CACHE_VIDEO).then(c => c.match(VIDEO).then(r => r || c.add(VIDEO))).catch(() => {});
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== CACHE_VIDEO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Vidéo : la copie de l'appareil d'abord, sinon internet (et on la garde).
  if (url.pathname.endsWith("/" + VIDEO)) {
    e.respondWith(caches.open(CACHE_VIDEO).then(c => c.match(VIDEO).then(r => r || fetch(VIDEO).then(rep => {
      if (rep.status === 200) c.put(VIDEO, rep.clone());
      return rep;
    }))));
    return;
  }
  // Le reste : réseau d'abord (pour recevoir les mises à jour), sinon la copie gardée sur l'appareil.
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copie = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copie)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html")))
  );
});
