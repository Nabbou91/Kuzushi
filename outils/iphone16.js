/* Tako · outils/iphone16.js
   L'iPhone 16 de la personne, simulé : l'app installée, avec ses vraies mesures (lues sur ses vidéos et ses captures).

   L'écran fait 393 × 852 points à trois pixels par point. L'app installée n'en a que 793 : la barre d'état (59) reste au-dessus. iOS compte quand
   même 100vh à 852, ce qu'aucun navigateur d'ordinateur ne montre : c'est ce qui a poussé « Quitter le plein écran » hors de l'écran avant la 6.3.1.
   En bas, 34 points appartiennent au trait de l'iPhone. En haut, iOS 26 teinte la barre d'état avec la page et floute les 35 premiers points de ce
   qui défile dessous (mesuré sur sa capture du 1er janvier 2027) : un texte posé là est flou. Un écran fixe et plein, comme la vidéo, y échappe.

     const ip = require('../outils/iphone16');
     const ctx = await b.newContext({...ip.CTX}); await ip.pose(ctx);  const p = await ctx.newPage(); await ip.marges(p);
     await ip.photo(p, 'jour.png')        // l'écran entier : barre d'état, encoche, coins ronds, trait du bas
   Seul :  node outils/iphone16.js dossier jour seances ecole …  (BASE=… l'adresse, TH=light le thème) */
const H = 852, HAUT = 59, BAS = 34, L = 393;
const CTX = {viewport:{width:L, height:H - HAUT}, screen:{width:L, height:H}, deviceScaleFactor:3, isMobile:true, hasTouch:true, serviceWorkers:'block', timezoneId:'Europe/Paris', locale:'fr-FR',
  userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'};
async function pose(ctx){
  await ctx.addInitScript(`Object.defineProperty(navigator, 'standalone', {get:() => true}); Object.defineProperty(screen, 'height', {get:() => ${H}});`);
  /* 100vh et 100lvh valent tout l'écran ; 100dvh, ce qu'on voit */
  await ctx.route(/\.css(\?|$)/, async r => { const x = await r.fetch(), t = await x.text(); await r.fulfill({response:x, body:t.replace(/(\d+(?:\.\d+)?)l?vh\b/g, (_, n) => (+n * H / 100).toFixed(2) + 'px')}); });
}
async function marges(p){ const c = await p.context().newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', {insets:{top:0, topMax:0, bottom:BAS, bottomMax:BAS}}); }
/* l'image de l'écran, telle qu'on la voit en main. o.couche : le téléphone est tenu couché, l'image est redressée ;
   o.plein : la page prend tout l'écran, derrière l'heure (pour comparer) */
async function photo(p, ou, o = {}){
  const {clair, teinte, net} = await p.evaluate(() => { const d = document.documentElement, f = [...document.querySelectorAll('.vstudy,.fin,#runner,.ob0')].some(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return c.position === 'fixed' && c.visibility !== 'hidden' && r.top <= 0 && r.width >= innerWidth - 1 && r.height > 40; });
    return {clair:d.dataset.theme === 'light' || getComputedStyle(d).colorScheme === 'light', teinte:getComputedStyle(document.body).getPropertyValue('--topc') || getComputedStyle(document.body).backgroundColor, net:f || document.body.classList.contains('vs-fake')}; }), img = (await p.screenshot({type:'png'})).toString('base64');
  const q = await p.context().browser().newPage({viewport:o.couche ? {width:H + 24, height:L + 24} : {width:L + 24, height:H + 24}, deviceScaleFactor:o.dsf || 2}), enc = clair && !o.couche ? '#111' : '#fff', fond = o.couche ? '#000' : teinte;
  await q.setContent(`<style>body{margin:0;background:transparent}#t{position:absolute;left:12px;top:12px;width:${L}px;height:${H}px;border-radius:55px;overflow:hidden;background:${fond};box-shadow:0 0 0 2px #55504a,0 0 0 11px #0b0a09;${o.couche ? `transform-origin:0 0;transform:translate(0,${L}px) rotate(-90deg)` : ''}}
    #t>img{position:absolute;left:0;top:${o.plein ? 0 : HAUT}px;width:${L}px;height:${o.plein ? H : H - HAUT}px}#t>.f{-webkit-mask:linear-gradient(#000 20px,transparent 34px);filter:blur(5px)}#t>.g{-webkit-mask:linear-gradient(#000 26px,transparent 38px);filter:blur(2px)}
    #s{position:absolute;left:0;right:0;top:0;height:${HAUT + 34}px;background:linear-gradient(${fond} 58%,transparent)}#h{position:absolute;left:32px;top:19px;width:70px;text-align:center;font:600 17px -apple-system,Inter,sans-serif;color:${enc}}#i{position:absolute;left:134px;top:11px;width:125px;height:37px;border-radius:19px;background:#000}
    #b{position:absolute;right:33px;top:23px;width:25px;height:12px;border-radius:4px;border:1px solid ${enc};opacity:.9}#b:after{content:"";position:absolute;inset:2px 8px 2px 2px;border-radius:2px;background:${enc}}#z{position:absolute;left:127px;bottom:8px;width:139px;height:5px;border-radius:3px;background:${clair ? '#111' : '#fff'};opacity:.85}</style>
    <div id=t><img src="data:image/png;base64,${img}">${net || o.plein ? '' : ['g', 'f'].map(k => `<img class=${k} src="data:image/png;base64,${img}">`).join('') + '<div id=s></div>'}<div id=h>9:41</div><div id=i></div><div id=b></div><div id=z></div></div>`);
  await q.waitForTimeout(60); await q.screenshot({path:ou, omitBackground:true}); await q.close();
}
module.exports = {H, HAUT, BAS, L, CTX, pose, marges, photo};
if (require.main === module) (async () => {
  const [ou, ...P] = process.argv.slice(2), {chromium} = require('playwright'), TH = process.env.TH || 'dark'; if (!ou || !P.length) { console.log('node outils/iphone16.js <dossier> <onglet[/sous-page]>…'); return; }
  require('fs').mkdirSync(ou, {recursive:true}); const b = await chromium.launch(), ctx = await b.newContext({...CTX, colorScheme:TH}); await pose(ctx);
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', JSON.stringify({v:1, logs:{}, prof:{age:24, height:175, startW:72, weights:{}}, meta:{onboarded:true, hideInstall:true, neuf:'9'}}));`);
  const p = await ctx.newPage(); await marges(p); await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForFunction(() => typeof go === 'function' && document.querySelector('.tabbar'));
  for (const u of P) { const [t, ...s] = u.split('/'); await p.evaluate(([t, s]) => go(t, s || undefined), [t, s.join('/')]); await p.waitForTimeout(2500); await photo(p, `${ou}/${u.replace(/\W/g, '-')}.png`); console.log(u); }
  await b.close();
})();
