/* Tako · recup.js (4.9) : Récupération et Ta semaine.
   « Améliore surtout ce qui date genre yagura ou autre » : jusque-là, Yagura était une tour dessinée au-dessus d'un tableau de sept lignes,
   et Ta semaine un autre tableau. Le calcul reste dans yagura.js ; ici, ce qu'on voit.
     le héros   dit l'état avant les mots : le feu, l'eau calme, la pause, la lune (aniEtat, anime.js) ;
     le cercle  ta fraîcheur, sur 10 : un segment par point, jamais plus que ce que l'état permet ;
     les jours  deux semaines derrière, six jours devant : quand tu seras le plus frais, d'après ce qui est prévu ;
     le corps   ce qui est encore fatigué (corps.js) ;
     le reste   ce que Tako regarde ne se montre que quand ça pèse. */
"use strict";

/* ---------- La fraîcheur, sur 10 ----------
   Chaque séance pèse ses minutes fois son effort (logLoad, core.js) et s'efface en quelques jours. On compare ce qu'il en reste le matin à
   tes quatre dernières semaines : 7 un matin ordinaire, 9 après du repos, 4 après trois jours très durs. Ce que Tako sait d'aujourd'hui
   (une nuit courte, des séries plus dures, une douleur) enlève des points, de moins en moins les jours suivants. C'est une estimation. */
const ET_TAU = 2.2, ET_PASSE = 13, ET_SUITE = 6, etReste = n => Math.exp(-Math.max(0, n - .4) / ET_TAU), etNote = z => 10 / (1 + (z / 1.35) ** 2.2);
const ET_SIG = {sommeil:w => w, forme:w => w, stress:() => .5, serie:() => 1, repos:() => .5, corps:w => .5 * w, fond:() => 1, perf:() => 1, montre:() => 1};
/* Le cercle ne contredit jamais le titre : « Allège » ne s'écrit pas à côté d'un cercle plein */
const ET_BORNE = {pousse:[8, 10], tiens:[4.6, 10], allege:[2.6, 4.4], recup:[1, 2.4]};
/* Ce que pèse une séance prévue : comme les cinq dernières fois, sinon sa durée et son effort habituel */
const etPrevu = (s, logs) => { const L = logs.filter(l => l.kind === s.id && logMin(l)).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 5).map(logLoad); return L.length ? ygAvg(L) : (num(s.dur) || 60) * RPE_DEF(s); };
/* Les jours, d'il y a deux semaines à dans six jours : {i, d, f : la fraîcheur du matin, fait : les séances faites, plan : celles qui restent} */
function etJours(st = ygState()){
  const t = today(), logs = allLogs(), m = loadsByDay(), U = {}, E = {}, FA = {}, PL = {}, k0 = Object.keys(m).sort()[0]; if (!st.etat || !k0) return [];
  logs.forEach(l => { if (l.date <= t && l.date >= addDays(t, -ET_PASSE) && logMin(l)) (FA[l.date] ||= []).push(S(l.kind)); });
  for (let i = -46; i <= ET_SUITE; i++) { const d = addDays(t, i), z = m[d], P_ = i < 0 ? [] : sessOn(d).filter(s => s.type !== "mobilite" && !(i === 0 && sessDone(s, t))); PL[i] = P_; U[i] = (z ? z.salle + z.combat + z.cardio : 0) + P_.reduce((a, s) => a + (E[s.id] ??= etPrevu(s, logs)), 0); }
  const F = i => { let f = 0; for (let n = 1; n <= 14; n++) f += (U[i - n] || 0) * etReste(n); return f; }, N = []; for (let i = -27; i <= 0; i++) if (dayDiff(addDays(t, i), k0) >= 5) N.push(F(i));
  if (N.length < 7) return []; /* pas encore de quoi comparer : aucun chiffre plutôt qu'un chiffre inventé */
  const norm = ygAvg(N), mal = st.sig.S.concat(st.sig.A).reduce((a, s) => a + (ET_SIG[s.k]?.(s.w || 1) || 0), 0) - (st.etat === "pousse" ? 1 : 0), [lo, hi] = ET_BORNE[st.etat];
  return Array.from({length:ET_PASSE + ET_SUITE + 1}, (_, j) => { const i = j - ET_PASSE, d = addDays(t, i), v = etNote(norm ? F(i) / norm : 0); return {i, d, f:clamp(i < 0 ? v : i ? v - mal * .5 ** i : clamp(v - mal, lo, hi), 1, 10), fait:FA[d] || [], plan:PL[i] || []}; });
}
const etFrais = J => Math.round(J.find(z => z.i === 0)?.f || 0);
/* Ce que compte le cercle : ta fraîcheur ; tant qu'il n'y a pas de quoi la mesurer, la forme notée ce matin, sinon les jours de séances déjà notés */
function etMesure(st, J){
  if (J.length) { const f = etFrais(J); return {v:f, n:10, t:`Fraîcheur ${f} sur 10`}; }
  const c = checkin(), f = st.etat && ckDone(c) ? Math.round(readiness(c)) : 0, j = Math.min(YG_JOURS, loadStats().days);
  return f ? {v:f, n:5, t:`Forme ${f} sur 5 ce matin`} : {v:j, n:YG_JOURS, t:`${st.etat || ygComp() ? "Tako apprend, " : ""}${j} jour${suPl(j)} sur ${YG_JOURS}`};
}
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
    return `<button class="et-c${z.i < 0 ? " av" : z.i ? " ap" : " auj"}${z.f < 4.6 ? " bas" : ""}" data-act="et-j" data-v="${z.i}" aria-pressed="${state.etJ === z.i}" aria-label="${esc(`${suCap(fmtDate(z.d, {weekday:"long", day:"numeric", month:"long"}))}, fraîcheur ${n} sur 10. ${L.length ? etNoms(L) : "Repos"}`)}"><i style="--f:${(z.f / 10).toFixed(3)}"></i><b>${n}</b><span>${z.i ? DAYN[pd(z.d).getDay()].slice(0, 3).toLowerCase() : "auj."}</span><small>${"<u></u>".repeat(Math.min(3, L.length))}</small></button>`; }).join("")}</div></div></section>`;
}
/* Un jour touché : la phrase et la colonne, sans redessiner la page */
function etPose(){ const k = view()?.querySelector(".et-k"); if (!k) return; const st = ygState(); k.querySelectorAll(".et-c").forEach(b => b.setAttribute("aria-pressed", String(state.etJ === +b.dataset.v))); const l = k.querySelector(".et-l"); l.innerHTML = etLigne(etJours(st), st); frTypo(l); }
/* La bande s'ouvre sur aujourd'hui ; redessinée, elle reste où le doigt l'a laissée */
function etAfter(){
  const r = view()?.querySelector(".et-j"); if (!r) { state.etX = null; return; } const a = r.querySelector(".auj"); r.scrollLeft = state.etX ?? a.offsetLeft - r.offsetLeft - 16; if (!r.dataset.p) { r.dataset.p = 1; r.addEventListener("scroll", () => { state.etX = r.scrollLeft; }, {passive:true}); }
  if (!calm() && !etAfter.vu) r.querySelectorAll(".auj,.ap").forEach((b, i) => b.firstChild.animate([{"--f":0, opacity:.3, transform:"scaleY(.4)"}, {opacity:1, transform:"none"}], {duration:460, delay:120 + i * 45, easing:"cubic-bezier(.2,.7,.2,1)", fill:"backwards"})); etAfter.vu = true;
}

/* ---------- La page ---------- */
const etRond = m => { const p = m.v / m.n; return `<span class="rond et-r" role="img" aria-label="${m.t}" style="--pp:${p.toFixed(3)}">${aniVu() ? "" : `<span class="rd-d">${luneHtml(p)}</span>`}${anneau("etat", p, {n:m.n, vif:1, or:false, w:aniVu() ? 2.6 : 0})}</span>`; };
const etHaut = (r, k, t, l, x = "") => `<section class="sec jr-prog et-p"><div class="hero-s">${r}<div class="hs-head"><span class="hs-k">${esc(k)}</span><h1 class="et-t">${rondNom(t).replace(/<br>/g, " <br>")}</h1></div>${l ? `<p class="hs-x">${esc(l)}</p>` : ""}${x}</div></section>`;
const etRetour = (tab, sub, t) => `<header class="top et-h"><button class="back" data-act="go" data-tab="${tab}"${sub ? ` data-sub="${sub}"` : ""}>${I.back}<span>${t}</span></button></header>`;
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
  const st = ygState(), J = etJours(st), m = etMesure(st, J), D = ygDecisions(), C = ygConflicts(), c = checkin(), ck = ckDone(c), sea = state.ygVia === "seances";
  view().innerHTML = `${etRetour(sea ? "seances" : "jour", "", sea ? "Séances" : "Le jour")}
  ${etHaut(etRond(m), m.t, ygTitre(st), ygLead(st))}
  <div class="yg-page"><div>
    ${etReglages(D, C)}${etBande(J, st)}${etRegarde(st)}
    <details class="cmore sec yg-ck" data-k="ygck"${state.cmore?.ygck ? " open" : ""}><summary><b>${ck ? "Ta nuit et ta forme" : "Ajouter ta nuit et ta forme"}</b><small>${ck ? `${sleepOf(c) != null ? hh(sleepOf(c)) + " de sommeil, " : ""}${esc(ckText(c))}` : "Deux touches, et c'est plus juste"}</small></summary>${checkinCard()}</details>
  </div><div>
    ${coCarte()}${ygForme(st.sig.N)}
    <button class="sm-l yg-sem" data-act="go" data-tab="jour" data-sub="bilan"><span><b>Ta semaine</b><small>Ce que tu as fait, et ce qui peut changer lundi</small></span>${I.chev}</button>
    ${ygPlusBas()}
  </div></div>`;
}
/* Dans Séances, deux tuiles au lieu de deux lignes de texte : comment tu es, et ce qui monte. Le même cercle, un segment par chose comptée */
function etTuiles(){
  if (debute()) return ""; /* 4.10 : deux cercles vides ne disent rien à qui commence */
  const st = ygState(), m = etMesure(st, etJours(st)), L = suAll().L.filter(t => ["up", "stuck", "down", "flat", "back"].includes(t.st)), up = L.filter(t => t.st === "up").length, ko = L.filter(t => t.st === "stuck" || t.st === "down").length, c = ygComp();
  const tuile = (act, id, p, n, v, t, s) => `<button class="et-q" ${act}><span class="et-m">${anneau(id, p, {n, w:7, or:false})}<b>${v}</b></span><span><b>${t}</b><small>${esc(s)}</small></span></button>`;
  return `<div class="et-2">${tuile(`data-act="go" data-tab="jour" data-sub="yagura"`, "etat-m", m.v / m.n, m.n, m.n === YG_JOURS ? "…" : m.v, "Récupération", c ? ygQuandComp(c) : {pousse:"Feu vert", tiens:"Suis ton plan", allege:"Allège aujourd'hui", recup:"En cours"}[st.etat] || "Tako apprend")}
    ${tuile(`data-act="go" data-tab="progres"`, "prog-m", L.length ? up / L.length : 0, clamp(L.length, 1, 40), L.length ? up : "–", "Progrès", !L.length ? "Après deux séances" : up ? `${up} sur ${L.length} monte${up > 1 ? "nt" : ""}` : ko ? `${ko} bloque${ko > 1 ? "nt" : ""}` : "Stable")}</div>`;
}
/* La carte de Le jour, pour qui l'affiche (« Choisir ce que cette page affiche ») */
function ygCard(){
  const st = ygState(), m = etMesure(st, etJours(st)), n = ygDecisions().filter(d => d.on && d.type !== "sommeil").length;
  return `<button class="card yg-card" data-act="go" data-tab="jour" data-sub="yagura"><span class="et-m">${anneau("etat-m", m.v / m.n, {n:m.n, w:7, or:false})}<b>${m.n === YG_JOURS ? "…" : m.v}</b></span><span class="yg-hd"><b>${esc(ygTitre(st))}</b><span>${esc(ygLead(st))}</span>${n ? `<small>${n} réglage${suPl(n)} dans tes séances du jour</small>` : ""}</span>${I.chev}</button>`;
}

/* ============================== TA SEMAINE ==============================
   Le héros et le cercle disent combien, les colonnes disent quand, et seulement ensuite ce qui a progressé, ce qui coince et ce qui change. */
const smJour = x => { const n = pd(x).getDate(); return n === 1 ? "1er" : n; };
function smJours(B){
  const COL = {combat:"var(--gt)", salle:"var(--gs)", cardio:"var(--gc)"}, H = {}; allLogs().forEach(l => { if (l.date < B.mon || l.date > B.sun) return; const m = logMin(l), s = S(l.kind); if (m && COL[s.type]) (H[l.date] ||= []).push({m, s}); });
  const T = ["combat", "salle", "cardio"].filter(k => Object.values(H).flat().some(z => z.s.type === k)); if (!T.length) return "";
  const tot = Object.values(H).flat().reduce((a, z) => a + z.m, 0), d = B.usual && B.fin ? B.tot - B.usual : null;
  /* ce qui reste à faire se devine : une colonne pâle, à la hauteur de ce qui est prévu */
  const cols = Array.from({length:7}, (_, i) => { const x = addDays(B.mon, i), L = H[x] || [], n = L.reduce((a, z) => a + z.m, 0), j = suCap(DAYN[pd(x).getDay()].toLowerCase()), R = x < today() ? [] : sessOn(x).filter(s => s.type !== "mobilite" && !sessDone(s, x)), r = R.reduce((a, s) => a + (num(durDe(s, x)) || 60), 0);
    return {v:T.map(k => [L.filter(z => z.s.type === k).reduce((a, z) => a + z.m, 0) / 60, COL[k]]).concat([[r / 60, "color-mix(in srgb,var(--ink) 13%,transparent)"]]), big:[n ? suH(n) : r ? suH(r) : "Repos", !n && r ? "prévues" : ""], sub:n ? `${j} : ${etNoms(L.map(z => z.s))}` : r ? `${j} : ${etNoms(R)}` : j, l:DAYN[pd(x).getDay()].slice(0, 3).toLowerCase()}; });
  return `<section class="sec sm7"><h2>Jour par jour</h2><div class="su-k">${crv("sem7", {h:150, label:"Heures d'entraînement, jour par jour", big:[suH(tot), ""], sub:!B.fin ? "pour l'instant" : d == null ? "en tout" : Math.abs(d) < 25 ? "comme d'habitude" : `${suH(Math.abs(d))} de ${d > 0 ? "plus" : "moins"} que d'habitude`, cols, n:7, u:"h", keys:T.map(k => [({combat:"Tapis", salle:"Salle", cardio:"Cardio"})[k], COL[k]])})}</div></section>`;
}
function renderBilan(){
  setAccent("var(--nuit2)");
  const B = bilanWeek(), Pp = bilanProps(B), Y = YG(); (Y.bilans ||= {})[B.mon] = {...(Y.bilans[B.mon] || {}), seen:true}; persist();
  const yg = state.bilVia === "yagura", low = B.mus.filter(m => m.prio && m.done < m.lo), mo = x => fmtDate(x, {month:"long"}), per = `Du ${smJour(B.mon)}${mo(B.mon) === mo(B.sun) ? "" : ` ${mo(B.mon)}`} au ${smJour(B.sun)} ${mo(B.sun)}`;
  /* la semaine entière, même ce qui reste à faire : le cercle a un segment par séance */
  const jours = Array.from({length:7}, (_, i) => addDays(B.mon, i)), plan = jours.reduce((a, d) => a + sessOn(d).filter(s => s.type !== "mobilite").length, 0), ok = Object.values(B.plan).reduce((a, z) => a + z[0], 0), plein = plan > 0 && ok >= plan, p = plan ? ok / plan : 0;
  const M = Object.values(B.miss).flat(), lead = plein ? "Toutes tes séances sont faites. Bravo." : M.length ? `Manqué : ${M.slice(0, 3).map(x => x.replace(/ · /g, " ")).join(" ; ")}${M.length > 3 ? `, et ${M.length - 3} autre${suPl(M.length - 3)}` : ""}.` : B.fin ? "" : ok ? "Rien de manqué pour l'instant." : "La semaine commence.";
  const rond = `<span class="rond${plein ? " or" : ""}" role="img" aria-label="${ok} séance${suPl(ok)} sur ${plan}" style="--pp:${p.toFixed(3)}">${aniVu() ? "" : `<span class="rd-d">${luneHtml(p)}</span>`}${anneau("bilan", p, {n:plan || 12, vif:1, w:aniVu() ? 2.6 : 0})}</span>`;
  const ko = [...B.drop.slice(0, 3).map(n => ({n, v:"En recul", s:"deux séances de suite"})), ...(low.length && B.plan.salle[0] ? [{n:"Pas assez de séries", v:suCap(ygEt(low.map(m => m.n.toLowerCase())))}] : []), ...B.pains.map(([n, l]) => ({n:"Douleur", v:`${n}, ${l}`}))], kg = B.ws.d;
  const cor = [...(B.sleep != null ? [[hh(Math.round(B.sleep * 4) / 4), "de sommeil"]] : []), ...(B.ready != null ? [[`${f1(B.ready)}<small> / 5</small>`, "forme du matin"]] : []), ...(kg != null ? [[Math.abs(kg) < .05 ? "Stable" : `${kg > 0 ? "+" : "−"}${f1(Math.abs(kg))}<small> kg</small>`, "ton poids"]] : [])];
  view().innerHTML = `${etRetour("jour", yg ? "yagura" : "", yg ? "Récupération" : "Le jour")}
  ${etHaut(rond, per, !plan && !B.tot ? "Ta semaine" : plein ? "Semaine complète" : plan ? [`${ok} séance${suPl(ok)}`, `sur ${plan}`] : suH(B.tot), plan ? lead : B.tot ? "d'entraînement, sans rien de prévu." : `Rien de noté ${B.fin ? "cette semaine" : "pour l'instant"}.`)}
  <div class="yg-page yg-pb"><div>
    ${smJours(B)}
    ${B.rec.length ? `<section class="sec"><h2>Tes records</h2>${ygRows(B.rec.slice(0, 5))}${B.rec.length > 5 ? `<p class="small">Et ${B.rec.length - 5} autre${suPl(B.rec.length - 5)}, dans Progrès.</p>` : ""}</section>` : ""}
    ${cor.length ? `<section class="sec"><h2>Ton corps</h2><div class="su-k sm-c">${cor.map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join("")}</div></section>` : ""}
  </div><div>
    ${B.fin ? `<section class="sec"><h2>La semaine prochaine</h2><div class="yg-ds">${Pp.length ? Pp.map(p => `<div class="yg-dec col${p.st === false ? " off" : ""}"><div><b>${esc(p.t)}</b><small>${esc(p.why)}</small></div>${p.id === "assid" ? "" : p.st == null ? `<div class="yg-two"><button class="btn sm sec" data-act="bil-no" data-v="${p.id}">Non</button><button class="btn sm" data-act="bil-ok" data-v="${p.id}">Oui</button></div>` : `<span class="yg-tag">${p.st ? "Appliqué" : "Refusé"}</span>`}</div>`).join("") : `<div class="yg-dec"><div><b>Rien à changer</b><small>Garde le même programme.</small></div></div>`}</div></section>` : ""}
    ${foSemaine(B.mon).length ? `<section class="sec"><h2>Ce que Tako a changé</h2>${ygRows(foSemaine(B.mon).map(z => ({n:z.n, v:z.v})))}</section>` : ""}
    ${ko.length ? `<section class="sec"><h2>Ce qui coince</h2>${ygRows(ko)}</section>` : ""}
    ${B.fin ? "" : `<p class="small sm-fin">Dimanche soir, Tako te proposera ici les réglages de la semaine suivante.</p>`}
    <button class="sm-l yg-sem" data-act="go" data-tab="progres"><span><b>Progrès</b><small>${esc(suResume())}</small></span>${I.chev}</button>
  </div></div>`;
}
function etClick(a, b){ if (a !== "et-j") return false; const v = +b.dataset.v; state.etJ = state.etJ === v ? null : v; hap("tap"); etPose(); return true; }
