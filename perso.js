/* Tako · tes séances à toi (2.115).
   - Cardio sur mesure : des blocs (échauffement, efforts en temps ou en distance, récupérations) que la séance guidée suit.
   - Ton catalogue : un exercice libre ou un étirement créé une fois est gardé (P().myEx, P().mySt) et se retrouve partout.
   - Dupliquer une séance, et un nom choisi à la main n'est plus jamais changé (s.nameSet).
   - Une création guidée : séance vide ou modèle prêt, méthode de cardio, routine toute prête. */
"use strict";

/* ---------- Cardio sur mesure ---------- */
const CINT = {
  facile:{n:"Facile", k:"var(--green)", z:[.6, .7], t:"Tu peux parler en phrases."},
  modere:{n:"Modéré", k:"var(--cardio)", z:[.7, .8], t:"Tu peux dire quelques mots, pas plus."},
  fort:{n:"Fort", k:"var(--red)", z:[.85, .95], t:"Deux ou trois mots, pas une phrase."},
  max:{n:"À fond", k:"var(--red)", z:null, t:"Tout ce que tu as, du début à la fin."},
};
/* Les blocs proposés quand on en ajoute un : on part de là, puis on règle. */
const CBLK = {
  echauf:{l:"Échauffement", n:1, m:"t", v:600, r:0, i:"facile"},
  continu:{l:"Continu", n:1, m:"t", v:1200, r:0, i:"modere"},
  inter:{l:"Effort", n:6, m:"t", v:180, r:60, i:"fort"},
  dist:{l:"Effort", n:8, m:"d", v:400, r:90, i:"fort"},
  calme:{l:"Retour au calme", n:1, m:"t", v:300, r:0, i:"facile"},
};
const cbId = () => uid("b");
const distTxt = m => m >= 1000 ? (m / 1000).toLocaleString("fr-FR", {maximumFractionDigits:2}) + " km" : m + " m";
const cbVal = b => b.m === "d" ? distTxt(b.v) : b.v % 60 ? mmss(b.v) : b.v / 60 + " min";
const cbTxt = b => `${b.n > 1 ? b.n + " × " : ""}${cbVal(b)}${b.n > 1 && b.r ? " · récup " + (b.r % 60 ? b.r + " s" : b.r / 60 + " min") : ""}`;
function cbInfo(b){
  const I_ = CINT[b.i] || CINT.modere, hm = hrmax();
  return (b.c ? b.c + " " : "") + I_.t + (I_.z ? ` Vers ${Math.round(hm * I_.z[0])}-${Math.round(hm * I_.z[1])} bpm.` : "");
}
/* Les blocs d'une méthode toute faite, pour partir de quelque chose quand on passe en « Sur mesure ». */
function cbFrom(x){
  const B = (k, o) => ({...CBLK[k], ...o, id:cbId()});
  if (x.proto === "4x4") return [B("echauf", {}), B("inter", {n:4, v:240, r:180}), B("calme", {})];
  if (x.proto === "rounds") return [B("echauf", {v:300}), B("inter", {l:"Round", n:num(x.rounds) || 6, v:num(x.work) || 300, r:num(x.rest) || 60}), B("calme", {v:180})];
  if (x.proto === "frac") return [B("echauf", {}), B("inter", {n:num(x.reps) || 10, v:num(x.work) || 30, r:num(x.rest) || 30, i:"max"}), B("calme", {})];
  const main = Math.max(10, (num(x.dur) || 40) - 10) * 60;
  return [B("echauf", {v:300}), B("continu", {v:main, i:x.proto === "z2" ? "facile" : "modere", l:x.proto === "z2" ? "Zone 2" : "Continu"}), B("calme", {})];
}
function persoPhases(x){
  const out = [];
  (x.blocks || []).forEach(b => { const k = (CINT[b.i] || CINT.modere).k, n = Math.max(1, b.n | 0);
    for (let j = 1; j <= n; j++) {
      out.push(b.m === "d" ? {l:n > 1 ? `${b.l} ${j} sur ${n} · ${distTxt(b.v)}` : `${b.l} · ${distTxt(b.v)}`, s:0, dist:b.v, i:cbInfo(b), k}
        : {l:n > 1 ? `${b.l} ${j} sur ${n}` : b.l, s:Math.max(5, b.v | 0), i:cbInfo(b), k});
      if (j < n && b.r > 0) out.push({l:"Récupération", s:b.r, i:"Facile. Continue de bouger, respire par le ventre.", k:"var(--green)"});
    } });
  return out;
}
const persoKm = x => (x.blocks || []).reduce((a, b) => a + (b.m === "d" ? b.n * b.v : 0), 0) / 1000;
/* Le résumé des blocs sur la page de la séance */
function persoBlocks(x){
  const B = x.blocks || [];
  return `<div class="list cb-list">${B.map((b, i) => `<div class="edrow"><button class="edmain" data-act="cb-edit" data-i="${i}"><b><i class="cb-dot" style="--k:${(CINT[b.i] || CINT.modere).k}"></i>${esc(b.l)}</b><span>${esc(cbTxt(b))} · ${esc((CINT[b.i] || CINT.modere).n.toLowerCase())}</span></button>
    <div class="edbtns"><button class="ibtn sm" data-act="cb-mv" data-i="${i}" data-v="-1" aria-label="Monter"${i ? "" : " disabled"}>${I.up}</button><button class="ibtn sm" data-act="cb-mv" data-i="${i}" data-v="1" aria-label="Descendre"${i < B.length - 1 ? "" : " disabled"}>${I.down}</button><button class="ibtn sm" data-act="cb-del" data-i="${i}" aria-label="Retirer">${I.trash}</button></div></div>`).join("")
    || `<p class="small" style="padding:14px">Aucun bloc. Ajoute ton échauffement, puis tes efforts.</p>`}</div>
    <div class="chips cb-add">${[["echauf","Échauffement"],["continu","Continu"],["inter","Intervalles"],["dist","Distance"],["calme","Retour au calme"]].map(([k, l]) => `<button class="chip" data-act="cb-add" data-v="${k}">${I.add}${l}</button>`).join("")}</div>`;
}
function cbSheet(x, i){
  const b = x.blocks[i];
  openSheet(`<h2>${esc(b.l)}</h2>
  <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
    ${field("cbk-l", "Nom du bloc", b.l, `maxlength="30"`)}
    <div class="field"><label>Mesure</label>${seg("cbk-m", b.m, [["t","En temps"],["d","En distance"]])}</div>
    <div class="grid2">${field("cbk-n", "Répétitions", b.n, `inputmode="numeric"`)}<div id="cbk-vbox">${cbValField(b.m, b.v)}</div></div>
    ${field("cbk-r", "Récup entre deux", b.r, `inputmode="numeric"`, "s")}
    <div class="field"><label>Intensité</label>${seg("cbk-i", b.i, Object.entries(CINT).map(([k, z]) => [k, z.n]))}</div>
    <div class="field"><label for="cbk-c">Consigne (facultatif)</label><textarea id="cbk-c" maxlength="200" placeholder="Ex. : allure 10 km, cadence 90">${esc(b.c || "")}</textarea></div>
  </div>
  <button class="btn block" style="margin-top:14px" data-act="cbk-save" data-i="${i}">Enregistrer</button>`);
  sheetState.cbk = {m:b.m, i:b.i};
}
const cbValField = (m, v) => m === "d" ? field("cbk-v", "Distance", v, `inputmode="numeric"`, "m") : field("cbk-v", "Durée", v % 60 ? mmss(v) : v / 60, `inputmode="decimal"`, v % 60 ? "min:s" : "min");
/* « 3 », « 2,5 » ou « 1:30 » → secondes */
function parseMin(t){ t = String(t || "").trim().replace(",", "."); if (/^\d+:\d{1,2}$/.test(t)) { const [m, s] = t.split(":"); return +m * 60 + +s; } const n = parseFloat(t); return isFinite(n) ? Math.round(n * 60) : null; }

/* Le bilan d'une séance de cardio : durée, distance, FC, et l'allure qui en découle */
const paceTxt = (min, km) => { if (!(min > 0 && km > 0)) return ""; const s = Math.round(min * 60 / km); return mmss(s) + " /km"; };
function cardioLogCard(x, d){
  const done = !!d.done, km = d.km ?? (persoKm(x) || "");
  const hist = allLogs().filter(l => l.kind === x.id && l.done && l.date !== d.date).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 6);
  return `<div class="field"><label>Intensité ressentie</label><div class="scale">${[1,2,3,4,5,6,7,8,9,10].map(v => `<button data-act="rpe" data-v="${v}" aria-pressed="${num(d.rpe) === v}">${v}</button>`).join("")}</div><div class="scale-ends"><span>1 · très facile</span><span>10 · à fond</span></div></div>
    <div class="grid3" style="margin-top:14px">${field("cdl-min", "Durée", d.minutes ?? x.dur ?? "", `inputmode="numeric"`, "min")}${field("cdl-km", "Distance", km === "" ? "" : String(km).replace(".", ","), `inputmode="decimal" placeholder="–"`, "km")}${field("cdl-fc", "FC moy.", d.fc ?? "", `inputmode="numeric" placeholder="–"`, "bpm")}</div>
    ${d.km && d.minutes ? `<p class="small">Allure : <b>${paceTxt(d.minutes, d.km)}</b></p>` : ""}
    <button class="btn block ${done ? "sec " : ""}" style="margin-top:12px" data-act="cd-done">${I.check}${done ? "Mettre à jour" : "Séance faite"}</button>
    ${hist.length ? `<div class="cd-hist"><span class="eyebrow">Tes dernières fois</span>${hist.map(l => `<div><span>${esc(fmtDate(l.date))}</span><b>${[l.minutes ? l.minutes + " min" : "", l.km ? String(l.km).replace(".", ",") + " km" : "", paceTxt(l.minutes, l.km), l.fc ? l.fc + " bpm" : "", l.rpe ? `intensité ${l.rpe}/10` : ""].filter(Boolean).join(" · ") || "faite"}</b></div>`).join("")}</div>` : ""}`;
}

/* ---------- Ton catalogue : exercices et étirements ---------- */
const myEx = () => (P().myEx ||= []);
const mySt = () => (P().mySt ||= []);
function myExKeep(e){ const L = myEx(), i = L.findIndex(z => z.k === e.k), keep = {k:e.k, n:e.n, t:e.t, load:e.load, s:e.s, r:[...e.r], rir:[...e.rir], rest:e.rest, step:e.step, u:e.u || "", cue:e.cue || ""}; if (i >= 0) L[i] = keep; else L.push(keep); }
function stMake(o){
  const n = String(o.n || "").trim().slice(0, 50), s = clamp(Math.round(num(o.s) || 30), 5, 600), two = !!o.two, how = String(o.how || "").split(/\n+/).map(t => t.trim()).filter(Boolean).slice(0, 8);
  return {id:o.id || "perso-" + (slugify(n) || uid("st")), n, perso:1, s, two, d:`${s} s${two ? " par côté" : ""}`, how:how.length ? how : ["Prends la position, puis respire lentement."], feel:String(o.feel || "").trim().slice(0, 120), err:"",
    ph:two ? [[n + " · côté gauche", s], [n + " · côté droit", s]] : [[n, s]]};
}
function stSheet(id){
  const z = id ? mySt().find(t => t.id === id) : null;
  openSheet(`<h2>${z ? "Modifier l'étirement" : "Nouvel étirement"}</h2>
  <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
    ${field("st-n", "Nom", z?.n || "", `maxlength="50" placeholder="Ex. : pigeon au sol"`)}
    <div class="grid2">${field("st-s", "Durée", z?.s || 30, `inputmode="numeric"`, "s")}<div class="field"><label>Côtés</label>${seg("st-two", z?.two ? "1" : "0", [["0","Un seul"],["1","Les deux"]])}</div></div>
    <div class="field"><label for="st-how">Comment le faire (une étape par ligne)</label><textarea id="st-how" maxlength="600">${esc((z?.how || []).join("\n"))}</textarea></div>
    ${field("st-feel", "Ce que tu dois sentir (facultatif)", z?.feel || "", `maxlength="120" placeholder="Ex. : l'arrière de la hanche"`)}
  </div>
  <button class="btn block" style="margin-top:14px" data-act="st-save" data-k="${esc(z?.id || "")}">Enregistrer</button>
  ${z ? `<button class="btn block line" style="margin-top:8px;color:var(--warn)" data-act="st-del" data-k="${esc(z.id)}">${I.trash}Supprimer cet étirement</button>` : ""}`);
  sheetState.st = {two:!!z?.two};
}
/* Profil de l'onglet Séances › Mes exercices */
function renderPerso(){
  const E = myEx(), T = mySt();
  view().innerHTML = backTo("seances", "Séances") + H("Mes exercices", "Ceux que tu as créés toi-même. Ils apparaissent dans le catalogue de chaque séance, en tête de liste.") + `
  <section class="sec"><h2>Salle</h2><div class="list">${E.map(e => `<div class="edrow"><div class="edmain"><b>${esc(e.n)}</b><span>${e.s} × ${e.r[0] === e.r[1] ? e.r[0] : e.r[0] + "-" + e.r[1]}${e.u === "s" ? " s" : ""} · repos ${e.rest} s</span></div><div class="edbtns"><button class="ibtn sm" data-act="myex-del" data-k="${esc(e.k)}" aria-label="Retirer ${esc(e.n)}">${I.trash}</button></div></div>`).join("")
    || `<p class="small" style="padding:14px">Aucun pour l'instant. Dans une séance de salle, « Exercice libre » en crée un et le garde ici.</p>`}</div></section>
  <section class="sec"><h2>Étirements</h2><div class="list">${T.map(t => `<button class="li" data-act="st-edit" data-k="${esc(t.id)}"><span class="ic" style="--k:var(--souple)">${I.stretch}</span><span><b>${esc(t.n)}</b><span>${esc(t.d)}</span></span><span class="chev">${I.pencil}</span></button>`).join("")
    || `<p class="small" style="padding:14px">Aucun pour l'instant.</p>`}</div>
    <button class="btn sm sec block" style="margin-top:10px" data-act="st-new">${I.add}Créer un étirement</button></section>
  <p class="small" style="margin-top:14px">Retirer un exercice d'ici ne le retire pas des séances où il est déjà.</p>`;
}

/* ---------- Dupliquer une séance ---------- */
function sessDup(id){
  const s = S(id); if (!s) return;
  const c = JSON.parse(JSON.stringify(s)); c.id = uid(s.type === "mobilite" ? "mob" : s.type); delete c.role; c.name = (s.name + " (copie)").slice(0, 40); c.nameSet = 1;
  if (c.blocks) c.blocks.forEach(b => { b.id = cbId(); });
  DB.sessions[c.id] = c; DB.order.splice(DB.order.indexOf(id) + 1, 0, c.id); persist();
  closeSheet(); state.mode = null; openSession(c.id); toast("Copie créée. Renomme-la et place-la dans Ma semaine.");
}

/* ---------- Créer une séance ---------- */
const TPL_LIST = () => { const seen = new Set(), out = []; Object.entries(CATALOG.TEMPLATES).forEach(([n, L]) => L.forEach((t, i) => { if (seen.has(t.name)) return; seen.add(t.name); out.push({n:+n, i, name:t.name, k:t.slots.length}); })); return out; };
function newSessSheet(){
  const D = {salle:"Tes exercices, tes charges, tes séries", combat:"JJB ou grappling no-gi", cardio:"Méthode toute faite ou tes propres blocs", mobilite:"Routine toute prête ou tes étirements"};
  openSheet(`<h2>Nouvelle séance</h2><div class="list" style="margin-top:12px">${Object.entries(TYPES).map(([t, T]) => `<button class="li" data-act="ns-type" data-v="${t}"><span class="ic" style="--k:${T.col}">${I[T.ic]}</span><span><b>${T.n}</b><span>${D[t]}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>`);
}
function newSessStep(t){
  if (t === "combat") { closeSheet(); combatSheet(null); return; }
  const row = (act, v, ic, col, n, d) => `<button class="li" data-act="${act}" data-v="${esc(v)}"><span class="ic" style="--k:${col}">${ic}</span><span><b>${esc(n)}</b><span>${esc(d)}</span></span><span class="chev">${I.chev}</span></button>`;
  if (t === "salle") openSheet(`<h2>Séance de salle</h2><p class="small">Pars d'une séance vide ou d'un modèle : tu changes ensuite tout ce que tu veux.</p><div class="list" style="margin-top:12px">
    ${row("ns-salle", "", I.add, "var(--salle)", "Séance vide", "Tu ajoutes tes exercices un par un")}
    ${TPL_LIST().map(z => row("ns-salle", z.n + ":" + z.i, I.salle, "var(--salle)", "Modèle · " + z.name, z.k + " exercices adaptés à ton matériel")).join("")}</div>`);
  else if (t === "cardio") openSheet(`<h2>Séance de cardio</h2><div class="list" style="margin-top:12px">
    ${row("ns-cardio", "perso", I.add, "var(--cardio)", "Sur mesure", "Tes blocs : échauffement, efforts en temps ou en distance, récup")}
    ${Object.entries(CATALOG.CARDIO).filter(([k]) => k !== "perso").map(([k, c]) => row("ns-cardio", k, I.bike, "var(--cardio)", c.n, c.d)).join("")}</div>`);
  else { const R = Object.entries(CATALOG.ROUTINES); openSheet(`<h2>Mobilité</h2><div class="list" style="margin-top:12px">
    ${row("ns-mob", "", I.add, "var(--souple)", "Routine vide", "Tu choisis tes étirements, ou tu crées les tiens")}
    ${R.map(([k, r]) => row("ns-mob", k, I.stretch, "var(--souple)", r.name, r.dur + " min · " + r.items.length + " étirements")).join("")}</div>`); }
}

/* ---------- Couleur et icône d'une séance (2.116) ---------- */
function lookSheet(id){
  const s = S(id); if (!s) return;
  const col = SCOL[s.col] ? s.col : "", ic = SICO.includes(s.ic) ? s.ic : "";
  openSheet(`<h2>Couleur et icône</h2><p class="small">Pour reconnaître « ${esc(s.name)} » d'un coup d'œil, dans ta semaine et sur l'écran du jour.</p>
    <div class="lk-prev"><span class="ic" style="--k:${colOf(s)}">${icOf(s)}</span><b>${esc(s.name)}</b></div>
    <div class="field"><label>Couleur</label><div class="lk-cols"><button class="lk-c lk-def" data-act="look-col" data-k="${id}" data-v="" aria-pressed="${!col}" aria-label="Couleur par défaut">Auto</button>${Object.entries(SCOL).map(([k, c]) => `<button class="lk-c" data-act="look-col" data-k="${id}" data-v="${k}" aria-pressed="${col === k}" aria-label="Couleur ${k}" style="--k:${c}"></button>`).join("")}</div></div>
    <div class="field" style="margin-top:14px"><label>Icône</label><div class="lk-ics"><button class="lk-i lk-def" data-act="look-ic" data-k="${id}" data-v="" aria-pressed="${!ic}" aria-label="Icône par défaut">Auto</button>${SICO.map(k => `<button class="lk-i" data-act="look-ic" data-k="${id}" data-v="${k}" aria-pressed="${ic === k}" aria-label="Icône ${k}" style="--k:${colOf(s)}">${I[k]}</button>`).join("")}</div></div>
    <button class="btn block" style="margin-top:16px" data-act="look-ok">C'est bon</button>`);
}

/* ---------- Les actions ---------- */
function persoClick(a, b, v, k){
  const x = state.sub ? S(state.sub) : null;
  switch (a) {
    case "new-sess": if (v) return false; newSessSheet(); return true;
    case "ns-type": newSessStep(v); return true;
    case "ns-salle": { closeSheet(); let s;
      if (!v) s = addSession({id:uid("salle"), type:"salle", name:"Nouvelle séance", dur:60, ex:[]});
      else { const [n, i] = v.split(":").map(Number), p = P(), g = genSalle(n, p.equip || "complete", p.level || "inter", tokens(p.dislikes))[i]; if (!g) return true;
        s = addSession({...g, nameSet:1, name:sessions("salle").some(z => z.name === g.name) ? g.name + " 2" : g.name}); }
      openSession(s.id); state.mode = "edit"; render(); toast(v ? "Modèle ajouté : change ce que tu veux." : "Ajoute tes exercices."); return true; }
    case "ns-cardio": { closeSheet(); const base = {id:uid("cardio"), type:"cardio", name:v === "perso" ? "Mon cardio" : CATALOG.CARDIO[v].n, proto:v, machine:"Vélo", dur:CATALOG.CARDIO[v]?.dur || 30};
      if (v === "perso") { base.blocks = [{...CBLK.echauf, id:cbId()}, {...CBLK.inter, id:cbId()}, {...CBLK.calme, id:cbId()}]; base.dur = phasesDur(persoPhases(base)); }
      const s = addSession(base); openSession(s.id); return true; }
    case "ns-mob": { closeSheet(); if (v) { const s = routineSession(v); persist(); if (s) openSession(s.id); return true; }
      const s = addSession({id:uid("mob"), type:"mobilite", name:"Ma routine", items:[], dur:0}); openSession(s.id); mobSheet(s); return true; }
    case "sess-dup": sessDup(k || x?.id); return true;
    case "look": lookSheet(k || x?.id); return true;
    case "look-col": case "look-ic": { const s = S(k); if (!s) return true; const f = a === "look-col" ? "col" : "ic"; if (v) s[f] = v; else delete s[f]; persist(); lookSheet(k); render(); if (state.sub === k) setAccent(colOf(s)); return true; }
    case "look-ok": closeSheet(); render(); return true;
    /* blocs du cardio sur mesure */
    case "cd-proto": if (v !== "perso" || !x) return false; if (!x.blocks?.length) x.blocks = cbFrom(x); x.proto = "perso"; x.dur = phasesDur(persoPhases(x)); persist(); render(); return true;
    case "cb-add": { if (!x) return true; (x.blocks ||= []).push({...CBLK[v], id:cbId()}); x.dur = phasesDur(persoPhases(x)); persist(); render(); cbSheet(x, x.blocks.length - 1); return true; }
    case "cb-edit": cbSheet(x, +b.dataset.i); return true;
    case "cb-mv": { const i = +b.dataset.i, j = i + +v, B = x.blocks; if (j < 0 || j >= B.length) return true; [B[i], B[j]] = [B[j], B[i]]; persist(); render(); return true; }
    case "cb-del": { const i = +b.dataset.i, gone = x.blocks.splice(i, 1)[0]; x.dur = phasesDur(persoPhases(x)); persist(); render(); toast(`« ${gone.l} » retiré.`, "Annuler", () => { x.blocks.splice(i, 0, gone); x.dur = phasesDur(persoPhases(x)); persist(); render(); }); return true; }
    case "cbk-m": { const old = sheetState.cbk.m; sheetState.cbk.m = v; setPressed(b); if (old !== v) $("#cbk-vbox").innerHTML = cbValField(v, v === "d" ? 400 : 180); return true; }
    case "cbk-i": sheetState.cbk.i = v; setPressed(b); return true;
    case "cbk-save": { const bl = x.blocks[+b.dataset.i], st = sheetState.cbk, raw = $("#cbk-v")?.value;
      const val = st.m === "d" ? Math.round(num(String(raw).replace(",", "."))) : parseMin(raw); if (!(val > 0)) { toast(st.m === "d" ? "Indique une distance en mètres." : "Indique une durée, par exemple 3 ou 1:30."); return true; }
      Object.assign(bl, {l:String($("#cbk-l")?.value || "").trim().slice(0, 30) || bl.l, m:st.m, v:st.m === "d" ? clamp(val, 25, 100000) : clamp(val, 5, 7200), n:clamp(Math.round(num($("#cbk-n")?.value) || 1), 1, 50), r:clamp(Math.round(num($("#cbk-r")?.value) || 0), 0, 1800), i:st.i, c:String($("#cbk-c")?.value || "").trim().slice(0, 200)});
      x.dur = phasesDur(persoPhases(x)); persist(); closeSheet(); render(); return true; }
    case "cd-mach": if (v !== "Autre") return false; openSheet(`<h2>Ton matériel ou ton sport</h2>${field("mach-n", "Nom", CATALOG.MACHINES.includes(x.machine) ? "" : x.machine || "", `maxlength="24" placeholder="Ex. : vélo elliptique, sac de frappe"`)}<button class="btn block" style="margin-top:12px" data-act="mach-save">Enregistrer</button>`); setTimeout(() => $("#mach-n")?.focus(), 50); return true;
    case "mach-save": { const n = String($("#mach-n")?.value || "").trim().slice(0, 24); if (!n) return true; x.machine = n; persist(); closeSheet(); render(); return true; }
    case "cd-done": { if (!x) return false; const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, mn = num($("#cdl-min")?.value), km = num(String($("#cdl-km")?.value || "").replace(",", ".")), fc = num($("#cdl-fc")?.value);
      d.done = true; d.minutes = mn > 0 ? Math.round(mn) : x.dur; if (km > 0) d.km = Math.round(km * 100) / 100; else delete d.km; if (fc > 0) d.fc = Math.round(fc); else delete d.fc;
      putLog(d); render(); toast(d.km ? `Séance notée · ${paceTxt(d.minutes, d.km)}.` : "Séance notée."); return true; }
    /* catalogue perso */
    case "go-perso": go("seances", "perso"); return true;
    case "myex-del": { const L = myEx(), i = L.findIndex(e => e.k === k); if (i < 0) return true; const gone = L.splice(i, 1)[0]; persist(); render(); toast(`« ${gone.n} » retiré de tes exercices.`, "Annuler", () => { L.splice(i, 0, gone); persist(); render(); }); return true; }
    case "st-new": stSheet(null); return true;
    case "st-edit": stSheet(k); return true;
    case "st-two": sheetState.st.two = v === "1"; setPressed(b); return true;
    case "st-save": { const n = String($("#st-n")?.value || "").trim(); if (!n) { toast("Donne un nom à l'étirement."); return true; }
      const L = mySt(), old = k ? L.findIndex(t => t.id === k) : -1, z = stMake({id:old >= 0 ? k : null, n, s:$("#st-s")?.value, two:sheetState.st.two, how:$("#st-how")?.value, feel:$("#st-feel")?.value});
      if (old < 0 && L.some(t => t.id === z.id)) z.id += "-" + L.length;
      if (old >= 0) L[old] = z; else L.push(z);
      const m = sheetState.mob; if (m && old < 0) { m.items.push(z.id); persist(); const s = S(m.id); if (s) { s.items = [...m.items]; s.dur = phasesDur(mobPhases(s)); } closeSheet(); mobSheet(S(m.id)); sheetState.mob.items = [...m.items]; persist(); toast("Étirement créé et ajouté à la routine."); return true; }
      DB.sessions && Object.values(DB.sessions).forEach(s => { if (s.type === "mobilite" && (s.items || []).includes(z.id)) s.dur = phasesDur(mobPhases(s)); });
      persist(); closeSheet(); render(); toast("Étirement enregistré."); return true; }
    case "st-del": { const L = mySt(), i = L.findIndex(t => t.id === k); if (i < 0) return true; L.splice(i, 1); Object.values(DB.sessions).forEach(s => { if (s.type === "mobilite" && s.items) s.items = s.items.filter(id => id !== k); }); persist(); closeSheet(); render(); toast("Étirement supprimé."); return true; }
  }
  return false;
}
