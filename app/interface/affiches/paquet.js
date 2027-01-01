/* Tako · interface/affiches/paquet.js
   Les affiches et les héros : aller les chercher, les déchiffrer, les garder sur l'appareil. */
"use strict";
const ANK = "kuzushi.anime", ANC = "tako-anime";
/* m : le paquet ; u : l'adresse de chaque image une fois lue ; k : celles qu'on garde décodées ; x : ce que porte la page ; f : une affiche imposée (essais) */
const ANI = {m:null, at:0, u:{}, q:{}, k:{}, job:null, f:null, x:null};

/* ---------- Lire le paquet ----------
   Il vient d'Internet : on n'en garde que des nombres, des couleurs et de courts textes. */
const aniNb = (x, n) => Array.isArray(x) && x.length >= n && x.slice(0, n).every(v => Number.isFinite(v) && Math.abs(v) < 6000) ? x.slice(0, n) : null;
const aniCo = (x, n) => Array.isArray(x) && x.length >= n && x.slice(0, n).every(c => /^#[0-9a-f]{6}$/i.test(c)) ? x.slice(0, n) : null;
const aniTx = x => typeof x === "string" ? x.slice(0, 80) : "";
/* À quoi sert chaque tour : les jours de tapis, de salle, de repos ; entre deux séries ; les cinq onglets ; la fin d'une séance */
const ANI_T = ["tapis", "salle", "repos", "chrono", "seances", "jeu", "ecole", "nutrition", "progres", "profil", "fin"];
function aniLit(o){
  if (!o || typeof o !== "object" || !o.v || !o.plans) return null; const F = {}, C = {}, H = {}, T = {}, nom = k => /^[a-z0-9]{1,24}$/.test(k), nb = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  for (const [k, x] of Object.entries(o.files || {})) if (nom(k) && /^[a-f0-9]{6,40}$/.test(x?.[0]) && x[1] > 0 && x[1] < 4e6) F[k] = [x[0], x[1]];
  const qui = x => ({n:aniTx(x.n), s:aniTx(x.s), a:aniTx(x.a)});
  /* une affiche : a, son fond ; b, le personnage détaché ; d, ses cartes (profondeur, orientation, souplesse, éclat : scene.js). l : sa lumière, o : son ombre ;
     v : le visage et sa profondeur, li : d'où vient la lumière, ra : ses rayons, br : la brume, ve : le vent, air : ce qui vole */
  for (const [k, x] of Object.entries(o.plans)) { const pn = aniCo(x?.pn, 7), pj = aniCo(x?.pj, 7), c = aniCo([x?.l, x?.o], 2), f = {}; for (const z of ["a", "b", "d"]) if (F[x?.f?.[z]]) f[z] = x.f[z]; if (!nom(k) || !pn || !pj || !c || !f.a && !f.b || !nb(x.r, .9, 2.4)) continue; const fy = nb(x.fy, 0, 1) ? x.fy : .3, un = (v, d, M = 2) => nb(v, 0, M) ? v : d;
    C[k] = {...qui(x), f, r:x.r, l:c[0], o:c[1], pn, pj, fy, v:aniNb(x.v, 3) || [.5, fy, .6], li:aniNb(x.li, 2) || [.5, .05], ra:un(x.ra, .4), br:un(x.br, .4), ve:un(x.ve, 1), fl:un(x.fl, 1), air:(Array.isArray(x.air) ? x.air.slice(0, 3) : []).map(z => { const c = SC_AIR[z?.[0]] && aniCo(z.slice(1, 4), 3); return c && [z[0], ...c, un(z[4], 1, 3)]; }).filter(Boolean), nu:Array.isArray(x.nu) && x.nu.length === 3 && x.nu.every(v => nb(v, 0, 1.2)) ? x.nu : null, h:!!x.h && !!f.b}; }
  for (const [k, x] of Object.entries(o.heros || {})) { const c = aniCo(x?.c, 3), p = aniCo(x?.p, 7), q = aniCo(x?.q, 7); if (nom(k) && F[x.f] && c && p && q) H[k] = {...qui(x), f:x.f, c, p, q, k:aniNb(x.k, 3) || [88, 4, -10], d:aniNb(x.d, 3) || [46, 0, -12], h:aniNb(x.h, 3) || [60, 0, 4], b:aniNb(x.b, 2) || [0, 0]}; }
  for (const k of ANI_T) { T[k] = (Array.isArray(o.tours?.[k]) ? o.tours[k] : []).filter(z => C[z]); if (!T[k].length) return null; } /* de quoi tenir debout : une affiche au moins partout, et un héros */
  const sert = new Set([...Object.values(C).flatMap(c => Object.values(c.f)), ...Object.values(H).map(h => h.f)]); for (const f of Object.keys(F)) if (!sert.has(f)) delete F[f]; /* une image qui ne sert plus à cette version n'est pas prise */
  return Object.keys(H).length ? {v:String(o.v).slice(0, 24), files:F, plans:C, heros:H, tours:T} : null;
}
/* Le paquet gardé sur l'appareil : lu tout de suite, pour que la première page ait déjà ses couleurs */
(function(){ try { const z = JSON.parse(localStorage.getItem(ANK) || "null"); if (z) { ANI.at = z.av === VERSION ? +z.at || 0 : 0; /* une nouvelle version de l'app va voir tout de suite */ ANI.m = aniLit(z.m); if (ANI.m) { ANI.iv = z.iv; ANI.trou = !!z.reste; } else ANI.at = 0; } } catch {} })();
const aniOn = () => !!ANI.m; /* il est là : les héros sont sur les cours */
const aniVu = () => !!ANI.m && bgPrefs().id === "oeuvres"; /* et les pages le portent (« Uni » ou un fond choisi le remplacent) */

/* ---------- Les images ----------
   Une adresse locale par image, demandée à la réserve la première fois. Celles qui n'ont pas encore la leur attendent dans la page. */
const aniCleF = f => `anime/${f}-${ANI.m.files[f][0]}`;
function aniUrl(f){ if (ANI.u[f]) return ANI.u[f]; if (!ANI.m?.files[f]) return "";
  ANI.q[f] ||= (async () => { try { const c = await caches.open(ANC); let r = await c.match(aniCleF(f)); if (!r) { ANI.trou = true; await aniTire(f); r = await c.match(aniCleF(f)); if (!r) return; } /* pas encore arrivée, ou le téléphone a vidé la réserve : celle-ci passe devant les autres */ ANI.u[f] = URL.createObjectURL(await r.blob()); document.querySelectorAll(`img[data-ai="${f}"]:not([src])`).forEach(i => { i.src = ANI.u[f]; }); } catch {} finally { delete ANI.q[f]; } })();
  return ""; }
const aniIm = (f, cl = "") => { const u = aniUrl(f); return `<img class="${cl}" data-ai="${esc(f)}"${u ? ` src="${u}"` : ""} alt="" decoding="${cl ? "sync" : "async"}" draggable="false">`; }; /* un héros de carte est réécrit à chaque dessin de la page : décodé tout de suite, il ne clignote pas */
/* Les onglets d'à côté, lus et décodés dès que l'app est tranquille : leur affiche arrive avec la page, pas un instant après */
function aniAvance(){ if (!aniVu() || document.hidden) return; const S = [aniJour(), ...["seances", "jeu", "ecole", "nutrition", "progres"].map(g => aniPg(g))].map(k => ANI.m.plans[k]);
  for (const f of new Set([...S.flatMap(c => Object.values(c?.f || {})), ...VIDEOS.slice(0, 6).map(v => ANI.m.heros[P().hro?.[v.id]]?.f)])) if (f && !ANI.k[f]) ambIm(f).then(ok => ok && setTimeout(() => ambPetit(f), 30)); }

/* ---------- Le prendre, le garder ----------
   Au premier lancement, tout de suite ; ensuite, un coup d'œil toutes les douze heures au plus, ou dès que l'app change de version. Une image déjà
   là n'est pas reprise. 5.0 : l'affiche de la page ouverte arrive la première (un demi-mégaoctet), et l'app la montre ; les autres suivent derrière,
   et celle dont une page a besoin passe devant. Coupé en route, on reprend où on en était. Sans réseau, silence. */
const aniPrend = async f => { const r = await tfetch(`heros/${f}.bin`, {cache:f === "pack" ? "no-cache" : "default"}, 90000); if (!r.ok) throw new Error(`${f} : ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
const aniCle = async sel => { const z = bibB64(sel); if (ANI.ck?.z !== z) ANI.ck = {z, k:await bibDerive(BIB_DEF.code, sel)}; return ANI.ck.k; };
/* Une image, une seule fois même si on la demande deux fois */
function aniTire(f, m = ANI.m){ const z = m?.files[f]; if (!z) return Promise.resolve(false); return (ANI.tir ||= {})[z[0]] ||= (async () => { try { const c = await caches.open(ANC), cle = `anime/${f}-${z[0]}`; if (await c.match(cle)) return true; if (navigator.onLine === false) return false;
  if (!ANI.sel) ANI.sel = (await aniPrend("pack")).slice(0, 16); const b = await bibDec(await aniCle(ANI.sel), await aniPrend(z[0])); if (b.length !== z[1]) throw new Error("image incomplète : " + f); await c.put(cle, new Response(new Blob([b], {type:"image/webp"}))); return true; } catch (e) { console.info("Animé :", e?.message || e); return false; } finally { delete ANI.tir[z[0]]; } })(); }
/* Ce que la page ouverte montre, puis ce que montreront les autres aujourd'hui */
function aniOrdre(m){ const a = ANI.m; ANI.m = m; try { const p = k => Object.values(m.plans[k]?.f || {}), x = state.onb ? aniOnb().k : aniPage()?.s || aniJour(); return [p(x), [...new Set(["seances", "jeu", "ecole", "nutrition", "progres", "chrono", "profil", "fin"].flatMap(g => p(aniPg(g))).concat(Object.keys(m.files)))]]; } catch { return [[], Object.keys(m.files)]; } finally { ANI.m = a; } }
async function aniSuite(force){
  if (ANI.job || !window.caches || !window.crypto?.subtle || navigator.onLine === false) return ANI.job; if (!force && ANI.m && !ANI.trou && Date.now() - ANI.at < 432e5) return null;
  return ANI.job = (async () => {
    try {
      /* le début du fichier vient de ce qu'il contient : le même début, le même paquet, rien à déchiffrer */
      const u = await aniPrend("pack"), iv = bibB64(u.subarray(16, 28)); ANI.at = Date.now(); ANI.sel = u.slice(0, 16); const meme = ANI.m && iv === ANI.iv; if (meme && !ANI.trou) { aniGarde(); return false; }
      const m = meme ? ANI.m : aniLit(JSON.parse(bibTD.decode(await bibDec(await aniCle(ANI.sel), u.subarray(16))))); if (!m) return false; const [ici, Q] = aniOrdre(m), neuf = !ANI.m;
      if (!meme) { if (!(await Promise.all(ici.map(f => aniTire(f, m)))).every(Boolean)) return false;
        for (const [f, z] of Object.entries(ANI.m?.files || {})) if (m.files[f]?.[0] !== z[0]) { URL.revokeObjectURL(ANI.u[f]); delete ANI.u[f]; delete ANI.k[f]; }
        ANI.m = m; ANI.iv = iv; ANI.trou = true; aniGarde(); aniStyle(true); caches.delete("tako-oeuvres-2"); /* les œuvres du musée, d'avant la 5.0 */
        /* la première fois, tout le monde commence par eux ; le fond d'avant reste à un geste (Profil › Fond d'écran) */
        { const b = bgPrefs(); if (!b.ani) { bgSave({...b, id:"oeuvres", ani:1}); bgMount(); } }
        ANI.vu = false; aniPose(neuf); }
      let ko = 0; const un = async () => { for (let f; (f = Q.shift());) if (!await aniTire(f, m)) { ko++; if (navigator.onLine === false || ko > 4) return; } }; await Promise.all([un(), un(), un(), un()]); if (ANI.m !== m) return true;
      ANI.trou = ko > 0 || Q.length > 0; aniGarde(); if (!ANI.trou) { const c = await caches.open(ANC), K = new Set(Object.keys(m.files).map(f => new URL(aniCleF(f), location.href).href)); for (const r of await c.keys()) if (!K.has(r.url)) await c.delete(r); }
      setTimeout(aniAvance, 900); return !meme;
    } catch (e) { console.info("Animé :", e?.message || e); return false; } finally { ANI.job = null; }
  })();
}
/* Ils se posent quand le doigt est libre : ni geste en cours, ni ligne ouverte, ni feuille, ni saisie. Si on change de page entre-temps, ils y sont déjà */
function aniPose(neuf){
  if (ANI.vu) { if (neuf) aniDit(0); return; }
  if (state.onb ? !state.onb.step : updSafe() && !RG.el && !document.querySelector(".sw.open") && performance.now() - (ANI.doigt ?? -1e4) > 700) { render(); return aniPose(neuf); }
  setTimeout(aniPose, 350, neuf);
}
/* sans jamais en chasser un autre : « Supprimé », avec son « Annuler », reste jusqu'au bout */
function aniDit(n){ if (state.onb || n > 30) return; if (document.getElementById("toast")) return setTimeout(aniDit, 800, n + 1); toast("Tes héros sont arrivés.", "Voir", () => go("profil", "oeuvres"), 7000); }
for (const e of ["touchstart", "touchmove", "touchend", "pointerdown"]) document.addEventListener(e, () => { ANI.doigt = performance.now(); }, {passive:true, capture:true});
function aniGarde(){ try { localStorage.setItem(ANK, JSON.stringify({at:ANI.at, av:VERSION, iv:ANI.iv, m:ANI.m, ...(ANI.trou ? {reste:1} : {})})); } catch {} }
const aniDans = ms => setTimeout(aniSuite, window.ANIMS ?? ms); /* ANIMS : le délai qu'imposent les essais */
addEventListener("load", () => { aniDans(ANI.m ? 2500 : 400); setTimeout(aniAvance, 1500); }); document.addEventListener("visibilitychange", () => { if (!document.hidden) aniDans(1500); }); addEventListener("online", () => aniDans(1500));
