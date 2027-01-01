/* Tako · pages/seances/guide.js
   Les séances guidées : cardio, étirements et rounds, une étape à la fois.
   ============================== LES SÉANCES GUIDÉES (2.141) ==============================
   Cardio, étirements, échauffement et rounds au tapis : une étape à la fois, en plein écran, le temps en très grand, lisible du
   bout de la pièce. Une étape finie appelle la suivante : un son et, si on le veut, la voix du téléphone disent ce qui vient.
   Une étape = {l, s, i, k} (cardioPhases, mobPhases, runPhases) ; s en secondes, ou 0 : on chronomètre et on attend « Fait ».
   n et a : le nom de l'étirement et le côté ou la série ; how et feel : comment faire et quoi sentir ; z : la zone cardiaque.
   pre: 1 = les secondes pour se mettre en place. Elles ne comptent pas comme une étape. */
"use strict";
/* ---------- Le chrono de rounds ---------- */
function rndSheet(id){
  const R = rndSet(), step = (f, l, t, m) => `<div class="field"><label>${l}</label><div class="stepper sm"><button data-act="rnd" data-f="${f}" data-d="-1" aria-label="${l} : moins">${I.minus}</button><b>${t}</b><button data-act="rnd" data-f="${f}" data-d="1" aria-label="${l} : plus">${I.add}</button></div></div>`;
  if (id !== undefined) sheetState.rnd = id;
  openSheet(`<h2>Chrono de rounds</h2><p class="small">La cloche au début et à la fin de chaque round, un coup de claquoir à dix secondes de la fin.</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">${step("n", "Rounds", R.n)}${step("w", "Durée d'un round", durTxt(R.w))}${step("r", "Repos entre deux", R.r ? durTxt(R.r) : "Sans repos")}</div>
    <button class="btn block" style="margin-top:16px" data-act="rnd-go">${I.play}Lancer, ${rndDur(R)} min</button>`);
}
const RND = {n:[1, 1, 20], w:[30, 30, 1200], r:[15, 0, 300]};
function renderCardio(x){
  const P_ = CATALOG.CARDIO[x.proto] || CATALOG.CARDIO.libre, d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, ph = cardioPhases(x), done = sessDone(x);
  const perso = x.proto === "perso", km = perso ? persoKm(x) : 0, tot = phasesDur(ph), kmT = km ? String(km).replace(".", ",") + " km" : "";
  const params = perso ? [] : x.proto === "rounds" ? [["rounds","Rounds",x.rounds || 6,"",1],["work","Durée d'un round",x.work || 300,"s",15],["rest","Repos",x.rest || 60,"s",15]] : x.proto === "frac" ? [["reps","Efforts",x.reps || 10,"",1],["work","Effort",x.work || 30,"s",5],["rest","Récupération",x.rest || 30,"s",5]] : x.proto === "z2" || x.proto === "libre" ? [["dur","Durée totale",x.dur || 40,"min",5]] : [];
  /* le programme : les étapes qui se répètent sont dites une fois */
  const base = p => p.l.replace(/ \d+ sur \d+/, ""), G = []; ph.forEach(p => { const g = G.find(z => z.l === base(p) && z.s === p.s); g ? g.n++ : G.push({l:base(p), s:p.s, n:1}); });
  const line = [P_.n === x.name ? "" : P_.n, x.machine, ph.length ? [tot ? `${km ? "≈ " : ""}${tot} min` : "", kmT].filter(Boolean).join(" + ") : `${x.dur || 40} min`].filter(Boolean).join(" · ");
  const hist = allLogs().filter(l => l.kind === x.id && l.done && l.date !== wday()).length;
  ecris(`${sessBack()}${pastBanner()}
  <header class="top"><div>${motSeance(x)}<p class="sub">${motReste(x)}${esc(line)}</p></div><div class="sl-b">${decBtn(x)}</div></header>
  ${done ? doneLine(x, d) : ""}
  ${ph.length && !pastDay() ? `<button class="btn block ${done ? "sec" : "cta"} sl-go" data-act="run" data-k="${x.id}">${I.play}${done ? "Refaire" : "Commencer"}</button>` : ""}
  ${(yd => yd ? `<div class="note yg-note-in"><b>Récupération :</b> ${esc(yd.t.split(" : ").slice(1).join(" : "))}. ${esc(yd.why)} <button class="linkbtn" data-act="yg-off" data-v="${yd.id}">Annuler</button></div>` : "")(ygCardio(x.id))}
  <p class="small sl-tip">${esc(P_.d)}</p>
  ${G.length && !perso ? `<div class="gd-p">${G.map(g => `<div><span>${esc(g.l)}</span><b>${g.n > 1 ? `${g.n} × ` : ""}${g.s ? durTxt(g.s) : ""}</b></div>`).join("")}</div>` : ""}
  ${perso ? `<section class="sec"><h2>Tes blocs</h2>${persoBlocks(x)}${km ? `<p class="small">Un effort en distance n'a pas de minuteur : la séance chronomètre, et tu touches « Fait » au bout.</p>` : ""}</section>` : ""}
  <details class="cmore sec" data-k="cdlog"${state.cmore?.cdlog ?? (!ph.length || pastDay()) ? " open" : ""}><summary><b>${done ? "Compléter" : "Noter à la main"}</b><small>Durée, distance, intensité${hist ? ", tes dernières fois" : ""}</small></summary><div class="card">
    ${cardioLogCard(x, d)}</div><div style="margin-top:10px">${watchBlock(wday() + "_" + x.id, d.watch)}</div></details>
  <details class="cmore sec" data-k="cdr"${state.cmore?.cdr ? " open" : ""}><summary><b>Régler la séance</b><small>Méthode, matériel, nom, couleur</small></summary><div class="card" style="display:flex;flex-direction:column;gap:12px">
    <div class="field"><label>Méthode</label><div class="chips">${Object.entries(CATALOG.CARDIO).map(([k, c]) => `<button class="chip" data-act="cd-proto" data-v="${k}" aria-pressed="${x.proto === k}">${c.n}</button>`).join("")}</div></div>
    <div class="field"><label>Matériel</label><div class="chips">${CATALOG.MACHINES.filter(m => m !== "Autre").map(m => `<button class="chip" data-act="cd-mach" data-v="${m}" aria-pressed="${x.machine === m}">${m}</button>`).join("")}${x.machine && !CATALOG.MACHINES.includes(x.machine) ? `<button class="chip" data-act="cd-mach" data-v="Autre" aria-pressed="true">${esc(x.machine)}</button>` : ""}<button class="chip" data-act="cd-mach" data-v="Autre">${I.add}Autre</button></div></div>
    ${params.map(([f, l, v, u, st]) => `<div class="field"><label>${l}</label>${stepper(`data-act="cd-step" data-f="${f}"`, v, u, -st, st, l, "numeric", "sm")}</div>`).join("")}
  </div>
  <div style="margin-top:12px">${field("cd-name", "Nom de la séance", x.name, `data-sf="name" maxlength="40"`)}<button class="btn block sec" style="margin-top:12px" data-act="look" data-k="${x.id}">${icOf(x)}Couleur et icône</button><button class="btn block sec" style="margin-top:8px" data-act="sess-dup" data-k="${x.id}">${I.copy}Dupliquer la séance</button><button class="btn block line" style="color:var(--rouge);margin-top:8px" data-act="del" data-v="sess" data-k="${x.id}">${I.trash}Supprimer la séance</button></div></details>`);
}

/* ---------- Mobilité : les étirements par leur nom, le détail se déplie ---------- */
function stCard(x){ return `<details class="st" data-k="st-${x.id}"${state.cmore?.["st-" + x.id] ? " open" : ""}><summary><h3 class="h3">${esc(x.n)}</h3><span class="dur">${esc(x.d)}</span></summary><ol>${x.how.map(h => `<li>${esc(h)}</li>`).join("")}</ol>${hxGeste(x)}${x.feel ? `<div class="feel">${I.ok}<span><b>Tu dois sentir</b> ${esc(x.feel)}</span></div>` : ""}${x.err ? `<div class="err">${I.warn}<span><b>Erreur fréquente :</b> ${esc(x.err)}</span></div>` : ""}</details>`; }
function renderMob(x){
  const stop = (x.items || []).filter(id => hxPause(x, id)).map(stretchOf).filter(Boolean), items = (x.items || []).map(stretchOf).filter(it => it && !stop.includes(it)), ph = mobPhases(x), d = getLog(wday(), x.id), done = !!d?.done;
  ecris(`${sessBack()}${pastBanner()}
  <header class="top"><div>${motSeance(x)}<p class="sub">${motReste(x)}${items.length} étirement${items.length > 1 ? "s" : ""} · ${phasesDur(ph)} min</p></div><div class="sl-b">${decBtn(x)}<button class="ibtn" data-act="mob-edit" aria-label="Modifier">${I.pencil}</button></div></header>
  ${done ? doneLine(x, d) : ""}
  ${ph.length && !pastDay() ? `<button class="btn block ${done ? "sec" : "cta"} sl-go" data-act="run" data-k="${x.id}">${I.play}${done ? "Refaire" : "Commencer"}</button>` : ""}
  ${stop.length ? `<div class="note yg-note-in"><b>${esc(hxEt(stop.map(z => z.n)))} en pause.</b> Tes hanches se calment d'abord. <button class="linkbtn" data-act="hx-np">Remettre</button></div>` : ""}
  <p class="small sl-tip">Une tension qui tire, autour de 6 sur 10, jamais une douleur vive. Respire lentement par le ventre. À chaque expiration, laisse-toi descendre un peu.</p>
  <div class="st-l">${items.map(stCard).join("") || `<p class="small">Aucun étirement. Touche le crayon pour en ajouter.</p>`}</div>
  ${items.length ? `<p class="small sl-tip"><b>Pour progresser plus vite :</b> dans la position, sans bouger, pousse 5 secondes avec le muscle étiré contre le sol. Relâche en soufflant et descends un peu plus. Deux à trois fois par étirement.</p>` : ""}`);
}
function mobSheet(x){
  const has = new Set(x.items || []);
  const mine = P().mySt || [];
  openSheet(`<h2>Étirements</h2><p class="small">Touche pour ajouter ou retirer. Les tiens viennent en premier.</p>
    ${field("mob-name", "Nom de la routine", x.name, `maxlength="40"`)}
    <button class="btn sm sec block" style="margin-top:12px" data-act="st-new">${I.add}Créer mon étirement</button>
    <div class="list" style="margin-top:12px">${[...mine, ...CATALOG.ST].map(s => `<button class="li" data-act="mob-tog" data-k="${s.id}"><span class="ic" style="--k:${has.has(s.id) ? "var(--souple)" : "var(--s3)"}">${has.has(s.id) ? I.check : I.add}</span><span><b>${esc(s.n)}</b><span>${s.perso ? "À toi · " : ""}${esc(s.d)}</span></span><span></span></button>`).join("")}</div>
    <button class="btn block" style="margin-top:12px" data-act="mob-save">Enregistrer</button>
    <button class="btn block sec" style="margin-top:8px" data-act="look" data-k="${x.id}">${icOf(x)}Couleur et icône</button><button class="btn block sec" style="margin-top:8px" data-act="sess-dup" data-k="${x.id}">${I.copy}Dupliquer la routine</button>
    <button class="btn block line" style="margin-top:8px;color:var(--rouge)" data-act="del" data-v="sess" data-k="${x.id}">${I.trash}Supprimer la routine</button>`);
  sheetState.mob = {id:x.id, items:[...(x.items || [])]};
}

/* ce que font ses boutons */
agir({
  "rnd-open": (b, {k}) => rndSheet(k || null),
  rnd: b => { const f = b.dataset.f, R = rndSet(), [st, lo, hi] = RND[f]; R[f] = clamp(R[f] + st * +b.dataset.d, lo, hi); P().rnd = R; persist(); hap("chime"); rndSheet(); },
  "rnd-go": () => startRunner(sheetState.rnd, "rounds"),
  "cd-proto": (b, {v, x}) => { if (!x) return; if (v === "perso") { if (!x.blocks?.length) x.blocks = cbFrom(x); x.proto = "perso"; x.dur = phasesDur(persoPhases(x)); persist(); return render(); }
      x.proto = v; if (v !== "z2" && v !== "libre") x.dur = phasesDur(cardioPhases(x)); else x.dur = x.dur || 40; persist(); render(); },
  "cd-mach": (b, {v, x}) => { if (v === "Autre") { openSheet(`<h2>Ton matériel ou ton sport</h2>${field("mach-n", "Nom", CATALOG.MACHINES.includes(x.machine) ? "" : x.machine || "", `maxlength="24" placeholder="Ex. : vélo elliptique, sac de frappe"`)}<button class="btn block" style="margin-top:12px" data-act="mach-save">Enregistrer</button>`); setTimeout(() => $("#mach-n")?.focus(), 50); return; }
      x.machine = v; persist(); render(); },
  "cd-step": (b, {x}) => { const f = b.dataset.f, def = {rounds:6, work:x.proto === "frac" ? 30 : 300, rest:x.proto === "frac" ? 30 : 60, reps:10, dur:40}[f]; x[f] = Math.max(f === "dur" ? 10 : 1, (num(x[f]) ?? def) + +b.dataset.d); if (x.proto !== "z2" && x.proto !== "libre") x.dur = phasesDur(cardioPhases(x)); persist(); render(); },
  "cd-done": (b, {x}) => { if (!x) return; const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, mn = num($("#cdl-min")?.value), km = num(String($("#cdl-km")?.value || "").replace(",", ".")), fc = num($("#cdl-fc")?.value);
      d.done = true; d.minutes = mn > 0 ? Math.round(mn) : x.dur; if (km > 0) d.km = Math.round(km * 100) / 100; else delete d.km; if (fc > 0) d.fc = Math.round(fc); else delete d.fc;
      putLog(d); render(); toast(d.km ? `Séance notée · ${paceTxt(d.minutes, d.km)}.` : "Séance notée."); },
  "mob-edit": (b, {x}) => mobSheet(x),
  "mob-tog": (b, {k}) => { const m = sheetState.mob, i = m.items.indexOf(k); if (i >= 0) m.items.splice(i, 1); else m.items.push(k); const ic = b.querySelector(".ic"); const on = m.items.includes(k); ic.style.setProperty("--k", on ? "var(--souple)" : "var(--s3)"); ic.innerHTML = on ? I.check : I.add; },
  "mob-save": () => { const m = sheetState.mob, s = S(m.id); s.items = [...CATALOG.ST, ...(P().mySt || [])].map(z => z.id).filter(id => m.items.includes(id)); { const nn = String($("#mob-name")?.value || "").trim().slice(0, 40); if (nn && nn !== s.name) { s.name = nn; s.nameSet = 1; } } s.dur = phasesDur(mobPhases(s)); sheetState.mob = null; persist(); closeSheet(); render(); }
});
sorte("cardio", renderCardio);
sorte("mobilite", renderMob);
/* Dans la recherche : « 5 x 6 », « 5 rounds de 6 min repos 1 » */
offre("faire", ({brut}) => {
  const m = /^(?:(?:chrono|rounds?|timer)\s+)?(\d{1,2})\s*(?:x|\*|fois|rounds?(?:\s+de)?)\s*(\d{1,2}(?::\d{2}|[.,]\d)?)\s*(?:min(?:utes?)?|mn|m|')?(?:\s*,?\s*(?:repos|pause)\s*:?\s*(\d{1,3}(?::\d{2}|[.,]\d)?)\s*(s|sec|secondes?|min|mn|m)?)?$/.exec(brut); if (!m) return;
  const n = +m[1], w = parseMin(m[2]), r = m[3] ? /^s/.test(m[4] || "") || !m[4] && +m[3] > 5 ? +m[3] : parseMin(m[3]) : rndSet().r; if (n < 1 || n > 20 || w < 30 || w > 1200 || r > 300) return; const Z = {n, w, r};
  return {t:rndTxt(Z), s:`Lancer le chrono, ${rndDur(Z)} min en tout`, fort:1, fait:() => { P().rnd = Z; persist(); startRunner(null, "rounds"); }};
}, 30);
offre("exemple", () => "5 x 6 min", 30);
offre("trouver", () => ({t:"Chrono de rounds", mots:"minuteur timer round sparring repos", a:`data-act="rnd-open"`, s:() => rndTxt(rndSet())}));
