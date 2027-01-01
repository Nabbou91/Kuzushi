/* Tako · interface/composants.js
   Les pièces de toutes les pages : titre, retour, choix, champ, réglage, ligne. */
"use strict";
/* 4.0 : un résultat est un cadran : un segment par question, et le compte dedans */
const resRond = (id, ok, n, mot) => `<div class="rond res" role="img" aria-label="${ok} ${mot} sur ${n}"><span class="rd-d">${gravure({m:clamp(n, 6, 24), ph:.42})}</span>${anneau("res:" + id + n + ok, n ? ok / n : 0, {n, vif:1})}<span class="rd-m"><b class="rd-n">${ok}<span class="res-s"> sur ${n}</span></b><small>${mot}</small></span></div>`;
const icOf = s => I[SICO.includes(s.ic) ? s.ic : TYPES[s.type].ic];
function countUp(el){
  const to = +el.dataset.count, t0 = performance.now(), dur = 750, node = el.firstChild; if (!node || !isFinite(to)) return;
  const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); node.nodeValue = Math.round(to * e).toLocaleString("fr-FR"); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function popFx(sel){ if (calm()) return; const el = typeof sel === "string" ? document.querySelector(sel) : sel; if (!el) return; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
function burst(host){
  if (calm() || !host) return; const b = document.createElement("div"); b.className = "burst";
  b.innerHTML = Array.from({length:16}, (_, i) => `<i style="--a:${(i / 16 * 360 + Math.random() * 14).toFixed(0)}deg;--d:${(60 + Math.random() * 50).toFixed(0)}px;--k:${["var(--c)","var(--act)","var(--cardio)","var(--tapis)"][i % 4]}"></i>`).join("");
  host.appendChild(b); setTimeout(() => b.remove(), 1400);
}
/* « Retour » : la page d'où l'on vient (fil.js) ; quand il n'y en a pas, le parent que la page donne ici. plus : une classe, d'autres attributs */
const backTo = (tab, label, sub = "", cl = "", plus = "") => { const z = filAvant(), t = z?.nom ? esc(z.nom) : label; FIL.par = tab + "/" + sub;
  return `<button class="back${cl && " " + cl}" ${z ? `data-act="retour" data-pk="${esc(z.k)}"` : `data-act="go" data-tab="${tab}"${sub ? ` data-sub="${sub}"` : ""}`}${plus && " " + plus} aria-label="Retour : ${t}">${I.back}<span>${t}</span></button>`; };
/* une ligne qui mène quelque part : son titre, et ce qu'on y trouve */
const ligne = (at, t, s) => `<button class="sm-l" ${at}><span><b>${t}</b><small>${s}</small></span>${I.chev}</button>`;
const H = (t, sub = "", right = "") => `<header class="top" style="padding-top:2px"><div><h1>${t}</h1>${sub ? `<p class="sub">${sub}</p>` : ""}</div>${right}</header>`;
const stepper = (attr, val, unit, dec, inc, label, mode = "numeric", cls = "") => `<div class="stepper ${cls}"><button ${attr} data-d="${dec}" aria-label="Moins">${I.minus}</button><label class="val"><input ${attr.replace("data-act=\"", "data-x=\"")} inputmode="${mode}" value="${esc(val)}" style="--len:${lenOf(val)}" aria-label="${esc(label)}"><span class="u">${unit}</span></label><button ${attr} data-d="${inc}" aria-label="Plus">${I.add}</button></div>`;
const seg = (act, cur, opts, extra = "") => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-act="${act}" data-v="${v}" ${extra} aria-pressed="${String(cur) === String(v)}">${l}</button>`).join("")}</div>`;
const field = (id, label, val, attrs = "", unit = "") => `<div class="field"><label for="${id}">${label}</label><div style="position:relative"><input class="input" id="${id}" value="${esc(val ?? "")}" ${attrs}>${unit ? `<span class="unit-in">${unit}</span>` : ""}</div></div>`;
const swipe = (html, type, id) => `<div class="sw"><button class="sw-del" data-act="del" data-v="${type}" data-k="${id}" tabindex="-1">${I.trash}Supprimer</button>${html}</div>`;
const pfRow = (ic, t, d, act, on) => `<button class="li" ${act}${on ? ' aria-current="true"' : ""}><span class="ic">${ic}</span><span><b>${t}</b><span>${esc(d)}</span></span><span class="chev">${I.chev}</span></button>`;
/* 2.147 : un réglage qui s'allume ou s'éteint est un interrupteur, comme partout ailleurs (data-v = ce qu'il devient) */
const pfTgl = (k, t, d, on) => `<button class="li noic" data-act="pf-${k}" data-v="${on ? 0 : 1}" aria-pressed="${!!on}"><span><b>${t}</b><span>${d}</span></span><span class="tgl${on ? " on" : ""}" aria-hidden="true"></span></button>`;
function setPressed(b){ b.parentElement.querySelectorAll("[aria-pressed]").forEach(z => z.setAttribute("aria-pressed", String(z === b))); }
