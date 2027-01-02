/* Tako · services/depot.js
   Le dépôt privé des fiches, par l'API de GitHub : la clé de cet appareil et les appels. */
"use strict";
/* ============================== CLAUDE FAIT LES FICHES (ton abonnement, via GitHub) ==============================
   L'app dépose ce que dit l'instructeur dans un dépôt GitHub privé (demandes/<id>.json). Une action GitHub y lance Claude Code
   avec l'abonnement Claude (jeton « claude setup-token » gardé dans les secrets du dépôt) : il écrit les fiches en citant les
   phrases dites, se relit, passe le contrôle « verifie.js », et dépose resultats/<id>.json, que l'app récupère et recontrôle.
   Aucune API payante. La clé GitHub (limitée à ce dépôt) reste sur ce téléphone, hors des sauvegardes et des partages.
   Si Claude n'y arrive pas, l'analyse s'arrête et le dit : « Redemander à Claude » reprend sans renvoyer la vidéo. */
const CLK = "kuzushi.ghclaude";
const clCfg = () => { try { return JSON.parse(localStorage.getItem(CLK) || "null") || {}; } catch { return {}; } };
const clSet = c => { try { c ? localStorage.setItem(CLK, JSON.stringify(c)) : localStorage.removeItem(CLK); } catch {} };
const clOn = () => { const c = clCfg(); return !!(c.repo && c.token); };
const ghB64 = t => { const b = new TextEncoder().encode(t); let r = ""; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(r); };
async function ghApi(path, {raw = false, blob = false, ok404 = false, to = 30000, repo = null, ...opt} = {}){
  const c = clCfg(), rp = repo || c.repo; let r;
  try { r = await tfetch(`https://api.github.com/repos/${rp}${path ? "/" + path : ""}`, {...opt, cache:"no-store", headers:{Authorization:`Bearer ${c.token}`, Accept:raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version":"2022-11-28", ...(opt.body ? {"Content-Type":"application/json"} : {})}}, to); }
  catch { throw Object.assign(new GemErr("GitHub ne répond pas (connexion ?).", "ghnet"), {off:true}); }
  if (r.status === 404 && ok404) return null;
  if (r.status === 401) throw new GemErr("GitHub refuse la clé : elle est fausse ou expirée. Profil › Claude pour les fiches.", "ghkey");
  /* trop de demandes en peu de temps : GitHub répond 403, mais la clé n'y est pour rien, ça passe tout seul (4.14) */
  if (r.status === 429 || r.status === 403 && (r.headers.get("x-ratelimit-remaining") === "0" || r.headers.get("retry-after") || /rate limit|abuse/i.test(await r.clone().text().catch(() => "")))) throw new GemErr("GitHub demande de patienter un peu. Ça reprendra tout seul.", "ghnet");
  if (r.status === 403 || r.status === 404) throw new GemErr(`GitHub refuse l'accès au dépôt ${rp} : vérifie son nom, et les droits de la clé (Contents en lecture et écriture, Actions en lecture).`, "ghkey");
  if (!r.ok) { const m = (await r.json().catch(() => null))?.message; throw new GemErr(`GitHub a répondu ${r.status}${m ? " : " + String(m).slice(0, 160) : ""}.`, "ghnet"); }
  return blob ? r.blob() : raw ? r.text() : r.json().catch(() => null);
}
const clState = {msg:""};
/* ---------- 2.100.2 : inviter un ami avec ta clé ----------
   Un lien privé …/#cle=<dépôt et clé, en base64> remplit tout chez l'ami : rien à recopier. La partie après « # » n'est jamais
   envoyée à un serveur et n'est écrite dans aucun fichier du site public ; elle est effacée de la barre d'adresse dès la lecture.
   Sur iPhone, un lien s'ouvre dans Safari (données à part de l'app de l'écran d'accueil) : dans l'app, on colle le lien. */
const CL_RE = /#cle=([\w-]{20,})/;
/* 4.10 : ia : c'est l'IA de l'ami qui écrit ses fiches (a:1) ; sinon le Claude du dépôt, et il n'a rien à faire. n : le prénom de celui qui invite */
const clLink = ia => { const c = clCfg(), n = String(P()?.name || "").trim().slice(0, 30); return c.token ? `${location.origin}${location.pathname.replace(/index\.html$/, "")}#cle=${b64e(JSON.stringify({r:c.repo, t:c.token, ...(n ? {n} : {}), ...(ia ? {a:1} : {})}))}` : ""; };
function clParse(txt){
  const m = CL_RE.exec(String(txt || "")); if (!m) return null;
  try { const o = JSON.parse(b64d(m[1])); return o && /^[\w.-]+\/[\w.-]+$/.test(o.r) && /^(github_pat_|gh[pousr]_)\w{20,}$/.test(o.t) ? {repo:o.r, token:o.t, ...(o.a ? {ami:true} : {}), ...(o.s ? {sync:true, ...(/^[\w+/]{43}=$/.test(o.k || "") ? {k:o.k} : {})} : typeof o.n === "string" && o.n.trim() ? {de:o.n.trim().slice(0, 30)} : {})} : null; } catch { return null; }
}
const ajInv = () => !!(clCfg().inv || clCfg().ami); /* cet appareil se sert de l'invitation d'un ami, pas de sa propre clé */
/* Celui qui fait les cours : le nom de l'invitation, sinon le prénom le plus présent dans la Bibliothèque */
function ajQui(){
  if (clCfg().de) return clCfg().de; const N = {}; (bibState.list || []).forEach(e => { if (e.by) N[e.by] = (N[e.by] || 0) + 1; });
  return Object.keys(N).sort((a, b) => N[b] - N[a])[0] || "";
}
const ajD = n => /^(?:[aeiouàâéèêëîïôûü]|y[^aeiouéè])/i.test(n) ? `d'${n}` : `de ${n}`, ajA = () => `à ${ajQui() || "ton ami"}`, ajDe = () => ajD(ajQui() || "ton ami");

const ajPC = () => ajInv() ? `Le PC ${ajDe()}` : "Ton PC";
/* Une panne, dite à un ami : ni dépôt, ni clé, ni quota. Celui qui a la clé lit le vrai message, il en a besoin pour réparer */
function ajDit(m, code){
  m = String(m || "").replace(/\s*Le journal de l'action[^.]*\.?/, "").trim(); if (!ajInv()) return m;
  return code === "ghkey" ? `L'invitation ${ajDe()} ne marche plus.` : code === "ghnet" || /GitHub (ne répond|n'a pas confirmé|a répondu)|L'envoi à GitHub/.test(m) ? "La connexion est coupée ou trop faible."
    : /quota/.test(m) ? `Le compte ${ajDe()} a déjà fait beaucoup de cours. Réessaie dans quelques heures.` : /26 h/.test(m) ? `Le PC ${ajDe()} n'a pas répondu. Demande-lui de l'allumer, puis réessaie.`
    : m.replace(/^Le PC /, `Le PC ${ajDe()} `).replace(/(?:l'action GitHub|l'écoute sur GitHub) a échoué.*/, "Quelque chose n'a pas marché. Réessaie.").replace(/,? sur GitHub/g, "").replace(/\bWhisper\b/g, "Tako");
}
