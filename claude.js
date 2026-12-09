/* ============================== FAIRE LES FICHES AVEC CLAUDE ==============================
   Gemini a vu la vidéo et gardé la source mot à mot (le rapport brut). Claude rédige les fiches à partir de cette source,
   dans une conversation (Claude Pro ne s'appelle pas depuis une app) : on copie le dossier, on colle sa réponse.
   Avant de remplacer quoi que ce soit : les deux versions côte à côte, et chaque détail de Claude sans passage
   correspondant dans la source est signalé, puis rangé dans « à vérifier ». */
const rawOf = async id => { try { return await VDB.get(id, "raw"); } catch { return null; } };
const CL_RULES = `Tu es un excellent professeur de grappling. Tu reçois la source exacte d'un cours vidéo : tout ce que dit l'instructeur (texte d'origine et traduction), seconde par seconde, et ce que montrent les images. Écris les fiches de révision de ce cours, en français, pour l'app Kuzushi.

Ce qui compte :
1. Pédagogie : un découpage clair en fiches (une technique, une situation ou une idée par fiche), regroupées en chapitres ("chap"), un objectif net ("idee" : ce que la technique permet et quand l'utiliser), des étapes dans l'ordre où on les exécute, à l'impératif, courtes.
2. Fiches détaillées : une fiche doit permettre de refaire la technique sans revoir la vidéo. Reprends tous les détails de la source, un par ligne : mains, pieds, genoux, hanches, tête, direction, angle, timing, pression, sensations. Ne résume pas, ne fusionne pas deux consignes en une (souvent 8 à 20 lignes dans "det"). Range les prises dans "grip", les appuis et déplacements dans "appui", ce sur quoi l'instructeur insiste dans "ctrl", les erreurs dans "err".
3. Le cours entier : relie ce qui va ensemble, même éloigné dans la vidéo (une sortie montrée plus loin qui répond à un problème vu plus tôt va dans "next" ou "react" de la fiche concernée, avec la seconde dans "det" si c'est un geste).
4. Fidélité absolue : chaque détail vient de la source. Pour chaque détail de "det", donne la seconde de la ligne de la source d'où il vient, et sa nature : "dit" (l'instructeur le dit), "vu" (dans les observations d'images). Si tu ajoutes une explication à toi pour faire comprendre, mets "deduit" : l'app l'affichera comme telle. N'ajoute aucun grip, détail de position, réaction ou enchaînement qui n'est pas dans la source.
5. Ce qui est incertain dans la source va dans "doute", avec la seconde.
6. Garde le terme anglais courant entre parenthèses. N'écris pas les rubriques vides. "test" : un point concret à tenter au prochain sparring.

Réponds avec un seul bloc JSON, exactement de cette forme :
{"kuzushi":"cours","n":"…","a":"…","dur":0,"disc":"…","d":"…","termes":[{"terme":"…","fr":"…"}],
 "ch":[{"t":0,"n":"nom court et unique","chap":"…","pos":"…","idee":"…","det":[["étape",12,"dit"]],"ctrl":["…"],"grip":["…"],"appui":["…"],"err":["…"],"react":["…"],"next":["…"],"instr":["…"],"test":"…","doute":[["…",40]]}]}
"t" = seconde de début de la fiche dans la vidéo. Fiches dans l'ordre de la vidéo.`;
function claudeDossier(v, raw){
  const R = raw.rap, L = [...R.lignes.map(x => [x.s, `[${mmss(x.s)}] (dit) ${x.dit}${x.fr && x.fr !== x.dit ? `  ⟶ ${x.fr}` : ""}`]), ...R.vu.map(x => [x.s, `[${mmss(x.s)}] (vu) ${x.texte}`])].sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const prop = (raw.gemini?.ch || v.ch).map(c => `- ${mmss(c.t)} ${c.n}${c.chap ? ` (${c.chap})` : ""}`).join("\n");
  return `${CL_RULES}

COURS : ${v.n} · ${v.a} · ${mmss(v.dur)} (${v.dur} s)${v.disc ? " · " + v.disc : ""}
${v.d || ""}
${v.termes?.length ? `\nTERMES : ${v.termes.map(([a, b]) => `${a} = ${b}`).join(" ; ")}\n` : ""}
DÉCOUPAGE PROPOSÉ PAR GEMINI (à améliorer librement) :
${prop}

SOURCE (${R.lignes.length} phrases, ${R.vu.length} observations d'images) :
${L.join("\n")}`;
}
async function claudeSheet(id){
  const v = vidOf(id), raw = await rawOf(id); if (!v) return;
  if (!raw?.rap?.lignes?.length) return openSheet(`<h2>Faire les fiches avec Claude</h2><p>Ce cours n'a pas de source mot à mot : elle est créée quand Gemini analyse la vidéo (lien YouTube ou fichier). Les cours plus anciens n'en ont pas.</p>`);
  sheetState.dossier = claudeDossier(v, raw); sheetState.clId = id;
  openSheet(`<h2>Faire les fiches avec Claude</h2><p class="small">Claude rédige à partir de la source de Gemini (${raw.rap.lignes.length} phrases, ${raw.rap.vu.length} observations). Rien ne change avant que tu compares.</p>
    <ol class="ca-steps"><li><b>Copie le dossier</b><span>${Math.round(sheetState.dossier.length / 1000)} 000 caractères : consigne, source, découpage proposé.</span></li>
      <li><b>Colle-le dans une nouvelle conversation Claude</b><span>Envoie, attends le bloc JSON, copie-le.</span></li><li><b>Colle la réponse ici</b><span>Puis compare avec les fiches actuelles.</span></li></ol>
    <div class="grid2" style="margin-top:12px"><button class="btn" data-act="cl-copy">Copier le dossier</button><a class="btn sec" href="https://claude.ai/new" target="_blank" rel="noopener">Ouvrir Claude</a></div>
    <textarea id="cl-txt" class="fk-note" style="min-height:120px;margin-top:12px" placeholder="La réponse de Claude ({&quot;kuzushi&quot;: &quot;cours&quot;, …})"></textarea><p class="small" id="cl-err" style="color:var(--warn-ink)"></p>
    <button class="btn block" data-act="cl-read">Comparer</button>`);
}
/* Un détail est sourcé si la source a une phrase ou une observation à 8 s près ; une explication « déduite » est toujours signalée. */
async function claudeRead(txt){
  const id = sheetState.clId, v = vidOf(id), raw = await rawOf(id); if (!v || !raw) return "Cours introuvable.";
  const r = courseParse(txt); if (r.err) return r.err;
  const S_ = [...raw.rap.lignes.map(x => x.s), ...raw.rap.vu.map(x => x.s)], near = s => S_.some(x => Math.abs(x - s) <= 8);
  const c = r.course, flags = c.ch.map(f => f.det.map(([, s, src]) => src === "deduit" ? "deduit" : near(s) ? null : "source"));
  state.clc = {id, c, flags, view:"claude"}; closeSheet(); go("ecole", "claude"); return null;
}
function renderClaude(){
  const S_ = state.clc, v = S_ && vidOf(S_.id); if (!v) { state.sub = null; return renderVideos(); }
  const nf = S_.flags.flat().filter(Boolean).length, show = S_.view === "claude" ? S_.c.ch : v.ch;
  view().innerHTML = backTo("ecole", esc(v.n.length > 26 ? v.n.slice(0, 24) + "…" : v.n), "video:" + v.id) + H("Comparer", `${S_.c.ch.length} fiches de Claude, ${v.ch.length} actuelles.`) + `
    ${nf ? `<div class="note">${nf} détail${nf > 1 ? "s" : ""} de Claude ${nf > 1 ? "n'ont" : "n'a"} pas de passage correspondant dans la source, ou ${nf > 1 ? "sont" : "est"} une explication à lui. ${nf > 1 ? "Ils iront" : "Il ira"} dans « à vérifier ».</div>` : `<p class="small">Chaque détail de Claude correspond à un passage de la source.</p>`}
    <div class="seg" style="margin-top:12px" role="group">${[["claude", "Version de Claude"], ["now", "Version actuelle"]].map(([k, l]) => `<button data-act="cl-view" data-v="${k}" aria-pressed="${S_.view === k}">${l}</button>`).join("")}</div>
    <div class="vch">${show.map((f, i) => `<article class="card ci"><div class="ci-h"><span class="vc-n">${i + 1}</span><span><b>${esc(f.n)}</b><small>${[f.chap, f.pos, mmss(f.t)].filter(Boolean).map(esc).join(" · ")}</small></span></div>
      ${f.idee ? `<p class="ci-i">${esc(f.idee)}</p>` : ""}<ul class="ci-d">${f.det.map(([t, s, src], j) => { const fl = S_.view === "claude" && S_.flags[i][j];
        return `<li${fl ? ' class="cl-fl"' : ""}><i>${mmss(s)}</i>${esc(t)}${src ? ` <em class="src">${src === "vu" ? "vu" : "déduit"}</em>` : ""}${fl ? ` <em class="src warn">${fl === "deduit" ? "explication de Claude" : "sans source"}</em>` : ""}</li>`; }).join("")}</ul></article>`).join("")}</div>
    <button class="btn block" data-act="cl-apply">Remplacer par la version de Claude</button>
    <button class="btn block line" style="margin-top:8px" data-act="cl-cancel">Garder la version actuelle</button>
    <p class="small">Tes notes, statuts et révisions suivent le moment de la vidéo : ils passent aux nouvelles fiches.</p>`;
}
function claudeApply(){
  const S_ = state.clc, v = vidOf(S_.id); if (!v) return;
  const ch = S_.c.ch.map((f, i) => { const keep = [], doubt = [...(f.doute || [])];
    f.det.forEach((d, j) => S_.flags[i][j] ? doubt.push([d[0] + (S_.flags[i][j] === "deduit" ? " (explication de Claude)" : ""), d[1]]) : keep.push(d));
    const g = {...f, det:keep}; if (doubt.length) g.doute = doubt; else delete g.doute; return g; });
  const {local, over, ...base} = v;
  courseSave({...base, ch, n:S_.c.n || v.n, d:S_.c.d || v.d, ...(S_.c.disc ? {disc:S_.c.disc} : {}), ...(S_.c.termes ? {termes:S_.c.termes} : {}), by:"claude"}, v);
  state.clc = null; go("ecole", "video:" + v.id); toast("Fiches de Claude en place. Ta progression a suivi.");
}
