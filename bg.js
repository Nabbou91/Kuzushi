/* Kuzushi · fonds animés.
   Scènes originales dessinées sur canvas : 30 images/s au plus, arrêt quand l'app est en arrière-plan,
   image fixe si l'iPhone demande de réduire les animations. Les couches immobiles sont dessinées une fois puis réutilisées. */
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

const LEGENDES = {
 tour:{n:"La tour du mage", cat:"Légendes", tone:"dark", top:"#0a0d27",
  geo(W, H){ return {gx:W * .72, gy:H * .6, tw:Math.max(22, W * .075), tt:H * .27}; },
  init(s){ const W = s.W, H = s.H; s.st = Array.from({length:170}, () => ({x:R(0, 1), y:Math.pow(Math.random(), 1.3) * .58, r:R(.3, 1.2), p:R(0, TAU), f:R(.5, 2)})).filter(o => !(o.x > .6 && o.x < .84 && o.y > .17) && Math.hypot((o.x - .28) * W, (o.y - .17) * H) > Math.min(W * .12, 54) + 6); s.mo = []; },
  base(c, W, H){ const {gx, gy, tw, tt} = SCENES.tour.geo(W, H);
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#0a0d27"], [.32, "#1b1c48"], [.55, "#463a6c"], [.64, "#8a6a8e"], [.7, "#3a3462"], [1, "#15162f"]]); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${R(.08, .35)})`; c.beginPath(); c.arc(R(0, W), Math.pow(Math.random(), 1.4) * H * .55, R(.2, .7), 0, TAU); c.fill(); }
    const mx = W * .28, my = H * .17, mr = Math.min(W * .12, 54);
    glow(c, mx, my, mr * 6, "170,180,255", .16); glow(c, mx, my, mr * 2.2, "235,235,255", .3);
    c.fillStyle = rad(c, mx - mr * .35, my - mr * .35, mr * 1.4, [[0, "#fffcf2"], [1, "#d5d8ee"]]); c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
    [[.32, -.18, .22], [-.34, .22, .17], [.12, .42, .12], [-.12, -.46, .1], [.45, .3, .08]].forEach(([dx, dy, k]) => { c.fillStyle = "rgba(140,145,185,.16)"; c.beginPath(); c.arc(mx + dx * mr, my + dy * mr, mr * k, 0, TAU); c.fill(); });
    ridge(c, W, H, .6, H * .07, 2.6, .9, "rgba(72,60,112,.55)", .5); ridge(c, W, H, .635, H * .035, 5, 2, "rgba(58,50,96,.75)", .4);
    c.fillStyle = lin(c, 0, H * .62, 0, H, [[0, "#7a6694"], [.25, "#4a4278"], [1, "#1b1b3c"]]); c.fillRect(0, H * .645, W, H);
    for (let i = 0; i < 16; i++) cloud(c, R(-.1, 1.1) * W, H * R(.65, .7), R(.25, .45) * W, H * .03, "190,165,210", .35);
    const cliff = [[W * .48, H], [W * .53, H * .82], [W * .585, H * .71], [W * .625, gy + 8], [W * .66, gy + 2], [W * .8, gy], [W * .86, gy + 10], [W * .9, H * .67], [W * .96, H * .75], [W, H * .73], [W, H]];
    c.fillStyle = "#110e24"; c.beginPath(); cliff.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill();
    c.strokeStyle = "rgba(200,190,250,.35)"; c.lineWidth = 1.4; c.beginPath(); cliff.slice(1, 6).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
    const top = tt + H * .045, wA = tw * .42, wB = tw * .6;
    c.fillStyle = "#18152f"; c.beginPath(); c.moveTo(gx - wB, gy + 2); c.lineTo(gx - wA, top); c.lineTo(gx + wA, top); c.lineTo(gx + wB, gy + 2); c.fill();
    c.fillStyle = "rgba(175,175,235,.16)"; c.beginPath(); c.moveTo(gx - wB, gy + 2); c.lineTo(gx - wA, top); c.lineTo(gx - wA * .35, top); c.lineTo(gx - wB * .4, gy + 2); c.fill();
    c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 1; for (let y = top + 8; y < gy; y += 8) { const hw = wA + (wB - wA) * (y - top) / (gy - top); c.beginPath(); c.moveTo(gx - hw, y); c.lineTo(gx + hw, y); c.stroke(); }
    c.fillStyle = "#211c40"; c.fillRect(gx - wA * 1.25, top - 2, wA * 2.5, 5); c.fillRect(gx - wA * 1.15, tt + H * .15, wA * 2.3, 4);
    c.fillStyle = "#2b2152"; c.beginPath(); c.moveTo(gx - tw * .72, top); c.quadraticCurveTo(gx - tw * .15, top - H * .03, gx + tw * .08, tt - H * .065); c.quadraticCurveTo(gx + tw * .12, top - H * .03, gx + tw * .72, top); c.fill();
    c.strokeStyle = "rgba(205,195,255,.45)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(gx - tw * .72, top); c.quadraticCurveTo(gx - tw * .15, top - H * .03, gx + tw * .08, tt - H * .065); c.stroke();
    for (let i = 0; i < 46; i++) { const y = gy - Math.pow(Math.random(), .7) * (gy - top) * .8, hw = wA + (wB - wA) * (y - top) / (gy - top); c.fillStyle = `rgba(${R(35, 60) | 0},${R(70, 95) | 0},${R(70, 90) | 0},.75)`; c.beginPath(); c.arc(gx + (Math.random() < .5 ? -1 : 1) * hw * R(.3, 1), y, R(1.4, 3.2), 0, TAU); c.fill(); }
    c.strokeStyle = "rgba(190,180,240,.22)"; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(W * (.6 + i * .012), gy + 12 + i * 7); c.lineTo(W * (.63 + i * .012), gy + 12 + i * 7); c.stroke(); }
    grain(c, W, H, 1600, "255,255,255", .035); },
  draw(s, t, dt){ const {ctx:c, W, H} = s, {gx, tw, tt} = this.geo(W, H); c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    s.st.forEach(o => { c.fillStyle = `rgba(255,255,255,${.25 + .75 * (.5 + .5 * Math.sin(t * o.f + o.p))})`; c.beginPath(); c.arc(o.x * W, o.y * H, o.r, 0, TAU); c.fill(); });
    c.save(); c.globalCompositeOperation = "lighter"; const fl = .75 + .15 * Math.sin(t * 7.3) + .1 * Math.sin(t * 13.1);
    [[0, tt + H * .085, 1], [-tw * .12, tt + H * .2, .7], [tw * .14, tt + H * .29, .55]].forEach(([dx, y, k]) => { const x = gx + dx; glow(c, x, y, 24 * k, "255,190,110", .55 * fl * k); c.fillStyle = `rgba(255,215,150,${.9 * fl})`; c.beginPath(); c.moveTo(x - 3, y + 5); c.lineTo(x - 3, y - 2); c.arc(x, y - 2, 3, Math.PI, TAU); c.lineTo(x + 3, y + 5); c.fill(); });
    const tipX = gx + tw * .08, tipY = tt - H * .065, pulse = Math.max(0, Math.sin((t % 7) / 7 * Math.PI)) ** 3;
    glow(c, tipX, tipY, 18 + 60 * pulse, "160,180,255", .25 + .5 * pulse);
    if (Math.random() < dt * 3) s.mo.push({a:R(0, TAU), t0:t, v:R(.6, 1.2)});
    s.mo = s.mo.filter(o => { const k = (t - o.t0) / 6; if (k > 1) return false; glow(c, tipX + Math.cos(o.a + k * 5) * (6 + k * 40), tipY - k * H * .16 * o.v, 5, "185,200,255", .7 * (1 - k)); return true; });
    c.restore();
    [[.66, .006, "200,175,225", .4, .11], [.75, .012, "160,145,205", .36, .1], [.88, .02, "110,100,165", .4, .12]].forEach(([y, v, rgb, a, h], i) => drift(c, strip(s, "tc" + i, H * h, rgb, a, 9), t * v * W, H * y, W, H * h)); }},

 grimoire:{n:"Bibliothèque des grimoires", cat:"Légendes", tone:"dark", top:"#1d1424",
  geo(W, H){ return {wx:W * .5, wt:H * .05, ww:Math.min(W * .42, H * .25), wb:H * .39}; },
  init(s){ s.B = [[.15, .17, .1, "#5a2a34", 0], [.86, .14, .085, "#2f4a56", 2.1], [.85, .6, .09, "#5d4a2a", 4.2]].map(([x, y, w, col, p]) => ({x, y, w, col, p, flip:-1, next:R(1, 5)})); s.D = Array.from({length:50}, () => ({x:R(0, 1), y:R(0, 1), p:R(0, TAU), r:R(.4, 1.3)})); s.ru = []; },
  book(c, x, y, w, rot, col, flip){ c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = col; c.beginPath(); c.moveTo(-w * 1.04, -w * .02); c.quadraticCurveTo(-w * .5, -w * .16, 0, w * .04); c.quadraticCurveTo(w * .5, -w * .16, w * 1.04, -w * .02); c.lineTo(w * 1.04, w * .6); c.quadraticCurveTo(w * .5, w * .5, 0, w * .68); c.quadraticCurveTo(-w * .5, w * .5, -w * 1.04, w * .6); c.closePath(); c.fill();
    const page = (sx, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, w * .02); c.quadraticCurveTo(sx * w * .5, -w * .15, sx * w * .96, -w * .04); c.lineTo(sx * w * .96, w * .54); c.quadraticCurveTo(sx * w * .5, w * .44, 0, w * .62); c.closePath(); c.fill(); };
    page(-1, "#efe3c8"); page(1, "#e4d5b4");
    c.strokeStyle = "rgba(95,70,50,.35)"; c.lineWidth = .8; for (let i = 0; i < 6; i++) { const yy = w * (.06 + i * .07); [-1, 1].forEach(sx => { c.beginPath(); c.moveTo(sx * w * .15, yy + w * .02); c.quadraticCurveTo(sx * w * .5, yy - w * .08, sx * w * .82, yy); c.stroke(); }); }
    if (flip >= 0) { const cx = Math.cos(flip * Math.PI); c.save(); c.translate(0, -Math.sin(flip * Math.PI) * w * .12); c.scale(cx, 1); page(1, cx > 0 ? "#f3e9d2" : "#eadcbd"); c.restore(); }
    c.restore(); },
  base(c, W, H){ const {wx, wt, ww, wb} = SCENES.grimoire.geo(W, H), rr = ww / 2, dy = H * .86;
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#1d1424"], [.55, "#26181e"], [1, "#130b0e"]]); c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 1; for (let y = 10, r = 0; y < H * .9; y += 22, r++) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = (r % 2) * 24; x < W; x += 48) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 22); c.stroke(); } }
    const arch = () => { c.beginPath(); c.moveTo(wx - rr, wb); c.lineTo(wx - rr, wt + rr); c.arc(wx, wt + rr, rr, Math.PI, TAU); c.lineTo(wx + rr, wb); c.closePath(); };
    glow(c, wx, wt + rr, W * .7, "110,130,220", .14);
    c.save(); arch(); c.clip(); c.fillStyle = lin(c, 0, wt, 0, wb, [[0, "#0e1838"], [1, "#33407a"]]); c.fillRect(wx - rr, wt, ww, wb - wt);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${R(.3, .9)})`; c.beginPath(); c.arc(wx + R(-rr, rr), R(wt, wb), R(.3, 1), 0, TAU); c.fill(); }
    const mx = wx + rr * .4, my = wt + rr * .7, mr = rr * .22; glow(c, mx, my, mr * 4, "220,225,255", .4); c.fillStyle = "#f4f2e6"; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill(); c.fillStyle = "#16224a"; c.beginPath(); c.arc(mx - mr * .45, my - mr * .2, mr * .9, 0, TAU); c.fill();
    ridge(c, W, H, (wb - (wb - wt) * .06) / H, (wb - wt) * .06, 9, 1, "#0b1027");
    c.lineWidth = 1.2; c.strokeStyle = "rgba(18,10,16,.8)"; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(wx + k * rr / 3.5, wt); c.lineTo(wx + k * rr / 3.5, wb); c.stroke(); } for (let y = wt + rr * .6; y < wb; y += rr / 2.6) { c.beginPath(); c.moveTo(wx - rr, y); c.lineTo(wx + rr, y); c.stroke(); }
    c.restore();
    c.strokeStyle = "#120a10"; c.lineWidth = 9; arch(); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(wx, wt); c.lineTo(wx, wb); c.stroke();
    c.fillStyle = "#3a2622"; c.fillRect(wx - rr - 10, wb, ww + 20, 8); c.fillStyle = "rgba(160,175,255,.18)"; c.fillRect(wx - rr - 10, wb, ww + 20, 1.5);
    const shelf = (x0, x1) => { const top = H * .3, bot = H * .9, sh = (bot - top) / 7; c.fillStyle = "#2a1915"; c.fillRect(x0, top - 10, x1 - x0, bot - top + 10);
      for (let r = 0; r < 7; r++) { const y = top + r * sh; let x = x0 + 4; while (x < x1 - 6) { if (Math.random() < .07) { x += 7; continue; } const bw = R(4, 10), bh = sh * R(.55, .88), col = ["#5b2a2e", "#7a4b2a", "#2f4a4f", "#3d3550", "#6b5a3a", "#4a2f3a", "#33402f", "#6e3b2f"][Math.random() * 8 | 0];
          c.fillStyle = col; c.fillRect(x, y + sh - bh - 4, bw, bh); c.fillStyle = "rgba(255,220,170,.12)"; c.fillRect(x, y + sh - bh - 4, 1.2, bh); c.fillStyle = "rgba(220,180,110,.45)"; c.fillRect(x, y + sh - bh * .75, bw, 1.2); x += bw + R(0, 1.5); }
        c.fillStyle = "#3a231c"; c.fillRect(x0, y + sh - 4, x1 - x0, 5); }
      c.fillStyle = lin(c, 0, top, 0, bot, [[0, "rgba(0,0,0,.1)"], [1, "rgba(0,0,0,.45)"]]); c.fillRect(x0, top - 10, x1 - x0, bot - top + 10); };
    shelf(0, W * .27); shelf(W * .73, W);
    c.fillStyle = "#100909"; c.fillRect(0, H * .9, W, H);
    c.fillStyle = "#2b1a14"; c.fillRect(W * .16, dy, W * .68, H); c.fillStyle = "#3c261c"; c.fillRect(W * .15, dy - 6, W * .7, 8); c.fillStyle = "rgba(255,200,140,.12)"; c.fillRect(W * .15, dy - 6, W * .7, 1.5);
    SCENES.grimoire.book(c, W * .55, dy - 16, W * .11, 0, "#4a2a30", -1);
    c.fillStyle = "#e9dcc0"; c.fillRect(W * .27, dy - 34, 9, 28); c.fillStyle = "#d8c9a6"; c.fillRect(W * .27 + 6, dy - 34, 3, 28); c.fillStyle = "#6b4a2a"; c.fillRect(W * .26, dy - 8, 13, 3);
    c.fillStyle = "#151020"; c.beginPath(); c.ellipse(W * .76, dy - 8, 8, 7, 0, 0, TAU); c.fill(); c.strokeStyle = "#d9d0c0"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(W * .76, dy - 12); c.quadraticCurveTo(W * .79, dy - 32, W * .82, dy - 46); c.stroke();
    [["#3d3550", 30], ["#6e3b2f", 26], ["#2f4a4f", 28]].forEach(([col, w], i) => { c.fillStyle = col; c.fillRect(W * .33 + i * 2, dy - 14 - i * 8, w, 8); c.fillStyle = "rgba(230,215,180,.5)"; c.fillRect(W * .33 + i * 2 + w - 3, dy - 13 - i * 8, 2, 6); });
    grain(c, W, H, 1400, "255,230,200", .03); },
  draw(s, t, dt){ const {ctx:c, W, H} = s, {wx, ww, wb} = this.geo(W, H), rr = ww / 2, dy = H * .86; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    c.save(); c.globalCompositeOperation = "lighter";
    const a = .07 + .025 * Math.sin(t * .4), x0 = wx - rr * .9, x1 = wx + rr * .9; c.fillStyle = lin(c, 0, wb, 0, H, [[0, `rgba(150,170,255,${a})`], [1, "rgba(150,170,255,0)"]]); c.beginPath(); c.moveTo(x0, wb); c.lineTo(x1, wb); c.lineTo(W * .58, H); c.lineTo(-W * .05, H); c.fill();
    s.D.forEach(o => { o.y -= .004 * dt; if (o.y < 0) o.y = 1; const yy = wb + o.y * (H - wb), u = o.y, xl = x0 + (-W * .05 - x0) * u, xr = x1 + (W * .58 - x1) * u, x = xl + (xr - xl) * (((o.x + Math.sin(t * .3 + o.p) * .05) % 1 + 1) % 1); c.fillStyle = `rgba(220,225,255,${.25 + .4 * (.5 + .5 * Math.sin(t * 1.2 + o.p))})`; c.beginPath(); c.arc(x, yy, o.r, 0, TAU); c.fill(); });
    const fx = W * .27 + 4.5, fy = dy - 34, f = 1 + .12 * Math.sin(t * 11) + .08 * Math.sin(t * 17.3); glow(c, fx, fy - 6, W * .32 * f, "255,170,90", .2); glow(c, fx, fy - 6, 18 * f, "255,210,140", .7);
    c.fillStyle = "rgba(255,235,180,.95)"; c.beginPath(); c.moveTo(fx, fy - 15 * f); c.quadraticCurveTo(fx + 4.5, fy - 5, fx, fy); c.quadraticCurveTo(fx - 4.5, fy - 5, fx, fy - 15 * f); c.fill();
    const bx = W * .55, by = dy - 14; glow(c, bx, by - 6, 44 + 8 * Math.sin(t * 1.3), "140,220,255", .28);
    if (Math.random() < dt * 2.2) s.ru.push({x:R(-1, 1) * W * .08, t0:t, g:Math.random() * 4 | 0, p:R(0, TAU)});
    s.ru = s.ru.filter(o => { const k = (t - o.t0) / 5; if (k > 1) return false; const x = bx + o.x + Math.sin(t * 1.4 + o.p) * 8, y = by - k * H * .22, al = Math.sin(k * Math.PI); c.strokeStyle = `rgba(170,235,255,${al})`; c.lineWidth = 1.2; c.beginPath();
      if (o.g === 0) { c.moveTo(x - 3, y - 4); c.lineTo(x + 3, y); c.lineTo(x - 3, y + 4); } else if (o.g === 1) c.arc(x, y, 3, 0, Math.PI); else if (o.g === 2) { c.moveTo(x - 3, y); c.lineTo(x + 3, y); c.moveTo(x, y - 3); c.lineTo(x, y + 3); } else c.arc(x, y, 2, 0, TAU);
      c.stroke(); glow(c, x, y, 8, "150,225,255", .35 * al); return true; });
    s.B.forEach(o => glow(c, o.x * W, o.y * H + Math.sin(t * .6 + o.p) * 8 + o.w * W * .9, o.w * W * 1.2, "150,200,255", .16));
    c.restore();
    s.B.forEach(o => { if (o.flip < 0 && t > o.next) o.flip = 0; if (o.flip >= 0) { o.flip += dt / .9; if (o.flip >= 1) { o.flip = -1; o.next = t + R(4, 9); } }
      this.book(c, o.x * W, o.y * H + Math.sin(t * .6 + o.p) * 8, o.w * W, Math.sin(t * .4 + o.p) * .08, o.col, o.flip); }); }},

 iles:{n:"Îles du ciel", cat:"Légendes", tone:"light", top:"#c3cdea",
  init(s){ s.I = [{k:"i1", x:.17, y:.25, w:.3, p:1.7, kind:1}, {k:"i2", x:.9, y:.15, w:.18, p:3.1, kind:2}, {k:"i0", x:.6, y:.42, w:.62, p:0, kind:0}]; s.birds = null; s.nb = 3; s.mo = Array.from({length:30}, () => ({x:R(0, 1), y:R(.2, .9), p:R(0, TAU), v:R(.004, .01)})); },
  isle(c, w, h, kind){ const ty = h * .3, pts = [];
    for (let i = 0; i <= 14; i++) { const u = i / 14, d = Math.pow(Math.sin(u * Math.PI), .7); pts.push([w * (.05 + .9 * u), ty + h * .04 + d * h * .62 * (i % 2 ? R(.7, .85) : R(.9, 1.05))]); }
    const shape = () => { c.beginPath(); c.moveTo(w * .03, ty); pts.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(w * .97, ty); c.closePath(); };
    c.fillStyle = lin(c, 0, ty, 0, h, [[0, "#7b6a80"], [.55, "#8a6f80"], [1, "#e0a48e"]]); shape(); c.fill();
    c.save(); shape(); c.clip(); c.fillStyle = "rgba(60,45,75,.25)"; c.fillRect(w * .55, ty, w * .5, h);
    c.strokeStyle = "rgba(60,45,70,.3)"; c.lineWidth = 1; for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(0, ty + k * h * .07); c.lineTo(w, ty + k * h * .07 + R(-3, 3)); c.stroke(); } c.restore();
    c.strokeStyle = "rgba(80,95,60,.6)"; c.lineWidth = 1.2; for (let i = 0; i < 8; i++) { const x = w * R(.15, .85); c.beginPath(); c.moveTo(x, ty + h * .05); c.quadraticCurveTo(x + R(-8, 8), ty + h * .22, x + R(-5, 5), ty + h * R(.22, .42)); c.stroke(); }
    c.fillStyle = "#5f8450"; c.beginPath(); c.moveTo(w * .03, ty); c.quadraticCurveTo(w * .5, ty + h * .1, w * .97, ty); c.lineTo(w * .97, ty + 4); c.quadraticCurveTo(w * .5, ty + h * .12, w * .03, ty + 4); c.fill();
    c.fillStyle = "#7fa36a"; c.beginPath(); c.ellipse(w / 2, ty, w * .47, h * .055, 0, 0, TAU); c.fill(); c.fillStyle = "#a3c585"; c.beginPath(); c.ellipse(w * .45, ty - h * .015, w * .38, h * .032, 0, 0, TAU); c.fill();
    if (kind === 0) { const ax = w * .68, aw = w * .15, ah = h * .2; c.fillStyle = "#dccfc2"; c.fillRect(ax - aw / 2, ty - ah, aw * .18, ah); c.fillRect(ax + aw / 2 - aw * .18, ty - ah * .62, aw * .18, ah * .62); c.strokeStyle = "#dccfc2"; c.lineWidth = aw * .16; c.beginPath(); c.arc(ax, ty - ah, aw * .41, Math.PI, Math.PI * 1.55); c.stroke(); c.fillStyle = "rgba(110,95,110,.35)"; c.fillRect(ax - aw / 2 + aw * .12, ty - ah, aw * .06, ah); c.fillStyle = "#dccfc2"; c.fillRect(ax + aw * .05, ty - 4, aw * .3, 4);
      tree(c, w * .26, ty, h * .52, "#4f7547", -.05); tree(c, w * .4, ty, h * .32, "#5d8452", .1); }
    if (kind === 1) tree(c, w * .55, ty, h * .55, "#56804c", .05);
    if (kind === 2) { c.fillStyle = "#dccfc2"; c.fillRect(w * .45, ty - h * .24, w * .09, h * .24); c.fillRect(w * .41, ty - h * .26, w * .17, h * .03); } },
  base(c, W, H){
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#c3cdea"], [.3, "#e8d3dc"], [.55, "#fad8bd"], [.68, "#ffe6c4"], [1, "#e9c9c6"]]); c.fillRect(0, 0, W, H);
    glow(c, W * .42, H * .69, W * .9, "255,236,200", .9); c.fillStyle = "rgba(255,250,235,.95)"; c.beginPath(); c.arc(W * .42, H * .69, Math.min(W * .07, 30), 0, TAU); c.fill();
    [[.3, .53, .1], [.8, .57, .07], [.07, .6, .06]].forEach(([x, y, w]) => { c.fillStyle = "rgba(190,165,200,.45)"; c.beginPath(); c.ellipse(W * x, H * y, W * w, W * w * .12, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(W * (x - w), H * y); c.quadraticCurveTo(W * x, H * y + W * w * 1.1, W * (x + w), H * y); c.fill(); });
    c.fillStyle = lin(c, 0, H * .7, 0, H, [[0, "#fde9dc"], [.4, "#efd1d6"], [1, "#c9b6d4"]]); c.fillRect(0, H * .72, W, H);
    for (let i = 0; i < 22; i++) cloud(c, R(-.1, 1.1) * W, H * R(.72, .78), R(.25, .45) * W, H * .035, "255,240,235", .55);
    for (let i = 0; i < 18; i++) cloud(c, R(-.1, 1.1) * W, H * R(.84, .95), R(.3, .5) * W, H * .04, "235,210,225", .5);
    grain(c, W, H, 1200, "120,90,110", .03); },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    drift(c, strip(s, "ih", H * .07, "255,255,255", .3, 6), t * .004 * W, H * .5, W, H * .07);
    s.I.forEach(o => { const w = o.w * W, h = w * .9, sp = s.spr(o.k, w, h, (x, ww, hh) => this.isle(x, ww, hh, o.kind)), x = o.x * W - w / 2, y = o.y * H - h * .3 + Math.sin(t * .35 + o.p) * 6;
      if (o.kind === 0) { const fx = x + w * .9, fy = y + h * .31, fh = H * .75 - fy; c.fillStyle = lin(c, 0, fy, 0, fy + fh, [[0, "rgba(240,248,255,.9)"], [1, "rgba(240,248,255,.1)"]]); c.fillRect(fx - 4, fy, 8, fh);
        c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 1; for (let k = 0; k < 10; k++) { const yy = fy + ((t * 60 + k * fh / 10) % fh), xx = fx - 3 + (k % 4) * 2; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + 12); c.stroke(); }
        c.save(); c.globalCompositeOperation = "lighter"; glow(c, fx, fy + fh, 34 + 4 * Math.sin(t * 2), "255,255,255", .45); c.restore(); }
      c.drawImage(sp, x, y, w, h); });
    c.save(); c.globalCompositeOperation = "lighter"; s.mo.forEach(o => { o.y -= o.v * dt; if (o.y < .05) { o.y = .9; o.x = R(0, 1); } glow(c, (o.x + Math.sin(t * .4 + o.p) * .03) * W, o.y * H, 5, "255,240,210", .35 + .3 * Math.sin(t * 1.5 + o.p)); }); c.restore();
    if (!s.birds && t > s.nb) s.birds = {t0:t, y:R(.1, .3) * H, n:4 + (Math.random() * 3 | 0)}; if (s.birds) { const k = (t - s.birds.t0) / 18; if (k > 1) { s.birds = null; s.nb = t + R(10, 22); } else for (let i = 0; i < s.birds.n; i++) { const bx = (1.1 - k * 1.2) * W + i * 13, by = s.birds.y + (i % 2) * 9 + Math.sin(t + i) * 3, f = Math.sin(t * 8 + i) * 4; c.strokeStyle = "rgba(90,70,95,.6)"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(bx - 6, by - f); c.quadraticCurveTo(bx - 3, by - 2, bx, by); c.quadraticCurveTo(bx + 3, by - 2, bx + 6, by - f); c.stroke(); } }
    drift(c, strip(s, "if", H * .12, "255,238,235", .55, 7), t * .01 * W, H * .8, W, H * .12); }},

 foret:{n:"Forêt ancienne", cat:"Légendes", tone:"light", top:"#eef3dc",
  init(s){ s.S = Array.from({length:60}, () => ({x:R(0, 1), y:R(.15, 1), p:R(0, TAU), v:R(.004, .012), r:R(.6, 1.8)})); s.L = Array.from({length:9}, () => ({x:R(0, 1), y:R(-1, 1), a:R(0, TAU), v:R(.02, .04), c:Math.random() < .5 ? "176,170,80" : "205,160,70"})); s.M = [0, 1].map(() => ({p:R(0, TAU), x:R(.35, .65), y:R(.45, .72)})); s.fr = Array.from({length:12}, (_, i) => ({x:(i + R(0, .6)) / 12, h:R(.07, .13), d:Math.random() < .5 ? -1 : 1})); },
  base(c, W, H){
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#eef3dc"], [.35, "#d9e4bc"], [.7, "#a9bf8a"], [1, "#6d8a55"]]); c.fillRect(0, 0, W, H);
    glow(c, W * .62, H * .05, W * 1.1, "255,252,225", .9);
    const trunk = (x, w, col, moss) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w * .5, -10); c.lineTo(x + w * .5, -10); c.lineTo(x + w * .55, H * .9); c.quadraticCurveTo(x + w * 1.1, H * .95, x + w * 1.3, H * .97); c.lineTo(x - w * 1.3, H * .97); c.quadraticCurveTo(x - w * 1.1, H * .95, x - w * .55, H * .9); c.fill();
      if (moss) { c.strokeStyle = "rgba(0,0,0,.2)"; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const bx = x + R(-.4, .4) * w; c.beginPath(); c.moveTo(bx, 0); c.bezierCurveTo(bx + R(-6, 6), H * .3, bx + R(-6, 6), H * .6, bx + R(-4, 4), H * .9); c.stroke(); }
        for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(${R(90, 130) | 0},${R(130, 160) | 0},${R(60, 80) | 0},.6)`; c.beginPath(); c.ellipse(x + R(-.5, .5) * w, H * R(.35, .93), R(2, 6), R(4, 12), 0, 0, TAU); c.fill(); }
        c.fillStyle = "rgba(255,250,210,.22)"; c.fillRect(x + w * .22, 0, w * .12, H * .9); } };
    [[.08, .035], [.3, .03], [.47, .04], [.66, .03], [.8, .035], [.95, .03]].forEach(([x, w]) => trunk(W * x, W * w, "rgba(160,180,145,.5)"));
    c.fillStyle = lin(c, 0, H * .45, 0, H, [[0, "rgba(240,245,225,0)"], [1, "rgba(240,245,225,.5)"]]); c.fillRect(0, H * .45, W, H * .55);
    [[.22, .07], [.56, .055], [.76, .075]].forEach(([x, w]) => trunk(W * x, W * w, "rgba(98,122,88,.82)"));
    c.fillStyle = lin(c, 0, H * .5, 0, H, [[0, "rgba(235,242,220,0)"], [.4, "rgba(235,242,220,.32)"], [1, "rgba(235,242,220,.2)"]]); c.fillRect(0, H * .5, W, H * .5);
    trunk(W * .03, W * .2, "#3c4a32", true); trunk(W * .98, W * .16, "#36442f", true);
    for (let k = 0; k < 9; k++) { const left = k < 5, cx = (left ? R(-.05, .3) : R(.72, 1.05)) * W, cy = R(-.02, .1) * H, cr = R(.07, .13) * W; for (let i = 0; i < 70; i++) { const a = R(0, TAU), d = Math.sqrt(Math.random()) * cr, x = cx + Math.cos(a) * d * 1.3, y = cy + Math.sin(a) * d * .8, lit = Math.sin(a) < -.2 && Math.cos(a) > -.2 && d > cr * .5; c.fillStyle = lit ? `rgba(${R(120, 150) | 0},${R(160, 185) | 0},${R(80, 100) | 0},${R(.55, .8)})` : `rgba(${R(40, 65) | 0},${R(72, 98) | 0},${R(40, 58) | 0},${R(.55, .85)})`; c.beginPath(); c.ellipse(x, y, R(3, 7), R(2, 4.5), R(0, TAU), 0, TAU); c.fill(); } }
    c.fillStyle = lin(c, 0, H * .9, 0, H, [[0, "#6b8a4c"], [1, "#4a6337"]]); c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * .93); c.quadraticCurveTo(W * .5, H * .88, W, H * .93); c.lineTo(W, H); c.fill();
    [[.2, .945], [.26, .95], [.79, .942]].forEach(([x, y]) => { c.fillStyle = "#efe2bf"; c.fillRect(W * x - 1.5, H * y - 7, 3, 7); c.beginPath(); c.ellipse(W * x, H * y - 7, 7, 5, 0, Math.PI, TAU); c.fill(); });
    grain(c, W, H, 1500, "60,70,40", .04); },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    c.save(); c.globalCompositeOperation = "lighter"; const sh = Math.sin(t * .07) * .05;
    for (let i = 0; i < 5; i++) { const x0 = W * (.38 + i * .13 + sh), a = .1 + .05 * Math.sin(t * .45 + i * 1.3); c.fillStyle = lin(c, x0, 0, x0 - W * .4, H, [[0, `rgba(255,250,205,${a})`], [1, "rgba(255,250,205,0)"]]); c.beginPath(); c.moveTo(x0, -10); c.lineTo(x0 + W * .06, -10); c.lineTo(x0 - W * .32, H); c.lineTo(x0 - W * .48, H); c.fill(); }
    s.S.forEach(o => { o.y -= o.v * dt; if (o.y < .05) { o.y = 1; o.x = R(0, 1); } glow(c, (o.x + Math.sin(t * .3 + o.p) * .04) * W, o.y * H, o.r * 5, "255,250,200", (.35 + .4 * (.5 + .5 * Math.sin(t * 1.4 + o.p))) * .5); });
    s.M.forEach((o, i) => glow(c, W * (o.x + Math.sin(t * .23 + o.p) * .25), H * (o.y + Math.sin(t * .37 + o.p * 2) * .08), 16, "170,210,255", .35)); c.restore();
    s.L.forEach(o => { o.y += o.v * dt; o.x += Math.sin(t * .8 + o.a) * .012 * dt; o.a += dt * 1.3; if (o.y > 1.03) { o.y = -.03; o.x = R(0, 1); } c.save(); c.translate(o.x * W, o.y * H); c.rotate(o.a); c.scale(1, Math.abs(Math.sin(o.a)) * .7 + .3); c.fillStyle = `rgba(${o.c},.85)`; c.beginPath(); c.ellipse(0, 0, 5, 2.4, 0, 0, TAU); c.fill(); c.restore(); });
    s.M.forEach((o, i) => { const x = W * (o.x + Math.sin(t * .23 + o.p) * .25), y = H * (o.y + Math.sin(t * .37 + o.p * 2) * .08) + Math.sin(t * 2.3 + i) * 4, f = Math.abs(Math.sin(t * 13 + i)) * .8 + .2; c.fillStyle = "rgba(200,225,255,.95)"; [-1, 1].forEach(sx => { c.beginPath(); c.ellipse(x + sx * 4 * f, y - 1, 4.5 * f, 3.2, sx * .5, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + sx * 3 * f, y + 3, 3 * f, 2.2, -sx * .4, 0, TAU); c.fill(); }); });
    s.fr.forEach(o => { const bx = o.x * W, by = H * 1.005, h = o.h * H, sw = wind(t * .7, o.x) * .25 * o.d, P = u => { const a = -Math.PI / 2 + o.d * .5 * u + sw * u; return [bx + Math.cos(a) * h * u * .9 + o.d * u * u * h * .3, by + Math.sin(a) * h * u]; };
      c.strokeStyle = "rgba(55,85,40,.9)"; c.fillStyle = "rgba(75,110,55,.9)"; c.lineWidth = 1.4; c.beginPath(); for (let k = 0; k <= 10; k++) { const [x, y] = P(k / 10); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      for (let k = 2; k < 10; k++) { const [x, y] = P(k / 10), l = h * .14 * (1 - k / 12); [-1, 1].forEach(sd => { c.beginPath(); c.ellipse(x + sd * l * .5, y, l * .55, l * .18, sd * .5 + sw, 0, TAU); c.fill(); }); } }); }},

 neige:{n:"Col enneigé", cat:"Légendes", tone:"light", top:"#b7c8de",
  geo(W, H){ return {cx:W * .3, cy:H * .79, w:W * .16}; },
  init(s){ s.F = Array.from({length:150}, () => { const z = Math.random(); return {x:R(0, 1), y:R(0, 1), z, r:.7 + z * 2.2, v:.03 + z * .06, p:R(0, TAU)}; }); s.sm = []; },
  base(c, W, H){ const {cx, cy, w} = SCENES.neige.geo(W, H), h = w * .55;
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#b7c8de"], [.4, "#d6dfea"], [.6, "#ece9e6"], [1, "#e3e8ef"]]); c.fillRect(0, 0, W, H); glow(c, W * .78, H * .32, W * .7, "255,244,225", .65);
    const pk = {sh:"#8d9cb3", lt:"#a9b6c9", ssh:"#cdd6e3", slt:"#f8f9fb"};
    c.globalAlpha = .55; peak(c, W * .15, H * .31, W * .8, H * .58, pk); peak(c, W * .88, H * .27, W * .9, H * .58, pk); c.globalAlpha = 1;
    peak(c, W * .52, H * .33, W * .95, H * .6, {sh:"#6f7f99", lt:"#93a2ba", ssh:"#c3cddc", slt:"#fbfcfd"});
    c.fillStyle = lin(c, 0, H * .48, 0, H * .62, [[0, "rgba(230,236,244,0)"], [.6, "rgba(230,236,244,.6)"], [1, "rgba(230,236,244,.4)"]]); c.fillRect(0, H * .48, W, H * .14);
    for (let i = 0; i < 40; i++) pine(c, R(0, W), H * R(.6, .62), H * R(.035, .06), "#7489a4", null);
    ridge(c, W, H, .63, H * .015, 6, 1, "#dfe6ee");
    for (let i = 0; i < 30; i++) pine(c, R(0, W), H * R(.66, .69), H * R(.05, .08), "#556b88", "rgba(245,248,252,.9)");
    c.fillStyle = lin(c, 0, H * .7, 0, H, [[0, "#f3f6fa"], [1, "#dde5ee"]]); c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * .74); c.bezierCurveTo(W * .3, H * .7, W * .6, H * .78, W, H * .73); c.lineTo(W, H); c.fill();
    c.strokeStyle = "rgba(160,175,200,.35)"; c.lineWidth = 1; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(0, H * (.8 + i * .04)); c.bezierCurveTo(W * .3, H * (.78 + i * .04), W * .6, H * (.83 + i * .04), W, H * (.79 + i * .04)); c.stroke(); }
    c.fillStyle = "#5e4838"; c.fillRect(cx - w / 2, cy - h, w, h); c.fillStyle = "#4a382b"; for (let y = cy - h + 4; y < cy; y += 5) c.fillRect(cx - w / 2, y, w, 1); c.fillStyle = "#3b2c22"; c.fillRect(cx + w * .22, cy - h - w * .38, w * .1, w * .3); c.fillRect(cx + w * .12, cy - h * .6, w * .16, h * .6);
    c.fillStyle = "#fbfcfd"; c.beginPath(); c.moveTo(cx - w * .65, cy - h + 2); c.lineTo(cx, cy - h - w * .42); c.lineTo(cx + w * .65, cy - h + 2); c.quadraticCurveTo(cx, cy - h - 6, cx - w * .65, cy - h + 2); c.fill(); c.fillStyle = "rgba(170,185,210,.6)"; c.beginPath(); c.moveTo(cx, cy - h - w * .42); c.lineTo(cx + w * .65, cy - h + 2); c.lineTo(cx + w * .5, cy - h + 3); c.closePath(); c.fill();
    c.fillStyle = "#fbfcfd"; c.fillRect(cx + w * .21, cy - h - w * .4, w * .12, 4);
    c.fillStyle = "#f5f7fa"; c.beginPath(); c.ellipse(cx, cy + 2, w * .75, 6, 0, 0, TAU); c.fill();
    pine(c, W * .88, H * .86, H * .3, "#3f5470", "#f6f8fb"); pine(c, W * .7, H * .8, H * .16, "#465c78", "#f6f8fb"); pine(c, W * .06, H * .92, H * .24, "#3b4f69", "#f6f8fb");
    grain(c, W, H, 1200, "90,100,130", .04); },
  draw(s, t, dt){ const {ctx:c, W, H} = s, {cx, cy, w} = this.geo(W, H), h = w * .55; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    drift(c, strip(s, "nc", H * .1, "255,255,255", .45, 7), t * .008 * W, H * .44, W, H * .1);
    const fl = .8 + .2 * Math.sin(t * 6.1) * Math.sin(t * 2.3); c.save(); c.globalCompositeOperation = "lighter"; glow(c, cx - w * .2, cy - h * .5, 20, "255,180,90", .45 * fl); c.restore();
    c.fillStyle = `rgba(255,205,120,${.9 * fl})`; c.fillRect(cx - w * .3, cy - h * .7, w * .18, h * .34); c.fillStyle = "#3b2c22"; c.fillRect(cx - w * .21 - .5, cy - h * .7, 1.2, h * .34); c.fillRect(cx - w * .3, cy - h * .53 - .5, w * .18, 1.2);
    const chx = cx + w * .27, chy = cy - h - w * .4;
    if (Math.random() < dt * 4) s.sm.push({t0:t, p:R(0, TAU)});
    s.sm = s.sm.filter(o => { const k = (t - o.t0) / 7; if (k > 1) return false; const x = chx + k * W * .14 + Math.sin(t * .8 + o.p) * 6 * k, y = chy - k * H * .14, r = 4 + k * 22; c.fillStyle = rad(c, x, y, r, [[0, `rgba(215,222,235,${.55 * (1 - k)})`], [1, "rgba(215,222,235,0)"]]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); return true; });
    const gust = Math.max(0, Math.sin(t * .18)) ** 3;
    s.F.forEach(o => { o.y += o.v * dt; o.x += (Math.sin(t * .5 + o.p) * .01 + .01 + gust * .08 * o.z) * dt; if (o.y > 1.02) { o.y = -.02; o.x = R(-.1, 1); } if (o.x > 1.05) o.x -= 1.1; const x = o.x * W, y = o.y * H;
      c.fillStyle = `rgba(130,145,175,${.22 + o.z * .2})`; c.beginPath(); c.arc(x + .7, y + .7, o.r, 0, TAU); c.fill(); c.fillStyle = `rgba(255,255,255,${.8 + o.z * .2})`; c.beginPath(); c.arc(x, y, o.r, 0, TAU); c.fill(); }); }},

 halte:{n:"Halte du soir", cat:"Légendes", tone:"dark", top:"#121a37",
  geo(W, H){ return {ix:W * .68, iy:H * .715, iw:W * .2}; },
  init(s){ s.st = Array.from({length:110}, () => ({x:R(0, 1), y:Math.pow(Math.random(), 1.5) * .42, r:R(.3, 1.1), p:R(0, TAU), f:R(.5, 2)})).filter(o => !(o.x < .34 && o.y > .36)); s.F = Array.from({length:22}, () => ({x:R(0, 1), y:R(.76, .98), p:R(0, TAU), f:R(.5, 1.2)})); s.sm = []; s.g = Array.from({length:70}, () => ({x:R(0, 1), h:R(.02, .05)})); s.shoot = null; s.next = 4; },
  base(c, W, H){ const {ix, iy, iw} = SCENES.halte.geo(W, H), ih = iw * .62;
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#121a37"], [.3, "#27305f"], [.48, "#56497a"], [.6, "#c98272"], [.665, "#f2b47c"], [.672, "#2b2646"], [1, "#141226"]]); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${R(.08, .3)})`; c.beginPath(); c.arc(R(0, W), Math.pow(Math.random(), 1.5) * H * .42, R(.2, .6), 0, TAU); c.fill(); }
    glow(c, W * .4, H * .66, W * .8, "255,190,130", .35);
    ridge(c, W, H, .665, H * .03, 3, 1.4, "#3b3458", .5); ridge(c, W, H, .7, H * .025, 2.2, 3, "#29243f", .4);
    c.fillStyle = "#1a1730"; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * .77); c.bezierCurveTo(W * .35, H * .72, W * .6, H * .76, W, H * .74); c.lineTo(W, H); c.fill();
    c.fillStyle = "rgba(125,108,145,.45)"; c.beginPath(); c.moveTo(W * .3, H); c.bezierCurveTo(W * .45, H * .88, W * .42, H * .8, ix - iw * .12, iy + 2); c.lineTo(ix + iw * .02, iy + 2); c.bezierCurveTo(W * .52, H * .8, W * .64, H * .9, W * .62, H); c.fill();
    const ink = "#17142a"; c.fillStyle = ink; c.fillRect(ix - iw / 2, iy - ih, iw, ih); c.beginPath(); c.moveTo(ix - iw * .62, iy - ih); c.lineTo(ix - iw * .1, iy - ih - iw * .45); c.lineTo(ix + iw * .4, iy - ih - iw * .45); c.lineTo(ix + iw * .62, iy - ih); c.fill(); c.fillRect(ix + iw * .18, iy - ih - iw * .62, iw * .1, iw * .25);
    c.fillRect(ix + iw * .5, iy - ih * .4, iw * .35, ih * .4); c.beginPath(); c.moveTo(ix + iw * .46, iy - ih * .4); c.lineTo(ix + iw * .9, iy - ih * .4); c.lineTo(ix + iw * .86, iy - ih * .62); c.lineTo(ix + iw * .5, iy - ih * .66); c.fill();
    c.strokeStyle = "rgba(255,190,140,.3)"; c.lineWidth = 1; c.beginPath(); c.moveTo(ix - iw * .62, iy - ih); c.lineTo(ix - iw * .1, iy - ih - iw * .45); c.lineTo(ix + iw * .4, iy - ih - iw * .45); c.stroke();
    c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.moveTo(ix - iw / 2, iy - ih * .7); c.lineTo(ix - iw * .8, iy - ih * .7); c.stroke();
    tree(c, W * .13, H * .84, H * .42, "#110e1f", .08);
    c.fillStyle = "#110e1f"; for (let i = 0; i < 6; i++) { const u = i / 5; c.fillRect(W * (.5 - u * .12), H * (.79 + u * .18) - 14 - u * 10, 3 + u * 2, 14 + u * 10); }
    c.strokeStyle = "#110e1f"; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 6; i++) { const u = i / 5, x = W * (.5 - u * .12) + 1, y = H * (.79 + u * .18) - 9 - u * 6; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    const px = W * .26, py = H * .93; c.fillRect(px, py - 52, 3, 52); c.beginPath(); c.moveTo(px - 22, py - 48); c.lineTo(px + 18, py - 50); c.lineTo(px + 27, py - 44); c.lineTo(px + 18, py - 38); c.lineTo(px - 22, py - 38); c.fill();
    grain(c, W, H, 1300, "255,220,200", .03); },
  draw(s, t, dt){ const {ctx:c, W, H} = s, {ix, iy, iw} = this.geo(W, H), ih = iw * .62; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    s.st.forEach(o => { c.fillStyle = `rgba(255,255,255,${.2 + .8 * (.5 + .5 * Math.sin(t * o.f + o.p))})`; c.beginPath(); c.arc(o.x * W, o.y * H, o.r, 0, TAU); c.fill(); });
    if (!s.shoot && t > s.next) s.shoot = {x:R(.4, 1.05) * W, y:R(0, .25) * H, t0:t, l:R(60, 120)}; if (s.shoot) { const k = (t - s.shoot.t0) / 1.1; if (k > 1) { s.shoot = null; s.next = t + R(7, 14); } else { const x = s.shoot.x - k * W * .5, y = s.shoot.y + k * H * .18; c.strokeStyle = lin(c, x, y, x + s.shoot.l, y - s.shoot.l * .38, [[0, `rgba(255,240,220,${Math.sin(k * Math.PI)})`], [1, "rgba(255,240,220,0)"]]); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s.shoot.l, y - s.shoot.l * .38); c.stroke(); } }
    const chx = ix + iw * .23, chy = iy - ih - iw * .62;
    if (Math.random() < dt * 3) s.sm.push({t0:t, p:R(0, TAU)});
    s.sm = s.sm.filter(o => { const k = (t - o.t0) / 8; if (k > 1) return false; const x = chx - k * W * .1 + Math.sin(t * .7 + o.p) * 6 * k, y = chy - k * H * .16, r = 3 + k * 20; c.fillStyle = rad(c, x, y, r, [[0, `rgba(150,140,180,${.35 * (1 - k)})`], [1, "rgba(150,140,180,0)"]]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); return true; });
    const fl = .8 + .12 * Math.sin(t * 5.3) + .08 * Math.sin(t * 11.7), ang = Math.sin(t * 1.1) * .14, lx0 = ix - iw * .76, ly0 = iy - ih * .7, lx = lx0 + Math.sin(ang) * 14, ly = ly0 + Math.cos(ang) * 14;
    c.save(); c.globalCompositeOperation = "lighter";
    [[-iw * .3, -ih * .58, 1], [iw * .05, -ih * .58, 1], [-iw * .3, -ih * .22, 1], [iw * .22, -ih * .22, 1], [iw * .12, -ih - iw * .2, .6], [iw * .68, -ih * .2, .7]].forEach(([dx, dy, k]) => { const x = ix + dx, y = iy + dy; glow(c, x, y, 26 * k, "255,170,90", .45 * fl); c.fillStyle = `rgba(255,205,130,${.85 * fl})`; c.fillRect(x - 4 * k, y - 5 * k, 8 * k, 10 * k); });
    glow(c, lx, ly, 64, "255,180,100", .26 * fl); glow(c, lx, ly, 12, "255,220,150", .95);
    s.F.forEach(o => { const a = Math.pow(Math.max(0, Math.sin(t * o.f + o.p)), 3); glow(c, (o.x + Math.sin(t * .2 + o.p) * .05) * W, (o.y + Math.cos(t * .25 + o.p) * .02) * H, 10, "255,230,140", a * .8); });
    c.restore();
    c.strokeStyle = "#17142a"; c.lineWidth = 1; c.beginPath(); c.moveTo(lx0, ly0); c.lineTo(lx, ly - 5); c.stroke(); c.fillStyle = "#17142a"; c.fillRect(lx - 4, ly - 7, 8, 2); c.fillRect(lx - 4, ly + 5, 8, 2);
    s.g.forEach(o => { const bx = o.x * W, s2 = wind(t, o.x) * o.h * H * .22; c.strokeStyle = "#0d0b19"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(bx, H); c.quadraticCurveTo(bx, H - o.h * H * .5, bx + s2, H - o.h * H); c.stroke(); }); }},

 lanternes:{n:"Lanternes sur le lac", cat:"Légendes", tone:"dark", top:"#090d2a",
  mk(fresh){ const z = R(.35, 1.2); return {x:R(.02, .98), y:fresh ? R(.64, .7) : R(-.05, .68), z, v:.006 + z * .01, p:R(0, TAU), a:fresh ? 0 : 1}; },
  init(s){ s.st = Array.from({length:140}, () => ({x:R(0, 1), y:Math.pow(Math.random(), 1.3) * .6, r:R(.3, 1.1), p:R(0, TAU), f:R(.5, 2)})); s.L = Array.from({length:34}, () => this.mk(false)); s.Fl = Array.from({length:9}, () => ({x:R(.05, .95), y:R(.72, .93), p:R(0, TAU)})); },
  base(c, W, H){ const hz = H * .66;
    c.fillStyle = lin(c, 0, 0, 0, hz, [[0, "#090d2a"], [.55, "#1a1d4c"], [.88, "#3b2d5a"], [1, "#6a4566"]]); c.fillRect(0, 0, W, hz);
    for (let i = 0; i < 110; i++) { c.fillStyle = `rgba(255,255,255,${R(.08, .35)})`; c.beginPath(); c.arc(R(0, W), Math.pow(Math.random(), 1.3) * H * .6, R(.2, .7), 0, TAU); c.fill(); }
    glow(c, W * .5, hz, W * .9, "255,160,110", .22);
    c.fillStyle = lin(c, 0, hz, 0, H, [[0, "#3a2a4e"], [.25, "#1a1840"], [1, "#060818"]]); c.fillRect(0, hz, W, H - hz);
    ridge(c, W, H, .66, H * .012, 9, 2, "#0b0c24", .6); for (let i = 0; i < 60; i++) { const x = R(0, W), h = R(4, 12); c.fillStyle = "#0b0c24"; c.beginPath(); c.moveTo(x - h * .3, hz); c.lineTo(x, hz - h); c.lineTo(x + h * .3, hz); c.fill(); }
    const px = W * .2; c.fillStyle = "#0b0c24"; c.fillRect(px - 10, hz - 16, 20, 16); c.beginPath(); c.moveTo(px - 17, hz - 15); c.quadraticCurveTo(px, hz - 22, px, hz - 28); c.quadraticCurveTo(px, hz - 22, px + 17, hz - 15); c.fill(); c.fillStyle = "rgba(255,190,120,.9)"; c.fillRect(px - 3, hz - 11, 6, 7);
    c.fillStyle = "rgba(255,180,110,.25)"; c.fillRect(px - 3, hz + 2, 6, 14);
    c.strokeStyle = "#04050f"; c.lineWidth = 1.4; for (let i = 0; i < 40; i++) { const x = (i < 20 ? R(0, .22) : R(.8, 1)) * W, h = R(.04, .11) * H; c.beginPath(); c.moveTo(x, H); c.quadraticCurveTo(x + R(-6, 6), H - h * .6, x + R(-10, 10), H - h); c.stroke(); }
    grain(c, W, H, 1300, "255,255,255", .03); },
  draw(s, t, dt){ const {ctx:c, W, H} = s, hz = H * .66; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    s.st.forEach(o => { c.fillStyle = `rgba(255,255,255,${.2 + .8 * (.5 + .5 * Math.sin(t * o.f + o.p))})`; c.beginPath(); c.arc(o.x * W, o.y * H, o.r, 0, TAU); c.fill(); });
    c.strokeStyle = "rgba(200,190,255,.12)"; c.lineWidth = 1; for (let i = 0; i < 18; i++) { const y = hz + 6 + i * (H - hz) / 18, x = (Math.sin(t * .3 + i * 1.9) * .5 + .5) * W, w = 20 + (i % 4) * 16; c.globalAlpha = .4 + .4 * Math.sin(t * .8 + i); c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke(); } c.globalAlpha = 1;
    c.save(); c.globalCompositeOperation = "lighter";
    const lamp = (x, y, r, al, fl) => { glow(c, x, y, r * 5, "255,160,80", .35 * al * fl); c.fillStyle = `rgba(255,205,130,${.95 * al})`; c.beginPath(); c.moveTo(x - r * .55, y - r * .7); c.lineTo(x + r * .55, y - r * .7); c.lineTo(x + r * .42, y + r * .7); c.lineTo(x - r * .42, y + r * .7); c.closePath(); c.fill(); c.fillStyle = `rgba(255,245,210,${.9 * al * fl})`; c.beginPath(); c.ellipse(x, y + r * .45, r * .25, r * .2, 0, 0, TAU); c.fill(); };
    s.Fl.forEach(o => { const x = o.x * W + Math.sin(t * .2 + o.p) * 6, y = o.y * H + Math.sin(t * .9 + o.p) * 1.5, r = 3 + (o.y - .7) * 20, fl = .85 + .15 * Math.sin(t * 5 + o.p); lamp(x, y, r, 1, fl); for (let k = 1; k < 6; k++) { c.fillStyle = `rgba(255,170,90,${.3 * (1 - k / 6)})`; c.fillRect(x - r * .5 + Math.sin(t * 2 + k + o.p) * 2, y + r + k * 3, r, 1.5); } });
    s.L.forEach(o => { o.y -= o.v * dt; o.x += Math.sin(t * .3 + o.p) * .002 * dt; o.a = Math.min(1, o.a + dt * .4); if (o.y < -.06) Object.assign(o, this.mk(true));
      const x = o.x * W, y = o.y * H, r = 2.5 + o.z * 5.5, al = o.a * Math.min(1, Math.max(0, (o.y + .06) / .16)), fl = .85 + .15 * Math.sin(t * 6 + o.p); lamp(x, y, r, al, fl);
      const d = hz - y; if (d > 0 && d < H * .35) { const ry = hz + d * .55, ra = al * (1 - d / (H * .35)) * .5; for (let k = 0; k < 3; k++) { c.fillStyle = `rgba(255,180,100,${ra * (1 - k * .3)})`; c.fillRect(x - r * .5 + Math.sin(t * 2 + o.p + k) * 2, ry + k * 3, r, 1.6); } } });
    c.restore(); }}
};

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
const SCENES = {
 ...LEGENDES,
 ...YAGURA,
 encre:{n:"Encre", cat:"Japon", tone:"light", top:"#f3ede2",
  init(s){ s.blooms = []; s.next = 0; },
  base(c, W, H){ c.fillStyle = "#f3ede2"; c.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(120,100,70,${R(.015, .05)})`; c.fillRect(R(0, W), R(0, H), R(.5, 1.6), R(.5, 1.6)); }
    ridge(c, W, H, .9, H * .09, 4, 1.3, "rgba(40,40,50,.10)"); ridge(c, W, H, .97, H * .06, 6, 4, "rgba(30,30,40,.16)"); },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    if (t > s.next) { s.blooms.push({x:R(.05, .95) * W, y:R(.35, .85) * H, t0:t, r:R(.25, .5) * W, red:Math.random() < .25}); s.next = t + R(2.5, 5); if (s.blooms.length > 6) s.blooms.shift(); }
    s.blooms.forEach(b => { const k = Math.min(1, (t - b.t0) / 9), a = (1 - k) * .16, r = b.r * (.25 + .75 * Math.sqrt(k)); c.fillStyle = rad(c, b.x, b.y, r, [[0, b.red ? `rgba(190,60,50,${a})` : `rgba(25,25,35,${a})`], [.7, b.red ? `rgba(190,60,50,${a * .4})` : `rgba(25,25,35,${a * .35})`], [1, "rgba(0,0,0,0)"]]); c.beginPath(); c.arc(b.x, b.y, r, 0, TAU); c.fill(); });
    const p = (t % 16) / 16, cx = W * .74, cy = H * .5, Rr = Math.min(W * .22, H * .36), a0 = -.5 + Math.floor(t / 16) * .7, sweep = TAU * .88 * Math.min(1, p * 2.4), fade = p > .8 ? 1 - (p - .8) * 5 : 1;
    for (let i = 0; i < 70; i++) { const u = i / 70; if (u * TAU * .88 > sweep) break; const a = a0 + u * TAU * .88, w = (8 + 16 * Math.sin(Math.min(1, u * 1.1) * Math.PI)) * (u > .85 ? (1 - u) * 6 : 1);
      c.strokeStyle = `rgba(28,28,36,${.5 * fade})`; c.lineWidth = Math.max(1, w); c.lineCap = "round"; c.beginPath(); c.arc(cx, cy, Rr + Math.sin(u * 9) * 3, a, a + TAU * .88 / 70 + .01); c.stroke();
      if (i % 3 === 0) { c.strokeStyle = `rgba(243,237,226,${.5 * fade})`; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, Rr + R(-w / 3, w / 3), a, a + .03); c.stroke(); } } }},
 nuit:{n:"Nuit étoilée", cat:"Nature", tone:"dark", top:"#070b1a",
  init(s){ s.st = Array.from({length:260}, () => { const band = Math.random() < .55, u = Math.random(); return {x:band ? u : R(0, 1), y:band ? .05 + u * .5 + R(-.07, .07) * (1 + Math.random()) : Math.pow(Math.random(), 1.4) * .75, r:R(.25, 1.3), p:R(0, TAU), f:R(.6, 2.2), c:Math.random() < .15 ? "255,220,190" : Math.random() < .2 ? "190,210,255" : "255,255,255"}; }); s.shoot = null; s.next = 2; },
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#050817"], [.55, "#101735"], [1, "#1c2246"]]); c.fillRect(0, 0, W, H);
    c.save(); c.translate(W * .5, H * .3); c.rotate(.55); for (let i = 0; i < 5; i++) { c.fillStyle = rad(c, R(-W * .4, W * .4), R(-20, 20), W * R(.25, .4), [[0, `rgba(${["150,140,220","120,160,230","200,150,210"][i % 3]},.07)`], [1, "rgba(0,0,0,0)"]]); c.fillRect(-W, -H, W * 2, H * 2); } c.restore();
    ridge(c, W, H, .9, H * .05, 3, 2, "#0b0f22"); tree(c, W * .78, H * .9, H * .22, "#080b1a", -.1); ridge(c, W, H, .96, H * .03, 7, 5, "#05070f"); },
  draw(s, t){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    for (let k = 0; k < 3; k++) { c.globalAlpha = .5 + .5 * Math.sin(t * .2 + k); for (let x = 0; x <= W; x += 4) { const y = H * (.22 + k * .045) + Math.sin(x / W * 3 + t * .22 + k) * 26 + Math.sin(x / W * 8 - t * .35 + k) * 7, h = 70 + 30 * Math.sin(x / W * 5 + t * .4 + k);
      c.fillStyle = lin(c, 0, y - h, 0, y, [[0, "rgba(0,0,0,0)"], [1, ["rgba(90,235,170,.10)","rgba(110,170,255,.08)","rgba(200,120,255,.07)"][k]]]); c.fillRect(x, y - h, 4, h); } } c.globalAlpha = 1;
    s.st.forEach(o => { const a = .3 + .7 * (.5 + .5 * Math.sin(t * o.f + o.p)); c.fillStyle = `rgba(${o.c},${a})`; c.beginPath(); c.arc(o.x * W, o.y * H, o.r, 0, TAU); c.fill(); });
    if (!s.shoot && t > s.next) s.shoot = {x:R(.35, 1.05) * W, y:R(0, .3) * H, t0:t, l:R(70, 130)}; if (s.shoot) { const k = (t - s.shoot.t0) / 1.2; if (k > 1) { s.shoot = null; s.next = t + R(5, 11); } else { const x = s.shoot.x - k * W * .55, y = s.shoot.y + k * H * .2; c.strokeStyle = lin(c, x, y, x + s.shoot.l, y - s.shoot.l * .38, [[0, `rgba(255,255,255,${Math.sin(k * Math.PI)})`], [1, "rgba(255,255,255,0)"]]); c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s.shoot.l, y - s.shoot.l * .38); c.stroke(); } } }},
 prairie:{n:"Prairie au crépuscule", cat:"Nature", tone:"light", top:"#f6dcae",
  init(s){ s.g = [0, 1, 2].map(L => Array.from({length:[90, 80, 55][L]}, () => ({x:R(-.03, 1.03), h:R(.06, .16) * (1 + L * .7), p:R(0, TAU), f:Math.random() < [.25, .45, .6][L] ? ["#fbf5e6","#f6d36d","#c7b6f2","#f5b3c4","#ffffff"][Math.random() * 5 | 0] : null}))); s.pol = Array.from({length:45}, () => ({x:R(0, 1), y:R(.3, 1), v:R(.008, .025), p:R(0, TAU), r:R(.6, 1.8)})); s.birds = null; s.nb = 6; },
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#f6dcae"], [.38, "#f5b98e"], [.62, "#d9938f"], [1, "#7a6c8c"]]); c.fillRect(0, 0, W, H); glow(c, W * .28, H * .52, W * .7, "255,240,205", .9);
    ridge(c, W, H, .63, H * .05, 4, .4, "rgba(170,130,160,.55)"); ridge(c, W, H, .69, H * .04, 6, 2.1, "rgba(130,110,150,.7)"); ridge(c, W, H, .76, H * .03, 5, 3.3, "#5f6684"); c.fillStyle = "#4a5470"; c.fillRect(0, H * .8, W, H * .2); },
  draw(s, t){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    if (!s.birds && t > s.nb) s.birds = {t0:t, y:R(.12, .3) * H, n:3 + (Math.random() * 3 | 0)}; if (s.birds) { const k = (t - s.birds.t0) / 16; if (k > 1) { s.birds = null; s.nb = t + R(10, 20); } else for (let i = 0; i < s.birds.n; i++) { const x = (-.1 + k * 1.2) * W - i * 14, y = s.birds.y + (i % 2) * 8 + Math.sin(t + i) * 3, f = Math.sin(t * 9 + i) * 4; c.strokeStyle = "rgba(70,60,80,.6)"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - 6, y - f); c.quadraticCurveTo(x - 3, y - 2, x, y); c.quadraticCurveTo(x + 3, y - 2, x + 6, y - f); c.stroke(); } }
    s.g.forEach((L, li) => { const base = H * [.82, .9, 1.01][li], col = ["rgba(70,85,105,.55)","rgba(52,66,84,.8)","rgba(34,44,58,.95)"][li];
      L.forEach(o => { const bx = o.x * W, sw = wind(t, o.x) * o.h * H * .18, tx = bx + sw, ty = base - o.h * H; c.strokeStyle = col; c.lineWidth = .8 + li * .5; c.beginPath(); c.moveTo(bx, base); c.quadraticCurveTo(bx + sw * .15, base - o.h * H * .55, tx, ty); c.stroke();
        if (o.f) { c.fillStyle = o.f; c.globalAlpha = .7 + li * .15; c.beginPath(); c.arc(tx, ty, 1.6 + li * .9, 0, TAU); c.fill(); c.globalAlpha = 1; } }); });
    s.pol.forEach(o => { o.y -= o.v * .016; if (o.y < -.03) { o.y = 1; o.x = R(0, 1); } c.fillStyle = `rgba(255,248,215,${.5 + .4 * Math.sin(t * 2 + o.p)})`; c.beginPath(); c.arc((o.x + Math.sin(t * .5 + o.p) * .03) * W, o.y * H, o.r, 0, TAU); c.fill(); }); }},
 sakura:{n:"Pétales", cat:"Japon", tone:"light", top:"#fbeef0",
  init(s){ s.P = Array.from({length:42}, () => { const z = R(.4, 1.3); return {x:R(0, 1), y:R(-1, 1), z, r:4 * z + 2, a:R(0, TAU), w:R(.7, 1.8), p:R(0, TAU)}; }); },
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#fbeef0"], [.6, "#f6e6ee"], [1, "#eadff0"]]); c.fillRect(0, 0, W, H); ridge(c, W, H, .82, H * .12, 2.5, 1, "rgba(190,170,200,.28)"); ridge(c, W, H, .9, H * .06, 5, 3, "rgba(170,150,185,.25)");
    const br = (x0, y0, x1, y1, w) => { c.strokeStyle = "#4b3a44"; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, y0 + (y1 - y0) * .2 + 18, x1, y1); c.stroke(); };
    br(W + 20, H * .05, W * .42, H * .16, 11); br(W * .72, H * .1, W * .58, H * .03, 5); br(W * .6, H * .145, W * .3, H * .26, 4); br(W * .85, H * .08, W * .8, H * .2, 4);
    const flower = (x, y, r, a) => { for (let i = 0; i < 5; i++) { const an = a + i / 5 * TAU; c.fillStyle = i % 2 ? "#f7c3d0" : "#fad4dd"; c.beginPath(); c.ellipse(x + Math.cos(an) * r * .6, y + Math.sin(an) * r * .6, r * .62, r * .42, an, 0, TAU); c.fill(); } c.fillStyle = "#e5839c"; c.beginPath(); c.arc(x, y, r * .22, 0, TAU); c.fill(); };
    for (let i = 0; i < 26; i++) { const u = Math.random(); flower(W * (.35 + u * .6) + R(-14, 14), H * (.04 + (1 - u) * .16) + R(-14, 18), R(5, 9), R(0, TAU)); } },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H); const g = Math.max(0, Math.sin(t * .2)) * .6;
    s.P.forEach(o => { o.y += (.025 + .03 * o.z) * dt; o.x += (wind(t, o.y) * .012 + g * .02) * dt; o.a += dt * o.w; if (o.y > 1.05 || o.x > 1.1) { o.y = -.05; o.x = R(-.1, 1); } const x = o.x * W, y = o.y * H, sq = Math.abs(Math.sin(t * o.w + o.p)) * .75 + .25;
      c.save(); c.translate(x, y); c.rotate(o.a); c.scale(1, sq); c.globalAlpha = .55 + .4 * (o.z / 1.3); c.fillStyle = "#f2a7bb"; c.beginPath(); c.moveTo(0, -o.r * .6); c.quadraticCurveTo(o.r, -o.r * .7, o.r * .9, 0); c.lineTo(o.r * .55, o.r * .15); c.lineTo(o.r * .9, o.r * .3); c.quadraticCurveTo(o.r, o.r * .7, 0, o.r * .6); c.quadraticCurveTo(-o.r * .9, 0, 0, -o.r * .6); c.fill(); c.restore(); }); c.globalAlpha = 1; }},
 lucioles:{n:"Lucioles", cat:"Nature", tone:"dark", top:"#08130f",
  init(s){ s.F = Array.from({length:44}, () => ({x:R(0, 1), y:R(.25, .98), p:R(0, TAU), f:R(.4, 1.2), vx:R(-.015, .015), vy:R(-.01, .008), z:R(.5, 1.2)})); },
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#08130f"], [.5, "#0f2119"], [1, "#152b20"]]); c.fillRect(0, 0, W, H); glow(c, W * .7, H * .12, W * .5, "200,230,210", .18);
    [[.06, "#0c1a14", 1.4], [.11, "#091510", 1], [.2, "#050d09", .7]].forEach(([w, col, sc], L) => { for (let i = 0; i < 6 - L; i++) { const x = (i + .3 * L) / (5 - L) * W + Math.sin(i * 7 + L) * 30, tw = W * w * sc; c.fillStyle = col; c.fillRect(x - tw / 2, 0, tw, H); c.beginPath(); c.ellipse(x, H * (.08 + L * .05), tw * 2.4, H * .12, 0, 0, TAU); c.fill(); } });
    c.fillStyle = "#040a07"; c.fillRect(0, H * .93, W, H * .07); },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    for (let k = 0; k < 2; k++) { const y = H * (.55 + k * .2) + Math.sin(t * .1 + k) * 10; c.fillStyle = lin(c, 0, y - 40, 0, y + 40, [[0, "rgba(180,210,190,0)"], [.5, "rgba(180,210,190,.06)"], [1, "rgba(180,210,190,0)"]]); c.fillRect(0, y - 40, W, 80); }
    s.F.forEach(o => { o.x += (o.vx + Math.sin(t * .35 + o.p) * .01) * dt; o.y += (o.vy + Math.cos(t * .27 + o.p) * .008) * dt; if (o.x < -.05) o.x = 1.05; if (o.x > 1.05) o.x = -.05; if (o.y < .2) o.y = .97; if (o.y > .99) o.y = .22;
      const blink = Math.pow(Math.max(0, Math.sin(t * o.f + o.p)), 4), a = .12 + .88 * blink; glow(c, o.x * W, o.y * H, 16 * o.z, "215,255,140", a * .9); c.fillStyle = `rgba(250,255,210,${a})`; c.beginPath(); c.arc(o.x * W, o.y * H, 1.4 * o.z, 0, TAU); c.fill(); }); }},
 vagues:{n:"Vagues", cat:"Japon", tone:"dark", top:"#0d1a2c",
  init(s){},
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#0d1a2c"], [.5, "#14294a"], [1, "#1c3c63"]]); c.fillRect(0, 0, W, H); glow(c, W * .72, H * .15, W * .45, "255,244,215", .35); c.fillStyle = "#fbf3dc"; c.beginPath(); c.arc(W * .72, H * .15, Math.min(W * .11, 48), 0, TAU); c.fill();
    c.strokeStyle = "rgba(160,200,240,.18)"; c.lineWidth = 1; for (let y = H * .42, r = 9; y < H * .55; y += r) for (let x = (y / r % 2) * r; x < W + r; x += r * 2) for (let k = 3; k > 0; k--) { c.beginPath(); c.arc(x, y, r * k / 3, Math.PI, TAU); c.stroke(); } },
  draw(s, t){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    for (let k = 0; k < 3; k++) { const y = H * (.1 + k * .09), x = ((t * (6 + k * 3) + k * 200) % (W + 300)) - 150; c.fillStyle = "rgba(220,230,245,.10)"; c.beginPath(); c.ellipse(x, y, 110 - k * 20, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + 50, y - 7, 60, 7, 0, 0, TAU); c.fill(); }
    for (let k = 0; k < 6; k++) { const y0 = H * (.55 + k * .085), sp = .22 + k * .1, amp = 7 + k * 3, col = ["#1b3a60","#20446d","#244f7c","#2a5a8b","#30669b","#3873ad"][k], Y = x => y0 + Math.sin(x / W * (4 + k) + t * sp + k * 1.3) * amp + Math.sin(x / W * 11 - t * sp * 1.5) * 2.5;
      c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 5) c.lineTo(x, Y(x)); c.lineTo(W, H); c.fill();
      c.fillStyle = "rgba(235,245,255,.55)"; for (let x = 0; x <= W; x += 7) { const y = Y(x), slope = Y(x + 3) - y; if (slope < -.6) { c.beginPath(); c.arc(x, y - 1, 1.6 + (k > 3 ? 1 : 0), 0, TAU); c.fill(); } }
      c.strokeStyle = "rgba(225,240,255,.3)"; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= W; x += 5) x ? c.lineTo(x, Y(x)) : c.moveTo(x, Y(x)); c.stroke(); } }},
 ciel:{n:"Ciel de l'heure", cat:"Nature", tone:"auto", top:"#7fb6ef",
  K:[[0,"#090e24","#1a2142"],[5,"#1b1d3d","#3d3560"],[6.3,"#f1a38c","#f8d7a8"],[8.5,"#7fb6ef","#d9ecff"],[16.5,"#6aa8ea","#d0e6ff"],[18.6,"#ee8a5e","#f8c784"],[20,"#3b2c5d","#df7b6b"],[21.4,"#101533","#2a2550"],[24,"#090e24","#1a2142"]],
  init(s){ s.st = Array.from({length:120}, () => ({x:R(0, 1), y:R(0, .62), r:R(.3, 1.2), p:R(0, TAU)})); s.cl = Array.from({length:7}, () => ({x:R(0, 1), y:R(.06, .4), w:R(.25, .5), v:R(.004, .01)})); },
  hour(){ const d = new Date(); return d.getHours() + d.getMinutes() / 60; },
  col(h){ const K = this.K, i = K.findIndex((x, j) => K[j + 1] && h < K[j + 1][0]), A = K[i], B = K[i + 1], k = (h - A[0]) / (B[0] - A[0]), m = (a, b) => "#" + [1, 3, 5].map(j => Math.round(parseInt(a.slice(j, j + 2), 16) * (1 - k) + parseInt(b.slice(j, j + 2), 16) * k).toString(16).padStart(2, "0")).join(""); return [m(A[1], B[1]), m(A[2], B[2])]; },
  dyn(){ const h = this.hour(); return {tone:h < 6.4 || h > 20.2 ? "dark" : "light", top:this.col(h)[0]}; },
  draw(s, t, dt){ const {ctx:c, W, H} = s, h = s.fast ? (t * 1) % 24 : this.hour(), [a, b] = this.col(h); c.fillStyle = lin(c, 0, 0, 0, H, [[0, a], [1, b]]); c.fillRect(0, 0, W, H);
    const night = h < 6 || h > 20.5 ? 1 : h < 7 ? 7 - h : h > 19.5 ? h - 19.5 : 0; if (night > 0) s.st.forEach(o => { c.fillStyle = `rgba(255,255,255,${night * (.35 + .65 * (.5 + .5 * Math.sin(t * 1.6 + o.p)))})`; c.beginPath(); c.arc(o.x * W, o.y * H, o.r, 0, TAU); c.fill(); });
    if (h > 5.6 && h < 19.6) { const u = (h - 5.6) / 14, sx = W * (.08 + .84 * u), sy = H * .6 - Math.sin(u * Math.PI) * H * .46; glow(c, sx, sy, 70, h < 8 || h > 17.5 ? "255,200,150" : "255,248,220", .95); c.fillStyle = "#fffaf0"; c.beginPath(); c.arc(sx, sy, 13, 0, TAU); c.fill(); }
    else { const mh = h < 6 ? h + 24 : h, u = (mh - 19.6) / 10.4, mx = W * (.1 + .8 * u), my = H * .52 - Math.sin(u * Math.PI) * H * .38; glow(c, mx, my, 50, "220,230,255", .35); c.fillStyle = "#eef1ff"; c.beginPath(); c.arc(mx, my, 11, 0, TAU); c.fill(); c.fillStyle = a; c.beginPath(); c.arc(mx + 5, my - 3, 10, 0, TAU); c.fill(); }
    const day = 1 - night; s.cl.forEach(o => { o.x += o.v * dt; if (o.x > 1.3) o.x = -.4; const x = o.x * W, y = o.y * H, w = o.w * W; c.fillStyle = `rgba(255,255,255,${.12 + .35 * day})`; [[0, 0, 1], [.25, -.4, .7], [-.25, -.25, .6], [.45, 0, .55]].forEach(([dx, dy, k]) => { c.beginPath(); c.ellipse(x + dx * w, y + dy * 14, w * .3 * k, 12 * k + 6, 0, 0, TAU); c.fill(); }); });
    ridge(c, W, H, .82, H * .06, 4, 1, `rgba(40,40,70,${.35 + .3 * night})`); ridge(c, W, H, .9, H * .04, 6, 3, `rgba(25,25,45,${.55 + .3 * night})`); }},
 dojo:{n:"Lumière du dojo", cat:"Japon", tone:"light", top:"#f6eedb",
  init(s){ s.D = Array.from({length:70}, () => ({x:R(0, 1), y:R(.1, 1), p:R(0, TAU), v:R(.004, .012), r:R(.5, 1.6)})); },
  base(c, W, H){ c.fillStyle = "#f6eedb"; c.fillRect(0, 0, W, H * .56); c.strokeStyle = "rgba(95,72,48,.6)"; c.lineWidth = 3.5; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(W * i / 4, 0); c.lineTo(W * i / 4, H * .56); c.stroke(); } c.lineWidth = 1.6; for (let i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(W * i / 16, 0); c.lineTo(W * i / 16, H * .56); c.stroke(); } for (let y = 0; y <= H * .56; y += H * .07) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.fillStyle = "#6b5236"; c.fillRect(0, H * .56, W, 8); c.fillStyle = lin(c, 0, H * .57, 0, H, [[0, "#d8c79a"], [1, "#c7b27f"]]); c.fillRect(0, H * .57, W, H); c.strokeStyle = "rgba(120,100,60,.22)"; c.lineWidth = 1; for (let y = H * .58; y < H; y += 5) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y + 1); c.stroke(); }
    c.fillStyle = "#3f4a33"; c.fillRect(0, H * .78, W, 6); c.fillRect(W * .46, H * .57, 6, H); },
  draw(s, t){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H); const sh = Math.sin(t * .08) * .06;
    c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < 4; i++) { const x0 = W * (.04 + i * .25 + sh), a = .16 + .06 * Math.sin(t * .5 + i); c.fillStyle = lin(c, x0, H * .1, x0 + W * .35, H, [[0, `rgba(255,214,140,${a})`], [1, "rgba(255,214,140,0)"]]); c.beginPath(); c.moveTo(x0, H * .08); c.lineTo(x0 + W * .13, H * .08); c.lineTo(x0 + W * .5, H); c.lineTo(x0 + W * .27, H); c.fill(); }
    s.D.forEach(o => { o.y -= o.v * .016; if (o.y < .05) o.y = 1; const x = (o.x + Math.sin(t * .4 + o.p) * .04) * W; c.fillStyle = `rgba(255,232,180,${.25 + .45 * (.5 + .5 * Math.sin(t * 1.3 + o.p))})`; c.beginPath(); c.arc(x, o.y * H, o.r, 0, TAU); c.fill(); }); c.restore(); }},
 ruines:{n:"Ruines au couchant", cat:"Légendes", tone:"light", top:"#f3d4c0",
  init(s){ s.M = Array.from({length:50}, () => ({x:R(0, 1), y:R(.2, 1), p:R(0, TAU), v:R(.005, .015), r:R(.6, 1.8)})); s.leaves = Array.from({length:10}, () => ({x:R(0, 1), y:R(0, 1), a:R(0, TAU), v:R(.02, .04)})); },
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#f3d4c0"], [.35, "#e9b3a6"], [.6, "#a98aa8"], [1, "#4c4a6b"]]); c.fillRect(0, 0, W, H); glow(c, W * .25, H * .45, W * .6, "255,230,190", .7);
    ridge(c, W, H, .55, H * .14, 2.2, .3, "rgba(130,110,150,.45)", .5); ridge(c, W, H, .66, H * .07, 4, 2, "rgba(100,90,130,.6)");
    const stone = "#57506a", hi = "rgba(255,210,170,.35)", col = (x, y, w, h, broke) => { c.fillStyle = stone; c.fillRect(x, y - h, w, h); c.fillStyle = hi; c.fillRect(x, y - h, w * .22, h); if (broke) { c.fillStyle = stone; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + w * .4, y - h - 10); c.lineTo(x + w, y - h + 6); c.fill(); } for (let k = 0; k < 6; k++) { c.fillStyle = "rgba(60,90,60,.7)"; c.beginPath(); c.arc(x + R(0, w), y - R(0, h * .8), R(2, 5), 0, TAU); c.fill(); } };
    const gy = H * .86; c.fillStyle = "#3c3a55"; c.fillRect(0, gy, W, H); col(W * .1, gy, W * .07, H * .3, false); col(W * .36, gy, W * .07, H * .3, false);
    c.strokeStyle = stone; c.lineWidth = W * .05; c.beginPath(); c.arc(W * .265, gy - H * .3, W * .125, Math.PI, TAU); c.stroke(); col(W * .62, gy, W * .07, H * .2, true); col(W * .82, gy, W * .06, H * .12, true);
    c.fillStyle = stone; c.fillRect(W * .55, gy - 8, W * .22, 8); },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    c.save(); c.globalCompositeOperation = "lighter"; s.M.forEach(o => { o.y -= o.v * dt; if (o.y < .05) { o.y = 1; o.x = R(0, 1); } c.fillStyle = `rgba(255,225,170,${.3 + .5 * (.5 + .5 * Math.sin(t * 1.5 + o.p))})`; c.beginPath(); c.arc((o.x + Math.sin(t * .4 + o.p) * .03) * W, o.y * H, o.r, 0, TAU); c.fill(); }); c.restore();
    s.leaves.forEach(o => { o.y += o.v * dt; o.x += Math.sin(t + o.a) * .01 * dt; o.a += dt; if (o.y > 1.02) { o.y = -.02; o.x = R(0, 1); } c.save(); c.translate(o.x * W, o.y * H); c.rotate(o.a); c.fillStyle = "rgba(90,120,80,.6)"; c.beginPath(); c.ellipse(0, 0, 4, 2, 0, 0, TAU); c.fill(); c.restore(); }); }},
 lac:{n:"Lac miroir", cat:"Légendes", tone:"light", top:"#dfe8f2",
  init(s){ s.mist = Array.from({length:4}, (_, i) => ({x:R(0, 1), y:.5 + i * .03, v:R(.004, .009) * (i % 2 ? 1 : -1)})); },
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H * .52, [[0, "#dfe8f2"], [1, "#f6e6da"]]); c.fillRect(0, 0, W, H * .52); glow(c, W * .62, H * .38, W * .45, "255,240,215", .8);
    const m = (cc) => { ridge(cc, W, H * .52, .78, H * .52 * .42, 2.4, .8, "#9eb0c8", .55); ridge(cc, W, H * .52, .88, H * .52 * .22, 4, 2.6, "#7d90ad", .45); ridge(cc, W, H * .52, .98, H * .52 * .1, 7, 4, "#5c6f8c", .3); for (let i = 0; i < 30; i++) { const x = R(0, W), h = R(8, 18); cc.fillStyle = "#3f5470"; cc.beginPath(); cc.moveTo(x, H * .52); cc.lineTo(x + h * .3, H * .52 - h); cc.lineTo(x + h * .6, H * .52); cc.fill(); } };
    m(c); c.save(); c.translate(0, H * 1.04); c.scale(1, -1); c.globalAlpha = .55; c.fillStyle = lin(c, 0, 0, 0, H * .52, [[0, "#dfe8f2"], [1, "#f6e6da"]]); c.fillRect(0, 0, W, H * .52); m(c); c.restore();
    c.fillStyle = lin(c, 0, H * .52, 0, H, [[0, "rgba(160,185,210,.25)"], [1, "rgba(90,115,150,.55)"]]); c.fillRect(0, H * .52, W, H); },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1; for (let i = 0; i < 26; i++) { const y = H * (.54 + i * .017), ph = t * .8 + i * 1.7, x = ((Math.sin(ph * .3 + i) * .5 + .5) * W), w = 20 + (i % 5) * 12; c.globalAlpha = .25 + .35 * Math.sin(ph); c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke(); } c.globalAlpha = 1;
    s.mist.forEach(o => { o.x += o.v * dt; if (o.x > 1.4) o.x = -.4; if (o.x < -.4) o.x = 1.4; c.fillStyle = rad(c, o.x * W, o.y * H, W * .6, [[0, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]); c.beginPath(); c.ellipse(o.x * W, o.y * H, W * .6, 22, 0, 0, TAU); c.fill(); }); }},
 chemin:{n:"Le long voyage", cat:"Légendes", tone:"light", top:"#cfe3f5",
  init(s){ s.cl = Array.from({length:6}, () => ({x:R(-.2, 1.2), y:R(.05, .3), w:R(.2, .4), v:R(.005, .012)})); s.gr = Array.from({length:70}, () => ({x:R(0, 1), h:R(.03, .09), p:R(0, TAU)})); },
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#cfe3f5"], [.5, "#eef2ea"], [1, "#d6e4c4"]]); c.fillRect(0, 0, W, H);
    ridge(c, W, H, .5, H * .16, 2, 1.2, "rgba(150,170,200,.6)", .6); ridge(c, W, H, .55, H * .08, 3, 2.4, "rgba(120,145,180,.7)", .5);
    ridge(c, W, H, .66, H * .05, 3, .5, "#a9c48f"); ridge(c, W, H, .76, H * .05, 2.4, 2, "#8db274"); ridge(c, W, H, .88, H * .04, 3, 4, "#6f9a5c");
    c.strokeStyle = "#e8dcc0"; c.lineCap = "round"; c.beginPath(); c.moveTo(W * .6, H); c.bezierCurveTo(W * .2, H * .86, W * .75, H * .76, W * .45, H * .68); c.bezierCurveTo(W * .3, H * .63, W * .55, H * .6, W * .5, H * .58); c.lineWidth = 3; c.stroke();
    c.lineWidth = 26; c.globalAlpha = .9; c.beginPath(); c.moveTo(W * .6, H * 1.02); c.bezierCurveTo(W * .2, H * .88, W * .7, H * .8, W * .5, H * .74); c.stroke(); c.globalAlpha = 1; },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    s.cl.forEach(o => { o.x += o.v * dt; if (o.x > 1.4) o.x = -.4; const x = o.x * W, y = o.y * H, w = o.w * W; c.fillStyle = "rgba(255,255,255,.75)"; [[0, 0, 1], [.28, -.5, .7], [-.25, -.3, .6], [.5, 0, .5]].forEach(([dx, dy, k]) => { c.beginPath(); c.ellipse(x + dx * w, y + dy * 16, w * .3 * k, 14 * k + 6, 0, 0, TAU); c.fill(); }); });
    const tx = W * .18, ty = H * .78, sw = wind(t, .2) * 4; c.save(); c.translate(tx, ty); c.rotate(sw * .004); tree(c, 0, 0, H * .26, "#3f5a3a", 0); c.restore();
    s.gr.forEach(o => { const bx = o.x * W, by = H, s2 = wind(t, o.x) * o.h * H * .25; c.strokeStyle = "rgba(60,95,55,.85)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx, by - o.h * H * .5, bx + s2, by - o.h * H); c.stroke(); }); }},
 meteores:{n:"Pluie d'étoiles", cat:"Légendes", tone:"dark", top:"#0a0c22",
  init(s){ s.st = Array.from({length:200}, () => ({x:R(0, 1), y:Math.pow(Math.random(), 1.2) * .8, r:R(.3, 1.3), p:R(0, TAU), f:R(.5, 2)})); s.sh = []; },
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#0a0c22"], [.6, "#1b1840"], [1, "#2c2350"]]); c.fillRect(0, 0, W, H); glow(c, W * .3, H * .3, W * .6, "140,100,200", .18); glow(c, W * .8, H * .5, W * .5, "80,140,210", .14);
    ridge(c, W, H, .86, H * .03, 3, 1, "#120f28"); c.fillStyle = "#0c0a1c"; c.fillRect(0, H * .88, W, H); tree(c, W * .3, H * .88, H * .3, "#0c0a1c", .05); },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    s.st.forEach(o => { c.fillStyle = `rgba(255,255,255,${.3 + .7 * (.5 + .5 * Math.sin(t * o.f + o.p))})`; c.beginPath(); c.arc(o.x * W, o.y * H, o.r, 0, TAU); c.fill(); });
    if (Math.random() < dt * 1.1) s.sh.push({x:R(.2, 1.2) * W, y:R(-.05, .35) * H, t0:t, l:R(50, 140), d:R(.7, 1.4), hue:Math.random() < .3 ? "200,180,255" : "255,255,255"});
    s.sh = s.sh.filter(o => { const k = (t - o.t0) / o.d; if (k > 1) return false; const x = o.x - k * W * .45, y = o.y + k * H * .3; c.strokeStyle = lin(c, x, y, x + o.l, y - o.l * .66, [[0, `rgba(${o.hue},${Math.sin(k * Math.PI)})`], [1, `rgba(${o.hue},0)`]]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + o.l, y - o.l * .66); c.stroke(); return true; }); }},
 arcanes:{n:"Cercle des arcanes", cat:"Légendes", tone:"dark", top:"#0b0a1f",
  init(s){ s.mo = Array.from({length:50}, () => ({a:R(0, TAU), r:R(.05, .5), v:R(.02, .06), p:R(0, TAU)})); s.glyph = Array.from({length:24}, () => Math.random() * 4 | 0); },
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#0b0a1f"], [1, "#1a1640"]]); c.fillRect(0, 0, W, H); glow(c, W * .5, H * .28, W * .7, "110,120,255", .2); },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H); const cx = W * .7, cy = H * .5, Rr = Math.min(W * .3, H * .44), pulse = .75 + .25 * Math.sin(t * .8);
    c.save(); c.translate(cx, cy); c.strokeStyle = `rgba(170,190,255,${.55 * pulse})`; c.fillStyle = `rgba(190,205,255,${.6 * pulse})`; c.shadowColor = "rgba(140,160,255,.8)"; c.shadowBlur = 10;
    [[1, .06, 1.5], [.82, -.09, 1], [.6, .14, 1.2], [.38, -.2, 1]].forEach(([k, sp, lw], ri) => { c.save(); c.rotate(t * sp); c.lineWidth = lw; c.beginPath(); c.arc(0, 0, Rr * k, 0, TAU); c.stroke();
      if (ri === 0 || ri === 2) for (let i = 0; i < 24; i++) { c.save(); c.rotate(i / 24 * TAU); c.translate(Rr * k - 9, 0); const g = s.glyph[(i + ri) % 24]; c.beginPath(); if (g === 0) { c.moveTo(-3, -4); c.lineTo(3, 0); c.lineTo(-3, 4); } else if (g === 1) { c.arc(0, 0, 3, 0, Math.PI); } else if (g === 2) { c.moveTo(-3, 0); c.lineTo(3, 0); c.moveTo(0, -3); c.lineTo(0, 3); } else { c.arc(0, 0, 1.6, 0, TAU); } c.stroke(); c.restore(); }
      if (ri === 1) { c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU * 2; i ? c.lineTo(Math.cos(a) * Rr * k, Math.sin(a) * Rr * k) : c.moveTo(Math.cos(a) * Rr * k, Math.sin(a) * Rr * k); } c.stroke(); }
      if (ri === 3) { for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(Math.cos(i / 3 * TAU) * Rr * k, Math.sin(i / 3 * TAU) * Rr * k, Rr * .07, 0, TAU); c.stroke(); } }
      c.restore(); }); c.restore();
    c.save(); c.globalCompositeOperation = "lighter"; s.mo.forEach(o => { o.r += o.v * dt * .2; if (o.r > .7) { o.r = .05; o.a = R(0, TAU); } const x = cx + Math.cos(o.a + t * .05) * o.r * W, y = cy + Math.sin(o.a + t * .05) * o.r * W * .9 - o.r * 30; glow(c, x, y, 6, "170,190,255", .5 * (1 - o.r / .7)); }); c.restore(); }}
};

/* Effets posés sur une image perso. */
const FX = {
  aucun:{n:"Aucun"},
  petales:{n:"Pétales", init:s => SCENES.sakura.init(s), draw(s, t, dt){ const {ctx:c, W, H} = s; s.P.forEach(o => { o.y += (.025 + .03 * o.z) * dt; o.x += wind(t, o.y) * .012 * dt; o.a += dt * o.w; if (o.y > 1.05) { o.y = -.05; o.x = R(0, 1); } c.save(); c.translate(o.x * W, o.y * H); c.rotate(o.a); c.scale(1, Math.abs(Math.sin(t * o.w + o.p)) * .75 + .25); c.globalAlpha = .7; c.fillStyle = "#f6b3c5"; c.beginPath(); c.ellipse(0, 0, o.r, o.r * .6, 0, 0, TAU); c.fill(); c.restore(); }); c.globalAlpha = 1; }},
  lucioles:{n:"Lucioles", init:s => SCENES.lucioles.init(s), draw(s, t, dt){ const {ctx:c, W, H} = s; s.F.forEach(o => { o.x += (o.vx + Math.sin(t * .35 + o.p) * .01) * dt; o.y += (o.vy + Math.cos(t * .27 + o.p) * .008) * dt; if (o.x < -.05) o.x = 1.05; if (o.x > 1.05) o.x = -.05; if (o.y < .1) o.y = .97; if (o.y > .99) o.y = .12; const a = .1 + .9 * Math.pow(Math.max(0, Math.sin(t * o.f + o.p)), 4); glow(c, o.x * W, o.y * H, 16 * o.z, "215,255,140", a * .9); }); }},
  etoiles:{n:"Étoiles", init:s => SCENES.nuit.init(s), draw(s, t){ const {ctx:c, W, H} = s; s.st.forEach(o => { c.fillStyle = `rgba(255,255,255,${.15 + .7 * (.5 + .5 * Math.sin(t * o.f + o.p))})`; c.beginPath(); c.arc(o.x * W, o.y * H * .8, o.r, 0, TAU); c.fill(); }); }},
  rayons:{n:"Rayons", init:s => SCENES.dojo.init(s), draw(s, t){ const {ctx:c, W, H} = s; c.save(); c.globalCompositeOperation = "lighter"; const sh = Math.sin(t * .08) * .06; for (let i = 0; i < 4; i++) { const x0 = W * (.04 + i * .25 + sh); c.fillStyle = lin(c, x0, 0, x0 + W * .35, H, [[0, `rgba(255,225,170,${.13 + .05 * Math.sin(t * .5 + i)})`], [1, "rgba(255,225,170,0)"]]); c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + W * .13, 0); c.lineTo(x0 + W * .5, H); c.lineTo(x0 + W * .27, H); c.fill(); } c.restore(); }},
  pollen:{n:"Pollen", init:s => SCENES.prairie.init(s), draw(s, t){ const {ctx:c, W, H} = s; s.pol.forEach(o => { o.y -= o.v * .016; if (o.y < -.03) { o.y = 1; o.x = R(0, 1); } c.fillStyle = `rgba(255,248,215,${.45 + .4 * Math.sin(t * 2 + o.p)})`; c.beginPath(); c.arc((o.x + Math.sin(t * .5 + o.p) * .03) * W, o.y * H, o.r * 1.2, 0, TAU); c.fill(); }); }}
};

/* ============================== MOTEUR ============================== */
const BGK = "kuzushi.fond";
const bgPrefs = () => { try { return JSON.parse(localStorage.getItem(BGK) || "null") || {id:"aucun"}; } catch { return {id:"aucun"}; } };
function bgSave(p){ try { localStorage.setItem(BGK, JSON.stringify(p)); return true; } catch { return false; } }
function stage(cv, W, H){ const s = {cv, ctx:cv.getContext("2d"), W, H, cache:{}}; s.layer = (k, fn) => { if (!s.cache[k]) { const o = document.createElement("canvas"), d = s.d || 1; o.width = W * d; o.height = H * d; const x = o.getContext("2d"); x.scale(d, d); fn(x, W, H); s.cache[k] = o; } return s.cache[k]; }; s.spr = (k, w, h, fn) => { if (!s.cache[k]) { const o = document.createElement("canvas"), d = s.d || 1; o.width = Math.ceil(w * d); o.height = Math.ceil(h * d); const x = o.getContext("2d"); x.scale(d, d); fn(x, w, h); s.cache[k] = o; } return s.cache[k]; }; return s; }
const BGX = {s:null, scene:null, fx:null, img:null, raf:0, last:0, t:0, slow:1, run:false};
function bgMount(){
  const p = bgPrefs(), host = document.getElementById("aura"); if (!host) return;
  cancelAnimationFrame(BGX.raf); BGX.run = false; host.querySelector("canvas.bgc")?.remove(); document.body.classList.remove("bg-on", "bg-dark", "bg-light", "bg-img"); document.documentElement.style.backgroundColor = "";
  if (!p.id || p.id === "aucun" || (p.id === "image" && !p.img)) { BGX.scene = null; return; }
  const cv = document.createElement("canvas"); cv.className = "bgc"; host.prepend(cv);
  const band = p.id !== "image", fit = () => { const d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = document.getElementById("aura")?.clientHeight || innerHeight; cv.width = W * d; cv.height = H * d; const s = stage(cv, W, H); s.d = d; s.ctx.setTransform(d, 0, 0, d, 0, 0); return s; };
  BGX.s = fit(); BGX.scene = p.id === "image" ? null : SCENES[p.id]; BGX.fx = null; BGX.img = null;
  if (BGX.scene) BGX.scene.init(BGX.s);
  else { const im = new Image(); im.onload = () => { BGX.img = im; BGX.tone = imgTone(im); applyTone(); }; im.src = p.img; const f = FX[p.fx] || FX.aucun; if (f.init) { f.init(BGX.s); BGX.fx = f; } }
  document.body.classList.add("bg-on"); document.body.classList.toggle("bg-img", !band); applyTone();
  addEventListener("resize", bgResize);
  BGX.run = true; BGX.last = performance.now(); BGX.raf = requestAnimationFrame(bgLoop);
}
function bgResize(){ if (!BGX.s) return; clearTimeout(bgResize.t); bgResize.t = setTimeout(bgMount, 200); }
function imgTone(im){ try { const c = document.createElement("canvas"); c.width = 24; c.height = 12; const x = c.getContext("2d"); x.drawImage(im, 0, 0, im.width, im.height * .3, 0, 0, 24, 12); const d = x.getImageData(0, 0, 24, 12).data; let L = 0; for (let i = 0; i < d.length; i += 4) L += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; return L / (d.length / 4) > 140 ? "light" : "dark"; } catch { return "dark"; } }
function applyTone(){
  const p = bgPrefs(), sc = BGX.scene, dyn = sc?.dyn ? sc.dyn() : null, tone = dyn?.tone || sc?.tone || BGX.tone || "dark", top = dyn?.top || sc?.top || (tone === "light" ? "#e9e5df" : "#14161c");
  document.body.classList.toggle("bg-dark", tone === "dark"); document.body.classList.toggle("bg-light", tone !== "dark");
  (typeof setTop === "function" ? setTop(top) : document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", top))); document.body.style.setProperty("--scene-top", top); document.documentElement.style.backgroundColor = top;
  document.body.style.setProperty("--glass", ({leger:.42, moyen:.6, fort:.78})[p.veil || "moyen"]);
  const vit = ({grande:[46, 30], moyenne:[32, 18], aucune:[0, 0]})[p.vit || "grande"] || [46, 30]; document.body.style.setProperty("--vit-j", vit[0] + "vh"); document.body.style.setProperty("--vit-o", vit[1] + "vh");
}
function bgFrame(t, dt){
  const s = BGX.s, c = s.ctx;
  if (BGX.scene) BGX.scene.draw(s, t, dt);
  else if (BGX.img) { const p = bgPrefs(), im = BGX.img, W = s.W, H = s.H, sc = Math.max(W / im.width, H / im.height) * (p.motion === "fixe" ? 1.02 : 1.14), k = p.motion === "lent" ? t / 70 : 0;
    const ox = p.motion === "parallaxe" ? (BGX.tilt?.x || 0) * 18 : Math.sin(k * TAU) * W * .05, oy = p.motion === "parallaxe" ? (BGX.tilt?.y || 0) * 18 : Math.cos(k * TAU * .7) * H * .03, z = p.motion === "lent" ? 1 + .04 * Math.sin(k * TAU * .5) : 1;
    const w = im.width * sc * z, h = im.height * sc * z; c.drawImage(im, (W - w) / 2 + ox, (H - h) / 2 + oy, w, h); if (BGX.fx?.draw) BGX.fx.draw(s, t, dt); }
}
/* iOS (app installée) laisse une bande en bas de l'écran où la page ne peut pas dessiner : seule la couleur de fond de la page y apparaît.
   On lui donne la couleur du bas de la scène, mesurée sur le dessin, pour qu'elle se fonde dedans. */
/* Bande iOS : le bas de la scène, retourné comme un reflet, peint dans le fond de la page (seul calque qui s'y dessine) */
function bgBand(){
  const el = document.documentElement, on = document.body?.classList.contains("band"), cv = document.querySelector("#aura canvas.bgc");
  if (!on) { el.style.backgroundImage = ""; return; }
  const g = parseFloat(getComputedStyle(el).getPropertyValue("--vgap")) || 59;
  if (!cv || !cv.width || !document.body.classList.contains("bg-on")) { el.style.backgroundImage = ""; el.style.backgroundColor = ""; return; }
  try { const h = Math.max(2, Math.round(cv.height * g / innerHeight)), w = Math.min(cv.width, 240), t = document.createElement("canvas"); t.width = w; t.height = h;
    const x = t.getContext("2d"); x.translate(0, h); x.scale(1, -1); x.drawImage(cv, 0, cv.height - h, cv.width, h, 0, 0, w, h);
    el.style.backgroundImage = `url(${t.toDataURL("image/jpeg", .75)})`; el.style.backgroundRepeat = "no-repeat"; el.style.backgroundSize = `100% ${g + 2}px`; el.style.backgroundPosition = `0 ${innerHeight - 1}px`; } catch {}
}
/* La couleur réelle du haut de la scène, pour la barre d'état */
function bgTop(){
  try { const cv = document.querySelector("#aura canvas.bgc"); if (!cv || !cv.width || typeof setTop !== "function") return; const x = cv.getContext("2d"), h = Math.max(1, Math.round(cv.height * .015)), d = x.getImageData(0, 0, cv.width, h).data;
    let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 16) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    if (n) setTop("#" + [r, g, b].map(v => Math.round(v / n).toString(16).padStart(2, "0")).join("")); } catch {}
}
function bgFoot(){
  try { const cv = document.querySelector("#aura canvas.bgc"); if (!cv || !cv.width) return; const x = cv.getContext("2d"), h = Math.max(1, Math.round(cv.height * .02)), d = x.getImageData(0, cv.height - h, cv.width, h).data;
    let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 16) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    if (n) document.documentElement.style.backgroundColor = `rgb(${r / n | 0},${g / n | 0},${b / n | 0})`; } catch {}
}
function bgLoop(now){
  if (!BGX.run) return; BGX.raf = requestAnimationFrame(bgLoop);
  if (document.hidden || BGX.hold) { BGX.last = now; return; }
  const el = now - BGX.last; if (el < 32) return; const dt = Math.min(.08, el / 1000) * BGX.slow; BGX.last = now; BGX.t += dt;
  if (calmBg()) { if (!BGX.drawnStill) { bgFrame(12, 0); BGX.drawnStill = true; } return; }
  bgFrame(BGX.t, dt);
  if (now - (BGX.footAt || 0) > 4000) { BGX.footAt = now; bgFoot(); bgBand(); bgTop(); }
  if (BGX.scene?.dyn && now - (BGX.toneAt || 0) > 60000) { BGX.toneAt = now; applyTone(); }
}
const calmBg = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/* Pendant une séance de salle : le fond ralentit et pâlit. */
function bgFocus(on){ BGX.slow = on ? .3 : 1; document.body.classList.toggle("bg-focus", !!on); }
/* Vignettes figées pour le choix du fond. */
function bgThumb(cv, id){ const W = cv.width, H = cv.height, s = stage(cv, W, H); const sc = SCENES[id]; if (!sc) return; sc.init(s); if (id === "ciel") s.fast = true; for (let i = 0; i < 3; i++) sc.draw(s, 8 + i * .1, .1); }
async function bgPickImage(file){
  const url = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(file); });
  const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
  const k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .82);
}
async function bgTilt(){ try { if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== "granted") return false; } addEventListener("deviceorientation", e => { BGX.tilt = {x:clamp((e.gamma || 0) / 30, -1, 1), y:clamp(((e.beta || 45) - 45) / 30, -1, 1)}; }); return true; } catch { return false; } }
