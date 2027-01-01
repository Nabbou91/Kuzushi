/* Tako · pages/dojo/devine.js
   Devine la suite : la vidéo s'arrête juste avant le geste. */
"use strict";
/* ============================== DEVINE LA SUITE (2.135) ==============================
   En combat, on réagit à ce qu'on voit, pas à une question écrite. Ici la vidéo du cours joue quelques secondes, se coupe juste
   avant un geste, et on répond de tête ; puis elle reprend et montre la réponse, avec l'étape de la fiche dessous.
   Rien à remplir : pas de note, pas de suivi. « Revoir à la fin » remet le moment en bout de série, si on veut.
   Le lecteur est celui des fiches (lecteur.js) : vsRoute() lui donne le moment en cours, dvCut() est appelé à la coupe.
   state.dv = {scope, id, items:[{vid, i, n, s, c, e}], at, ph} ; ph : "q" (la vidéo joue), "cut" (elle attend), "a" (la réponse). */
const DV_N = 10;        // moments par série
const DV_COUPE = 1;     // secondes avant la phrase de l'étape : mesuré sur de vrais cours, le geste part avec la phrase
const DV_AVANT = 13, DV_MINI = 6, DV_APRES = 14; // élan au plus et au moins, puis durée de la réponse au plus

/* Les moments d'une fiche où la coupe a un sens : l'étape vient tout de suite après la précédente dans la vidéo (3 à 45 s),
   sans autre étape entre les deux. Une étape montrée ailleurs, ou deux étapes dans la même phrase, ne se devinent pas. */
function dvMoments(v, i){
  const S = drSteps(v?.ch?.[i]), T = S.map(z => +z[1]), out = []; if (S.length < 2) return out;
  const [a, b] = vsBounds(v, i);
  for (let n = 1; n < S.length; n++) {
    const t = T[n], p = T[n - 1]; if (!Number.isFinite(t) || !Number.isFinite(p) || t - p < 3 || t - p > 45 || p < a - 1 || t > b - 2) continue;
    if (T.some((x, k) => k !== n && k !== n - 1 && x > p && x <= t)) continue;
    const c = t - DV_COUPE, s = Math.max(a, c - DV_AVANT, Math.min(p - 1, c - DV_MINI)); if (c - s < 2) continue;
    out.push({n, s, c, e:Math.min(b, Math.max(t + 4, Math.min(stepEnd(S, n, b), t + DV_APRES)))});
  }
  return out;
}
/* il faut l'image : la vidéo du téléphone, ou YouTube si on a du réseau */
const dvVideo = v => !!v && (!!vInfo[v.id] || !!v.yt && navigator.onLine !== false);
const dvAny = (scope, id) => VIDEOS.some(v => (scope !== "cours" || v.id === id) && dvVideo(v) && v.ch.some((c, i) => dvMoments(v, i).length));
const dvVus = new Set(); // déjà passés depuis l'ouverture de l'app : ils reviennent en dernier
function dvPick(scope, id){
  const sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const due = new Set(revQueue().map(z => z.k)), rang = z => (due.has(z.k) ? 0 : vk(z.k).seen ? 1 : 2), cle = (z, m) => z.k + "/" + m.n;
  const L = sh(allFiches().filter(z => (scope !== "cours" || z.v.id === id) && dvVideo(z.v)).map(z => ({...z, m:sh(dvMoments(z.v, z.i)).sort((a, b) => dvVus.has(cle(z, a)) - dvVus.has(cle(z, b)))})).filter(z => z.m.length))
    .sort((a, b) => dvVus.has(cle(a, a.m[0])) - dvVus.has(cle(b, b.m[0])) || rang(a) - rang(b));
  /* un moment par fiche d'abord ; les fiches à réviser et déjà ouvertes passent devant ; un petit cours complète avec les suivants */
  const out = []; for (let t = 0; out.length < DV_N && L.some(z => z.m[t]); t++) for (const z of L) if (z.m[t] && out.length < DV_N) out.push({vid:z.v.id, i:z.i, k:z.k, ...z.m[t]});
  /* les fiches se mélangent, mais les moments d'une même vidéo se suivent : le lecteur ne se recharge pas à chaque fois */
  const V = [...new Set(out.map(z => z.vid))]; return V.flatMap(x => sh(out.filter(z => z.vid === x)));
}
function dvStart(scope, id){
  const items = dvPick(scope, id); state.dv = {scope, id:id || null, items, n:items.length, at:0, ph:"q"};
  if (state.sub === "devine") { render(); toTop(); } else go("ecole", "devine");
}
const dvNow = () => { const D = state.dv; return state.tab === "ecole" && state.sub === "devine" && D && D.items[D.at] || null; };
/* ce que le lecteur doit jouer : l'élan jusqu'à la coupe, puis la réponse */
/* YouTube s'arrête avec un petit retard : on l'arrête un peu plus tôt */
const dvSeg = z => state.dv.ph === "a" ? [Math.max(z.s, z.c - .5), z.e] : [z.s, z.c - (VS.kind === "yt" ? .25 : 0)];
const dvKey = () => `dv:${state.dv.at}:${state.dv.ph === "a" ? "a" : "q"}`;

/* Appelé par le lecteur quand l'extrait arrive à la coupe */
function dvCut(){
  const D = state.dv, vd = VS.vd; if (!dvNow() || D.ph !== "q" || VS.key !== dvKey()) return; /* le lecteur n'a pas encore reçu ce moment : ce serait la coupe du précédent */ D.ph = "cut"; vd.pause();
  hap("chime");
  render(); dvPeint();
}
/* La réponse : la vidéo reprend où elle s'est arrêtée, puis tourne en boucle le temps de lire l'étape */
function dvShow(){
  const D = state.dv, z = dvNow(); if (!z || D.ph === "a") return; const vite = D.ph === "q"; D.ph = "a"; dvVus.add(z.k + "/" + z.n);
  if (VS.vd && VS.vid === z.vid) { const [s, e] = dvSeg(z); Object.assign(VS, {key:dvKey(), s, e, loops:0}); if (vite) vsSeek(s, true); else VS.vd.play()?.catch?.(() => {}); }
  render(); toTop();
}
function dvNext(re){
  const D = state.dv, z = dvNow(); if (!z) return; if (re) D.items.push({...z, re:1});
  D.at++; D.ph = "q"; render(); toTop();
}
/* la lecture relancée à la coupe (bouton, clavier, écran verrouillé) rejoue l'élan */
function dvPlay(){ const D = state.dv; if (VS.dv) vsHideUi(); /* le geste arrive : aucun bouton devant */ if (dvNow() && D.ph === "cut") { D.ph = "q"; render(); dvPeint(); } }
function dvReplay(){ const D = state.dv, z = dvNow(); if (!z || !VS.vd) return; if (D.ph === "cut") D.ph = "q"; vsSeek(D.ph === "a" ? Math.max(z.s, z.c - DV_MINI) : z.s, true); render(); dvPeint(); }
function dvAct(a, v, k){
  if (a === "dv") dvStart(k === "cours" ? "cours" : "tout", v || null);
  else if (a === "dv-go") { const D = state.dv; if (D?.ph === "a") dvNext(); else dvShow(); }
  else if (a === "dv-re") dvNext(true);
  else if (a === "dv-replay") dvReplay();
  else if (a === "dv-again") dvStart(state.dv?.scope || "tout", state.dv?.id);
}

/* Par-dessus la vidéo : à la coupe, l'image reste nette (c'est elle la question), avec seulement « Revoir ».
   En plein écran, où la fiche n'est pas visible, la question et la réponse s'écrivent en bas de l'image. */
function dvPeint(){
  const el = document.getElementById("vstudy"); if (!el) return; const z = dvNow(), D = state.dv, md = el.querySelector(".vs-media"); let o = el.querySelector(".vs-dv");
  el.classList.toggle("dv", !!z); el.classList.toggle("dv-cut", !!z && D.ph === "cut");
  if (!z) { o?.remove(); return; }
  if (!o) { o = document.createElement("div"); o.className = "vs-dv"; md.appendChild(o); }
  const st = drSteps(vidOf(z.vid).ch[z.i])[z.n], h = `<button class="vs-dvr" data-act="dv-replay">${I_REPLAY}Revoir</button>
    <div class="vs-dvw"><p>${D.ph === "a" ? `<b>Étape ${z.n + 1}.</b> ${esc(st?.[0] || "")}` : "Et maintenant, que fais-tu ?"}</p><button data-act="dv-go">${D.ph === "a" ? "Suivant" : "Voir la suite"}</button></div>`;
  if (o._h !== h) { o._h = h; o.innerHTML = h; } o.dataset.ph = D.ph;
}

function renderDevine(){
  const D = state.dv, v0 = D?.scope === "cours" ? vidOf(D.id) : null;
  const B = v0 ? backTo("ecole", esc(v0.n.length > 26 ? v0.n.slice(0, 24) + "…" : v0.n), "video:" + v0.id) : backTo("ecole", "Dojo");
  if (!D || !D.items.length) { ecris(B + H("Devine la suite", "La vidéo se coupe juste avant un geste : à toi de trouver la suite.") + (dvAny("tout") ? `<button class="btn block" data-act="dv" data-k="tout">Commencer</button>` : `<p class="small">Il faut un cours avec sa vidéo, sur le téléphone ou sur YouTube.</p>`)); return; }
  if (D.at >= D.items.length) {
    ecris(B + H("Série terminée", `${D.n} moment${D.n > 1 ? "s" : ""} devinés dans ta tête, puis revus à l'écran.`.replace(/^1 moment devinés(.*)revus/, "1 moment deviné$1revu")) + `
      <button class="btn block cta" style="margin-top:18px" data-act="dv-again">Encore une série</button>
      <button class="btn block line" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="${v0 ? "video:" + v0.id : ""}">${v0 ? "Retour au cours" : "Retour au Dojo"}</button>`);
    return; }
  const z = D.items[D.at], v = vidOf(z.vid), c = v?.ch[z.i], S = drSteps(c), st = S[z.n];
  if (!st) { D.at++; D.ph = "q"; return renderDevine(); }
  const rep = D.ph === "a", top = `<div class="cd-top"><span class="eyebrow">Devine la suite · ${z.re ? "encore une fois" : `${D.at + 1} sur ${D.n}`}</span><span class="ec-p cd-p"><i style="--p:${Math.min(1, D.at / D.n)}"></i></span></div>`;
  const sous = rep ? (fkSur(c).par[z.n] || []).map(([r, , tx]) => `<p class="${r === "vus" ? "vu" : r === "err" ? "ko" : ""}"><b>${r === "vus" ? "À l'image" : r === "err" ? "À éviter" : "Pourquoi"}</b> ${fkTx(tx)}</p>`).join("") : "";
  ecris(B + top + `<article class="card cd-card dv-card"${fkZoom()}><span class="cd-src">${esc([v0 ? "" : v.n, c.n].filter(Boolean).join(" · "))}</span>
      ${rep ? `<div class="dv-rep" aria-live="polite"><small>Étape ${z.n + 1}</small><h1 class="cd-q" style="${grand(st[0], 316, 170, 30, 20)}">${fkTx(st[0])}</h1>${sous ? `<div class="fk-sur">${sous}</div>` : ""}</div>`
        : `<p class="dv-av"><small>Jusqu'ici</small>${fkTx(S[z.n - 1][0])}</p><h1 class="cd-q dv-q" aria-live="polite">${D.ph === "cut" ? "Et maintenant, que fais-tu ?" : "Regarde bien…"}</h1>
      ${hintOnce("devine") ? `<p class="small cd-hint">La vidéo s'arrête juste avant un geste. Dis dans ta tête ce qui vient, puis regarde.</p>` : ""}`}
      ${rep ? `<button class="linkbtn cd-open" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${z.i}">Ouvrir la fiche</button>` : ""}</article>
    <div class="cd-bas">${rep ? `<div class="cd-btns"><button class="btn line cd-b" data-act="dv-re">Revoir à la fin</button><button class="btn cd-b" data-act="dv-go">Suivant</button></div>`
      : `<div class="cd-btns one"><button class="btn cd-b${D.ph === "cut" ? "" : " line"}" data-act="dv-go">Voir la suite</button></div>`}</div>`);
}

/* ce que font ses boutons */
agir({
  "dv dv-go dv-re dv-replay dv-again": (b, {k, v, a}) => dvAct(a, v, k)
});
touche(31, (ev, k) => { if (state.tab !== "ecole" || state.sub !== "devine") return false; const b = k === " " || k === "Enter" ? $('#view [data-act="dv-go"]') : /^r$/i.test(k) ? $('[data-act="dv-replay"]') : null; if (!b) return false; ev.preventDefault(); b.click(); return true; });
page("ecole/devine", renderDevine, {nom:"Devine la suite", passe:2});
