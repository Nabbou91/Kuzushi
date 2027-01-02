/* Tako · pages/profil/profil.js
   Moi : les réglages, chacun avec sa valeur. */
"use strict";
/* ============================== PROFIL ============================== */
/* 2.139 : chaque ligne dit ce qui est réglé maintenant (et non ce qu'on trouvera derrière) : la plupart du temps, inutile d'ouvrir.
   Les pages : toi, ton entraînement, l'app. Les icônes n'ont plus de couleur : elle ne disait rien. */
const MENU = [
  ["moi","Toi",I.user,() => { const p = P(); return [num(p.age) ? p.age + " ans" : "", num(p.height) ? p.height + " cm" : "", f1(curW()) + " kg", "ceinture " + (BELTS[p.belt] || BELTS.blanche)[0].toLowerCase()].filter(Boolean).join(" · "); }, "prenom age taille poids sexe ceinture heures tapis profil"],
  ["entrainement","Niveau, horaires, bloc",I.salle,() => `${({debutant:"Débutant", inter:"Intermédiaire", avance:"Avancé"})[P().level] || "Niveau à choisir"} · cours à ${hmTxt(clsStart())} · semaine ${Math.max(1, blockWeek())} sur 12`, "niveau materiel horaire cours bloc 12 semaines reprise pause debutant muscle prioritaire compter"],
  ["comp","Compétition",I.flame,() => { const c = compPlan(); return c ? `${fmtDate(P().comp, {day:"numeric", month:"long"})} · dans ${c.days} jour${c.days > 1 ? "s" : ""}` : "Aucune date prévue"; }, "competition tournoi date affutage categorie"],
  ["corps","Douleurs",I.heart,() => { const L = activePains(); return L.length ? L.map(p => `${painN(p)} ${painLevel(p)}/10`).join(" · ") : "Aucune en cours"; }, "douleur blessure mal genou epaule dos coude hanche cou"],
  ["app","Ouverture et sons",I.phone,() => `S'ouvre sur ${P().launch === "seance" ? "ta séance" : P().launch === "ecole" ? "le Dojo" : "Le jour"} · sons ${P().sound === false ? "coupés" : "activés"}`, "son voix vibration coup doigt ouverture demarrage carte accueil verrouille veille"],
  ["fond","Fond d'écran",I.image,() => { const b = bgPrefs(); return b.id === "image" ? "Ton image" : b.id === "aucun" ? "Uni" : BGS[b.id]?.n || "Les affiches"; }, "fond ecran image arriere plan oeuvre"],
  ["rappels","Rappels",I.bell,() => NATIVE ? "Bilan du matin, collation, cours" : avEtat() === "on" ? "Quand un cours est prêt" : avEtat() ? "Éteints" : "Avec l'app Raccourcis de l'iPhone", "notification rappel alerte raccourci"],
  ["donnees","Sauvegardes",I.save,() => { const M = DB.meta, t = Math.max(M.lastBackup || 0, M.lastFull || 0, M.lastGh || 0); return bkaOn() ? "Chaque jour, sur GitHub" : t ? "Dernière : " + fmtDate(ds(new Date(t)), {day:"numeric", month:"long"}) : "Jamais faite"; }, "sauvegarde exporter importer restaurer icloud fichier changer telephone"],
  ["guide","Aide",I.rules,() => "Installer, s'entraîner, apprendre, sauvegarder", "aide guide ami expliquer"],
  ["regles","Comment ça marche",I.rules,() => "Réserve, progression, bloc, douleurs", "reserve progression bloc explication rir"],
  ["fiches-claude","Claude pour les fiches",I.fiche,() => ajInv() ? `Avec l'invitation ${ajDe()}` : "Analyse tes cours et écrit les fiches", "claude cle github jeton token ia analyse"],
  ["appareils","Tes appareils",I.phone,() => apEtat(), "pc ordinateur telephone synchro synchroniser brancher appareil meme donnees"],
  ["montre","Apple Watch",I.watch,() => "Le raccourci qui envoie tes données", "apple watch montre frequence cardiaque sommeil"],
  ["pc","Sauvegardes GitHub",I.upload,() => bkaOn() ? "Chaque jour, toute seule" : "Tes données sur tous tes appareils", "github ordinateur pc appareil synchroniser clavier"],
  ["installer","",I.phone,() => "Tako " + VERSION, "version mise a jour installer propos"]
];
const PM = (...ks) => ks.map(k => MENU.find(m => m[0] === k)).filter(Boolean).map(([k, t, ic, d]) => pfRow(ic, (k === "fiches-claude" && ajInv() ? "Ton invitation" : t) || (standalone() ? "À propos et mises à jour" : "Installer l'app"), d(), `data-act="go" data-tab="profil" data-sub="${k}"`, (state.sub || (pnPc() ? "moi" : "")) === k)).join("");
function pfMenu(){
  const n = t => ORDER.reduce((a, d) => a + daySess(d).filter(s => s.type === t).length, 0), w = [["salle","salle"],["combat","tapis"],["cardio","cardio"]].map(([k, l]) => n(k) ? `${n(k)} ${l}` : "").filter(Boolean).join(" · ");
  return `<div class="list pf-l">${PM("moi")}</div>
    <div class="pf-th"><b>Thème</b>${seg("theme", themeLu(), [["clair","Clair"],["sombre","Sombre"],["","Auto"]])}${document.body.classList.contains("bg-on") ? `<small>Ton fond d'écran décide : avec lui, l'app reste ${oeSombre() ? "sombre" : "claire"}.</small>` : ""}</div>
    <h2 class="pgrp">Ton entraînement</h2>
    <div class="list pf-l">${pfRow(I.week, "Ta semaine type", w || "Aucune séance prévue", `data-act="go" data-tab="seances" data-sub="semaine"`)}${PM("entrainement")}${pfRow(I.nutrition, "Objectif et calories", `${GOALS[P().goal]} · ${n0(kcalFor(new Date().getDay()))} kcal aujourd'hui`, `data-act="tab" data-tab="nutrition"`)}${PM("comp", "corps")}</div>
    <h2 class="pgrp">L'app</h2>
    <div class="list pf-l">${PM(...(bkOk() || PC() ? ["appareils"] : []), "donnees", "app", "fond", "rappels")}${blocs("reglages")}${PM("guide", "installer")}</div>
    ${nProfileCard()}
    <details class="cmore pgrp-adv" data-k="pfadv"${state.cmore?.pfadv ? " open" : ""}><summary><b>Avancé</b><small>Claude, Apple Watch, GitHub</small></summary>
      <div class="list pf-l">${PM("fiches-claude", "montre", "pc")}</div>
      <button class="btn block line" style="margin-top:10px" data-act="onb-restart">Refaire la configuration</button>
    </details>`;
}
/* 2.139 : sur un ordinateur, la liste des réglages reste à gauche et la page choisie s'ouvre à droite, sans aller-retour */
function pfCadre(html){
  if (!pnPc()) return html; const nu = !state.sub; /* sans rien de choisi, la première page : rien où revenir */
  return `<nav class="pf-nav" aria-label="Réglages"><header class="top"><div><h1>${esc(P().name || "Profil")}</h1></div></header>${pfMenu()}</nav><div class="pf-main">${nu ? html.replace(/^<button class="back"[\s\S]*?<\/button>/, "") : html}</div>`;
}
const pfRetour = () => backTo("profil", "Profil");
cadre("profil", pfCadre);
function renderProfil(){
  if (pnPc()) return pfMoi();
  return backTo("jour", "Le jour") + `<header class="top"><div><h1 class="mot">${esc(P().name || "Profil")}</h1></div></header>${pfMenu()}`;
}
function pfMoi(){
  const p = P();
  const F = (k, l, u, im = "decimal", ph = "") => field("pf-" + k, l, typeof p[k] === "number" ? fin(p[k]) : (p[k] ?? ""), `data-pf="${k}" inputmode="${im}" placeholder="${ph}"`, u);
  return pfRetour() + H("Toi", `Gardé seulement sur ${ICI()}. Sert aux calories et aux zones cardiaques.`) + `
    <section class="sec pf-first"><div class="card pf-card">
      ${F("name", "Prénom", "", "text", "Optionnel")}
      <div class="field"><label>Sexe</label>${seg("pf-sex", p.sex, [["h","Homme"],["f","Femme"]])}</div>
      <div class="grid2">${F("age", "Âge", "ans", "numeric")}${F("height", "Taille", "cm", "numeric")}</div>
      <div class="grid2">${F("startW", "Poids de départ", "kg")}${F("goalW", "Poids visé", "kg")}</div>
    </div></section>
    <section class="sec"><h2>Ton grappling</h2><div class="card pf-card">
      <div class="field"><label>Ceinture</label><div class="chips">${Object.entries(BELTS).map(([k, [n, col]]) => `<button class="chip belt" data-act="pf-belt" data-v="${k}" aria-pressed="${p.belt === k}"><i class="bdot" style="--k:${col}"></i>${n}</button>`).join("")}</div></div>
      ${field("pf-beltDate", "Ceinture obtenue le", p.beltDate || "", `type="date" data-pf="beltDate"`)}
      <div>${F("matBefore", "Heures de tapis déjà faites", "h", "numeric", "0")}<p class="small" style="margin-top:4px">Avant d'utiliser l'app, pour que ton total d'heures soit juste. Laisse 0 si tu ne sais pas.</p></div>
    </div></section>
    <p class="small" style="margin-top:12px">Chaque champ est enregistré dès que tu le quittes.</p>`;
}
function pfEntrainement(){
  const p = P();
  return pfRetour() + H("Niveau, horaires, bloc", "Ce qui sert à calculer tes séances et tes charges.") + `
    <section class="sec pf-first"><div class="card pf-card">
      <div class="field"><label>Niveau en musculation</label>${seg("pf-level", p.level, [["debutant","Débutant"],["inter","Intermédiaire"],["avance","Avancé"]])}</div>
      <div class="field"><label>Matériel</label>${seg("pf-equip", p.equip, [["complete","Complet"],["basique","Basique"],["maison","Maison"]])}</div>
      <div class="field"><label>Tes cours commencent vers</label>${seg("pf-classStart", clsStart(), CLS_START)}</div>
      <div class="field"><label>et finissent vers</label>${seg("pf-nClassEnd", clsEnd(), CLS_END)}<p class="small" style="margin-top:4px">Avant l'heure, Tako te propose de te préparer ; après, de cocher le cours.</p></div>
      ${blocs("reglages/entrainement")}
      <div class="field"><label for="pf-dislikes">Exercices à éviter</label><input class="input" id="pf-dislikes" data-pf="dislikes" value="${esc(p.dislikes || "")}" placeholder="Squat, développé militaire"><p class="small" style="margin-top:4px">Tako ne les met plus dans tes séances.</p></div>
    </div><div class="list pf-l" style="margin-top:10px">${pfTgl("matAuto", "Compter tes cours tout seuls", "Un cours prévu se compte le lendemain. Le jour te le dit, et tu l'enlèves si tu n'y étais pas.", p.matAuto !== false)}</div></section>
    <section class="sec"><h2>Ton bloc de 12 semaines</h2><div class="card pf-card">
      ${field("pf-blockStart", "Début du bloc (lundi de la semaine 1)", p.blockStart || "", `type="date" data-pf="blockStart"`)}
    </div><div class="card" style="margin-top:10px"><h3 class="h3" style="margin-bottom:6px">Reprendre après une pause</h3>
      <p style="margin:0">${reprise() ? `Reprise en cours depuis le ${esc(fmtDate(blockStart(), {day:"numeric", month:"long"}))} : semaine ${blockWeek()} du bloc.` : "Tu as arrêté quelques semaines ? Le bloc repart à la semaine 1 et les charges reprennent en douceur."}</p>
      <p class="small">Semaine 1 à 70 % de tes charges d'avant, semaine 2 à 85 %, puis retour par doubles paliers jusqu'à ton niveau.</p>
      <button class="btn block sec" style="margin-top:12px" data-act="restart-block">${reprise() ? "Recommencer encore à la semaine 1" : "Reprendre à la semaine 1"}</button>
      ${reprise() ? `<button class="btn block line" style="margin-top:8px" data-act="reprise-off">Arrêter le mode reprise</button>` : ""}
      <button class="btn block sec" style="margin-top:8px" data-act="new-block">Nouveau bloc, sans reprise</button>
    </div></section>`;
}
function pfApp(){
  const p = P();
  return pfRetour() + H("Ouverture et sons") + `
    <section class="sec pf-first"><div class="card pf-card">
      <div class="field"><label>À l'ouverture de l'app</label>${seg("pf-launch", ["seance", "ecole"].includes(p.launch) ? p.launch : "jour", [["jour","Le jour"],["seance","Ma séance"],["ecole","Le Dojo"]])}<p class="small" style="margin-top:4px">« Ma séance » ouvre directement la prochaine de ta journée.</p></div>
    </div></section>
    <div class="list pf-l" style="margin-top:14px">
      ${pfTgl("sound", "Sons", "Mélangés à ta musique, muets en mode silencieux.", p.sound !== false)}
      ${p.sound === false || NATIVE ? "" : pfTgl("lockBell", "Sonner écran verrouillé", "La fin du repos sonne même en veille, mais iOS coupe alors ta musique à chaque repos.", !!p.lockBell)}
      ${voixCan() ? pfTgl("voix", "Voix", "Annonce chaque étape d'une séance guidée, chaque round, et la série qui suit un repos.", !!p.voix) : ""}
      ${hapCan() ? pfTgl("vib", "Petit coup sous le doigt", `Quand tu notes une série, quand le repos se termine.${/iPhone|iPad/.test(navigator.userAgent) ? " Il faut iOS 18 ou plus récent." : ""}`, p.vib !== false) : ""}
    </div>
    ${p.sound === false ? "" : `<details class="fk-plus"${state.fkPlus === "app" ? " open" : ""}><summary>Écouter les sons</summary><div class="chips">${[["set","Série"],["done","Exercice fini"],["bell","Fin du repos"],["finish","Séance finie"],["soft","Étape"],["chime","Check-in"]].map(([k, l]) => `<button class="chip" data-act="sfx-try" data-v="${k}">${I.play || ""}${l}</button>`).join("")}</div></details>`}${blocs("reglages/app")}`;
}
function pfMontre(){
  return pfRetour() + H("Apple Watch", "Une app web ne peut pas lire Santé directement. Un raccourci iPhone le fait à sa place et copie ta séance.") + `
    <div class="card"><b>Pendant la séance</b><p class="small">Lance un entraînement sur la montre : « Musculation traditionnelle » à la salle, « Vélo d'intérieur », « Rameur » ou « Course » au cardio. Pas de montre au tapis : elle est interdite en JJB et en grappling, pour toi comme pour ton partenaire. La fréquence cardiaque est alors mesurée toutes les quelques secondes.</p></div>
    <section class="sec"><h2>Créer le raccourci (une fois)</h2><div class="card"><ol class="steps">
      <li>App <b>Raccourcis</b> → <b>+</b>. Nomme-le <b>Tako</b>.</li>
      <li>Ajoute <b>Ajuster la date</b> : <b>Soustraire 3 heures</b> de <b>Date actuelle</b>.</li>
      <li>Ajoute <b>Rechercher des échantillons de santé</b> : type <b>Fréquence cardiaque</b>, Date de début <b>est entre</b> Date ajustée et Date actuelle (appui long sur la case pour choisir la variable), tri par <b>Date de début</b>, ordre chronologique croissant, sans limite.</li>
      <li>Ajoute <b>Répéter avec chacun</b>. Dedans : <b>Formater la date</b> (Élément répété → Date de début, format <b>ISO 8601</b>, avec l'heure), puis <b>Texte</b> : Date formatée, un point-virgule, Élément répété → <b>Valeur</b>.</li>
      <li>Après la boucle : <b>Combiner le texte</b> (Résultats de la répétition, Nouvelles lignes).</li>
      <li>Ajoute un second <b>Rechercher des échantillons de santé</b> : type <b>Énergie en activité</b>, même filtre de date. Puis <b>Calculer l'opération</b> → <b>Somme</b>. Puis <b>Texte</b> : kcal;Somme.</li>
      <li>Ajoute <b>Texte</b> : TAKO, retour à la ligne, le texte kcal, retour à la ligne, le texte combiné.</li>
      <li>Termine par <b>Copier dans le presse-papiers</b>. Dans Réglages → Apps → Raccourcis → Avancé, active <b>Autoriser le partage de grandes quantités de données</b>.</li></ol></div>
      <p class="small">Après la séance : lance le raccourci, ouvre la séance dans Tako, touche « Importer la séance ». La séance est repérée toute seule (les moments au-dessus de 100 bpm).</p></section>
    <section class="sec"><h2>Ta FC max</h2><div class="card">${stepper(`data-act="p-step" data-f="hrmax"`, hrmax(), "bpm", -1, 1, "Fréquence cardiaque maximale")}
      <p class="small">Par défaut : 220 moins ton âge. Si la montre t'a déjà mesuré plus haut, mets ce chiffre : les zones seront plus justes.</p></div></section>`;
}
function pfRegles(){
  return pfRetour() + H("Comment ça marche") + `<div class="card"><ol class="steps">
    <li><b>Réserve :</b> les reps qu'il te reste en fin de série. Note-la à chaque série : c'est elle qui règle ta charge.</li>
    <li><b>Progression :</b> Tako estime ta force d'après toutes tes séries. La charge monte quand le palier suivant tient dans ta fourchette, elle baisse seulement si deux séances le confirment.</li>
    <li><b>Blocage :</b> un mouvement qui n'avance plus change une chose à la fois pendant quatre semaines (les reps, puis les séries, puis la variante), et revient. Tu peux toujours annuler.</li>
    <li><b>Vitesse :</b> monte chaque rep aussi vite que possible. Sur les exercices explosifs, arrête la série dès que la barre ralentit.</li>
    <li><b>Jamais l'échec</b> les jours où il y a du tapis.</li>
    <li><b>Calories :</b> calculées chaque jour selon ton corps, tes séances et ton objectif, puis ajustées selon ta balance.</li>
    <li><b>Douleur :</b> une gêne qui revient, arrête la série une rep avant. Une douleur vive ou qui dure plus de 3-4 jours : médecin.</li></ol></div>
    <section class="sec"><h2>Le bloc de 12 semaines</h2><div class="card"><div class="kv">${[[`Semaine\u00a0${dechSem()}`,"Décharge : moitié des séries, −10 %"],["Plus tôt","Si la moitié de tes mouvements recule"],["Plus tard","Si presque tout monte, ou si tu viens de couper"],["Les autres","Tes charges montent dès que tu es prêt"],["Après la 12e","Le bloc suivant repart tout seul"],["Cette semaine","Semaine " + Math.max(1, blockWeek())]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div></div></section>`;
}
function pfDonnees(){
  const n = Object.keys(DB.logs).length, quand = t => t ? fmtDate(ds(new Date(t)), {day:"numeric", month:"long", year:"numeric"}) : "jamais", M = DB.meta, auto = bkaOn();
  const size = (JSON.stringify(DB).length / 1024).toLocaleString("fr-FR", {maximumFractionDigits:0});
  ecris(pfRetour() + H("Sauvegardes", auto ? "Une copie de tes données part chaque jour dans ton dépôt privé." : `Tes données ne sont que sur ${ICI()}. Une sauvegarde les garde si tu le perds, le changes ou supprimes l'app.`) + `
    ${bkOk() ? `<div class="list"><button class="li noic" data-act="go" data-tab="profil" data-sub="pc"><span><b>Chaque jour, toute seule</b><span>${auto ? `Allumée${bkLast() ? `, dernière : ${esc(bkLast().replace(/^[AH]/, x => x.toLowerCase()))}` : ""}` : "Éteinte. Tako peut le faire sans toi, sur ton GitHub."}</span></span><span class="chev">${I.chev}</span></button></div>` : ""}
    <section class="sec"><h2>Dans un fichier</h2><div class="card">
      <p class="bk-l"><span>Tes données</span><b${M.lastBackup ? "" : ' class="no"'}>${quand(M.lastBackup)}</b></p>
      <button class="btn block${auto ? " sec" : " cta"}" style="margin-top:12px" data-act="export">${I.share}Sauvegarder mes données</button>
      <p class="small">Séances, profil et cours, dans un petit fichier : choisis « Enregistrer dans Fichiers ».</p>
      <p class="bk-l" style="margin-top:18px"><span>Avec les vidéos</span><b>${quand(M.lastFull)}</b></p>
      <button class="btn block sec" style="margin-top:12px" data-act="export-full">${I.share}Sauvegarde complète</button>
      <p class="small">Avant de changer de téléphone : tout, y compris les vidéos de tes cours. Vidéos gardées ici : <span id="fullsz">…</span>.<span id="vseules"></span></p></div></section>
    <section class="sec"><h2>Retrouver tes données</h2>
      ${blocs("sauvegardes/retrouver")}
      <button class="btn block sec" data-act="import">${I.upload}Restaurer un fichier</button><input type="file" id="importIn" hidden>
      <p class="small">Les deux sortes de fichier marchent.${bkOk() ? " Pour une copie faite sur GitHub, ouvre « Chaque jour, toute seule »." : ""}</p></section>
    <p class="small" style="margin-top:16px">${n} séance${n > 1 ? "s" : ""} enregistrée${n > 1 ? "s" : ""} · ${size} Ko · stockage protégé : <span id="persist">…</span></p>`);
  fullSize().then(r => { const el = $("#fullsz"); if (el) el.textContent = r.size ? `${r.n} vidéo${r.n > 1 ? "s" : ""} · ${mb(r.size)}` : "aucune"; }).catch(() => {});
  vSeules().then(L => { const el = $("#vseules"); if (el && L.length) { el.innerHTML = ` ${L.length > 1 ? `${L.length} n'ont` : "Une n'a"} plus de cours, ${mb(L.reduce((a, z) => a + z.size, 0))}. <button class="linkbtn" data-act="v-seules">Retirer</button>`; frTypo(el); } }).catch(() => {});
  try { navigator.storage?.persisted?.().then(v => { const el = $("#persist"); if (el) el.textContent = v ? "oui" : "non (normal sur iPhone)"; }); } catch {}
}
page("profil", renderProfil, {nom: () => "Profil", affiche: s => aniG("profil", !s && !pnPc())}); /* sur un ordinateur, les réglages prennent toute la page */
 page("profil/moi", pfMoi); page("profil/entrainement", pfEntrainement); page("profil/app", pfApp); page("profil/montre", pfMontre); page("profil/regles", pfRegles); page("profil/donnees", pfDonnees);
/* une page qui n'existe plus : le menu ; et l'ancien lien vers la clé Gemini */
quand("route", () => { if (state.tab !== "profil") return; if (state.sub === "gemini") state.sub = "fiches-claude"; if (state.sub && !PAGES.has("profil/" + state.sub)) state.sub = null; });

/* ---------- Réglages de l'app iPhone (Profil) ---------- */
function nProfileCard(){
  if (!NATIVE) return "";
  const p = P(), H = DB.health || {}, last = H.d?.[today()] || {}, hasH = !!CP("Health"), hasF = !!CP("Filesystem");
  return `<section class="sec"><h2>App iPhone</h2><div class="card">
    ${nShellOld() ? `<div class="note" style="margin:0 0 12px"><b>Mise à jour à faire.</b> Le son des vidéos en mode silencieux demande la version 1.3 de l'app. En attendant, le bouton « Paysage » d'une fiche fait pivoter l'écran d'étude.<button class="btn sm block" style="margin-top:10px" data-act="n-update">Comment faire</button></div>` : `<p class="small" style="margin:0 0 10px">Son en mode silencieux et paysage : prêts.</p>`}
    ${!hasH ? "" : `<div class="field"><label>Santé et Apple Watch</label>${H.on ? `<p class="small" style="margin:0 0 8px">Connecté. Tako lit ton sommeil, ta pesée, ta VFC et ton pouls au repos, et enregistre tes pesées dans Santé.${last.sl ? ` Cette nuit : ${hh(last.sl)}.` : ""}</p><button class="btn sm sec" data-act="hk-sync">Mettre à jour maintenant</button>` : `<p class="small" style="margin:0 0 8px">Ta montre remplit ton bilan du matin (sommeil) et ta pesée, et aide Tako à repérer la fatigue.</p><button class="btn sm" data-act="hk-connect">Connecter Santé</button>`}</div>`}
    <div class="field"><label>Notifications</label><button class="btn sm sec block" data-act="go" data-tab="profil" data-sub="rappels">Régler les rappels</button></div>
    ${!hasF ? "" : `<div class="field"><label>Sauvegarde automatique</label><p class="small" style="margin:0 0 8px">Chaque jour, dans Fichiers → Sur mon iPhone → Tako (les 10 dernières).${DB.meta.autoBackup ? ` Dernière : ${esc(fmtDate(DB.meta.autoBackup, {weekday:"long", day:"numeric", month:"long"}))}.` : ""}</p><button class="btn sm sec" data-act="nbackup">Sauvegarder maintenant</button></div>`}
    ${hasH && hasF ? "" : `<p class="small" style="margin:0">Santé, vibrations et sauvegarde dans Fichiers arrivent avec la version 1.2 de l'app, à installer avec AltStore depuis ton PC.</p>`}
  </div></section>`;
}
function nUpdateSheet(){
  openSheet(`<h2>Mettre à jour l'app iPhone</h2><p class="small">Le son des vidéos en mode silencieux et la vraie rotation de l'iPhone viennent avec la version 1.3 de l'app. C'est une mise à jour : tes données restent.</p>
    <ol class="ca-steps"><li><b>Télécharge Tako.ipa</b><span>Sur l'iPhone, ouvre la page ci-dessous et touche « Tako.ipa » (ou « Tako-sans-sante.ipa » si c'est celui que tu avais installé).</span></li>
      <li><b>Installe-le avec AltStore</b><span>Fichiers › Téléchargements : touche le fichier, puis Partager › AltStore. Avec AltStore « classique », garde ton ordinateur allumé avec AltServer, sur le même wifi. (Depuis l'ordinateur : AltServer › Sideload .ipa.)</span></li>
      <li><b>Rouvre Tako</b><span>Profil › App iPhone indique alors « Son en mode silencieux et paysage : prêts ».</span></li></ol>
    <a class="btn block" style="margin-top:12px" href="${IPA_URL}" target="_blank" rel="noopener">Ouvrir la page de téléchargement</a>`);
}

/* ce que font ses boutons */
agir({
  "n-update": () => nUpdateSheet(),
  "p-step": b => { const f = b.dataset.f, nv = (num(P()[f]) || (f === "hrmax" ? hrmax() : 0)) + +b.dataset.d; P()[f] = nv; persist(); const inp = document.querySelector(`input[data-x="p-step"][data-f="${f}"]`); if (inp) inp.value = nv; },
  import: () => $("#importIn")?.click(),
  "upd-check": () => checkUpdate(),
  "restart-block": () => geste("Bloc relancé : semaine 1, reprise à 70 %.", () => { P().blockStart = mondayOf(today()); P().reprise = true; state.draft = {}; }),
  "reprise-off": () => geste("Mode reprise arrêté.", () => { P().reprise = false; state.draft = {}; }),
  "new-block": () => geste("Nouveau bloc : semaine 1.", () => { P().blockStart = mondayOf(today()); P().reprise = false; state.draft = {}; }),
  "sfx-try": (b, {v}) => { const f = SFX[v]; if (f) f(); },
  "hk-connect": () => hkConnect(),
  "hk-sync": () => { toast("Lecture de Santé…"); hkSync(true).then(() => toast("Santé à jour.")); },
  nbackup: () => nBackup(true).then(ok => toast(ok ? "Sauvegardé dans Fichiers → Sur mon iPhone → Tako." : "Sauvegarde impossible."))
});
/* un réglage à choix : data-act="pf-<nom>" data-v="…" ; ceux-ci sont des oui ou non */
const PF_OUI = new Set(["compGi", "sound", "lockBell", "vib", "voix", "gyro", "matAuto"]);
famille("pf-", (a, b, {v}) => { if (v == null) return false; const f = a.slice(3); P()[f] = PF_OUI.has(f) ? v === "1" : isNaN(+v) || v === "" ? v : +v;
  if (f === "gyro" && P().gyro) plGyro().then(ok => { if (!ok && P().gyro) { P().gyro = false; persist(); toast("L'iPhone a refusé. Ferme Tako, rouvre-le, et dis oui à la question."); render(); } });
  if (f === "lockBell" && P().lockBell) { audio(); lbBell(); } if (f === "vib") hap("done"); persist(); if (f === "voix") dire("La voix annonce chaque étape."); render();
  if (f === "remind" || f === "classStart" || /^n[A-Z]/.test(f)) { nRemind(); nAsk(); } return true; });
champ('[data-x="p-step"]', {fini: t => { P()[t.dataset.f] = num(t.value); persist(); }});
champ("#importIn", {fini: t => { const f = fichier(t); if (f) importData(f); }});
champ("[data-pf]", {fini: t => {
  const f = t.dataset.pf, raw = t.value.trim();
  P()[f] = ["name","blockStart","comp","coachNotes","likes","dislikes","beltDate"].includes(f) ? (f === "blockStart" && raw ? mondayOf(raw) : raw || (f === "blockStart" ? mondayOf(today()) : f === "comp" || f === "beltDate" ? null : "")) : num(raw);
  if (f === "startW" && num(raw)) { if (!P().startD) P().startD = today(); if (!Object.keys(P().weights || {}).length) P().weights = {[today()]: num(raw)}; }
  persist(); if (state.tab === "nutrition" || f === "comp" || f === "compClass") renderSoon(); else toast("Enregistré.");
}});
quand("app-a-jour", nUpdateSheet);
/* dans la recherche : chaque réglage, par son nom et ses mots */
offre("trouver", () => MENU.map(([k, t, , s, mots]) => ({id:k, t:t || "À propos et mises à jour", mots, s, a:`data-act="go" data-tab="profil" data-sub="${k}"`})));
