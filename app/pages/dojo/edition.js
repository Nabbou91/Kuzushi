/* Tako · pages/dojo/edition.js
   Modifier une fiche à la main, ou en écrire une. */
"use strict";
/* ============================== CORRIGER UNE FICHE À LA MAIN ==============================
   Toutes les fiches se corrigent, celles livrées avec l'app comprises (une copie corrigée remplace l'original,
   qui revient si on retire la copie). Une ligne par élément ; les détails commencent par leur temps : « 1:25 Tête basse ».
   « (vu) » ou « (déduit) » en fin de ligne marque un détail vu à l'image ou déduit. */
const tParse = x => { const m = String(x || "").trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/); return m ? (+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3] : /^\d+$/.test(String(x || "").trim()) ? +x : null; };
const tFmt = s => s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : mmss(s);
/* 3.1 : dans un cours en plusieurs vidéos, on écrit le temps de la vidéo de la fiche ; « v3 1:20 » : dans la vidéo 3 */
const tEcrit = (v, t, k) => { const p = vPart(v, t); return p ? (p.k === k ? "" : `v${p.k + 1} `) + tFmt(t - p.d) : tFmt(t); };
const tLu = (v, x, k) => { const m = /^(?:v(\d+)\s+)?(\S+)$/i.exec(String(x || "").trim()), t = m ? tParse(m[2]) : null; if (t == null || !v.vids) return m?.[1] ? null : t; const p = v.vids[m[1] ? +m[1] - 1 : k]; return p && t <= p[2] ? p[1] + t : null; };
const linesOf = a => (a || []).join("\n");
const timedOf = (a, v, k) => (a || []).map(([t, s, src]) => `${s != null ? tEcrit(v, s, k) + " " : ""}${t}${src === "vu" ? " (vu)" : src === "deduit" ? " (déduit)" : ""}`).join("\n");
function timedParse(txt, needTime, v = {}, k = 0){
  const out = [], bad = [];
  String(txt || "").split("\n").map(l => l.trim()).filter(Boolean).forEach(l => {
    const m = l.match(/^((?:v\d+\s+)?(?:\d+:)?\d{1,2}:\d{2})\s+(.+)$/i), src = /\((vu|déduit|deduit)\)\s*$/i.exec(l);
    let text = (m ? m[2] : l).replace(/\s*\((vu|déduit|deduit)\)\s*$/i, "").trim(), s = m ? tLu(v, m[1], k) : null;
    if (needTime && s == null) { bad.push(l); return; }
    const p = [text.slice(0, 300), s]; if (src) p.push(/vu/i.test(src[1]) ? "vu" : "deduit"); out.push(p);
  });
  return {out, bad};
}
const EDF = [["ctrl", "L'essentiel"], ["grip", "Prises et contrôles"], ["appui", "Appuis et déplacements"], ["err", "Erreurs à éviter"], ["react", "Réactions de l'adversaire"], ["next", "Enchaînements"], ["instr", "Détails de l'instructeur"], ["pourquoi", "Pourquoi ça marche"]];
function renderEdit(id, i){
  const v = vidOf(id); if (!v) { state.sub = null; return renderVideos(); }
  const isNew = String(i).startsWith("new"), at = isNew ? +String(i).slice(3) : +i, c = isNew ? {t:(v.ch[at]?.t ?? 0) + 30, n:"", det:[]} : v.ch[at];
  if (!c) { state.sub = "video:" + id; return renderVideo(id); }
  const vk_ = vPart(v, c.t)?.k ?? 0;
  const ta = (k, l, val, ph = "", h = 90) => `<div class="field"><label for="ed-${k}">${l}</label><textarea id="ed-${k}" class="fk-note ed-ta" style="min-height:${h}px" placeholder="${esc(ph)}">${esc(val)}</textarea></div>`;
  ecris(backTo("ecole", "Fiche", isNew ? "video:" + id : `fiche:${id}:${at}`) + H(isNew ? "Nouvelle fiche" : "Corriger la fiche", esc(v.n)) + `
    <div class="card ed">
      ${field("ed-n", "Nom", c.n, 'maxlength="80"')}
      <div class="grid2">${field("ed-t", "Début", tEcrit(v, c.t, vk_), 'inputmode="numbers-and-punctuation" placeholder="1:25"')}${field("ed-chap", "Chapitre", c.chap || "", 'maxlength="60" placeholder="Optionnel"')}</div>
      ${field("ed-pos", "Position de départ", c.pos || "", 'maxlength="120"')}
      ${ta("idee", "Objectif", c.idee || "", "En une phrase", 60)}
      ${ta("det", "Étapes et détails", timedOf(c.steps || c.det, v, vk_), "1:25 Tête basse, mains devant\n1:40 Contrôle des chevilles (vu)", 150)}
      <p class="small" style="margin:-4px 0 0">Une ligne par détail, son temps en premier. « (vu) » : visible à l'image ; « (déduit) » : pas dit par l'instructeur.${v.vids ? ` Le temps est celui de la vidéo ${vk_ + 1} ; pour une autre, écris « v3 1:20 ».` : ""}</p>
      ${EDF.map(([k, l]) => ta(k, l, linesOf(c[k]), "Une ligne par point", 60)).join("")}
      ${field("ed-test", "À tenter en sparring", c.test || "", 'maxlength="200"')}
      <p class="small" id="ed-err" style="color:var(--warn-ink);margin:0"></p>
      <button class="btn block" data-act="ed-save" data-k="${esc(id)}" data-v="${esc(String(i))}">Enregistrer</button>
      ${isNew ? "" : `<button class="btn block line" data-act="ed-del" data-k="${esc(id)}" data-v="${at}">Supprimer cette fiche</button>`}</div>
    <p class="small">Tes notes, statuts et révisions restent attachés à la fiche, même si tu changes son nom.</p>`);
}
/* Lit le formulaire ; renvoie une erreur, ou rien si c'est enregistré */
function editSave(id, i){
  const v = vidOf(id); if (!v) return "Cours introuvable.";
  const isNew = String(i).startsWith("new"), at = isNew ? +String(i).slice(3) : +i, val = k => ($("#ed-" + k)?.value || "").trim();
  const n = val("n").slice(0, 80), k0 = vPart(v, isNew ? (v.ch[at]?.t ?? 0) + 30 : v.ch[at].t)?.k ?? 0, t = tLu(v, val("t"), k0), k1 = t == null ? k0 : vPart(v, t)?.k ?? 0;
  if (!n) return "Donne un nom à la fiche.";
  if (t == null || t > v.dur + 5) return "Début invalide : écris-le comme 1:25 (minutes:secondes), dans la durée de la vidéo.";
  if (v.ch.some((c, j) => c.n === n && (isNew || j !== at))) return `Une autre fiche s'appelle déjà « ${n} ».`;
  const D = timedParse(val("det"), true, v, k1); if (D.bad.length) return `Ces lignes n'ont pas de temps au début : « ${D.bad[0]} ».`;
  const f = {t, n, det:D.out}, opt = (k, x) => { if (x && (!Array.isArray(x) || x.length)) f[k] = x; };
  opt("chap", val("chap").slice(0, 60)); opt("pos", val("pos").slice(0, 120)); opt("idee", val("idee").slice(0, 400)); opt("test", val("test").slice(0, 200));
  EDF.forEach(([k]) => opt(k, val(k).split("\n").map(x => x.trim()).filter(Boolean).slice(0, 15)));
  const {local, over, ...base} = v, ch = v.ch.map(c => ({...c}));
  if (isNew) ch.push(f); else { const {steps, ...old} = ch[at]; ch[at] = {...f, ...Object.fromEntries(["type", "vers", "voir", "retire", "sur", "vus"].filter(k => old[k]).map(k => [k, old[k]]))};
    /* 2.134 : une étape reformulée garde sa raison, son erreur et son détail vu à l'image (ils se retrouvent par le texte de l'étape) */
    const S0 = steps || old.det || [], N = new Map(S0.length === f.det.length ? S0.map((z, k) => [z[0].slice(0, 300), f.det[k][0]]).filter(([a, b]) => a !== b) : []);
    if (N.size) ["sur", "vus"].forEach(k => { if (ch[at][k]) ch[at][k] = ch[at][k].map(z => [...z.slice(0, -1), N.get(z.at(-1)) || z.at(-1)]); }); } /* 2.131 : corriger une fiche garde sa place dans le plan */
  ch.sort((a, b) => a.t - b.t);
  courseSave({...base, ch}, v); if (!isNew) renameKey(v, v.ch[at], f);
  go("ecole", `fiche:${id}:${vidOf(id).ch.findIndex(c => c.n === n)}`); toast(isNew ? "Fiche ajoutée." : "Fiche corrigée."); return null;
}
/* Même fiche, nouveau nom : ses données suivent sans attendre la règle du « même moment de la vidéo » */
function renameKey(v, a, b){ if (a.n === b.n) return; const ko = v.id + "/" + slug(a.n), kn = v.id + "/" + slug(b.n), K = P().vk || {}; if (K[ko] && !K[kn]) { K[kn] = K[ko]; delete K[ko]; persist(); } }
function editDelete(id, at){
  const v = vidOf(id); if (!v || v.ch.length < 2) return toast("Un cours garde au moins une fiche.");
  const {local, over, ...base} = v; courseSave({...base, ch:v.ch.filter((c, j) => j !== at)}, null);
  go("ecole", "video:" + id); toast("Fiche supprimée. Ses notes restent gardées si elle revient.");
}

/* ce que font ses boutons */
agir({
  "ed-save": (b, {k, v}) => { const err = editSave(k, v); if (err) { const e = $("#ed-err"); if (e) e.textContent = err; } },
  "ed-del": (b, {k, v}) => openSheet(`<h2>Supprimer cette fiche ?</h2><p class="small">Ses notes et révisions restent gardées : elles reviennent si la fiche revient.</p><button class="btn block dng" style="margin-top:12px" data-act="ed-del-go" data-k="${esc(k)}" data-v="${esc(v)}">Supprimer</button>`),
  "ed-del-go": (b, {k, v}) => { closeSheet(); editDelete(k, +v); }
});
page("ecole/edit:", r => renderEdit(...r.split(":")));
