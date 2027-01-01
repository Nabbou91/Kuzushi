/* Tako · pages/seances/montre.js
   Importer une séance de l'Apple Watch. */
"use strict";
/* ============================== APPLE WATCH ============================== */
function parseShortcut(txt){
  const pts = []; let kcal = null;
  String(txt || "").split(/\r?\n/).forEach(line => {
    const [a, b] = line.split(";").map(x => x && x.trim()); if (!a || b == null) return;
    if (/^kcal$/i.test(a)) { kcal = num(b); return; }
    const t = Date.parse(a.replace(" ", "T")), v = num(b);
    if (isFinite(t) && v && v > 30 && v < 240) pts.push([t, v]);
  });
  pts.sort((x, y) => x[0] - y[0]);
  if (pts.length < 5) return null;
  let i0 = pts.findIndex(p => p[1] >= 100), i1 = pts.length - 1 - [...pts].reverse().findIndex(p => p[1] >= 100);
  if (i0 < 0) { i0 = 0; i1 = pts.length - 1; }
  const L = pts.slice(i0, i1 + 1); if (L.length < 3) return null;
  const hm = hrmax(), z = [0,0,0,0,0]; let sum = 0, tw = 0, max = 0;
  for (let i = 0; i < L.length; i++) { const dt = i < L.length - 1 ? Math.min(60, (L[i+1][0] - L[i][0]) / 1000) : 5; const v = L[i][1]; sum += v*dt; tw += dt; max = Math.max(max, v); const p = v / hm; z[p < .6 ? 0 : p < .7 ? 1 : p < .8 ? 2 : p < .9 ? 3 : 4] += dt; }
  const step = Math.max(1, Math.ceil(L.length / 160)), t0 = L[0][0], hhmm = t => new Date(t).toTimeString().slice(0, 5);
  return {src:"raccourci", start:hhmm(t0), end:hhmm(L[L.length-1][0]), min:Math.round((L[L.length-1][0] - t0) / 6e4), avg:Math.round(sum/tw), max, kcal:kcal != null ? Math.round(kcal) : null, zones:z.map(s => Math.round(s/60)), pts:L.filter((_, i) => i % step === 0).map(p => [Math.round((p[0] - t0)/1000), p[1]])};
}
function hrChart(w, W){
  if (!w.pts || w.pts.length < 3) return "";
  const Hh = 120, padL = 30, padB = 18, T = w.pts[w.pts.length-1][0] || 1, hm = hrmax(), lo = 60, hi = Math.max(hm, w.max || 0) + 4;
  const x = t => padL + t / T * (W - padL - 4), y = v => 4 + (1 - (v - lo) / (hi - lo)) * (Hh - padB - 8);
  const band = (a, b, c) => `<rect x="${padL}" y="${y(hm*b).toFixed(1)}" width="${W - padL - 4}" height="${(y(hm*a) - y(hm*b)).toFixed(1)}" fill="${c}" opacity=".16"/>`;
  const ticks = [100, 140, 180].filter(v => v < hi).map(v => `<text x="${padL - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text><line x1="${padL}" x2="${W-4}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/>`).join("");
  return `<svg class="chart" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Fréquence cardiaque pendant la séance">${ticks}${band(.8,.9,"var(--yellow)")}${band(.9,1.08,"var(--red)")}<polyline points="${w.pts.map(p => x(p[0]).toFixed(1) + "," + y(p[1]).toFixed(1)).join(" ")}" fill="none" class="draw" pathLength="1" stroke="var(--red-t)" stroke-width="2" stroke-linejoin="round"/><text x="${padL}" y="${Hh-2}">${esc(w.start || "0 min")}</text><text x="${W-4}" y="${Hh-2}" text-anchor="end">${esc(w.end || mmss(T))}</text></svg>
  <div class="legend"><span><i style="--k:var(--yellow)"></i>Zone 4 (80-90 %)</span><span><i style="--k:var(--red)"></i>Zone 5 (90 % et plus)</span></div>`;
}
function watchBlock(target, w){
  /* 2.130 : tant que la montre n'a jamais servi, une ligne discrète suffit (comme « Ajouter depuis un appareil » dans Strava) */
  if (!w && !Object.values(DB.logs).some(l => l && l.watch)) return `<p class="small wt-mini"><button class="linkbtn" data-act="watch" data-target="${target}">${I.watch}Importer depuis l'Apple Watch</button></p>`;
  const W = chartW();
  const tiles = w ? [["Durée", w.min != null ? `${w.min}<small> min</small>` : null],["FC moy.", w.avg ? `${w.avg}<small> bpm</small>` : null],["FC max", w.max ? `${w.max}<small> bpm</small>` : null],["Calories", w.kcal != null ? `${w.kcal}<small> kcal</small>` : null]].filter(x => x[1]) : [];
  return `<div class="card"><div class="row" style="justify-content:space-between"><h3 class="h3">Apple Watch</h3>${w ? `<span class="small">${esc(w.start ? w.start + " → " + w.end : "")}</span>` : ""}</div>
  ${w ? `<div class="tiles" style="grid-template-columns:repeat(${tiles.length > 3 ? 2 : tiles.length},minmax(0,1fr))">${tiles.map(([a, b]) => `<div class="tile"><span>${a}</span><b>${b}</b></div>`).join("")}</div>${hrChart(w, W)}${w.zones ? `<p class="small">Minutes par zone : Z1 ${w.zones[0]} · Z2 ${w.zones[1]} · Z3 ${w.zones[2]} · Z4 ${w.zones[3]} · Z5 ${w.zones[4]}</p>` : ""}`
    : `<p class="small">Après la séance : lance ton raccourci « Tako » sur l'iPhone, puis touche ce bouton. Le réglage est dans Profil → Apple Watch.</p>`}
  <div class="row mt"><button class="btn sm sec" data-act="watch" data-target="${target}">${I.watch}${w ? "Réimporter" : "Importer la séance"}</button></div></div>`;
}
async function importWatch(target){
  let txt = null;
  try { txt = await navigator.clipboard.readText(); } catch {}
  const w = txt ? parseShortcut(txt) : null;
  if (w) return storeWatch(target, w);
  openSheet(`<h2>Coller les données</h2><p class="small">Lance le raccourci « Tako », reviens ici, appuie dans la zone puis « Coller ».</p><textarea id="wpaste" placeholder="Appuie ici, puis Coller"></textarea><div class="row mt"><button class="btn block" data-act="watch-go" data-target="${target}">Importer</button></div><p class="small" id="wmsg"></p>`);
}
function storeWatch(target, w){
  const date = target.slice(0, 10), kind = target.slice(11), s = S(kind);
  const d = getLog(date, kind) || {kind, date, ...(s?.type === "salle" ? {sets:{}, forme:"normal"} : {})};
  d.watch = w; putLog(d); closeSheet(); toast("Données de la montre importées."); render();
}

/* ce que font ses boutons */
agir({
  watch: b => importWatch(b.dataset.target),
  "watch-go": b => { const w = parseShortcut($("#wpaste")?.value); if (!w) { $("#wmsg").textContent = "Je ne reconnais pas ces données. Relance le raccourci juste après ta séance, puis colle à nouveau."; return; } storeWatch(b.dataset.target, w); }
});
