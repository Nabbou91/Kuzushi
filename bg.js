/* Tako · les fonds d'écran : des illustrations fixes (images d'origine) ou l'image de l'utilisateur.
   La tour Yagura, peinte ici de la 2.59 à la 4.8, est partie en 4.9 avec sa page (recup.js). */
"use strict";
/* ============================== FONDS (2.112) ==============================
   Deux illustrations de Pixabay (licence Pixabay : usage libre dans une app, sans les revendre ni les redistribuer
   seules), choisies parce que leurs couleurs sont celles de l'app (bleu nuit, sarcelle) : le moine, animé (vidéo
   muette qui boucle), et la rue à la pagode, fixe. Tako pose d'abord l'image (jpg) dans #aura : elle sert de fond
   tant que la vidéo n'a pas démarré (mode économie d'énergie de l'iPhone, « Réduire les animations », hors ligne)
   et Tako lit ses pixels pour la couleur de la barre d'état. La vidéo se pose par-dessus quand elle joue.
   Sans fond choisi, la page reste unie. */
const BGS = {
  moine:{n:"Moine au bord du lac", by:"Animation · Pixabay", img:"fonds/moine.jpg", vid:"fonds/moine.mp4", tone:"dark", top:"#01040b"},
  pagode:{n:"Pagode sous la lune", by:"Illustration · Pixabay", img:"fonds/pagode2.jpg", tone:"dark", top:"#061723"},
};
/* ---------- Fonds privés (2.113) ----------
   Trois illustrations sans licence libre, gardées chiffrées dans fonds/p/<n>.bin : sel (16 octets) | iv (12) | AES-GCM
   du jpg, avec une clé tirée du code d'accès (PBKDF2-SHA256, 150 000 tours). Sans le code, l'app ne les montre pas
   et les fichiers sont illisibles. Le code arrive par un lien #fonds=<code> (ou collé dans Profil › Claude pour les
   fiches › Coller le lien) et reste sur ce téléphone (kuzushi.fondcle). Une fois déchiffrées, elles rejoignent BGS. */
const BGP = {
  torii:{f:"fonds/p/1.bin", n:"Torii dans l'eau", top:"#13213c"},
  silhouettes:{f:"fonds/p/2.bin", n:"Deux silhouettes", top:"#012a41"},
  neige:{f:"fonds/p/3.bin", n:"Village sous la neige", top:"#080b16"},
};
const BGPK = "kuzushi.fondcle";
async function bgPrivOpen(code, f){
  const buf = new Uint8Array(await (await fetch(f)).arrayBuffer()), salt = buf.slice(0, 16), iv = buf.slice(16, 28);
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({name:"PBKDF2", salt, iterations:150000, hash:"SHA-256"}, base, {name:"AES-GCM", length:256}, false, ["decrypt"]);
  return URL.createObjectURL(new Blob([await crypto.subtle.decrypt({name:"AES-GCM", iv}, key, buf.slice(28))], {type:"image/jpeg"}));
}
/* Déchiffre les fonds privés avec le code gardé ; un mauvais code est oublié. Rend le nombre de fonds ajoutés. */
async function bgPrivLoad(code){
  code = code || localStorage.getItem(BGPK); if (!code || !window.crypto?.subtle) return 0;
  let n = 0;
  for (const [id, s] of Object.entries(BGP)) {
    if (BGS[id]) { n++; continue; }
    try { BGS[id] = {n:s.n, by:"Fond privé", img:await bgPrivOpen(code, s.f), tone:"dark", top:s.top, priv:1}; n++; }
    catch { if (!n) return 0; }
  }
  try { localStorage.setItem(BGPK, code); } catch {}
  if (BGS[JSON.parse(localStorage.getItem(BGK) || "{}").id]?.priv && !BGX.el) bgMount();
  if (typeof state !== "undefined" && state.sub === "fond") render();
  return n;
}
const bgPrivCode = txt => (/#fonds=([\w-]{6,64})/.exec(String(txt || "")) || [])[1] || null;
async function bgPrivUnlock(code){
  const n = await bgPrivLoad(code);
  toast(n ? "Fonds privés débloqués : Profil › Fond d'écran." : "Ce code ne débloque aucun fond.");
  return n;
}
function bgPrivHash(){ const c = bgPrivCode(location.hash); if (!c) return; history.replaceState(null, "", location.pathname + location.search); setTimeout(() => bgPrivUnlock(c), 400); }
addEventListener("load", () => { bgPrivHash(); bgPrivLoad(); }); addEventListener("hashchange", bgPrivHash);
/* ---------- Le moteur ---------- */
const BGK = "kuzushi.fond";
/* Un fond qui n'existe plus (une estampe d'avant 2.93, par exemple) revient à la page unie */
/* 2.110, 2.111 puis 2.112 : les illustrations d'avant (2.94), les fonds Frieren (2.109) et les deux fonds animés de 2.111 sont retirés ; l'ancien choix passe sur le moine */
const BG_OLD = Object.fromEntries(["toit", "cerisiers", "montagne", "chat", "cote", "lune", "ruelle", "sakura", "gare", "neon", "village", "ponton", "ruines", "foret", "hameau", "fleurs", "pont", "feu", "phare", "fenetre", "lanterne", "fenetrelune"].map(k => [k, "moine"]));
const bgPrefs = () => { let p; try { p = JSON.parse(localStorage.getItem(BGK) || "null"); } catch {} p ||= {id:"oeuvres", v:41}; if (!p.v) { p = {...p, id:p.id === "image" ? "image" : "oeuvres", v:41}; try { localStorage.setItem(BGK, JSON.stringify(p)); } catch {} } /* 4.1 : tout le monde commence par les œuvres ; l'ancien fond est à un geste */ if (BG_OLD[p.id]) { p = {...p, id:BG_OLD[p.id]}; try { localStorage.setItem(BGK, JSON.stringify(p)); } catch {} } if (!/^(aucun|image|oeuvres)$/.test(p.id) && !BGS[p.id]) p = {...p, id:"oeuvres"}; return p; };
function bgSave(p){ try { localStorage.setItem(BGK, JSON.stringify(p)); return true; } catch { return false; } }
function stage(cv, W, H){ const s = {cv, ctx:cv.getContext("2d"), W, H, cache:{}}; s.layer = (k, fn) => { if (!s.cache[k]) { const o = document.createElement("canvas"), d = s.d || 1; o.width = W * d; o.height = H * d; const x = o.getContext("2d"); x.scale(d, d); fn(x, W, H); s.cache[k] = o; } return s.cache[k]; }; s.spr = (k, w, h, fn) => { if (!s.cache[k]) { const o = document.createElement("canvas"), d = s.d || 1; o.width = Math.ceil(w * d); o.height = Math.ceil(h * d); const x = o.getContext("2d"); x.scale(d, d); fn(x, w, h); s.cache[k] = o; } return s.cache[k]; }; return s; }
/* Les images, chargées une fois (le service worker les garde ensuite hors ligne) */
const bgImg = src => (bgImg.m ||= {})[src] ||= new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete bgImg.m[src]; ko(); }; i.src = src; });
const BGX = {s:null, el:null, id:null, img:null, raf:0, last:0, t:0, slow:1, run:false};
/* L'heure de départ change d'un jour à l'autre : la scène n'est jamais deux fois la même à l'ouverture */
function bgMount(){
  const p = bgPrefs(), host = document.getElementById("aura"); if (!host) return;
  cancelAnimationFrame(BGX.raf); BGX.run = false; host.querySelectorAll(".bgc,.bgf").forEach(e => e.remove()); BGX.vid = null; BGX.haut = BGX.bas = null; bgPage.k = null; document.body.classList.remove("bg-on", "bg-dark", "bg-light", "bg-img", "bg-net"); document.documentElement.style.backgroundColor = "";
  BGX.s = null; BGX.el = null; BGX.img = null; BGX.id = null; BGX.tone = null; BGX.drawnStill = false; BGX.footAt = 0;
  if (!p.id || p.id === "aucun" || p.id === "oeuvres" || (p.id === "image" && !p.img)) return;
  const W = innerWidth, H = host.clientHeight || innerHeight;
  if (p.id === "image") {
    /* l'image de l'utilisateur : dessinée sur un canvas (mouvement lent, parallaxe ou fixe) */
    const cv = document.createElement("canvas"); cv.className = "bgc"; host.prepend(cv);
    const d = Math.min(innerWidth >= 700 ? 2 : 1.5, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; BGX.s = stage(cv, W, H); BGX.s.d = d; BGX.s.ctx.setTransform(d, 0, 0, d, 0, 0);
    const im = new Image(); im.onload = () => { BGX.img = im; BGX.tone = imgTone(im); applyTone(); bgFrame(0); bgFlou(); bgPage.k = null; bgPage(); }; im.src = p.img;
  } else {
    const sc = BGS[p.id]; if (!sc) return;
    /* illustration fixe : une image d'origine, affichée telle quelle */
    const im = document.createElement("img"); im.className = "bgc scene"; im.alt = ""; im.decoding = "async";
    im.onload = () => { if (BGX.el !== im) return; BGX.img = im; BGX.tone = sc.tone || imgTone(im); applyTone(); bgFlou(); bgPage.k = null; bgPage(); bgFoot(); bgBand(); bgTop(); };
    im.src = sc.img; host.prepend(im);
    BGX.el = im; BGX.id = p.id; BGX.tone = sc.tone || null;
    if (sc.vid) bgVid(sc, im);
  }
  document.body.classList.add("bg-on"); document.body.classList.toggle("bg-img", p.id === "image"); applyTone(); bgPage();
  /* 2.88 : un seul écouteur de redimensionnement, même après plusieurs changements de fond. */
  if (!bgMount.on) { bgMount.on = 1; addEventListener("resize", bgResize); }
  BGX.run = true; BGX.last = performance.now(); BGX.raf = requestAnimationFrame(bgLoop);
  if (typeof state !== "undefined" && render.k) aniSync(); /* un fond qui arrive après la page (un fond privé) prend la place de l'affiche */
}
/* 2.111 : la vidéo d'un fond animé, posée juste après son image (bgSrc lit toujours l'image). Muette, en boucle, dans la page ;
   elle n'apparaît qu'une fois lancée : si l'iPhone refuse de la lire (économie d'énergie), l'image reste. */
function bgVid(sc, im){
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const v = document.createElement("video"); v.className = "bgc scene vid"; v.muted = v.defaultMuted = v.loop = v.playsInline = true;
  v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true"); v.preload = "auto"; v.disablePictureInPicture = true;
  v.addEventListener("playing", () => v.classList.add("on"));
  v.src = sc.vid; im.after(v); BGX.vid = v; bgVidPlay();
  if (!bgVid.on) { bgVid.on = 1; document.addEventListener("visibilitychange", bgVidPlay); }
}
function bgVidPlay(){ const v = BGX.vid; if (!v) return; if (document.hidden || !document.body.classList.contains("bg-net")) v.pause(); /* 4.0 : la vidéo ne tourne que là où on la voit nette */ else v.play()?.catch(() => {}); }
function bgResize(){ if (!BGX.s && !BGX.el) return; const W = innerWidth, H = document.querySelector("#aura")?.clientHeight || innerHeight;
  /* Safari change la hauteur de la fenêtre quand sa barre d'adresse se replie : on ne reconstruit le fond que pour un vrai changement. */
  if (bgResize.w != null && W === bgResize.w && Math.abs(H - bgResize.h) < 120) { bgResize.h = H; return; }
  bgResize.w = W; bgResize.h = H; clearTimeout(bgResize.t); bgResize.t = setTimeout(() => { bgResize.w = null; bgMount(); }, 200); }
function imgTone(im){ try { const c = document.createElement("canvas"); c.width = 24; c.height = 12; const x = c.getContext("2d"); x.drawImage(im, 0, 0, im.width, im.height * .3, 0, 0, 24, 12); const d = x.getImageData(0, 0, 24, 12).data; let L = 0; for (let i = 0; i < d.length; i += 4) L += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; return L / (d.length / 4) > 140 ? "light" : "dark"; } catch { return "dark"; } }
function applyTone(){
  const p = bgPrefs(), sc = BGS[BGX.id], tone = sc?.tone || BGX.tone || "dark", top = sc?.top || (tone === "light" ? "#e9e5df" : "#14161c");
  document.body.classList.toggle("bg-dark", tone === "dark"); document.body.classList.toggle("bg-light", tone !== "dark");
  (typeof setTop === "function" ? setTop(top) : document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", top))); document.body.style.setProperty("--scene-top", top); document.documentElement.style.backgroundColor = top;
  document.body.style.setProperty("--glass", ({leger:.42, moyen:.6, fort:.78})[p.veil || "moyen"]); document.body.style.setProperty("--veil", ({leger:.45, moyen:.62, fort:.8})[p.veil || "moyen"]);
  const vit = ({grande:[46, 30], moyenne:[32, 18], aucune:[0, 0]})[p.vit || "grande"] || [46, 30]; document.body.style.setProperty("--vit-j", vit[0] + "vh"); document.body.style.setProperty("--vit-o", vit[1] + "vh");
}
function bgFrame(t){
  const s = BGX.s, c = s?.ctx; if (!BGX.img || !c) return;
  const p = bgPrefs(), im = BGX.img, W = s.W, H = s.H, sc = Math.max(W / im.width, H / im.height) * (p.motion === "fixe" ? 1.02 : 1.14), k = p.motion === "lent" ? t / 70 : 0;
  const ox = p.motion === "parallaxe" ? (BGX.tilt?.x || 0) * 18 : Math.sin(k * Math.PI * 2) * W * .05, oy = p.motion === "parallaxe" ? (BGX.tilt?.y || 0) * 18 : Math.cos(k * Math.PI * 1.4) * H * .03, z = p.motion === "lent" ? 1 + .04 * Math.sin(k * Math.PI) : 1;
  const w = im.width * sc * z, h = im.height * sc * z; c.drawImage(im, (W - w) / 2 + ox, (H - h) / 2 + oy, w, h);
}
/* Le fond visible : un canvas (image perso) ou l'illustration fixe */
function bgSrc(){ const el = document.querySelector("#aura .bgc"); if (!el) return null; const w = el.naturalWidth || el.width || 0, h = el.naturalHeight || el.height || 0; return w && h ? {el, w, h} : null; }
/* Lire des pixels du fond : recopiés en petit dans un canvas ordinaire */
function bgPix(y0, hFrac){ const b = bgSrc(); if (!b) return null;
  const w = 32, h = Math.max(1, Math.round(64 * hFrac)), t = bgPix.c ||= document.createElement("canvas"); t.width = w; t.height = h; const x = t.getContext("2d");
  try { x.drawImage(b.el, 0, Math.round(b.h * y0), b.w, Math.max(1, Math.round(b.h * hFrac)), 0, 0, w, h); } catch { return null; }
  return x.getImageData(0, 0, w, h).data; }
const bgAvg = d => { let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return n ? [r / n | 0, g / n | 0, b / n | 0] : null; };
/* iOS (app installée) laisse une bande en bas de l'écran où la page ne peut pas dessiner : on y peint le bas de la scène, retourné comme un reflet */
function bgBand(){
  const el = document.documentElement, on = document.body?.classList.contains("band"), b = bgSrc();
  if (!on || !b || !document.body.classList.contains("bg-on")) { el.style.backgroundImage = ""; if (on) el.style.backgroundColor = ""; return; }
  const g = parseFloat(getComputedStyle(el).getPropertyValue("--vgap")) || 59;
  try { const h = Math.max(2, Math.round(b.h * g / innerHeight)), w = Math.min(b.w, 240), t = document.createElement("canvas"); t.width = w; t.height = h;
    const x = t.getContext("2d"); x.translate(0, h); x.scale(1, -1); x.drawImage(b.el, 0, b.h - h, b.w, h, 0, 0, w, h);
    el.style.backgroundImage = `url(${t.toDataURL("image/jpeg", .75)})`; el.style.backgroundRepeat = "no-repeat"; el.style.backgroundSize = `100% ${g + 2}px`; el.style.backgroundPosition = `0 ${innerHeight - 1}px`; } catch {}
}
/* 4.0 : l'illustration se voit nette sur Le jour, derrière le cadran (et sur sa page de réglage). Partout ailleurs, il n'en reste que
   la lueur : ses couleurs, très floues et assombries. On lit, et rien ne bouge derrière. L'image floue est calculée une fois, toute
   petite, puis agrandie : elle ne coûte rien à l'affichage. */
const bgNet = () => typeof state !== "undefined" && !state.onb && (state.tab === "jour" && !state.sub || state.tab === "profil" && state.sub === "fond");
function bgFlou(){
  const host = document.getElementById("aura"), b = bgSrc(); if (!host || !b) return; host.querySelector(".bgf")?.remove(); const W = innerWidth, H = host.clientHeight || innerHeight, T = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; return [c, x]; };
  try { const [p, x] = T(14, Math.round(14 * H / W)), k = Math.max(p.width / b.w, p.height / b.h); x.drawImage(b.el, (p.width - b.w * k) / 2, (p.height - b.h * k) / 2, b.w * k, b.h * k); const [m, y] = T(56, Math.round(56 * H / W)); y.drawImage(p, 0, 0, m.width, m.height); const [g, z] = T(180, Math.round(180 * H / W)); z.drawImage(m, 0, 0, g.width, g.height);
    const nuit = !document.body.classList.contains("bg-light"), c = nuit ? "10,13,26" : "243,241,236", v = z.createLinearGradient(0, 0, 0, g.height); v.addColorStop(0, `rgba(${c},.5)`); v.addColorStop(.5, `rgba(${c},.74)`); v.addColorStop(1, `rgba(${c},.94)`); z.fillStyle = v; z.fillRect(0, 0, g.width, g.height);
    const hex = y0 => "#" + bgAvg(z.getImageData(0, y0, g.width, 2).data).map(q => q.toString(16).padStart(2, "0")).join(""); BGX.haut = hex(0); BGX.bas = hex(g.height - 2); g.className = "bgf"; host.append(g); } catch { BGX.haut = BGX.bas = null; }
}
/* À chaque page : nette ou en lueur ; la barre d'état et le bas suivent, la vidéo ne tourne que si on la voit */
function bgPage(){ const on = document.body.classList.contains("bg-on"), net = on && bgNet(); if (bgPage.k === net + "|" + on + BGX.id) return; bgPage.k = net + "|" + on + BGX.id; document.body.classList.toggle("bg-net", net); if (!on) return; bgTop(); bgFoot(); bgVidPlay(); }
/* La couleur réelle du haut de la scène, pour la barre d'état ; celle du bas, pour le fond de la page */
function bgTop(){ if (typeof fkFond === "function" && fkFond.on) return; if (!document.body.classList.contains("bg-net") && BGX.haut) return setTop(BGX.haut); try { const a = bgAvg(bgPix(0, .015) || []); if (a && typeof setTop === "function") setTop("#" + a.map(v => v.toString(16).padStart(2, "0")).join("")); } catch {} }
function bgFoot(){ if (!document.body.classList.contains("bg-net") && BGX.bas) { document.documentElement.style.backgroundColor = BGX.bas; return; } try { const a = bgAvg(bgPix(.98, .02) || []); if (a) document.documentElement.style.backgroundColor = `rgb(${a.join(",")})`; } catch {} }
function bgLoop(now){
  if (!BGX.run) return; BGX.raf = requestAnimationFrame(bgLoop);
  /* 2.88 : rien à dessiner quand un plein écran opaque (arbre ou plan) couvre le fond. */
  if (document.hidden || BGX.hold) { BGX.last = now; return; }
  /* Illustration fixe : rien à redessiner. On rafraîchit seulement les couleurs du haut et du bas. */
  if (BGX.id !== "image") { if (BGX.img && now - (BGX.footAt || 0) > 12000) { BGX.footAt = now; bgFoot(); bgBand(); bgTop(); } return; }
  const el = now - BGX.last; if (el < 32) return; const dt = Math.min(.08, el / 1000) * BGX.slow; BGX.last = now; BGX.t += dt;
  if (calmBg()) { if (!BGX.drawnStill && BGX.img) { bgFrame(BGX.t); BGX.drawnStill = true; bgFoot(); bgBand(); bgTop(); } return; }
  bgFrame(BGX.t);
  /* Les relevés de pixels (coûteux sur Safari) sont espacés : la couleur du bas change lentement. */
  if (now - (BGX.footAt || 0) > 12000) { BGX.footAt = now; bgFoot(); bgBand(); bgTop(); }
}
const calmBg = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/* Pendant une séance de salle : le fond s'efface un peu. */
function bgFocus(on){ BGX.slow = on ? .3 : 1; document.body.classList.toggle("bg-focus", !!on); }
/* Vignettes du choix du fond : l'illustration de chaque scène, recopiée dans sa vignette. */
function bgThumb(cv, id){ if (!BGS[id]) return; const src = BGS[id].img; if (!src || cv.dataset.done) return; cv.dataset.done = 1;
  bgImg(src).then(im => { const x = cv.getContext("2d"), k = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; x.imageSmoothingQuality = "high"; x.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h); }).catch(() => { delete cv.dataset.done; }); }
function bgThumbs(root){ cancelAnimationFrame(bgThumbs.raf); const tick = () => { if (!root.isConnected) return; root.querySelectorAll("canvas[data-thumb]").forEach(cv => { try { bgThumb(cv, cv.dataset.thumb); } catch {} }); }; tick(); }
/* ---------- Profil › Fond d'écran (3.0) ----------
   Tous au même format, ton image comprise. Les réglages ne viennent qu'avec un fond ; le code et le reste sont dans « Plus ». */
function renderFond(){
  const bp = bgPrefs(), on = document.body.classList.contains("bg-on"), im = bp.id === "image", priv = Object.values(BGS).some(v => v.priv);
  const tile = (id, n, x) => `<button class="bgt" data-act="bg-set" data-v="${id}" aria-pressed="${bp.id === id}">${x}<b>${esc(n)}</b></button>`;
  const rg = (l, a, v, L) => `<div class="field"><label>${l}</label>${seg(a, v, L)}</div>`;
  view().innerHTML = backTo("profil", "Profil") + H("Fond d'écran") + `
    <div class="bgg">${tile("oeuvres", "Les affiches", aniOn() ? (c => `<span class="ps-i" style="background:${c.o}">${c.f.a ? aniIm(c.f.a) : ""}${c.f.b ? aniIm(c.f.b) : ""}</span>`)(ANI.m.plans[aniPg("tapis")]) : `<span class="bgt-none"></span>`)}${tile("aucun", "Uni", `<span class="bgt-none"></span>`)}${Object.entries(BGS).map(([k, v]) => tile(k, v.n, `<canvas data-thumb="${k}" width="360" height="640"></canvas>`)).join("")}${bp.img ? tile("image", "Ton image", `<img src="${bp.img}" alt="">`) : ""}</div>
    <input type="file" id="bgIn" accept="image/*" hidden>
    <div class="bg-b">${on ? `<button class="btn block cta" data-act="peek">Voir le fond en entier</button>` : ""}<button class="btn block sec" data-act="bg-img">${bp.img ? "Changer d'image" : "Prendre une de tes images"}</button></div>
    ${on ? `<section class="sec"><h2>Réglages</h2><div class="card pf-card">${rg("Les cartes posées dessus", "bg-veil", bp.veil || "moyen", [["leger","Transparentes"],["moyen","Entre deux"],["fort","Opaques"]])}${rg("La place qu'il garde en haut des onglets", "bg-vit", bp.vit || "grande", [["grande","Grande"],["moyenne","Moyenne"],["aucune","Aucune"]])}${im ? rg("Son mouvement", "bg-motion", bp.motion || "lent", [["lent","Lent"],["parallaxe","Il suit le téléphone"],["fixe","Fixe"]]) : ""}</div></section>` : ""}
    ${bp.id === "oeuvres" && aniOn() && plPeutPencher() ? `<div class="list pf-l" style="margin-top:22px">${pfTgl("gyro", "Pencher le téléphone fait bouger l'affiche", /iPhone|iPad/.test(navigator.userAgent) ? "L'iPhone te redemandera la permission à chaque ouverture de Tako." : "La scène tourne avec ta main, le visage reste au centre.", !!P().gyro)}</div>` : ""}
    <details class="fk-plus" style="margin-top:22px"${state.fkPlus === "fond" ? " open" : ""}><summary>Plus</summary><div class="fk-pl">
      ${priv ? "" : `<div class="field"><label for="bg-code">Un lien ou un code pour d'autres fonds</label><input class="input" id="bg-code" placeholder="https://…#fonds=…" autocomplete="off" autocapitalize="off" spellcheck="false"></div><button class="btn block sec" data-act="bg-priv">Débloquer</button>`}
      <p class="small">Illustrations de Pixabay. Le moine bouge : une vidéo muette, en boucle, qui reste immobile en économie d'énergie. Un fond choisi marche ensuite sans réseau, et ton image ne quitte pas ${ICI()}.</p></div></details>`;
  requestAnimationFrame(() => { bgThumbs(view()); });
}
async function bgPickImage(file){
  const url = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(file); });
  const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
  const k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .82);
}
async function bgTilt(){ try { if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== "granted") return false; } addEventListener("deviceorientation", e => { BGX.tilt = {x:clamp((e.gamma || 0) / 30, -1, 1), y:clamp(((e.beta || 45) - 45) / 30, -1, 1)}; }); return true; } catch { return false; } }
