/* Tako · noyau/outils.js
   Les petits outils de tout le monde : dates, nombres, textes. Aucune donnée, aucun écran. */
"use strict";
function slugify(s){ return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase(); }
const VERSION = "6.5.1";
/* 2.124 : grand écran avec souris (PC) : mise en page et mots adaptés (« cet ordinateur », clic droit…) */
const PC = () => typeof matchMedia === "function" && matchMedia("(min-width:1000px) and (pointer:fine)").matches;
/* 2.125 : une phrase d'explication ne s'affiche qu'aux trois premières ouvertures de l'app (le reste du temps, l'écran reste nu) */
function hintOnce(k){ try { const ss = "kz-h-" + k, was = sessionStorage.getItem(ss); if (was != null) return was === "1";
  const n = +(localStorage.getItem("kuzushi.hint." + k) || 0), on = n < 3; if (on) localStorage.setItem("kuzushi.hint." + k, String(n + 1)); sessionStorage.setItem(ss, on ? "1" : "0"); return on; } catch { return true; } }
const ICI = () => PC() ? "cet ordinateur" : "ce téléphone";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ds = d => d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today = () => ds(new Date());
const pd = s => { const t = String(s); if (t.length === 10) return new Date(+t.slice(0, 4), t.slice(5, 7) - 1, +t.slice(8)); const [y,m,d] = t.split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate()+n); return ds(d); };
const dayDiff = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
const mondayOf = s => { const d = pd(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ds(d); };
const fmtDate = (s, o = {weekday:"short",day:"numeric",month:"short"}) => pd(s).toLocaleDateString("fr-FR", o).replace(/\./g, "").replace(/(^|\s)1(?=\s[a-zéû])/, (m, a) => a + "1er");
const fk = x => x == null || !isFinite(x) ? "–" : (Math.round(x*100)/100).toLocaleString("fr-FR", {maximumFractionDigits:2});
const f1 = x => x == null || !isFinite(x) ? "–" : (Math.round(x*10)/10).toLocaleString("fr-FR", {minimumFractionDigits:1, maximumFractionDigits:1});
const n0 = x => Math.round(x).toLocaleString("fr-FR");
const rnd = (x, step) => Math.max(0, Math.round(x/step)*step);
const num = v => { if (typeof v === "number") return isFinite(v) ? v : null; const x = parseFloat(String(v ?? "").replace(/[\s  ]/g, "").replace(",", ".")); return isFinite(x) ? x : null; };
const fin = x => x == null || x === "" ? "" : String(x).replace(".", ",");
/* la largeur d'un nombre, en chiffres : une virgule prend moins de la moitié d'un chiffre */
const lenOf = v => Math.max(1, [...String(v ?? "")].reduce((a, c) => a + (/[.,]/.test(c) ? .4 : 1), 0));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* une version plus récente qu'une autre */
const newer = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const uid = p => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const DAYN = ["Dimanche","Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi"];
const ORDER = [1,2,3,4,5,6,0];
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s/60) + ":" + String(s%60).padStart(2,"0"); };
const hmShift = (hm, min) => { const [h, m] = hm.split(":").map(Number), t = ((h * 60 + m + min) % 1440 + 1440) % 1440; return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0"); };
const hmTxt = hm => { const [h, m] = hm.split(":").map(Number); return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`; };
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/.test(String(u || "").trim()) ? String(u).trim() : "";
/* Partage d'une séance ou du programme par lien : le contenu tient dans l'adresse, rien ne passe par un serveur. */
const b64e = str => btoa(String.fromCharCode(...new TextEncoder().encode(str))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)));
const hh = h => { const H = Math.floor(h), m = Math.round((h - H) * 60); return m ? `${H} h ${String(m).padStart(2, "0")}` : `${H} h`; };

/* ---------- Pour l'IA ---------- */

/* ============================== INTERFACE ==============================
   2.145 : la page répond dans l'ordre à trois questions : je fais quoi aujourd'hui, qu'est-ce que ça change, d'où ça vient. */
const ygEt = L => L.length > 1 ? L.slice(0, -1).join(", ") + " et " + L[L.length - 1] : L[0] || "";
/* « Puissance : une série de moins » → ["Puissance", "Une série de moins"] */
const ygNet = d => { const [a, ...b] = d.t.split(" : "); return [a, suCap(b.join(" : "))]; };
/* ============================== ÉCOLE : l'accueil de l'onglet ============================== */
/* « Fiabilité : … » — ce qui a été confirmé par l'analyse automatique du cours */
function relTxt(r){ const pc = r.tr?.[1] ? Math.round(r.tr[0] / r.tr[1] * 100) : null;
  return `Fiabilité : ${r.ecoute === "whisper" ? `cours écouté en entier par Whisper (${r.tr?.[1] || 0} phrases)` : pc ? `${pc} % des phrases confirmées par deux écoutes indépendantes` : "écoute non recoupée"} · ${r.by === "ia" ? `fiches écrites et relues par ${r.ia || "une IA"} avec les consignes de Tako, chaque ligne contrôlée` : r.prof ? `fiches écrites par Claude, puis corrigées par Gemini (${r.prof} correction${r.prof > 1 ? "s" : ""}), chaque ligne contrôlée` : r.by === "main" ? "fiches écrites avec une IA sur ton téléphone, chaque ligne contrôlée" : r.by === "claude" ? "fiches écrites et relues par Claude, chaque ligne contrôlée" : r.x2 ? "fiches tirées deux fois par Gemini, la plus complète gardée" : "fiches tirées une fois par Gemini"}${r.clErr ? ` (Claude n'a pas pu : ${r.clErr})` : ""}${r.vu?.[1] ? ` · ${r.vu[0]} détail${r.vu[0] > 1 ? "s" : ""} visuel${r.vu[0] > 1 ? "s" : ""} confirmé${r.vu[0] > 1 ? "s" : ""} deux fois sur ${r.vu[1]}` : ""}${r.ret ? ` · ${r.ret} ligne${r.ret > 1 ? "s" : ""} retirée${r.ret > 1 ? "s" : ""}` : ""}${r.open ? ` · ${r.open} non confirmée${r.open > 1 ? "s" : ""}` : ""}.`; }
const mb = n => n >= 1e9 ? f1(n / 1e9) + " Go" : n >= 1e6 ? Math.round(n / 1e6) + " Mo" : Math.max(1, Math.round(n / 1e3)) + " Ko";
const once = (el, ev, ms = 5000) => new Promise(ok => { const t = setTimeout(() => ok(false), ms); el.addEventListener(ev, () => { clearTimeout(t); ok(true); }, {once:true}); });
class GemErr extends Error { constructor(m, code){ super(m); this.code = code; } }

/* Une requête qui ne répond pas finit par être abandonnée (sinon l'écran reste figé sans rien dire) */
async function tfetch(url, opt, ms){ const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms); try { return await fetch(url, {...opt, signal:ac.signal}); } finally { clearTimeout(t); } }
const b64of = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => ko(r.error); r.readAsDataURL(blob); });

/* ---------- Chiffrement ---------- */
const bibTE = new TextEncoder(), bibTD = new TextDecoder();
const bibB64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const bibU8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const fmtT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const norm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cap1 = t => { t = String(t || "").trim(); return t ? t[0].toUpperCase() + t.slice(1) : t; };

const pl = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;
const distTxt = m => m >= 1000 ? (m / 1000).toLocaleString("fr-FR", {maximumFractionDigits:2}) + " km" : m + " m";
/* « 3 », « 2,5 » ou « 1:30 » → secondes */
/* « 3 min », « 1:30 », « 90 s », « 1 min 30 », « 1 h » en secondes ; un nombre seul : des minutes jusqu'à 20, des secondes au-delà */
function litDuree(t){
  const x = String(t || "").trim(), n = v => +String(v || 0).replace(",", "."); let m = /^(\d{1,3}):(\d{2})$/.exec(x); if (m) return +m[1] * 60 + +m[2];
  m = /^(\d{1,2}(?:[.,]\d)?)\s*h(?:eures?)?\s*(\d{1,2})?$/.exec(x); if (m) return Math.round(n(m[1]) * 3600 + n(m[2]) * 60);
  m = /^(\d{1,3}(?:[.,]\d)?)\s*(?:min(?:utes?)?|mn|m|')\s*(\d{1,2})?\s*(?:s|sec|secondes?)?$/.exec(x); if (m) return Math.round(n(m[1]) * 60 + n(m[2]));
  m = /^(\d{1,4})\s*(?:s|sec|secondes?)$/.exec(x); if (m) return +m[1]; m = /^\d{1,4}$/.exec(x); return m ? +x <= 20 ? +x * 60 : +x : null;
}
function parseMin(t){ t = String(t || "").trim().replace(",", "."); if (/^\d+:\d{1,2}$/.test(t)) { const [m, s] = t.split(":"); return +m * 60 + +s; } const n = parseFloat(t); return isFinite(n) ? Math.round(n * 60) : null; }

/* Le bilan d'une séance de cardio : durée, distance, FC, et l'allure qui en découle */
const paceTxt = (min, km) => { if (!(min > 0 && km > 0)) return ""; const s = Math.round(min * 60 / km); return mmss(s) + " /km"; };
const crvB = ([v, u]) => esc(v) + (u ? `<small> ${esc(u)}</small>` : "");
const suPl = n => n > 1 ? "s" : "", suCap = t => t.charAt(0).toUpperCase() + t.slice(1);
const suH = m => (!m ? "0 h" : m >= 60 ? hh(Math.round(m / 5) * 5 / 60) : `${Math.round(m)} min`).replace(/ /g, "\u00a0");
/* Une valeur seule, quand il n'y a pas encore de quoi dessiner */
const suUn = (v, u, t) => `<p class="su-1"><b>${crvB([v, u])}</b><span>${esc(t)}</span></p>`;

/* ---------- 2. Les jours ---------- */
const decCap = t => t.charAt(0).toUpperCase() + t.slice(1);
const flPl = (n, m) => `${n} ${m}${n > 1 ? "s" : ""}`;
