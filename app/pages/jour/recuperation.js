/* Tako · pages/jour/recuperation.js
   Récupération : ta fraîcheur, les jours qui viennent, et ton corps.
   (4.9) « Améliore surtout ce qui date genre yagura ou autre » : jusque-là, c'était une tour dessinée au-dessus d'un tableau de
   sept lignes. Le calcul est dans calculs/recuperation.js ; ici, ce qu'on voit.
     le héros   dit l'état avant les mots : le feu, l'eau calme, la pause, la lune (aniEtat, heros.js) ;
     le cercle  ta fraîcheur, sur 10 : un segment par point, jamais plus que ce que l'état permet ;
     les jours  deux semaines derrière, six jours devant : quand tu seras le plus frais, d'après ce qui est prévu ;
     le corps   ce qui est encore fatigué (corps.js) ;
     le reste   ce que Tako regarde ne se montre que quand ça pèse. */
"use strict";
/* Prévenir une fois par jour, et à chaque changement des réglages */
function ygNotify(){
  if (state.tab !== "jour" || state.sub || wday() !== today()) return;
  ygTick();
  const D = ygDecisions().filter(d => d.on), Y = YG(), sig = D.map(d => d.id).join(",");
  if (!D.length || Y.seen[today()] === sig) return;
  Y.seen = {[today()]:sig}; const why = ygState().sig.S.concat(ygState().sig.A).map(s => s.t).join(" "); ygLog(`${D.map(d => d.t).join(" · ")}.${why ? " Pourquoi : " + why : ""}`); persist();
  const e = ygState().etat, cm = ygComp(); setTimeout(() => toast(`Tako ${cm ? (cm.days ? "règle ton affûtage" : "te souhaite une bonne compétition") : e === "recup" ? "a lancé une récupération" : "a allégé ta journée"}${cm && !cm.days ? "." : ` : ${D.length} réglage${D.length > 1 ? "s" : ""}.`}`, "Voir", () => go("jour", "yagura")), 600);
}
const ygOff = () => isRestOn(today());
const ygQuandComp = c => c.days > 1 ? `Compét dans ${c.days} jours` : c.days ? "Compét demain" : "Jour de compét";
function ygTitre(st){
  const c = ygComp(); if (c) return ygQuandComp(c);
  return !st.etat ? "Tako apprend" : st.etat === "recup" ? ETATS.recup.t : ygOff() ? st.etat === "allege" ? "Repose-toi" : "Jour de repos" : ETATS[st.etat].t;
}
function ygLead(st){
  const c = ygComp(), L = st.sig.S.concat(st.sig.A), why = suCap(ygEt(L.slice(0, 3).map(s => s.c))), off = ygOff();
  if (c) return c.days ? `Moins de volume, même intensité, pour arriver frais.${st.etat === "allege" || st.etat === "recup" ? ` ${why} : Tako en tient compte aussi.` : ""}` : "Le travail est fait : échauffe-toi, mange tôt, et fais-toi confiance.";
  if (!st.etat) { const n = loadStats().days, r = YG_JOURS - n; return n ? `Encore ${r} jour${suPl(r)}, et Tako saura te dire quand lever le pied. Tu n'as rien à remplir : tes séances suffisent.` : "Après deux semaines de séances notées, Tako te dira quand lever le pied. Rien d'autre à remplir."; }
  return st.etat === "pousse" ? off ? "Tu es au-dessus de ta normale : ta prochaine séance peut être plus dure." : "Tu es au-dessus de ta normale : vise le haut de tes fourchettes, et donne plus au tapis."
    : st.etat === "allege" ? off ? `${why} : profite vraiment de ce jour de repos.` : `${why} : garde tes charges, fais moins de volume.`
    : st.etat === "recup" ? `${L.length ? `${why}, et ça dure : moins` : "Moins"} de volume pendant quelques jours, sans arrêter.`
    : L.length ? `${why} : un signe isolé, pas de quoi changer ton plan.` : ckDone(st.sig.c) ? "Aucun signe de fatigue, ni dans tes séances ni ce matin." : "Aucun signe de fatigue dans tes séances.";
}
/* L'état en une ligne, pour Séances */
function ygLigne(){
  const st = ygState(), c = ygComp(); return c ? c.days ? `Affûtage : ${ygQuandComp(c).toLowerCase()}` : "Jour de compét"
    : {pousse:"En forme : feu vert", tiens:"Fatigue normale : suis ton plan", allege:"Fatigue élevée : allège aujourd'hui", recup:"Récupération en cours"}[st.etat] || "Tako lira ta fatigue après deux semaines de séances";
}
const ygMin = d => allLogs().reduce((a, l) => a + (l.date === d ? logMin(l) : 0), 0);
/* D'où ça vient : ce que Tako a regardé, en mots, à côté de ton habitude ; ce qui pèse aujourd'hui passe en premier */
function ygFaits(st){
  const g = st.sig, N = g.N, F = [], dit = new Set(g.S.concat(g.A).map(s => s.k)), add = (k, n, v, s = "") => F.push({k, n, v, s, ko:dit.has(k)});
  if (g.sh != null) add("sommeil", "Sommeil", hh(g.sh), N.n >= 5 ? `${hh(Math.round(N.sleep * 4) / 4)} d'habitude` : "");
  if (g.r != null) add("forme", "Forme ce matin", `${f1(g.r)} sur 5`, N.calib ? "" : `${f1(N.ready)} d'habitude`);
  if (dit.has("stress")) add("stress", "Stress", g.c.stress === 1 ? "Énorme" : "Élevé");
  if (dit.has("fond")) add("fond", "Forme sur 7 jours", `${f1(g.r7)} sur 5`, `${f1(N.ready)} d'habitude`);
  if (loadStats().days) { const q = g.L.ratio, m = [1, 2, 3].reduce((a, i) => a + ygMin(addDays(today(), -i)), 0), t = m ? `${suH(m)} d'entraînement` : "Aucune séance";
    add("charge", "3 derniers jours", q == null ? t : q > 1.4 ? "Plus durs" : q > 1.15 ? "Un peu plus durs" : q < .75 ? "Plus légers" : "Comme d'habitude", q == null ? "" : t.toLowerCase());
    add("repos", "Dernier repos", !g.suite ? "Hier" : g.suite > 5 ? `Il y a ${g.suite + 1} jours` : suCap(fmtDate(addDays(today(), -g.suite - 1), {weekday:"long"})), g.suite > 1 ? `${g.suite} jours d'affilée` : ""); }
  if (g.R) add("serie", "Séries à la salle", g.R.d <= -.7 ? "Plus dures" : g.R.d >= .9 ? "Plus faciles" : "Comme d'habitude", `${f1(g.R.r)} rep${g.R.r >= 2 ? "s" : ""} en réserve`);
  if (allLogs().some(l => l.sets)) add("perf", "Charges", g.pd.length ? `${g.pd.length} en recul` : "Aucune en recul", g.pd.slice(0, 3).join(", "));
  const pn = activePains(); add("corps", "Douleurs", pn.length ? pn.map(p => `${painN(p)} ${painLevel(p)}/10`).join(" ; ") : "Aucune notée");
  if (dit.has("montre")) add("montre", "Ta montre", "Le confirme", g.A.find(s => s.k === "montre").t.replace(/^[^:]*: |\.$/g, ""));
  return F.sort((a, b) => b.ko - a.ko);
}
const ygRows = F => `<div class="yg-fs">${F.map(f => `<div${f.ko ? ` class="ko"` : ""}><span>${esc(f.n)}</span><b>${esc(f.v)}${f.s ? `<small>${esc(f.s)}</small>` : ""}</b></div>`).join("")}</div>`;
/* La forme du matin sur six semaines, pour ceux qui la notent */
function ygForme(N){
  const L = []; for (let i = 41; i >= 0; i--) { const d = addDays(today(), -i), c = checkin(d), r = readiness(c); if (r != null) L.push({d, r, h:sleepOf(c)}); }
  if (L.length < 8) return ""; const d0 = L[0].d; L.forEach(z => { z.m = ygAvg(L.filter(y => { const k = dayDiff(z.d, y.d); return k >= 0 && k < 7; }).map(y => y.r)); });
  return `<section class="sec"><h2>Ta forme du matin</h2><div class="su-k">${crv("forme", {h:150, label:"Forme du matin, moyenne sur 7 jours", big:[f1(L[L.length - 1].m), "sur 5"], sub:"ta moyenne sur 7 jours", pad:.3, d0, goal:N.calib ? null : {y:Math.round(N.ready * 10) / 10, t:"ta normale"}, raw:L.map(z => ({x:dayDiff(z.d, d0), y:z.r})),
    pts:L.map(z => ({x:dayDiff(z.d, d0), y:z.m, big:[f1(z.m), "sur 5"], sub:`${fmtDate(z.d, {weekday:"long", day:"numeric", month:"long"})} : ${f1(z.r)} ce matin-là${z.h ? `, ${hh(z.h)} de sommeil` : ""}`}))})}</div></section>`;
}
/* Ce que Tako a le droit de régler : un interrupteur par sujet (avant : « Auto », « Plan » et « Toi ») */
const YG_DROITS = [["salle","La salle","Moins de séries quand tu fatigues, une de plus quand tout va bien"],["tapis","Le tapis","Technique au lieu de rounds durs les jours de fatigue"],["cardio","Le cardio","Zone 2 à la place d'un fractionné"],["recup","La récupération","Cinq jours plus légers quand la fatigue dure"],["sommeil","Le sommeil","Le nombre d'heures à viser la nuit suivante"]];
function ygPlusBas(){
  const Y = YG(), tg = (act, v, t, s, on, cl = "") => `<button class="li noic ${cl}" data-act="${act}" data-v="${v}" aria-pressed="${on}"><span><b>${t}</b><span>${s}</span></span><span class="tgl${on ? " on" : ""}" aria-hidden="true"></span></button>`;
  return `<details class="fk-plus yg-plus"${state.fkPlus === "yagura" ? " open" : ""}><summary>Plus</summary>
    <h3 class="su-h3">Ce que Tako peut régler</h3><div class="list">${YG_DROITS.map(([k, n, s]) => tg("yg-lock", k, n, s, !Y.lock[k], "yg-k")).join("")}</div>
    <h3 class="su-h3">Sur Le jour</h3><div class="list">${tg("jour-card", "yagura", "Ta récupération", "Ton état du jour, sous ta séance", !jh("yagura"))}${tg("jour-card", "checkin", "Le bilan du matin", "Sommeil et forme en deux touches", !jh("checkin"))}</div>
    <h3 class="su-h3">Son journal</h3>${Y.log.length ? `<ol class="yg-log">${Y.log.slice(0, 10).map(l => `<li><span>${esc(suCap(fmtDate(l.d, {weekday:"long", day:"numeric", month:"long"})))}, ${esc(l.at)}</span><p>${esc(l.t)}</p></li>`).join("")}</ol>` : `<p class="small">Chaque réglage s'écrira ici, avec sa raison.</p>`}</details>`;
}
function ygAfter(){ etAfter(); ygNotify(); }
const etJour = z => z.i === 0 ? "aujourd'hui" : z.i === 1 ? "demain" : z.i === -1 ? "hier" : DAYN[pd(z.d).getDay()].toLowerCase(), etNoms = L => ygEt([...new Set(L.map(s => s.name.replace(/ · /g, " ")))]);
/* Ce que ces jours disent : quand forcer, et le jour qui sera lourd */
function etPhrase(J, st){
  const A = J.filter(z => z.i >= 0 && z.plan.length), H = J.filter(z => z.i > 0); if (!A.length) return ["Rien de prévu dans les six jours qui viennent.", "Tu seras frais dès demain."];
  const lourd = A.filter(z => z.i && z.f < 4.6).sort((a, b) => a.f - b.f)[0], dit = z => z ? `${suCap(etJour(z))} sera le plus lourd : ${z.plan.some(s => s.type === "combat") ? "roule léger" : "garde de la marge"}.` : "";
  if (st.etat === "allege" || st.etat === "recup") { const z = H.find(z => z.f >= 6); return z ? [`De nouveau frais ${etJour(z)}, si tu lèves le pied.`, ""] : ["La fatigue restera toute la semaine à ce rythme.", "Enlève une séance, ou décale-la."]; }
  const top = A.reduce((a, z) => z.f > a.f + .25 ? z : a); return [top.i ? `Ton jour le plus frais : ${etJour(top)}.` : "Ton jour le plus frais, c'est aujourd'hui.", dit(lourd)];
}
function etLigne(J, st){
  const z = J.find(z => z.i === state.etJ), [a, b] = !z ? etPhrase(J, st) : [`${suCap(z.i && Math.abs(z.i) > 1 ? fmtDate(z.d, {weekday:"long", day:"numeric"}) : etJour(z))} : ${Math.round(z.f)} sur 10${z.i < 0 ? " ce matin-là" : z.i ? " au réveil" : ""}.`, z.i > 0 ? z.plan.length ? `Prévu : ${etNoms(z.plan)}.` : "Repos." : [z.fait.length ? `${z.i ? "" : "Fait : "}${etNoms(z.fait)}.` : z.i ? "Repos." : "", z.i || !z.plan.length ? "" : `${z.fait.length ? "Reste" : "Prévu"} : ${etNoms(z.plan)}.`].filter(Boolean).join(" ")];
  return `<b>${esc(a)}</b>${b ? ` <span>${esc(b)}</span>` : ""}`;
}
/* Une colonne par jour, qu'on touche ; en glissant vers la droite, les deux semaines d'avant */
function etBande(J, st){
  if (!J.length) return "";
  return `<section class="sec et-s"><h2>Les jours qui viennent</h2><div class="su-k et-k"><p class="et-l" role="status">${etLigne(J, st)}</p><div class="et-j" role="group" aria-label="Ta fraîcheur, jour par jour">${J.map(z => { const n = Math.round(z.f), L = z.i < 0 ? z.fait : z.fait.concat(z.plan);
    return `<button class="et-c${z.i < 0 ? " av" : z.i ? " ap" : " auj"}${z.f < 4.6 ? " bas" : ""}" data-act="et-j" data-v="${z.i}" aria-pressed="${state.etJ === z.i}"><span class="vh">${esc(`${suCap(fmtDate(z.d, {weekday:"long", day:"numeric", month:"long"}))}, fraîcheur ${n} sur 10. ${L.length ? etNoms(L) : "Repos"}`)}</span><i aria-hidden="true" style="--f:${(z.f / 10).toFixed(3)}"></i><b aria-hidden="true">${n}</b><span aria-hidden="true">${z.i ? DAYN[pd(z.d).getDay()].slice(0, 3).toLowerCase() : "auj."}</span><small>${"<u></u>".repeat(Math.min(3, L.length))}</small></button>`; }).join("")}</div></div></section>`;
}
/* Un jour touché : la phrase et la colonne, sans redessiner la page */
function etPose(){ const k = view()?.querySelector(".et-k"); if (!k) return; const st = ygState(); k.querySelectorAll(".et-c").forEach(b => b.setAttribute("aria-pressed", String(state.etJ === +b.dataset.v))); const l = k.querySelector(".et-l"); l.innerHTML = etLigne(etJours(st), st); frTypo(l); }
/* La bande s'ouvre sur aujourd'hui ; redessinée, elle reste où le doigt l'a laissée */
function etAfter(){
  const r = view()?.querySelector(".et-j"); if (!r) { state.etX = null; return; } const a = r.querySelector(".auj"); r.scrollLeft = state.etX ?? a.offsetLeft - r.offsetLeft - 16; if (!r.dataset.p) { r.dataset.p = 1; r.addEventListener("scroll", () => { state.etX = r.scrollLeft; }, {passive:true}); }
  if (!calm() && !etAfter.vu) r.querySelectorAll(".auj,.ap").forEach((b, i) => b.firstChild.animate([{"--f":0, opacity:.3, transform:"scaleY(.4)"}, {opacity:1, transform:"none"}], {duration:460, delay:120 + i * 45, easing:"cubic-bezier(.2,.7,.2,1)", fill:"backwards"})); etAfter.vu = true;
}

/* ---------- La page ---------- */
/* 5.0 : le mot dit l'état, une barre dit combien (k : son nom, p : sa part, n : ses segments) */
const etHaut = (k, p, n, t, l) => `<section class="sec jr-prog et-p"><div class="hero-s"><h1 class="mot">${esc(t)}</h1><p class="et-n"><span>${esc(k)}</span>${anneau("etat", p, {n, vif:1, or:false, barre:1})}</p>${l ? `<p class="hs-x">${esc(l)}</p>` : ""}</div></section>`;
const etRetour = () => `<header class="top et-h">${backTo("jour", "Le jour")}</header>`;
/* Ce que Tako a réglé aujourd'hui, et de quoi l'annuler */
const etReglages = (D, C) => `${D.length ? `<section class="sec"><h2>Ce que ça change</h2><div class="yg-ds">${D.map(d => { const [a, b] = ygNet(d); return `<div class="yg-dec${d.on ? "" : " off"}"><div><b>${esc(a)}</b>${b ? `<p>${esc(b)}</p>` : ""}<small>${esc(d.why)}</small></div>${d.locked ? `<span class="yg-tag">Coupé</span>` : `<button class="yg-btn" data-act="yg-off" data-v="${d.id}" aria-label="${d.off ? "Rétablir" : "Annuler"} : ${esc(a)}">${d.off ? "Rétablir" : "Annuler"}</button>`}</div>`; }).join("")}</div></section>` : ""}
  ${C.length ? `<section class="sec"><h2>À surveiller</h2><div class="yg-ds">${C.map(x => `<div class="yg-dec"><div><b>${esc(x.n)}</b><small>${esc(x.t)}</small></div><button class="yg-btn" data-act="open" data-k="${x.k}" aria-label="Ouvrir la séance : ${esc(x.n)}">Voir</button></div>`).join("")}</div></section>` : ""}`;
/* Ce que Tako regarde : en clair quand ça pèse, sinon plié sous une phrase */
function etRegarde(st){
  if (!st.etat) return ""; const F = ygFaits(st), ko = F.filter(f => f.ko), ok = F.filter(f => !f.ko), nom = ok.map(f => f.n.charAt(0).toLowerCase() + f.n.slice(1));
  return `${ko.length ? `<section class="sec"><h2>Ce qui pèse</h2>${ygRows(ko)}</section>` : ""}${ok.length ? `<details class="cmore sec et-w" data-k="etw"${state.cmore?.etw ? " open" : ""}><summary><b>${ko.length ? "Le reste est normal" : "Tout est normal"}</b><small>${esc(suCap(nom.slice(0, 4).join(", ")) + (nom.length > 4 ? "…" : ""))}</small></summary>${ygRows(ok)}</details>` : ""}`;
}
function renderYagura(){
  setAccent("var(--nuit2)");
  const st = ygState(), J = etJours(st), m = etMesure(st, J), D = ygDecisions(), C = ygConflicts(), c = checkin(), ck = ckDone(c);
  ecris(`${etRetour()}
  ${etHaut(m.t, m.v / m.n, m.n, ygTitre(st), ygLead(st))}
  <div class="yg-page"><div>
    ${etReglages(D, C)}${etBande(J, st)}${etRegarde(st)}
    <details class="cmore sec yg-ck" data-k="ygck"${state.cmore?.ygck ? " open" : ""}><summary><b>${ck ? "Ta nuit et ta forme" : "Ajouter ta nuit et ta forme"}</b><small>${ck ? `${sleepOf(c) != null ? hh(sleepOf(c)) + " de sommeil, " : ""}${esc(ckText(c))}` : "Deux touches, et c'est plus juste"}</small></summary>${checkinCard()}</details>
  </div><div>
    ${coCarte()}${ygForme(st.sig.N)}
    <button class="sm-l yg-sem" data-act="go" data-tab="jour" data-sub="bilan"><span><b>Ta semaine</b><small>Ce que tu as fait, et ce qui peut changer lundi</small></span>${I.chev}</button>
    ${ygPlusBas()}
  </div></div>`);
}
/* Dans Séances, deux tuiles au lieu de deux lignes de texte : comment tu es, et ce qui monte. Le même cercle, un segment par chose comptée */
function etTuiles(){
  if (debute()) return ""; /* 4.10 : deux cercles vides ne disent rien à qui commence */
  const st = ygState(), m = etMesure(st, etJours(st)), L = suAll().L.filter(t => ["up", "stuck", "down", "flat", "back"].includes(t.st)), up = L.filter(t => t.st === "up").length, ko = L.filter(t => t.st === "stuck" || t.st === "down").length, c = ygComp();
  const tuile = (act, id, p, n, v, t, s) => `<button class="et-q" ${act}><span class="et-m">${anneau(id, p, {n, w:7, or:false})}<b>${v}</b></span><span><b>${t}</b><small>${esc(s)}</small></span></button>`;
  return `<div class="et-2">${tuile(`data-act="go" data-tab="jour" data-sub="yagura"`, "etat-m", m.v / m.n, m.n, m.n === YG_JOURS ? "…" : m.v, "Récupération", c ? ygQuandComp(c) : {pousse:"Feu vert", tiens:"Suis ton plan", allege:"Allège aujourd'hui", recup:"En cours"}[st.etat] || "Tako apprend")}
    ${tuile(`data-act="go" data-tab="progres"`, "prog-m", L.length ? up / L.length : 0, clamp(L.length, 1, 40), L.length ? up : "–", "Progrès", !L.length ? "Après deux séances" : up ? `${up} sur ${L.length} monte${up > 1 ? "nt" : ""}` : ko ? `${ko} bloque${ko > 1 ? "nt" : ""}` : "Stable")}</div>`;
}
function etClick(a, b){ if (a !== "et-j") return false; const v = +b.dataset.v; state.etJ = state.etJ === v ? null : v; hap("tap"); etPose(); return true; }

/* ce que font ses boutons */
agir({
  "yg-off": (b, {v}) => { const Y = YG(), o = (Y.off[today()] ||= {}), dd = ygDecisions().find(z => z.id === v); o[v] = !o[v]; if (v === "recup" && o[v]) Y.recup = null; ygState.memo = null;
      ygLog(`${o[v] ? "Tu as annulé" : "Tu as rétabli"} : ${dd ? dd.t.charAt(0).toLowerCase() + dd.t.slice(1) : v}.`); Y.seen[today()] = ygDecisions().filter(z => z.on).map(z => z.id).join(","); persist(); render(); toast(o[v] ? "Réglage annulé. Ton plan reprend." : "Réglage rétabli."); },
  "yg-lock": (b, {v}) => { const Y = YG(), was = !!Y.lock[v], nm = ({salle:"la salle", tapis:"le mode du tapis", cardio:"le cardio", sommeil:"le sommeil visé", recup:"la récupération"})[v] || v; if (was) delete Y.lock[v]; else Y.lock[v] = true; if (v === "recup" && !was) Y.recup = null; ygState.memo = null;
      ygLog(was ? `Tu as rendu ${nm} à Tako.` : `Tu as coupé ${nm} : Tako n'y touche plus.`); persist(); render(); toast(was ? `Tako règle de nouveau ${nm}.` : `Tako ne touchera plus à ${nm}.`); }
});
famille("et-", etClick);
quand("dessine", ygAfter, 20);
page("jour/yagura", renderYagura, {nom:"Récupération", affiche: () => aniR(aniEtat(), "etat")});
bloc("seances", etTuiles);
offre("trouver", () => ({t:"Récupération", mots:"yagura fatigue fraicheur frais sommeil tour forme repos alleger lever pied muscle serie corps silhouette courbature", a:`data-act="go" data-tab="jour" data-sub="yagura"`, s:() => ygLigne()}));
