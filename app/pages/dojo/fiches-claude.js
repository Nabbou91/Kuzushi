/* Tako · pages/dojo/fiches-claude.js
   Qui écrit les fiches : la clé, l'invitation, les cours déjà faits. */
"use strict";
/* 2.57 : les fiches faites sur GitHub, à récupérer dans l'app (app réinstallée, autre app du téléphone, essai fait à la main).
   Un cours déjà sur le téléphone pour la même vidéo est remplacé (notes, statuts et révisions suivent), sauf s'il a au moins 30 % de
   fiches en plus : les nouvelles fiches sont alors publiées à côté et partagent sa vidéo (même règle que « Refaire l'analyse »). */
async function clList(){
  clState.list = "Recherche sur GitHub…"; render();
  try { const R = await ghApi("contents/resultats", {ok404:true}) || [], C = await ghApi("commits?path=demandes&per_page=100", {ok404:true}) || [], T = {};
    C.forEach(c => { const m = /^demande ([\w-]+) : (.*)$/.exec(String(c.commit?.message || "").split("\n")[0]); if (m && !T[m[1]]) T[m[1]] = m[2]; });
    const have = new Set(VIDEOS.flatMap(v => [v.jid, ...(v.was || [])]).filter(Boolean));
    clState.list = (Array.isArray(R) ? R : []).map(f => String(f.name || "")).filter(n => /\.json$/.test(n) && !/^test/.test(n)).map(n => n.slice(0, -5)).reverse().map(id => ({id, t:T[id] || "", in:have.has(id)}));
    /* 2.119.1 : le titre et le nombre de fiches viennent du résultat lui-même (avant : le code du travail, « kre12274 », quand le message de dépôt était trop ancien) */
    clState.ld = 1; render();
    await Promise.all(clState.list.slice(0, 40).map(async x => { try { const o = gJson(await ghApi(`contents/resultats/${x.id}.json`, {raw:true, ok404:true, to:60000}) || "");
      if (o?.erreur) Object.assign(x, {err:1}); else if (o) Object.assign(x, {t:String(o.n || o.titre || x.t || "").slice(0, 120), nf:Array.isArray(o.ch) ? o.ch.length : 0, re:o.refait}); } catch {} }));
    /* 2.133.1 : l'ancienne version d'un cours refait ne se propose plus : un toucher l'aurait remise à la place de la nouvelle */
    const vieux = new Set(clState.list.map(x => x.re).filter(Boolean)); clState.list = clState.list.filter(x => !x.err && !vieux.has(x.id)); }
  catch (e) { clState.list = e.message; }
  clState.ld = 0; render();
}
async function clImport(jid){
  if (clState.imp) return; clState.imp = jid; render();
  try {
    const [d, r] = (await Promise.all([ghApi(`contents/demandes/${jid}.json`, {raw:true, ok404:true, to:120000}), ghApi(`contents/resultats/${jid}.json`, {raw:true, ok404:true, to:120000})])).map(t => gJson(t || ""));
    if (!r || r.erreur) return toast(r?.erreur ? "Claude n'a pas fait ces fiches : " + r.erreur : "Ces fiches sont illisibles.");
    const tr = (d?.lignes || []).filter(x => x?.id && Number.isFinite(+x.s)).map(x => ({id:x.id, s:+x.s, dit:String(x.dit || ""), fr:String(x.fr || ""), ens:true, st:"ok"}));
    const f3 = gFrom3(r), a = f3 && gAssemble({tr, ...gVids(d), ...(Array.isArray(d?.vu) && d.vu.length ? {vu:d.vu} : {}), dur:d?.duree || null, fa:{0:f3}, eN:1}); if (!a || a.err) return toast("Aucune de ces fiches n'a passé les contrôles de l'app.");
    const yt = a.course.vids ? null : /[?&]v=([\w-]{11})/.exec(d?.source || "")?.[1], pl = a.course.vids && JSON.stringify(a.course.vids.map(z => z[0]));
    const base = VIDEOS.find(v => v.jid === jid) || d?.refait && VIDEOS.find(v => v.jid === d.refait || (v.was || []).includes(d.refait)) || d?.cours && vidOf(d.cours) || VIDEOS.find(v => !v.side && (pl ? !!v.vids && JSON.stringify(v.vids.map(z => z[0])) === pl : yt ? v.yt === yt && !v.vids : v.src === "file" && d?.duree && Math.abs((v.dur || 0) - d.duree) <= 3));
    const maj = !!base && (base.jid === jid || (base.was || []).includes(jid) || !!d?.refait); /* 2.119.1 : « Mettre à jour » remplace le cours par la version corrigée ; 2.132.1 : un cours refait exprès aussi, même avec moins de fiches (elles sont regroupées) */
    const side = !maj && !!base && (base.ch?.length || 0) >= a.course.ch.length * 1.3;
    const id = base && !side ? base.id : (base?.id || "gh") + "-" + jid.toLowerCase().replace(/[^a-z0-9]/g, "").slice(-8); if (!maj && vidOf(id)?.jid === jid) return go("ecole", "video:" + id);
    const n = k => a.course.ch.reduce((s, f) => s + (f[k]?.length || 0), 0);
    const c = {...a.course, id, by:"claude", jid, raw:!!tr.length, lang:(a.course.lang || "vidéo") + (d?.transcription === "whisper" ? ", écoute Whisper" : ", analyse Gemini"),
      rel:{tr:[tr.length, tr.length], x2:false, vu:[0, 0], det:n("det"), ret:n("retire"), open:0, by:"claude", ...(d?.transcription === "whisper" ? {ecoute:"whisper"} : {}), ...(a.holes?.length ? {holes:a.holes} : {})},
      ...(a.course.vids ? {src:"youtube"} : yt ? {src:"youtube", yt, url:`https://www.youtube.com/watch?v=${yt}`} : base && !side && base.src && base.src !== "file" ? {src:base.src, ...Object.fromEntries(["bv", "yt", "url", "p"].filter(k => base[k] != null).map(k => [k, base[k]]))} : {src:"file"}), /* 2.119.2 : un cours remplacé garde sa vidéo en ligne (Bilibili…) */ ...(side ? {n:`${a.course.n} (nouvelle analyse)`.slice(0, 120), side:base.id} : {}),
      ...(base && !side ? {was:[...new Set([...(base.was || []), base.jid])].filter(x => x && x !== jid), ...(base.added ? {added:base.added} : {})} : {})};
    if (side && !yt) { (P().valias ||= {})[id] = base.id; persist(); }
    if (tr.length) await VDB.put(id, {rap:{lignes:tr.map(({id, ens, ...x}) => x), vu:[]}, at:today()}, "raw").catch(() => {});
    courseSave(c, base && !side ? base : undefined); setTimeout(bibSweep); if (Array.isArray(clState.list)) clState.list = clState.list.map(x => x.id === jid ? {...x, in:true} : x);
    toast(side ? `${c.ch.length} fiches ajoutées à côté de « ${base.n} », qui en a plus, avec sa vidéo.` : base ? `« ${base.n} » est remplacé par ces ${c.ch.length} fiches ; tes notes et révisions suivent.` : `${c.ch.length} fiches ajoutées.`, "Voir", () => go("ecole", "video:" + id), 9000);
  } catch (e) { toast(e.message); }
  finally { clState.imp = null; render(); }
}
/* 2.66 : les minutes GitHub du mois sur le dépôt d'analyse. GitHub facture chaque machine à la minute supérieure : on
   additionne, run par run, la durée de chaque machine (API Actions, lecture). Un run fini ne change plus : gardé sur ce téléphone. */
const GH_FREE = 2000, ghMin = {at:0, busy:false, v:null, err:null};
async function ghMinutes(force){
  if (ghMin.busy || (!force && Date.now() - ghMin.at < 600000)) return; ghMin.busy = true; ghMin.err = null;
  try {
    const now = new Date(), mo = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`, K = "kuzushi.ghmin";
    let C; try { C = JSON.parse(localStorage.getItem(K) || "{}"); } catch { C = {}; } if (C.mo !== mo) C = {mo, r:{}};
    const runs = []; for (let pg = 1; pg <= 5; pg++) { const R = await ghApi(`actions/runs?per_page=100&page=${pg}&created=%3E%3D${mo}-01`); const w = R?.workflow_runs || []; runs.push(...w); if (w.length < 100) break; }
    let tot = 0, run = false;
    for (const r of runs) {
      if (C.r[r.id] != null) { tot += C.r[r.id]; continue; }
      const J = await ghApi(`actions/runs/${r.id}/jobs?per_page=100&filter=all`), m = (J?.jobs || []).reduce((s, j) => s + (j.started_at && j.completed_at ? Math.max(1, Math.ceil((Date.parse(j.completed_at) - Date.parse(j.started_at)) / 60000)) : 0), 0);
      tot += m; if (r.status === "completed") C.r[r.id] = m; else run = true;
    }
    try { localStorage.setItem(K, JSON.stringify(C)); } catch {}
    ghMin.v = {tot, run, n:runs.length}; ghMin.at = Date.now();
  } catch (e) { ghMin.err = e.message || "Minutes illisibles."; }
  ghMin.busy = false; if (state.tab === "profil" && state.sub === "fiches-claude") renderLibre();
}
function ghMinCard(){
  if (!clCfg().token) return ""; if (!ghMin.v && !ghMin.err) ghMinutes();
  const v = ghMin.v, per = 73, left = v ? Math.max(0, GH_FREE - v.tot) : 0, pc = v ? Math.min(1, v.tot / GH_FREE) : 0;
  return `<div class="card ghmin"><div class="h2row"><b>Minutes GitHub ce mois-ci</b><button class="linkbtn" data-act="ghmin"${ghMin.busy ? " disabled" : ""}>${ghMin.busy ? "…" : "Actualiser"}</button></div>
    ${ghMin.err ? `<p class="small">${esc(ghMin.err)}</p>` : !v ? `<p class="small">Calcul…</p>` : `<p class="ghmin-n"><b>${v.tot}</b> sur ${GH_FREE} minutes${v.run ? " (une analyse tourne)" : ""}</p>
    <span class="ec-p"><i style="--p:${pc}"></i></span>
    <p class="small" style="margin:6px 0 0">${left ? `Encore environ <b>${Math.floor(left / per)} cours</b> d'une heure ce mois-ci (${per} min chacun).` : "Les minutes gratuites du mois sont épuisées : les analyses attendent le mois prochain, ou GitHub les facture si tu as mis un moyen de paiement."} Compté sur ce dépôt, depuis le 1er du mois ; GitHub recompte à sa date de facturation.</p>`}</div>`;
}
async function clCfgSave(){
  const repo = ($("#cl-repo")?.value || "").trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$|\/$/g, ""), token = ($("#cl-tok")?.value || "").trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return toast("Le dépôt s'écrit compte/nom, par exemple Nabbou91/kuzushi-fiches.");
  if (!/^(github_pat_|gh[pousr]_)\w{20,}$/.test(token)) return toast("Cette clé ne ressemble pas à une clé GitHub : elle commence par github_pat_.");
  clSet({repo, token, ...(clCfg().ami ? {ami:true} : {}), ...(clCfg().inv && clCfg().token === token ? {inv:true} : {})}); clState.msg = "Vérification…"; render();
  try { const R = await ghApi(""), kit = await ghApi("contents/CLAUDE.md", {ok404:true}), wf = await ghApi("contents/.github/workflows/fiches.yml", {ok404:true});
    clState.msg = !R?.private ? "Attention : ce dépôt est public. Rends-le privé (Settings › General › Danger Zone) : les transcriptions de cours ne doivent pas être publiques."
      : !kit || !wf ? "Clé et dépôt reconnus, mais le dépôt n'est pas encore équipé (CLAUDE.md et l'action Fiches)."
      : "Prêt : Claude fera tes prochaines fiches. Pense au secret CLAUDE_CODE_OAUTH_TOKEN dans le dépôt (l'app ne peut pas le voir), et au workflow Écoute (ecoute.yml).";
    if (gJob() && gState.err && /^(clnone|ghkey)$/.test(gState.code)) ajReprend(); /* 4.10 : l'analyse arrêtée faute de clé repart */ }
  catch (e) { clState.msg = e.message; }
  render();
}
function renderClaudeCfg(){
  const c = clCfg();
  /* 4.10 : la clé d'un ami ne s'affiche pas, et il n'y a rien à régler */
  if (c.inv && c.token) { ecris(backTo("profil", "Profil") + H("Ton invitation", `Tes vidéos deviennent des cours avec le compte ${esc(c.de ? ajD(c.de) : "de ton ami")}.`) + `<div class="card"><p class="small" style="margin:0">${c.ami ? "Tako écoute la vidéo, ton IA écrit les fiches, et Tako contrôle chaque ligne." : "Tu n'as rien à régler : ajoute un cours dans le Dojo, tout se fait seul."}</p>
      <button class="btn block" style="margin-top:12px" data-act="c-add">Ajouter un cours</button><button class="btn block line" style="margin-top:8px" data-act="cl-cfg-del">Rendre l'invitation</button></div>
    <section class="sec">${iaLigne()}</section>
    <p class="small">Tes cours restent dans ton Tako si tu la rends.</p>`); return; }
  ecris(backTo("profil", "Profil") + H("Claude pour les fiches", "Ton abonnement Claude écrit les fiches, sans API payante, grâce à un dépôt GitHub privé.") + `
    ${c.token ? "" : `<div class="card cl-inv"><b>Un ami t'a envoyé un lien ?</b><p class="small" style="margin:4px 0 8px">Colle-le ici, une seule fois : tes vidéos deviendront des cours toutes seules.</p>
      <input class="input" id="cl-link" placeholder="https://…#cle=…" autocomplete="off" autocapitalize="off" spellcheck="false" style="font-size:16px">
      <button class="btn block" style="margin-top:8px" data-act="cl-link-use">Coller le lien</button></div>`}
    <div class="card"><div class="field"><label for="cl-repo">Dépôt privé</label><input class="input" id="cl-repo" value="${esc(c.repo || "")}" placeholder="ton-compte/kuzushi-fiches" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <div class="field" style="margin-top:10px"><label for="cl-tok">Clé GitHub, limitée à ce dépôt</label><input class="input" id="cl-tok" value="${esc(c.token || "")}" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      ${c.token ? `<div class="field" style="margin-top:12px"><label>Qui écrit les fiches ?</label><div class="seg cl-who" role="group">
        <button data-act="cl-who" data-v="repo" aria-pressed="${!c.ami}">Le Claude du dépôt</button><button data-act="cl-who" data-v="ami" aria-pressed="${!!c.ami}">Mon IA</button></div>
        <p class="small" style="margin:6px 0 0">${c.ami ? "Whisper écoute sur GitHub, puis Gemini écrit les fiches avec les consignes de Tako, qui contrôle chaque ligne. L'abonnement Claude du dépôt n'est pas utilisé." : "Whisper écoute, puis le Claude du dépôt (l'abonnement de son propriétaire) écrit les fiches sur GitHub."}</p>${iaLigne(!c.ami)}</div>
        ${c.ami ? "" : `<div class="field" style="margin-top:12px"><label>Claude regarde aussi les images ?</label><div class="seg cl-vue" role="group">
        <button data-act="cl-vue" data-v="1" aria-pressed="${P().vue !== false}">Oui</button><button data-act="cl-vue" data-v="0" aria-pressed="${P().vue === false}">Non</button></div>
        <p class="small" style="margin:6px 0 0">Quand l'instructeur montre sans dire (« je fais comme ça »), Claude regarde ce moment et précise l'étape. Les fiches arrivent un peu plus tard et chaque cours prend un peu plus de ton abonnement.</p></div>`}` : ""}
      <button class="btn block${c.token ? "" : " sec"}" style="margin-top:12px" data-act="cl-cfg-save">Enregistrer et vérifier</button>${c.token ? `<button class="btn block line" style="margin-top:8px" data-act="cl-cfg-del">Retirer</button>` : ""}
      ${clState.msg ? `<p class="small cl-st" style="margin:10px 0 0">${esc(clState.msg)}</p>` : ""}</div>
    <p class="small">La clé reste sur ce téléphone : jamais dans les sauvegardes ni les partages. Sans elle, l'app ne peut pas analyser de nouveaux cours.</p>
    ${c.token ? `<section class="sec"><h2>Tes amis</h2><p class="small">Ils collent un lien ou choisissent une vidéo dans leur Tako, et leur cours se fait tout seul, avec ton compte. L'invitation contient ta clé : pour couper l'accès, supprime la clé sur GitHub.</p>
      <button class="btn block sec" data-act="aj-invite">${I.share}Inviter un ami</button></section>` : ""}
    ${ghMinCard()}
    ${c.token ? `<section class="sec cl-gh"><h2>Fiches faites sur GitHub</h2><p class="small">Toutes les fiches que Claude a faites sur ton dépôt. Utile après une réinstallation, ou pour l'autre app du téléphone.</p>
      ${Array.isArray(clState.list) ? clState.list.length ? `<div class="list">${clState.list.map(x => `<div class="li"><span><b>${esc(x.t || "Cours sans titre")}</b><span>${[x.nf ? pl(x.nf, "fiche") : "", x.in ? "déjà dans l'app" : ""].filter(Boolean).join(" · ") || "fiches de Claude"}</span></span><button class="btn sm${x.in ? " sec" : ""}" data-act="cl-imp" data-v="${esc(x.id)}"${clState.imp ? " disabled" : ""}>${clState.imp === x.id ? "…" : x.in ? "Mettre à jour" : "Ajouter"}</button></div>`).join("")}</div>` : `<p class="small">Aucune fiche sur le dépôt.</p>` : clState.list ? `<p class="small">${esc(clState.list)}</p>` : ""}
      <button class="btn block sec" style="margin-top:8px" data-act="cl-list">${Array.isArray(clState.list) ? "Chercher à nouveau" : "Chercher sur GitHub"}</button></section>` : ""}`);
}

/* ce que font ses boutons */
agir({
  "cl-vue": (b, {v}) => { P().vue = v === "1"; persist(); render(); },
  "cl-who": (b, {v}) => { const c = clCfg(); if (c.token) { if (v === "ami") c.ami = true; else delete c.ami; clSet(c); render(); } },
  "cl-cfg-save": () => clCfgSave(),
  "cl-link-use": () => clLinkUse(),
  "cl-list": () => clList(),
  "cl-imp": (b, {v}) => clImport(v),
  ghmin: () => { ghMinutes(true); render(); },
  "cl-cfg-del": () => { if (ajInv()) ajNonMerci(clCfg().token); clSet(null); clState.msg = ""; render(); toast("C'est retiré : Tako ne peut plus faire de nouveaux cours ici."); }
});
page("profil/fiches-claude", renderClaudeCfg);
quand("cours-pret", clImport);
