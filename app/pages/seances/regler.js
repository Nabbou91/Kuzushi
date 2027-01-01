/* Tako · pages/seances/regler.js
   Régler ta semaine type et le contenu d'une séance. */
"use strict";
function renderSemaine(){
  const all = DB.order.map(S).filter(Boolean), each = all.filter(s => daily(s.id)), hors = all.filter(s => !dowsOf(s.id).length), W = weekWarnings(true), R = ORDER.filter(isRest).map(d => DAYN[d].toLowerCase());
  const n = k => ORDER.reduce((a, d) => a + daySess(d).filter(s => s.type === k).length, 0), dit = [["combat", "cours", "cours"], ["salle", "séance de salle", "séances de salle"], ["cardio", "cardio", "cardios"]].map(([k, a, b]) => [n(k), a, b]).filter(z => z[0]).map(([c, a, b]) => `${c} ${c > 1 ? b : a}`);
  const row = (s, d, i, tot) => rgRow(s.id, `data-act="rg-sess" data-k="${s.id}"`, s.name, "", s.col ? colOf(s) : "", i, tot);
  const jour = d => { const L = daySess(d).filter(s => !daily(s.id)), m = L.reduce((a, s) => a + (num(s.dur) || 0), 0), N = DAYN[d].toLowerCase();
    return `<div class="sm-d rg-d" data-rgs><h3><button class="rg-j" data-act="rg-add" data-d="${d}"><span class="vh">${DAYN[d]} : ajouter une séance</span><b aria-hidden="true">${DAYN[d].slice(0, 3)}${I.add}</b>${m ? `<span>${suH(m)}</span>` : ""}</button></h3><div data-rgl="${d}">${L.map((s, i) => row(s, d, i, L.length)).join("")}<p class="rg-v">Repos</p></div></div>`; };
  ecris(backTo("seances", "Séances") + H("Ta semaine type", dit.length ? `${dit.length > 1 ? dit.slice(0, -1).join(", ") + " et " + dit[dit.length - 1] : dit[0]}. ${R.length ? `Repos le ${ygEt(R)}.` : "Aucun jour de repos."}` : "Ce que tu fais d'habitude, jour par jour.") + `
  ${all.length ? `<h2 class="vh">Jour par jour</h2><div class="rg-z rg-w" data-rg="type" data-rg-long><div class="smw">${ORDER.map(jour).join("")}</div>
    <section class="rg-o${hors.length ? "" : " vide"}" data-rgs><h2>Pas dans ta semaine</h2><div class="rg-l" data-rgl="hors">${hors.map((s, i) => row(s, "hors", i, hors.length)).join("")}<p class="rg-v">Pose une séance ici pour la retirer du jour.</p></div></section></div>
  ${each.length ? `<section class="rg-b rg-e"><h2>Chaque jour</h2><div class="rg-l">${each.map(s => `<div class="rg-r"${kSt(s)}><button class="rg-m" data-act="rg-sess" data-k="${s.id}"><span><b>${esc(s.name)}</b></span></button></div>`).join("")}</div></section>` : ""}
  <p class="small rg-n">Glisse une séance d'un jour à l'autre, ou touche son nom pour cocher ses jours. Toutes tes semaines partent de là. Pour changer une seule fois, c'est dans Séances.</p>
  ${W.length ? `<section class="sec rg-av"><h2>À savoir</h2>${W.map(w => `<p>${esc(w)}</p>`).join("")}</section>` : ""}` : `<div class="card empty-st"><b>Aucune séance</b><p>Crée la première dans Séances, avec +.</p></div>`}`);
}
RGZ.type = {ok:(id, to) => to === "hors" || !dayIds(+to).includes(id), drop(id, from, to, i, ids){
  if (from === "hors" && to === "hors") return render();
  const pose = () => { if (from !== "hors" && from !== to) DB.week[from] = dayIds(+from).filter(x => x !== id); if (to !== "hors") DB.week[to] = rgPut(dayIds(+to), id, ids); };
  if (to === "hors") return geste(`${S(id).name} : retirée du ${DAYN[from].toLowerCase()}.`, pose); pose(); persist(); render();
}};
function typeSheet(id){ const s = S(id); if (!s) return; openSheet(`<h2>${esc(s.name)}</h2><p class="small">${esc(subOf(s))}</p><div class="field" style="margin-top:14px"><label>Ses jours, chaque semaine</label>${rgDots(id)}</div>
  <div class="list" style="margin-top:14px"><button class="li noic" data-act="open" data-k="${id}"><span><b>Ouvrir la séance</b></span><span class="chev">${I.chev}</span></button></div>`); }
function dayAddSheet(d){
  const on = dayIds(d), L = DB.order.map(S).filter(s => s && !on.includes(s.id)).sort((a, b) => !!dowsOf(a.id).length - !!dowsOf(b.id).length), N = DAYN[d].toLowerCase();
  openSheet(`<h2>Ajouter le ${N}</h2><div class="list" style="margin-top:12px">${L.map(s => `<button class="li noic" data-act="rg-put" data-d="${d}" data-k="${s.id}"><span><b>${esc(s.name)}</b><span>${esc(dowsOf(s.id).length ? `Déjà le ${decJours(s.id)}` : subOf(s))}</span></span><span class="chev">${I.add}</span></button>`).join("")}
    <button class="li noic" data-act="rg-new" data-d="${d}"><span><b>Nouvelle séance</b><span>Salle, tapis, cardio ou étirements</span></span><span class="chev">${I.chev}</span></button></div>`);
}

/* ---------- 3. Modifier une séance de salle ---------- */
const xR = r => r[0] === r[1] ? String(r[0]) : `${r[0]} à ${r[1]}`;
const xUnit = e => e.t === "carry" || e.u === "m" ? " m" : e.u === "s" ? " s" : "";
const xSub = e => `${e.s} × ${xK(e.r)}${xUnit(e)} · réserve ${xK(e.rir)} · ${durTxt(e.rest)}`;
/* Le temps que prend la séance : 40 s par série, les repos (un seul par tour de supersérie), dix minutes d'échauffement et d'installation */
function xMin(x){ const G = ssGroups(x.ex); return 5 * Math.round((x.ex.reduce((a, e, i) => a + e.s * ((e.u === "s" ? e.r[1] : 40) + (G[i] && G[i].n < G[i].g.length ? 0 : e.rest)), 0) / 60 + 10) / 5); }
/* Les muscles qu'elle travaille le plus, quatre au maximum */
function xMus(x){ const m = {}; x.ex.forEach(e => Object.entries(exMus(e)).forEach(([k, w]) => m[k] = (m[k] || 0) + w * e.s)); return MUSC.filter(z => m[z[0]] >= 3).sort((a, b) => m[b[0]] - m[a[0]]).slice(0, 4).map(z => z[1].toLowerCase()); }
function renderSalleEdit(x){
  const G = ssGroups(x.ex), n = x.ex.length, sets = x.ex.reduce((a, e) => a + (num(e.s) || 0), 0), M = xMus(x), libre = !dowsOf(x.id).length || state.edJ === x.id;
  if (libre) state.edJ = x.id; /* la question reste sous les yeux tant qu'on est sur la page, même une fois le premier jour coché */
  ecris(`<button class="back" data-act="edit-done">${I.back}Retour à la séance</button>
  <div class="ed-h"><input id="se-name" class="ed-n" data-sf="name" maxlength="40" autocomplete="off" enterkeyhint="done" value="${esc(x.name)}" aria-label="Nom de la séance" style="font-size:${clamp(Math.round(690 / Math.max(1, x.name.length)), 24, 38)}px">
    <p>${n ? `${n} exercice${n > 1 ? "s" : ""}, ${sets} séries, environ ${suH(xMin(x))}.${M.length ? ` Surtout ${esc(ygEt(M))}.` : ""}` : "Donne-lui un nom, puis ajoute tes exercices."}</p></div>
  ${n ? `<div class="rg-z" data-rg="ex"><div class="rg-l ed-l" data-rgl="ex" data-rgs>${x.ex.map((e, i) => rgRow(e.k, `data-act="ex-edit" data-i="${i}"`, e.n, `${G[i] ? `<em>${G[i].n === 1 ? `Supersérie avec ${esc(ygEt(G[i].g.slice(1).map(j => x.ex[j].n)))}` : G[i].n < G[i].g.length ? "À la suite" : "À la suite, puis repos"}</em> ` : ""}${esc(xSub(e))}${e.src === "ia" ? ` · ${I.claude}` : ""}`, "", i, n, G[i] ? " ss" + (G[i].n === 1 ? " s1" : "") : "", coMini(e))).join("")}</div></div>` : ""}
  <button class="btn block cta ed-a" data-act="pick" data-v="add">${I.add}Ajouter un exercice</button>
  ${libre ? `<section class="sec rg-q"><h2>Quels jours ?</h2>${rgDots(x.id)}</section>` : ""}
  <details class="fk-plus"${state.fkPlus === state.sub ? " open" : ""}><summary>Plus</summary>
    ${libre ? "" : `<div class="field"><label>Ses jours, chaque semaine</label>${rgDots(x.id)}</div>`}
    ${field("se-dur", "Durée habituelle", x.dur, `data-sf="dur" inputmode="numeric"`, "min")}
    <div class="grid2" style="margin-top:12px"><button class="btn sm sec" data-act="look" data-k="${x.id}">Couleur et icône</button><button class="btn sm sec" data-act="sess-dup" data-k="${x.id}">Dupliquer</button><button class="btn sm sec" data-act="share" data-v="one">Partager</button><button class="btn sm sec" style="color:var(--rouge)" data-act="del" data-v="sess" data-k="${x.id}">Supprimer</button></div></details>`);
}
/* Posé au milieu d'une supersérie, un exercice en fait partie ; sorti de la sienne, il redevient seul */
RGZ.ex = {drop(id, from, to, i){
  const s = cs(), j = s.ex.findIndex(e => e.k === id); if (j < 0) return render(); const [e] = s.ex.splice(j, 1); s.ex.splice(i, 0, e);
  const a = s.ex[i - 1]?.ss, b = s.ex[i + 1]?.ss; e.ss = a && a === b ? a : e.ss && (e.ss === a || e.ss === b) ? e.ss : null;
  fixSS(s); state.draft = {}; state.open = null; persist(); render();
}};
RGZ.bloc = {drop(id, from, to, i){ const B = S(state.sub)?.blocks || [], j = B.findIndex(b => b.id === id); if (j < 0) return render(); B.splice(i, 0, B.splice(j, 1)[0]); persist(); render(); }};

/* La fiche d'un exercice : quatre réglages en un toucher chacun, appliqués tout de suite ; le reste attend dans « Plus » */
const XC = {s:[2, 3, 4, 5, 6], rir:["0-1", "1-2", "2-3", "3-4"], rest:[60, 90, 120, 150, 180, 240, 300],
  r:e => e.t === "carry" || e.u === "m" ? ["20", "30", "40", "50"] : e.u === "s" ? ["20-30", "30-45", "45-60"] : e.t === "explo" ? ["2", "3", "4", "5", "6-8"] : ["3-5", "4-6", "6-8", "8-10", "8-12", "10-12", "10-15", "12-15", "15-20"]};
const xK = r => r[0] === r[1] ? String(r[0]) : r.join("-");
function xLine(f, l, O, cur){
  const L = O.map(String), k = z => { const [a, b] = z.split("-").map(Number); return a + (b ?? a) / 1e3; }; if (!L.includes(String(cur))) L.push(String(cur)); L.sort((a, b) => k(a) - k(b));
  return `<div class="xl"><b>${l}</b><div class="xl-c" role="group" aria-label="${l}">${L.map(v => `<button data-act="xe-set" data-f="${f}" data-v="${v}" aria-pressed="${v === String(cur)}">${f === "rest" ? durTxt(+v) : v.replace("-", " à ")}</button>`).join("")}</div></div>`;
}
const xLines = e => xLine("s", "Séries", XC.s, e.s) + xLine("r", e.t === "carry" || e.u === "m" ? "Mètres" : e.u === "s" ? "Secondes" : "Reps", XC.r(e), xK(e.r)) + xLine("rir", "Réserve", XC.rir, xK(e.rir)) + xLine("rest", "Repos", XC.rest, e.rest);
/* Les rangées se redessinent une fois le doigt levé : une pastille touchée juste après la frappe ne perd pas son toucher */
function xRows(){ clearTimeout(xRows.t); xRows.t = setTimeout(() => { if (tapOn) return xRows(); const X = xeEx(), n = document.querySelector("#scrim .xls"); if (X && n) { n.innerHTML = xLines(X.e); frTypo(n); xSee(); } }, 80); }
function exSheet(x, i, plus){
  const e = x.ex[i]; if (!e) return; sheetState.xe = {sid:x.id, k:e.k};
  const nx = x.ex[i + 1], pv = x.ex[i - 1], lie = (a, b) => !!(a?.ss && a.ss === b?.ss), tog = (j, on, t, d) => `<button class="mt-r xe-ss" data-act="ss-link" data-i="${j}" aria-pressed="${on}"><span><b>${t}</b><small>${d}</small></span><span class="tgl${on ? " on" : ""}" aria-hidden="true"></span></button>`;
  const two = (a, b, l, u = "") => `<div class="field"><label for="${a[0]}">${l}</label><div class="xe-2"><input class="input" id="${a[0]}" value="${a[1]}" inputmode="numeric" aria-label="${l}, au moins"><span>à</span><input class="input" id="${b[0]}" value="${b[1]}" inputmode="numeric" aria-label="${l}, au plus">${u}</div></div>`;
  openSheet(`<h2>${esc(e.n)}</h2>
  <div class="xls">${xLines(e)}</div>
  ${hintOnce("xe") ? `<p class="small">Réserve : les reps que tu gardes en fin de série.</p>` : ""}
  ${nx ? tog(i, lie(e, nx), `Enchaîner avec ${esc(nx.n)}`, "Supersérie : une série de chaque, puis le repos") : ""}${lie(pv, e) ? tog(i - 1, true, `Enchaîné après ${esc(pv.n)}`, "Supersérie : une série de chaque, puis le repos") : ""}
  <div class="grid2" style="margin-top:14px"><button class="btn sm sec" data-act="pick" data-v="swap" data-i="${i}">${I.swap}Remplacer</button><button class="btn sm sec" data-act="ex-del" data-i="${i}">${I.trash}Retirer</button></div>
  <details class="fk-plus xe-p"${plus ? " open" : ""}><summary>Plus</summary><div class="xe-f">
    ${field("xe-n", "Nom", e.n, `maxlength="60"`)}
    <div class="field"><label>Type</label>${seg("xe-t", e.t, [["hyp","Force"],["explo","Explosif"],["carry","Porté"]])}</div>
    <div class="field"><label>Charge</label>${seg("xe-load", e.load, [["kg","Barre"],["hal","Haltères"],["lest","Lest"],["aucune","Sans"]])}</div>
    ${e.t === "carry" ? "" : `<div class="field"><label>Compter en</label>${seg("xe-u", e.u || "", [["","Reps"],["s","Secondes"]])}</div>`}
    ${two(["xe-r0", e.r[0]], ["xe-r1", e.r[1]], e.t === "carry" ? "Mètres exacts" : e.u === "s" ? "Secondes exactes" : "Reps exactes")}
    <div class="grid2">${field("xe-rest", "Repos", e.rest, `inputmode="numeric"`, "s")}${noLoad(e) ? "" : field("xe-step", "Palier de charge", fin(e.step), `inputmode="decimal"`, "kg")}</div>
    <div class="field"><label for="xe-cue">Consignes</label><textarea id="xe-cue" maxlength="700">${esc(e.cue || "")}</textarea></div>
    <p class="small">Palier : de combien la charge monte quand tu progresses.</p>
    ${e.src === "libre" ? `<button class="btn sm sec" data-act="ai-ex" data-i="${i}">${I.claude}Demander les consignes à ${aiName()}</button>` : ""}</div></details>
  <button class="btn block cta" style="margin-top:14px" data-act="ex-save">C'est bon</button><button hidden data-act="close-sheet"></button>`, false);
  xSee();
}
/* Le choix en cours est toujours visible dans sa rangée */
function xSee(){ document.querySelectorAll("#scrim .xl-c").forEach(c => { const b = c.querySelector('[aria-pressed="true"]'); if (b) c.scrollLeft = b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2; }); }
/* Chaque réglage s'applique tout de suite ; la page derrière suit */
function xeEx(){ const z = sheetState.xe, s = z && S(z.sid), i = s ? s.ex.findIndex(e => e.k === z.k) : -1; return i < 0 ? null : {s, i, e:s.ex[i]}; }
function xeDone(X){ const {e} = X; if (e.load !== "kg") e.bar = false; if (e.src === "libre") myExKeep(e); state.draft = {}; persist(); render(); }
function xeSet(f, v, b){
  const X = xeEx(); if (!X) return; const {e} = X;
  if (f === "s" || f === "rest") e[f] = +v; else { const [a, c] = v.split("-").map(Number); e[f] = [a, c ?? a]; }
  hap("tap"); setPressed(b); [["xe-r0", e.r[0]], ["xe-r1", e.r[1]], ["xe-rest", e.rest]].forEach(([id, z]) => { const n = $("#" + id); if (n) n.value = z; }); xeDone(X);
}
function xeSeg(f, v, b){ const X = xeEx(); if (!X || X.e[f] === v) return; const avant = X.e[f]; X.e[f] = v; if (f === "t" && v === "carry") { X.e.u = ""; X.e.r = [40, 40]; } else if (f === "t" && avant === "carry") X.e.r = v === "explo" ? [3, 5] : [8, 12]; /* 40 mètres ne deviennent pas 40 reps */ if (f === "u") X.e.r = v === "s" ? [30, 45] : [8, 12]; setPressed(b); xeDone(X); if (f !== "load") exSheet(X.s, X.i, true); }
function xeField(t){
  const X = xeEx(); if (!X) return; const {e} = X, n = num(t.value), id = t.id.slice(3);
  if (id === "n") { e.n = t.value.trim().slice(0, 60) || e.n; const h = document.querySelector("#scrim h2"); if (h) h.textContent = e.n; } else if (id === "cue") e.cue = t.value.slice(0, 700);
  else if (n == null) return; else if (id === "rest") e.rest = clamp(Math.round(n), 15, 600); else if (id === "step") e.step = clamp(n, .5, 25);
  else { const v = clamp(Math.round(n), 1, 600); e.r = id === "r0" ? [v, Math.max(v, e.r[1])] : [Math.min(v, e.r[0]), v]; }
  xeDone(X); if (/^(r0|r1|rest)$/.test(id)) xRows();
}

/* Le catalogue : on ajoute plusieurs exercices à la suite, sans rouvrir la fenêtre */
function pickSheet(mode, i){
  const G = [["", "Tout"], ...((P().myEx || []).length ? [["perso", "Mes exercices"]] : []), ...Object.entries(CATALOG.GROUPS)];
  openSheet(`<h2>${mode === "swap" ? `Remplacer ${esc(cs()?.ex[i]?.n || "")}` : "Ajouter des exercices"}</h2>
    <input class="input" id="pick-q" placeholder="Chercher, ou écrire le tien" autocomplete="off" style="margin-top:12px">
    <div class="chips pk-g">${G.map(([k, l]) => `<button class="chip" data-act="pick-g" data-v="${k}" aria-pressed="${k === ""}">${l}</button>`).join("")}</div>
    <div id="pick-list" class="list"></div>
    <div class="pk-f"><button class="btn block cta" data-act="close-sheet" id="pk-ok">${mode === "swap" ? "Annuler" : "Terminé"}</button></div>`, false);
  state.pick = {mode, i, q:"", g:"", add:[]};
  drawPick();
}
function drawPick(){
  const p = state.pick, el = $("#pick-list"); if (!p || !el) return;
  const q = slugify(p.q || ""), mine = (P().myEx || []).filter(e => (!p.g || p.g === "perso") && (!q || slugify(e.n).includes(q))).map(e => ({...e, id:e.k, g:"perso", perso:1}));
  const L = [...mine, ...(p.g === "perso" ? [] : CATALOG.EX.filter(e => (!p.g || e.g === p.g) && (!q || e.id.includes(q) || slugify(CATALOG.GROUPS[e.g]).includes(q))))], has = new Set((cs()?.ex || []).map(e => e.k));
  el.innerHTML = L.map(e => { const on = has.has(e.id), neuf = p.add.includes(e.id); return `<button class="li co-li2" data-act="pick-ex" data-k="${e.id}"${on ? ` aria-pressed="true"${neuf ? "" : " disabled"}` : ""}>${coMini(e)}<span><b>${esc(e.n)}</b><span>${e.perso ? "À toi" : esc(CATALOG.GROUPS[e.g])} · ${on && !neuf ? "déjà dans la séance" : `${e.s} × ${xR(e.r)}${xUnit(e)}`}</span></span><span class="chev">${on ? `<span class="okmark">${I.check}</span>` : I.add}</span></button>`; }).join("")
    + (p.q ? `<button class="li noic" data-act="pick-free"><span><b>Créer « ${esc(p.q)} »</b><span>Un exercice à toi, gardé dans Mes exercices</span></span><span class="chev">${I.add}</span></button>` : "")
    || `<p class="small" style="padding:14px">Rien trouvé.</p>`;
  const ok = $("#pk-ok"); if (ok && p.mode !== "swap") ok.textContent = p.add.length ? `Terminé, ${p.add.length} ajouté${p.add.length > 1 ? "s" : ""}` : "Terminé";
  frTypo(el);
}
function pickEx(k){
  const s = cs(), e = exFromCat(k), p = state.pick; if (!e || !p) return;
  if (p.mode === "swap" && s.ex[p.i]) { const old = s.ex[p.i]; s.ex[p.i] = {...e, ss:old.ss}; const c = getLog(wday(), s.id); if (c?.swap) { delete c.swap[old.k]; putLog(c); } persist(); closeSheet(); render(); toast(`${old.n} remplacé par ${e.n}.`); return; }
  const i = s.ex.findIndex(z => z.k === e.k); if (i >= 0) { if (!p.add.includes(k)) return; s.ex.splice(i, 1); p.add = p.add.filter(z => z !== k); fixSS(s); } else { s.ex.push(e); p.add.push(k); }
  hap("tap"); persist(); render(); drawPick();
}

/* ---------- Les actions ---------- */
function rgClick(a, b){
  const {k, v, d} = b.dataset;
  if (a === "dec-open") decSheet(k, d || null);
  else if (a === "dec-to") { closeSheet(); const f = b.dataset.from || null; if (f && f < today() || state.dayVia) { state.day = null; state.dayVia = false; } decTo(k, f, d || null); }
  else if (a === "rg-sess") typeSheet(k);
  else if (a === "rg-add") dayAddSheet(+d);
  else if (a === "rg-put") { DB.week[d] = dayInsert(dayIds(+d), k); persist(); closeSheet(); render(); }
  else if (a === "rg-new") { newSessSheet(); state.newD = +d; }
  else if (a === "xe-set") xeSet(b.dataset.f, v, b);
  else if (/^xe-(t|load|u)$/.test(a)) xeSeg(a.slice(3), v, b);
  else return false;
  return true;
}

/* ce que font ses boutons */
agir({
  "edit-done": () => { state.mode = null; state.edJ = null; state.open = null; state.draft = {}; render(); toTop(); },
  "ex-edit": b => exSheet(cs(), +b.dataset.i),
  "ex-del": b => { const s = cs(), i = +b.dataset.i; if (!s.ex[i]) return; closeSheet(); geste(`${s.ex[i].n} : retiré.`, () => { s.ex.splice(i, 1); fixSS(s); state.draft = {}; }); },
  "pick-free": () => {
      const p = state.pick, n = String(p?.q || "").trim().slice(0, 60), s = cs(); if (!n || !s) return;
      const e = {k:slugify(n) || uid("ex"), n:decCap(n), t:"hyp", load:"kg", bar:false, s:3, r:[8,12], rir:[1,2], rest:90, step:2.5, u:"", cue:"", src:"libre"}; if (s.ex.some(z => z.k === e.k)) e.k += "-" + s.ex.length;
      const i = p.mode === "swap" && s.ex[p.i] ? p.i : s.ex.length; if (i < s.ex.length) e.ss = s.ex[i].ss; s.ex[i] = e; myExKeep(e); persist(); closeSheet(true); render(); exSheet(s, i); },
  "ex-save": () => { closeSheet(); render(); },
  pick: (b, {v}) => { pickSheet(v, b.dataset.i != null ? +b.dataset.i : null); if (PC()) setTimeout(() => $("#pick-q")?.focus(), 50); },
  "pick-g": (b, {v}) => { state.pick.g = v; setPressed(b); drawPick(); $("#scrim .sheet")?.scrollTo?.({top:0}); },
  "pick-ex": (b, {k}) => pickEx(k),
  "ss-link": b => { const s = cs(), i = +b.dataset.i, A = s.ex[i], B = s.ex[i + 1]; if (!A || !B) return;
      if (A.ss && A.ss === B.ss) { const id = uid("ss"); for (let j = i + 1; j < s.ex.length && s.ex[j].ss === A.ss; j++) s.ex[j].ss = id; }
      else { const id = A.ss || B.ss || uid("ss"); const old = B.ss; A.ss = id; for (let j = i + 1; j < s.ex.length && (j === i + 1 || (old && s.ex[j].ss === old)); j++) s.ex[j].ss = id; }
      fixSS(s); persist(); render(); }
});
famille(/^(dec|rg|xe)-/, rgClick);
champ("#pick-q", {frappe: t => { if (state.pick) { state.pick.q = t.value; drawPick(); } }});
champ('[id^="xe-"]', {fini: t => { xeField(t); }});
champ("[data-sf]", {fini: (t, {x}) => { if (!x) return; const f = t.dataset.sf; if (f === "name") x.nameSet = 1; x[f] = f === "dur" ? clamp(Math.round(num(t.value) || 60), 10, 300) : (t.value.trim().slice(0, 40) || x.name); persist(); }});
page("seances/semaine", renderSemaine);
offre("trouver", () => ({t:"Ta semaine type", mots:"ma semaine programme planning jours emploi temps ordre", a:`data-act="go" data-tab="seances" data-sub="semaine"`, s:() => "Ce qui revient, jour par jour"}));
