/* Tako · noyau/icones.js
   Les icônes, dessinées en SVG : I.nom. */
"use strict";
/* ============================== ICÔNES ============================== */
const sv = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
const I = {
  jour: sv('<rect x="3.5" y="5" width="17" height="15.5" rx="3.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="12" cy="15.2" r="1.7" fill="currentColor" stroke="none"/>'),
  salle: sv('<path d="M2 12h20"/><rect x="5" y="6.5" width="3.2" height="11" rx="1.2"/><rect x="15.8" y="6.5" width="3.2" height="11" rx="1.2"/><rect x="2.6" y="9" width="2" height="6" rx=".8"/><rect x="19.4" y="9" width="2" height="6" rx=".8"/>'),
  tapis: sv('<rect x="3" y="3.5" width="18" height="17" rx="3.2"/><circle cx="12" cy="12" r="5.2"/><path d="M12 9.6v4.8M9.6 12h4.8"/>'),
  progres: sv('<path d="M4 4v16h16"/><path d="M7.5 15l3.5-4 3 2.6 4.5-5.6"/><path d="M15 8h3.5v3.5"/>'),
  plus: sv('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>'),
  check: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="2.4"'),
  add: sv('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2.2"'),
  ecole: sv('<path d="M3 5.5c3-1.2 6-1 9 1 3-2 6-2.2 9-1V19c-3-1-6-.8-9 1-3-1.8-6-2-9-1z"/><path d="M12 6.5V20"/>'),
  minus: sv('<path d="M5 12h14"/>', 'stroke-width="2.2"'),
  chev: sv('<path d="M9 5l7 7-7 7"/>'),
  eye: sv('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  back: sv('<path d="M15 5l-7 7 7 7"/>', 'stroke-width="2.2"'),
  close: sv('<path d="M6 6l12 12M18 6L6 18"/>', 'stroke-width="2.2"'),
  play: sv('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
  pause: sv('<path d="M8 5.5v13M16 5.5v13" stroke-width="3"/>'),
  skip: sv('<path d="M6 5.5l9 6.5-9 6.5z" fill="currentColor"/><path d="M18 5.5v13" stroke-width="2.4"/>'),
  bolt: sv('<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>'),
  watch: sv('<rect x="6" y="6" width="12" height="12" rx="3.5"/><path d="M9 6l.6-3h4.8l.6 3M9 18l.6 3h4.8l.6-3M12 9.5V12l1.8 1.2"/>'),
  copy: sv('<rect x="8.5" y="8.5" width="11" height="11" rx="2.4"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>'),
  share: sv('<path d="M12 3.5v11M8 7.5l4-4 4 4"/><path d="M6 11v7.5a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V11"/>'),
  download: sv('<path d="M12 4v11M8 11l4 4 4-4"/><path d="M5 19.5h14"/>'),
  upload: sv('<path d="M12 15.5v-11M8 8.5l4-4 4 4"/><path d="M5 19.5h14"/>'),
  info: sv('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.4"/>'),
  heart: sv('<path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10z"/>'),
  stretch: sv('<circle cx="12" cy="4.6" r="1.9"/><path d="M4 9.5l8 1.5 8-1.5M12 11v4.5M12 15.5l-5 5M12 15.5l5 5"/>'),
  neck: sv('<circle cx="12" cy="7" r="3.5"/><path d="M10 10.5v3M14 10.5v3M5.5 20c.8-3.8 3.4-6 6.5-6s5.7 2.2 6.5 6"/><path d="M3.5 7h3M17.5 7h3"/>'),
  bike: sv('<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l3 7h-3M14 5.5h3"/>'),
  rules: sv('<path d="M7 4h10a2 2 0 0 1 2 2v13.5a.5.5 0 0 1-.8.4L15 18H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M9 9h6M9 12.5h4"/>'),
  user: sv('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.9 4-6 7.5-6s6.3 2.1 7.5 6"/>'),
  save: sv('<path d="M6 4h9.5L20 8.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M8 4v4.5h7V4M8 20v-6h8v6"/>'),
  phone: sv('<rect x="6.5" y="2.5" width="11" height="19" rx="2.8"/><path d="M10.5 18.5h3"/>'),
  week: sv('<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="1.4" fill="currentColor"/><circle cx="15" cy="12" r="1.4" fill="currentColor"/><circle cx="10" cy="18" r="1.4" fill="currentColor"/>'),
  claude: sv('<path d="M12 3.5l1.8 6.7 6.7 1.8-6.7 1.8L12 20.5l-1.8-6.7L3.5 12l6.7-1.8z"/>'),
  flame: sv('<path d="M12 21c-3.6 0-6-2.5-6-5.8 0-3.5 2.6-5.2 3.4-8.7 2.3 1.4 3.2 3.4 3.2 5 1-.6 1.6-1.6 1.8-2.8 2 1.6 3.6 3.9 3.6 6.5C18 18.5 15.6 21 12 21z"/>'),
  ok: sv('<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.7"/>'),
  warn: sv('<path d="M12 3.5l9 16H3z"/><path d="M12 10v4.5M12 17v.3"/>')
};

Object.assign(I, {
  seances: sv('<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8 8.5h8M8 12h8M8 15.5h5"/>'),
  nutrition: sv('<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18"/><path d="M17 21V3c-2 1.2-3 3.6-3 6.5V13h3"/>'),
  /* 2.50 : icônes de la barre d'onglets et la pieuvre du profil */
  tjour: sv('<path d="M2.5 16.5h19"/><path d="M6.2 16.5a5.8 5.8 0 0 1 11.6 0"/><path d="M12 6.2V3.8M5.4 9.4 3.7 7.7M18.6 9.4l1.7-1.7M7.5 20h9"/>'),
  tseances: sv('<circle cx="12" cy="15" r="5.6"/><path d="M7.3 12.1C6.3 9.4 7 4.6 12 4.6s5.7 4.8 4.7 7.5"/><path d="M9.5 10.2c-.3-1.6.3-3.3 2.5-3.3s2.8 1.7 2.5 3.3"/>'),
  tecole: sv('<path d="M2.5 9.2c3.4 0 6.8-1.6 9.5-5.2 2.7 3.6 6.1 5.2 9.5 5.2"/><path d="M5.2 9.6V20M18.8 9.6V20M3.2 20h17.6M4.6 13.2h14.8M10 20v-4.2h4V20"/>'),
  tjeu: sv('<circle cx="12" cy="4.6" r="2.2"/><circle cx="5.4" cy="18.6" r="2.2"/><circle cx="18.6" cy="18.6" r="2.2"/><circle cx="12" cy="12.2" r="2.2"/><path d="M12 6.8v3.2M10.4 13.8l-3.6 3.2M13.6 13.8l3.6 3.2"/>'),
  tcorps: sv('<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4.4"/><path d="M8 10a5.6 5.6 0 0 1 8 0"/><path d="M12 12.2l1.7-2.6"/>'),
  octo: sv('<path d="M7.2 13.2C6.4 8.4 8.6 4.6 12 4.6s5.6 3.8 4.8 8.6"/><path d="M7.2 13.2c-.4 2.2-1.8 3.4-3.4 3.4M9.6 13.8c.2 2.8-.8 4.8-2.6 5.8M12 14.2v5.6M14.4 13.8c-.2 2.8.8 4.8 2.6 5.8M16.8 13.2c.4 2.2 1.8 3.4 3.4 3.4"/><circle cx="10.3" cy="10.2" r=".9" fill="currentColor" stroke="none"/><circle cx="13.7" cy="10.2" r=".9" fill="currentColor" stroke="none"/>'),
  profil: sv('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>'),
  pencil: sv('<path d="M14.5 5.5l4 4L8 20H4v-4z"/><path d="M12.5 7.5l4 4"/>'),
  trash: sv('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>'),
  up: sv('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  down: sv('<path d="M12 5v14M6 13l6 6 6-6"/>'),
  grip: sv('<path d="M5 7.5h14M5 12h14M5 16.5h14"/>', 'stroke-width="1.7"'),
  search: sv('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
  image: sv('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>'),
  swap: sv('<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'),
  bell: sv('<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.6 2H4.9z"/><path d="M10 20.5a2.1 2.1 0 0 0 4 0"/>'),
  fiche: sv('<path d="M14 3.5H7.5A1.5 1.5 0 0 0 6 5v14a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19V7.5z"/><path d="M14 3.5v4h4M9 12h6M9 15.5h4"/>'),
  cart: sv('<path d="M3.5 4.5h2.2l2 10a1.5 1.5 0 0 0 1.5 1.2h7.7a1.5 1.5 0 0 0 1.4-1.1l1.7-6.4H6.4"/><circle cx="9.6" cy="19.6" r="1.3"/><circle cx="16.6" cy="19.6" r="1.3"/>')
});

/* ============================== OUTILS ============================== */
const slug = slugify;
/* Aller à une partie de la fiche : la barre reste collée au-dessus de ce qu'on va lire */

/* ---------- Lecteur de l'extrait ----------
   Posé hors de la page (qui est redessinée à chaque action) : la lecture ne s'interrompt pas quand on change un statut. */
const I_REPLAY = sv('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>');
const I_MIR = sv('<path d="M12 3v18" stroke-dasharray="2 2.5"/><path d="M9 7 4 17h5zM15 7l5 10h-5z"/>');
const I_PIP = sv('<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor" stroke="none"/>');
const I_FPREV = sv('<path d="M15 6l-6 6 6 6"/>'), I_FNEXT = sv('<path d="M9 6l6 6-6 6"/>');
const I_FS = sv('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), I_FSX = sv('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>');
const I_LOOP = sv('<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>');
const I_ALL = sv('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 14h18"/>'), I_ADJ = sv('<path d="M6 4v16M18 4v16M6 12h12"/>');
const I_RW = sv('<path d="M11 6l-6 6 6 6M19 6l-6 6 6 6"/>'), I_FW = sv('<path d="M13 6l6 6-6 6M5 6l6 6-6 6"/>');
