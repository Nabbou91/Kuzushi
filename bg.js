/* Tako · la tour Yagura (peinture) et les fonds d'écran animés.
   La tour est dessinée sur canvas ; les fonds sont calculés par la puce graphique (WebGL). */
"use strict";
const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a);
const lin = (ctx, x0, y0, x1, y1, st) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const rad = (ctx, x, y, r, st) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
function ridge(ctx, W, H, y, amp, f, ph, col, rough = .35){ ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) { const u = x / W; ctx.lineTo(x, H * y - amp * (Math.sin(u * f + ph) * .6 + Math.sin(u * f * 2.3 + ph * 1.7) * rough + Math.sin(u * f * 5.1 + ph * .3) * rough * .4)); } ctx.lineTo(W, H); ctx.fill(); }
function glow(ctx, x, y, r, rgb, a){ ctx.fillStyle = rad(ctx, x, y, r, [[0, `rgba(${rgb},${a})`], [.35, `rgba(${rgb},${a * .45})`], [1, `rgba(${rgb},0)`]]); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function tree(ctx, x, y, h, col, lean = 0){ ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = "round"; const br = (x0, y0, len, a, w, d) => { const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); if (d > 0) { br(x1, y1, len * .72, a - .42 + lean * .1, w * .66, d - 1); br(x1, y1, len * .68, a + .38 + lean * .1, w * .62, d - 1); } else { ctx.beginPath(); ctx.arc(x1, y1, len * .9, 0, TAU); ctx.fill(); } }; br(x, y, h * .32, -Math.PI / 2 + lean, h * .05, 5); }
const wind = (t, x) => Math.sin(t * .9 + x * 2.2) * .6 + Math.sin(t * .37 + x * .7) * .4 + Math.max(0, Math.sin(t * .23)) * Math.sin(t * 2.1 + x * 5) * .5;

/* ---- outils des scènes Légendes ---- */
function grain(c, W, H, n, rgb, a){ for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${rgb},${R(0, a)})`; c.fillRect(R(0, W), R(0, H), R(.6, 1.6), R(.6, 1.6)); } }
function cloud(c, x, y, w, h, rgb, a){ for (let i = 0; i < 9; i++) { const u = i / 8, bx = x + (u - .5) * w, by = y - Math.sin(u * Math.PI) * h * .55 + R(-h, h) * .12, r = h * (.55 + Math.sin(u * Math.PI) * .75) * R(.85, 1.15) * 1.6; c.fillStyle = rad(c, bx, by, r, [[0, `rgba(${rgb},${a})`], [.55, `rgba(${rgb},${a * .55})`], [1, `rgba(${rgb},0)`]]); c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill(); } }
/* Bande de nuages bouclable (deux écrans de large), dessinée une fois. */
function strip(s, k, h, rgb, a, n){ const W = s.W; return s.spr(k, W * 2, h, (x, w, hh) => { for (let i = 0; i < n * 2; i++) { const cx = (i + R(-.3, .3)) / (n * 2) * w, cw = R(.16, .3) * W, cy = hh * R(.52, .64); [cx, cx - w, cx + w].forEach(px => cloud(x, px, cy, cw, hh * .17, rgb, a * .8)); } }); }
function drift(c, sp, x, y, W, h){ const o = ((x % (W * 2)) + W * 2) % (W * 2); c.drawImage(sp, -o, y, W * 2, h); c.drawImage(sp, W * 2 - o, y, W * 2, h); }
function pine(c, x, y, h, col, snow){ c.fillStyle = col; c.fillRect(x - h * .025, y - h * .1, h * .05, h * .1);
  for (let k = 0; k < 4; k++) { const by = y - h * (.08 + k * .2), ty = by - h * .36, hw = h * .21 * (1 - k * .2); c.fillStyle = col; c.beginPath(); c.moveTo(x, ty); c.lineTo(x - hw, by); c.quadraticCurveTo(x, by - h * .04, x + hw, by); c.fill();
    if (snow) { c.fillStyle = snow; c.beginPath(); c.moveTo(x, ty); c.lineTo(x - hw * .7, by - h * .1); c.quadraticCurveTo(x - hw * .2, by - h * .16, x + hw * .1, by - h * .11); c.quadraticCurveTo(x + hw * .4, by - h * .07, x + hw * .75, by - h * .09); c.fill(); } } }
function peak(c, x, top, w, base, col){ const h = base - top, L = [], Rt = [], Rg = [], j = () => R(-1, 1) * .025;
  for (let i = 0; i <= 10; i++) { const u = i / 10; L.push([x - u * w / 2 + j() * w, top + u * h + j() * h]); Rt.push([x + u * w / 2 + j() * w, top + u * h + j() * h]); Rg.push([x + u * w * .1 + Math.sin(u * 11) * w * .02, top + u * h]); }
  L[0] = Rt[0] = Rg[0] = [x, top];
  const path = pts => { c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); }, full = [...L, ...[...Rt].reverse()], lit = [...Rg, ...[...Rt].reverse()];
  c.fillStyle = col.sh; path(full); c.fill(); c.fillStyle = col.lt; path(lit); c.fill();
  const sn = [[x - w, top - 5], [x + w, top - 5]]; for (let i = 0; i <= 16; i++) { const u = 1 - i / 16; sn.push([x - w / 2 + u * w, top + h * (.3 + .08 * Math.sin(i * 2.7)) + (i % 2 ? h * R(.06, .14) : 0)]); }
  c.save(); path(full); c.clip(); c.fillStyle = col.ssh; path(sn); c.fill(); path(lit); c.clip(); c.fillStyle = col.slt; path(sn); c.fill(); c.restore(); }


/* Chaque scène : tone (couleur du texte du haut), top (couleur de la barre d'état), init(s) crée l'état, draw(s, t, dt). */
/* Yagura : la tour de guet d'un château japonais, la nuit, au bord des douves. Peinture réaliste : socle de pierres taillées une à une,
   murs blancs et bardage noir, toits de tuiles à coins relevés, lune et reflets dans l'eau. Unités locales : 0 = pied du socle, la tour monte en y négatif. */
/* Hauteur du soleil (degrés) à Paris, pour que la tour suive l'heure réelle : nuit, aube, jour, soir. */
function sunAlt(d = new Date(), lat = 48.85, lon = 2.35){
  const r = Math.PI / 180, N = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (N - 1 + (d.getUTCHours() - 12) / 24);
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const dc = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const ha = ((d.getUTCHours() * 60 + d.getUTCMinutes() + eq + 4 * lon) / 4 - 180) * r;
  return Math.asin(Math.sin(lat * r) * Math.sin(dc) + Math.cos(lat * r) * Math.cos(dc) * Math.cos(ha)) / r;
}
const YPAL = {
  nuit:{sky:[[0, "#050914"], [.35, "#0c1730"], [.7, "#1a2c4d"], [1, "#2b4266"]], milky:1, stars:1, body:"lune", cl:"95,115,160", cla:.12, cl2:"205,215,240", cl2a:.09, pk:{sh:"#26324d", lt:"#344360", ssh:"#5f6d8c", slt:"#aab6cc"}, pka:.55, haze:["rgba(43,66,102,0)", "rgba(60,82,120,.85)"], ridge:"#18263d", hill:"#101a2c", pine:"#0c1424", hg:"70,92,130", water:[[0, "#162640"], [.5, "#0b1424"], [1, "#060b15"]],
    strip:"170,185,220", mist:"150,170,210", mist2:"160,180,215", path:"230,235,250", rv:"rgba(8,16,32,.5)", rb:"6,12,24", sil:"#03050a", sil2:"#04060c", hl:"rgba(110,128,170,.35)", tint:null, top:"#060a15", vig:.55, tw:1, lamp:1, beam:1, ff:1, lan:1},
  or:{sky:[[0, "#1a2350"], [.4, "#4b3f72"], [.72, "#c56a5c"], [.9, "#f0995e"], [1, "#f8c27a"]], milky:0, stars:.2, body:"bas", cl:"120,80,110", cla:.28, cl2:"255,185,150", cl2a:.2, pk:{sh:"#463a5c", lt:"#6a5274", ssh:"#a07890", slt:"#f2c0a8"}, pka:.72, haze:["rgba(240,150,110,0)", "rgba(235,150,120,.7)"], ridge:"#3a2c48", hill:"#251c34", pine:"#1a1426", hg:"250,170,120", water:[[0, "#8a5a6a"], [.5, "#3a2a40"], [1, "#140e1c"]],
    strip:"255,190,170", mist:"240,185,175", mist2:"235,175,170", path:"255,185,115", rv:"rgba(40,18,40,.35)", rb:"20,10,24", sil:"#0c0710", sil2:"#0e0912", hl:"rgba(255,170,130,.35)", tint:"rgba(255,140,90,.16)", top:"#1a2350", vig:.5, tw:.2, lamp:.85, beam:.3, ff:.3, lan:1},
  jour:{sky:[[0, "#2f6db5"], [.45, "#5f9ad6"], [.8, "#a9cdeb"], [1, "#d8e9f4"]], milky:0, stars:0, body:"soleil", cl:"255,255,255", cla:.45, cl2:"255,255,255", cl2a:.3, pk:{sh:"#5d7598", lt:"#7f97b8", ssh:"#b9c8dc", slt:"#ffffff"}, pka:.75, haze:["rgba(200,220,240,0)", "rgba(205,222,238,.8)"], ridge:"#4d6a6e", hill:"#2f4a40", pine:"#22382e", hg:"220,235,245", water:[[0, "#7ea6c6"], [.5, "#3d6688"], [1, "#1d3550"]],
    strip:"255,255,255", mist:"235,242,250", mist2:"235,242,250", path:"255,255,255", rv:"rgba(20,55,90,.28)", rb:"15,35,60", sil:"#0f1a14", sil2:"#111c16", hl:"rgba(220,235,225,.3)", tint:"rgba(255,248,230,.06)", top:"#2f6db5", vig:.3, tw:0, lamp:0, beam:0, ff:0, lan:0}
};
const YAGURA = {
 yagura:{n:"Yagura, la tour de guet", cat:"Japon", tone:"dark", top:"#060a15",
  /* l'heure réelle choisit la lumière ; BGX.yph force une phase (aperçus, tests) */
  phase(){ if (typeof BGX !== "undefined" && BGX.yph) return BGX.yph; const e = sunAlt(); return e < -9 ? "nuit" : e < 8 ? (new Date().getHours() < 12 ? "aube" : "soir") : "jour"; },
  pal(ph = this.phase()){ return YPAL[ph === "aube" || ph === "soir" ? "or" : ph]; },
  dyn(){ return {tone:"dark", top:this.pal().top}; },
  geo(W, H){ const tall = H / W > 1.3, k = Math.min(H * (tall ? .32 : .56) / 380, W * .64 / 270), gx = W * (tall ? .57 : .5), wy = H * (tall ? .46 : .8); return {k, gx, wy, tall, P:(x, y) => [gx + x * k, wy + y * k], mx:W * (tall ? .8 : .16), my:H * (tall ? .145 : .2), mr:Math.min(W * .075, 30)}; },
  sun(W, H){ const {mx, my, wy, tall} = this.geo(W, H); return (this._p || this.pal()).body === "bas" ? [mx * .97, wy - H * (tall ? .185 : .3)] : [mx, my]; },
  init(s){ s.st = Array.from({length:140}, () => ({x:R(0, 1), y:Math.pow(Math.random(), 1.4) * .42, r:R(.3, 1.15), p:R(0, TAU), f:R(.4, 1.8)}));
    s.lan = Array.from({length:6}, (_, i) => ({x:R(-.1, 1.1), z:R(.15, 1), v:R(.004, .012) * (i % 2 ? 1 : -1), p:R(0, TAU)})).sort((a, b) => a.z - b.z);
    s.ff = Array.from({length:14}, () => ({x:R(0, 1), y:R(.62, .97), p:R(0, TAU), f:R(.25, .6)}));
    s.reed = Array.from({length:46}, (_, i) => { const L = i < 20; return {x:L ? R(-.02, .26) : R(.78, 1.02), h:R(.07, .2), w:R(1, 2.4), p:R(0, TAU), seed:Math.random() < .35, lean:R(-.25, .25)}; }); },
  /* ---- ciel, montagnes, colline boisée, eau de fond ---- */
  sky(c, W, H){ const Y = YAGURA.yagura, Q = Y._p || Y.pal(), {wy, mx, my, mr} = Y.geo(W, H);
    c.fillStyle = lin(c, 0, 0, 0, wy, Q.sky); c.fillRect(0, 0, W, wy);
    if (Q.milky) { c.save(); c.translate(W * .1, H * .02); c.rotate(.62); c.fillStyle = lin(c, 0, -H * .06, 0, H * .06, [[0, "rgba(150,170,220,0)"], [.5, "rgba(150,170,220,.07)"], [1, "rgba(150,170,220,0)"]]); c.fillRect(-W, -H * .06, W * 3, H * .12);
    for (let i = 0; i < 700; i++) { const u = R(-.3, 1.4) * W, v = (Math.random() + Math.random() + Math.random() - 1.5) * H * .05; c.fillStyle = `rgba(225,232,255,${R(.04, .3)})`; c.fillRect(u, v, R(.4, 1.1), R(.4, 1.1)); } c.restore(); }
    for (let i = 0; i < 160 * Q.stars; i++) { c.fillStyle = `rgba(255,255,255,${R(.05, .35)})`; c.beginPath(); c.arc(R(0, W), Math.pow(Math.random(), 1.3) * wy * .8, R(.2, .75), 0, TAU); c.fill(); }
    if (Q.body === "lune") { glow(c, mx, my, mr * 9, "150,175,230", .16); glow(c, mx, my, mr * 3.2, "225,232,250", .32);
      c.strokeStyle = "rgba(200,215,245,.025)"; c.lineWidth = mr * .5; c.beginPath(); c.arc(mx, my, mr * 6.2, 0, TAU); c.stroke();
      c.fillStyle = rad(c, mx - mr * .3, my - mr * .3, mr * 1.3, [[0, "#fffdf4"], [.7, "#eee9da"], [1, "#d8d6cf"]]); c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
      [[-.3, -.15, .3], [.2, .28, .22], [.32, -.32, .14], [-.12, .4, .12], [-.45, .2, .1]].forEach(([dx, dy, q]) => { c.fillStyle = "rgba(150,150,140,.22)"; c.beginPath(); c.arc(mx + dx * mr, my + dy * mr, mr * q, 0, TAU); c.fill(); }); }
    else { const [sx, sy] = Y.sun(W, H), lo = Q.body === "bas";
      glow(c, sx, sy, mr * (lo ? 16 : 12), lo ? "255,150,80" : "255,246,215", lo ? .5 : .45); glow(c, sx, sy, mr * 4, lo ? "255,200,130" : "255,255,240", lo ? .7 : .8);
      c.fillStyle = rad(c, sx, sy, mr * .9, lo ? [[0, "#fff3d0"], [.8, "#ffd08a"], [1, "#ffb066"]] : [[0, "#ffffff"], [.8, "#fffbea"], [1, "#fff2c8"]]); c.beginPath(); c.arc(sx, sy, mr * .85, 0, TAU); c.fill(); }
    for (let i = 0; i < 5; i++) cloud(c, R(-.1, 1.1) * W, H * R(.26, .38), R(.2, .4) * W, H * .02, Q.cl, Q.cla);
    for (let i = 0; i < 4; i++) { const x = mx + R(-.4, .3) * W; cloud(c, x, my + mr * R(1.6, 2.6), R(.25, .4) * W, H * .015, Q.cl2, Q.cl2a); }
    const pk = Q.pk;
    c.globalAlpha = Q.pka; peak(c, W * .16, wy - H * .27, W * .72, wy - H * .05, pk); peak(c, W * .62, wy - H * .21, W * .6, wy - H * .05, pk); peak(c, W * 1.02, wy - H * .25, W * .7, wy - H * .05, pk); c.globalAlpha = 1;
    c.fillStyle = lin(c, 0, wy - H * .2, 0, wy - H * .04, [[0, Q.haze[0]], [1, Q.haze[1]]]); c.fillRect(0, wy - H * .2, W, H * .16);
    ridge(c, W, H, (wy - H * .055) / H, H * .03, 3.2, .7, Q.ridge, .5);
    c.fillStyle = Q.hill; c.beginPath(); c.moveTo(0, wy); for (let x = 0; x <= W + 4; x += 4) { const u = x / W, base = wy - H * (.028 + .02 * Math.sin(u * 5 + 1) + .012 * Math.sin(u * 13)); c.lineTo(x, base - (Math.sin(x * .9) * .5 + .5) * H * .006 - (Math.random() < .25 ? R(2, 6) : 0)); } c.lineTo(W, wy); c.fill();
    for (let i = 0; i < 26; i++) { const x = R(0, W), b = wy - H * (.03 + .02 * Math.sin(x / W * 5 + 1)); pine(c, x, b + 3, R(.025, .05) * H, Q.pine); }
    c.fillStyle = lin(c, 0, wy - H * .03, 0, wy, [[0, `rgba(${Q.hg},0)`], [1, `rgba(${Q.hg},.35)`]]); c.fillRect(0, wy - H * .03, W, H * .03);
    c.fillStyle = lin(c, 0, wy, 0, H, Q.water); c.fillRect(0, wy, W, H - wy);
    grain(c, W, H, 1800, "255,255,255", .025); },
  /* ---- la tour ---- */
  tower(c, W, H){ const Y = YAGURA.yagura, {k, gx, wy} = Y.geo(W, H);
    c.save(); c.translate(gx, wy); c.scale(k, k);
    const shade = (x0, x1, a, b, cc) => lin(c, x0, 0, x1, 0, [[0, a], [.45, b], [1, cc]]);
    /* socle : pierres taillées, pente en éventail */
    const B = new Path2D("M-138 0 C -118 -30 -104 -62 -98 -96 L98 -96 C 104 -62 118 -30 138 0 Z");
    c.fillStyle = "#1c2029"; c.fill(B); c.save(); c.clip(B);
    for (let y = 0; y > -100; ) { const rh = R(9, 14), hw = 138 - (138 - 98) * Math.pow(-y / 96, .75); let x = -hw - R(0, 20);
      while (x < hw) { const sw = R(14, 30), j = () => R(-1.3, 1.3), g = R(0, 1), col = `rgb(${58 + g * 28 | 0},${64 + g * 28 | 0},${78 + g * 30 | 0})`;
        c.fillStyle = col; c.beginPath(); c.moveTo(x + 1.2 + j(), y - 1 + j() * .4); c.lineTo(x + sw - 1.2 + j(), y - 1 + j() * .4); c.lineTo(x + sw - 1.2 + j(), y - rh + 1 + j() * .4); c.lineTo(x + 1.2 + j(), y - rh + 1 + j() * .4); c.closePath(); c.fill();
        c.strokeStyle = "rgba(210,222,245,.22)"; c.lineWidth = .9; c.beginPath(); c.moveTo(x + 1.5, y - 1.5); c.lineTo(x + 1.5, y - rh + 1.5); c.lineTo(x + sw - 2, y - rh + 1.5); c.stroke();
        c.strokeStyle = "rgba(0,0,0,.45)"; c.beginPath(); c.moveTo(x + sw - 1.5, y - rh + 2); c.lineTo(x + sw - 1.5, y - 1.5); c.lineTo(x + 2, y - 1.5); c.stroke();
        if (Math.random() < .12) { c.fillStyle = `rgba(60,85,60,${R(.15, .35)})`; c.beginPath(); c.ellipse(x + sw * R(.3, .7), y - rh * R(.2, .5), sw * .3, rh * .25, 0, 0, TAU); c.fill(); }
        x += sw; }
      y -= rh; }
    c.fillStyle = shade(-138, 138, "rgba(190,205,240,.16)", "rgba(0,0,0,0)", "rgba(0,0,8,.5)"); c.fillRect(-140, -100, 280, 100);
    c.fillStyle = lin(c, 0, -30, 0, 0, [[0, "rgba(0,0,0,0)"], [1, "rgba(5,10,20,.55)"]]); c.fillRect(-140, -30, 280, 30); c.restore();
    c.strokeStyle = "rgba(200,215,245,.35)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-138, 0); c.bezierCurveTo(-118, -30, -104, -62, -98, -96); c.stroke();
    /* un étage : enduit blanc, bardage noir en bas, fenêtres à barreaux */
    const tier = (hw, yb, yt, wins, board) => { const h = yb - yt;
      c.fillStyle = shade(-hw, hw, "#dde2ec", "#b3bbcb", "#6f788e"); c.fillRect(-hw, yt, hw * 2, h);
      const by = yb - h * board; c.fillStyle = shade(-hw, hw, "#2a2e38", "#191b22", "#0e1015"); c.fillRect(-hw, by, hw * 2, yb - by);
      c.strokeStyle = "rgba(255,255,255,.05)"; c.lineWidth = .8; for (let x = -hw + 4; x < hw; x += 4.5) { c.beginPath(); c.moveTo(x, by); c.lineTo(x, yb); c.stroke(); }
      c.strokeStyle = "rgba(0,0,0,.5)"; c.lineWidth = 1.6; for (let y = by + 9; y < yb; y += 11) { c.beginPath(); c.moveTo(-hw, y); c.lineTo(hw, y); c.stroke(); }
      c.fillStyle = "#3a3f4b"; c.fillRect(-hw, by - 1.5, hw * 2, 2.5);
      wins.forEach(([x, w, y0, wh]) => { c.fillStyle = "#1a1410"; c.fillRect(x - w / 2 - 2, y0 - 2, w + 4, wh + 4); c.fillStyle = (Y._p || Y.pal()).lamp ? rad(c, x, y0 + wh / 2, w, [[0, "#ffe2a6"], [.6, "#f2a654"], [1, "#b8621f"]]) : lin(c, 0, y0, 0, y0 + wh, [[0, "#4a4f5a"], [1, "#22252c"]]); c.fillRect(x - w / 2, y0, w, wh);
        c.strokeStyle = "#3b2414"; c.lineWidth = 1.3; for (let xx = x - w / 2 + 3; xx < x + w / 2 - 1; xx += 3.2) { c.beginPath(); c.moveTo(xx, y0); c.lineTo(xx, y0 + wh); c.stroke(); } });
      c.fillStyle = lin(c, 0, yt, 0, yt + 16, [[0, "rgba(5,8,16,.75)"], [1, "rgba(5,8,16,0)"]]); c.fillRect(-hw, yt, hw * 2, 16); };
    /* un toit : tuiles, coins relevés, rive de tuiles rondes */
    const roof = (hw, ye, up, ht, yt) => { const p = new Path2D(`M${-hw} ${ye - up} C ${-hw * .86} ${ye + 2} ${-hw * .6} ${ye + 3} 0 ${ye + 3} C ${hw * .6} ${ye + 3} ${hw * .86} ${ye + 2} ${hw} ${ye - up} C ${hw * .8} ${ye - up - 4} ${ht * 1.25} ${yt + 6} ${ht} ${yt} L${-ht} ${yt} C ${-ht * 1.25} ${yt + 6} ${-hw * .8} ${ye - up - 4} ${-hw} ${ye - up} Z`);
      c.fillStyle = shade(-hw, hw, "#3a4459", "#222a3a", "#121722"); c.fill(p); c.save(); c.clip(p);
      for (let x = -hw; x < hw; x += 3.4) { const lit = .5 - x / hw * .35; c.strokeStyle = `rgba(170,188,225,${.1 + .18 * Math.max(0, lit)})`; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x * ht / hw, yt); c.lineTo(x, ye + 4); c.stroke(); c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = .8; c.beginPath(); c.moveTo(x * ht / hw + 1.7, yt); c.lineTo(x + 1.7, ye + 4); c.stroke(); }
      c.fillStyle = lin(c, 0, yt, 0, ye, [[0, "rgba(150,170,215,.12)"], [1, "rgba(0,0,0,.2)"]]); c.fillRect(-hw, yt, hw * 2, ye - yt + 4); c.restore();
      c.strokeStyle = "#0b0e15"; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-hw, ye - up); c.bezierCurveTo(-hw * .86, ye + 2, -hw * .6, ye + 3, 0, ye + 3); c.bezierCurveTo(hw * .6, ye + 3, hw * .86, ye + 2, hw, ye - up); c.stroke();
      for (let x = -hw * .92; x < hw * .92; x += 4) { const u = Math.abs(x) / hw, yy = ye + 3 - (u > .6 ? (u - .6) / .4 : 0) ** 2 * (up + 3) + 1.4; c.fillStyle = x < 0 ? "rgba(185,198,228,.55)" : "rgba(120,132,160,.35)"; c.beginPath(); c.arc(x, yy, 1.3, 0, TAU); c.fill(); }
      c.strokeStyle = "rgba(205,218,245,.55)"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-hw, ye - up); c.bezierCurveTo(-hw * .8, ye - up - 4, -ht * 1.25, yt + 6, -ht, yt); c.stroke();
      c.strokeStyle = "rgba(120,135,170,.3)"; c.beginPath(); c.moveTo(hw, ye - up); c.bezierCurveTo(hw * .8, ye - up - 4, ht * 1.25, yt + 6, ht, yt); c.stroke();
      c.fillStyle = "#c9a45c"; [-1, 1].forEach(sx => { c.beginPath(); c.arc(sx * hw, ye - up - 1, 1.8, 0, TAU); c.fill(); }); };
    const gable = (cx, yb, hw, h) => { c.fillStyle = shade(cx - hw, cx + hw, "#dfe4ee", "#b7bfce", "#8a93a8"); c.beginPath(); c.moveTo(cx - hw * .82, yb); c.lineTo(cx, yb - h * .86); c.lineTo(cx + hw * .82, yb); c.fill();
      c.strokeStyle = "rgba(30,34,44,.55)"; c.lineWidth = .8; for (let y = yb - 4; y > yb - h * .8; y -= 4) { const w = (y - (yb - h * .86)) / (h * .86) * hw * .82; c.beginPath(); c.moveTo(cx - w, y); c.lineTo(cx + w, y); c.stroke(); }
      c.strokeStyle = "#0d1118"; c.lineWidth = 4.2; c.lineCap = "round"; c.beginPath(); c.moveTo(cx - hw - 3, yb + 1); c.quadraticCurveTo(cx - hw * .4, yb - h * .5, cx, yb - h); c.quadraticCurveTo(cx + hw * .4, yb - h * .5, cx + hw + 3, yb + 1); c.stroke();
      c.strokeStyle = "rgba(200,214,245,.45)"; c.lineWidth = 1.1; c.beginPath(); c.moveTo(cx - hw - 3, yb - 1); c.quadraticCurveTo(cx - hw * .4, yb - h * .52, cx, yb - h - 1.5); c.stroke();
      c.fillStyle = "#c9a45c"; c.beginPath(); c.moveTo(cx - 4, yb - h + 3); c.quadraticCurveTo(cx, yb - h + 10, cx + 4, yb - h + 3); c.quadraticCurveTo(cx, yb - h + 6, cx - 4, yb - h + 3); c.fill(); };
    tier(92, -96, -166, [[-52, 18, -152, 16], [0, 18, -152, 16], [52, 18, -152, 16]], .42);
    roof(124, -163, 10, 70, -192);
    tier(66, -188, -242, [[-38, 14, -236, 14], [38, 14, -236, 14]], .3);
    gable(0, -184, 34, 30);
    roof(94, -238, 9, 50, -264);
    tier(46, -260, -306, [[-22, 15, -300, 17], [0, 15, -300, 17], [22, 15, -300, 17]], .2);
    c.strokeStyle = "#151820"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-50, -270); c.lineTo(50, -270); c.stroke(); for (let x = -48; x <= 48; x += 6) { c.beginPath(); c.moveTo(x, -270); c.lineTo(x, -262); c.stroke(); }
    roof(72, -303, 11, 42, -330);
    c.fillStyle = shade(-30, 30, "#e1e6ef", "#b9c1d0", "#8a93a8"); c.beginPath(); c.moveTo(-30, -330); c.lineTo(0, -355); c.lineTo(30, -330); c.fill();
    c.strokeStyle = "rgba(50,40,30,.6)"; c.lineWidth = .9; for (let x = -24; x <= 24; x += 4) { c.beginPath(); c.moveTo(x, -330); c.lineTo(x, -330 - (30 - Math.abs(x)) * .8); c.stroke(); }
    c.strokeStyle = "#0d1118"; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-36, -328); c.quadraticCurveTo(-14, -342, 0, -357); c.quadraticCurveTo(14, -342, 36, -328); c.stroke();
    c.fillStyle = "#151a25"; c.fillRect(-34, -362, 68, 6); c.fillStyle = "rgba(190,205,240,.45)"; c.fillRect(-34, -362, 68, 1.2);
    [-1, 1].forEach(sx => { c.save(); c.translate(sx * 33, -362); c.scale(sx, 1); c.fillStyle = lin(c, 0, -20, 0, 0, [[0, "#f3d98e"], [.5, "#c99a45"], [1, "#7a5a26"]]); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-2, -8, 1, -14, 6, -19); c.bezierCurveTo(2, -16, 3, -13, 7, -12); c.bezierCurveTo(4, -9, 3, -5, 5, 0); c.closePath(); c.fill(); c.restore(); });
    c.fillStyle = "#c9a45c"; c.fillRect(-2, -369, 4, 7);
    [[-150, 6, 10], [-128, 4, 7], [140, 5, 9], [158, 3, 6]].forEach(([x, w, h]) => { c.fillStyle = "#151a24"; c.beginPath(); c.ellipse(x, 0, w * 2.4, h * .7, 0, Math.PI, TAU); c.fill(); c.fillStyle = "rgba(180,195,230,.25)"; c.beginPath(); c.ellipse(x - w, -h * .45, w, 1, 0, 0, TAU); c.fill(); });
    c.restore();
    const Q = Y._p || Y.pal(); if (Q.tint) { c.save(); c.globalCompositeOperation = "source-atop"; c.fillStyle = Q.body === "bas" ? lin(c, gx - 140 * k, 0, gx + 140 * k, 0, [[0, "rgba(255,140,90,.04)"], [1, Q.tint]]) : Q.tint; c.fillRect(0, 0, W, H); c.restore(); } },
  /* reflet : le ciel et la tour retournés sous la ligne d'eau, assombris */
  refl(c, W, H){ const Y = YAGURA.yagura, {wy} = Y.geo(W, H), s = Y._s;
    c.save(); c.translate(0, wy); c.scale(1, -1); c.drawImage(s.layer("ysky", Y.sky), 0, 0, W, H); c.drawImage(s.layer("ytower", Y.tower), 0, 0, W, H); c.restore();
    const Q = Y._p || Y.pal(); c.fillStyle = Q.rv; c.fillRect(0, 0, W, H); c.fillStyle = lin(c, 0, 0, 0, H - wy, [[0, `rgba(${Q.rb},0)`], [1, `rgba(${Q.rb},.85)`]]); c.fillRect(0, 0, W, H - wy); },
  pineSpr(c, w, h){ c.lineCap = "round"; c.lineJoin = "round";
    const Q = YAGURA.yagura._p || YAGURA.yagura.pal(), limb = (pts, wd) => { c.strokeStyle = Q.sil2; c.lineWidth = wd; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)); c.stroke(); };
    limb([[-.05, .08], [.12, .16], [.26, .13], [.42, .22], [.58, .2]], h * .06); c.strokeStyle = Q.hl; c.lineWidth = 1.2; c.beginPath(); [[-.05, .055], [.12, .135], [.26, .105], [.42, .195]].forEach(([x, y], i) => i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)); c.stroke(); limb([[.26, .13], [.34, .05], [.46, .02]], h * .04); limb([[.42, .22], [.5, .36], [.62, .4]], h * .035); limb([[.12, .16], [.16, .3], [.27, .4]], h * .04);
    const pad = (x, y, r) => { x *= w; y *= h; r *= h;
      c.fillStyle = Q.sil2; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(x + R(-.55, .55) * r, y + R(-.05, .12) * r, r * R(.45, .75), r * R(.2, .3), R(-.15, .15), 0, TAU); c.fill(); }
      for (let i = 0; i < 260; i++) { const dx = R(-1, 1), top = Math.random() < .72, px = x + dx * r * .95, py = y + (top ? -1 : .6) * Math.sqrt(1 - dx * dx) * r * .26 * R(.5, 1), a = (top ? -Math.PI / 2 : Math.PI / 2) + dx * .9 + R(-.45, .45), l = r * R(.12, .32) * (top ? 1 : .6);
        c.strokeStyle = top && dx < .1 && Math.random() < .3 ? Q.hl : Q.sil2; c.lineWidth = R(.5, 1.1); c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); c.stroke(); } };
    [[.04, .2, .12], [.18, .12, .1], [.32, .06, .09], [.47, .05, .08], [.6, .2, .1], [.3, .4, .1], [.64, .41, .08], [.16, .32, .08], [.5, .3, .07]].forEach(([x, y, r]) => pad(x, y, r)); },
  draw(s, t, dt){ const {ctx:c, W, H} = s, Y = this, d = s.d || 1, {k, gx, wy, P, mx, my, mr} = this.geo(W, H); Y._s = s;
    /* changement de lumière : on repeint les calques (vérifié toutes les 30 s) */
    const now = Date.now(), F = typeof BGX !== "undefined" ? BGX.yph : null; if (!s.phAt || now - s.phAt > 30000 || F !== s.phF) { s.phAt = now; s.phF = F; const q = Y.pal(Y.phase()); if (q !== s.Q) { s.Q = q; s.cache = {}; } }
    Y._p = s.Q; const Q = s.Q;
    c.drawImage(s.layer("ysky", this.sky), 0, 0, W, H);
    if (Q.tw) s.st.forEach(o => { c.fillStyle = `rgba(255,255,255,${(.15 + .85 * (.5 + .5 * Math.sin(t * o.f + o.p))) * Q.tw})`; c.beginPath(); c.arc(o.x * W, o.y * H, o.r, 0, TAU); c.fill(); });
    drift(c, strip(s, "ycl", H * .06, Q.strip, Q.body === "soleil" ? .3 : .1, 5), t * .004 * W, my - H * .01, W, H * .06);
    const [ex, ey] = P(0, -290), L = Math.hypot(W, H), sw = Math.sin(t * TAU / 16) * .26;
    c.save(); c.globalCompositeOperation = "lighter";
    if (Q.beam) [[-.18 + sw, .055 * Q.beam], [Math.PI + .2 - sw * .8, .04 * Q.beam]].forEach(([a, al]) => [.05, .1, .16].forEach(sp => { c.fillStyle = lin(c, ex, ey, ex + Math.cos(a) * L * .55, ey + Math.sin(a) * L * .55, [[0, `rgba(255,200,130,${al})`], [1, "rgba(255,200,130,0)"]]); c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + Math.cos(a - sp) * L, ey + Math.sin(a - sp) * L); c.lineTo(ex + Math.cos(a + sp) * L, ey + Math.sin(a + sp) * L); c.fill(); }));
    c.restore();
    drift(c, strip(s, "ym0", H * .08, Q.mist, .2, 8), t * .006 * W, wy - H * .1, W, H * .08);
    c.drawImage(s.layer("ytower", this.tower), 0, 0, W, H);
    const fl = u => .8 + .12 * Math.sin(u * 2.1) + .08 * Math.sin(u * 5.3);
    const wins = [[-52, -144, 0], [0, -144, .7], [52, -144, 1.4], [-38, -229, .3], [38, -229, 1], [-22, -291, .5], [0, -291, 1.2], [22, -291, 1.9]];
    if (Q.lamp) { c.save(); c.globalCompositeOperation = "lighter";
    wins.forEach(([x, y, p]) => { const [cx, cy] = P(x, y); glow(c, cx, cy, 26 * k, "255,180,95", .32 * Q.lamp * fl(t + p)); });
    [[0, -168, 120], [0, -240, 90], [0, -305, 70]].forEach(([x, y, w]) => { const [cx, cy] = P(x, y); c.save(); c.translate(cx, cy); c.scale(1, .22); glow(c, 0, 0, w * k, "255,170,90", .16 * Q.lamp * fl(t)); c.restore(); });
    c.restore(); }
    c.save(); c.translate(gx, wy); c.scale(k, k);
    [[-120, -160, 0], [120, -160, 1.3]].forEach(([x, y, p]) => { c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.7 + p) * .08); c.strokeStyle = "#2a2018"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 9); c.stroke(); c.fillStyle = lin(c, -5, 0, 5, 0, [[0, "#ffd48a"], [1, "#e08a35"]]); c.beginPath(); c.ellipse(0, 17, 5.5, 8, 0, 0, TAU); c.fill(); c.fillStyle = "#1b1410"; c.fillRect(-3.5, 8, 7, 2); c.fillRect(-3.5, 24, 7, 2); c.globalCompositeOperation = "lighter"; glow(c, 0, 17, 30, "255,170,80", .4 * Q.lamp * fl(t + p)); c.restore(); });
    [[-112, -96, 0], [-86, -96, 1]].forEach(([x, y, p]) => { c.strokeStyle = "#141018"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x, y - 62); c.stroke(); c.save(); c.translate(x + 1, y - 58); const f = Math.sin(t * 2.3 + p); c.transform(1, f * .1, 0, 1, 0, 0); c.scale(.9 + .1 * Math.cos(t * 2.3 + p), 1); c.fillStyle = lin(c, 0, 0, 12, 0, [[0, "#c8452f"], [1, "#7e2418"]]); c.fillRect(0, 0, 12, 46); c.strokeStyle = "rgba(245,235,220,.85)"; c.lineWidth = 1.1; c.beginPath(); c.arc(6, 12, 3.6, 0, TAU); c.stroke(); c.restore(); });
    c.restore();
    /* l'eau : reflet ondulé, chemin de lune, reflets des fenêtres, lanternes flottantes */
    const rf = s.layer("yrefl", this.refl), wh = H - wy;
    for (let y = 0; y < wh; y += 2) { const q = y / wh, off = Math.sin(t * 1.2 + y * .13 + Math.sin(y * .041 + t * .4) * 2) * (1 + q * 7); c.drawImage(rf, 0, y * d, W * d, 2 * d, off, wy + y, W, 2.2); }
    c.save(); c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 46; i++) { const q = i / 46, y = wy + 6 + q * q * wh * .95, a = .5 + .5 * Math.sin(t * 2.4 + i * 1.7), w = (6 + q * 34) * (.4 + .6 * Math.abs(Math.sin(i * 3.1 + t * .6))); c.fillStyle = `rgba(${Q.path},${(.05 + .14 * a) * (1 - q * .5) * (Q.body === "soleil" ? .7 : Q.body === "bas" ? 1.6 : 1)})`; c.fillRect(Y.sun(W, H)[0] - w / 2 + Math.sin(t + i) * (3 + q * 10), y, w, 1.2 + q * 1.6); }
    if (Q.lamp) wins.forEach(([x, y, p]) => { const [cx, cy] = P(x, y), ry = wy + (wy - cy); c.save(); c.translate(cx + Math.sin(t * 1.4 + p) * 2, ry); c.scale(.6, 2.6); glow(c, 0, 0, 16 * k, "255,170,90", .2 * Q.lamp * fl(t + p)); c.restore(); });
    c.restore();
    if (Q.lan) s.lan.forEach(o => { o.x += o.v * dt; if (o.x > 1.15) o.x = -.15; if (o.x < -.15) o.x = 1.15; const y = wy + (.06 + o.z * .86) * wh, x = o.x * W, sz = 4 + o.z * 9, b = Math.sin(t * 1.3 + o.p) * sz * .08;
      c.save(); c.globalCompositeOperation = "lighter"; c.translate(x, y + sz * 1.4); c.scale(.5, 2.2); glow(c, 0, 0, sz * 2.2, "255,170,90", .28); c.restore();
      c.save(); c.globalCompositeOperation = "lighter"; glow(c, x, y - sz * .4 + b, sz * 3.2, "255,180,100", .35); c.restore();
      c.fillStyle = "#2a1d14"; c.fillRect(x - sz * .75, y + b, sz * 1.5, sz * .28); c.fillStyle = lin(c, x - sz * .6, 0, x + sz * .6, 0, [[0, "#ffe0a0"], [.6, "#f6b062"], [1, "#c96f2a"]]); c.fillRect(x - sz * .6, y - sz * 1.05 + b, sz * 1.2, sz * 1.05); c.fillStyle = "#2a1d14"; c.fillRect(x - sz * .66, y - sz * 1.12 + b, sz * 1.32, sz * .14); });
    drift(c, strip(s, "ym1", H * .07, Q.mist2, .17, 8), -t * .005 * W, wy - H * .045, W, H * .07);
    if (Q.ff) { c.save(); c.globalCompositeOperation = "lighter"; s.ff.forEach(o => { const a = .1 + .9 * Math.pow(Math.max(0, Math.sin(t * o.f * 2 + o.p)), 3); glow(c, (o.x + Math.sin(t * .2 + o.p) * .02) * W, (o.y + Math.cos(t * .27 + o.p) * .012) * H, 11, "255,205,120", a * .75 * Q.ff); }); c.restore(); }
    c.lineCap = "round"; s.reed.forEach(o => { const x0 = o.x * W, h = o.h * H, sway = wind(t, o.x) * .06 + o.lean * .2, x1 = x0 + Math.sin(sway) * h, y1 = H - Math.cos(sway) * h; c.strokeStyle = Q.sil; c.lineWidth = o.w; c.beginPath(); c.moveTo(x0, H + 2); c.quadraticCurveTo(x0 + Math.sin(sway) * h * .3, H - h * .55, x1, y1); c.stroke(); if (o.seed) { c.fillStyle = Q.sil; c.save(); c.translate(x1, y1); c.rotate(sway); c.beginPath(); c.ellipse(0, -h * .05, o.w * 1.3, h * .07, 0, 0, TAU); c.fill(); c.restore(); } });
    const tall = H / W > 1.3, pw = W * (tall ? .6 : .46), ph = H * (tall ? .2 : .34), ps = s.spr("ypine", pw, ph, this.pineSpr); c.save(); c.translate(W * 1.02, -H * .01); c.scale(-1, 1); c.rotate(Math.sin(t * .5) * .006 + wind(t, .1) * .004); c.drawImage(ps, 0, 0, pw, ph); c.restore();
    c.drawImage(s.layer("yvig", (x, w, h) => { x.fillStyle = rad(x, w * .55, h * .48, Math.max(w, h) * .75, [[0, "rgba(0,0,0,0)"], [.65, "rgba(0,0,0,.05)"], [1, `rgba(0,0,6,${Q.vig})`]]); x.fillRect(0, 0, w, h); }), 0, 0, W, H); }}
};
/* La peinture de la tour sert à la page Yagura (et à sa carte du jour), pas aux fonds d'écran. */
const TOUR = YAGURA.yagura;

/* ============================== FONDS : ESTAMPES ANIMÉES (2.63) ==============================
   De vraies estampes de Hiroshige et Hokusai (domaine public, The Metropolitan Museum of Art, licence CC0),
   rangées dans fonds/. La puce graphique (WebGL) les anime en direct : l'estampe glisse lentement et suit
   l'inclinaison du téléphone, et chaque scène a sa vie (feux d'artifice, neige, pluie, eau qui coule, lune,
   feux follets). 30 images/s au plus, arrêt quand l'app est en arrière-plan, image fixe si l'iPhone demande
   de réduire les animations. Sans WebGL, le fond par défaut reste. */
const GLSL_BASE = `precision highp float;
uniform vec2 uR; uniform float uT; uniform vec2 uTilt; uniform sampler2D uI; uniform vec2 uIS;
/* Les couleurs de Tako (celles de la tour Yagura) : nuit, or, vermillon, indigo, lavande, papier */
const vec3 NUIT = vec3(.071, .094, .204), OR = vec3(.851, .643, .255), OR2 = vec3(.941, .773, .42);
const vec3 VERM = vec3(.812, .247, .173), LAV = vec3(.576, .647, 1.), PAPIER = vec3(.96, .95, .92);
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p + n)); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float a = .5, s = 0.; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 4; i++) { s += a * vn(p); p = m * p; a *= .5; } return s; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
/* Où lire l'estampe : elle couvre l'écran, avec un peu de marge pour glisser lentement (plusieurs minutes
   pour un aller) et pour suivre l'inclinaison du téléphone. q va de 0 à 1, y vers le bas comme l'image. */
vec2 iUV(vec2 uv, float z){
  float ar = uR.x / uR.y, ia = uIS.x / uIS.y;
  vec2 s = (ar > ia ? vec2(1., ia / ar) : vec2(ar / ia, 1.)) / z;
  vec2 pan = clamp(vec2(sin(uT * .021), sin(uT * .016 + 1.3)) * .85 + uTilt * vec2(.3, -.3), -1., 1.);
  return .5 + pan * (1. - s) * .5 + (vec2(uv.x, 1. - uv.y) - .5) * s; }
vec3 tex(vec2 q){ return texture2D(uI, clamp(q, .001, .999)).rgb; }
/* L'eau qui frémit : on lit l'estampe un peu de côté, en lignes horizontales qui ondulent */
vec2 ripple(vec2 ip, float t, float a){ return vec2(a * sin(ip.y * 230. + t * 1.3 + 6. * vn(ip * vec2(6., 30.) + t * .12)), 0.); }
/* Neige, sur trois plans (le plus proche tombe plus vite, en plus gros flocons) */
float snow(vec2 p, float t){ float s = 0.;
  for (int i = 0; i < 3; i++) { float fi = float(i), k = 13. + fi * 10.;
    vec2 g = p * k + vec2(t * (.3 - fi * .06), t * (1.5 - fi * .4)); vec2 id = floor(g), f = fract(g) - .5;
    vec2 o = h22(id + fi * 17.) - .5; o.x += .22 * sin(t * (.7 + o.y) + id.y * 1.7);
    float r = .05 + .07 * h21(id + 3. + fi);
    s += smoothstep(r, r * .25, length(f - o * .55)) * step(.5, h21(id + 9. + fi)) * (.95 - fi * .25); }
  return min(s, 1.); }
/* Pluie : traits fins et presque droits, comme ceux de l'estampe */
float rain(vec2 p, float t){ float s = 0.;
  for (int i = 0; i < 2; i++) { float fi = float(i); vec2 r = rot(.05 + fi * .02) * p;
    vec2 g = vec2(r.x * (120. + fi * 80.), r.y * (2.6 + fi) + t * (6.5 - fi * 2.)); vec2 id = floor(g), f = fract(g);
    float o = h21(vec2(id.x, id.y + fi * 13.)), len = .3 + .45 * h21(id + 2.);
    s += step(.45, h21(vec2(id.x * 1.7, id.y + 5. + fi))) * smoothstep(.16, .0, abs(f.x - .5 - (o - .5) * .5))
       * smoothstep(1. - len, 1. - len + .12, f.y) * smoothstep(1., .9, f.y) * (.8 - fi * .3); }
  return min(s, 1.); }
/* Un halo qui respire autour d'un point (la lune, une lanterne) */
float halo(vec2 ip, vec2 c, float r){ float d = length(ip - c) / r; return exp(-d * d); }
vec3 scene(vec2 uv, vec2 p, vec2 q, vec2 ip);
void main(){ vec2 uv = gl_FragCoord.xy / uR; vec2 p = (gl_FragCoord.xy - .5 * uR) / uR.y;
  vec2 q = iUV(uv, 1.07), ip = q * vec2(uIS.x / uIS.y, 1.); vec3 c = scene(uv, p, q, ip);
  c *= 1. - .16 * pow(length(uv - .5) * 1.25, 2.6);
  c += (h21(gl_FragCoord.xy + fract(uT)) - .5) / 255.; gl_FragColor = vec4(c, 1.); }
`;
const BGS = {
  ryogoku:{n:"Feux d'artifice à Ryōgoku", by:"Hiroshige, 1858", img:"fonds/ryogoku.jpg", fs:`
vec3 scene(vec2 uv, vec2 p, vec2 q, vec2 ip){ float t = uT;
  float w = smoothstep(.6, .64, q.y), sky = 1. - smoothstep(.5, .6, q.y);
  vec3 c = tex(q + ripple(ip, t, .0022) * w);
  /* les gerbes de l'estampe scintillent */
  c += smoothstep(.42, .7, lum(c)) * sky * (.5 + .5 * sin(t * 3.1 + vn(ip * 45.) * 22.)) * .32 * OR2;
  /* de nouvelles gerbes éclatent, retombent et s'éteignent */
  vec3 add = vec3(0.); float fl = 0.;
  for (int k = 0; k < 3; k++) { float fk = float(k), ph = (t + fk * 2.4) / 7.2, id = floor(ph); ph = fract(ph);
    vec2 h = h22(vec2(id, fk * 7.)); vec2 c0 = vec2(mix(.1, .56, h.x), mix(.1, .4, h.y));
    vec2 v = ip - c0 - vec2(0., ph * ph * .045); float R = .1 * (.7 + .5 * h.y) * (1. - pow(1. - ph, 3.));
    float r = length(v), a = atan(v.y, v.x), n = 22. + floor(h.x * 10.);
    float ra = (fract(a / 6.2832 * n + h.y * 5.) - .5) / n * 6.2832 * r;
    float ray = exp(-pow(ra / .0016, 2.)), head = exp(-pow((r - R) / .006, 2.)), tail = smoothstep(R * .35, R, r) * step(r, R);
    float life = pow(1. - ph, 1.7) * smoothstep(0., .03, ph);
    vec3 col = mix(OR2, mix(VERM, OR2, .45), step(.55, h.x));
    add += col * ray * (head * 1.7 + tail * .45) * life * (.75 + .25 * sin(r * 320. - t * 24.));
    add += mix(OR2, vec3(1.), .5) * exp(-r * r * 9000.) * exp(-ph * 14.) * 1.5;
    fl += life * exp(-ph * 5.); }
  c += add * sky;
  c += OR2 * .05 * fl * (sky + w * .7);
  c += OR2 * w * pow(vn(vec2(ip.x * 60., ip.y * 420. - t * .4)), 12.) * (.25 + .6 * fl);
  return c; }`},
  asakusa:{n:"Asakusa sous la neige", by:"Hiroshige, 1856", img:"fonds/asakusa.jpg", fs:`
vec3 scene(vec2 uv, vec2 p, vec2 q, vec2 ip){ float t = uT;
  vec3 c = tex(q);
  /* la grande lanterne rougeoie doucement */
  float red = smoothstep(.12, .3, c.r - c.b) * (1. - smoothstep(.3, .4, q.y)) * step(.2, q.x);
  c *= 1. + red * (.05 + .05 * sin(t * .7));
  float s = snow(p, t); c = mix(c, PAPIER, s * .92);
  return c; }`},
  ohashi:{n:"Averse sur le pont Ōhashi", by:"Hiroshige, 1857", img:"fonds/ohashi.jpg", fs:`
vec3 scene(vec2 uv, vec2 p, vec2 q, vec2 ip){ float t = uT;
  float riv = smoothstep(.36, .4, q.y) * (1. - smoothstep(.56, .62, q.y)) + smoothstep(.9, .94, q.y);
  vec3 c = tex(q);
  /* des gouttes font des ronds sur le fleuve */
  vec2 g = ip * vec2(40., 120.), id = floor(g), f = fract(g) - .5; float ph = fract(t * .8 + h21(id) * 7.);
  float ring = smoothstep(.06, 0., abs(length(f * vec2(1., .33) * 2.2) - ph * .9)) * (1. - ph) * step(.6, h21(id + 4.));
  c += ring * riv * .18 * PAPIER;
  /* les rafales assombrissent le ciel, la pluie tombe */
  c *= 1. - .14 * smoothstep(.45, .75, fbm(vec2(p.x * 2. + t * .18, p.y * 1.2 + t * .05)));
  c = mix(c, vec3(.84, .87, .86), rain(p, t) * .38);
  return c; }`},
  oji:{n:"Feux follets d'Ōji", by:"Hiroshige, 1857", img:"fonds/oji.jpg", fs:`
vec3 scene(vec2 uv, vec2 p, vec2 q, vec2 ip){ float t = uT;
  vec3 c = tex(q); float L = lum(c), sky = 1. - smoothstep(.38, .5, q.y);
  /* les étoiles scintillent */
  c += smoothstep(.5, .78, L) * sky * (.5 + .5 * sin(t * 2.3 + h21(floor(ip * 260.)) * 30.)) * .35 * PAPIER;
  /* les flammes des renards vacillent */
  float fx = smoothstep(.5, .72, L) * smoothstep(.55, .62, q.y);
  c += fx * (vn(vec2(ip.x * 40., t * 3.5)) - .35) * .38 * OR2;
  /* les feux follets dérivent et palpitent */
  for (int k = 0; k < 9; k++) { float fk = float(k); vec2 h = h22(vec2(fk, 3.));
    vec2 c0 = vec2(mix(.14, .42, h.x), mix(.6, .86, h.y)) + vec2(.012 * sin(t * (.35 + h.y * .3) + fk), -.015 * fract(t * .03 + h.x) + .006 * sin(t * .5 + fk * 2.));
    float fl = .55 + .45 * vn(vec2(t * 4. + fk * 9., fk)), d = length(ip - c0);
    c += mix(OR2, VERM, .25 + .25 * h.x) * (exp(-d * d * 30000.) * 1.2 + exp(-d * d * 900.) * .22) * fl; }
  /* une brume basse traverse le champ */
  float m = smoothstep(.5, .62, q.y) * (1. - smoothstep(.8, .96, q.y));
  c = mix(c, vec3(.56, .63, .7), smoothstep(.45, .8, fbm(vec2(ip.x * 3. - t * .035, ip.y * 9.))) * m * .22);
  return c; }`},
  fukagawa:{n:"L'aigle de Fukagawa", by:"Hiroshige, 1857", img:"fonds/fukagawa.jpg", fs:`
vec3 scene(vec2 uv, vec2 p, vec2 q, vec2 ip){ float t = uT;
  /* l'aigle plane : il monte et descend à peine sur le vent */
  vec2 off = vec2(sin(t * .45) * .0025, sin(t * .31 + 1.) * .004) * (1. - smoothstep(.42, .6, q.y));
  float w = smoothstep(.84, .88, q.y);
  vec3 c = tex(q - off + ripple(ip, t, .0018) * w);
  c = mix(c, PAPIER, snow(p, t) * .9);
  return c; }`},
  kirifuri:{n:"Cascade de Kirifuri", by:"Hokusai, 1832", img:"fonds/kirifuri.jpg", fs:`
vec3 scene(vec2 uv, vec2 p, vec2 q, vec2 ip){ float t = uT;
  vec3 c0 = tex(q); float mn = min(c0.r, min(c0.g, c0.b));
  /* l'eau : les filets blancs et bleus de la chute (pas le feuillage) */
  float wm = max(smoothstep(.6, .76, mn), smoothstep(.06, .18, c0.b - c0.r) * smoothstep(.55, .35, c0.g)) * (1. - smoothstep(.8, .9, q.x)) * (1. - smoothstep(.9, .97, q.y));
  float n = vn(vec2(ip.x * 70., ip.y * 7. - t * 1.2));
  vec3 c = tex(q + vec2(0., (n - .5) * .009) * wm);
  c += wm * pow(vn(vec2(ip.x * 110., ip.y * 4.5 - t * 2.)), 5.) * .32;
  /* l'écume monte au pied de la chute */
  float sp = smoothstep(.72, .95, q.y) * smoothstep(.45, .8, fbm(vec2(ip.x * 5., ip.y * 5. + t * .14)));
  c = mix(c, PAPIER, sp * .32);
  return c; }`},
  oies:{n:"Oies sous la pleine lune", by:"Hiroshige, vers 1833", img:"fonds/oies.jpg", fs:`
vec3 scene(vec2 uv, vec2 p, vec2 q, vec2 ip){ float t = uT;
  float w = smoothstep(.55, .6, q.y);
  vec3 c = tex(q + ripple(ip, t, .0016) * w);
  float blue = smoothstep(.1, .25, c.b - c.r);
  c += OR2 * .07 * halo(ip, vec2(.21, .27), .3) * (.6 + .4 * sin(t * .4)) * (1. - blue);
  /* de fins nuages passent devant la lune */
  c = mix(c, PAPIER, smoothstep(.56, .82, fbm(vec2(ip.x * 4. - t * .02, ip.y * 14.))) * .2 * (1. - smoothstep(.45, .6, q.y)));
  return c; }`},
  gorge:{n:"Gorge sous la neige", by:"Hiroshige, vers 1842", img:"fonds/gorge.jpg", fs:`
vec3 scene(vec2 uv, vec2 p, vec2 q, vec2 ip){ float t = uT;
  vec3 c0 = tex(q); float w = smoothstep(.08, .2, c0.b - c0.r) * smoothstep(.5, .58, q.y);
  vec3 c = tex(q + ripple(ip, t, .0018) * w);
  c = mix(c, PAPIER, snow(p, t) * .9);
  return c; }`},
  saruhashi:{n:"Le pont du Singe sous la lune", by:"Hiroshige, vers 1842", img:"fonds/saruhashi.jpg", fs:`
vec3 scene(vec2 uv, vec2 p, vec2 q, vec2 ip){ float t = uT;
  vec3 c0 = tex(q); float w = smoothstep(.08, .2, c0.b - c0.r) * smoothstep(.62, .68, q.y);
  /* la rivière file vers le bas, l'écume scintille */
  vec3 c = tex(q + vec2(.0015 * sin(ip.y * 160. - t * 2.2 + 5. * vn(ip * 12. - vec2(0., t * .3))), 0.) * w);
  c += w * smoothstep(.75, 1., lum(c0)) * (.5 + .5 * sin(t * 2.5 + vn(ip * 60.) * 20.)) * .15;
  /* la lune luit, une brume passe à mi-hauteur */
  c += mix(OR2, PAPIER, .5) * .14 * halo(ip, vec2(.212, .39), .06) * (.7 + .3 * sin(t * .5));
  c = mix(c, PAPIER * .9, smoothstep(.5, .8, fbm(vec2(ip.x * 5. - t * .03, ip.y * 18.))) * smoothstep(.46, .54, q.y) * (1. - smoothstep(.6, .66, q.y)) * .3);
  return c; }`},
};
/* ---------- Le moteur ---------- */
const BGK = "kuzushi.fond";
/* Un fond qui n'existe plus revient à l'Ensō par défaut */
const bgPrefs = () => { let p; try { p = JSON.parse(localStorage.getItem(BGK) || "null"); } catch {} p ||= {id:"aucun"}; if (p.id !== "aucun" && p.id !== "image" && !BGS[p.id]) p = {...p, id:"aucun"}; return p; };
function bgSave(p){ try { localStorage.setItem(BGK, JSON.stringify(p)); return true; } catch { return false; } }
function stage(cv, W, H){ const s = {cv, ctx:cv.getContext("2d"), W, H, cache:{}}; s.layer = (k, fn) => { if (!s.cache[k]) { const o = document.createElement("canvas"), d = s.d || 1; o.width = W * d; o.height = H * d; const x = o.getContext("2d"); x.scale(d, d); fn(x, W, H); s.cache[k] = o; } return s.cache[k]; }; s.spr = (k, w, h, fn) => { if (!s.cache[k]) { const o = document.createElement("canvas"), d = s.d || 1; o.width = Math.ceil(w * d); o.height = Math.ceil(h * d); const x = o.getContext("2d"); x.scale(d, d); fn(x, w, h); s.cache[k] = o; } return s.cache[k]; }; return s; }
/* Un programme WebGL par scène, compilé à la demande. Les vignettes partagent un seul contexte : chaque dessin reprend son propre programme. */
function glScene(cv, id){
  const gl = cv.getContext("webgl", {preserveDrawingBuffer:true, antialias:false, depth:false, alpha:false, powerPreference:"low-power"}); if (!gl) return null;
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; } return o; };
  const vs = sh(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }"), fs = sh(gl.FRAGMENT_SHADER, GLSL_BASE + BGS[id].fs); if (!vs || !fs) return null;
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, "uR"), uT = gl.getUniformLocation(pr, "uT"), uTilt = gl.getUniformLocation(pr, "uTilt"), uIS = gl.getUniformLocation(pr, "uIS");
  /* L'estampe devient une texture dès qu'elle est chargée ; avant, l'écran garde la couleur de fond */
  let tx = null, isz = null; const src = BGS[id].img;
  if (src) bgImg(src).then(im => { tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); isz = [im.naturalWidth, im.naturalHeight]; }).catch(() => {});
  return {gl, ready:() => !src || !!tx, draw(t, tilt){ if (src && !tx) return; gl.useProgram(pr); if (tx) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform2f(uIS, isz[0], isz[1]); } gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, t); gl.uniform2f(uTilt, tilt?.x || 0, tilt?.y || 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }};
}
/* Les estampes, chargées une fois (le service worker les garde ensuite hors ligne) */
const bgImg = src => (bgImg.m ||= {})[src] ||= new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete bgImg.m[src]; ko(); }; i.src = src; });
const BGX = {s:null, gl:null, id:null, img:null, raf:0, last:0, t:0, slow:1, run:false};
/* L'heure de départ change d'un jour à l'autre : la scène n'est jamais deux fois la même à l'ouverture */
const bgT0 = () => (Date.now() / 1000) % 5000;
function bgMount(){
  const p = bgPrefs(), host = document.getElementById("aura"); if (!host) return;
  cancelAnimationFrame(BGX.raf); BGX.run = false; host.querySelector("canvas.bgc")?.remove(); document.body.classList.remove("bg-on", "bg-dark", "bg-light", "bg-img"); document.documentElement.style.backgroundColor = "";
  BGX.gl = null; BGX.img = null; BGX.id = null; BGX.drawnStill = false;
  if (!p.id || p.id === "aucun" || (p.id === "image" && !p.img)) return;
  const cv = document.createElement("canvas"); cv.className = "bgc"; host.prepend(cv);
  /* 2.88 : Safari (iPhone 3x) dessinait le fond en 2x la largeur de l'écran : 1,5x suffit et allège la puce graphique. */
  const d = Math.min(innerWidth >= 700 ? 2 : 1.5, devicePixelRatio || 1), W = innerWidth, H = host.clientHeight || innerHeight;
  if (p.id === "image") { cv.width = W * d; cv.height = H * d; BGX.s = stage(cv, W, H); BGX.s.d = d; BGX.s.ctx.setTransform(d, 0, 0, d, 0, 0);
    const im = new Image(); im.onload = () => { BGX.img = im; BGX.tone = imgTone(im); applyTone(); }; im.src = p.img; }
  else { const k = BGS[p.id]?.img ? d : d * .5; cv.width = Math.round(W * k); cv.height = Math.round(H * k); BGX.gl = glScene(cv, p.id); if (!BGX.gl) { cv.remove(); return; } BGX.id = p.id; BGX.s = {cv, W, H}; BGX.t = bgT0(); BGX.tone = null;
    if (BGS[p.id].img) bgImg(BGS[p.id].img).then(im => { if (BGX.id === p.id) { BGX.tone = imgTone(im); applyTone(); } }).catch(() => {}); }
  document.body.classList.add("bg-on"); document.body.classList.toggle("bg-img", p.id === "image"); applyTone();
  /* 2.88 : un seul écouteur de redimensionnement, même après plusieurs changements de fond. */
  if (!bgMount.on) { bgMount.on = 1; addEventListener("resize", bgResize); }
  BGX.run = true; BGX.last = performance.now(); BGX.raf = requestAnimationFrame(bgLoop);
}
function bgResize(){ if (!BGX.s) return; const W = innerWidth, H = document.querySelector("#aura")?.clientHeight || innerHeight;
  /* Safari change la hauteur de la fenêtre quand sa barre d'adresse se replie : on ne reconstruit le fond que pour un vrai changement. */
  if (bgResize.w != null && W === bgResize.w && Math.abs(H - bgResize.h) < 120) { bgResize.h = H; return; }
  bgResize.w = W; bgResize.h = H; clearTimeout(bgResize.t); bgResize.t = setTimeout(() => { bgResize.w = null; bgMount(); }, 200); }
function imgTone(im){ try { const c = document.createElement("canvas"); c.width = 24; c.height = 12; const x = c.getContext("2d"); x.drawImage(im, 0, 0, im.width, im.height * .3, 0, 0, 24, 12); const d = x.getImageData(0, 0, 24, 12).data; let L = 0; for (let i = 0; i < d.length; i += 4) L += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; return L / (d.length / 4) > 140 ? "light" : "dark"; } catch { return "dark"; } }
function applyTone(){
  const p = bgPrefs(), sc = BGS[BGX.id], tone = sc?.tone || BGX.tone || "dark", top = sc?.top || (tone === "light" ? "#e9e5df" : "#14161c");
  document.body.classList.toggle("bg-dark", tone === "dark"); document.body.classList.toggle("bg-light", tone !== "dark");
  (typeof setTop === "function" ? setTop(top) : document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", top))); document.body.style.setProperty("--scene-top", top); document.documentElement.style.backgroundColor = top;
  document.body.style.setProperty("--glass", ({leger:.42, moyen:.6, fort:.78})[p.veil || "moyen"]);
  const vit = ({grande:[46, 30], moyenne:[32, 18], aucune:[0, 0]})[p.vit || "grande"] || [46, 30]; document.body.style.setProperty("--vit-j", vit[0] + "vh"); document.body.style.setProperty("--vit-o", vit[1] + "vh");
}
function bgFrame(t){
  if (BGX.gl) return BGX.gl.draw(t, BGX.tilt);
  const s = BGX.s, c = s?.ctx; if (!BGX.img || !c) return;
  const p = bgPrefs(), im = BGX.img, W = s.W, H = s.H, sc = Math.max(W / im.width, H / im.height) * (p.motion === "fixe" ? 1.02 : 1.14), k = p.motion === "lent" ? t / 70 : 0;
  const ox = p.motion === "parallaxe" ? (BGX.tilt?.x || 0) * 18 : Math.sin(k * Math.PI * 2) * W * .05, oy = p.motion === "parallaxe" ? (BGX.tilt?.y || 0) * 18 : Math.cos(k * Math.PI * 1.4) * H * .03, z = p.motion === "lent" ? 1 + .04 * Math.sin(k * Math.PI) : 1;
  const w = im.width * sc * z, h = im.height * sc * z; c.drawImage(im, (W - w) / 2 + ox, (H - h) / 2 + oy, w, h);
}
/* Lire des pixels du fond (WebGL ou image) : recopiés en petit dans un canvas ordinaire */
function bgPix(y0, hFrac){ const cv = document.querySelector("#aura canvas.bgc"); if (!cv || !cv.width) return null;
  const w = 32, h = Math.max(1, Math.round(64 * hFrac)), t = bgPix.c ||= document.createElement("canvas"); t.width = w; t.height = h; const x = t.getContext("2d");
  x.drawImage(cv, 0, Math.round(cv.height * y0), cv.width, Math.max(1, Math.round(cv.height * hFrac)), 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }
const bgAvg = d => { let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return n ? [r / n | 0, g / n | 0, b / n | 0] : null; };
/* iOS (app installée) laisse une bande en bas de l'écran où la page ne peut pas dessiner : on y peint le bas de la scène, retourné comme un reflet */
function bgBand(){
  const el = document.documentElement, on = document.body?.classList.contains("band"), cv = document.querySelector("#aura canvas.bgc");
  if (!on || !cv || !cv.width || !document.body.classList.contains("bg-on")) { el.style.backgroundImage = ""; if (on) el.style.backgroundColor = ""; return; }
  const g = parseFloat(getComputedStyle(el).getPropertyValue("--vgap")) || 59;
  try { const h = Math.max(2, Math.round(cv.height * g / innerHeight)), w = Math.min(cv.width, 240), t = document.createElement("canvas"); t.width = w; t.height = h;
    const x = t.getContext("2d"); x.translate(0, h); x.scale(1, -1); x.drawImage(cv, 0, cv.height - h, cv.width, h, 0, 0, w, h);
    el.style.backgroundImage = `url(${t.toDataURL("image/jpeg", .75)})`; el.style.backgroundRepeat = "no-repeat"; el.style.backgroundSize = `100% ${g + 2}px`; el.style.backgroundPosition = `0 ${innerHeight - 1}px`; } catch {}
}
/* La couleur réelle du haut de la scène, pour la barre d'état ; celle du bas, pour le fond de la page */
function bgTop(){ try { const a = bgAvg(bgPix(0, .015) || []); if (a && typeof setTop === "function") setTop("#" + a.map(v => v.toString(16).padStart(2, "0")).join("")); } catch {} }
function bgFoot(){ try { const a = bgAvg(bgPix(.98, .02) || []); if (a) document.documentElement.style.backgroundColor = `rgb(${a.join(",")})`; } catch {} }
function bgLoop(now){
  if (!BGX.run) return; BGX.raf = requestAnimationFrame(bgLoop);
  /* 2.88 : rien à dessiner quand un plein écran opaque (arbre ou plan) couvre le fond. */
  if (document.hidden || BGX.hold || document.body?.classList.contains("jt-full")) { BGX.last = now; return; }
  const el = now - BGX.last; if (el < 32) return; const dt = Math.min(.08, el / 1000) * BGX.slow; BGX.last = now; BGX.t += dt;
  if (calmBg()) { if (!BGX.drawnStill && (!BGX.gl || BGX.gl.ready())) { bgFrame(BGX.t); BGX.drawnStill = true; bgFoot(); bgBand(); bgTop(); } return; }
  bgFrame(BGX.t);
  /* Les relevés de pixels (coûteux sur Safari) sont espacés : la couleur du bas change lentement. */
  if (now - (BGX.footAt || 0) > 12000) { BGX.footAt = now; bgFoot(); bgBand(); bgTop(); }
}
const calmBg = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/* Pendant une séance de salle : le fond ralentit et pâlit. */
function bgFocus(on){ BGX.slow = on ? .3 : 1; document.body.classList.toggle("bg-focus", !!on); }
/* Vignettes du choix du fond : une seule petite toile WebGL dessine chaque scène, recopiée dans sa vignette.
   Tant que la page « Fond d'écran » est ouverte, toutes les vignettes bougent (12 images/s, c'est léger). */
function bgThumb(cv, id, t){ if (!BGS[id]) return;
  if (BGS[id].img) { if (cv.dataset.done) return; cv.dataset.done = 1; bgImg(BGS[id].img).then(im => { const x = cv.getContext("2d"), k = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; x.imageSmoothingQuality = "high"; x.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h); }).catch(() => { delete cv.dataset.done; }); return; } const g = bgThumb.cv ||= document.createElement("canvas"); if (g.width !== 90) { g.width = 90; g.height = 160; }
  const sc = (bgThumb.sc ||= {})[id] ||= glScene(g, id); if (!sc) return; sc.draw(t ?? 40 + id.length * 7); cv.getContext("2d").drawImage(g, 0, 0, cv.width, cv.height); }
function bgThumbs(root){ cancelAnimationFrame(bgThumbs.raf); const t0 = performance.now(), base = bgT0();
  const tick = now => { const cvs = [...root.querySelectorAll("canvas[data-thumb]")]; if (!cvs.length || !root.isConnected) return; bgThumbs.raf = requestAnimationFrame(tick);
    if (document.hidden || now - (bgThumbs.last || 0) < 80) return; bgThumbs.last = now; const t = base + (now - t0) / 1000;
    cvs.forEach(cv => { try { bgThumb(cv, cv.dataset.thumb, t); } catch {} }); };
  if (calmBg()) root.querySelectorAll("canvas[data-thumb]").forEach(cv => { try { bgThumb(cv, cv.dataset.thumb); } catch {} });
  else bgThumbs.raf = requestAnimationFrame(tick); }
async function bgPickImage(file){
  const url = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(file); });
  const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
  const k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .82);
}
async function bgTilt(){ try { if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== "granted") return false; } addEventListener("deviceorientation", e => { BGX.tilt = {x:clamp((e.gamma || 0) / 30, -1, 1), y:clamp(((e.beta || 45) - 45) / 30, -1, 1)}; }); return true; } catch { return false; } }
