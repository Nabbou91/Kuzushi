/* Tako · noyau/appareil.js
   Sur quoi Tako tourne : Safari, app installée, app native, ordinateur, animations réduites. */
"use strict";
try { navigator.storage?.persist?.(); } catch {}
const pnPc = () => matchMedia("(min-width:1000px)").matches; /* la même limite que dans styles.css */
/* ============================== ANIMATIONS ==============================
   Discrètes : entrée des écrans, chiffres qui montent, courbes qui se tracent. Rien ne bouge si l'iPhone demande de réduire les animations. */
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const obSafari = () => /iP(hone|ad|od)/.test(navigator.userAgent) && !standalone();

/* 2.88 : Safari (iOS et macOS) : une classe sur <html> allège les flous et le fond, sans changer les autres navigateurs. */
const SAFARI = /applewebkit/i.test(navigator.userAgent) && /safari/i.test(navigator.userAgent) && !/(crios|fxios|chrome|chromium|android|edg)/i.test(navigator.userAgent);
if (SAFARI) document.documentElement.classList.add("sf");

/* ============================== SAISIE DES SÉRIES ============================== */
/* Dans l'app iPhone (coque Capacitor), les mêmes pages tournent avec des outils natifs en plus. */
const NATIVE = !!window.Capacitor?.isNativePlatform?.();
const CP = n => window.Capacitor?.Plugins?.[n];
const standalone = () => NATIVE || window.navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
