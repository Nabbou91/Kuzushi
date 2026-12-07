// Kuzushi 2 : migration v1 + parcours complet
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-';
const v1 = {v:1, logs:{
  "2026-12-02_puissance":{kind:"puissance",date:"2026-12-02",forme:"normal",sets:{"hang-power-clean":[{kg:45,r:3,rir:3,done:true},{kg:45,r:3,rir:3,done:true},{kg:45,r:3,rir:4,done:true},{kg:45,r:3,rir:3,done:true}],"squat-high-bar":[{kg:80,r:8,rir:2,done:true},{kg:80,r:8,rir:2,done:true},{kg:80,r:8,rir:3,done:true},{kg:80,r:8,rir:2,done:true}]}},
  "2026-12-02_grappling":{kind:"grappling",date:"2026-12-02",rpe:7,tags:["Lutte"],notes:"Front headlock : j'ai perdu le menton.",minutes:90}},
  prof:{name:"", age:24, height:173, startW:71.4, startD:"2026-11-09", goalW:80, kcal:3500, prot:145, blockStart:"2026-11-09", reprise:true, weights:{"2026-12-01":71.2,"2026-12-02":71.5,"2026-12-03":71.4,"2026-12-04":71.6,"2026-12-05":71.8,"2026-11-26":71.0,"2026-11-27":71.1,"2026-11-28":70.9,"2026-11-29":71.2}},
  meta:{onboarded:true, hideInstall:true}};
const PROG = 'Voici ton programme.\n```json\n{"kuzushi":"programme","seances":[{"name":"Force A","ex":[{"n":"Power clean du sol","t":"explo","load":"kg","bar":true,"s":5,"r":[2,2],"rir":[3,3],"rest":150,"step":2.5,"cue":"Explose.","tips":["Tire avec les jambes"]},{"n":"Rotation au landmine","t":"hyp","load":"kg","s":3,"r":[8,10],"rir":[1,2],"rest":90,"step":2.5,"cue":"Pivote les hanches.","tips":["Gainage serré"]}]},{"name":"Force B","ex":[{"n":"Tractions lestées","load":"lest","s":4,"r":[6,8],"rir":[1,2],"rest":150,"step":2.5}]}]}\n```';
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mk = async (init) => { const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS }); if (init) await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(init))}); }`); const p = await ctx.newPage(); p.on('pageerror', e => errs.push('PAGE ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); return [ctx, p]; };
  const ov = async (p, n) => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n + ' ' + sw); };
  const shot = async (p, n, full = true) => { await p.waitForTimeout(150); await ov(p, n); await p.screenshot({ path:OUT + n + '.png', fullPage:full }); };

  // ---- A. migration de ses données v1
  let [ctx, p] = await mk(v1);
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  const db = await p.evaluate(() => JSON.parse(localStorage.getItem('kuzushi.v1')));
  console.log('A migrated v=', db.v, 'sessions=', Object.keys(db.sessions).join(','), '| lundi=', db.week[1].join('+'), '| logs=', Object.keys(db.logs).length);
  await shot(p, 'A1-jour');
  await p.click('[data-act="tab"][data-tab="seances"]'); await shot(p, 'A2-seances');
  await p.click('[data-act="open"][data-k="puissance"]'); await p.waitForTimeout(200);
  console.log('A puissance loads:', (await p.$$eval('.exh .ld', e => e.map(x => x.textContent.trim()))).join(' | '));
  console.log('A why0:', (await p.textContent('#ex0 .why')).trim());
  await shot(p, 'A3-puissance');
  await p.click('#ex0 [data-act="log"][data-v="3"]'); await p.waitForTimeout(200);
  await p.click('[data-act="edit-mode"]'); await shot(p, 'A4-edit');
  await p.click('[data-act="ex-edit"][data-i="6"]'); await shot(p, 'A5-exsheet', false);
  await p.click('[data-act="close-sheet"]');
  await p.click('[data-act="pick"][data-v="add"]'); await p.fill('#pick-q', 'farmer'); await p.waitForTimeout(150); await shot(p, 'A6-pick', false);
  await p.click('[data-act="pick-ex"][data-k="farmer-walk"]'); await p.waitForTimeout(150);
  console.log('A after add:', await p.evaluate(() => DB.sessions.puissance.ex.map(e => e.n).join(', ')));
  await p.click('[data-act="edit-done"]');
  await p.click('[data-act="tab"][data-tab="nutrition"]'); await shot(p, 'A7-nutrition');
  console.log('A kcal semaine:', await p.evaluate(() => ORDER.map(d => DAYN[d].slice(0,3) + ' ' + kcalFor(d)).join(', ')), '| prot', await p.evaluate(() => protFor()));
  await p.click('[data-act="tab"][data-tab="progres"]'); await shot(p, 'A8-progres');
  await p.click('[data-act="tab"][data-tab="profil"]'); await shot(p, 'A9-profil');
  await p.click('[data-act="go"][data-tab="profil"][data-sub="ia"]'); await shot(p, 'A10-ia');
  await p.click('[data-act="go"][data-tab="seances"][data-sub="semaine"]').catch(() => {});
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.click('[data-act="go"][data-tab="seances"][data-sub="semaine"]'); await shot(p, 'A11-semaine');
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.click('[data-act="open"][data-k="grappling"]'); await shot(p, 'A12-grappling');
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.click('[data-act="open"][data-k="cardio"]'); await shot(p, 'A13-cardio');
  await p.click('[data-act="run"]'); await p.waitForTimeout(300); await shot(p, 'A14-runner', false); await p.click('#runner [data-act="run-close"] >> nth=0');
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.click('[data-act="open"][data-k="souplesse"]'); await shot(p, 'A15-souplesse');
  // import d'un programme collé depuis l'IA (sans ouvrir de fenêtre)
  await p.evaluate(() => { window.open = () => null; });
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.click('[data-act="ai-program"]'); await p.waitForTimeout(150);
  await p.fill('#aipaste', PROG); await p.click('[data-act="ai-replace"][data-v="1"]'); await p.click('[data-act="ai-import"]'); await p.waitForTimeout(200);
  console.log('A after program:', await p.evaluate(() => sessions("salle").map(s => s.name + '(' + s.ex.length + ')').join(', ')), '| lundi=', await p.evaluate(() => daySess(1).map(s => s.name).join('+')), '| logs kept=', await p.evaluate(() => Object.keys(DB.logs).length));
  await shot(p, 'A16-apres-programme');
  await ctx.close();

  // ---- B. nouvel utilisateur
  [ctx, p] = await mk(null);
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500); await shot(p, 'B0-bienvenue', false);
  await p.click('[data-act="onb-next"]');
  await p.fill('#ob-name', 'Lina'); await p.click('[data-act="ob-set"][data-f="sex"][data-v="f"]'); await p.fill('#ob-age', '29'); await p.fill('#ob-h', '165'); await p.fill('#ob-w', '61,5'); await shot(p, 'B1-toi', false);
  await p.click('[data-act="onb-next"]'); await p.click('[data-act="ob-set"][data-f="goal"][data-v="seche"]'); await shot(p, 'B2-objectif', false);
  await p.click('[data-act="onb-next"]');
  await p.click('[data-act="ob-disc"][data-v="jjb"]'); await p.click('[data-act="ob-disc"][data-v="nogi"]');
  for (const [d, v] of [[1,'salle'],[1,'jjb'],[2,'nogi'],[3,'jjb'],[4,'salle'],[5,'nogi'],[6,'cardio']]) await p.click(`[data-act="ob-day"][data-d="${d}"][data-v="${v}"]`);
  await shot(p, 'B3-semaine');
  await p.click('[data-act="onb-next"]'); await p.click('[data-act="ob-set"][data-f="equip"][data-v="basique"]'); await p.fill('#ob-dislikes', 'squat'); await shot(p, 'B4-salle', false);
  await p.click('[data-act="onb-finish"]:not([data-v])'); await p.waitForTimeout(300);
  console.log('B sessions:', await p.evaluate(() => DB.order.map(id => DB.sessions[id].name + (DB.sessions[id].ex ? ':' + DB.sessions[id].ex.map(e => e.n).join('/') : '')).join(' | ')));
  console.log('B kcal:', await p.evaluate(() => ORDER.map(d => DAYN[d].slice(0,3) + ' ' + kcalFor(d)).join(', ')), 'prot', await p.evaluate(() => protFor()));
  await shot(p, 'B5-jour');
  await p.click('[data-act="tab"][data-tab="seances"]'); await shot(p, 'B6-seances');
  const sid = await p.evaluate(() => sessions("salle")[0].id);
  await p.click(`[data-act="open"][data-k="${sid}"]`); await p.waitForTimeout(150);
  await p.click('#ex0 [data-act="d-step"][data-f="kg"][data-d="1"]'); await p.click('#ex0 [data-act="log"][data-v="2"]'); await p.waitForTimeout(150);
  await shot(p, 'B7-salle', false);
  await p.click('[data-act="tab"][data-tab="seances"]'); const jid = await p.evaluate(() => sessions("combat")[0].id); await p.click(`[data-act="open"][data-k="${jid}"]`);
  await p.click('[data-act="rpe"][data-v="8"]'); await p.click('[data-act="tag"] >> nth=0'); await shot(p, 'B8-judo');
  await p.click('[data-act="tab"][data-tab="nutrition"]'); await shot(p, 'B9-nutrition');
  // offline
  await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(600);
  console.log('B offline h1:', await p.textContent('h1').catch(e => 'ERR ' + e.message)); await ctx.setOffline(false);
  await ctx.close();
  console.log('errors:', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0;
  await b.close();
})();
