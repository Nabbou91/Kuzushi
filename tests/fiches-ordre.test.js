// 2.131 : les étapes restent dans l'ordre du geste, « voir » renvoie à la vidéo, les définitions du cours passent avant le lexique
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const LIGNES = [["L1", 10, "step in and pull his head down"], ["L2", 20, "punch the underhook up high"], ["L3", 30, "take one last step for the wrist"], ["L4", 60, "or you can fan his head away instead"], ["L5", 40, "from here just go like this and turn"], ["L6", 70, "he has the double under with locked hands"]];
const RES = {n:"Cours d'essai", a:"Test", lang:"anglais", termes:[{terme:"double under", fr:"double under (ses deux bras sous les tiens)"}, {terme:"underhook", fr:"underhook"}, {terme:"zorglub", fr:"zorglub"}], ch:[
  {t:10, n:"Prendre l'underhook", l:[
    {r:"idee", texte:"Arriver à l'underhook", ids:"L2", cite:"punch the underhook up"}, {r:"pos", texte:"Debout, contre un double under", ids:"L6", cite:"he has the double under"},
    {r:"ctrl", texte:"Fais un pas à chaque geste", ids:"L1", cite:"step in and pull"},
    {r:"etape", texte:"Fais un pas et tire sa tête", ids:"L1", cite:"step in and pull his head"}, {r:"etape", texte:"Variante : écarte sa tête", ids:"L4", cite:"fan his head away"},
    {r:"etape", texte:"Pousse l'underhook vers le haut", ids:"L2", cite:"punch the underhook up"}, {r:"etape", texte:"Dernier pas, prends le poignet", ids:"L3", cite:"one last step for the wrist"},
    {r:"voir", texte:"Regarde comment il tourne", ids:"L5", cite:"just go like this and turn"}, {r:"voir", texte:"Une phrase jamais dite", ids:"L5", cite:"never said at all"},
    {r:"react", texte:"S'il te fait face : va à la hanche", ids:"L1", cite:"pull his head down"}, {r:"vers", texte:"Fin : underhook pris"}]}]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  const r = await p.evaluate(({LIGNES, RES}) => {
    const a = gAssemble({tr:LIGNES.map(([id, s, dit]) => ({id, s, dit, ens:true})), dur:90, fa:{0:gFrom3(RES)}, meta:{}}); if (a.err) return {err:a.err};
    const v = {...a.course, id:"essai"}; VIDEOS.push(v); go("ecole", "fiche:essai:0");
    const c = v.ch[0], S = drSteps(c); FK.holdT = null; VS.sl = null;
    const at = t => { FK.holdT = null; fkStepSync(t); return FK.step; };
    return {t:S.map(d => d[1]), voir:c.voir, fin:S.map((_, n) => stepEnd(S, n, 90)), at:[at(12), at(22), at(35), at(65)], file:resultatVersCours(RES).ch[0].voir.length, relu:courseParse(JSON.stringify({kuzushi:"cours", ...v})).course.ch[0]};
  }, {LIGNES, RES});
  if (r.err) fail(r.err); else {
    if (r.t.join() !== '10,60,20,30') fail('ordre du geste perdu : ' + r.t);
    if (r.fin.join() !== '20,90,30,60') fail('fin de chaque étape : ' + r.fin);
    if (r.at.join() !== '0,2,3,1') fail('étape en cours pendant la vidéo : ' + r.at);
    if (JSON.stringify(r.voir) !== '[["Regarde comment il tourne",40]]') fail('voir : ' + JSON.stringify(r.voir));
    if (r.file !== 2 || r.relu.voir?.length !== 1 || r.relu.det.map(d => d[1]).join() !== r.t.join()) fail('le cours relu garde l\'ordre et « voir »');
  }
  await p.waitForTimeout(300);
  if (await p.locator('.fk-voir [data-act="fk-at"][data-v="40"]').count() !== 1) fail('bouton « À regarder »');
  const ess = await p.evaluate(() => { const y = q => document.querySelector(q)?.getBoundingClientRect().top; return y('#fk-ctrl') < y('#fk-steps'); }); if (!ess) fail('L\'essentiel avant les étapes');
  if (!/Toi : va à la hanche/.test(await p.locator('.fk-rx-m').textContent())) fail('réaction bien écrite');
  const mots = await p.locator('.fk-mots').textContent();
  if (!/ses deux bras sous les tiens/.test(mots) || !/sous l'aisselle/.test(mots) || /zorglub/.test(mots)) fail('mots de la fiche : ' + mots);
  /* corriger une fiche garde son type, son arrivée et ses passages à regarder */
  await p.evaluate(() => go("ecole", "edit:essai:0")); await p.waitForTimeout(200);
  await p.click('[data-act="ed-save"]'); await p.waitForTimeout(300);
  const e = await p.evaluate(() => { const c = vidOf("essai").ch[0]; return {vers:c.vers, voir:c.voir?.length, t:c.det.map(d => d[1]).join()}; });
  if (e.vers !== 'Fin : underhook pris' || e.voir !== 1 || e.t !== '10,60,20,30') fail('fiche corrigée : ' + JSON.stringify(e));
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement');
  console.log(errs.length ? errs.join('\n') : 'OK ordre des fiches'); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
