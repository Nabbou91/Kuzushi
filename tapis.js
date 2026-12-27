/* ============================== LE TAPIS SANS RIEN REMPLIR (2.141) ==============================
   Personne ne note un cours en sortant du vestiaire. Un cours prévu dans la semaine se compte donc tout seul le lendemain, avec sa
   durée habituelle ; Aujourd'hui le dit (« Hier : Grappling, compté ») et un toucher l'enlève s'il n'a pas eu lieu.
   Jamais le jour même, jamais avant la première ouverture de cette version, jamais par-dessus ce qui est déjà noté.
   Après trois jours sans ouvrir l'app (vacances, blessure), Tako ne suppose rien : il demande, une fois.
   Données : un journal ordinaire {kind, date, done, minutes, auto:true} ; P().matAuto === false coupe tout ;
   P().matSkip[date] = true ou {id:1} : pas venu ; DB.meta.vu : dernier jour où l'app a été ouverte. */
"use strict";
const matAutoOn = () => P().matAuto !== false;
const matPlan = d => sessOn(d).filter(s => s && s.type === "combat");
const matOff = (d, id) => { const z = (P().matSkip || {})[d]; return z === true || !!(z && z[id]); };
function matSkipSet(d, id, on){
  const M = P().matSkip ||= {}; let z = M[d]; if (z === true) z = Object.fromEntries(matPlan(d).map(s => [s.id, 1])); z = {...(z || {})};
  if (on) z[id] = 1; else delete z[id]; if (Object.keys(z).length) M[d] = z; else delete M[d];
  Object.keys(M).forEach(k => { if (k < addDays(today(), -60)) delete M[k]; });
}
/* La durée d'un cours, comme d'habitude : le milieu des cinq dernières notées à la main, sinon celle de la séance */
function matUsual(s){ const v = allLogs().filter(l => l.kind === s.id && !l.auto && num(l.minutes)).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 5).map(l => num(l.minutes)).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : num(s.dur) || 90; }
const matPut = (d, s) => putLog({kind:s.id, date:d, done:true, minutes:matUsual(s), auto:true});
/* Le journal du jour qu'on complète à la main : il n'est plus « compté tout seul » */
const matEd = x => { const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}; delete d.auto; if (matOff(wday(), x.id)) matSkipSet(wday(), x.id, false); return d; };

/* Au démarrage, au retour dans l'app et au changement de jour. Rend vrai si quelque chose a changé. */
function matTick(){
  const t = today(), M = DB.meta, v = M.vu; if (v === t || !M.onboarded) return false;
  M.vu = t; persist(); if (!v || v > t) return false;
  const n = dayDiff(t, v), L = []; if (!matAutoOn()) return false;
  for (let i = Math.min(n, 21); i > 0; i--) { const d = addDays(t, -i); matPlan(d).forEach(s => { if (!getLog(d, s.id) && !matOff(d, s.id)) L.push([d, s.id]); }); }
  if (n > 2) { if (L.length) M.matAsk = {d:t, v, L}; return !!L.length; }
  L.forEach(([d, id]) => matPut(d, S(id))); if (L.length) M.matLast = {d:t, L}; delete M.matAsk; persist(); return !!L.length;
}

/* ---------- Aujourd'hui : ce qui a été compté, ou la question après une absence ---------- */
const matNames = L => { const N = [...new Set(L.map(([, id]) => S(id)?.name).filter(Boolean))]; return N.length > 1 ? `${N.slice(0, -1).join(", ")} et ${N[N.length - 1]}` : N[0] || ""; };
function matHier(){
  const M = DB.meta, A = M.matAsk, Z = M.matLast;
  if (A && dayDiff(today(), A.d) < 3) { const L = A.L.filter(([, id]) => S(id)); if (L.length) return `<section class="jw-c mt-ask"><div class="h2row"><h2>Tes derniers cours</h2></div><p>Tu n'as pas ouvert Tako depuis le ${esc(fmtDate(A.v, {weekday:"long", day:"numeric", month:"long"}))}. ${L.length > 1 ? `${L.length} cours étaient prévus` : "Un cours était prévu"} : ${esc(matNames(L))}. Tu y étais ?</p>
    <div class="mt-b"><button class="btn sm" data-act="mat-all">${L.length > 1 ? "Oui, à tous" : "Oui"}</button><button class="btn sm sec" data-act="mat-none">Non</button>${L.length > 1 ? `<button class="tbtn" data-act="mat-fix" data-v="ask">Choisir</button>` : ""}</div></section>`; }
  /* 2.146 : la séance de salle d'hier qui n'a pas été faite tient dans la même section (decHier, ranger.js) */
  const L = Z?.d === today() ? Z.L.filter(([, id]) => S(id)) : [], h = addDays(today(), -1), R = decHier(); if (!L.length && !R) return "";
  const days = [...new Set([...L.map(z => z[0]), ...(R ? [h] : [])])], t = days.length > 1 ? "Tes derniers jours" : days[0] === h ? "Hier" : DAYN[pd(days[0]).getDay()], quand = d => days.length > 1 ? `${d === h ? "hier" : DAYN[pd(d).getDay()].toLowerCase()}, ` : "";
  return `<section class="jw-c mt-h"><div class="h2row"><h2>${t}</h2>${L.length ? `<button class="tbtn" data-act="mat-fix">Corriger</button>` : ""}</div>
    <ul>${L.map(([d, id]) => { const l = getLog(d, id); return `<li style="--k:${colOf(S(id))}"><b>${esc(S(id).name)}</b><span>${quand(d)}${l ? l.auto ? "compté" : "fait" : "pas venu"}</span></li>`; }).join("")}${R ? `<li style="--k:${colOf(R.s)}"><b>${esc(R.s.name)}</b><span>${quand(h)}pas faite</span></li>` : ""}</ul>
    ${L.length && hintOnce("mat") ? `<p class="small">Tes cours prévus se comptent tout seuls le lendemain, pour que ta charge soit juste sans rien remplir. Corrige si tu n'y étais pas.</p>` : ""}${R ? R.b : ""}</section>`;
}
/* Corriger : un interrupteur par cours */
function matSheet(ask){
  const L = (sheetState.mat = (ask ? DB.meta.matAsk : DB.meta.matLast)?.L.filter(([, id]) => S(id)) || []), days = [...new Set(L.map(z => z[0]))]; if (!L.length) return;
  openSheet(`<h2>Tu y étais ?</h2>${days.map(d => `<section class="mt-d"><h3>${esc((t => t.charAt(0).toUpperCase() + t.slice(1))(fmtDate(d, {weekday:"long", day:"numeric", month:"long"})))}</h3>${L.filter(z => z[0] === d).map(([, id]) => { const on = !!getLog(d, id); return `<button class="mt-r" data-act="mat-tog" data-d="${d}" data-k="${id}" aria-pressed="${on}"><b>${esc(S(id).name)}</b><span class="tgl${on ? " on" : ""}" aria-hidden="true"></span></button>`; }).join("")}</section>`).join("")}
    <button class="btn block" style="margin-top:16px" data-act="mat-end">C'est bon</button>
    <button class="linkbtn mt-off" data-act="mat-auto">Ne plus compter tout seul</button>`, false);
}

/* ---------- « C'est fait » ---------- */
/* Un cours du jour se prépare avant l'heure, et se coche après. */
const matSoon = s => !pastDay() && matPlan(today()).some(z => z.id === s.id) && new Date().toTimeString().slice(0, 5) < clsStart();
function matFin(x, d){
  const a = wday().slice(0, 7) + "-01", n = matLogs(a, wday()).length, h = Math.round(matMin(a, wday()) / 60);
  return [[d.minutes, "min"], n > 1 ? [n, "cours ce mois-ci"] : [null], h > 1 && n > 1 ? [h, "h de tapis"] : [null]];
}
function matOk(id){
  const x = S(id), D = wday(), k = logId(D, id), had = DB.logs[k] ? JSON.parse(JSON.stringify(DB.logs[k])) : null; if (!x) return;
  const d = matEd(x); d.done = true; d.minutes ??= matUsual(x); putLog(d); if (D === today()) SFX.finish(); else hap("done"); render(); toTop();
  const undo = () => { if (had) DB.logs[k] = had; else delete DB.logs[k]; persist(); render(); };
  if (D !== today() || !finShow(x, matFin(x, d), undo, "Annuler")) toast(`${x.name} : c'est noté.`, "Annuler", undo);
}

/* ---------- La page d'un cours ----------
   Avant : de quoi se préparer. Après : un bouton. Le reste (durée, intensité, thèmes, note) attend dans « Préciser ». */
function matRows(x){
  const warm = S("avant-tapis") || sessions("mobilite").find(s => /tapis/i.test(s.name)), N = typeof jRevDue === "function" ? jRevDue().length : 0, pl = n => n > 1 ? "s" : "", pl0 = n => n > 1 ? `${n} autres` : "une autre";
  const row = (at, t, s) => `<button class="sm-l" ${at}><span><b>${t}</b><small>${s}</small></span>${I.chev}</button>`;
  return [warm && (warm.items || []).length ? row(`data-act="run" data-k="${warm.id}"`, "S'échauffer", `${esc(warm.name)}, ${phasesDur(mobPhases(warm))} min guidées`) : "",
    N ? row(`data-act="jx-rev"`, "Réviser ton jeu", `${N} question${pl(N)}, environ ${Math.max(1, Math.round(N * .3))} min`) : "",
    (T => T.length ? row(`data-act="dg-mien"`, "Driller", esc(T.slice(0, 2).map(z => z.c.n).join(", ") + (T.length > 2 ? ` et ${pl0(T.length - 2)}` : ""))) : "")(dgTravail()),
    row(`data-act="rnd-open" data-k="${x.id}"`, "Chrono de rounds", esc(rndTxt(rndSet())))].join("");
}
function renderCombat(x){
  const l = getLog(wday(), x.id), d = l || {kind:x.id, date:wday()}, done = sessDone(x), soon = !done && matSoon(x), off = !done && matOff(wday(), x.id), tags = d.tags || [], disc = discOf(x), mode = CATALOG.MODES[x.mode] || CATALOG.MODES.normal;
  const allTags = [...new Set([...(disc.tags || []), ...(x.tags || [])])], last = lastNotes(x, 1)[0], sits = typeof jeu === "function" ? jeu().s.filter(z => !z.x && z.id !== JROOT).map(z => z.n).slice(0, 16) : [];
  const J = allLogs().filter(j => { const s = S(j.kind); return s && s.type === "combat" && s.disc === x.disc && j !== l && (j.notes || j.tags?.length || j.sit?.length || j.techs?.length); }).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 20);
  const a = wday().slice(0, 7) + "-01", mn = matLogs(a, wday()).length, mh = Math.round(matMin(a, wday()) / 60), mois = pd(a).toLocaleDateString("fr-FR", {month:"long"});
  const ok = cls => `<button class="btn block ${cls} sl-go" data-act="mat-ok" data-k="${x.id}">${I.check}C'est fait</button>`;
  const plan = !pastDay() && matPlan(today()).some(z => z.id === x.id);
  view().innerHTML = `${sessBack()}${pastBanner()}
  <header class="top sl-h"><div><h1 style="${bigT(x.name, 44)}">${nomT(x.name)}</h1><p class="sub">${esc(disc.n)} · ${esc(mode.n.toLowerCase())} · ${num(x.dur) || 90} min</p></div><div class="sl-b">${decBtn(x)}<button class="ibtn" data-act="combat-edit" aria-label="Modifier">${I.pencil}</button></div></header>
  ${done ? doneLine(x, d) : soon ? "" : ok("cta") + (off ? `<p class="small sl-tip">Tu as dit que tu n'y étais pas.</p>` : plan && matAutoOn() && hintOnce("matp") ? `<p class="small sl-tip">Si tu oublies, Tako le comptera demain.</p>` : "")}
  ${(yd => yd ? `<div class="note yg-note-in"><b>Récupération :</b> ${esc(yd.t.split(" : ").slice(1).join(" : "))}. ${esc(yd.why)} <button class="linkbtn" data-act="yg-off" data-v="${yd.id}">Annuler</button></div>` : "")(ygMat(x.id))}
  ${last?.notes ? `<section class="sec mt-n"><h2>Ta dernière note</h2><p>${esc(last.notes)}</p><small>${esc(S(last.kind).name)}, ${esc(fmtDate(last.date, {weekday:"long", day:"numeric", month:"long"}))}</small></section>` : ""}
  ${pastDay() || done ? "" : `<section class="sec mt-p"><h2>${soon ? "Avant d'y aller" : "Sur place"}</h2><div class="sm-b">${matRows(x)}</div></section>`}
  ${soon ? ok("sec") : ""}
  <details class="cmore sec" data-k="matd"${state.cmore?.matd ? " open" : ""}><summary><b>Préciser</b><small>Durée, rounds, intensité, thèmes, notes</small></summary><div class="card mt-f">
    <div class="field"><label>Durée</label>${stepper(`data-act="m-step" data-f="minutes"`, d.minutes ?? matUsual(x), "min", -5, 5, "Durée en minutes", "numeric", "sm")}</div>
    <div class="field"><label>Rounds</label>${stepper(`data-act="m-step" data-f="rounds"`, d.rounds ?? "", d.rounds == null ? "pas notés" : "rounds", -1, 1, "Nombre de rounds", "numeric", "sm")}</div>
    <div class="field"><label>Intensité ressentie</label><div class="scale">${[1,2,3,4,5,6,7,8,9,10].map(v => `<button data-act="rpe" data-v="${v}" aria-pressed="${num(d.rpe) === v}">${v}</button>`).join("")}</div>
      <div class="scale-ends"><span>1 · très facile</span><span>10 · à fond</span></div></div>
    <div class="field"><label>Thèmes travaillés</label><div class="chips">${allTags.map(t => `<button class="chip" data-act="tag" data-v="${esc(t)}" aria-pressed="${tags.includes(t)}">${esc(t)}</button>`).join("")}<button class="chip" data-act="tag-new">${I.add}Autre</button></div></div>
    ${sits.length ? `<div class="field"><label>Dans ton jeu</label><div class="chips">${sits.map(n => `<button class="chip" data-act="msit" data-v="${esc(n)}" aria-pressed="${(d.sit || []).includes(n)}">${esc(n)}</button>`).join("")}</div></div>` : ""}
    <div class="field"><label for="mnotes">Ce que tu as appris, ce qui a coincé</label><textarea id="mnotes" data-mf="notes" placeholder="Ex. : passage en toreando, contrôler les genoux avant de passer.">${esc(d.notes || "")}</textarea></div>
    <p class="small">Tout est facultatif et s'enregistre tout seul.</p></div></details>
  ${mn > 1 ? `<p class="small sl-tip mt-m">En ${esc(mois)} : ${mn} cours, ${mh} heure${mh > 1 ? "s" : ""} de tapis.</p>` : ""}
  ${J.length ? `<details class="cmore sec" data-k="matj"${state.cmore?.matj ? " open" : ""}><summary><b>Ton journal</b><small>${J.length > 1 ? `${J.length} cours où tu as noté quelque chose` : "Un cours où tu as noté quelque chose"}</small></summary>
    ${J.map(j => `<div class="journal" style="--k:${colOf(S(j.kind))}"><div><b>${esc(S(j.kind).name)}</b> <span class="m">· ${esc(fmtDate(j.date))}${j.rpe ? ` · intensité ${esc(j.rpe)}/10` : ""}${j.tags?.length ? " · " + esc(j.tags.join(", ")) : ""}${j.sit?.length ? " · " + esc(j.sit.join(", ")) : ""}</span>${j.techs?.length ? `<p class="small" style="margin-top:2px">${esc(j.techs.map(techOf).filter(Boolean).map(t => t.n).join(", "))}</p>` : ""}${j.notes ? `<p>${esc(j.notes)}</p>` : ""}</div></div>`).join("")}</details>` : ""}`;
}

/* ---------- Les gestes ---------- */
function matClick(a, b){
  const M = DB.meta;
  if (a === "mat-ok") matOk(b.dataset.k);
  else if (a === "mat-fix") matSheet(b.dataset.v === "ask");
  else if (a === "mat-tog") { const {d, k} = b.dataset, l = getLog(d, k), on = !l; /* un cours éteint puis rallumé retrouve ce qui y était noté */ const G = sheetState.matG ||= {};
    if (l) { G[d + k] = l; delete DB.logs[logId(d, k)]; matSkipSet(d, k, true); } else { matSkipSet(d, k, false); G[d + k] ? putLog(G[d + k]) : matPut(d, S(k)); } persist(); hap("tap"); b.setAttribute("aria-pressed", String(on)); b.querySelector(".tgl").classList.toggle("on", on); }
  else if (a === "mat-end") { if (M.matAsk) { M.matAsk.L.forEach(([d, id]) => { if (!getLog(d, id)) matSkipSet(d, id, true); }); delete M.matAsk; persist(); } closeSheet(); render(); }
  else if (a === "mat-all" || a === "mat-none") { const A = M.matAsk, L = A?.L.filter(([, id]) => S(id)) || [], on = a === "mat-all"; delete M.matAsk; L.forEach(([d, id]) => on ? matPut(d, S(id)) : matSkipSet(d, id, true)); persist(); render();
    toast(on ? `${L.length > 1 ? `${L.length} cours comptés` : "Cours compté"}.` : "Rien n'est compté.", "Annuler", () => { L.forEach(([d, id]) => on ? delete DB.logs[logId(d, id)] : matSkipSet(d, id, false)); M.matAsk = A; persist(); render(); }); }
  else if (a === "mat-auto") { P().matAuto = false; persist(); closeSheet(); render(); toast("Tes cours ne se comptent plus tout seuls. Ça se rallume dans Profil › Niveau, horaires, bloc.", null, null, 6000); }
  else return false;
  return true;
}
