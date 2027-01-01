/* Tako · noyau/registre.js
   Le tableau de branchement : chaque fichier y pose ses pages, ses boutons, ses cartes, et le cœur ne connaît personne.
   (6.0) Avant, le cœur de l'app connaissait chaque écran par son nom : un aiguillage de 249 cas pour les boutons,
   une liste de trente fonctions à appeler après chaque dessin, et un seul cercle de 45 fichiers qui dépendaient tous les uns des autres.
   Maintenant chaque fichier se branche lui-même, à sa dernière ligne, et le cœur lit ces tableaux sans connaître personne :

     page("jour/bilan", renderBilan)          l'écran d'une adresse
     agir({"bil-ok": (b, {k, v}) => …})       ce que fait un bouton data-act="bil-ok"
     famille("di-", diClick)                  toutes les actions qui commencent ainsi
     champ("[data-vnote]", {fini: t => …})    ce que fait un champ : frappe (à chaque lettre), fini (quand on le quitte)
     touche(30, ev => …)                      une touche du clavier (vrai = c'est fait, on s'arrête)
     quand("dessine", crvAll, 10)             à un moment de la vie de l'app, dans l'ordre des rangs
     bloc("jour", revCard, 50)                une carte posée sur la page d'un autre
     offre("faire", lit, 20)                  une phrase que la recherche sait faire ; aussi « trouver », « maintenant »
     tenir("cours:", id => [{t, a}])          les raccourcis d'un élément quand on garde le doigt dessus
     ecoute(window, "resize", f)              un évènement du téléphone (jamais addEventListener à la racine d'un fichier)
     couche({ouverte, ferme})                 un plein écran par-dessus les pages (séance guidée, comparaison)

   Ajouter une fonction à Tako = un fichier qui se branche. La retirer = enlever ce fichier. */
"use strict";
/* --- Les pages. Adresse : « onglet », « onglet/sous-page », « onglet/debut: » (tout ce qui commence ainsi), « onglet/ » (le reste) --- */
const PAGES = new Map();
function page(ou, dessine, o = {}){ if (PAGES.has(ou)) throw new Error("page déjà prise : " + ou); PAGES.set(ou, {ou, dessine, ...o}); }
/* o : affiche (l'image de la page), seul (sans cadre), nom (ce que dit le « retour » de la page suivante ; sinon l'onglet ou le titre),
   passe (une page de passage : on ne la rouvre pas ; 1 jamais, 2 seulement tant que l'app reste ouverte) */
/* La page la plus précise pour cet onglet et cette sous-page ; reste : ce qui suit « debut: » */
function pageDe(tab, sub){
  if (!sub) return PAGES.get(tab) || null;
  const i = sub.indexOf(":"), p = PAGES.get(tab + "/" + sub) || (i > 0 ? PAGES.get(tab + "/" + sub.slice(0, i + 1)) : null) || PAGES.get(tab + "/");
  return p || null;
}

/* Ce qui entoure toutes les pages d'un onglet (les réglages, sur un ordinateur), sauf celles marquées « seul » */
const CADRES = {}, cadre = (tab, f) => { CADRES[tab] = f; };

/* --- Les actions des boutons --- */
const ACTIONS = new Map(), FAMILLES = [];
function agir(o){ for (const L in o) for (const a of L.split(" ")) { if (ACTIONS.has(a)) throw new Error("action déjà prise : " + a); ACTIONS.set(a, o[L]); } }
/* f(action, bouton, {k, v, e}) rend vrai si elle s'en est chargée ; debut : un texte, ou une expression */
function famille(debut, f){ FAMILLES.push([debut, f]); }
function joue(a, b, c){
  for (const [d, f] of FAMILLES) if ((typeof d === "string" ? a.startsWith(d) : d.test(a)) && f(a, b, c)) return true;
  const f = ACTIONS.get(a); if (!f) return false; f(b, c); return true;
}

/* --- Les champs --- */
const CHAMPS = [];
function champ(sel, o){ CHAMPS.push([sel, o]); }
/* quoi : « frappe » ou « fini ». Le premier champ qui reconnaît l'élément s'en charge ; une réponse « false » laisse la main au suivant */
function saisie(quoi, t, c){ for (const [sel, o] of CHAMPS) if (o[quoi] && t.matches?.(sel) && o[quoi](t, c) !== false) return true; return false; }

/* --- Les moments : « avant », « dessine » (après chaque dessin), « retour » (l'app revient), « cache », « reseau », « seconde », « donnees »… --- */
const MOMENTS = new Map();
function quand(moment, f, rang = 50){ const L = MOMENTS.get(moment) || []; L.push({f, rang}); L.sort((a, b) => a.rang - b.rang); MOMENTS.set(moment, L); }
/* Une fonction qui casse n'empêche pas les autres de passer : l'erreur est notée (erreurs.js) */
function annonce(moment, ...x){ let r; for (const {f} of MOMENTS.get(moment) || []) try { const y = f(...x); if (y !== undefined) r = y; } catch (e) { erreur(e, moment); } return r; }

/* --- Les emplacements. Une page laisse une place (blocs("jour", …)), d'autres fichiers y posent leur carte, dans l'ordre des rangs. Une carte
   qui casse manque, la page reste --- */
const BLOCS = new Map();
function bloc(place, f, rang = 50){ const L = BLOCS.get(place) || []; L.push({f, rang}); L.sort((a, b) => a.rang - b.rang); BLOCS.set(place, L); }
const blocs = (place, ...x) => (BLOCS.get(place) || []).map(({f}) => { try { return f(...x) || ""; } catch (e) { erreur(e, "carte " + place); return ""; } }).join("");

/* --- Ce qu'un fichier offre aux autres, en données (bloc, c'est de la page). offre("faire", …) : ce qu'on peut écrire dans la recherche ;
   offre("maintenant", …) : ce qu'on a sans doute envie de faire ; offre("trouver", …) : une page, un réglage (pages/chercher.js) --- */
const OFFRES = new Map();
function offre(quoi, f, rang = 50){ const L = OFFRES.get(quoi) || []; L.push({f, rang}); L.sort((a, b) => a.rang - b.rang); OFFRES.set(quoi, L); }
const offres = (quoi, ...x) => (OFFRES.get(quoi) || []).flatMap(({f}) => { try { return [f(...x)].flat().filter(Boolean); } catch (e) { erreur(e, "offre " + quoi); return []; } });

/* --- Les raccourcis du doigt gardé (interface/tenir.js). Dans la page : data-tenir="cours:<id>" ; ici : tenir("cours:", id => [{t, a}]) --- */
const TENIR = [], tenir = (debut, f) => { TENIR.push([debut, f]); };

/* --- Les évènements du téléphone. Comme addEventListener, mais rien ne répond avant que l'app soit toute là : l'écran peut tourner ou la page se cacher
   pendant que les fichiers se lisent encore, et une fonction serait appelée avant d'exister (6.0) --- */
let ATTENTE = [];
function ecoute(cible, type, f, o){ if (ATTENTE) ATTENTE.push([cible, type, f, o]); else cible.addEventListener(type, f, o); }
/* depart.js, avant tout le reste */
function toutEstLa(){ const L = ATTENTE || []; ATTENTE = null; for (const [c, t, f, o] of L) c.addEventListener?.(t, f, o); }

/* --- Les touches du clavier --- */
const TOUCHES = [];
function touche(rang, f){ TOUCHES.push({f, rang}); TOUCHES.sort((a, b) => a.rang - b.rang); }

/* --- Les couches plein écran. Le retour les ferme, les gestes de la page du dessous se taisent --- */
const COUCHES = [];
const couche = o => { COUCHES.push(o); };
const coucheOuverte = () => COUCHES.find(c => c.ouverte()) || null;
