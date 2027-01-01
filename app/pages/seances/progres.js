/* Tako · pages/seances/progres.js
   Progrès : tes mouvements, tes semaines, le calendrier. */
"use strict";
function suRow(t){ const [v, u] = t.n ? suVal(t.ex, (t.st === "new" || t.st === "rest" ? t.last.y : t.cur)) : ["", ""];
  return `<button class="su-r" data-act="go" data-tab="progres" data-sub="m:${esc(t.ex.k)}"><span class="su-n"><b>${esc(t.ex.n)}</b><small>${esc(suSay(t))}</small></span>${suSpark(t.W || t.H)}<strong>${esc(v)}<small> ${esc(u)}</small></strong></button>`; }

function renderMouv(k){
  const ex = allExercises().find(e => e.k === k) || exFromCat(k); if (!ex) { state.sub = null; return renderProgres(); }
  const t = suOf(ex, suHist(ex, suIndex()[k] || [])), H = t.H, nl = noLoad(ex) || ex.t === "carry", where = sessions("salle").filter(s => s.ex.some(e => e.k === k)), nx = suNext(ex), d0 = H[0]?.date;
  const what = noLoad(ex) ? "ta meilleure série" : ex.t === "carry" ? "ta charge la plus lourde" : `ton max estimé${ex.load === "hal" ? " par haltère" : ex.load === "lest" ? ", en plus de ton poids" : ""}`;
  const line = {up:["Record à ta dernière séance.", "Record à ton avant-dernière séance.", "Record il y a 2 séances."][t.since], flat:`Ça tient : ${suSay(t)}.`, stuck:`Ça bloque : ${suSay(t)}.`, down:`Ça baisse : ${suSay(t)}.`, back:`Tu reviens de pause : ${suSay(t)}.`, rest:suCap(suSay(t)) + ".", new:H.length ? "Encore une ou deux séances, et la tendance se dessine." : ""}[t.st];
  const all = state.suAll === k, L = H.slice().reverse(), pres = t.q && !nl && t.q.pres >= 1 ? `, à ${fk(Math.max(1, Math.round(t.q.pres)))} kg près` : "";
  ecris(`${backTo("progres", "Progrès")}
  <header class="top sl-h co-h"><div><h1 style="${bigT(ex.n, 40)}">${esc(ex.n)}</h1><p class="sub">${where.length ? esc(where.map(s => s.name).join(", ")) : H.length ? "Plus dans ton programme" : "Pas dans ton programme"}</p></div><span class="co-gr">${coMini(ex)}</span></header>
  <div class="su-m"><div><div class="su-k">
  ${H.length > 1 ? crv("mouv", {h:200, label:`${suCap(what)} sur ${ex.n}, ${H.length} séances`, big:suVal(ex, (t.cur ?? t.last.y)), sub:[what + pres, t.d && suDelta(ex, t.d) ? `${suDelta(ex, t.d)} en ${t.wk} semaine${suPl(t.wk)}` : ""].filter(Boolean).join(" · "), pad:nl ? 1 : 1.5, dots:1, d0,
      raw:nl ? null : H.filter(h => Math.abs(h.e - h.y) > .4).map(h => ({x:dayDiff(h.date, d0), y:h.e})),
      pts:H.map(h => ({x:dayDiff(h.date, d0), y:h.y, big:suVal(ex, h.y), sub:`${fmtDate(h.date, {weekday:"long", day:"numeric", month:"long"})} · ${suBest(ex, h.x)}`}))})
    : H.length ? suUn(...suVal(ex, H[0].y), what) : `<p class="su-none">Note une séance avec ce mouvement : sa courbe commence là.</p>`}
  ${line ? `<p class="su-say">${esc(line)}</p>` : ""}
  ${!nl && H.length && hintOnce("max") ? `<p class="small">Le max estimé, c'est ce que tu soulèverais une fois, d'après toutes tes séries. Il sert à suivre, pas à tester.</p>` : ""}
  </div></div><div>
  ${!H.length && ex.cue ? `<section class="jw-c"><div class="h2row"><h2>Comment faire</h2></div><p>${esc(ex.cue)}</p></section>` : ""}
  ${!where.length && sessions("salle").length ? `<button class="btn block sec" style="margin-top:14px" data-act="su-add" data-k="${esc(k)}">${I.add}${H.length ? "Le remettre dans une séance" : "L'ajouter à une séance"}</button>` : ""}
  ${foBloqHtml(ex, t, where)}
  ${nx ? `<section class="jw-c"><div class="h2row"><h2>La prochaine fois</h2></div><p class="su-nx">${esc(nx.t)}</p><p>${diGras(nx.why)}</p></section>` : ""}
  ${foTable(ex)}
  ${H.length ? `<section class="sec"><h2>Tes séances</h2><div class="su-l">${(all ? L : L.slice(0, 6)).map(h => `<button class="su-s" data-act="open" data-k="${esc(h.kind)}" data-d="${h.date}"${S(h.kind) ? "" : " disabled"}><span>${esc(fmtDate(h.date))}</span><b>${esc(suSets(ex, h.sets))}${h === t.best && H.length > 2 ? `<small>record</small>` : ""}</b></button>`).join("")}</div>
    ${L.length > 6 && !all ? `<button class="btn block sm sec" style="margin-top:10px" data-act="su-tout" data-k="${esc(k)}">Voir les ${L.length} séances</button>` : ""}</section>` : ""}
  </div></div>`);
}
const SU_COL = {combat:"var(--gt)", salle:"var(--gs)", cardio:"var(--gc)"}, SU_NOM = {combat:"tapis", salle:"salle", cardio:"cardio"};
function suSemaines(){
  const w = suWeeks(); if (!w) return ""; const ls = loadStats(), st = weekStreak(), c = st.cur, left = c && !c.ok ? Math.max(0, Math.ceil(c.plan * .75) - c.done) : 0, typ = ["combat", "salle", "cardio"].filter(k => w.W.some(x => x[k]));
  let mo = null; const cols = w.W.map((x, i) => { const m = pd(addDays(x.d, 6)).getMonth(), l = m !== mo ? fmtDate(addDays(x.d, 6), {month:"short"}) : ""; mo = m; const t = x.combat + x.salle + x.cardio, now = i === w.W.length - 1;
    return {v:typ.map(k => [x[k] / 60, SU_COL[k]]), l, now, big:[t ? suH(t) : "Rien", ""], sub:`${now ? "cette semaine, pas encore finie" : `semaine du ${fmtDate(x.d, {day:"numeric", month:"long"})}`}${t ? " · " + typ.filter(k => x[k]).map(k => `${SU_NOM[k]} ${suH(x[k])}`).join(", ") : ""}`}; });
  const sub = `sur les 7 derniers jours${w.usual ? `, ${suH(w.usual)} d'habitude` : ""}`;
  return `<section class="sec su-we"><h2>Tes semaines</h2><div class="su-k">
    ${cols.length < 3 ? suUn(suH(w.w7), "", sub) : crv("sem", {h:170, label:"Heures d'entraînement par semaine", big:[suH(w.w7), ""], sub, u:"h", cols, ref:w.usual ? {y:w.usual / 60, t:"moy."} : null, keys:typ.length > 1 ? typ.map(k => [suCap(SU_NOM[k]), SU_COL[k]]) : null})}
    <p class="su-say">${esc(ls.msg)}</p>
    ${st.n || c?.plan ? `<p class="streak">${st.n ? `${st.n} semaine${suPl(st.n)} tenue${suPl(st.n)} d'affilée. ` : ""}${c?.ok ? "Celle-ci est déjà tenue." : c ? `Encore ${left} séance${suPl(left)} pour tenir celle-ci.` : ""}${hintOnce("streak") ? " Une semaine tenue, c'est 3 séances sur 4 prévues, salle et tapis." : ""}</p>` : ""}</div></section>`;
}
function suTapis(){
  const p = P(), b = BELTS[p.belt] || BELTS.blanche, bf = num(p.matBefore) || 0, tot = matMin() / 60 + bf; if (!tot) return ""; const since = p.beltDate || null, hb = since ? matMin(since) / 60 : 0, first = matLogs().map(l => l.date).sort()[0] || today();
  const t = new Date(), n = clamp((t.getFullYear() - pd(first).getFullYear()) * 12 + t.getMonth() - pd(first).getMonth() + 1, 1, 12);
  const cols = Array.from({length:n}, (_, i) => { const a = new Date(t.getFullYear(), t.getMonth() - (n - 1 - i), 1), z = new Date(a.getFullYear(), a.getMonth() + 1, 0), h = matMin(ds(a), ds(z)) / 60, k = matLogs(ds(a), ds(z)).length;
    return {v:[[h, SU_COL.combat]], l:a.toLocaleDateString("fr-FR", {month:"short"}).replace(".", ""), now:i === n - 1, big:[n0(h), "h"], sub:`en ${a.toLocaleDateString("fr-FR", {month:"long", year:"numeric"})}, ${k} cours`}; });
  const big = [n0(since && hb >= 1 ? hb : tot), "h"], sub = since && hb >= 1 ? `depuis ta ceinture ${b[0].toLowerCase()}${tot - hb > 1 ? `, ${n0(tot)} h en tout` : ""}` : `de tapis${bf ? "" : ` depuis le ${fmtDate(first, {day:"numeric", month:"long"})}`}`;
  return `<section class="sec"><div class="h2row"><h2>Ton tapis</h2><button class="tbtn su-belt" data-act="go" data-tab="profil" data-sub="moi"><i style="--k:${b[1]}"></i>Ceinture ${b[0].toLowerCase()}</button></div><div class="su-k">
    ${cols.length < 3 ? suUn(...big, sub) : crv("tap", {h:130, label:"Heures de tapis par mois", big, sub, u:"h", cols})}</div></section>`;
}
function suCal(){
  const off = state.calM || 0, t = new Date(), m0 = new Date(t.getFullYear(), t.getMonth() + off, 1), y = m0.getFullYear(), mo = m0.getMonth(), first = ds(m0), nD = new Date(y, mo + 1, 0).getDate(), lead = (m0.getDay() + 6) % 7, by = {};
  allLogs().forEach(l => { if (!l.date.startsWith(first.slice(0, 7)) || !logMin(l)) return; const k = SL(l).type; (by[l.date] ||= []).push(k); });
  const n = Object.values(by).reduce((a, v) => a + v.length, 0), mm = matMin(first, ds(new Date(y, mo, nD)));
  const cell = i => { const d = ds(new Date(y, mo, i + 1)), c = by[d] || [], N = [...new Set(c)]; return `<button data-act="su-day" data-d="${d}" class="${d === today() ? "on" : ""}${c.length ? " has" : ""}"${d > today() ? " disabled" : ""} aria-label="${esc(fmtDate(d, {weekday:"long", day:"numeric", month:"long"}))}${N.length ? " : " + N.map(k => SU_NOM[k]).join(", ") : ""}"><b>${i + 1}</b><i>${["combat", "salle", "cardio"].filter(k => N.includes(k)).map(k => `<em style="--k:${SU_COL[k]}"></em>`).join("")}</i></button>`; };
  return `<details class="cmore sec" data-k="cal"${state.cmore?.cal ?? PC() ? " open" : ""}><summary><b>Calendrier</b><small>${n} séance${suPl(n)} en ${esc(m0.toLocaleDateString("fr-FR", {month:"long"}))}${mm ? `, ${n0(mm / 60)} h de tapis` : ""}</small></summary><div class="su-cal">
    <div class="su-calh"><button class="ibtn sm" data-act="cal" data-v="-1" aria-label="Mois précédent">${I.back}</button><h3>${esc(suCap(m0.toLocaleDateString("fr-FR", {month:"long", year:"numeric"})))}</h3><button class="ibtn sm" data-act="cal" data-v="1" aria-label="Mois suivant"${off >= 0 ? " disabled" : ""}>${I.chev}</button></div>
    <div class="cal">${["L","M","M","J","V","S","D"].map(l => `<span class="h">${l}</span>`).join("")}${"<span></span>".repeat(lead)}${Array.from({length:nD}, (_, i) => cell(i)).join("")}</div>
    <p class="crv-k">${["combat", "salle", "cardio"].map(k => `<span><i style="--k:${SU_COL[k]}"></i>${suCap(SU_NOM[k])}</span>`).join("")}</p></div></details>`;
}
function renderProgres(){
  setAccent("var(--tapis)"); if (state.dayVia) { state.day = null; state.dayVia = false; }
  const {L, old} = suAll(), G = k => L.filter(t => k.includes(t.st)), up = G(["up"]).sort((a, b) => b.d / b.cur - a.d / a.cur), ko = G(["stuck", "down"]), flat = G(["flat", "back"]), rest = [...G(["new", "rest"]).filter(t => t.n), ...old], seen = up.length + ko.length + flat.length;
  const grp = (h, T, max = 99) => { const more = T.length > max + 1 && !state.suPlus; return T.length ? `<section class="sec su-g"><h2>${h}</h2><div class="su-l">${(more ? T.slice(0, max) : T).map(suRow).join("")}${more ? `<button class="su-pl" data-act="su-plus">Voir les ${T.length - max} autres${I.chev}</button>` : ""}</div></section>` : ""; }, mois = new Date().toLocaleDateString("fr-FR", {month:"long"});
  ecris(`${backTo("seances", "Séances")}
  <header class="top"><div><h1 class="mot">Progrès</h1>${seen ? `<p class="su-hd">${up.length ? `${up.length} mouvement${suPl(up.length)} sur ${seen} monte${up.length > 1 ? "nt" : ""}.` : ko.length ? "Rien ne monte en ce moment." : "Tes mouvements tiennent."}</p>` : ""}</div></header>
  <div class="su-p"><div>
    ${seen ? "" : `<p class="su-none">${rest.length ? "Encore une ou deux séances de salle, et Tako te dira ce qui monte et ce qui bloque." : "Note ta première séance de salle : chaque mouvement aura sa courbe ici."}</p>`}
    ${grp("Ça bloque", ko)}${grp("Ça monte", up, PC() ? 12 : 6)}${grp("Ça tient", flat)}
    ${seen && hintOnce("max") ? `<p class="small">À droite, ton max estimé : ce que tu soulèverais une fois. Touche un mouvement pour voir sa courbe.</p>` : ""}
    ${rest.length ? `<details class="cmore sec" data-k="surest"${state.cmore?.surest ?? !seen ? " open" : ""}><summary><b>Pas encore de tendance</b><small>${rest.length} mouvement${suPl(rest.length)}</small></summary><div class="su-l">${rest.map(suRow).join("")}</div></details>` : ""}
  </div><div>
    ${suSemaines()}${suTapis()}${Object.keys(DB.logs).length ? suCal() : ""}
    ${Object.keys(DB.logs).length ? `<button class="sm-l" style="margin-top:10px" data-act="month"><span><b>Bilan ${/^[aeiouyéèêâîôû]/.test(mois) ? "d'" : "de "}${esc(mois)}</b><small>À garder ou à envoyer</small></span>${I.chev}</button>` : ""}
  </div></div>`);
}
/* Un jour du calendrier : ce qui a été fait, ce qui était prévu et n'est pas noté */
function suDay(d){
  const L = allLogs().filter(l => l.date === d && SL(l) && (logMin(l) || l.done)), miss = sessOn(d).filter(s => s.type !== "mobilite" && !L.some(l => l.kind === s.id) && !matOff(d, s.id));
  const say = l => { const s = SL(l); if (s.type === "salle") { const N = Object.keys(l.sets || {}).filter(k => doneSets(l, {k}).length).length; return `${N} mouvement${suPl(N)}, ${suH(logMin(l))}`; } return [l.minutes ? `${l.minutes} min` : s.dur ? `${s.dur} min` : "", l.km ? `${String(l.km).replace(".", ",")} km` : "", l.notes ? `« ${l.notes.slice(0, 60)}${l.notes.length > 60 ? "…" : ""} »` : ""].filter(Boolean).join(", "); };
  const row = (s, t) => `<button class="sm-l" data-act="open" data-k="${esc(s.id)}" data-d="${d}"${s.gone ? " disabled" : ""}><span><b>${esc(s.name)}</b><small>${esc(t)}</small></span>${s.gone ? "" : I.chev}</button>`;
  openSheet(`<h2>${esc(suCap(fmtDate(d, {weekday:"long", day:"numeric", month:"long"})))}</h2><div class="su-dl">${L.map(l => row(SL(l), say(l))).join("")}${miss.length && (d <= today()) ? miss.map(s => row(s, d === today() ? "prévue aujourd'hui" : "prévue, pas notée")).join("") : ""}${L.length || miss.length ? "" : `<p class="small">Rien ce jour-là.</p>`}</div>`);
}

/* ============================== LE BILAN DU MOIS ============================== */
function monthSheet(off = 0){
  const r = monthReport(off), q = monthReport(off - 1), n = r.salle + r.tapis + r.cardio, m = q.salle + q.tapis + q.cardio, dif = n - m, pm = q.label.split(" ")[0]; state.monthOff = off;
  const row = (a, b) => b ? `<div><span>${a}</span><b>${esc(b)}</b></div>` : "";
  openSheet(`<div class="su-calh"><button class="ibtn sm" data-act="month" data-v="${off - 1}" aria-label="Mois précédent">${I.back}</button><h2>${esc(suCap(r.label))}</h2><button class="ibtn sm" data-act="month" data-v="${off + 1}" aria-label="Mois suivant"${off >= 0 ? " disabled" : ""}>${I.chev}</button></div>
    ${n ? `<p class="su-1 su-c"><b>${n}</b><span>séance${suPl(n)}${m && off < 0 ? dif ? `, ${Math.abs(dif)} de ${dif > 0 ? "plus" : "moins"} qu'en ${esc(pm)}` : `, autant qu'en ${esc(pm)}` : off === 0 ? " pour l'instant" : ""}</span></p>
    ${/* 4.9 : les heures d'abord, en grand ; le tableau ne garde que ce qui n'a pas de chiffre à montrer */ ""}<div class="sm-c mo-c">${[["Tapis", r.tapis, r.matH, "cours", "var(--gt)"], ["Salle", r.salle, r.gymH, "séance", "var(--gs)"], ["Cardio", r.cardio, r.carH, "séance", "var(--gc)"]].filter(z => z[1]).map(([t, k, h, u, c]) => `<div><i style="--k:${c}"></i><b>${suH(h * 60)}</b><span>${t}, ${k} ${u}${suPl(k) && u !== "cours" ? "s" : ""}</span></div>`).join("")}</div>
    <div class="kv su-kv">${row("Poids", r.wa != null && r.wz != null ? r.wa === r.wz ? f1(r.wz) + " kg" : `${f1(r.wa)} → ${f1(r.wz)} kg` : "")}${row("Douleurs", r.pains.join(", "))}</div>
    ${r.gain.length ? `<h3 class="su-h3">Ça a monté</h3><div class="mo-g">${r.gain.slice(0, 6).map(g => `<p>${coMini(g)}<span>${esc(g.n)}</span><b>${esc(g.t)}</b></p>`).join("")}</div>` : ""}
    <button class="btn block" style="margin-top:16px" data-act="month-share">${I.share}Envoyer le bilan</button>` : `<p class="su-none">Rien de noté ce mois-là.</p>`}`);
}

/* ============================== LES TOUCHERS ============================== */
function suClick(b){
  const a = b.dataset.act, k = b.dataset.k;
  if (a === "su-day") suDay(b.dataset.d);
  else if (a === "su-plus") { state.suPlus = true; render(); }
  else if (a === "su-tout") { state.suAll = k; render(); }
  else if (a === "su-per") { state.suPer = +b.dataset.v; crvAll.page = null; render(); }
  else if (a === "su-w") { state.suW = true; render(); $("#wIn")?.focus(); }
  else if (a === "su-swap") { const s = sessions("salle").find(x => x.ex.some(e => e.k === k)); if (s) { state.sel = s.id; swapSheet(s.ex.findIndex(e => e.k === k), true); } }
  /* un mouvement trouvé par la recherche, ou sorti du programme : il entre dans une séance d'ici */
  else if (a === "su-add") { const e = exFromCat(k); if (e) openSheet(`<h2>${esc(e.n)}</h2><p class="small">Dans quelle séance ? Il se met à la fin, avec ses séries et ses reps habituelles.</p><div class="list" style="margin-top:12px">${sessions("salle").map(s => `<button class="li noic" data-act="su-addto" data-k="${esc(k)}" data-v="${esc(s.id)}"><span><b>${esc(s.name)}</b><span>${[dowsOf(s.id).map(d => DAYN[d]).join(", ") || "Hors semaine", `${s.ex.length} exercice${suPl(s.ex.length)}`].join(" · ")}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>`); }
  else if (a === "su-addto") { const s = S(b.dataset.v), e = exFromCat(k); if (s && e && !s.ex.some(x => x.k === k)) { s.ex.push(e); persist(); } closeSheet(); render(); if (s) toast(`« ${e.n} » ajouté à « ${s.name} ».`, "Voir", () => go("seances", s.id)); }
  else if (a === "month-share") { const t = reportText(monthReport(state.monthOff || 0)), cp = () => { try { navigator.clipboard.writeText(t).then(() => toast("Bilan copié.")).catch(() => toast("Copie impossible.")); } catch { toast("Copie impossible."); } }; if (navigator.share && !PC()) navigator.share({text:t}).catch(e => { if (e?.name !== "AbortError") cp(); }); else cp(); }
  else return false;
  return true;
}

/* ce que font ses boutons */
agir({
  month: (b, {v}) => monthSheet(v != null ? Math.min(0, +v) : 0),
  cal: (b, {v}) => { state.calM = Math.min(0, (state.calM || 0) + +v); render(); }
});
famille(/^(su-|month-share$)/, (a, b) => suClick(b));
page("progres", renderProgres, {affiche: s => aniG("progres", !s)});
page("progres/m:", ex => { if (state.dayVia) { state.day = null; state.dayVia = false; } return renderMouv(ex); });
offre("trouver", () => ({t:"Progrès", mots:"courbe record charge mouvement calendrier statistique heures suivi", a:`data-act="go" data-tab="progres"`, s:() => suResume()}));
