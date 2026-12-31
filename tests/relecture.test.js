// 4.14 — la relecture de tout le code : un essai par défaut trouvé, pour qu'aucun ne revienne. Rien d'autre ne les voyait : chacun ne se
// montrait que dans une situation rare (stockage plein, base coupée par iOS, deux jeux, une séance supprimée, un drill abîmé…).
const {chromium, devices} = require('./pw'), fs = require('fs'), path = require('path');
const CS = process.env.CS || 'light', R = path.join(__dirname, '..'), URL_ = (process.env.BASE || 'http://localhost:8791') + '/', OUT = path.join(__dirname, 'shots', 'relecture-' + CS + '-'), errs = [];
const ok = (c, m) => { if (!c) { errs.push(m); console.log('FAIL', m); } };
const COURS = require('./fixtures/dorian-course.json');

/* deux scripts qui se partagent un nom : le dernier chargé écrase l'autre, sans un mot (renderFond, trouvé pendant cette relecture) */
{ const vu = {}, F = fs.readFileSync(R + '/index.html', 'utf8').match(/src="([\w-]+\.js)\?/g).map(x => x.slice(5, -1)).filter(f => f !== 'pdffont.js');
  F.forEach(f => { for (const m of fs.readFileSync(path.join(R, f), 'utf8').matchAll(/^(?:async )?function ([\w$]+)|^(?:const|let|var) ([\w$]+)/gm)) { const n = m[1] || m[2]; if (vu[n]) ok(false, `« ${n} » est dans ${vu[n]} et dans ${f}`); vu[n] = f; } }); ok(Object.keys(vu).length > 1500, 'les noms sont bien lus'); }

(async () => {
  const b = await chromium.launch();
  const page = async (prof = {}, more = {}, avant = '') => { const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390, height:844}, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce'});
    await ctx.route(/api\.github|youtube|bilibili|googleapis/, r => r.abort()); await ctx.clock.setSystemTime(new Date('2026-12-23T17:00:00+01:00'));
    const v = {v:1, logs:{}, prof:{name:'Léa', age:24, height:173, startW:71.4, blockStart:'2026-11-09', weights:{}, courses:[COURS], ...prof}, meta:{onboarded:true, hideInstall:true}, ...more};
    await ctx.addInitScript(`Object.defineProperty(navigator, 'standalone', {get:() => true}); sessionStorage.setItem('kz-intro', '1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v))}); } ${avant}`);
    const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => ok(false, 'page : ' + e.message)); await p.goto(URL_); await p.waitForFunction(() => typeof CS !== 'undefined' && CS.ready && VIDEOS.length); await p.waitForTimeout(300); return p; };

  const A = (async () => { const p = await page(), J = (f, a) => p.evaluate(f, a);
    /* une séance supprimée garde ses heures dans Progrès, et l'annulation remet tout */
    let r = await J(() => { const t = today(), v = () => [Math.round(matMin() / 60 * 10) / 10, suWeeks()?.w7 || 0, (loadsByDay()[addDays(t, -2)] || {}).combat || 0, monthReport(0).tapis]; for (let i = 1; i < 5; i++) putLog({kind:'grappling', date:addDays(t, -i), done:true, rpe:7, minutes:90}); putLog({kind:'volume', date:addDays(t, -1), sets:{'pendulum-squat':[1, 2, 3].map(j => ({kg:80, r:10, rir:2, done:true, t:Date.now() - 864e5 + j * 2e5}))}});
      const a = v(), s1 = removeSession('grappling'), s2 = removeSession('volume'), b = v(), nom = P().vieux?.grappling?.name, lib = JSON.stringify(coMuscles().filter(m => m.par).map(m => coDit(m)[1])); delete P().vieux.grappling; const c = v(); go('progres'); suDay(addDays(t, -1)); const jour = [...document.querySelectorAll('.su-dl .sm-l')].map(e => [e.querySelector('b').textContent, e.disabled]); closeSheet(true); go('jour', 'yagura'); go('jour', 'bilan'); restoreSession(s2); restoreSession(s1); return {a, b, c, nom, lib, jour, apres:v(), reste:Object.keys(P().vieux).length}; });
    ok(r.a[0] === 6 && r.a[1] > 360 && r.a.join() === r.b.join() && r.b.join() === r.c.join() && r.apres.join() === r.a.join(), 'les heures d\'une séance supprimée restent : ' + JSON.stringify(r)); ok(r.nom === 'Grappling' && /3 séries hier, .*volume/i.test(r.lib) && r.reste === 0, 'son nom aussi : ' + r.nom + ' ' + r.lib); ok(r.jour.length >= 2 && r.jour.some(z => z[1]), 'elle se lit dans le calendrier, sans s\'ouvrir : ' + JSON.stringify(r.jour));
    /* refaire la configuration : pareil */
    r = await J(() => { const a = matMin(); startOnb(); state.onb.d.week[1] = ['salle', 'jjb']; finishOnb(); return [a, matMin(), !!S('grappling')]; }); ok(r[0] === 360 && r[1] === 360 && !r[2], 'refaire la configuration garde les heures : ' + r);

    /* une fiche placée dans un autre jeu : la carte du cours s'ouvre, et y mène */
    r = await J(() => { const v = VIDEOS[0], t = ficheTechObj(v.id, 0); DB.techs.push(t); const j = jeu(); j.s.push({id:'x1', n:'Son dos', note:''}); j.e.push({id:'e1', a:'start', b:'x1', w:'moi', n:t.n, t:t.id}); const g1 = P().jeuId; jGames().g9 = {n:'No-gi', s:[{id:'start', n:'Départ'}], e:[]}; P().jeuId = 'g9'; state.crOpen = {v:v.id, s:new Set([0])}; go('ecole', 'carte:' + v.id); const b = document.querySelector('.cr-in'); b?.click(); return [!!b, P().jeuId === g1, state.tab]; });
    ok(r.join() === 'true,true,jeu', 'une fiche placée dans un autre jeu : ' + r);
    /* une douleur au coude n'allège pas les ischios ; à l'épaule, elle allège le tirage */
    r = await J(() => { const mal = (z, k) => { DB.pains = [{id:'p', zone:z, side:'deux', start:today(), lv:{[today()]:5}}]; const o = !!painFor(exFromCat(k)); DB.pains = []; return o; }; return [mal('coude', 'leg-curl-assis'), mal('coude', 'curl-barre-ez'), mal('epaule', 'tirage-vertical')]; }); ok(r.join() === 'false,true,true', 'les exercices qui chargent une zone : ' + r);
    /* « Porté » redevient « Force » : 40 mètres ne font pas 40 reps */
    r = await J(() => { const s = addSession({id:uid('salle'), type:'salle', name:'Essai', dur:60, ex:[exFromCat('farmer-walk')]}); openSession(s.id); state.mode = 'edit'; render(); exSheet(s, 0); document.querySelector('[data-act="xe-t"][data-v="hyp"]').click(); return [s.ex[0].t, s.ex[0].r.join('-')]; }); ok(r.join() === 'hyp,8-12', 'changer le type d\'un exercice : ' + r);
    /* des séances partagées dont une ligne est abîmée : les superséries restent sur les bons exercices */
    r = await J(() => { closeSheet(true); const mk = (k, ss) => ({...packEx(exFromCat(k)), ...(ss ? {ss} : {})}); sheetState.incoming = {seances:[{name:'Reçue', ex:[{}, mk('curl-barre-ez', 'a'), mk('extension-triceps-poulie', 'a'), mk('shrugs')]}, {name:'Vide', ex:'rien'}]}; const x = document.createElement('button'); x.dataset.act = 'share-import'; view().append(x); x.click(); const s = sessions('salle').find(z => z.name === 'Reçue'); return s && s.ex.map(e => e.k + ':' + (e.ss ? 1 : 0)).join(); });
    ok(r === 'curl-barre-ez:1,extension-triceps-poulie:1,shrugs:0', 'les superséries d\'une séance reçue : ' + r);
    /* l'état du jour se recalcule quand une séance passée est corrigée */
    r = await J(() => { const a = ygStamp(); putLog({...getLog(addDays(today(), -1), 'volume'), notes:'corrigée'}); flush(); return a !== ygStamp(); }); ok(r, 'une séance passée corrigée recalcule l\'état du jour');
    /* la page « c'est fait » : Échap la ferme, et rien d'autre ne bouge dessous */
    r = await J(() => { closeSheet(true); go('seances'); finShow(sessions('salle')[0], []); document.dispatchEvent(new KeyboardEvent('keydown', {key:'/', bubbles:true})); const a = !!document.querySelector('#ec-q'); document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); return [a, !!document.querySelector('#fin'), state.tab]; }); ok(r[1] === false && r[2] === 'seances', 'le clavier sur la page de fin : ' + r);
    /* ce que l'app range de Santé survit à un rechargement ; un « curl » entre guillemets courbes se lit */
    r = await J(() => [normalize({...DB, health:{on:true, d:{}}}).health?.on, parseAI('{"n":"Il dit “tire” fort","ex":[]}')?.n, parseAI('{“n”:“Séance”,“ex”:[]}')?.n]); ok(r[0] === true && r[1] === 'Il dit “tire” fort' && r[2] === 'Séance', 'normalize et parseAI : ' + JSON.stringify(r));
    await p.context().close(); })();

  const B = (async () => { const p = await page(), J = (f, a) => p.evaluate(f, a); let r;
    /* une vidéo dont le cours est parti : la page Sauvegardes le dit et la retire ; celle d'un cours présent n'y est jamais */
    r = await J(async () => { const f = n => new File([new Uint8Array(n)], 'a.mp4', {type:'video/mp4'}); await VDB.put('fantome', f(3e6)); await VDB.put(VIDEOS[0].id, f(2e6)); await vLocalCheck(VIDEOS[0].id); go('profil', 'donnees'); return (await vSeules()).map(z => z.id).join(); }); ok(r === 'fantome', 'les vidéos sans cours : ' + r);
    await p.waitForSelector('[data-act="v-seules"]'); ok(/Une n'a plus de cours, 3 Mo/.test(await p.textContent('#vseules')), 'elles se lisent : ' + await p.textContent('#vseules')); await p.locator('#vseules').scrollIntoViewIfNeeded(); await p.screenshot({path:OUT + 'videos.png'});
    await p.click('[data-act="v-seules"]'); await p.waitForSelector('[data-act="v-seules-go"]'); await p.screenshot({path:OUT + 'retirer.png'}); await p.click('[data-act="v-seules-go"]'); await p.waitForFunction(async () => !(await VDB.get('fantome'))); ok(await J(async () => !!(await VDB.get(VIDEOS[0].id))), 'la vidéo d\'un cours présent reste');
    /* supprimer un cours et sa vidéo : elle ne part qu'une fois « Annuler » passé */
    r = await J(async () => { const id = VIDEOS[0].id; const x = document.createElement('button'); x.dataset.act = 'c-del-ask'; x.dataset.k = id; view().append(x); x.click(); return [id, document.querySelectorAll('.sheet [data-act="c-rm"]').length]; }); ok(r[1] === 2, 'garder la vidéo ou la retirer : ' + r); await p.screenshot({path:OUT + 'cours.png'});
    await p.click('[data-act="c-rm"][data-v="v"]'); await p.click('#toast button'); await p.waitForTimeout(100); ok(await J(async id => !!vidOf(id) && !!(await VDB.get(id)), r[0]), 'annuler garde le cours et sa vidéo');
    /* une base coupée par iOS se rouvre */
    r = await J(async () => { (await VDB.open()).close(); (await CDB.open()).close(); const a = await VDB.keys('v').then(k => k.length, e => e.name), b = await CDB.get().then(v => v.length, e => e.name); return [a, b]; }); ok(r[0] === 1 && r[1] === 1, 'une base fermée se rouvre : ' + r);
    /* un autre fichier choisi : l'ancien ne se rejoue pas */
    r = await J(async () => { const id = VIDEOS[0].id; (vPlayer.urls ||= {})[id] = 'blob:ancien'; await vSave(id, new File([new Uint8Array(9e5)], 'b.mp4', {type:'video/mp4'})); return (vPlayer.urls || {})[id] || ''; }); ok(r !== 'blob:ancien', 'le lecteur garde l\'ancien fichier');
    /* stockage plein : le travail en cours continue en mémoire, sans redemander la même chose sans fin */
    r = await J(() => { const S0 = Storage.prototype.setItem; Storage.prototype.setItem = function(k, v){ if (/gemjob|iaw/.test(k)) throw new DOMException('plein', 'QuotaExceededError'); return S0.call(this, k, v); }; gSave({fid:'x', req:{n:3}}); iaEcris(IAW, {jid:'x', k:2}); const o = [gJob()?.req?.n, iaLis(IAW)?.k]; Storage.prototype.setItem = S0; gSave(null); iaEcris(IAW, null); return [...o, gJob(), iaLis(IAW)]; }); ok(r[0] === 3 && r[1] === 2 && r[2] === null && r[3] === null, 'stockage plein : ' + JSON.stringify(r));
    /* beaucoup de cours : ils vont dans leur base, sans fausse alerte */
    r = await J(async () => { $('#toast')?.remove(); const S0 = Storage.prototype.setItem; Storage.prototype.setItem = function(k, v){ if (k === 'kuzushi.v1' && v.length > 60000) throw new DOMException('plein', 'QuotaExceededError'); return S0.call(this, k, v); }; P().courses = [...P().courses, {...JSON.parse(JSON.stringify(P().courses[0])), id:'autre', n:'Autre cours'}]; P().name = 'Zoé'; flush(); const t = $('#toast')?.textContent || '', n = JSON.parse(localStorage.getItem('kuzushi.v1')).prof.name; for (let i = 0; i < 40 && CS.busy; i++) await new Promise(o => setTimeout(o, 50)); Storage.prototype.setItem = S0; return [t, n, (await CDB.get()).length]; }); ok(!r[0] && r[1] === 'Zoé' && r[2] === 2, 'stockage plein de cours : ' + JSON.stringify(r));
    await p.context().close(); })();

  const C = (async () => { const p = await page(), J = (f, a) => p.evaluate(f, a); let r;
    /* GitHub demande de patienter : ce n'est pas la clé */
    r = await J(async () => { clSet({repo:'a/b', token:'github_pat_' + 'x'.repeat(30)}); const F = window.fetch, t = async (st, h, c) => { window.fetch = async () => new Response(JSON.stringify({message:c}), {status:st, headers:h}); try { await ghApi('x'); return 'rien'; } catch (e) { return e.code; } }, o = [await t(403, {'x-ratelimit-remaining':'0'}, 'API rate limit exceeded'), await t(403, {}, 'You have exceeded a secondary rate limit'), await t(403, {}, 'Resource not accessible')]; window.fetch = F; return o; }); ok(r.join() === 'ghnet,ghnet,ghkey', 'GitHub fait patienter : ' + r);
    /* ce qu'on tape n'est pas effacé par ce qui arrive tout seul */
    r = await J(async () => { CLUBDR.edit = {id:'d', date:addDays(today(), 1), h:'', note:'', items:[], open:null}; go('ecole', 'drill-new'); const i = $('#dr-note'); i.focus(); i.value = 'on enchaîne'; renderLibre(); await new Promise(o => setTimeout(o, 400)); const a = $('#dr-note') === i && i.value; i.blur(); await new Promise(o => setTimeout(o, 400)); return [a, $('#dr-note') !== i]; }); ok(r[0] === 'on enchaîne' && r[1], 'on tape pendant qu\'une page se redessine : ' + r);
    /* un drill abîmé ne bloque pas le Dojo */
    r = await J(async () => { const G = window.bibGet, K = window.bibKeyGet, k = await bibDerive('essai', new Uint8Array(16)); bibKeyGet = async () => k; bibGet = async () => bibSeal(k, {d:[{id:'a', date:'2026-12-24'}, null, {id:'b', date:addDays(today(), 1), items:[{b:'z', c:'Cours', t:'Fiche', i:0, s:0}]}]}); await drLoad(true); go('ecole'); go('jour'); bibGet = G; bibKeyGet = K; return CLUBDR.list.map(d => d.id).join(); }); ok(r === 'b', 'un drill abîmé : ' + r);
    /* le même lien YouTube fait par un ami : son cours reste, le mien se range à côté ; le mien se met à jour à sa place */
    r = await J(async () => { const W = {}, B = {i:window.bibIndexNow, c:window.bibCommit, k:window.bibKeyGet, l:window.bibLoad, f:window.bibFiles}; P().name = 'Léa'; const v = VIDEOS[0], id = slug(v.id).slice(0, 60); bibKeyGet = async () => await bibDerive('essai', new Uint8Array(16)); bibLoad = async () => {}; bibFiles = async () => []; bibIndexNow = async () => [{id, by:'Paul'}]; bibCommit = async f => { W.n = (await f()).map(x => x.path); }; await bibShare(v.id, true); const a = P().bibOut[v.id].id; await bibShare(v.id, true); const b = P().bibOut[v.id].id; delete P().bibOut[v.id]; bibIndexNow = async () => [{id, by:'Léa'}]; await bibShare(v.id, true); const c = P().bibOut[v.id].id; [bibIndexNow, bibCommit, bibKeyGet, bibLoad, bibFiles] = [B.i, B.c, B.k, B.l, B.f]; return [a !== id && a.startsWith(id), a === b, c === id, W.n.includes(`c/${id}.bin`)]; }); ok(r.every(Boolean), 'le cours d\'un ami n\'est pas écrasé : ' + r);
    /* revoir une fiche plusieurs fois de suite ne la dit pas sue pour deux mois */
    r = await J(() => { const k = fkey(VIDEOS[0], 0); vkSetStatus(k, 'cours'); for (let i = 0; i < 6; i++) revGrade(k, 2); return vk(k).sr.iv; }); ok(r === 4, 'six fois le même jour : ' + r);
    await p.context().close(); })();

  for (const t of await Promise.allSettled([A, B, C])) if (t.status === 'rejected') ok(false, String(t.reason?.message || t.reason).split('\n').slice(0, 3).join(' | '));
  await b.close(); console.log(errs.length ? 'relecture : ' + errs.length + ' défaut(s)' : 'relecture OK'); process.exitCode = errs.length ? 1 : 0;
})();
