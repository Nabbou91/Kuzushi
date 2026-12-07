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

/* Chaque scène : tone (couleur du texte du haut), top (couleur de la barre d'état), init(s) crée l'état, draw(s, t, dt). */
const SCENES = {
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
 ruines:{n:"Ruines au couchant", cat:"Fantasy", tone:"light", top:"#f3d4c0",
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
 lac:{n:"Lac miroir", cat:"Fantasy", tone:"light", top:"#dfe8f2",
  init(s){ s.mist = Array.from({length:4}, (_, i) => ({x:R(0, 1), y:.5 + i * .03, v:R(.004, .009) * (i % 2 ? 1 : -1)})); },
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H * .52, [[0, "#dfe8f2"], [1, "#f6e6da"]]); c.fillRect(0, 0, W, H * .52); glow(c, W * .62, H * .38, W * .45, "255,240,215", .8);
    const m = (cc) => { ridge(cc, W, H * .52, .78, H * .52 * .42, 2.4, .8, "#9eb0c8", .55); ridge(cc, W, H * .52, .88, H * .52 * .22, 4, 2.6, "#7d90ad", .45); ridge(cc, W, H * .52, .98, H * .52 * .1, 7, 4, "#5c6f8c", .3); for (let i = 0; i < 30; i++) { const x = R(0, W), h = R(8, 18); cc.fillStyle = "#3f5470"; cc.beginPath(); cc.moveTo(x, H * .52); cc.lineTo(x + h * .3, H * .52 - h); cc.lineTo(x + h * .6, H * .52); cc.fill(); } };
    m(c); c.save(); c.translate(0, H * 1.04); c.scale(1, -1); c.globalAlpha = .55; c.fillStyle = lin(c, 0, 0, 0, H * .52, [[0, "#dfe8f2"], [1, "#f6e6da"]]); c.fillRect(0, 0, W, H * .52); m(c); c.restore();
    c.fillStyle = lin(c, 0, H * .52, 0, H, [[0, "rgba(160,185,210,.25)"], [1, "rgba(90,115,150,.55)"]]); c.fillRect(0, H * .52, W, H); },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1; for (let i = 0; i < 26; i++) { const y = H * (.54 + i * .017), ph = t * .8 + i * 1.7, x = ((Math.sin(ph * .3 + i) * .5 + .5) * W), w = 20 + (i % 5) * 12; c.globalAlpha = .25 + .35 * Math.sin(ph); c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke(); } c.globalAlpha = 1;
    s.mist.forEach(o => { o.x += o.v * dt; if (o.x > 1.4) o.x = -.4; if (o.x < -.4) o.x = 1.4; c.fillStyle = rad(c, o.x * W, o.y * H, W * .6, [[0, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]); c.beginPath(); c.ellipse(o.x * W, o.y * H, W * .6, 22, 0, 0, TAU); c.fill(); }); }},
 chemin:{n:"Le long voyage", cat:"Fantasy", tone:"light", top:"#cfe3f5",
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
 meteores:{n:"Pluie d'étoiles", cat:"Fantasy", tone:"dark", top:"#0a0c22",
  init(s){ s.st = Array.from({length:200}, () => ({x:R(0, 1), y:Math.pow(Math.random(), 1.2) * .8, r:R(.3, 1.3), p:R(0, TAU), f:R(.5, 2)})); s.sh = []; },
  base(c, W, H){ c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#0a0c22"], [.6, "#1b1840"], [1, "#2c2350"]]); c.fillRect(0, 0, W, H); glow(c, W * .3, H * .3, W * .6, "140,100,200", .18); glow(c, W * .8, H * .5, W * .5, "80,140,210", .14);
    ridge(c, W, H, .86, H * .03, 3, 1, "#120f28"); c.fillStyle = "#0c0a1c"; c.fillRect(0, H * .88, W, H); tree(c, W * .3, H * .88, H * .3, "#0c0a1c", .05); },
  draw(s, t, dt){ const {ctx:c, W, H} = s; c.drawImage(s.layer("base", this.base), 0, 0, W, H);
    s.st.forEach(o => { c.fillStyle = `rgba(255,255,255,${.3 + .7 * (.5 + .5 * Math.sin(t * o.f + o.p))})`; c.beginPath(); c.arc(o.x * W, o.y * H, o.r, 0, TAU); c.fill(); });
    if (Math.random() < dt * 1.1) s.sh.push({x:R(.2, 1.2) * W, y:R(-.05, .35) * H, t0:t, l:R(50, 140), d:R(.7, 1.4), hue:Math.random() < .3 ? "200,180,255" : "255,255,255"});
    s.sh = s.sh.filter(o => { const k = (t - o.t0) / o.d; if (k > 1) return false; const x = o.x - k * W * .45, y = o.y + k * H * .3; c.strokeStyle = lin(c, x, y, x + o.l, y - o.l * .66, [[0, `rgba(${o.hue},${Math.sin(k * Math.PI)})`], [1, `rgba(${o.hue},0)`]]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + o.l, y - o.l * .66); c.stroke(); return true; }); }},
 arcanes:{n:"Cercle des arcanes", cat:"Fantasy", tone:"dark", top:"#0b0a1f",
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
function stage(cv, W, H){ const s = {cv, ctx:cv.getContext("2d"), W, H, cache:{}}; s.layer = (k, fn) => { if (!s.cache[k]) { const o = document.createElement("canvas"), d = s.d || 1; o.width = W * d; o.height = H * d; const x = o.getContext("2d"); x.scale(d, d); fn(x, W, H); s.cache[k] = o; } return s.cache[k]; }; return s; }
const BGX = {s:null, scene:null, fx:null, img:null, raf:0, last:0, t:0, slow:1, run:false};
function bgMount(){
  const p = bgPrefs(), host = document.getElementById("aura"); if (!host) return;
  cancelAnimationFrame(BGX.raf); BGX.run = false; host.querySelector("canvas.bgc")?.remove(); document.body.classList.remove("bg-on", "bg-dark", "bg-light", "bg-img");
  if (!p.id || p.id === "aucun" || (p.id === "image" && !p.img)) { BGX.scene = null; return; }
  const cv = document.createElement("canvas"); cv.className = "bgc"; host.prepend(cv);
  const band = p.id !== "image", fit = () => { const d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = band ? Math.round(innerHeight * .34) : innerHeight; cv.width = W * d; cv.height = H * d; const s = stage(cv, W, H); s.d = d; s.ctx.setTransform(d, 0, 0, d, 0, 0); return s; };
  BGX.s = fit(); BGX.scene = p.id === "image" ? null : SCENES[p.id]; BGX.fx = null; BGX.img = null;
  if (BGX.scene) BGX.scene.init(BGX.s);
  else { const im = new Image(); im.onload = () => { BGX.img = im; BGX.tone = imgTone(im); applyTone(); }; im.src = p.img; const f = FX[p.fx] || FX.aucun; if (f.init) { f.init(BGX.s); BGX.fx = f; } }
  document.body.classList.add("bg-on"); document.body.classList.toggle("bg-img", !band); cv.classList.toggle("band", band); applyTone();
  addEventListener("resize", bgResize);
  BGX.run = true; BGX.last = performance.now(); BGX.raf = requestAnimationFrame(bgLoop);
}
function bgResize(){ if (!BGX.s) return; clearTimeout(bgResize.t); bgResize.t = setTimeout(bgMount, 200); }
function imgTone(im){ try { const c = document.createElement("canvas"); c.width = 24; c.height = 12; const x = c.getContext("2d"); x.drawImage(im, 0, 0, im.width, im.height * .3, 0, 0, 24, 12); const d = x.getImageData(0, 0, 24, 12).data; let L = 0; for (let i = 0; i < d.length; i += 4) L += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; return L / (d.length / 4) > 140 ? "light" : "dark"; } catch { return "dark"; } }
function applyTone(){
  const p = bgPrefs(), sc = BGX.scene, dyn = sc?.dyn ? sc.dyn() : null, tone = dyn?.tone || sc?.tone || BGX.tone || "dark", top = dyn?.top || sc?.top || (tone === "light" ? "#e9e5df" : "#14161c");
  document.body.classList.toggle("bg-dark", tone === "dark"); document.body.classList.toggle("bg-light", tone !== "dark");
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", top));
  document.documentElement.style.setProperty("--veil-start", ({leger:"30vh", moyen:"26vh", fort:"20vh"})[p.veil || "moyen"]);
  document.documentElement.style.setProperty("--veil", ({leger:.55, moyen:.75, fort:.9})[p.veil || "moyen"]);
}
function bgFrame(t, dt){
  const s = BGX.s, c = s.ctx;
  if (BGX.scene) BGX.scene.draw(s, t, dt);
  else if (BGX.img) { const p = bgPrefs(), im = BGX.img, W = s.W, H = s.H, sc = Math.max(W / im.width, H / im.height) * (p.motion === "fixe" ? 1.02 : 1.14), k = p.motion === "lent" ? t / 70 : 0;
    const ox = p.motion === "parallaxe" ? (BGX.tilt?.x || 0) * 18 : Math.sin(k * TAU) * W * .05, oy = p.motion === "parallaxe" ? (BGX.tilt?.y || 0) * 18 : Math.cos(k * TAU * .7) * H * .03, z = p.motion === "lent" ? 1 + .04 * Math.sin(k * TAU * .5) : 1;
    const w = im.width * sc * z, h = im.height * sc * z; c.drawImage(im, (W - w) / 2 + ox, (H - h) / 2 + oy, w, h); if (BGX.fx?.draw) BGX.fx.draw(s, t, dt); }
}
function bgLoop(now){
  if (!BGX.run) return; BGX.raf = requestAnimationFrame(bgLoop);
  if (document.hidden) { BGX.last = now; return; }
  const el = now - BGX.last; if (el < 32) return; const dt = Math.min(.08, el / 1000) * BGX.slow; BGX.last = now; BGX.t += dt;
  if (calmBg()) { if (!BGX.drawnStill) { bgFrame(12, 0); BGX.drawnStill = true; } return; }
  bgFrame(BGX.t, dt);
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
