/* Tako · pages/dojo/lecteur.js
   La vidéo d'une fiche : boucle, vitesse, barre, plein écran. */
"use strict";
/* Extrait : du début de la fiche au début de la suivante, sauf réglage à la main */
function vsBounds(v, i){ const c = v.ch[i], o = (P().vseg || {})[fkey(v, i)], e = Math.min(v.ch[i + 1]?.t ?? v.dur, vPart(v, c.t)?.e ?? Infinity); /* 3.1 : jamais au-delà de sa vidéo */ return [o?.[0] ?? c.t, o?.[1] ?? e]; }
/* Les vitesses, de la plus lente à la plus rapide : on choisit celle qu'on veut d'un toucher (avant, il fallait en passer jusqu'à cinq) */
const VS_RATES = [.25, .5, .75, 1, 1.25, 1.5, 2], vsX = r => String(r).replace(".", ",") + "×";
const VS = {z:{k:1, x:0, y:0}, kind:null, vd:null, vid:null, key:null, s:0, e:0, loop:true, full:false, loops:0, land:false, mir:false};
/* Petite fenêtre (image dans l'image) : seulement pour une vidéo du téléphone ; YouTube l'interdit dans un lecteur intégré */
const vsPipOk = vd => !!vd && vd.tagName === "VIDEO" && (typeof vd.webkitSupportsPresentationMode === "function" ? vd.webkitSupportsPresentationMode("picture-in-picture") : !!document.pictureInPictureEnabled);
/* 2.135 : « Devine la suite » (devine.js) se sert du même lecteur : dv est le moment en cours */
const vsRoute = () => { if (state.sub === "devine") { const z = dvNow(); return z ? {v:vidOf(z.vid), i:z.i, dv:z} : null; }
  const m = state.tab === "ecole" && /^fiche:([^:]+):(\d+)$/.exec(state.sub || ""); return m ? {v:vidOf(m[1]), i:+m[2]} : null; };
function vsClose(){ vsNextHide(); vsMetaOff(); const el = document.getElementById("vstudy"); if (el) { el.querySelector("video")?.pause(); el.remove(); try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {} /* 4.14 : sinon, le prochain petit son de l'app coupait la musique */ } VS.vd = null; VS.key = null; VS.dv = false; VS.land = false; VS.forceP = false; document.body.classList.remove("studying", "vs-solo", "vs-wide", "vs-mini"); VS.big = false;
  /* la hauteur du lecteur ne doit pas rester écrite : la barre de la fiche et le retour flottant s'y appuieraient pour rien */
  document.documentElement.style.removeProperty("--vs-h"); nOrient(); }
async function vStudySync(){
  const r = vsRoute(); if (!r || !r.v) return vsClose();
  /* 2.136 : la place de la vidéo est réservée tout de suite (sa hauteur de la dernière fois) : le texte ne saute plus quand le lecteur arrive */
  if ((vInfo[r.v.id] || r.v.yt) && !document.getElementById("vstudy")) { document.body.classList.add("studying"); document.documentElement.style.setProperty("--vs-h", (vsPad.h?.[innerWidth] || Math.round(innerWidth * 9 / 16) + 62) + "px"); }
  const blob = await vBlob(r.v.id), r2 = vsRoute(); if (!r2 || r2.v !== r.v || r2.i !== r.i) return;
  /* Le fichier sur le téléphone passe en premier (hors ligne, images) ; sinon, un cours YouTube se lit dans le lecteur officiel. */
  const kind = blob ? "file" : r.v.yt ? "yt" : null;
  if (!kind) return vsClose();
  let el = document.getElementById("vstudy");
  if (!el || VS.vid !== r.v.id || VS.kind !== kind) {
    vsClose(); el = document.createElement("div"); el.id = "vstudy"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "Vidéo"); el.className = "vstudy" + (kind === "yt" ? " is-yt" : "");
    const media = kind === "file" ? `<div class="vs-z"><video src="${(vPlayer.urls ||= {})[r.v.id] ||= URL.createObjectURL(blob)}" playsinline preload="auto"></video></div>` : `<div class="vs-z"><div class="vs-yt"><div id="vs-ytp"></div></div></div>`;
    /* 2.49 : façon YouTube. Les commandes sont sur la vidéo (un toucher les montre ou les cache), le bouton plein écran
       met en paysage, et les réglages de l'extrait sont dessous (ou sur la vidéo en paysage). */
    /* 2.129 : le mode ambiance (YouTube) : derrière l'image, ses couleurs très floues remplissent les bandes noires */
    const amb = kind === "file" ? `<canvas class="vs-amb" width="32" height="18" aria-hidden="true"></canvas>` : `<div class="vs-amb" aria-hidden="true" style="background-image:url(${vThumb(r.v, r.v.ch[r.i].t)})"></div>`;
    el.innerHTML = `<div class="vs-media">${amb}${media}<div class="vs-tap" aria-hidden="true"><span class="vs-bub l">${I_RW}<b>5 s</b></span><span class="vs-bub r">${I_FW}<b>5 s</b></span></div><span class="vs-wait" aria-hidden="true"></span><p class="vs-capt" aria-live="polite"></p><span class="vs-swp" aria-hidden="true"></span>
        <div class="vs-ov"><div class="vs-top"><span class="vs-ti"><span class="vs-seg"></span><span class="vs-l2"></span></span><button class="vs-o vs-zm" data-act="vs-zoom" aria-label="Revenir à l'image entière"></button><button class="vs-o vs-big" data-act="vs-big" aria-label="Agrandir la vidéo">${I_FS}<span>Agrandir</span></button><button class="vs-o vs-side" data-act="vs-side" aria-pressed="true" aria-label="Afficher ou masquer la fiche à côté de la vidéo">${I.fiche}<span>Fiche</span></button></div>
          <div class="vs-mid"><button class="vs-o vs-fr p" data-act="vs-fr" data-v="-1" aria-label="Image précédente">${I_FPREV}</button><button class="vs-o vs-sk" data-act="vs-step" data-v="-1" aria-label="Étape précédente">${I_EPREV}</button><button class="vs-o vs-pp" data-act="vs-play" aria-label="Lecture">${I.play}</button><button class="vs-o vs-sk" data-act="vs-step" data-v="1" aria-label="Étape suivante">${I_ENEXT}</button><button class="vs-o vs-fr n" data-act="vs-fr" data-v="1" aria-label="Image suivante">${I_FNEXT}</button></div>
          <div class="vs-bot"><span class="vs-tm"><span class="vs-t">0:00</span><span class="vs-dur"></span><span class="vs-ch"></span></span><button class="vs-o vs-rs" data-act="vs-restart" aria-label="Recommencer l'extrait">${I_REPLAY}</button><button class="vs-o vs-rot" data-act="vs-rot" aria-label="Plein écran">${I_FS}</button></div></div>
        <div class="vs-scrub" role="slider" tabindex="0" aria-label="Position dans la vidéo"><div class="vs-track"><i class="vs-fill"></i><b class="vs-an a"></b><b class="vs-an z"></b><span class="vs-kw"><b class="vs-knob"></b></span><span class="vs-tip" aria-hidden="true"></span></div></div><span class="vs-slow" aria-hidden="true"></span><span class="vs-say" aria-hidden="true"></span></div>
      <div class="vs-acts"><button data-act="vs-loop" aria-pressed="true"><span>Boucle</span></button><button class="vs-et" data-act="vs-etape" aria-pressed="false" aria-label="Boucler l'étape en cours"><span>Étape</span></button><button data-act="vs-rate" aria-label="Vitesse"><b class="vs-rt">1×</b></button><button data-act="vs-full" aria-pressed="false"><span>Entière</span></button><button data-act="vs-mir" aria-pressed="false" aria-label="Miroir : inverser gauche et droite"><span>Miroir</span></button>${kind === "file" ? `<button class="vs-pip" data-act="vs-pip" aria-label="Petite fenêtre"><span>Fenêtre</span></button>` : ""}<button data-act="vs-adj"><span>Ajuster</span></button>
        <div class="vs-spds" role="group" aria-label="Vitesse">${VS_RATES.map(x => `<button data-act="vs-spd" data-v="${x}">${vsX(x)}</button>`).join("")}</div>
        <div class="vs-bornes" role="group" aria-label="Ajuster l'extrait"></div></div>`;
    document.body.appendChild(el); VS.vid = r.v.id; VS.kind = kind;
    /* 2.127 : le lecteur arrive en fondu, et l'image n'apparaît qu'une fois prête (plus d'écran noir qui clignote) */
    if (!calm()) { el.classList.add("vs-in"); setTimeout(() => el.classList.remove("vs-in"), 500); }
    vsScrubBind(el.querySelector(".vs-scrub")); vsTapBind(el.querySelector(".vs-tap")); vsSwipeBind(el); VS.pz = null; vsZoomPose(1);
    if (kind === "file") { VS.vd = el.querySelector("video"); { const vd0 = VS.vd, rd = () => { el.classList.add("ready"); vsAmb(); }; vd0.addEventListener("seeked", vsAmb); if (vd0.readyState >= 2) rd(); else { vd0.addEventListener("loadeddata", rd, {once:true}); setTimeout(rd, 1500); } }
      VS.vd.addEventListener("error", () => toast("Cette vidéo ne se lit pas sur l'iPhone : exporte-la en MP4 (H.264)."), {once:true}); }
    else { VS.vd = ytPlayer(el.querySelector("#vs-ytp"), r.v, {t:r.v.ch[r.i].t}); el.classList.add("amb"); }
    try { const sr = +localStorage.getItem("kuzushi.vsrate"); if (VS_RATES.includes(sr)) VS.vd.playbackRate = sr; } catch {}
    VS.vd.addEventListener("play", vsUi); VS.vd.addEventListener("pause", vsUi); VS.vd.addEventListener("play", vsNextHide); VS.vd.addEventListener("play", dvPlay);
    /* 2.128 : une image qui se fait attendre (chargement, recherche lente) l'annonce par un anneau, au lieu d'une image figée sans explication */
    { const vd0 = VS.vd, w = () => { clearTimeout(vsWait.t); vsWait.t = setTimeout(() => { if (!VS.drag && VS.vd === vd0) el.classList.add("wait"); }, 400); };
      vd0.addEventListener("waiting", w); vd0.addEventListener("seeking", () => { if (!VS.drag) w(); });
      ["playing", "seeked", "canplay", "pause"].forEach(e => vd0.addEventListener(e, vsWait)); }
    vsFrBind(el);
    /* Le son sort même iPhone en mode silencieux (lecture vidéo) : réglage du navigateur quand il existe ; l'app iPhone le fait en natif */
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
    /* App iPhone trop ancienne : pas de son en mode silencieux ni de paysage, on le dit une fois */
    if (nShellOld() && !vStudySync.warned) { vStudySync.warned = true; setTimeout(() => toast("Son en mode silencieux : il faut la nouvelle version de l'app iPhone. Le bouton « Paysage » marche déjà.", "Comment", () => annonce("app-a-jour"), 9000), 600); }
    if (!vsPipOk(VS.vd)) el.querySelector(".vs-pip")?.remove();
    el.classList.toggle("mir", VS.mir);
    requestAnimationFrame(vsTick);
  }
  document.body.classList.add("studying"); document.body.classList.toggle("vs-solo", vsSolo());
  nOrient();
  const dv = r.dv && dvNow(), k = dv ? dvKey() : fkey(r.v, r.i);
  /* rien ne doit donner la réponse avant l'heure : ni le nom de l'étape, ni ses repères */
  VS.dv = !!dv; if (dv) { VS.full = false; el.querySelectorAll(".vs-capt,.vs-ch").forEach(x => { x.textContent = ""; }); } dvPeint();
  if (VS.key !== k) { const [s, e] = dv ? dvSeg(dv) : vsBounds(r.v, r.i); vsNextHide(); VS.adj = null; el.classList.remove("adj"); Object.assign(VS, {key:k, s, e, loops:0, sl:null, arm:false}); if (!VS.zf) vsZoomPose(1); vsSeek(s, true); vsMeta(r.v, r.i);
    if (r.v.vids && kind === "yt") { const am = el.querySelector(".vs-amb"); if (am) am.style.backgroundImage = `url(${vThumb(r.v, s)})`; } }
  vsUi(); vsTicks(); vsMiniBind(); vsMiniSync(); vsPad();
}

/* La page démarre sous le lecteur, quelle que soit sa hauteur (largeur de l'écran, barre d'état) */
function vsPad(){ const el = document.getElementById("vstudy"); if (!el || document.body.classList.contains("vs-mini")) return;
  /* mesurée sans animation : en plein rétrécissement ou agrandissement, la hauteur lue serait fausse */
  el.classList.add("vs-now"); const h = el.offsetHeight; if (!document.body.classList.contains("vs-wide")) (vsPad.h ||= {})[innerWidth] = h; document.documentElement.style.setProperty("--vs-h", h + "px"); el.classList.remove("vs-now"); }
/* 2.121 : lire une fiche longtemps. Quand on descend dans le texte, la vidéo se réduit (sans la rangée de réglages) et laisse
   la place à la lecture ; elle reprend sa taille en remontant en haut, ou d'un toucher sur « Agrandir ». */
function vsMiniSync(){
  const sc = document.getElementById("scroller"), b = document.body; if (!sc) return;
  const was = b.classList.contains("vs-mini"), on = b.classList.contains("studying") && !vsWide() && !VS.big && (sc.scrollTop > 140 || was && sc.scrollTop > 90);
  if (sc.scrollTop < 40) VS.big = false;
  if (was !== on) { b.classList.toggle("vs-mini", on); clearTimeout(vsMiniSync.t); vsMiniSync.t = setTimeout(vsAmb, 340); }
}
function vsMiniBind(){ const sc = document.getElementById("scroller"); if (!sc || vsMiniBind.done) return; vsMiniBind.done = 1;
  sc.addEventListener("scroll", () => { if (vsMiniBind.f) return; vsMiniBind.f = requestAnimationFrame(() => { vsMiniBind.f = 0; vsMiniSync(); }); }, {passive:true}); }
ecoute(window, "resize", vsPad);
function vsSeek(t, play){
  const vd = VS.vd; if (!vd) return;
  const go_ = () => { vd._pend = null; try { vd.currentTime = Math.max(0, t); } catch {} if (play) vd.play().catch(() => {}); vsUi(); };
  if (vd.readyState >= 1) go_(); else vd.addEventListener("loadedmetadata", go_, {once:true});
}
function vsToggle(){ const vd = VS.vd; if (!vd) return; if (vd.paused) { if (!VS.full && (vd.currentTime >= VS.e - .06 || vd.currentTime < VS.s - .3)) vd.currentTime = VS.s; vd.play().catch(() => {}); } else vd.pause(); }
/* 2.128 : une seule recherche d'image à la fois. Pendant qu'une image se cherche, la position suivante attend et seule la
   dernière part : le lecteur ne s'engorge plus quand on glisse sur la barre ou qu'on avance image par image. */
function vsSeekTo(t){ const vd = VS.vd; if (!vd) return; if (VS.kind === "file") vdSeek(vd, t); else try { vd.currentTime = t; } catch {} }
/* la position à montrer : celle du doigt, sinon celle qui se cherche, sinon celle de la vidéo */
const vsNow = () => VS.drag ? VS.dragT : VS.vd?._pend ?? VS.vd?.currentTime ?? 0;
function vsWait(){ clearTimeout(vsWait.t); document.getElementById("vstudy")?.classList.remove("wait"); }
/* 2.129 : le mode ambiance de YouTube. Les bandes noires autour de l'image (vidéo réduite, plein écran, vidéo filmée en hauteur)
   prennent ses couleurs, très floues : une vignette de 32 × 18 points, redessinée 4 fois par seconde en lecture, et seulement s'il y a des bandes. */
function vsAmb(){
  const el = document.getElementById("vstudy"), cv = el?.querySelector("canvas.vs-amb"), vd = VS.vd; if (!cv || !vd || vd.readyState < 2 || !vd.videoWidth) return;
  const W = vd.clientWidth, H = vd.clientHeight, bars = !!(W && H) && Math.abs(W / H - vd.videoWidth / vd.videoHeight) > .03;
  el.classList.toggle("amb", bars); if (!bars) return;
  try { cv.getContext("2d").drawImage(vd, 0, 0, 32, 18); } catch {}
}
/* 2.129 : comme l'enchaînement automatique de YouTube. Boucle coupée, la fin de l'extrait propose la fiche suivante et
   y passe au bout de 5 s (Annuler la garde). On regarde ainsi tout un cours, fiche après fiche, sans toucher le téléphone. */
function vsNextOffer(){
  const r = vsRoute(), el = document.getElementById("vstudy"), j = r ? r.i + 1 : -1;
  if (!r?.v || !el || VS.full || VS.sl != null || j >= r.v.ch.length || VS.nxNo === VS.key || el.querySelector(".vs-next")) return;
  const d = document.createElement("div"); d.className = "vs-next";
  d.innerHTML = `<button class="vs-nx-go" data-act="vs-next-go" aria-label="Fiche suivante maintenant"><svg class="vs-nx-r" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/></svg>${I.play}</button>
    <div class="vs-nx-t"><small>Fiche suivante</small><b>${esc(r.v.ch[j].n)}</b><button class="vs-nx-no" data-act="vs-next-no">Annuler</button></div>`;
  el.querySelector(".vs-media").appendChild(d); VS.nx = {id:r.v.id, j};
  clearTimeout(vsNextOffer.t); vsNextOffer.t = setTimeout(vsNextGo, 5000);
}
function vsNextGo(){ const n = VS.nx; vsNextHide(); const r = vsRoute(); if (n && r?.v?.id === n.id && r.i === n.j - 1) go("ecole", `fiche:${n.id}:${n.j}`); }
function vsNextHide(){ clearTimeout(vsNextOffer.t); VS.nx = null; document.querySelector("#vstudy .vs-next")?.remove(); }
/* 2.129 : l'écran verrouillé, le centre de contrôle, les AirPods et les touches multimédia du clavier : le titre de la fiche
   et du cours, lecture et pause, 5 s en arrière ou en avant, fiche précédente ou suivante */
const VS_MS = ["play", "pause", "seekbackward", "seekforward", "previoustrack", "nexttrack", "seekto"];
function vsMeta(v, i){
  const ms = navigator.mediaSession; if (!ms) return;
  try { if (window.MediaMetadata) { const art = vThumb(v, v.ch[i].t); ms.metadata = new MediaMetadata({title:v.ch[i].n, artist:v.a || "Tako", album:v.n, ...(art ? {artwork:[{src:art, sizes:"320x180", type:"image/jpeg"}]} : {})}); } } catch {}
  if (vsMeta.on) return; vsMeta.on = true;
  const fiche = d => { if (VS.dv) { if (d > 0) dvAct("dv-go"); return; } const r = vsRoute(), j = r ? r.i + d : -1; if (r?.v && j >= 0 && j < r.v.ch.length) go("ecole", `fiche:${r.v.id}:${j}`); };
  const H = {play:() => VS.vd?.play().catch(() => {}), pause:() => VS.vd?.pause(), seekbackward:() => vsJump(-5, -1), seekforward:() => vsJump(5, 1),
    previoustrack:() => fiche(-1), nexttrack:() => fiche(1), seekto:d => { if (VS.vd && Number.isFinite(d?.seekTime)) vsSeekTo(d.seekTime); }};
  VS_MS.forEach(a => { try { ms.setActionHandler(a, H[a]); } catch {} });
}
function vsMetaOff(){ const ms = navigator.mediaSession; if (!ms || !vsMeta.on) return; vsMeta.on = false; VS_MS.forEach(a => { try { ms.setActionHandler(a, null); } catch {} }); try { ms.metadata = null; } catch {} }
/* La fin de l'extrait est surveillée à chaque image affichée : timeupdate ne passe que 4 fois par seconde, la boucle déborderait.
   2.128 : à l'arrêt, rien ne se redessine tant que rien ne bouge (des heures d'étude sans chauffer le téléphone). */
function vsTick(){
  const vd = VS.vd; if (!vd || !vd.isConnected) return;
  /* YouTube donne encore l'ancienne position juste après une recherche : la coupe attend d'avoir vu l'élan */
  if (VS.dv && !VS.arm && !vd.paused && vd.currentTime >= VS.s - 1.5 && vd.currentTime < VS.e - .3) VS.arm = true;
  if (!VS.drag && !vd.paused && !VS.full && vd.currentTime >= VS.e - .04 && (!VS.dv || VS.arm)) { if (VS.dv && state.dv?.ph !== "a") dvCut(); /* YouTube met un instant à s'arrêter : à la coupe, on ne relance rien */ else if (VS.loop || VS.dv) { vd.currentTime = VS.s; VS.loops++; vsDip(); vsCapt(); } else { vd.pause(); vd.currentTime = VS.e - .05; vsNextOffer(); } }
  if (VS.kind === "file" && !vd.paused) { const now = performance.now(); if (now - (VS.ambAt || 0) > 250) { VS.ambAt = now; vsAmb(); } }
  const t = vsNow(); if (!vd.paused || VS.drag || t !== VS.lastT) { VS.lastT = t; vsDraw(); }
  requestAnimationFrame(vsTick);
}
function vsDip(){ const el = document.getElementById("vstudy"); if (!el || calm()) return; el.classList.remove("dip"); void el.offsetWidth; el.classList.add("dip"); clearTimeout(vsDip.t); vsDip.t = setTimeout(() => el.classList.remove("dip"), 400); }
/* La barre : l'extrait (ou la vidéo entière en mode « Entière »), avec un curseur qu'on fait glisser au doigt */
/* 3.1 : dans un cours en plusieurs vidéos, « Entière » est la vidéo ouverte, pas tout le cours */
const vsPart = () => { const v = VS.vid && vidOf(VS.vid); return v?.vids ? vPart(v, VS.full ? VS.vd?.currentTime || 0 : VS.s) : null; };
const vsRange = () => { if (VS.adj) return VS.adj.w; if (!VS.full) return [VS.s, VS.e]; const p = vsPart(); return p ? [p.d, p.e] : [0, VS.vd?.duration || VS.e]; };
/* le temps écrit : celui de la vidéo ouverte */
const vsMm = t => mmss(Math.floor(t - (vsPart()?.d || 0)));
/* 6.2 : en lecture, la barre avance par demi-point (et pas soixante fois par seconde), et pas du tout quand on ne la voit pas :
   chaque image redessinait tout le lecteur, pour rien */
function vsDraw(){
  const el = document.getElementById("vstudy"), vd = VS.vd; if (!el || !vd) return;
  const [a, b] = vsRange(), t = vsNow(), f = clamp((t - a) / Math.max(.1, b - a), 0, 1), q = VS.drag ? f : Math.round(f * 800) / 800;
  if (!VS.wide || VS.drag || el.classList.contains("ui")) {
    if (el._f !== q) { el._f = q; (el._fi ||= el.querySelector(".vs-fill")).style.transform = `scaleX(${q})`; (el._kw ||= el.querySelector(".vs-kw")).style.transform = `translateX(${q * 100}%)`; }
    const tx = vsMm(t); if (el._t !== tx) { el._t = tx; el.querySelector(".vs-t").textContent = tx; el.querySelector(".vs-scrub")?.setAttribute("aria-valuetext", tx); } }
  fkStepSync(t);
  if (VS.drag && VS.drag !== "img") vsTipDraw(el, t, f);
}
/* 6.2 : la légende de l'étape (en plein écran) se montre quand l'étape change ou recommence, le temps de la lire, puis laisse
   voir les pieds : elle restait posée sur le bas de l'image */
function vsCapt(){ const cp = document.querySelector("#vstudy .vs-capt"); if (!cp?.textContent) return; cp.style.animationDuration = clamp(2.4 + cp.textContent.length * .055, 3, 8) + "s"; cp.classList.remove("vu"); void cp.offsetWidth; cp.classList.add("vu"); }
/* 2.128 : la bulle au-dessus du doigt. Le temps (au dixième en mode précis), l'étape où l'on tombe, et elle reste dans l'écran. */
const VS_FIN = {.5:"½", .25:"¼", .1:"⅒"};
function vsTipDraw(el, t, f){
  const tp = el.querySelector(".vs-tip"); if (!tp) return;
  const r = vsRoute(), S = r?.v && !r.dv ? drSteps(r.v.ch[r.i]) : [], st = FK.step >= 0 ? S[FK.step] : null, fine = VS.fine || 1;
  const tm = fine < 1 ? `${vsMm(t)},${Math.floor(t * 10) % 10}` : vsMm(t);
  const sub = fine < 1 ? `Précis ×${VS_FIN[fine]}` : VS.tipHint && performance.now() - VS.dragAt < 1800 ? "Monte le doigt : plus précis" : st ? `${FK.step + 1}. ${st[0]}` : "";
  const h = `<b>${tm}</b>${sub ? `<small>${esc(sub)}</small>` : ""}`;
  if (tp._h !== h) { tp._h = h; tp.innerHTML = h; tp._w = tp.offsetWidth; }
  const W = VS.trW || 0, w = tp._w || 0; if (!W) return;
  tp.style.left = clamp(f * W, w / 2 + 4, Math.max(w / 2 + 4, W - w / 2 - 4)) + "px";
}
/* En paysage : la vidéo seule, ou la fiche à côté */
/* 2.130 : le plein écran montre la vidéo seule, comme YouTube. « Fiche » l'affiche à côté, le temps de ce plein écran. */
const vsSolo = () => !VS.side;
/* En lecture, les commandes se cachent 3 s après le dernier geste ; à l'arrêt, d'un toucher : on veut voir les prises, pas les boutons */
function vsShowUi(){ const el = document.getElementById("vstudy"); if (!el) return; if (!el.classList.contains("ui")) { el.classList.add("ui"); vsDraw(); } clearTimeout(vsShowUi.t);
  vsShowUi.t = setTimeout(() => { if (VS.vd && !VS.vd.paused && !VS.drag && !VS.adj) vsHideUi(); }, 3000); }
function vsHideUi(){ if (!VS.adj) document.getElementById("vstudy")?.classList.remove("ui"); }
function vsJump(d, sd, n = 1){
  const vd = VS.vd; if (!vd) return; const [a, b] = vsRange();
  vsSeekTo(clamp((vd._pend ?? vd.currentTime) + d, a, Math.max(a, b - .05)));
  const el = document.getElementById("vstudy"), bub = el?.querySelector(`.vs-bub.${sd < 0 ? "l" : "r"}`);
  if (bub) { const tx = bub.querySelector("b"); if (tx) tx.textContent = `${Math.abs(d) * n} s`; bub.classList.remove("on"); void bub.offsetWidth; bub.classList.add("on"); }
  vsDraw();
}
/* 6.2 : comme les chapitres de YouTube. D'une étape à l'autre ; avant la première, le début, puis la fiche d'avant ; après la dernière,
   la fiche d'après. Quand une étape tourne en boucle, c'est la boucle qui passe à la suivante. */
function vsStep(d){
  const r = vsRoute(), vd = VS.vd; if (!r?.v || !vd || r.dv) return; if (VS.adj) vsAdj(false); const S = drSteps(r.v.ch[r.i]);
  if (VS.sl != null && S[VS.sl + d]) return fkStepLoop(VS.sl + d);
  const fiche = () => { const j = r.i + d; if (j >= 0 && j < r.v.ch.length) go("ecole", `fiche:${r.v.id}:${j}`); else toast(d > 0 ? "Dernière fiche du cours." : "Première fiche du cours."); };
  if (VS.sl != null) return fiche();
  const [a, b] = vsRange(), t = vsNow(), T = [a, ...S.map(x => +x[1] - .2).filter(x => x > a + .3 && x < b - .3).sort((x, y) => x - y)];
  const n = d > 0 ? T.find(x => x > t + .15) : T.filter(x => x < t - 1.2).pop();
  if (n == null) { if (d > 0 || t - a < 1.2) return fiche(); return vsSeekTo(a); }
  FK.holdT = null; vsSeekTo(n); vsDraw(); vsShowUi();
}
/* Grand format : téléphone tenu en paysage, ou paysage dessiné par l'app */
/* 6.3.1 : dans l'app installée, iOS compte 100vh sur tout l'écran (852), barre d'état comprise, alors que la page n'en a que 793 : tournée, elle
   dépassait de 59 points, et le bouton pour sortir du plein écran avec. La vraie hauteur est donc mesurée (--eh). */
function vsHaut(){ const h = Math.min(innerHeight, document.documentElement.clientHeight || innerHeight); if (vsHaut.h !== h) { vsHaut.h = h; document.documentElement.style.setProperty("--eh", h + "px"); } }
function vsWide(){ vsHaut(); const b = document.body, w = b.classList.contains("studying") && (b.classList.contains("vs-fake") || matchMedia("(orientation:landscape) and (max-height:560px)").matches);
  if (!w && VS.side) { VS.side = false; b.classList.add("vs-solo"); } b.classList.toggle("vs-wide", w);
  if (VS.wide !== w) { VS.wide = w; document.getElementById("vstudy")?.classList.remove("spd"); vsZoomPose(w && VS.zf ? vsZoomPlein() : 1);
    if (!w) document.querySelector("#vstudy .vs-say")?.classList.remove("on");
    if (w && !VS.dv && !VS.adj && VS.vd && hintOnce("vspay")) vsSay("Glisse de côté pour avancer, pince pour zoomer", 3600); }
  return w; }
ecoute(window, "resize", () => { vsWide(); if (VS.zf) vsZoomPose(VS.wide ? vsZoomPlein() : 1); vsUi(); });
/* Pencher le téléphone : le capteur de mouvement passe en paysage (même rotation verrouillée), et revient en portrait.
   iOS demande l'autorisation une fois, au premier toucher sur le lecteur. Sans autorisation, le bouton plein écran suffit. */
const VSM = {on:false, sign:0, st:"p", since:0};
function vsMotionAsk(){
  const D = window.DeviceMotionEvent; if (!D || VSM.asked) return; VSM.asked = true;
  let st = ""; try { st = localStorage.getItem("kuzushi.motion") || ""; } catch {}
  if (st === "non") return;
  if (typeof D.requestPermission === "function" && st !== "oui") D.requestPermission().then(r => { try { localStorage.setItem("kuzushi.motion", r === "granted" ? "oui" : "non"); } catch {} if (r === "granted") vsMotionOn(); }).catch(() => {});
  else vsMotionOn();
}
function vsMotionOn(){ if (VSM.on) return; VSM.on = true; addEventListener("devicemotion", vsMotion); }
function vsMotion(e){
  const g = e.accelerationIncludingGravity; if (!g || g.x == null || !document.body.classList.contains("studying")) return;
  const x = g.x, y = g.y, now = performance.now();
  /* Le signe dépend du système : on l'apprend quand le téléphone est tenu droit en portrait */
  if (Math.abs(y) > 7.5 && Math.abs(x) < 3) VSM.sign = Math.sign(y);
  if (!VSM.sign) return;
  const want = Math.abs(x) > 7 && Math.abs(y) < 4 ? (x * VSM.sign > 0 ? "l1" : "l2") : Math.abs(y) > 7 && Math.abs(x) < 4 ? "p" : VSM.st;
  if (want !== VSM.st) { VSM.st = want; VSM.since = now; return; }
  if (now - VSM.since < 450 || VSM.done === want) return; VSM.done = want;
  const portraitNow = innerWidth < innerHeight && !document.body.classList.contains("vs-fake");
  if (want !== "p") { if (!VS.land && portraitNow || VS.land && VS.landDir !== (want === "l1" ? 1 : -1)) { VS.land = true; VS.landBy = "tilt"; vsTourne(() => { VS.landDir = want === "l1" ? 1 : -1; nOrient(); }); vsUi(); } VSM.sawLand = true; }
  else { if (VS.land && (VS.landBy === "tilt" || VSM.sawLand)) { VS.land = false; VSM.sawLand = false; vsTourne(nOrient); vsUi(); } if (VS.forceP) { VS.forceP = false; nOrient(); } }
}
function vsUi(){
  const el = document.getElementById("vstudy"), vd = VS.vd; if (!el || !vd) return;
  el.classList.toggle("paused", !!vd.paused); el.classList.toggle("mir", VS.mir); 
  /* le passage à l'arrêt les montre, le départ les laisse 3 s */
  if (VS.pz !== vd.paused && !VS.drag) { VS.pz = vd.paused; if (vd.paused) { el.classList.add("ui"); clearTimeout(vsShowUi.t); } else if (el.classList.contains("ui")) vsShowUi(); }
  const wide = vsWide(), fs = el.querySelector(".vs-rot"); if (fs) { fs.innerHTML = VS.land || wide ? I_FSX : I_FS; fs.setAttribute("aria-label", VS.land || wide ? "Quitter le plein écran" : "Plein écran"); fs.dataset.on = VS.land ? "1" : ""; }
  el.querySelector('[data-act="vs-mir"]')?.setAttribute("aria-pressed", VS.mir);
  const pp = el.querySelector(".vs-pp"); pp.innerHTML = vd.paused ? I.play : I.pause; pp.setAttribute("aria-label", vd.paused ? "Lecture" : "Pause");
  el.querySelector('[data-act="vs-loop"]').setAttribute("aria-pressed", VS.loop);
  el.querySelector('[data-act="vs-full"]').setAttribute("aria-pressed", VS.full);
  el.querySelector('[data-act="vs-side"]')?.setAttribute("aria-pressed", !vsSolo());
  if (!VS.hold) { el.querySelector('.vs-rt').textContent = vsX(vd.playbackRate); el.querySelectorAll('[data-act="vs-spd"]').forEach(x => x.setAttribute("aria-pressed", +x.dataset.v === vd.playbackRate)); }
  { const r = vsRoute(), n = r?.v && !r.dv ? drSteps(r.v.ch[r.i]).length : 0, et = el.querySelector(".vs-et"); el.classList.toggle("has-st", n > 1); et.setAttribute("aria-pressed", VS.sl != null); }
  { const sg = VS.dv ? "Devine la suite" : VS.adj ? "Glisse les poignées" : VS.full ? "Vidéo entière" : VS.sl != null ? `Étape ${VS.sl + 1} en boucle` : `Extrait ${vsMm(VS.s)} à ${vsMm(VS.e)}`, rt = wide ? vsRoute() : null;
    /* 2.129 : en plein écran, la fiche n'est plus sous les yeux : son nom s'affiche en haut, comme le titre sur YouTube */
    el.querySelector(".vs-seg").textContent = !rt?.v || rt.dv ? sg : VS.full || VS.adj || VS.sl != null ? `${rt.v.ch[rt.i].n} · ${sg}` : rt.v.ch[rt.i].n; }
  document.querySelectorAll(".fk-stepl > li").forEach((li, n) => { const on = VS.sl === n; li.classList.toggle("loop", on); li.querySelector(".fk-sloop")?.setAttribute("aria-pressed", on); });
  const [ra, rb] = vsRange(); el.querySelector(".vs-dur").textContent = " / " + vsMm(rb);
  if (VS.adj) vsAdjPeint(el);
  vsDraw(); vsAmb();
}
function vsAct(a, v){
  const vd = VS.vd; if (!vd) return false; if (a.startsWith("vs-")) vsShowUi();
  if (a === "vs-big") { VS.big = true; document.body.classList.remove("vs-mini"); return true; }
  if (a === "vs-next-go") { vsNextGo(); return true; }
  if (a === "vs-next-no") { VS.nxNo = VS.key; vsNextHide(); return true; }
  if (a === "vs-play") vsToggle();
  else if (a === "vs-restart") vsSeek(vsRange()[0], true);
  else if (a === "vs-loop") { VS.loop = !VS.loop; vsNextHide(); }
  else if (a === "vs-full") { VS.full = !VS.full; setTimeout(vsTicks); if (!VS.full && (vd.currentTime < VS.s || vd.currentTime > VS.e)) vsSeek(VS.s, !vd.paused); }
  else if (a === "vs-rate") document.getElementById("vstudy").classList.toggle("spd");
  else if (a === "vs-spd") { vd.playbackRate = +v; document.getElementById("vstudy").classList.remove("spd"); try { localStorage.setItem("kuzushi.vsrate", String(+v)); } catch {} }
  else if (a === "vs-step") { vsStep(+v); return true; }
  else if (a === "vs-etape") fkStepLoop(VS.sl ?? Math.max(0, FK.step));
  else if (a === "vs-zoom") { VS.zf = false; vsZoomPose(1, 0, 0, true); }
  else if (a === "vs-mir") VS.mir = !VS.mir;
  else if (a === "vs-fr") { if (Date.now() - (VS.frEat || 0) < 400) return true; vsFrame(+v || 1); }
  else if (a === "vs-pip") { try { if (typeof vd.webkitSetPresentationMode === "function") vd.webkitSetPresentationMode(vd.webkitPresentationMode === "picture-in-picture" ? "inline" : "picture-in-picture"); else if (document.pictureInPictureElement) document.exitPictureInPicture(); else vd.requestPictureInPicture().catch(() => toast("La petite fenêtre n'est pas possible ici.")); } catch { toast("La petite fenêtre n'est pas possible ici."); } }
  else if (a === "vs-rot") vsTourne(() => { const B_ = document.body, wide = B_.classList.contains("vs-wide"); vsMotionAsk(); VSM.sawLand = false;
    /* Plein écran = paysage. Le quitter alors que le téléphone est tenu en paysage (app 1.3) remet le portrait jusqu'à ce qu'on le redresse, comme YouTube */
    if (VS.land || wide) { VS.land = false; VS.forceP = wide && !B_.classList.contains("vs-fake") && B_.classList.contains("can-rotate"); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); VS.fsPc = false; }
    else { VS.land = true; VS.landBy = "btn"; VS.landDir ||= 1; VS.forceP = false;
      /* 2.129 : sur PC, le plein écran prend tout l'écran (comme la touche F de YouTube), pas seulement la fenêtre */
      if (PC() && document.fullscreenEnabled && !document.fullscreenElement) { VS.fsPc = true; document.documentElement.requestFullscreen?.().catch(() => { VS.fsPc = false; }); } }
    nOrient(); });
  else if (a === "vs-side") { VS.side = !VS.side; document.body.classList.toggle("vs-solo", vsSolo()); }
  else return false;
  vsUi(); return true;
}
ecoute(document, "fullscreenchange", () => { if (document.fullscreenElement || !VS.fsPc) return; VS.fsPc = false; if (VS.land) { VS.land = false; nOrient(); vsUi(); } });
/* 2.126 : les étapes de la fiche marquées sur la barre de lecture */
function vsTicks(){
  const el = document.getElementById("vstudy"), tr = el?.querySelector(".vs-track"), r = vsRoute(); if (!tr) return;
  tr.querySelectorAll(".vs-tk").forEach(x => x.remove()); if (!r?.v || r.dv || VS.adj || VS.sl != null) return;
  const [a, b] = vsRange(), S = drSteps(r.v.ch[r.i]);
  S.forEach(([, t], n) => { t = +t; if (!Number.isFinite(t) || t <= a + .3 || t >= b) return; const i = document.createElement("i"); i.className = "vs-tk"; i.dataset.n = n; i.style.left = ((t - a) / Math.max(.1, b - a) * 100) + "%"; tr.appendChild(i); });
}

/* ---------- Réglage de l'extrait ----------
   6.2 : deux poignées sur la barre, comme pour couper une vidéo dans Photos. L'image suit la poignée, puis la boucle rejoue avec
   le nouveau réglage ; −1 s et +1 s pour finir au plus juste. (Avant, une feuille de huit boutons cachait la vidéo.) */
function vsAdj(on){
  const el = document.getElementById("vstudy"), r = vsRoute(); if (!el) return; if (on && (!r?.v || r.dv)) return;
  if (on) { if (VS.sl != null) fkStepLoop(VS.sl); Object.assign(VS, {full:false, adj:{n:0}}); vsNextHide(); el.classList.remove("spd"); vsAdjVue(); }
  else VS.adj = null;
  el.classList.toggle("adj", !!VS.adj); vsTicks(); vsUi(); if (on) vsShowUi();
}
/* la barre montre l'extrait et dix secondes de chaque côté */
function vsAdjVue(){ const r = vsRoute(), p = vPart(r.v, r.v.ch[r.i].t); VS.adj.w = [Math.max(p?.d ?? 0, VS.s - 10), Math.min(p?.e ?? (VS.vd?.duration || r.v.dur), VS.e + 10)]; }
function vsAdjPose(n, t, fin){
  const r = vsRoute(); if (!r?.v || !VS.adj) return; const [A, B] = VS.adj.w; t = Math.round(t * 10) / 10;
  if (n) VS.e = clamp(t, VS.s + 2, B); else VS.s = clamp(t, A, VS.e - 2); VS.adj.n = n;
  if (fin) { (P().vseg ||= {})[fkey(r.v, r.i)] = [VS.s, VS.e]; persist(); vsAdjVue(); vsTicks(); vsSeek(n ? Math.max(VS.s, VS.e - 2.5) : VS.s, true); }
  vsUi();
}
function vsAdjPeint(el){
  const a = VS.adj, tr = el.querySelector(".vs-track"), r = vsRoute(); if (!a || !r?.v) return; const L = a.w[1] - a.w[0], f = t => ((t - a.w[0]) / L * 100) + "%";
  tr.style.setProperty("--a", f(VS.s)); tr.style.setProperty("--b", f(VS.e));
  const h = ["Début " + vsMm(VS.s), "Fin " + vsMm(VS.e)].map((t, n) => `<button data-act="vs-borne" data-v="${n}" aria-pressed="${a.n === n}">${t}</button>`).join("") + [-1, 1].map(d => `<button data-act="seg-adj" data-v="${d}">${d > 0 ? "+" : "−"}1 s</button>`).join("")
    + ((P().vseg || {})[fkey(r.v, r.i)] ? `<button data-act="seg-reset">D'origine</button>` : "") + `<button class="vs-ok" data-act="vs-adj">OK</button>`, q = el.querySelector(".vs-bornes");
  if (q._h !== h) { q._h = h; q.innerHTML = h; }
}
/* ---------- Orientation ----------
   Portrait partout, sauf sur la page d'une fiche avec sa vidéo : tourner l'iPhone y met la vidéo et la fiche côte à côte,
   et le bouton « Paysage » y force le paysage même si la rotation est verrouillée (comme le plein écran de YouTube).
   Il faut l'app 1.3 (plugin d'orientation) ; sans elle, l'app le dit et explique comment la mettre à jour. */
function nOrient(){ vsHaut();
  const O = NATIVE && CP("ScreenOrientation"), b = document.body; b.classList.toggle("can-rotate", !!O);
  /* Sans le plugin (app iPhone plus ancienne, ou Safari) : paysage dessiné par l'app. L'écran d'étude pivote d'un quart de tour,
     on tourne le téléphone vers la gauche. Rien ne change si l'iPhone est déjà tenu en paysage. */
  if (!O) { const st = b.classList.contains("studying"); b.classList.add("can-fake"); b.classList.toggle("vs-fake", st && !!VS.land); b.classList.toggle("rot-l", b.classList.contains("vs-fake") && VS.landDir < 0); b.classList.toggle("vs-land", b.classList.contains("vs-fake")); vsWide(); return; }
  const st = b.classList.contains("studying"), want = st && VS.land ? "landscape" : st && VS.forceP ? "portrait" : st ? "any" : "portrait";
  b.classList.toggle("vs-land", want === "landscape");
  setTimeout(vsWide, 350);
  if (nOrient.cur === want) return; nOrient.cur = want;
  (want === "any" ? O.unlock() : O.lock({orientation:want})).catch(() => { nOrient.cur = null; });
}

/* ce que font ses boutons */
agir({
  "vs-play vs-restart vs-loop vs-full vs-rate vs-side vs-rot vs-mir vs-fr vs-spd vs-step vs-etape vs-zoom vs-pip vs-next-go vs-next-no vs-big": (b, {v, a}) => vsAct(a, v),
  "vs-adj": () => vsAdj(!VS.adj),
  "vs-borne": (b, {v}) => { if (!VS.adj) return; VS.adj.n = +v; vsSeek(+v ? Math.max(VS.s, VS.e - 2.5) : VS.s, true); },
  "seg-adj": (b, {v}) => { if (VS.adj) vsAdjPose(VS.adj.n, (VS.adj.n ? VS.e : VS.s) + +v, true); },
  "seg-reset": () => { const r = vsRoute(); if (!r) return; delete (P().vseg || {})[fkey(r.v, r.i)]; persist(); const [a, b] = vsBounds(r.v, r.i); Object.assign(VS, {s:a, e:b}); if (VS.adj) vsAdjVue(); vsTicks(); vsSeek(a, true); }
});
/* Au clavier, sur une fiche : ← → changent de fiche (avec Maj quand la vidéo est chargée, sinon elles avancent dans la vidéo) ; comme sur YouTube,
   espace et K mettent en pause, F passe en plein écran, virgule et point avancent image par image ; L boucle, M miroir, V vitesse (une de moins à chaque fois) */
touche(70, (ev, k) => { const fl = k === "ArrowLeft" ? -1 : k === "ArrowRight" ? 1 : 0, vu = document.body.classList.contains("studying");
  if (fl && /^fiche:/.test(state.sub || "") && (ev.shiftKey || !VS.vd)) { const b = $(`.fk-flip button:${fl < 0 ? "first" : "last"}-child:not(:disabled)`); if (b) { ev.preventDefault(); b.click(); } return true; }
  if (!vu) return false; const a = k === " " ? "vs-play" : ({l:"vs-loop", m:"vs-mir", k:"vs-play", f:"vs-rot"})[k.toLowerCase()];
  if (a) { const b = $(`#vstudy [data-act="${a}"]`); if (b) { ev.preventDefault(); b.click(); } return true; }
  if (!VS.vd) return false; if (k.toLowerCase() === "v") { const i = VS_RATES.indexOf(VS.vd.playbackRate); vsAct("vs-spd", VS_RATES[i <= 0 ? VS_RATES.length - 1 : i - 1]); return true; } if (fl && !ev.target.closest?.("#vstudy")) { ev.preventDefault(); vsJump(5 * fl, fl); return true; }
  if (k === "," || k === ".") { ev.preventDefault(); vsFrame(k === "," ? -1 : 1); return true; } return false; });
quand("dessine", vStudySync, 40);
quand("video-retiree", id => { if (VS.vid === id && VS.kind === "file") { vsClose(); VS.vid = null; } });
quand("silence", () => { VS.vd?.pause(); });
quand("dessine", () => { if (NATIVE) nOrient(); }, 51);
