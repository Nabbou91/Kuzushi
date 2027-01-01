/* Tako · interface/lecteur-video.js
   Lire une vidéo, qu'elle soit sur le téléphone ou sur YouTube, avec les mêmes gestes. */
"use strict";
async function vAt(id, t){
  const v = vidOf(id), b = await vBlob(id);
  if (!b) { const p = vPart(v, t); openSheet(`<h2>Avance à ${vMm(v, t)}</h2><p class="small">Le passage commence à ${vMm(v, t)} dans ${p?.n ? `« ${esc(p.n)} »` : "la vidéo"}.${p ? "" : " Pour la lancer directement au bon moment, choisis une fois le fichier vidéo en haut de cette page."}</p>
    ${vidUrl(v, t) ? `<a class="btn block sec" style="margin-top:12px" href="${esc(vidUrl(v, t))}" target="_blank" rel="noopener">Ouvrir sur ${v.yt ? "YouTube" : v.src === "bilibili" ? "Bilibili" : "le site"}</a>` : ""}`); return; }
  vPlayer(v, b, t);
}
function vPlayer(v, blob, t){
  document.getElementById("vplay")?.remove();
  const url = vUrls[v.id] ||= URL.createObjectURL(blob), ch = v.ch.filter(c => c.t <= t).pop();
  const el = document.createElement("div"); el.id = "vplay"; el.className = "vplay";
  el.innerHTML = `<div class="vp-top"><span>${esc(ch ? ch.n : v.n)}</span><button class="vp-x" data-act="vp-close" aria-label="Fermer">${I.close || "×"}</button></div>
    <video src="${url}" controls playsinline preload="auto"></video>
    <div class="vp-bar"><button data-act="vp-skip" data-v="-10">−10 s</button><button data-act="vp-skip" data-v="-3">−3 s</button><button data-act="vp-rate">Vitesse 1×</button><button data-act="vp-skip" data-v="10">+10 s</button></div>`;
  document.body.appendChild(el);
  const vd = el.querySelector("video"), go_ = () => { try { vd.currentTime = Math.max(0, t - 2); } catch {} vd.play().catch(() => {}); };
  if (vd.readyState >= 1) go_(); else vd.addEventListener("loadedmetadata", go_, {once:true});
  vd.addEventListener("error", () => toast("Cette vidéo ne se lit pas sur l'iPhone : exporte-la en MP4 (H.264)."), {once:true});
}
/* ---------- Lecteur YouTube ----------
   Le lecteur officiel (rien n'est téléchargé), habillé avec les commandes de Tako : même boucle, mêmes boutons.
   Il imite la petite partie de <video> dont le lecteur a besoin (currentTime, paused, play, pause, vitesse, événements). */
let ytApi = null;
function ytLoad(){ return ytApi ||= new Promise(ok => { if (window.YT?.Player) return ok(window.YT);
  const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev?.(); ok(window.YT); };
  const sc = document.createElement("script"); sc.src = "https://www.youtube.com/iframe_api"; sc.onerror = () => { ytApi = null; toast("YouTube ne répond pas : vérifie la connexion."); }; document.head.appendChild(sc); }); }
/* 3.1 : un cours en plusieurs vidéos (v.vids) : currentTime reste la seconde du cours ; demander une seconde d'une autre vidéo la charge.
   Une vidéo qui se termine compte comme arrivée au bout de son passage, et « joue » encore un instant : la boucle repart d'elle-même. */
function ytPlayer(host, v, o = {}){ /* o.mute : sans le son ; o.err : quoi faire si elle ne se lit pas (driller.js) ; o.t : la seconde où elle s'ouvre */
  const L = {}, emit = ev => (L[ev] || []).forEach(f => f()), box = host.parentElement; let p = null, ready = false, want = null, t0 = o.t || 0, rate = 1, P0 = vPart(v, t0), saut = false, fini = 0;
  const d = () => P0?.d || 0, st = () => p.getPlayerState(), bout = () => P0 ? P0.e : Math.max(p.getDuration() || 0, v.dur || 0);
  const w = {
    readyState:0, videoWidth:0,
    get currentTime(){ return !ready || saut ? t0 : fini ? bout() : d() + (p.getCurrentTime() || 0); },
    set currentTime(t){ t0 = t; clearTimeout(fini); fini = 0; const q = vPart(v, t); if (q && q.k !== P0.k) { P0 = q; if (!ready) return; saut = true; const x = {videoId:q.yt, startSeconds:Math.max(0, t - q.d)}; if (want === "pause") p.cueVideoById(x); else p.loadVideoById(x); return; }
      if (ready) { p.seekTo(Math.max(0, t - d()), true); if (want === "play" && st() === 0) p.playVideo(); } },
    get paused(){ if (!ready || saut || fini) return want !== "play"; const s = st(); return s !== 1 && s !== 3; },
    get ended(){ return !!fini; },
    /* une autre vidéo préparée à l'arrêt : « lecture » la charge, sinon YouTube lancerait encore l'ancienne */
    play(){ const arret = want !== "play"; want = "play"; if (ready) { if (!saut) p.playVideo(); else if (arret) p.loadVideoById({videoId:P0.yt, startSeconds:Math.max(0, t0 - P0.d)}); } return Promise.resolve(); },
    pause(){ want = "pause"; if (ready) p.pauseVideo(); },
    get playbackRate(){ return rate; }, set playbackRate(r){ rate = r; if (ready) p.setPlaybackRate(r); },
    get duration(){ return ready ? v.vids ? v.dur : p.getDuration() : 0; },
    get isConnected(){ return !!box?.isConnected; },
    addEventListener(ev, f, o){ if (ev === "loadedmetadata" && ready) return f(); (L[ev] ||= []).push(o?.once ? function g(){ L[ev] = L[ev].filter(x => x !== g); f(); } : f); }
  };
  ytLoad().then(YT => { if (!box?.isConnected) return; const id = P0?.yt || v.yt;
    p = new YT.Player(host, {videoId:id, width:"100%", height:"100%", playerVars:{playsinline:1, controls:0, rel:0, modestbranding:1, disablekb:1, iv_load_policy:3, start:Math.floor(t0 - d()), ...(o.mute ? {mute:1} : {})},
      events:{onReady(){ ready = true; w.readyState = 4; if (o.mute) p.mute?.();
          if (P0 && P0.yt !== id) { saut = true; p[want === "play" ? "loadVideoById" : "cueVideoById"]({videoId:P0.yt, startSeconds:Math.max(0, t0 - P0.d)}); } else if (t0) p.seekTo(Math.max(0, t0 - d()), true);
          if (rate !== 1) p.setPlaybackRate(rate); if (want === "play") p.playVideo(); emit("loadedmetadata"); },
        onStateChange(e){ if (e.data === 1 && saut && (p.getVideoData?.()?.video_id || P0.yt) === P0.yt) { saut = false; if (rate !== 1) p.setPlaybackRate(rate); } if (e.data === 1) { clearTimeout(fini); fini = 0; }
          if (e.data === 1) { emit("play"); emit("playing"); } else if (e.data === 0 && want === "play" && !saut) { clearTimeout(fini); fini = setTimeout(() => { want = "pause"; emit("pause"); }, 500); } else if (e.data === 2 || e.data === 0) emit("pause"); else if (e.data === 3) emit("waiting"); },
        onError(){ if (o.err) return o.err(); toast("Cette vidéo YouTube ne se lit pas ici (retirée, privée ou bloquée en intégration)."); }}}); });
  return w;
}
/* pour n'importe quelle vidéo (comparer.js) ; celle de YouTube accepte six recherches par seconde, la dernière part toujours */
function vdSeek(vd, t){
  if (!vd) return; const va = x => { try { vd.currentTime = Math.max(0, x); } catch {} };
  if (vd.tagName !== "VIDEO") { const f = () => { vd._at = performance.now(); va(t); }, d = 160 - (performance.now() - (vd._at ?? -1e9)); clearTimeout(vd._tm); if (d > 0) vd._tm = setTimeout(f, d); else f(); return; }
  if (!vd._sk) { vd._sk = 1; const suite = () => { const x = vd._pend; if (x == null) return; vd._pend = null; va(x); }; vd.addEventListener("seeked", suite); vd.addEventListener("loadedmetadata", suite); }
  if (vd.seeking || vd.readyState < 1) { vd._pend = t; return; }
  vd._pend = null; va(t);
}

/* ce que font ses boutons */
agir({
  "v-at": (b, {k, v}) => vAt(k, +v),
  "vp-close": () => { const el = document.getElementById("vplay"); el?.querySelector("video")?.pause(); el?.remove(); },
  "vp-skip": (b, {v}) => { const vd = document.querySelector("#vplay video"); if (vd) vd.currentTime = Math.max(0, vd.currentTime + +v); },
  "vp-rate": b => { const vd = document.querySelector("#vplay video"); if (!vd) return; vd.playbackRate = vd.playbackRate === 1 ? .5 : vd.playbackRate === .5 ? .75 : 1; b.textContent = `Vitesse ${String(vd.playbackRate).replace(".", ",")}×`; }
});
