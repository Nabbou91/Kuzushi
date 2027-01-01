/* monde.js : Tako sans navigateur. Les étages du bas (noyau, données, calculs, et au besoin les services) n'ont besoin d'aucun écran : ils se
   chargent ici dans un bac à sable, dans l'ordre d'index.html, avec une horloge qu'on règle. Un calcul s'essaie donc en une seconde.
     const T = require('./monde')({jour:'2026-12-23'});
     T.run('foFiltre') une fonction de l'app ; T.run('DB') ses données ; T.quand('2026-12-24') change le jour ; T.c les noms partagés
   o.couches : ['noyau', 'donnees', 'calculs'] d'office ; o.scripts : des fichiers de plus, à la fin */
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '..') + '/';
module.exports = (o = {}) => {
  let now = null; class Horloge extends Date { constructor(...a){ if (a.length) super(...a); else super(now ?? Date.now()); } static now(){ return now ?? Date.now(); } }
  const rien = () => null, el = () => ({style:{setProperty:rien}, classList:{add:rien, remove:rien, toggle:rien, contains:() => false}, dataset:{}, append:rien, remove:rien, addEventListener:rien, setAttribute:rien, querySelector:rien, querySelectorAll:() => []}), mem = {};
  const w = {console, TextEncoder, TextDecoder, btoa, atob, URL, Blob, crypto:globalThis.crypto, AbortController, Math, Date:Horloge, JSON, Intl, performance, setTimeout:rien, clearTimeout:rien, setInterval:rien, clearInterval:rien, navigator:{}, location:{hash:"", pathname:"/", search:""}, innerWidth:390, innerHeight:844, screen:{width:390, height:844},
    localStorage:{getItem:k => mem[k] ?? null, setItem:(k, v) => { mem[k] = String(v); }, removeItem:k => { delete mem[k]; }}, matchMedia:() => ({matches:false, addEventListener:rien}), addEventListener:rien, requestAnimationFrame:rien, ...(o.plus || {})};
  w.document = {...el(), documentElement:el(), body:null, getElementById:rien, createElement:el, hidden:false}; w.window = w; w.self = w; w.globalThis = w; const c = vm.createContext(w);
  /* « const » et « let » d'un script restent visibles des suivants, comme dans la page */
  const charge = f => vm.runInContext(fs.readFileSync(f.startsWith('/') ? f : R + f, 'utf8'), c, {filename:f});
  const quand = (d, h = 18) => { const [y, m, j] = d.split('-').map(Number); now = +new Date(y, m - 1, j, h); }; if (o.jour) quand(o.jour);
  const C = new Set(o.couches || ['noyau', 'donnees', 'calculs']);
  [...fs.readFileSync(R + 'index.html', 'utf8').matchAll(/<script src="(app\/([\w-]+)\/[\w./-]+\.js)/g)].filter(m => C.has(m[2])).map(m => m[1]).concat(o.scripts || []).forEach(charge);
  return {run:s => vm.runInContext(s, c), charge, c, quand};
};
