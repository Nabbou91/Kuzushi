/* monde.js : Tako sans navigateur. Charge les couches qui n'ont besoin d'aucun écran (noyau, données, calculs, dans l'ordre d'index.html) dans un
   bac à sable, avec une horloge qu'on règle.
   const T = require('./monde')(); T.run('foFiltre') donne une fonction de l'app ; T.run('DB') ses données ; T.quand('2026-12-23') change le jour. */
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '../..') + '/';
module.exports = (o = {}) => {
  let now = null; class Horloge extends Date { constructor(...a){ if (a.length) super(...a); else super(now ?? Date.now()); } static now(){ return now ?? Date.now(); } }
  const rien = () => null, el = () => ({style:{setProperty:rien}, classList:{add:rien, remove:rien, toggle:rien, contains:() => false}, dataset:{}, append:rien, remove:rien, addEventListener:rien, setAttribute:rien, querySelector:rien, querySelectorAll:() => []}), mem = {};
  const w = {console, TextEncoder, TextDecoder, btoa, atob, URL, crypto:globalThis.crypto, AbortController, Math, Date:Horloge, JSON, Intl, performance, setTimeout:rien, clearTimeout:rien, setInterval:rien, clearInterval:rien, navigator:{}, location:{hash:"", pathname:"/", search:""}, innerWidth:390, innerHeight:844, screen:{width:390, height:844},
    localStorage:{getItem:k => mem[k] ?? null, setItem:(k, v) => { mem[k] = String(v); }, removeItem:k => { delete mem[k]; }}, matchMedia:() => ({matches:false, addEventListener:rien}), addEventListener:rien, requestAnimationFrame:rien};
  w.document = {...el(), documentElement:el(), body:null, getElementById:rien, createElement:el, hidden:false}; w.window = w; w.self = w; w.globalThis = w; const c = vm.createContext(w);
  /* « const » et « let » d'un script restent visibles des suivants, comme dans la page */
  const charge = f => vm.runInContext(fs.readFileSync(f.startsWith('/') ? f : R + f, 'utf8'), c, {filename:f});
  const quand = (d, h = 18) => { const [y, m, j] = d.split('-').map(Number); now = +new Date(y, m - 1, j, h); }; if (o.jour) quand(o.jour);
  [...fs.readFileSync(R + 'index.html', 'utf8').matchAll(/<script src="(app\/(?:noyau|donnees|calculs)\/[\w-]+\.js)/g)].map(m => m[1]).concat(o.scripts || []).forEach(charge);
  return {run:s => vm.runInContext(s, c), charge, c, quand};
};
