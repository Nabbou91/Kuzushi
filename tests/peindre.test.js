// 6.0 — peindre.js : ajuster une page doit donner exactement la même page que la réécrire, quoi que l'app y ait ajouté entre-temps.
// Des milliers de pages au hasard, changées au hasard, avec une main qui passe entre deux dessins ; puis les cas qui comptent, un par un.
const { chromium } = require('./pw'), fs = require('fs'), path = require('path'), errs = [], ok = (c, m) => { if (!c) { errs.push(m); console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => ok(false, 'page : ' + e.message)); await p.setContent('<!doctype html><main id="v"></main>');
  await p.addScriptTag({content:fs.readFileSync(path.join(__dirname, '../app/noyau/peindre.js'), 'utf8')});
  const R = await p.evaluate(() => {
    let g = 7; const alea = n => { g = (g * 1103515245 + 12345) % 2147483648; return g % n; }, un = L => L[alea(L.length)];
    const noeud = d => { const t = alea(9); if (t < 2 || d > 3) return 'mot' + alea(5) + ' ';
      const T = un(['div', 'section', 'button', 'p', 'ul', 'span', 'details']), c = alea(3) ? ` class="${un(['a', 'b', 'c d', 'e'])}"` : '', k = alea(3) ? '' : ` data-act="${un(['x', 'y'])}" data-k="${alea(6)}"`, s = alea(4) ? '' : ` style="--n:${alea(4)};color:${un(['red', 'blue'])}"`, a = alea(5) ? '' : ` aria-pressed="${!alea(2)}"`;
      return `<${T}${c}${k}${s}${a}>${T === 'details' ? '<summary>s' + alea(3) + '</summary>' : ''}${Array.from({length:alea(5)}, () => noeud(d + 1)).join('')}</${T}>`; };
    const page = () => Array.from({length:1 + alea(7)}, () => noeud(0)); const v = document.getElementById('v'), D = document.createElement('div'); let faux = 0, n = 0, ex = '';
    const norme = e => { const c = e.cloneNode(true); c.querySelectorAll('[data-hors]').forEach(x => x.remove()); c.querySelectorAll('*').forEach(x => { x.classList.remove('vivant'); if (!x.getAttribute('class')) x.removeAttribute('class'); if (!x.getAttribute('style')) x.removeAttribute('style'); else x.setAttribute('style', [...x.style].sort().map(q => q + ':' + x.style.getPropertyValue(q).trim()).join(';')); const A = [...x.attributes].map(z => [z.name, z.value]).sort(); A.forEach(([k]) => x.removeAttribute(k)); A.forEach(([k, z]) => x.setAttribute(k, z)); }); c.normalize(); return c.innerHTML; };
    for (let t = 0; t < 400; t++) { let P = page(); peindre(v, P.join(''), 'p' + t);
      for (let k = 0; k < 6; k++) { const L = v.querySelectorAll('*'); /* la main de l'app : une classe, un ajout, un texte, un morceau réécrit, un nœud retiré */
        for (let z = alea(4); z > 0 && L.length; z--) { const e = L[alea(L.length)], q = alea(5); if (!v.contains(e)) continue; if (q === 0) e.classList.add('vivant'); else if (q === 1) e.insertAdjacentHTML(un(['afterbegin', 'beforeend']), '<i data-hors>+</i>'); else if (q === 2) { if (e.firstChild?.nodeType === 3) e.firstChild.nodeValue = 'changé'; } else if (q === 3) e.innerHTML = '<b>réécrit</b>'; else e.remove(); }
        const q = alea(6); if (q === 0) P.splice(alea(P.length), 1); else if (q === 1) P.splice(alea(P.length + 1), 0, noeud(0)); else if (q === 2 && P.length > 1) P.push(P.shift()); else if (q === 3) P[alea(P.length)] = noeud(0); else if (q === 4 && P.length) { const i = alea(P.length); P[i] = P[i].replace(/mot\d/, 'neuf'); }
        peindre(v, P.join(''), 'p' + t); D.innerHTML = P.join(''); n++; const a = norme(v), b = norme(D); if (a !== b) { faux++; let z = 0; while (a[z] === b[z]) z++; ex ||= '…' + a.slice(Math.max(0, z - 160), z + 90) + '\n≠\n…' + b.slice(Math.max(0, z - 160), z + 90); } } }
    /* un par un */
    const C = {}, $ = s => v.querySelector(s);
    peindre(v, '<h1>Titre</h1><input id="i" value="a"><details><summary>x</summary>dedans</details><ul><li data-k="1">un</li><li data-k="2">deux</li><li data-k="3">trois</li></ul><p class="n">3 kg</p>', 'q');
    const h = $('h1'), i = $('#i'), L = [...v.querySelectorAll('li')]; i.focus(); i.value = 'abc'; i.setSelectionRange(2, 2); $('details').open = true; $('.n').firstChild.nodeValue = '3\u00a0kg'; v.insertAdjacentHTML('afterbegin', '<canvas data-tenu></canvas>'); L[1].classList.add('tenue'); const txt = $('.n').firstChild;
    peindre(v, '<h1>Titre</h1><input id="i" value="b"><details><summary>x</summary>dedans</details><ul><li data-k="3">trois</li><li data-k="1">un</li><li data-k="2">deux !</li></ul><p class="n">3 kg</p>', 'q');
    C.titre = $('h1') === h; C.champ = $('#i') === i && document.activeElement === i && i.value === 'abc' && i.selectionStart === 2; C.volet = $('details').open; C.canvas = v.firstChild.nodeName === 'CANVAS';
    C.ordre = [...v.querySelectorAll('li')].map(x => x.textContent).join() === 'trois,un,deux !' && v.querySelectorAll('li')[2] === L[1] && L[1].classList.contains('tenue'); C.insecable = $('.n').firstChild === txt && txt.nodeValue === '3\u00a0kg';
    peindre(v, '<h1>Autre</h1>', 'r'); C.neuve = !v.querySelector('canvas') && $('h1') !== h && v.children.length === 1;
    /* vite : une page de 3 000 nœuds où un seul mot change */
    const gros = k => Array.from({length:600}, (_, i) => `<div class="l" data-k="${i}"><b>Fiche ${i}</b><span class="x">${i === k ? 'ici' : 'non'}</span></div>`).join(''); peindre(v, gros(1), 's'); const t0 = performance.now(); for (let k = 2; k < 12; k++) peindre(v, gros(k), 's'); C.ms = (performance.now() - t0) / 10;
    return {faux, n, ex, C}; });
  ok(!R.faux, `${R.faux} pages sur ${R.n} ne finissent pas pareil\n${R.ex}`); for (const [k, x] of Object.entries(R.C)) if (k !== 'ms') ok(x, 'perdu : ' + k); ok(R.C.ms < 60, 'lent : ' + R.C.ms.toFixed(1) + ' ms');
  console.log(errs.length ? errs.length + ' FAIL' : `peindre OK (${R.n} pages, ${R.C.ms.toFixed(1)} ms pour 1 800 nœuds)`); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
