/* ============================== AJOUTER UN COURS ==============================
   Gratuit, sans serveur : la vidéo reste sur le téléphone, les fiches arrivent en fichier JSON.
   1. Sur l'ordinateur, le kit outils/analyse-cours prépare la transcription et des planches d'images horodatées.
   2. Dans une conversation Claude, avec la consigne du kit, ces fichiers deviennent un fichier de fiches.
   3. Ici : import, validation fiche par fiche (les points incertains sont marqués et décidés un par un), publication.
   Un cours publié se partage aux partenaires en fichier (sans la vidéo) ; chez eux, il s'importe tel quel. */
const KIT_URL = "https://github.com/Nabbou91/Kuzushi/tree/main/outils/analyse-cours";
const myCourses = () => P().courses || [];
/* Les cours ajoutés rejoignent ceux livrés avec l'app, à la suite. */
/* Reconstruit seulement quand la liste a changé (elle est remplacée à chaque ajout ou retrait) : les objets gardent leur identité. */
function vSync(){
  const C = P().courses || null; if (vSync.ref === C && vSync.done) return; vSync.ref = C; vSync.done = true;
  for (let i = VIDEOS.length - 1; i >= 0; i--) if (VIDEOS[i].local) VIDEOS.splice(i, 1);
  myCourses().forEach(c => { if (!VIDEOS.some(v => v.id === c.id)) VIDEOS.push({...c, local:true}); });
}
/* Lecture d'un fichier de fiches : contrôle de forme, rien n'est deviné. Renvoie {course} ou {err}. */
function courseParse(txt){
  let o; try { o = JSON.parse(String(txt).replace(/^﻿/, "").replace(/^```(json)?\s*|\s*```\s*$/g, "")); } catch { return {err:"Ce n'est pas un fichier de fiches lisible (JSON invalide)."}; }
  if (o && o.kuzushi !== "cours") return {err:"Ce fichier n'est pas un cours Kuzushi (il manque \"kuzushi\": \"cours\")."};
  const str = (x, n = 300) => typeof x === "string" ? x.trim().slice(0, n) : "", sec = x => Number.isFinite(+x) && +x >= 0 ? Math.round(+x) : null;
  const pairs = a => (Array.isArray(a) ? a : []).map(z => Array.isArray(z) ? [str(z[0]), sec(z[1])] : z && typeof z === "object" ? [str(z.texte ?? z.text), sec(z.seconde ?? z.s)] : [str(z), null]).filter(z => z[0]);
  const list = a => (Array.isArray(a) ? a : []).map(z => str(z)).filter(Boolean).slice(0, 12);
  const n = str(o.n, 120); if (!n) return {err:"Le cours n'a pas de titre (champ \"n\")."};
  const ch = (Array.isArray(o.ch) ? o.ch : []).map(c => ({t:sec(c.t), n:str(c.n, 80), pos:str(c.pos, 120), idee:str(c.idee, 400),
    det:pairs(c.det).filter(z => z[1] != null), ctrl:list(c.ctrl), err:list(c.err), react:list(c.react), next:list(c.next), instr:list(c.instr), test:str(c.test, 200), doute:pairs(c.doute)}))
    .filter(c => c.n && c.t != null).sort((a, b) => a.t - b.t);
  if (!ch.length) return {err:"Aucune fiche valable : chaque fiche demande au moins un nom (\"n\") et une seconde de début (\"t\")."};
  const dup = ch.find((c, i) => ch.findIndex(d => d.n === c.n) !== i); if (dup) return {err:`Deux fiches portent le même nom : « ${dup.n} ».`};
  const dur = sec(o.dur) || ch[ch.length - 1].t + 60;
  ch.forEach(c => { ["ctrl", "err", "react", "next", "instr", "doute"].forEach(f => { if (!c[f].length) delete c[f]; }); if (!c.test) delete c.test; });
  return {course:{id:str(o.id, 60) ? slug(o.id) : slug(n + "-" + str(o.a, 40)), n, a:str(o.a, 80) || "Inconnu", dur, lang:str(o.lang, 60) || "transcription", d:str(o.d, 500), src:/^[\w-]{11}$/.test(o.yt || "") ? "youtube" : "file", ...(/^[\w-]{11}$/.test(o.yt || "") ? {yt:o.yt, url:`https://www.youtube.com/watch?v=${o.yt}`} : {}), ch, valide:!!o.valide}};
}
function courseAddSheet(){
  openSheet(`<h2>Ajouter un cours</h2>
    <div class="field" style="margin-top:10px"><label for="g-url">Lien d'une vidéo YouTube</label><input class="input" id="g-url" inputmode="url" placeholder="https://youtu.be/…" autocomplete="off" autocapitalize="off"></div>
    <p class="small" id="g-err" style="color:var(--warn-ink);margin:6px 0 0"></p>
    <button class="btn block" style="margin-top:8px" data-act="g-new">Analyser et créer les fiches</button>
    <p class="small" style="margin-top:6px">Gemini regarde la vidéo et écrit les fiches. Gratuit avec ta clé${typeof gemKey === "function" && gemKey() ? "" : ` (à créer une fois : <button class="linkbtn" data-act="go" data-tab="profil" data-sub="gemini">Clé Gemini</button>)`}. Vidéos publiques seulement.</p>
    <h3 class="ca-or">Autre vidéo (Bilibili, fichier)</h3><p class="small">La vidéo reste sur ton téléphone, les fiches arrivent en fichier.</p>
    <ol class="ca-steps"><li><b>Sur ton ordinateur</b><span>Le kit gratuit prépare la transcription et des images horodatées de la vidéo.</span></li>
      <li><b>Dans une conversation Claude</b><span>Donne-lui ces fichiers et la consigne du kit : il écrit le fichier de fiches, en marquant ce dont il n'est pas sûr.</span></li>
      <li><b>Ici</b><span>Importe le fichier, valide fiche par fiche, puis choisis la vidéo sur ce téléphone.</span></li></ol>
    <label class="btn block" style="margin-top:12px">${I.upload}Importer un fichier de fiches<input type="file" accept="application/json,.json,.txt" data-cfile="1" hidden></label>
    <button class="btn block sec" style="margin-top:8px" data-act="c-paste">Coller le texte de Claude</button>
    <a class="btn block line" style="margin-top:8px" href="${KIT_URL}" target="_blank" rel="noopener">Le kit et la consigne pour Claude</a>`);
}
function coursePasteSheet(){
  openSheet(`<h2>Coller les fiches</h2><p class="small">Copie la réponse de Claude (le bloc JSON) et colle-la ici.</p>
    <textarea id="c-txt" class="fk-note" style="min-height:180px" placeholder='{"kuzushi": "cours", ...}'></textarea><p class="small" id="c-err" style="color:var(--warn-ink)"></p>
    <button class="btn block" data-act="c-paste-go">Lire les fiches</button>`);
}
/* Après lecture : un cours déjà validé (partagé par un partenaire) s'ajoute tel quel ; sinon, écran de validation. */
function courseOpen(txt){
  const r = courseParse(txt); if (r.err) return r.err;
  const c = r.course;
  if (c.valide) { coursePublish(c); return null; }
  state.cimp = {c, keep:c.ch.map(() => true), dz:c.ch.map(f => (f.doute || []).map(() => null))};
  closeSheet(); go("seances", "import"); return null;
}
function renderImport(){
  const S_ = state.cimp; if (!S_) { state.sub = "videos"; return renderVideos(); }
  const c = S_.c, nd = S_.dz.flat().filter(x => x === null).length, nk = S_.keep.filter(Boolean).length, exists = VIDEOS.some(v => v.id === c.id);
  view().innerHTML = backTo("seances", "Mes vidéos", "videos") + H("Valider le cours", `${esc(c.n)} · ${esc(c.a)} · ${c.ch.length} fiches proposées. Rien n'est enregistré avant « Publier ».`) + `
    ${exists ? `<div class="note">Un cours du même nom existe déjà : publier le remplace. Tes statuts, notes et révisions restent, fiche par fiche, tant que le nom de la fiche ne change pas.</div>` : ""}
    <div class="card"><div class="field"><label for="c-n">Titre</label><input class="input" id="c-n" value="${esc(c.n)}" maxlength="120"></div></div>
    ${nd ? `<p class="small" style="margin-top:12px"><b>${nd} point${nd > 1 ? "s" : ""} à vérifier.</b> Claude n'en était pas sûr. Confirme ce que tu reconnais dans la vidéo, écarte le reste. Ce que tu laisses en suspens reste affiché « à vérifier » dans la fiche.</p>` : ""}
    <div class="vch">${c.ch.map((f, i) => `<article class="card ci${S_.keep[i] ? "" : " off"}"><div class="ci-h"><span class="vc-n">${i + 1}</span><span><b>${esc(f.n)}</b><small>${esc(f.pos || "")} · ${mmss(f.t)}</small></span>
        <button class="chip" data-act="ci-keep" data-v="${i}" aria-pressed="${S_.keep[i]}">${S_.keep[i] ? "Gardée" : "Écartée"}</button></div>
      ${S_.keep[i] ? `${f.idee ? `<p class="ci-i">${esc(f.idee)}</p>` : ""}<ul class="ci-d">${f.det.map(([t, s]) => `<li><i>${mmss(s)}</i>${esc(t)}</li>`).join("")}</ul>
        ${(f.doute || []).map(([t, s], j) => { const d = S_.dz[i][j]; return `<div class="ci-dt${d === true ? " ok" : d === false ? " no" : ""}"><span><em>À vérifier${s != null ? " · " + mmss(s) : ""}</em>${esc(t)}</span>
          <div class="seg">${[["1", "Confirmé"], ["0", "Écarté"]].map(([k, l]) => `<button data-act="ci-dz" data-v="${i}:${j}:${k}" aria-pressed="${d === (k === "1")}">${l}</button>`).join("")}</div></div>`; }).join("")}` : ""}</article>`).join("")}</div>
    <button class="btn block" data-act="c-pub" ${nk ? "" : "disabled"}>Publier ${nk} fiche${nk > 1 ? "s" : ""}</button>
    <button class="btn block line" style="margin-top:8px" data-act="c-cancel">Abandonner</button>`;
}
/* Publication : fiches gardées ; points confirmés versés dans les détails (à leur seconde), points en suspens gardés « à vérifier ». */
function courseFromImport(){
  const S_ = state.cimp, c = S_.c, n = ($("#c-n")?.value || c.n).trim().slice(0, 120) || c.n;
  const ch = c.ch.map((f, i) => { if (!S_.keep[i]) return null; const g = {...f}, D = f.doute || [], ok = [], open = [];
    D.forEach((z, j) => { if (S_.dz[i][j] === true) ok.push(z); else if (S_.dz[i][j] === null) open.push(z); });
    g.det = [...f.det, ...ok.filter(z => z[1] != null)].sort((a, b) => a[1] - b[1]); const instr = ok.filter(z => z[1] == null).map(z => z[0]); if (instr.length) g.instr = [...(g.instr || []), ...instr];
    if (open.length) g.doute = open; else delete g.doute; return g; }).filter(Boolean);
  return {...c, n, ch};
}
function coursePublish(c){
  const L = myCourses().filter(x => x.id !== c.id), {valide, local, ...clean} = c;
  P().courses = [...L, {...clean, added:today()}]; persist(); vSync(); state.cimp = null;
  go("seances", "video:" + c.id); toast(`${c.ch.length} fiche${c.ch.length > 1 ? "s" : ""} publiée${c.ch.length > 1 ? "s" : ""}. Choisis la vidéo sur ce téléphone pour les extraits.`);
}
/* Partage aux partenaires : les fiches seules, déjà validées. La vidéo ne part jamais avec. */
function courseShare(id){
  const v = vidOf(id); if (!v) return; const {local, added, ...c} = v, name = `kuzushi-cours-${v.id}.json`;
  const blob = new Blob([JSON.stringify({kuzushi:"cours", v:1, valide:true, ...c}, null, 1)], {type:"application/json"});
  try { const file = new File([blob], name, {type:"application/json"}); if (navigator.canShare && navigator.canShare({files:[file]})) { navigator.share({files:[file], title:v.n}).catch(() => {}); return; } } catch {}
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function courseDelete(id){ P().courses = myCourses().filter(c => c.id !== id); persist(); vSync(); go("seances", "videos"); toast("Cours retiré. Tes notes et statuts sont gardés s'il revient."); }

/* Demander à iOS de garder le stockage de l'app (vidéos, images) au lieu de pouvoir l'effacer quand la place manque. */
addEventListener("load", () => { try { navigator.storage?.persist?.().catch(() => {}); } catch {} });
