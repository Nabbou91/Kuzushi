/* Tako · services/partage.js
   Une séance dans un lien. */
"use strict";
const packEx = e => { const o = {n:e.n, t:e.t, load:e.load, s:e.s, r:e.r, rir:e.rir, rest:e.rest, step:e.step}; if (e.bar) o.bar = true; if (e.u) o.u = e.u; if (e.ss) o.ss = e.ss; if (!catEx(e.k) && e.cue) o.cue = e.cue.slice(0, 240); return o; };
function shareUrl(list){ const data = {kuzushi:"partage", seances:list.map(s => ({name:s.name, ex:s.ex.map(packEx)}))}; return location.origin + location.pathname + "#k=" + b64e(JSON.stringify(data)); }
function readShare(){ const m = /#k=([\w-]+)/.exec(location.hash); if (!m) return null; try { const o = JSON.parse(b64d(m[1])); return o && Array.isArray(o.seances) ? o : null; } catch { return null; } }
