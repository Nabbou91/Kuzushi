/* Tako · pages/dojo/attente.js
   Un cours se fait : où il en est, et quand il sera prêt. */
"use strict";
/* En secondes, mesuré sur douze analyses de décembre 2026 (une vidéo de 14 min en prend 13, une de 29 min en prend 20). Whisper écoute
   des morceaux de 400 s tous en même temps : sa durée ne dépend presque pas de celle du cours, celle de Claude un peu. */
const gDuree = (k, n) => { const D = (Math.max(1, n || 3) - .5) * 400; return {pc:60, son:55, ecoute:n === 1 ? 240 : 560, ecrit:100 + D * .047, relit:45 + D * .024, images:70}[k] || 0; };
/* Les étapes à l'écran : ce qui est fait, ce qui tourne, ce qui a raté */
function gSteps(J){
  const u = J.up, q = J.req?.cl, V = q?.vif || {}, ko = J.clStop ? String(J.clErr || "raison inconnue") : "", vue = P().vue !== false && !ajInv();
  /* 4.10 : des mots que tout le monde comprend (ni Whisper, ni GitHub) : c'est Tako qui travaille. Le PC se nomme : quelqu'un doit l'allumer */
  const pc = ajPC(), les = J.liste ? "les vidéos" : "la vidéo";
  const L = [["up", J.lien ? u?.done ? "Lien envoyé" : "Envoi du lien" : u?.done ? "Vidéo envoyée" : "Envoi de la vidéo"], ...(J.lien ? [["pc", `${pc} récupère ${les}`, `${pc} a récupéré ${les}`]] : []), ["ecoute", "Tako écoute le cours", "Tako a écouté le cours"],
    ...(J.ami ? [["ami", "Gemini écrit les fiches"]] : [["ecrit", "Tako écrit les fiches", "Tako a écrit les fiches"], ["relit", "Tako se relit", "Tako s'est relu"], ...(vue ? [["images", "Tako regarde les images", "Tako a regardé les images"]] : []), ...(iaOn() ? [["prof", "Gemini note et corrige"]] : [])])];
  const rate = /PC|YouTube/.test(ko) && J.lien ? "pc" : /Whisper|écoute|vidéo envoyée/i.test(ko) || J.ami ? "ecoute" : "ecrit";
  const k = !u?.done ? "up" : ko ? rate : J.byCl || J.draft ? "fin" : J.ami && q?.st === "ami" ? "ami" : q?.st === "prof" ? "prof" : V.k === "son" ? "ecoute" : V.k || (q?.lu ? "ecrit" : J.lien ? "pc" : "ecoute");
  const f = L.findIndex(x => x[0] === k), at = k === "fin" ? L.length : f < 0 ? L.length - 1 : f, attend = q?.run === "queued";
  const note = k === "pc" ? V.file || attend && !V.k ? "en attente : est-il allumé et connecté ?" : "" : k !== "ecoute" ? "" : V.k === "son" ? "il prépare le son" : V.n > 1 ? `${V.ok} partie${V.ok > 1 ? "s" : ""} sur ${V.n}` : attend && !V.k ? "en file d'attente" : "";
  return L.slice(0, ko ? at + 1 : L.length).map(([id, n, fait], i) => i < at ? {id, n:fait || n, s:"done"} : i > at ? {id, n, s:"todo"} : ko ? {id, n:id === "ecrit" ? "Les fiches n'ont pas pu se faire" : id === "pc" ? `${pc} n'a pas pu récupérer ${les}` : "L'écoute n'a pas pu se faire", s:"err", why:ajDit(ko)}
    : {id, n, s:"run", ...(k === "up" && u ? {up:u} : k === "ami" || k === "prof" ? {note:gState.err ? "" : iaNote()} : {note})});
}
/* Les secondes qui restent, ou rien quand on ne sait pas (ou que ça dure bien plus que d'habitude) */
const gReste = J => { const q = J.req?.cl, V = q?.vif; if (!J.up?.done || J.clStop || J.byCl || J.draft || q?.st !== "run" || !V?.k || V.file) return null;
  const K = GETAPES.filter(k => J.ami ? !/ecrit|relit|images/.test(k) : k !== "images" || P().vue !== false && !ajInv()), i = K.indexOf(V.k), d = gDuree(V.k, V.n), el = (Date.now() - V.at) / 1000;
  return i < 0 || el > d * 2.5 ? null : Math.max(d * .12, d - el) + K.slice(i + 1).reduce((s, k) => s + gDuree(k, V.n), 0); };
/* L'heure plutôt qu'un compte à rebours : l'app est souvent fermée entre-temps. Arrondie à cinq minutes : c'est une estimation. */
const gPret = J => { const s = gReste(J); if (s == null) return ""; if (s < 150) return "presque prêt"; const d = new Date(Math.ceil((Date.now() + s * 1000) / 3e5) * 3e5); return `prêt vers ${hmTxt(d.getHours() + ":" + d.getMinutes())}`; };
/* La barre : l'envoi, puis le temps écoulé sur le temps total estimé ; sans estimation, l'étape où on en est */
function gPct(J){
  const u = J.up; if (!u?.done) return .15 * (u?.size ? u.off / u.size : .1); const S = gSteps(J), i = S.findIndex(x => x.s === "run"); if (i < 0) return 1;
  const r = gReste(J), n = J.req.cl.vif?.n, T = GETAPES.filter(k => J.ami ? !/ecrit|relit|images/.test(k) : k !== "pc").reduce((s, k) => s + gDuree(k, n), 0);
  return S[i].id === "ami" ? .6 + .38 * iaOu().p : S[i].id === "prof" ? .8 + .18 * iaOu().p : r == null ? .15 + .85 * i / S.length : .15 + .83 * Math.max(0, 1 - r / T);
}
/* « 160 Mo sur 430 Mo · encore 3 min », calculé sur la vitesse réelle de cet envoi */
function upTxt(u){ const sent = u.off - (u.off0 || 0), secs = (Date.now() - u.t0) / 1000, rate = secs > 3 && sent > 0 ? sent / secs : 0, left = rate ? (u.size - u.off) / rate : null, m = n => n < 1e7 ? f1(n / 1e6) + " Mo" : mb(n);
  return u.size ? `${m(u.off)} sur ${m(u.size)}${left != null ? ` · encore ${left < 90 ? "1 min environ" : `${Math.round(left / 60)} min environ`}` : ""}` : ""; }
const gWaitTxt = () => { const w = gState.wait; if (!w) return ""; if (w.at - Date.now() > 54e5) return `vers ${hmTxt(new Date(w.at).getHours() + ":" + new Date(w.at).getMinutes())}`; if (w.off && navigator.onLine === false) return "dès que le réseau revient"; const s = Math.max(0, Math.round((w.at - Date.now()) / 1000)); return s < 2 ? "maintenant" : s < 60 ? `dans ${s}\u00a0s` : `dans ${Math.ceil(s / 60)}\u00a0min`; };
const gDit = J => gState.err || J.clStop ? "L'analyse s'est arrêtée" : gState.wait ? "En pause" : J.ami && J.req?.cl?.st === "ami" && !J.draft && !J.byCl ? iaOn() ? "Encore quelques minutes" : "Cours écouté : il manque ta clé" : J.req?.cl?.st === "prof" && !J.byCl ? "Encore quelques minutes" : !J.up?.done ? "Garde Tako ouvert pendant l'envoi" : (t => t ? t[0].toUpperCase() + t.slice(1) : "Analyse en cours")(gPret(J));
const gSig = J => JSON.stringify([gSteps(J), !!gState.err, !!gState.wait, AV.busy, AV.err, avEtat()]);
/* Chaque seconde, sans redessiner : le temps qui reste et la barre. L'écran ne se redessine que si une étape change. */
function gTick(){
  if (state.tab !== "ecole") return; const J = gJob(); if (!J) return;
  if (!state.sub) { const m = document.querySelector(".ga-mini"); if (m) { m.querySelector("small").textContent = gMini(J); m.querySelector("i").style.setProperty("--p", gPct(J)); } return; }
  const el = state.sub === "analyse" && document.querySelector(".ga"); if (!el) return;
  if (el.dataset.sig !== gSig(J)) return render();
  const W = el.querySelector(".ga-wait b"), h = $("#ga-sub"), d = gDit(J); if (W && gState.wait) W.textContent = gWaitTxt(); if (h && h.dataset.t !== d) { h.dataset.t = d; h.textContent = d; }
  const b = el.querySelector(".ga-bar i"); if (b) b.style.transform = `scaleX(${gPct(J)})`;
}
quand("pret", () => setInterval(gTick, 1000));
/* La ligne de l'accueil du Dojo */
const gMini = J => gState.err || J.clStop ? "Arrêtée : touche pour voir" : gState.wait ? "En pause, elle reprend toute seule" : [gSteps(J).find(x => x.s === "run")?.n || "Publication des fiches", gPret(J)].filter(Boolean).join(", ") + (gQueue().length ? ` · ${gQueue().length} en attente` : "");
const gMiniCard = () => { const J = gJob(); return !J ? "" : `<button class="card ga-mini" data-act="go" data-tab="ecole" data-sub="analyse"><b>${esc(J.draft?.n || J.name || "Nouveau cours")}</b><small>${esc(gMini(J))}</small><span class="cv-p"><i style="--p:${gPct(J)}"></i></span></button>`; };

function renderAnalyse(){
  const J = gJob(), B = backTo("ecole", "Dojo");
  if (!J) { ecris(B + H("Aucun cours en préparation", "Donne un lien YouTube ou une vidéo à Tako, il en fait un cours.") + `<button class="btn block" style="margin-top:8px" data-act="c-add">${I.add}Ajouter un cours</button>`); return; }
  if (!gState.busy && !gState.err && !gState.wait) setTimeout(gRun, 0);
  const S = gSteps(J), ic = {done:I.check, err:I.close || "×", run:gState.err ? '<i class="ga-dot"></i>' : '<i class="ga-spin"></i>', todo:'<i class="ga-dot"></i>'}, code = gState.code || "", nom = J.name || "Nouveau cours", d = gDit(J);
  const btn = (cls, act, txt, more = "") => `<button class="btn block${cls}" data-act="${act}"${more}>${txt}</button>`, regl = ' data-tab="profil" data-sub="fiches-claude"';
  const ami = J.ami && J.req?.cl?.st === "ami" && !J.draft, tel = J.up?.done && J.req?.cl?.jid && !J.draft && !J.byCl && !J.ami, ko = !!gState.err;
  /* une seule chose à faire à la fois : relancer, donner le texte à son IA, ou demander à être prévenu */
  const inv = ajInv(), faire = ko ? `${code === "clfail" ? "" : `<p class="ga-err">${esc(ajDit(gState.err, code))}</p>`}${code === "clfail" ? btn(" cta", "g-clretry", J.ami && clCfg().ami ? "Refaire l'écoute" : inv ? "Réessayer" : "Redemander à Claude") + (tel && !/écoute|PC|YouTube/i.test(J.clErr || "") ? btn(" sec", "gm-prep", "Finir avec Gemini") : "") : code === "clnone" && !clOn() ? btn(" cta", "aj-recu", "J'ai une invitation") + btn(" sec", "go", "Brancher Claude", regl) : code === "iakey" ? btn(" cta", "ia-chg", "Changer la clé Gemini") : inv && code === "ghkey" ? btn(" cta", "aj-demande-inv", `${I.share}Demander une invitation`) + btn(" sec", "aj-recu", "J'ai une invitation") : btn(" cta", "g-retry", "Réessayer") + (/^gh/.test(code) && !inv ? btn(" sec", "go", "Vérifier la clé GitHub", regl) : "")}`
    : gState.wait ? `<p class="ga-p ga-wait">${esc(ajDit(gState.wait.msg, gState.code))} Rien n'est perdu : l'analyse reprend toute seule <b>${gWaitTxt()}</b>.</p>${gState.code === "iaquota" ? "" : btn(" sec", "g-retry", "Reprendre maintenant")}`
    : ami ? iaSection()
    : `<p class="ga-p">${J.req?.cl?.st === "prof" ? "Les fiches de Claude sont là. Gemini les note et les corrige, sans toucher à ton quota. Compte quelques minutes, l'app ouverte." : J.up?.done ? "Tu peux fermer l'app : tout continue sans elle." : "L'iPhone met l'envoi en pause quand l'app passe derrière. S'il est coupé, il reprend où il s'était arrêté."}</p>${inv && S.some(x => x.id === "pc" && x.s === "run" && x.note) ? btn(" sec", "aj-pc", `${I.share}Demander ${esc(ajA())} d'allumer son PC`) : ""}${J.ami && J.up?.done && !J.draft && !J.byCl ? iaOn() ? blocs("analyse") : iaSection() : blocs("analyse")}`;
  ecris(B + `<header class="top"><div><h1${nom.length > 28 ? ` style="font-size:${nom.length > 60 ? 24 : 28}px"` : ""}>${esc(nom)}</h1><p class="sub" id="ga-sub" data-t="${esc(d)}">${esc(d)}</p></div></header>
    <div class="ga" data-sig="${esc(gSig(J))}">
      <div class="card ga-c">${ko ? "" : `<div class="ga-bar va"><i style="transform:scaleX(${gPct(J)})"></i></div>`}
        <ol class="ga-steps">${S.map(x => `<li class="${x.s}"><span class="ga-ic">${ic[x.s]}</span><span>${esc(x.n)}${x.up ? `<small>${upTxt(x.up)}</small>` : x.why || x.note ? `<small>${esc(x.why || x.note)}</small>` : ""}</span></li>`).join("")}</ol></div>
      ${faire}</div>
    ${gQueue().length ? `<section class="sec"><h2>À suivre</h2><div class="list ga-q">${gQueue().map((x, i) => `<div class="li noic"><span><b>${esc(gQLabel(x))}</b><span>${i === 0 ? "juste après" : `dans ${i + 1}`}</span></span><button class="linkbtn" data-act="g-q-del" data-v="${i}" aria-label="Retirer de la file">Retirer</button></div>`).join("")}</div></section>` : ""}
    <details class="fk-plus ga-plus"${state.gaPlus ? " open" : ""}><summary>Plus</summary><div class="fk-pl">
      ${tel && !ko ? `${btn(" sec", "gm-prep", "Finir avec Gemini")}<p class="small">Si ça ne vient pas : le cours est déjà écouté, Gemini peut écrire les fiches, avec les mêmes contrôles.</p>` : ""}
      ${btn(" sec", "g-abort", "Abandonner l'analyse")}
      <p class="small">Tako écoute toute la vidéo, écrit les fiches en citant ce que dit l'instructeur, puis se relit. À l'arrivée, chaque ligne est recontrôlée : elle doit citer une phrase vraiment dite. Une demi-heure en général. ${inv ? `Tout passe par l'espace privé ${esc(ajDe())}.` : "Tout passe par ton dépôt GitHub privé : Whisper écoute, Claude écrit."}</p></div></details>`);
}

/* ce que font ses boutons */
agir({
  "g-retry": () => { gState.err = null; gState.wait = null; gState.rn = 0; gRun(); render(); },
  "g-abort": () => { gAbort(); gState.err = null; gState.busy = false; go("ecole", null); toast("Analyse abandonnée."); },
  /* 4.12 : la même voie que les amis (gemini.js) */
  "gm-prep": () => iaPrend(),
  "g-q-del": (b, {v}) => { const q = gQueue(); q.splice(+v, 1); gQSet(q); render(); toast("Retirée de la file."); },
  "g-clretry": () => { const J = gJob(); if (J) { ["clStop", "clErr", "noCl", "byCl", "fa", "fb", "tr", "dur", "trN", "draft", "holes"].forEach(x => delete J[x]); if (!clCfg().ami) delete J.ami; J.req.cl = {st:"send", at:Date.now(), jid:"k" + Date.now().toString(36), old:J.req.cl?.jid}; gSave(J); } gState.rn = 0; gState.err = null; gRun(); render(); }
});
page("ecole/analyse", renderAnalyse, {nom:"L'analyse", passe:1});
quand("analyse", gTick);
