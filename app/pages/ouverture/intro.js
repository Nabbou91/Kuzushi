/* Tako · pages/ouverture/intro.js
   L'ouverture de l'app : Koro-sensei, le cadran qui se ferme, l'iris. */
"use strict";
/* ============================== DÉMARRAGE ============================== */
/* Contempler le fond : l'app s'efface, un toucher la fait revenir. */
function peek(on){
  document.body.classList.toggle("peeking", on); $("#peekout")?.remove();
  if (on) { document.body.insertAdjacentHTML("beforeend", `<button id="peekout" aria-label="Revenir à l'app"><span>Touche pour revenir</span></button>`); $("#peekout").addEventListener("click", e => { e.stopPropagation(); peek(false); }, {once:true}); }
}
/* L'ouverture. Elle est déjà à l'écran (index.html), posée sur l'image de lancement ; quand l'app est prête, le cadran se ferme autour de
   Koro-sensei, puis il file se poser où est celui du jour : autour du poing du héros. La page entre au moment où le voile s'ouvre, pas
   après : elle clignotait (4.3). */
/* vite : on revient d'une autre app, la page d'avant est déjà prête : l'iris s'ouvre tout de suite */
function intro(vite){
  const el = $("#intro"); if (!el) return; if (calm()) { el.remove(); introBarre(); return; }
  const t = Math.max(0, 240 - performance.now() + (window.INTRO || 0)); /* le temps que l'image de lancement finisse de s'effacer */
  if (vite) { el.classList.add("vite"); setTimeout(introFin, t); return; }
  el.querySelector(".rond").insertAdjacentHTML("beforeend", anneau("intro", 1, {n:12, or:false}).replace(/<path class="lu" d="([^"]*)"\/>/, (_, d) => d.split("M").slice(1).map(x => `<path class="lu" d="M${x}"/>`).join("")));
  el.querySelectorAll(".lu").forEach((s, k) => s.animate([{opacity:0}, {opacity:1}], {duration:240, delay:t + k * 32, fill:"both"}));
  setTimeout(introFin, t + 640);
}
function introFin(){
  const el = $("#intro"); if (!el || el.classList.contains("out")) return; const r = el.querySelector(".rond"), c = view()?.querySelector(".rond"), a = r.getBoundingClientRect(), b = c?.getBoundingClientRect();
  if (b?.width) r.style.transform = `translate(${(b.left + b.width / 2 - a.left - a.width / 2).toFixed(1)}px,${(b.top + b.height / 2 - a.top - a.height / 2).toFixed(1)}px) scale(${(b.width / a.width).toFixed(3)})`;
  /* l'iris : du milieu du cadran jusqu'au coin le plus loin ; la barre d'état change quand il arrive en haut */
  const x = a.left + a.width / 2, y = a.top + a.height / 2, V = el.style; V.setProperty("--ix", x.toFixed(1) + "px"); V.setProperty("--iy", y.toFixed(1) + "px"); V.setProperty("--is", Math.ceil(2.06 * Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + "px"); V.setProperty("--vers", themeNuit() ? "#fff" : "#10142a");
  if (CSS.supports("mask-composite", "exclude") || CSS.supports("-webkit-mask-composite", "xor")) { el.classList.add("iris"); el.offsetWidth; }
  el.classList.add("out"); setTimeout(introBarre, 210); enterFx(false, true); setTimeout(() => el.remove(), 540); /* après son vol, même si le téléphone est lent */
}
/* la barre d'état quitte les couleurs du téléphone pour celles de la page */
function introBarre(){ themePose(1); if (setTop.k) setTop(setTop.k); }

/* ce que font ses boutons */
agir({
  peek: () => peek(true)
});
