/* Tako · pages/profil/personnages.js
   Les personnages : qui est sur chaque affiche, et choisir le héros d'un cours. */
"use strict";
/* ---------- Les voir, en changer ----------
   Profil › À propos › Les personnages : chaque scène, qui c'est, de quel animé ; puis les héros, et le cours que chacun porte. */
const aniQui = x => `<b>${esc(x.n)}</b><small>${esc([x.s, x.a].filter(Boolean).join(", de "))}</small>`;
const aniHCase = (k, x, v) => `<button class="af-c" ${x}><span class="cvz he" style="${aniHSt(k)}">${aniHIm(k, "k")}</span><b>${esc(ANI.m.heros[k].n)}</b>${v ? `<small>${esc(cvNom(v))}</small>` : ""}</button>`;
function aniRender(){
  if (!aniOn()) { aniSuite(true); ecris(backTo("profil", "À propos", "installer") + H("Les personnages", "Ils arrivent dès que tu as du réseau.")); return; }
  const porte = {}; VIDEOS.forEach(v => porte[aniHOf(v.id)] ||= v); const C = ANI.m.plans, Q = {tapis:"Les jours de tapis", salle:"Les jours de salle", repos:"Les jours de repos", chrono:"Entre deux séries", seances:"Séances", jeu:"Mon jeu", ecole:"Dojo", nutrition:"Forme", progres:"Progrès", profil:"Profil", fin:"La fin d'une séance"};
  ecris(backTo("profil", "À propos", "installer") + H("Les personnages", "Chaque page a ses affiches. Elles se relaient d'un jour à l'autre, et sur Le jour, elles suivent ta séance.") + `
    ${ANI_T.map(t => `<section class="sec"><h2>${Q[t]}</h2><div class="ps-l" data-car="ps-${t}">${ANI.m.tours[t].map(k => { const c = C[k]; return `<figure><span class="ps-i" style="background:radial-gradient(70% 46% at 52% 34%,${c.o},${c.pn[1]})">${c.f.a ? aniIm(c.f.a) : ""}${c.f.b ? aniIm(c.f.b) : ""}</span><figcaption>${aniQui(c)}</figcaption></figure>`; }).join("")}</div></section>`).join("")}
    <section class="sec"><h2>Les héros des cours</h2><p class="small">Chaque cours a le sien. Pour en changer, touche-le sur la page du cours.</p><div class="af-l af-he">${aniHK().map(k => aniHCase(k, `data-act="aff-see" data-k="${k}"`, porte[k])).join("")}</div></section>
    <p class="small" style="margin-top:22px">Ces images appartiennent à leurs auteurs. Elles restent dans Tako, entre nous.</p>`);
}
function aniHSheet(k, cours){ const h = ANI.m.heros[k], v = cours && vidOf(cours); if (!h) return;
  openSheet(`<div class="af-v cvz he" style="${aniHSt(k)}">${aniHIm(k, "k")}</div><h2>${esc(h.n)}</h2><p class="small af-n">${esc([h.s, h.a].filter(Boolean).join(", de "))}.</p>${v ? `<button class="btn block sec" data-act="aff-pick" data-k="${esc(cours)}">En choisir un autre pour ce cours</button>` : ""}`); }
function aniHChoix(cours){ const a = aniHOf(cours); openSheet(`<h2>Le héros de ce cours</h2><div class="af-l af-he">${aniHK().map(k => aniHCase(k, `data-act="aff-set" data-k="${k}" data-v="${esc(cours)}" aria-pressed="${k === a}"`)).join("")}</div>`); }

function aniClick(a, b){
  if (a === "aff-see") aniOn() && aniHSheet(b.dataset.k, b.dataset.v); else if (a === "aff-pick") aniOn() && aniHChoix(b.dataset.k); else if (a === "aff-set") { (P().hro ||= {})[b.dataset.v] = b.dataset.k; persist(); closeSheet(); render(); } else return false;
  return true; }
famille("aff-", aniClick);
page("profil/oeuvres", aniRender);
