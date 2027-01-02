/* Kuzushi — service worker : l'app entière est mise en cache pour marcher hors ligne.
   Changer VERSION à chaque mise en ligne : l'app propose alors de recharger. */
const VERSION = "6.5.1";
const CACHE = "kuzushi-" + VERSION;
/* Le cache des fonds est renommé à chaque changement des fichiers, pour remplacer ceux déjà gardés. */
const FCACHE = "tako-fonds-6";
/* Ce que la page demande en plus d'elle-même. Les scripts et les styles sont lus dans index.html (liste), la seule liste à tenir. */
const ASSETS = [
  "app/pages/jeu/pdf-police.js",
  "fonts/geist-latin-wght-normal.woff2",
  "icons/avatar.webp", "icons/koro.webp",
  "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png",
  "icons/icon-maskable-512.png", "icons/favicon-32.png"
];
const liste = html => [...html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css))\?v=/g)].map(m => m[1]);
/* 6.0 : lire cent cinquante petits fichiers un à un, même déjà sur le téléphone, retardait chaque ouverture (mesuré dans WebKit, démarrage à froid).
   À l'installation, les scripts d'un même dossier sont donc mis bout à bout (app/tout/noyau.js, app/tout/pages-dojo.js…), et les styles en une
   feuille, dans l'ordre d'index.html. Rien à fabriquer avant de mettre en ligne, le code reste rangé en petits fichiers. Un script par dossier et non
   un seul : si un domaine casse, les autres tournent. TAKO_LIGNES dit où commence chaque fichier, pour lire une panne (noyau/erreurs.js). La toute
   première visite, sans service worker, lit les vrais fichiers ; une réserve vidée par le téléphone aussi. */
function assemble(html, textes){
  const T = {}, lignes = {};
  const page = html.replace(/<script src="([\w./-]+\.js)\?v=[^>]*><\/script>\n?|<link rel="stylesheet" href="([\w./-]+\.css)\?v=[^>]*>\n?/g, (m, js, css) => {
    const u = js || css, k = css ? "styles/tout.css" : "app/tout/" + (js.split("/").slice(1, -1).join("-") || "depart") + ".js", neuf = !(k in T);
    if (neuf) T[k] = ""; (lignes[k] ||= []).push([T[k].split("\n").length, u]); T[k] += textes[u].replace(/\s*$/, "\n"); return neuf ? m.replace(u, k) : "";
  });
  return {...T, "index.html": page.replace("</head>", `<script>window.TAKO_LIGNES=${JSON.stringify(lignes)}</script>\n</head>`)};
}
const TYPE = {js: "text/javascript", css: "text/css", html: "text/html"};
/* 2.67.3 : chaque fichier est demandé avec ?v=VERSION, comme dans index.html. Sans ça, juste après une mise en ligne, le
   serveur de GitHub (et le cache du navigateur, dans l'app native qui n'a pas de service worker) pouvait encore donner
   d'anciens fichiers à côté des nouveaux : un mélange de versions qui faisait disparaître des parties de l'app. */
const vurl = u => /\.(js|css)$/.test(u) ? u + "?v=" + VERSION : u;
/* un téléphone en mouvement perd une demande sur cent cinquante : elle est refaite, sinon toute la mise à jour serait à recommencer */
const prends = async u => { for (let k = 0; ; k++) try { const r = await fetch(new Request(vurl(u), {cache: "reload"})); if (!r.ok) throw new Error(u + " : " + r.status); return r; } catch (e) { if (k > 1) throw e; await new Promise(f => setTimeout(f, 400 * (k + 1))); } };
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    const html = await (await prends("index.html")).text(), textes = {};
    await Promise.all([...liste(html).map(async u => { textes[u] = await (await prends(u)).text(); }), ...ASSETS.map(async u => c.put(u, await prends(u)))]);
    await Promise.all(Object.entries(assemble(html, textes)).map(([u, t]) => c.put(u, new Response(t, {headers: {"Content-Type": TYPE[u.split(".").pop()] + "; charset=utf-8"}}))));
  }));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => (k.startsWith("kuzushi-") && k !== CACHE) || (k.startsWith("tako-fonds") && k !== FCACHE) || k.startsWith("tako-oeuvres") /* le musée d'avant la 5.0 */).map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
  if (url.pathname.includes("/fonds/")) {
    e.respondWith(caches.open(FCACHE).then(c => c.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(res => {
    if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
