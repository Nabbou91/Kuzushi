/* Tako · pages/profil/fond.js
   Fond d'écran : les affiches, un fond uni, une illustration ou ta photo. */
"use strict";
function bgThumb(cv, id){ if (!BGS[id]) return; const src = BGS[id].img; if (!src || cv.dataset.done) return; cv.dataset.done = 1;
  bgImg(src).then(im => { const x = cv.getContext("2d"), k = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; x.imageSmoothingQuality = "high"; x.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h); }).catch(() => { delete cv.dataset.done; }); }
function bgThumbs(root){ cancelAnimationFrame(bgThumbs.raf); const tick = () => { if (!root.isConnected) return; root.querySelectorAll("canvas[data-thumb]").forEach(cv => { try { bgThumb(cv, cv.dataset.thumb); } catch {} }); }; tick(); }
function renderFond(){
  const bp = bgPrefs(), on = document.body.classList.contains("bg-on"), im = bp.id === "image", priv = Object.values(BGS).some(v => v.priv);
  const tile = (id, n, x) => `<button class="bgt" data-act="bg-set" data-v="${id}" aria-pressed="${bp.id === id}">${x}<b>${esc(n)}</b></button>`;
  const rg = (l, a, v, L) => `<div class="field"><label>${l}</label>${seg(a, v, L)}</div>`;
  ecris(backTo("profil", "Profil") + H("Fond d'écran") + `
    <div class="bgg">${tile("oeuvres", "Les affiches", aniOn() ? (c => `<span class="ps-i" style="background:${c.o}">${c.f.a ? aniIm(c.f.a) : ""}${c.f.b ? aniIm(c.f.b) : ""}</span>`)(ANI.m.plans[aniPg("tapis")]) : `<span class="bgt-none"></span>`)}${tile("aucun", "Uni", `<span class="bgt-none"></span>`)}${Object.entries(BGS).map(([k, v]) => tile(k, v.n, `<canvas data-thumb="${k}" width="360" height="640"></canvas>`)).join("")}${bp.img ? tile("image", "Ton image", `<img src="${bp.img}" alt="">`) : ""}</div>
    <input type="file" id="bgIn" accept="image/*" hidden>
    <div class="bg-b">${on ? `<button class="btn block cta" data-act="peek">Voir le fond en entier</button>` : ""}<button class="btn block sec" data-act="bg-img">${bp.img ? "Changer d'image" : "Prendre une de tes images"}</button></div>
    ${on ? `<section class="sec"><h2>Réglages</h2><div class="card pf-card">${rg("Les cartes posées dessus", "bg-veil", bp.veil || "moyen", [["leger","Transparentes"],["moyen","Entre deux"],["fort","Opaques"]])}${rg("La place qu'il garde en haut des onglets", "bg-vit", bp.vit || "grande", [["grande","Grande"],["moyenne","Moyenne"],["aucune","Aucune"]])}${im ? rg("Son mouvement", "bg-motion", bp.motion || "lent", [["lent","Lent"],["parallaxe","Il suit le téléphone"],["fixe","Fixe"]]) : ""}</div></section>` : ""}
    ${bp.id === "oeuvres" && aniOn() && plPeutPencher() ? `<div class="list pf-l" style="margin-top:22px">${pfTgl("gyro", "Pencher le téléphone fait bouger l'affiche", /iPhone|iPad/.test(navigator.userAgent) ? "L'iPhone te redemandera la permission à chaque ouverture de Tako." : "La scène tourne avec ta main, le visage reste au centre.", !!P().gyro)}</div>` : ""}
    <details class="fk-plus" style="margin-top:22px"${state.fkPlus === "fond" ? " open" : ""}><summary>Plus</summary><div class="fk-pl">
      ${priv ? "" : `<div class="field"><label for="bg-code">Un lien ou un code pour d'autres fonds</label><input class="input" id="bg-code" placeholder="https://…#fonds=…" autocomplete="off" autocapitalize="off" spellcheck="false"></div><button class="btn block sec" data-act="bg-priv">Débloquer</button>`}
      <p class="small">Illustrations de Pixabay. Le moine bouge : une vidéo muette, en boucle, qui reste immobile en économie d'énergie. Un fond choisi marche ensuite sans réseau, et ton image ne quitte pas ${ICI()}.</p></div></details>`);
  requestAnimationFrame(() => { bgThumbs(view()); });
}
async function bgPickImage(file){
  const url = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(file); });
  const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
  const k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .82);
}

/* ce que font ses boutons */
agir({
  "bg-priv": () => { const t = ($("#bg-code")?.value || "").trim(), c = bgPrivCode(t) || (/^[\w-]{6,64}$/.test(t) ? t : null); if (!c) { toast("Colle le lien (il contient « #fonds= ») ou le code."); return; } bgPrivUnlock(c); },
  "bg-set": (b, {v}) => { bgSave({...bgPrefs(), id:v}); bgMount(); render(); toast(v === "oeuvres" ? "Les affiches sont de retour." : v === "aucun" ? (aniOn() ? "Page unie, sans héros." : "Page unie, sans œuvre.") : "Fond appliqué sur Le jour."); },
  "bg-img": () => { $("#bgIn")?.click(); },
  "bg-motion": (b, {v}) => { bgSave({...bgPrefs(), motion:v}); setPressed(b); if (v === "parallaxe") bgTilt().then(ok => { if (!ok) toast("Parallaxe indisponible : autorise les mouvements du téléphone."); }); },
  "bg-veil": (b, {v}) => { bgSave({...bgPrefs(), veil:v}); setPressed(b); applyTone(); },
  "bg-vit": (b, {v}) => { bgSave({...bgPrefs(), vit:v}); setPressed(b); applyTone(); }
});
champ("#bgIn", {fini: t => { const f = fichier(t); if (f) bgPickImage(f).then(img => { const p = bgPrefs(); if (!bgSave({...p, id:"image", img, motion:p.motion || "lent", fx:p.fx || "aucun"})) { toast("Image trop lourde pour le stockage du téléphone."); return; } bgMount(); render(); toast("Ton image est en fond."); }).catch(() => toast("Impossible de lire cette image.")); }});
page("profil/fond", renderFond);
