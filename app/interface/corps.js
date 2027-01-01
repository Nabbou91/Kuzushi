/* Tako · interface/corps.js
   Le corps, dessiné : muscles fatigués, séries de la semaine, vignette d'un exercice. */
"use strict";
const CO_LE = {cuisses:"les cuisses", ischios:"les ischios", fessiers:"les fessiers", dos:"le dos", epaules:"les épaules", cou:"le cou", biceps:"les bras", triceps:"les triceps", adduct:"les adducteurs", pecs:"les pecs"};
const coNom = L => ygEt(L.map(m => CO_LE[m.k]));
/* Un muscle, en une phrase */
function coDit(m){
  const p = m.par, s = p && SL(p.l), q = p && Math.round(p.q), par = !p ? "" : s.type === "salle" ? `${q} série${suPl(q)} ${coHier(p.n)}, ${s.name}` : `${s.name}, ${coHier(p.n)}`;
  return [m.etat ? `${m.etat > 1 ? "encore de la fatigue" : "un peu de fatigue"}, en forme ${coQuand(m.dans)}` : "en forme", par ? `${par}.` : "Rien ces derniers jours."];
}
/* Et tout le corps : ce qui pèse, jusqu'à quand, et la séance prévue d'ici là qui retombe dessus */
function coResume(M){
  const F = M.filter(m => m.etat === 2).sort((a, b) => b.f - a.f), Q = M.filter(m => m.etat === 1), fin = L => coQuand(Math.max(...L.map(m => m.dans))), ou = `Encore de la fatigue${F.length > 3 ? ", surtout" : ""} dans ${coNom(F.slice(0, 3))}`;
  if (!M.some(m => m.par)) return ["Rien de noté ces derniers jours.", "Après ta prochaine séance, les muscles fatigués s'allument ici."];
  if (!F.length) return [Q.length ? `Un peu de fatigue ${Q.length > 5 ? "partout" : `dans ${coNom(Q)}`}, en forme ${fin(Q)}.` : "Tout ton corps est en forme.", ""];
  for (let i = 0; i < 4; i++) for (const s of sessOn(addDays(today(), i))) { if (s.type !== "salle" || !i && sessDone(s, today())) continue; const T = F.filter(m => m.dans > i && s.ex.some(e => (exMus(e)[m.k] || 0) >= 1));
    if (T.length) return [`${ou}.`, `${suCap(coQuand(i))}, ${s.name} ${T.length < F.length ? `retravaille ${coNom(T.slice(0, 2))}` : CO_LE[T[0].k].startsWith("les") || T.length > 1 ? "les retravaille" : "le retravaille"}.`]; }
  return [`${ou}.`, `En forme ${fin(F)}, sauf si tu y retournes d'ici là.`];
}

/* ---------- La silhouette ----------
   cl(muscle) : sa classe ; plus : ce qu'on dessine par-dessus. Un doigt est plus gros qu'un biceps : on cherche le muscle le plus proche (coSous). */
const coFig = v => CORPS[P().sex === "f" ? "f" : "h"][v];
const coSvg = (v, cl, act, plus = "") => { const c = coFig(v); return `<svg class="co-g" viewBox="0 0 ${c.w} ${c.h}" data-vue="${v}"${act ? ` data-act="${act}"` : ""} aria-hidden="true"><path class="co-t" d="${c.g.tete}"/><path class="co-r" d="${c.g.reste}${c.g.tronc || ""}${c.g.mollets || ""}"/>${MUSC.map(([k]) => c.g[k] ? `<path class="co-m ${cl(k)}" data-m="${k}" d="${c.g[k]}"/>` : "").join("")}${plus}</svg>`; };
const coDeux = (cl, act, plus = () => "") => `<div class="co-f">${["f", "d"].map(v => `<figure>${coSvg(v, cl, act, plus(v))}<figcaption>${v === "f" ? "Face" : "Dos"}</figcaption></figure>`).join("")}</div>`;
function coSous(e){ const g = e.target.closest?.(".co-g"), ok = z => z?.dataset?.m && g?.contains(z) ? z.dataset.m : null; if (!g) return null; let m = ok(e.target); if (m || !e.clientX) return m;
  for (const r of [7, 14, 22]) for (let i = 0; i < 8 && !m; i++) m = ok(document.elementFromPoint(e.clientX + r * Math.cos(i * Math.PI / 4), e.clientY + r * Math.sin(i * Math.PI / 4))); return m; }

/* ---------- La carte « Ton corps », sur Récupération ----------
   Deux lectures du même corps : ce qui est reposé aujourd'hui, et les séries de la semaine. On touche un muscle pour savoir. */
const coVue = () => state.coV === "series" ? "series" : "repos";
const coCl = { repos:M => k => "r" + (M.find(m => m.k === k)?.etat || 0), series:M => k => { const m = M.find(z => z.k === k); return !m ? "" : m.done >= m.lo ? "v2" : m.prio && m.plan < m.lo ? "v0" : m.done > 0 ? "v1" : ""; } };
function coLigne(){
  const v = coVue(), sel = state.coM, q = x => String(x).replace(".", ",");
  if (v === "repos") { const M = coMuscles(), m = M.find(z => z.k === sel), [a, b] = m ? coDit(m) : coResume(M); return `<b>${m ? `${esc(m.n)} : ${esc(a)}.` : esc(a)}</b>${b ? ` <span>${esc(b)}</span>` : ""}`; }
  const M = musWeek(), m = M.find(z => z.k === sel), low = M.filter(z => z.prio && z.plan < z.lo), ok = M.filter(z => z.done >= z.lo);
  if (m) return `<b>${esc(m.n)} : ${q(m.done)} série${suPl(m.done)} sur ${q(m.plan)} prévue${suPl(m.plan)}.</b> <span>${m.plan < m.lo ? `Il en manque ${q(m.lo - m.plan)} au programme pour ta cible, ${m.lo} à ${m.hi}.` : m.plan > m.hi ? `Plus que nécessaire : ${m.hi} suffisent.` : `Ta cible : ${m.lo} à ${m.hi}${m.prio ? "" : ", en entretien"}.`}</span>`;
  return `<b>${low.length ? `Ton programme ne donne pas assez de séries pour ${esc(coNom(low))}.` : ok.length ? `Cible déjà atteinte pour ${esc(coNom(ok))}.` : "Ton programme couvre tous tes muscles prioritaires."}</b>`;
}
const coCles = () => `<p class="co-c">${(coVue() === "repos" ? [["r2", "Encore fatigué"], ["r1", "Presque"], ["r0", "En forme"]] : [["v1", "Commencé"], ["v2", "Cible atteinte"], ["v0", "Trop peu au programme"]].filter(([c]) => c !== "v0" || musWeek().some(m => m.prio && m.plan < m.lo && m.done < m.lo))).map(([c, n]) => `<span><i class="${c}"></i>${n}</span>`).join("")}</p>`;
function coCarte(){
  const M = musWeek(), L = coMuscles(); if (!L.some(m => m.par) && !M.some(m => m.plan || m.done)) return "";
  const v = coVue(), bak = P().progBak && dayDiff(today(), P().progBak.at) <= 30;
  return `<section class="sec co-s"><h2>Ton corps</h2><div class="su-k co-k">${seg("co-v", v, [["repos", "Aujourd'hui"], ["series", "Séries de la semaine"]])}
    ${coDeux(coCl[v](v === "repos" ? L : M), "co-m")}<p class="co-l" role="status">${coLigne()}</p>${coCles()}
    ${v === "series" ? (progOffer() ? `<button class="btn sm sec" data-act="prog-see">Voir un programme mieux réparti</button>` : bak ? `<p class="small">Programme mieux réparti depuis le ${esc(fmtDate(P().progBak.at, {day:"numeric", month:"long"}))}. <button class="linkbtn" data-act="prog-undo">Revenir à l'ancien</button></p>` : "") : `<button class="co-b" data-act="pain-new">J'ai mal quelque part</button>`}</div></section>`;
}
/* Un toucher ne redessine pas la page : les couleurs, la phrase, et c'est tout */
function coPose(){
  const k = view()?.querySelector(".co-k"); if (!k) return; const v = coVue(), cl = coCl[v](v === "repos" ? coMuscles() : musWeek());
  k.querySelectorAll(".co-m").forEach(p => p.setAttribute("class", `co-m ${cl(p.dataset.m)}${state.coM === p.dataset.m ? " on" : ""}`)); k.classList.toggle("sel", !!state.coM); const l = k.querySelector(".co-l"); l.innerHTML = coLigne(); frTypo(l);
}

/* ---------- Un exercice, en petit ----------
   Une liste de cent exercices ne se lit pas : la vignette montre le haut ou le bas du corps, de face ou de dos, les muscles travaillés allumés
   (à moitié pour ceux qui aident). Les tracés sont écrits une seule fois dans la page (coDefs) ; une vignette ne fait qu'y renvoyer. */
const CO_OU = {cuisses:"fb", adduct:"fb", mollets:"dm", ischios:"db", fessiers:"db", dos:"dh", triceps:"dh", cou:"dh", pecs:"fh", biceps:"fh", epaules:"fh", tronc:"fh"};
/* ce que le calcul des séries ne compte pas : l'explosif, le gainage, les mollets */
const CO_EX = {"mollets-debout":["mollets"], "box-jump":["cuisses", "mollets"], "jump-squat-halteres":["cuisses"], "trap-bar-jump":["cuisses"], "push-press":["epaules", "triceps"], "lancer-de-medecine-ball":["tronc", "epaules"], "sandbag-a-l-epaule":["fessiers", "dos"]}, CO_GR = {explo:["fessiers", "ischios", "dos", "cou"], tronc:["tronc"]};
function coExo(e){
  const k = e.k || e.id, g = catEx(k)?.g || e.g, A = Object.entries(exMus({k, g})), fort = A.filter(z => z[1] >= 1).map(z => z[0]), aide = A.filter(z => z[1] < 1).map(z => z[0]);
  const m = fort.length ? fort : aide.length ? aide : CO_EX[k] || CO_GR[g] || []; return {m, a:fort.length ? aide : [], ou:!fort.length && !aide.length && !CO_EX[k] && g === "explo" ? "de" : CO_OU[m[0]] || "fe"};
}
function coDefs(){
  const s = P().sex === "f" ? "f" : "h"; let d = document.getElementById("co-d"); if (d?.dataset.s === s) return; d?.remove(); d = document.createElement("div"); d.id = "co-d"; d.dataset.s = s; d.setAttribute("aria-hidden", "true");
  d.innerHTML = `<svg width="0" height="0"><defs>${["f", "d"].map(v => Object.entries(CORPS[s][v].g).map(([k, p]) => `<path id="co-${v}-${k}" d="${p}"/>`).join("") + `<path id="co-${v}-tout" d="${Object.values(CORPS[s][v].g).join("")}"/>`).join("")}</defs></svg>`; document.body.append(d);
}
/* le cadre : le haut (h), le bas (b), les mollets (m), tout le corps (e) */
function coCadre(ou){ const c = coFig(ou[0]), z = c.z, y = k => z[k][0][1], c1 = (y0, s) => [(c.w - s) / 2, y0, s, s]; return (ou[1] === "h" ? c1(y("cou") - 75, y("hanche") - y("cou") + 150) : ou[1] === "b" ? c1(y("hanche") - 60, y("genou") - y("hanche") + 95) : ou[1] === "m" ? c1(y("genou") - 50, y("cheville") - y("genou") + 130) : c1(0, c.h)).map(Math.round).join(" "); }
function coMini(e){ coDefs(); const {m, a, ou} = coExo(e), v = ou[0], G = coFig(v).g, u = (L, c) => L.filter(k => G[k]).map(k => `<use class="${c}" href="#co-${v}-${k}"/>`).join(""); return `<svg class="co-i" viewBox="${coCadre(ou)}" aria-hidden="true"><use href="#co-${v}-tout"/>${u(a, "a")}${u(m, "m")}</svg>`; }

/* ---------- Une douleur : on touche l'endroit ----------
   Le genou droit est à gauche du dessin quand on est de face, à droite quand on est de dos : le toucher donne l'endroit et le côté d'un coup. */
const CO_SEUL = ["cou", "dos"], coCote = (vue, i) => (vue === "f") === (i === 0) ? "droite" : "gauche";
