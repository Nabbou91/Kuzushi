/* Kuzushi — service worker : l'app entière est mise en cache pour marcher hors ligne.
   Changer VERSION à chaque mise en ligne : l'app propose alors de recharger. */
const VERSION = "4.14.0";
const CACHE = "kuzushi-" + VERSION;
/* Le cache des fonds est renommé à chaque changement des fichiers, pour remplacer ceux déjà gardés. */
const FCACHE = "tako-fonds-6";
/* 4.1 : les œuvres (oeuvres/) ont leur réserve, que la page remplit d'elle-même une fois ouverte (oeReserve, même nom). À renommer si un fichier change. */
const OCACHE = "tako-oeuvres-2";
const ASSETS = [
  "./", "index.html", "styles.css", "catalog.js", "lexique.js", "core.js", "force.js", "cadran.js", "oeuvres.js", "anime.js", "ambiance.js", "bg.js", "yagura.js", "corps.js", "recup.js", "motiv.js", "comp.js", "videos.js", "etude.js", "revision.js", "devine.js", "cours.js", "atelier.js", "biblio.js", "ajout.js", "ia.js", "drill.js", "edition.js", "quiz.js", "progres.js", "plan.js", "jeu.js", "atlas.js", "chercher.js", "pdffont.js", "perso.js", "screens.js", "mouv.js", "direct.js", "guide.js", "hanche.js", "driller.js", "comparer.js", "tapis.js", "suivi.js", "attente.js", "ranger.js", "filet.js", "debut.js", "app.js", "native.js", "manifest.webmanifest",
  "fonts/geist-latin-wght-normal.woff2",
  "icons/avatar.webp", "icons/koro.webp",
  "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png",
  "icons/icon-maskable-512.png", "icons/favicon-32.png"
];
/* 2.67.3 : chaque fichier est demandé avec ?v=VERSION, comme dans index.html. Sans ça, juste après une mise en ligne, le
   serveur de GitHub (et le cache du navigateur, dans l'app native qui n'a pas de service worker) pouvait encore donner
   d'anciens fichiers à côté des nouveaux : un mélange de versions qui faisait disparaître des parties de l'app. */
const vurl = u => /\.(js|css)$/.test(u) ? u + "?v=" + VERSION : u;
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(u => fetch(new Request(vurl(u), {cache: "reload"})).then(r => {
    if (!r.ok) throw new Error(u + " : " + r.status); return c.put(u, r); })))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => (k.startsWith("kuzushi-") && k !== CACHE) || (k.startsWith("tako-fonds") && k !== FCACHE) || (k.startsWith("tako-oeuvres") && k !== OCACHE)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* 2.122.2 : la page demande la version du nouveau service worker avant de l'adopter (« ver » répond sur le port donné) */
self.addEventListener("message", e => { if (e.data === "skip") self.skipWaiting(); else if (e.data === "ver") e.ports[0]?.postMessage(VERSION); });
/* 2.144 : « Tes fiches sont prêtes ». L'action GitHub (previens.js, dépôt des fiches) envoie un message chiffré pour cet appareil.
   Un Safari récent l'affiche de lui-même (format déclaratif) ; les autres navigateurs passent par ici. Un message reçu s'affiche
   toujours : sinon l'iPhone retire l'abonnement. Le toucher ouvre l'app sur le bon écran (…/#pret=<demande>, lu par attente.js). */
self.addEventListener("push", e => {
  let N = {}; try { N = e.data.json().notification || {}; } catch {}
  e.waitUntil(self.registration.showNotification(N.title || "Tako", {body: N.body || "Du nouveau dans ton Dojo.", lang: "fr", tag: N.tag || "tako", icon: "icons/icon-192.png", data: {url: N.navigate || "./"}}));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const ici = self.registration.scope; let u = new URL("./", ici); try { const v = new URL(e.notification.data.url, ici); if (v.href.startsWith(ici)) u = v; } catch {}
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(L => {
    const c = L.find(x => x.url.startsWith(ici)); if (!c) return self.clients.openWindow(u.href);
    c.postMessage({avis: u.href}); return c.focus().catch(() => self.clients.openWindow(u.href));
  }));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  /* Seule l'app elle-même est servie hors ligne : les autres pages passent par le réseau. */
  if (req.mode === "navigate" && /\/(index\.html)?$/.test(url.pathname)) {
    e.respondWith(caches.match("index.html").then(hit => hit || fetch(req)).catch(() => caches.match("index.html")));
    return;
  }
  if (req.mode === "navigate") return;
  /* 4.4 : les héros (heros/, chiffrés) : la page les déchiffre et les garde elle-même (anime.js). Ici, on laisse passer, sinon ils seraient gardés deux fois */
  if (url.pathname.includes("/heros/")) return;
  /* Les images des fonds ne changent jamais : gardées dans leur propre cache, qui survit aux mises à jour */
  /* 2.111 : les vidéos des fonds animés. Safari les demande par morceaux (en-tête Range) : la vidéo entière est gardée
     dans le cache des fonds, et chaque morceau demandé est découpé dedans (réponse 206), sinon Safari refuse de la lire. */
  if (url.pathname.includes("/fonds/") && url.pathname.endsWith(".mp4")) {
    e.respondWith(caches.open(FCACHE).then(async c => {
      let hit = await c.match(url.pathname, {ignoreSearch: true});
      if (!hit) { const res = await fetch(url.pathname); if (!res.ok) return res; await c.put(url.pathname, res.clone()); hit = res; }
      const range = req.headers.get("range"), buf = await hit.arrayBuffer(), n = buf.byteLength;
      if (!range) return new Response(buf, {status: 200, headers: {"Content-Type": "video/mp4", "Content-Length": String(n), "Accept-Ranges": "bytes"}});
      const m = /bytes=(\d*)-(\d*)/.exec(range) || [], a = m[1] ? +m[1] : Math.max(0, n - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
      return new Response(buf.slice(a, b + 1), {status: 206, headers: {"Content-Type": "video/mp4", "Content-Range": `bytes ${a}-${b}/${n}`, "Content-Length": String(b - a + 1), "Accept-Ranges": "bytes"}});
    }).catch(() => fetch(req)));
    return;
  }
  if (url.pathname.includes("/fonds/") || url.pathname.includes("/oeuvres/")) {
    e.respondWith(caches.open(url.pathname.includes("/oeuvres/") ? OCACHE : FCACHE).then(c => c.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(res => {
    if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
