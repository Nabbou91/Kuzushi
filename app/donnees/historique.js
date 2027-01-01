/* Tako · donnees/historique.js
   Ce qui a changé depuis un mois, et le défaire, une chose à la fois.
   (6.0) À chaque enregistrement, Tako compare tes données à ce qu'elles étaient, morceau par morceau : une
   séance notée, une pesée, un réglage, l'état d'une fiche. Ce qui a bougé est gardé un mois sur l'appareil, avec l'avant et l'après. D'où :

     geste("Série supprimée.", () => { … })   fait, enregistre, redessine, et « Annuler » remet exactement ce qui a bougé, rien d'autre
     hiDefait(h)                              défait un changement d'il y a dix jours sans toucher à ce qui est venu après
     hiListe()                                l'historique, du plus récent au plus ancien (Profil › Sauvegardes › Ce qui a changé)

   Un morceau a une adresse : « logs/2026-12-30_lun », « prof/weights/2026-12-30 », « week/3 ». Chaque changement porte son heure : c'est aussi ce
   qu'il faudrait à deux appareils pour se mettre d'accord, le jour où tu le voudras. Les cours (gros, et rangés dans leur propre base) n'y sont pas. */
"use strict";
const HI = {p:null, vu:null, L:null, att:null, open(){ return idbOuvre(this, "kuzushi-historique", 1, db => db.createObjectStore("h", {keyPath:"at"})); }};
const HI_JOURS = 31, HI_MAX = 500, HI_HORS = new Set(["courses", "pig"]); /* ce qui se recalcule, ou vit ailleurs */
/* ce que Tako note pour lui-même (la dernière fiche ouverte, les annonces déjà faites) : seul, ce n'est pas un changement */
const HI_BRUIT = /^(prof\/(vlast|vsnap|dechVu|dechY|progV|prog245|foAt|foH|bibOut|bibNo|ill|valias|attend)|yagura\/(seen|log))(\/|$)/;
const hiObjet = x => !!x && typeof x === "object" && !Array.isArray(x), HI_LISTES = new Set(["pains", "techs"]); /* des listes où chaque chose a son nom */
/* chaque morceau des données, en texte : adresse → JSON */
function hiMorceaux(){
  const M = new Map(), met = (a, x) => { if (x !== undefined) M.set(a, JSON.stringify(x)); };
  const carte = (a, o) => { for (const k of Object.keys(o)) met(a + "/" + k, o[k]); }; /* une boîte vide n'est pas un morceau : la remettre effacerait ce qu'on y a mis depuis */
  for (const k of Object.keys(DB)) { const x = DB[k]; if (k === "v" || k === "meta") continue;
    if (k === "prof") { for (const q of Object.keys(x)) if (!HI_HORS.has(q)) hiObjet(x[q]) ? carte("prof/" + q, x[q]) : met("prof/" + q, x[q]); }
    else if (HI_LISTES.has(k)) (x || []).forEach(z => met(k + "/#" + z.id, z)); else if (hiObjet(x)) carte(k, x); else met(k, x); }
  return M;
}
/* remettre un morceau : txt nul = il n'existait pas */
function hiPose(adr, txt){
  const P_ = adr.split("/"), d = P_[0] === "prof" ? 2 : 1, tete = P_.slice(0, d), cle = P_.slice(d).join("/"); let o = DB; for (let i = 0; i < tete.length - 1; i++) o = o[tete[i]] ||= {};
  const k = tete.at(-1), v = txt == null ? undefined : JSON.parse(txt);
  if (!cle) { if (v === undefined) delete o[k]; else o[k] = v; return; }
  if (cle[0] === "#") { const L = o[k] ||= [], i = L.findIndex(z => "#" + z.id === cle); if (v === undefined) { if (i >= 0) L.splice(i, 1); } else if (i >= 0) L[i] = v; else L.push(v); return; }
  const c = hiObjet(o[k]) ? o[k] : (o[k] = {}); if (v === undefined) delete c[cle]; else c[cle] = v;
}
/* ce qui a bougé depuis la dernière fois : [[adresse, avant, après]…] */
function hiEcart(){ const M = hiMorceaux(), V = HI.vu, C = []; HI.vu = M; if (!V) return C;
  for (const [a, t] of M) { const o = V.get(a); if (o !== t && (o !== undefined || !/^(\[\]|\{\}|null)$/.test(t))) C.push([a, o ?? null, t]); } /* une boîte vide toute neuve n'est pas un changement */ for (const [a, t] of V) if (!M.has(a)) C.push([a, t, null]); return C; }
/* noter ce qui vient de changer. n : ce que la personne a fait, si on le sait. Les petits changements d'une même chose (les séries d'une séance)
   se fondent en un seul, tant qu'ils se suivent de près */
function hiNote(n){
  const C = hiEcart(); if (!C.length || C.length > 400 || !n && C.every(x => HI_BRUIT.test(x[0]))) return null; /* tout remplacé d'un coup : le filet a gardé une copie entière */
  const at = Math.max(Date.now(), (HI.L?.[0]?.at || 0) + 1), d = HI.L?.[0];
  if (d && !n && !d.n && at - (d.fin || d.at) < 18e5 && C.length === d.C.length && C.every(([a], i) => a === d.C[i][0])) { d.C.forEach((x, i) => { x[2] = C[i][2]; }); d.fin = at; if (d.C.every(x => x[1] === x[2])) { HI.L.shift(); hiOte(d.at); return null; } hiRange(d); return d; }
  const h = {at, C, ...(n ? {n} : {})}; (HI.L ||= []).unshift(h); hiRange(h); return h;
}
/* la base : écrite après coup, jamais attendue */
const hiTx = f => idbFait(HI, db => new Promise((ok, ko) => { const t = db.transaction("h", "readwrite"), q = f(t.objectStore("h")); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ko(t.error); }));
const hiRange = h => { hiTx(o => o.put(h)).catch(() => {}); }, hiOte = at => { hiTx(o => o.delete(at)).catch(() => {}); };
function hiListe(){ return HI.att ||= hiTx(o => o.getAll()).then(L => { const vus = new Set((HI.L || []).map(h => h.at)); HI.L = [...(HI.L || []), ...(L || []).filter(h => !vus.has(h.at))].sort((a, b) => b.at - a.at);
    const vieux = HI.L.filter((h, i) => i >= HI_MAX || Date.now() - h.at > HI_JOURS * 864e5); if (vieux.length) { HI.L = HI.L.filter(h => !vieux.includes(h)); hiTx(o => { vieux.forEach(h => o.delete(h.at)); }).catch(() => {}); } return HI.L; }).catch(() => HI.L ||= []); }
/* Défaire : chaque morceau revient à son avant, sauf ceux qui ont encore changé depuis (rendus, pour pouvoir le dire). force : même ceux-là */
function hiDefait(h, force){
  hiNote(); const M = HI.vu, reste = []; let n = 0; for (const [a, av, ap] of [...h.C].reverse()) { const t = M.get(a) ?? null; if (t === av) continue; if (t !== ap && !force) { reste.push(a); continue; } hiPose(a, av); n++; }
  if (n) { h.defait = Date.now(); hiRange(h); hiNote(h.n ? "Annulé : " + h.n.replace(/\.$/, "") : "Annulé"); annonce("donnees"); persist(); } return {n, reste};
}
/* Une action qu'on peut défaire d'un toucher. fait() rend false s'il n'y avait rien à faire ; o.ms : combien de temps « Annuler » reste */
function geste(mot, fait, o = {}){
  hiNote(); const r = fait(); if (r === false) return null; const h = hiNote(typeof mot === "function" ? mot() : mot); annonce("donnees"); persist(); render();
  toast(h?.n || (typeof mot === "function" ? mot() : mot), h ? "Annuler" : null, h ? () => { hiDefait(h); state.draft = {}; render(); } : null, o.ms || 7000); return h;
}
quand("enregistre", () => { hiNote(); });
