/* Tako · pages/forme/forme.js
   Forme : ton poids, ce qu'il y a à manger aujourd'hui. */
"use strict";
function suPoids(st){
  const all = weights(), g = num(P().goalW), per = state.suPer || 42, span = all.length ? dayDiff(today(), all[0][0]) : 0; if (all.length < 4 || span < 5) return "";
  const days = clamp(span, 7, per), d0 = addDays(today(), -days), avgAt = d => { const b = addDays(d, -6), v = all.filter(([e]) => e >= b && e <= d).map(x => x[1]); return v.reduce((a, b) => a + b, 0) / v.length; };
  const L = all.filter(([d]) => d >= d0), step = days > 200 ? 7 : days > 80 ? 3 : 1, keep = L.filter((z, i) => (L.length - 1 - i) % step === 0); if (keep.length < 2) return "";
  const pts = keep.map(([d, v]) => { const a = avgAt(d); return {x:dayDiff(d, d0), y:a, big:[f1(a), "kg"], sub:`${fmtDate(d, {weekday:"long", day:"numeric", month:"long"})}, moyenne sur 7 jours${step === 1 ? ` · pesée ${f1(v)}` : ""}`}; });
  const now = st.a1 ?? pts[pts.length - 1].y, q = suQuand(now), Y = (step === 1 ? L.map(z => z[1]) : pts.map(z => z.y)), lo = Math.min(...Y), hi = Math.max(...Y), near = g && (hi - lo) / Math.max(.1, Math.max(hi, g) - Math.min(lo, g)) >= .28, w = q?.j ? Math.min(q.j, Math.max(21, Math.round(days * .6))) : 0;
  const dit = g ? q?.ok ? `Tu es à ton objectif, ${fk(g)} kg.` : q?.t ? `${fk(g)} kg ${q.t}, à ce rythme.` : q?.no ? `Objectif ${fk(g)} kg : le rythme actuel n'y mène pas.` : `Objectif ${fk(g)} kg.` : "";
  return `<div class="su-po">${crv("poids", {h:210, label:"Poids, moyenne sur 7 jours", big:[`${now > pts[0].y + .05 ? "+" : now < pts[0].y - .05 ? "−" : ""}${f1(Math.abs(now - pts[0].y))}`, "kg"], sub:`depuis le ${fmtDate(keep[0][0], {day:"numeric", month:"long"})}`, pad:.2, d0, pts,
      raw:step === 1 ? L.map(([d, v]) => ({x:dayDiff(d, d0), y:v})) : null, goal:near ? {y:g, t:"objectif"} : null, to:near && w ? {x:days + w, y:now + (g - now) * w / q.j} : null})}
    ${span > 60 ? `<div class="seg su-per" role="group" aria-label="Période">${[[42,"6 semaines"],[182,"6 mois"],[365,"1 an"]].filter(z => z[0] === 42 || span > z[0] * .4).map(([v, l]) => `<button data-act="su-per" data-v="${v}" aria-pressed="${per === v}">${l}</button>`).join("")}</div>` : ""}
    ${dit ? `<p class="su-say">${esc(dit)}</p>` : ""}</div>`;
}
function renderNutrition(){
  const p = P(), dow = new Date().getDay(), m = macros(dow), k = kcalParts(dow), st = weightStats(), manual = num(p.kcalManual), did = p.weights?.[today()] != null, val = f1(num(p.weights?.[today()]) ?? st.last ?? num(p.startW) ?? 70), chart = suPoids(st);
  const kg = curW(), low = Math.min(...ORDER.map(d => kcalFor(d, kg))), more = m.k - low, N = sessOn(today()).filter(s => s.type !== "mobilite").map(s => s.name), rate = p.goal === "masse" || p.goal === "seche" ? `, ${f1(num(p.rate) || .5).replace(",0", "")} kg par semaine` : "", edit = !did || state.suW, manque = manual ? [] : [num(p.age) ? "" : "ton âge", num(p.height) ? "" : "ta taille", st.last != null || num(p.startW) ? "" : "ton poids"].filter(Boolean);
  setAccent("var(--cardio)");
  const moy = st.last != null ? f1(st.a1 ?? st.last) : null; /* 5.0 : le poids est le mot de la page */
  ecris(`<header class="top"><div><h1 class="vh">Forme</h1>${motHtml(moy ?? "Forme", "div", moy ? "" : ` aria-hidden="true"`)}</div></header>
  ${moy ? `<p class="fo-l"><b>kg</b> <span>${st.a1 != null && weights().length > 1 ? "ta moyenne sur 7 jours" : `le ${fmtDate(weights()[weights().length - 1][0], {day:"numeric", month:"long"})}`}</span></p>` : ""}
  <section class="sec su-f"><h2 class="vh">Poids</h2><div class="su-k">
    ${edit ? `<div class="su-in"><span>Ce matin</span><div><button data-act="w-step" data-d="-0.1" aria-label="Moins 100 g">${I.minus}</button><label class="wval"><input id="wIn" inputmode="decimal" value="${esc(val)}" style="--len:${lenOf(val)}" aria-label="Poids ce matin en kg"><span class="u">kg</span></label><button data-act="w-step" data-d="0.1" aria-label="Plus 100 g">${I.add}</button></div><button class="btn cta" data-act="w-save">${did ? "Corriger" : "Noter"}</button></div>`
      : `<div class="su-ok"><span class="okmark">${I.check}</span><p><b>${esc(val)} kg ce matin</b></p><button class="tbtn" data-act="su-w">Corriger</button></div>`}
    ${chart || `<p class="su-none">${st.last != null ? "Encore quelques matins, et ta courbe commence." : "Pèse-toi le matin, à jeun : ta courbe commence en quelques jours."}</p>`}
    ${chart && st.a0 != null ? `<p class="small su-ms${st.tone ? " w" : ""}">${esc(st.msg)}</p>` : ""}
    ${st.adj && DB.meta.adjWeek !== mondayOf(today()) && !manual ? `<button class="btn sm sec" data-act="kcal-adj" data-v="${st.adj}">${st.adj > 0 ? "Ajouter" : "Enlever"} ${Math.abs(st.adj)} kcal par jour</button>` : ""}</div></section>
  <section class="sec su-eat"><h2>À manger aujourd'hui</h2><div class="jw-c"><p class="su-1"><b>${n0(m.k)}<small> kcal</small></b><span>dont ${m.pr} g de protéines</span></p>
    <p>${more >= 100 && N.length ? `${n0(more)} de plus qu'un jour de repos, pour ${esc(N.length > 1 ? N.slice(0, -1).join(", ") + " et " + N[N.length - 1] : N[0])}.` : N.length ? `Au programme : ${esc(N.join(", "))}.` : "Jour de repos."}</p>${manque.length ? `<p class="su-mq">Calculé avec des valeurs moyennes. <button class="linkbtn" data-act="go" data-tab="profil" data-sub="moi">Donne ${manque.length > 1 ? manque.slice(0, -1).join(", ") + " et " + manque[manque.length - 1] : manque[0]}</button> pour un vrai chiffre.</p>` : ""}</div>
  <details class="cmore sec k-calc"${state.kCalc ? " open" : ""}><summary><b>Objectif et calcul</b><small>${GOALS[p.goal]}${rate}</small></summary>
  <div class="card" style="display:flex;flex-direction:column;gap:14px">
    <div class="field"><label>Objectif</label>${seg("pf-goal", p.goal, Object.entries(GOALS).map(([k, v]) => [k, v.replace("Prise de masse", "Masse").replace("Performance", "Perf")]))}</div>
    ${p.goal === "masse" || p.goal === "seche" ? `<div class="field"><label>Rythme par semaine</label>${seg("pf-rate", num(p.rate) || .5, [[.25,"0,25 kg"],[.5,"0,5 kg"],[.75,"0,75 kg"]])}<p class="small">${p.goal === "masse" ? "0,25 à 0,5 kg par semaine limite la prise de gras." : "Au-delà de 0,75 kg par semaine, tu risques de perdre du muscle et de la force au tapis."}</p></div>` : ""}
    <div class="field"><label>En dehors du sport</label>${seg("pf-activity", p.activity, Object.entries(ACTN).map(([k, v]) => [k, v.split(",")[0].replace(" la plupart du temps", "")]))}</div>
    <div class="grid2">${field("pf-goalW", "Poids visé", num(p.goalW) ? fin(num(p.goalW)) : "", `data-pf="goalW" data-decimal="1" inputmode="decimal" placeholder="–"`, "kg")}${field("pf-kcalManual", "Calories fixes", manual ? fin(manual) : "", `data-pf="kcalManual" inputmode="numeric" placeholder="auto"`, "kcal")}</div>
    <p class="small" style="margin-top:-6px">Laisse les calories fixes vides pour le calcul automatique.${k.adj ? ` <button class="linkbtn" data-act="kcal-reset">Remettre l'ajustement à zéro</button>` : ""}</p>
  </div>
  <div class="card" style="margin-top:10px">
    ${manual ? `<p style="margin:0">Tu as fixé ${n0(manual)} kcal à la main. Tako ajoute ou retire un peu selon les séances du jour.</p>` : `<div class="kv">${[["Ton corps au repos", n0(bmr()) + " kcal"], ["Ta journée (" + ACTN[p.activity].toLowerCase() + ")", "+" + n0(k.base - bmr()) + " kcal"], ["Tes séances (" + (k.day ? n0(k.day) + " kcal aujourd'hui, lissées" : "repos, part de la semaine") + ")", "+" + n0(k.sport) + " kcal"], ["Ton objectif", (k.goal >= 0 ? "+" : "−") + n0(Math.abs(k.goal)) + " kcal"], ...(k.adj ? [["Ajusté selon ta balance", (k.adj > 0 ? "+" : "−") + n0(Math.abs(k.adj)) + " kcal"]] : []), ["Total", n0(m.k) + " kcal"], ["Protéines", m.pr + " g"], ["Glucides", m.carb + " g"], ["Lipides", m.fat + " g"]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div>
    <p class="small">Corps au repos : formule de Mifflin-St Jeor (poids, taille, âge, sexe). Séances : leur durée et leur intensité. Les jours chargés comptent pour moitié, l'autre moitié est répartie sur la semaine pour lisser.</p>`}
    <p class="small" style="margin-top:8px"><button class="linkbtn" data-act="go" data-tab="profil" data-sub="moi">Âge, taille et sexe</button></p>
  </div></details></section>`);
}

/* ce que font ses boutons */
agir({
  "kcal-adj": (b, {v}) => { DB.meta.adjWeek = mondayOf(today()); geste(`Objectif ajusté de ${+v > 0 ? "+" : "−"}${Math.abs(+v)} kcal par jour.`, () => { P().kcalAdj = (num(P().kcalAdj) || 0) + +v; }); },
  "kcal-reset": () => geste("Ajustement remis à zéro.", () => { P().kcalAdj = 0; })
});
page("nutrition", renderNutrition, {affiche: s => aniG("nutrition", !s)});
/* Dans la recherche : « 72,4 », « je pèse 72 kg » */
offre("faire", ({brut}) => {
  const m = /^(?:(?:poids|pesee?|je pese|balance)\s*:?\s*)?(\d{2,3}(?:[.,]\d{1,2})?)\s*(kg|kilos?)?$/.exec(brut), v = m && num(m[1]), w = P().weights?.[today()]; if (!v || v < 30 || v > 250 || !/[a-z]/.test(brut) && Math.abs(v - curW()) > 12) return;
  return {t:`Noter ${f1(v)} kg`, s:w != null ? `À la place de ${f1(w)} kg ce matin` : "Ton poids de ce matin", fort:1, fait:() => pesee(v)};
}, 10);
offre("exemple", () => `${f1(curW())} kg`, 10);
offre("maintenant", () => { const W = P().weights || {}; if (W[today()] || new Date().getHours() > 11 || Object.keys(W).filter(d => dayDiff(today(), d) < 15).length < 3) return; return {t:"Noter ton poids", s:"Ou écris-le juste au-dessus", fait:() => { go("nutrition"); const e = $("#wIn"); e?.focus({preventScroll:true}); e?.select(); }}; }, 50);
offre("trouver", () => ({t:"Ton poids et tes calories", mots:"peser pesee balance calorie kcal proteine manger objectif seche masse forme", a:`data-act="tab" data-tab="nutrition"`, s:() => `${f1(curW())} kg`}));
tenir("onglet:nutrition", () => [{t:"Noter ton poids", fait:() => { go("nutrition"); const e = $("#wIn"); e?.focus({preventScroll:true}); e?.select(); }}, {t:"Une douleur ?", a:`data-act="pain-new"`}, {t:"Récupération", a:`data-act="go" data-tab="jour" data-sub="yagura"`}]);
