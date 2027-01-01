/* Tako · pages/dojo/club.js
   Le drill du club : ce qu'on va travailler ensemble, et le réviser avant. */
"use strict";
/* ============================== DRILLS DU CLUB (2.123) ==============================
   « Samedi on drille ces passages » : celui qui a la clé GitHub choisit une date et des fiches de ses cours, et publie le
   drill dans la bibliothèque partagée (drills.bin, chiffré comme le reste, même clé du club). Tous ceux qui ont rejoint la
   bibliothèque le voient dans leur Dojo et sur Aujourd'hui, avec un lien vers chaque fiche (le cours se prend d'un toucher
   s'ils ne l'ont pas encore) et les cartes de ces fiches, pour arriver à la salle à jour.
   Un drill : {id, date "AAAA-MM-JJ", h "19:00" ou "", note, by, at, items:[{b (id du cours dans la bibliothèque), c (nom du cours),
   t (titre de la fiche), i (son numéro), s (début de l'extrait, en s)}]}. Les fiches se retrouvent par titre, puis par numéro. */
const DR_K = "kuzushi.drills";
const CLUBDR = {list:null, err:"", loading:false, at:0, edit:null, busy:false};
try { CLUBDR.list = JSON.parse(localStorage.getItem(DR_K) || "null"); } catch {}
const drBid = v => v?.bib?.id || (P().bibOut || {})[v?.id]?.id || null;
const drCourse = b => { if (typeof vSync === "function") vSync(); return VIDEOS.find(v => drBid(v) === b) || null; };
const drIdx = (v, it) => { if (!v) return -1; const j = v.ch.findIndex(c => c.n === it.t); return j >= 0 ? j : v.ch[it.i] ? it.i : -1; };
const drDay = d => fmtDate(d, {weekday:"long", day:"numeric", month:"long"});
const drWhen = d => { const n = Math.round((Date.parse(d.date + "T12:00:00") - Date.parse(today() + "T12:00:00")) / 864e5);
  return (n === 0 ? "aujourd'hui" : n === 1 ? "demain" : drDay(d.date)) + (d.h ? " à " + d.h.replace(":", " h ").replace(/ h 00$/, " h") : ""); };
const drSoon = () => (CLUBDR.list || []).filter(d => d.date >= today()).sort((a, b) => (a.date + a.h).localeCompare(b.date + b.h));
const drCanWrite = () => typeof clCfg === "function" && !!clCfg().token && bibOn();
/* Où en est l'ami sur ce drill : fiches présentes et déjà travaillées */
function drState(d){ return d.items.map(it => { const v = drCourse(it.b), j = drIdx(v, it), k = j >= 0 ? fkey(v, j) : null;
  return {it, v, j, k, ok:!!k && typeof vkStatus === "function" && vkStatus(k) !== "apprendre"}; }); }

async function drLoad(force){
  if (!bibOn() || CLUBDR.loading || navigator.onLine === false) return; if (!force && CLUBDR.at && Date.now() - CLUBDR.at < 5 * 60e3) return;
  CLUBDR.loading = true;
  try { const key = await bibKeyGet(), u8 = await bibGet("drills.bin"); CLUBDR.list = (u8 ? (await bibJson(key, u8)).d || [] : []).filter(d => d?.id && /^\d{4}-\d\d-\d\d$/.test(d.date) && Array.isArray(d.items)); CLUBDR.at = Date.now(); CLUBDR.err = "";
    try { localStorage.setItem(DR_K, JSON.stringify(CLUBDR.list)); } catch {} }
  catch (e) { CLUBDR.err = e.message || "Drills illisibles."; CLUBDR.at = Date.now(); }
  CLUBDR.loading = false;
  if ((state.tab === "ecole" && (!state.sub || /^drill/.test(state.sub))) || (state.tab === "jour" && !state.sub)) renderLibre();
}
/* Lecture fraîche (API) avant d'écrire, puis un seul commit */
async function drWrite(fn, msg){
  const key = await bibKeyGet();
  await bibCommit(async () => { const u8 = await bibApiBytes("drills.bin");
    let L = u8 ? (await bibJson(key, u8)).d || [] : [];
    L = fn(L).filter(d => d.date >= addDays(today(), -30));
    CLUBDR.list = L; return [{path:"drills.bin", u8:await bibSeal(key, {v:1, d:L})}]; }, msg);
  CLUBDR.at = Date.now(); try { localStorage.setItem(DR_K, JSON.stringify(CLUBDR.list)); } catch {}
}

/* ---------- Ce que voient tous les amis ---------- */
function drHomeCard(){
  if (!bibOn()) return ""; if (!CLUBDR.at) setTimeout(() => drLoad(), 0);
  const L = drSoon(), can = drCanWrite();
  if (!L.length && (!can || !VIDEOS.length)) return "";
  return `<section class="sec dr-home"><div class="h2row"><h2>Drills avec le club</h2>${can ? `<button class="btn sm sec" data-act="dr-new">${I.add}Prévoir</button>` : ""}</div>
    ${L.length ? `<div class="list">${L.slice(0, 3).map(d => { const S = drState(d), ok = S.filter(x => x.ok).length;
      return `<button class="li dr-li" data-act="go" data-tab="ecole" data-sub="drill:${esc(d.id)}"><span class="ic" style="--k:var(--tapis)">${I.tapis}</span><span><b>${esc(drWhen(d)[0].toUpperCase() + drWhen(d).slice(1))}</b><span>${S.length} passage${S.length > 1 ? "s" : ""} à réviser · ${ok === S.length ? "tu es prêt" : `${ok} sur ${S.length} fait${ok > 1 ? "s" : ""}`}${d.by ? " · par " + esc(d.by) : ""}</span></span><span class="chev">${I.chev}</span></button>`; }).join("")}</div>`
    : `<p class="small" style="margin:0">Prévois les passages à driller à la salle : tes amis les verront ici pour réviser avant.</p>`}</section>`;
}
/* Sur Aujourd'hui : un drill dans les 7 jours */
function drJourCard(){
  if (!bibOn()) return ""; if (!CLUBDR.at) setTimeout(() => drLoad(), 0);
  const d = drSoon().find(x => x.date <= addDays(today(), 7)); if (!d) return "";
  const S = drState(d), ok = S.filter(x => x.ok).length;
  return `<button class="card dr-jour" data-act="go" data-tab="ecole" data-sub="drill:${esc(d.id)}"><span class="eyebrow">Drill ${esc(drWhen(d))}</span><b>${esc(S.map(x => x.it.t).slice(0, 3).join(" · "))}${S.length > 3 ? " …" : ""}</b><small>${ok === S.length ? "Tu es prêt" : `Révise avant : ${ok} sur ${S.length} passage${S.length > 1 ? "s" : ""} fait${ok > 1 ? "s" : ""}`}</small></button>`;
}
function renderDrill(id){
  const B = backTo("ecole", "Dojo"), d = (CLUBDR.list || []).find(x => x.id === id);
  if (!d) { if (navigator.onLine === false || CLUBDR.err) { ecris(B + H("Drill", "La bibliothèque ne répond pas : il faut du réseau pour lire ce drill.")); return; }
    if (!CLUBDR.at || CLUBDR.loading) { drLoad(true); ecris(B + H("Drill", "Chargement…")); return; }
    ecris(B + H("Drill", "Ce drill n'existe plus : il a peut-être été retiré.")); return; }
  const S = drState(d), ok = S.filter(x => x.ok).length, keys = S.filter(x => x.k).map(x => x.k), miss = [...new Set(S.filter(x => !x.v).map(x => x.it.b))];
  const mine = drCanWrite();
  ecris(B + H(`Drill ${esc(drWhen(d))}`, `${d.by ? `Prévu par ${esc(d.by)}. ` : ""}Révise ces passages avant de venir : ${ok} sur ${S.length} fait${ok > 1 ? "s" : ""}.`) + `
    ${d.note ? `<div class="card dr-note">${esc(d.note).replace(/\n/g, "<br>")}</div>` : ""}
    <section class="sec"><h2>Les passages</h2><div class="list">${S.map(x => x.k
      ? `<button class="li" data-act="go" data-tab="ecole" data-sub="fiche:${esc(x.v.id)}:${x.j}"><span class="ic" style="--k:${x.ok ? "var(--souple)" : "var(--tapis)"}">${x.ok ? I.ok : I.play}</span><span><b>${esc(x.v.ch[x.j].n)}</b><span>${esc(x.v.n)}${x.v.ch[x.j].t != null ? " · " + fmtT(x.v.ch[x.j].t) : ""}${x.ok ? " · déjà travaillée" : ""}</span></span><span class="chev">${I.chev}</span></button>`
      : `<div class="li dr-miss"><span class="ic" style="--k:var(--line)">${I.info}</span><span><b>${esc(x.it.t)}</b><span>${esc(x.it.c)} · cours pas encore sur ce téléphone</span></span></div>`).join("")}</div>
      ${miss.map(b => `<button class="btn block" style="margin-top:10px" data-act="dr-take" data-v="${esc(b)}"${bibState.busy ? " disabled" : ""}>${I.download}Prendre « ${esc(S.find(x => x.it.b === b).it.c)} »</button>`).join("")}</section>
    ${/* le jour même, on drille ; avant, on révise */ (B => d.date === today() ? B.reverse() : B)([keys.length ? `<button class="btn block" style="margin-top:14px" data-act="dr-cards" data-v="${esc(d.id)}">Réviser ces passages en cartes</button>` : "", `<button class="btn block" style="margin-top:14px" data-act="dg-club" data-k="${esc(d.id)}">${I.play}Lancer le drill</button>`]).filter(Boolean).map((z, i) => i || miss.length ? z.replace('class="btn block"', 'class="btn block sec"').replace("margin-top:14px", i ? "margin-top:10px" : "margin-top:14px") : z).join("")}
    <button class="btn block sec" style="margin-top:10px" data-act="dr-send" data-v="${esc(d.id)}">${I.share}Prévenir les amis</button>
    ${mine ? `<div class="row" style="margin-top:10px;gap:10px"><button class="btn sec" style="flex:1" data-act="dr-edit" data-v="${esc(d.id)}">Modifier</button><button class="btn sec" style="flex:1" data-act="dr-del" data-v="${esc(d.id)}">Retirer</button></div>` : ""}`);
}

/* ---------- Prévoir un drill (avec la clé GitHub) ---------- */
function drNew(id){
  const d = id && (CLUBDR.list || []).find(x => x.id === id);
  const next = () => { for (let k = 1; k <= 7; k++) { const x = addDays(today(), k); if (sessOn(x).some(s => s.type === "combat")) return x; } return addDays(today(), 1); };
  CLUBDR.edit = d ? JSON.parse(JSON.stringify(d)) : {id:uid("drill"), date:next(), h:P().classStart || "", note:"", items:[], open:null};
  go("ecole", "drill-new");
}
function renderDrillNew(){
  const E = CLUBDR.edit; if (!E) return void go("ecole");
  const has = (v, i) => E.items.some(it => it.b === drBid(v) && it.t === v.ch[i].n);
  const C = VIDEOS.filter(v => v.ch?.length);
  ecris(backTo("ecole", "Dojo") + H(E.at ? "Modifier le drill" : "Prévoir un drill", "Choisis les passages à driller : tes amis les verront dans leur Dojo et pourront réviser les fiches avant de venir.") + `
    <div class="card"><div class="row" style="gap:10px;flex-wrap:nowrap"><label class="field" style="flex:1.4;margin:0"><span class="small">Jour</span><input class="input" type="date" id="dr-date" value="${esc(E.date)}" min="${today()}"></label>
      <label class="field" style="flex:1;margin:0"><span class="small">Heure</span><input class="input" type="time" id="dr-h" value="${esc(E.h || "")}"></label></div>
      <label class="field" style="margin:12px 0 0"><span class="small">Un mot pour les amis (facultatif)</span><textarea class="input" id="dr-note" rows="2" maxlength="400" placeholder="Ex. : on enchaîne les deux passages, 3 rounds chacun">${esc(E.note || "")}</textarea></label></div>
    <section class="sec"><h2>Passages choisis · ${E.items.length}</h2>${E.items.length ? `<div class="list">${E.items.map((it, n) => `<div class="li dr-sel"><span class="ic" style="--k:var(--souple)">${I.ok}</span><span><b>${esc(it.t)}</b><span>${esc(it.c)}</span></span><button class="ibtn" data-act="dr-rm" data-v="${n}" aria-label="Retirer « ${esc(it.t)} »">${I.close}</button></div>`).join("")}</div>` : `<p class="small" style="margin:0">Aucun pour l'instant : ouvre un cours ci-dessous et touche les fiches à driller.</p>`}</section>
    <section class="sec"><h2>Ajouter des fiches</h2>${C.length ? C.map(v => { const b = drBid(v), op = E.open === v.id;
      return `<div class="card dr-c"><button class="dr-ch" data-act="dr-open" data-v="${esc(v.id)}" aria-expanded="${op}"><b>${esc(v.n)}</b><small>${b ? `${v.ch.length} fiches` : "pas encore dans la bibliothèque : tes amis ne pourraient pas l'ouvrir"}</small><span class="chev">${I.chev}</span></button>
        ${op ? (b ? `<div class="list">${v.ch.map((c, i) => `<button class="li dr-f${has(v, i) ? " on" : ""}" data-act="dr-pick" data-v="${esc(v.id)}" data-k="${i}" aria-pressed="${has(v, i)}"><span class="ic" style="--k:${has(v, i) ? "var(--souple)" : "var(--line)"}">${has(v, i) ? I.ok : I.add}</span><span><b>${esc(c.n)}</b><span>${esc(c.pos || c.chap || "")}${c.t != null ? " · " + fmtT(c.t) : ""}</span></span></button>`).join("")}</div>`
          : `<button class="btn block sec" style="margin-top:10px" data-act="bib-share" data-k="${esc(v.id)}">Le mettre dans la bibliothèque</button>`) : ""}</div>`; }).join("") : `<p class="small">Ajoute d'abord un cours.</p>`}</section>
    <button class="btn block" style="margin-top:16px" data-act="dr-pub"${CLUBDR.busy || !E.items.length ? " disabled" : ""}>${CLUBDR.busy ? "Publication…" : E.at ? "Mettre à jour pour le club" : "Publier pour le club"}</button>`);
  const keep = () => { E.date = $("#dr-date")?.value || E.date; E.h = $("#dr-h")?.value || ""; E.note = ($("#dr-note")?.value || "").trim(); };
  ["#dr-date", "#dr-h", "#dr-note"].forEach(s => $(s)?.addEventListener("input", keep));
}
async function drPub(){
  const E = CLUBDR.edit; if (!E || CLUBDR.busy) return;
  if (!E.items.length) return toast("Choisis au moins une fiche.");
  if (!/^\d{4}-\d\d-\d\d$/.test(E.date) || E.date < today()) return toast("Choisis un jour à venir.");
  if (await bibCanWrite() === false) return toast(bibState.werr || "Ta clé GitHub ne peut pas écrire dans la bibliothèque.", null, null, 9000);
  CLUBDR.busy = true; render();
  const d = {id:E.id, date:E.date, h:E.h || "", note:E.note || "", by:P().name || "", at:Date.now(), items:E.items};
  try { await drWrite(L => [...L.filter(x => x.id !== d.id), d], `drill : ${d.date}`);
    CLUBDR.edit = null; CLUBDR.busy = false; go("ecole", "drill:" + d.id);
    toast("Drill publié : tes amis le voient dans leur Dojo.", "Prévenir", () => drSend(d.id), 9000);
  } catch (e) { CLUBDR.busy = false; render(); toast(e.message || "Publication impossible.", null, null, 9000); }
}
function drDel(id){ openSheet(`<h2>Retirer ce drill ?</h2><p class="small">Il disparaît du Dojo de tes amis.</p><button class="btn block dng" data-act="dr-delgo" data-v="${esc(id)}">Retirer</button>`); }
async function drDelGo(id){
  closeSheet();
  try { await drWrite(L => L.filter(x => x.id !== id), "drill retiré"); go("ecole"); toast("Drill retiré."); }
  catch (e) { toast(e.message || "Retrait impossible."); }
}
/* Prévenir : le message tout prêt (WhatsApp, SMS…), avec la liste et le lien de l'app */
async function drSend(id){
  const d = (CLUBDR.list || []).find(x => x.id === id); if (!d) return;
  const url = location.origin + location.pathname.replace(/index\.html$/, "");
  const text = `Drill ${drWhen(d)} :\n${d.items.map(it => `• ${it.t} (${it.c})`).join("\n")}${d.note ? "\n" + d.note : ""}\n\nLes fiches et les vidéos sont dans Tako, onglet Dojo › Drills avec le club : ${url}`;
  try { if (navigator.share) { await navigator.share({title:"Drill", text}); return; } } catch (e) { if (e?.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast("Message copié : colle-le dans le groupe."); } catch { toast("Copie impossible."); }
}
async function drTake(b){
  if (!bibState.list) await bibLoad(true);
  if (!(bibState.list || []).some(x => x.id === b)) return toast("Ce cours n'est plus dans la bibliothèque.");
  await bibTake(b); render();
}
function drClick(a, v, k){
  if (!a.startsWith("dr-")) return false;
  const E = CLUBDR.edit;
  if (a === "dr-new") drNew();
  else if (a === "dr-edit") drNew(v);
  else if (a === "dr-open" && E) { E.open = E.open === v ? null : v; render(); }
  else if (a === "dr-pick" && E) { const c = vidOf(v), i = +k, f = c?.ch[i], b = drBid(c); if (!f || !b) return true;
    const n = E.items.findIndex(it => it.b === b && it.t === f.n);
    if (n >= 0) E.items.splice(n, 1); else E.items.push({b, c:c.n, t:f.n, i, s:f.t || 0}); render(); }
  else if (a === "dr-rm" && E) { E.items.splice(+v, 1); render(); }
  else if (a === "dr-pub") drPub();
  else if (a === "dr-del") drDel(v);
  else if (a === "dr-delgo") drDelGo(v);
  else if (a === "dr-send") drSend(v);
  else if (a === "dr-take") drTake(v);
  else if (a === "dr-cards") { const d = (CLUBDR.list || []).find(x => x.id === v); if (d) cardsStart("drill", d.id, drState(d).filter(x => x.k).map(x => x.k)); }
  else return false;
  return true;
}
famille("dr-", (a, b, {k, v}) => drClick(a, v, k));
page("ecole/drill-new", renderDrillNew);
page("ecole/drill:", renderDrill);
bloc("jour", z => z.past ? "" : drJourCard(), 20);
