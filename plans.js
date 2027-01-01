/* ============================== L'AUTRE DIMENSION (5.0) ==============================
   « Tu peux visuellement faire passer à une autre dimension ? Vraiment mieux », puis « il faut un ratio entre les couleurs, la place que prennent
   les fonds et la lisibilité des infos, sans être bombardé visuellement », et devant trois dosages : « Équilibre c'est parfait ».

   Chaque page s'ouvre sur une affiche, séparée en plans : le fond, le personnage, et un mot géant devant (ou derrière la tête). Sous le doigt
   ils ne bougent pas ensemble : on voit la profondeur. Les cheveux, les flammes et l'eau ondulent. L'arrivée est forte et se calme en deux
   secondes ; quand on ne touche plus à rien, tout s'arrête, et le téléphone se repose.

   La recette Équilibre, à ne pas forcer sans le lui demander : l'image sur la moitié haute (PL_AR), les infos dessous, sur la lumière floue et
   sombre de la scène (ambiance.js), sans boîte ; une ombre autour du personnage, un mouvement réduit de plus de moitié. 5.0.1 : « le moteur est pas encore super beau » : plus de gris,
   les couleurs presque entières, un halo, des ombres teintées, et l'image se dissout en flou en haut comme en bas au lieu d'être coupée.

     le mot     un vrai titre de la page (.mot) : net, lu par VoiceOver, posé au bas de l'image par plCadre ;
     la toile   une seule pour toute l'app (WebGL 2). Elle passe d'une page à l'autre ; celle qui s'en va emporte une photo (plFige, mouv.js) ;
     le repli   deux images posées au même endroit : visibles tout de suite, avant la toile, ou à sa place si le téléphone la refuse.
   Quelle affiche, sur quelle page : anime.js. Les images et leurs mesures : le paquet (kuzushi-fiches, anime/). */
"use strict";
/* la part de l'écran que prend l'image, page par page */
const PL_AR = {jour:.585, repos:.60, seances:.475, chrono:.655, jeu:.53, ecole:.53, nutrition:.50, progres:.50, profil:.50, fin:.57, seance:.44, etat:.56, debut:.62};
const PLN = {cv:null, gl:null, ko:false, T:new Map(), v:null, inc:{x:0, y:0, tx:0, ty:0, m:0}, elan:0, amp:0, vif:0, raf:0, der:0, t:0, D:0, lent:0, n:0, s:0};

/* ---------- Le dessin ---------- */
const PL_VS = `#version 300 es
in vec2 a;out vec2 p;uniform vec2 res;void main(){p=a*res;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0,1);}`;
const PL_FS = `#version 300 es
precision highp float;in vec2 p;out vec4 o;uniform sampler2D t,mp;uniform vec4 q,ma;uniform vec2 inc,foc,res;uniform float zo,tm,mv,fond,mode,sat,lu,sp,fe;uniform vec3 c0,c1,cl,nu,foy,dg,mt;
float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 v){return n(v)*.55+n(v*2.1+3.7)*.3+n(v*4.3+9.1)*.15;}
/* un flou de l flous de moitié : la version réduite de l'image, lue en spirale pour que les carrés ne se voient pas */
vec4 lit(vec2 u,float l){if(l<.15)return texture(t,u);vec2 e=exp2(l)*1.1/vec2(textureSize(t,0));vec4 s=vec4(0);float w=h(p)*6.28;for(int i=0;i<10;i++){float k=float(i)+.5,a=k*2.4+w;s+=textureLod(t,clamp(u+vec2(cos(a),sin(a))*e*sqrt(k/10.)*1.6,.001,.999),max(0.,l-1.));}return s*.1;}
void main(){
  /* ma : en haut, où l'image se dissout quand elle passe sous l'heure ; en bas, où elle rend la page à sa lumière */
  float ha=1.-smoothstep(ma.x,ma.x+ma.y,p.y),ba=smoothstep(ma.z,ma.w,p.y);
  if(mode>1.5){o=vec4(0,0,0,(1.-ba*ba*(3.-2.*ba))*(1.-ha*ha));return;}
  vec2 e=(p-foc)/zo+foc,u=(e-q.xy)/q.zw;vec4 c;
  if(mode>.5){float d=length((u-vec2(.52,.34))/vec2(.62,.42)),f=fb(vec2(u.x*3.+tm*.03,u.y*3.+tm*.05));c=vec4(mix(c1,c0,smoothstep(0.,1.05,d+f*.22-.1)),1.);} /* une affiche sans décor : une lumière, qui respire */
  else{
    vec3 k=texture(mp,clamp(u,0.,1.)).rgb;u-=inc*(k.r-.45)*.022;
    if(mv>0.&&k.g>.02){vec2 w=vec2(fb(u*vec2(7.,5.)+vec2(tm*.18,tm*.42)),fb(u*vec2(6.,7.)+vec2(7.3-tm*.13,tm*.5)))-.5,w2=vec2(n(u*22.+vec2(0,tm*1.5)),n(u*20.+vec2(5.,tm*1.2)))-.5;u+=(w*1.9+w2*.45)*mv*k.g;}
    float l=max(5.*ha,4.6*smoothstep(ma.z-24.,ma.w-10.,p.y));vec2 v=clamp(u,.001,.999);c=lit(v,l);
    if(fond<.5){vec2 b=step(vec2(0),u)*step(u,vec2(1));c*=b.x*b.y*smoothstep(0.,.02,u.x)*smoothstep(0.,.02,1.-u.x);}else c.rgb*=nu;
    /* le halo : ce qui est clair rayonne autour */
    vec3 g=textureLod(t,v,5.).rgb*.6+textureLod(t,v,6.3).rgb*.4;if(fond>.5)g*=nu;g=max(g-.32*c.a,0.)*.4*c.a;c.rgb=c.rgb+g*(1.-min(c.rgb,1.));}
  /* un peu plus de profondeur dans les tons, puis une ombre de la couleur de la scène, jamais grise */
  float a=max(c.a,.001);vec3 x=clamp(c.rgb/a,0.,1.);x=mix(x,x*x*(3.-2.*x),.22);float y=dot(x,vec3(.3,.59,.11));x=mix(vec3(y),x,sat)*lu;
  float d=length((p-foy.xy)/vec2(1.,1.12))/foy.z,m=sp*smoothstep(.62,1.6,d);x=x*(1.-m)+c0*m*.55*(.35+y);
  x+=cl*x*dg.z*exp(-dot(p-dg.xy,p-dg.xy)/(res.x*res.x*.09)); /* la lumière suit le doigt */
  /* derrière le mot et le texte, seuls les clairs baissent : on lit sans voile sombre sur l'image */
  float z=max(smoothstep(mt.x-70.,mt.x+6.,p.y)*(1.-smoothstep(mt.y,mt.y+50.,p.y)),smoothstep(mt.z-60.,mt.z+10.,p.y)),L=dot(x,vec3(.3,.59,.11)),pc=mix(.5,.4,smoothstep(mt.z-60.,mt.z+10.,p.y)),kn=pc*.6;
  if(L>kn)x*=mix(1.,(kn+(pc-kn)*(1.-exp((kn-L)/(pc-kn))))/L,z);
  x+=(h(p+fract(tm))-.5)*.014; /* un grain très fin : aucun dégradé ne fait de marches */
  o=vec4(clamp(x,0.,1.)*c.a,c.a)*smoothstep(-.001,fe,(p.x-q.x)/q.z);}`; /* fe : sur un écran large, l'affiche sort de l'ombre par la gauche */
const PL_VP = `#version 300 es
in vec4 a;out vec2 k;uniform vec2 res;uniform float dpr;void main(){gl_Position=vec4(a.x/res.x*2.-1.,1.-a.y/res.y*2.,0,1);gl_PointSize=a.z*dpr;k=vec2(a.w,a.z);}`;
const PL_FP = `#version 300 es
precision highp float;in vec2 k;out vec4 o;uniform vec3 c0,c1;void main(){float d=length(gl_PointCoord-.5)*2.,net=k.y>16.?.0:.55,a=smoothstep(1.,net,d)*k.x;vec3 c=mix(c0,c1,smoothstep(.7,0.,d));o=vec4(c*a,a*.25);}`;
const plRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
/* Des poussières dans la lumière, peu : toujours les mêmes */
const PL_GR = (() => { let g = 7; const A = () => (g = g * 16807 % 2147483647) / 2147483647; return Array.from({length:22}, (_, i) => { const f = i < 4; return {x:A(), y:A(), s:f ? 24 + A() * 36 : 1.5 + A() ** 2 * 3.5, v:.5 + A(), p:A() * 9, a:f ? .1 + A() * .1 : .35 + A() * .65, d:f ? 1.6 : .2 + A()}; }); })();
function plGl(){
  if (PLN.gl || PLN.ko) return PLN.gl; const cv = PLN.cv = document.createElement("canvas"); cv.className = "pl-c"; let gl = null;
  /* pas de carte graphique (un vieil ordinateur, un essai) : les images de repli suffisent, une toile calculée par le processeur ramerait */
  try { gl = cv.getContext("webgl2", {alpha:true, premultipliedAlpha:true, antialias:false, depth:false, powerPreference:"high-performance", failIfMajorPerformanceCaveat:!window.PLGL}); } catch {}
  if (!gl) { PLN.ko = true; PLN.cv = null; return null; }
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); PLN.gl = PLN.A = null; PLN.T.clear(); cancelAnimationFrame(PLN.raf); PLN.raf = 0; PLN.v?.el.classList.remove("gl"); });
  cv.addEventListener("webglcontextrestored", () => { if (plProg(cv.getContext("webgl2")) && PLN.v) plToile(); });
  return plProg(gl); }
function plProg(gl){
  const P = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || "nuanceur"); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const w = gl.getActiveUniform(p, i).name; u[w] = gl.getUniformLocation(p, w); } return {p, u, a:gl.getAttribLocation(p, "a")}; };
  try { PLN.A = P(PL_VS, PL_FS); PLN.B = P(PL_VP, PL_FP); PLN.quad = gl.createBuffer(); PLN.pts = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, PLN.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); return PLN.gl = gl; }
  catch (e) { console.info("Scène :", e?.message || e); PLN.ko = true; PLN.gl = PLN.cv = null; return null; } }
/* Les images d'une affiche, dans la carte graphique ; deux affiches au plus, le reste est rendu */
function plTex(f, s){
  const gl = PLN.gl, vu = PLN.T.get(f); if (vu) { PLN.T.delete(f); PLN.T.set(f, vu); return vu; }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
  for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); PLN.T.set(f, t);
  while (PLN.T.size > 6) { const [k, z] = PLN.T.entries().next().value; gl.deleteTexture(z); PLN.T.delete(k); } return t; }
function plDessine(){
  const gl = PLN.gl, V = PLN.v; if (!gl || !V?.g || gl.isContextLost()) return false; const {A, inc} = PLN, {W, S, x, y, w, h, m0, m1, fe} = V.g, C = V.C, F = C.f, u = A.u, D = PLN.D, calme = calm(), e = PLN.elan, t = PLN.t;
  const cw = Math.round(W * D), ch = Math.round(S * D), cv = PLN.cv; if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } gl.viewport(0, 0, cw, ch);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(A.p); gl.bindBuffer(gl.ARRAY_BUFFER, PLN.quad); gl.enableVertexAttribArray(A.a); gl.vertexAttribPointer(A.a, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(u.res, W, S); gl.uniform2f(u.inc, inc.x, inc.y); gl.uniform2f(u.foc, x + w * .5, y + h * .3); gl.uniform1f(u.tm, t); gl.uniform1f(u.sat, .94 + e * .1); gl.uniform1f(u.lu, .97 + e * .06); gl.uniform1f(u.sp, .5 * (1 - e * .5)); gl.uniform3f(u.foy, x + w * .5, y + w * .5, w * .6); gl.uniform1f(u.fe, fe || .0001);
  gl.uniform3fv(u.nu, C.nu || [1, 1, 1]); gl.uniform3fv(u.c0, plRgb(C.pn[1])); gl.uniform3fv(u.c1, plRgb(C.o).map(v => v * .95)); gl.uniform3fv(u.cl, plRgb(C.l)); gl.uniform3f(u.dg, PLN.dx || 0, (PLN.dy || 0) + PLN.s, Math.min(1, inc.m) * .3); { const s = PLN.s; gl.uniform4f(u.ma, s - 1, s > 0 ? Math.min(V.g.fh, 30 + s * 1.6) : .001, m0, m1); if (s <= 0) gl.uniform4f(u.ma, -9, .001, m0, m1); } gl.uniform3f(u.mt, ...V.g.mt); gl.uniform1i(u.t, 0); gl.uniform1i(u.mp, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, PLN.T.get(F.m)); gl.activeTexture(gl.TEXTURE0);
  const plan = (f, d, fond, mode, mv, ds) => { if (f) gl.bindTexture(gl.TEXTURE_2D, PLN.T.get(f)); gl.uniform4f(u.q, x + inc.x * d * 15, y + inc.y * d * 11 + PLN.s * ds, w, h); gl.uniform1f(u.zo, 1 + (d > 0 ? .012 * Math.sin(t * .55) * PLN.amp : 0) + e * .05 * (1 + d)); gl.uniform1f(u.mv, calme ? 0 : mv * (.4 + e * .6) * PLN.amp); gl.uniform1f(u.fond, fond); gl.uniform1f(u.mode, mode); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  /* en défilant, le fond reste un peu en arrière */
  plan(F.a, F.b ? -.55 : 0, 1, F.a ? 0 : 1, .009, .07); if (F.b && !C.h) plan(F.b, .32, 0, 0, .004, .02);
  if (!calme && PLN.amp > .02) { const L = new Float32Array(PL_GR.length * 4), B = PLN.B; PL_GR.forEach((g, i) => { const w2 = W + 80, h2 = S + 80; L.set([((g.x * w2 + 5 * g.v * t + Math.sin(t * .9 * g.v + g.p) * 12) % w2 + w2) % w2 - 40 + inc.x * g.d * 16, ((g.y * h2 - 9 * g.v * t) % h2 + h2) % h2 - 40 + inc.y * g.d * 12, g.s, g.a * .3 * PLN.amp * (.55 + .45 * Math.sin(t * 3 * g.v + g.p))], i * 4); });
    gl.useProgram(B.p); gl.bindBuffer(gl.ARRAY_BUFFER, PLN.pts); gl.bufferData(gl.ARRAY_BUFFER, L, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(B.a); gl.vertexAttribPointer(B.a, 4, gl.FLOAT, false, 0, 0); gl.uniform2f(B.u.res, W, S); gl.uniform1f(B.u.dpr, D); gl.uniform3fv(B.u.c0, plRgb(C.o)); gl.uniform3fv(B.u.c1, plRgb(C.l)); gl.drawArrays(gl.POINTS, 0, PL_GR.length);
    gl.useProgram(A.p); gl.bindBuffer(gl.ARRAY_BUFFER, PLN.quad); gl.enableVertexAttribArray(A.a); gl.vertexAttribPointer(A.a, 2, gl.FLOAT, false, 0, 0); }
  gl.blendFunc(gl.ZERO, gl.SRC_ALPHA); gl.uniform1f(u.mode, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return true; }

/* ---------- Le temps ----------
   La scène vit huit secondes après une arrivée ou un geste, puis se pose en douceur et la boucle s'arrête : rien ne tourne quand on lit. */
const plReveil = (ms = 8000) => { PLN.vif = Math.max(PLN.vif, performance.now() + ms); if (!PLN.raf && PLN.v && !document.hidden) { PLN.der = 0; PLN.raf = requestAnimationFrame(plTic); } };
const plCache = () => { const V = PLN.v; return !V?.el.isConnected || !V.g || V.sc && V.sc.scrollTop > V.g.S || V.sc && document.body.matches(".run-on") || V.sc && document.getElementById("fin") || document.getElementById("scrim"); };
function plTic(now){
  PLN.raf = 0; if (plCache() || document.hidden) return; const vrai = PLN.der ? (now - PLN.der) / 1000 : .016, dt = Math.min(.05, vrai), inc = PLN.inc, calme = calm(), actif = now < PLN.vif && !calme;
  PLN.der = now; PLN.t += dt * (.25 + .75 * PLN.amp); PLN.elan = calme ? 0 : PLN.elan * Math.exp(-Math.min(vrai, .5) * 1.5); PLN.amp += ((actif ? 1 : 0) - PLN.amp) * (1 - Math.exp(-Math.min(vrai, .5) * (actif ? 4 : 1.3))); if (calme) PLN.amp = 0;
  inc.m = Math.max(0, inc.m - dt * .5); const k = Math.min(1, inc.m * 2), but = (a, b) => a * PLN.amp * (1 - k) + b * k; inc.x += (but(Math.sin(PLN.t * .42) * .5, inc.tx) - inc.x) * (1 - Math.exp(-dt * 5)); inc.y += (but(Math.sin(PLN.t * .31 + 1) * .42, inc.ty) - inc.y) * (1 - Math.exp(-dt * 5)); if (calme) inc.x = inc.y = 0;
  const V = PLN.v, gl = V.el.classList.contains("gl") && plDessine(); if (!gl) plRepli();
  /* le mot glisse avec la profondeur ; la tête qui passe devant lui aussi */
  if (V.mot) V.mot.style.transform = `translate3d(${(inc.x * 6.5).toFixed(2)}px,${(inc.y * 4.5).toFixed(2)}px,0)`; if (V.fg) V.fg.style.transform = `translate3d(${(inc.x * 4.8).toFixed(2)}px,${(inc.y * 3.5 + PLN.s * .02).toFixed(2)}px,0) scale(${(1 + PLN.elan * .066).toFixed(4)})`;
  /* un téléphone qui peine : une toile moins fine, puis les images seules */
  if (gl && ++PLN.n > 40 && dt < .049) { PLN.lent = PLN.lent * .95 + dt * .05; if (PLN.lent > .036) { PLN.n = 0; PLN.lent = .016; if (PLN.D > 1.6) PLN.D = Math.max(1.5, PLN.D - .75); else { PLN.ko = true; V.el.classList.remove("gl"); } } }
  if (actif || PLN.amp > .004 || PLN.elan > .01) PLN.raf = requestAnimationFrame(plTic); else PLN.der = 0; }
/* Sans la toile, les deux images glissent l'une devant l'autre : la profondeur reste, sans l'ondulation */
function plRepli(){ const V = PLN.v, i = PLN.inc; if (!V) return; for (const [e, d, s] of [[V.a, V.b || V.fg ? -.55 : 0, .07], [V.b, .32, .02]]) if (e) e.style.transform = `translate3d(${(i.x * d * 15).toFixed(2)}px,${(i.y * d * 11 + PLN.s * s).toFixed(2)}px,0) scale(${(1 + PLN.elan * .05 * (1 + d)).toFixed(4)})`; }

/* ---------- Le mot ----------
   Il prend toute la largeur : une ligne s'il y reste assez grand, sinon deux, aucun mot coupé. */
const plMes = document.createElement("canvas").getContext("2d");
const motL = t => { plMes.font = `600 100px ${getComputedStyle(document.body).getPropertyValue("--h") || "sans-serif"}`; return plMes.measureText(t).width / 100 - .052 * Math.max(0, t.length - 1); };
function motCoupe(t, W, max = 112, min = 62, max2 = 82){
  const M = t.split(/[ \u00a0]+/), f1 = W / motL(t); if (M.length < 2 || f1 >= min) return {L:[t], f:Math.min(max, f1)}; let b = null;
  for (let i = 1; i < M.length; i++) { const L = [M.slice(0, i).join(" "), M.slice(i).join(" ")], f = Math.min(max2, ...L.map(x => W / motL(x))); if (!b || f > b.f + .5) b = {L, f}; }
  if (b.f < 40 && M.length > 2) for (let i = 1; i < M.length - 1; i++) for (let j = i + 1; j < M.length; j++) { const L = [M.slice(0, i), M.slice(i, j), M.slice(j)].map(x => x.join(" ")), f = Math.min(60, ...L.map(x => W / motL(x))); if (f > b.f + 6) b = {L, f}; }
  return b; }
function motPose(e, W, max, min, max2){ const t = e.dataset.m ||= e.textContent.trim(), {L, f} = motCoupe(t, W, max, min, max2), h = L.map(x => `<span>${esc(x)}</span>`).join(" "); if (e.dataset.l !== h) { e.innerHTML = h; e.dataset.l = h; } e.style.fontSize = f.toFixed(1) + "px"; return L.length; }
/* « Tout le corps · puissance » : le mot est « Puissance », le reste se lit dessous */
function motDe(n){ const cap = x => x.charAt(0).toUpperCase() + x.slice(1), L = String(n || "").split(" · "); if (L.length < 2) return [cap(L[0]), ""]; const [a, ...r] = L, b = r.join(" · "); return a.length <= 10 || b.length > 13 ? [cap(a), cap(b)] : [cap(b), cap(a)]; }
/* En tête d'une séance : le mot, et le reste du nom devant la ligne qui suit */
const motSeance = x => motHtml(motDe(x.name)[0], "h1", motDe(x.name)[1] ? ` aria-label="${esc(x.name)}"` : ""), motReste = x => (r => r ? `<b>${esc(r)}</b> ` : "")(motDe(x.name)[1]);
const motHtml = (t, tag = "b", at = "") => `<${tag} class="mot"${at} data-m="${esc(t)}">${esc(t)}</${tag}>`;

/* ---------- La poser ----------
   Dans la page, pour défiler avec elle. host : où elle vit ; mot : le titre ; quoi : la clé de PL_AR ; sc : ce qui défile (rien pour un écran fixe). */
function plMonte(host, k, o){
  const C = ANI.m.plans[k], V0 = PLN.v; if (V0 && V0.k === k && V0.host === host && host.contains(V0.el)) { Object.assign(V0, o); return plCadre(); }
  plOte(); const el = document.createElement("div"); el.className = "pl"; el.dataset.k = k; el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<div class="pl-i"${C.f.a ? "" : ` style="background:radial-gradient(70% 46% at 52% 34%,${C.o},${C.pn[1]})"`}>${C.f.a ? aniIm(C.f.a, "pl-a") : ""}${C.nu ? `<i style="background:rgb(${C.nu.map(v => Math.round(v * 255)).join(",")})"></i>` : ""}${C.f.b && !C.h ? aniIm(C.f.b, "pl-b") : ""}<i class="pl-o"></i></div><i class="pl-v"></i>`;
  let fg = null; if (C.h && C.f.b) { fg = document.createElement("div"); fg.className = "pl-f"; fg.setAttribute("aria-hidden", "true"); fg.innerHTML = aniIm(C.f.b, "pl-b"); }
  host.append(el); if (fg) host.append(fg); PLN.v = {el, fg, k, C, host, a:el.querySelector(".pl-a"), b:el.querySelector(".pl-b"), ...o}; PLN.elan = calm() || o.doux ? 0 : 1; PLN.s = 0; plCadre(); plReveil(9000); plToile(); }
function plOte(){ const V = PLN.v; PLN.v = null; cancelAnimationFrame(PLN.raf); PLN.raf = 0; if (!V) return; if (V.host.contains(V.el)) V.el.remove(); if (V.fg && V.host.contains(V.fg)) V.fg.remove(); if (V.mot) V.mot.style.transform = V.mot.style.marginTop = V.mot.style.marginBottom = ""; }
/* La toile prend le relais des images une fois la page arrivée : charger une affiche dans la carte graphique prend quelques centièmes de seconde */
async function plToile(){
  const V = PLN.v; if (!V || PLN.ko) return; const F = Object.values(V.C.f); try { if (!(await Promise.all(F.map(ambIm))).every(Boolean)) return; } catch { return; }
  await new Promise(r => setTimeout(r, calm() ? 0 : 240)); if (PLN.v !== V || !V.el.isConnected || !plGl()) return;
  try { for (const f of F) if (!(V.C.h && f === V.C.f.b)) plTex(f, ANI.k[f]); } catch { return; } PLN.D = PLN.D || clamp(devicePixelRatio || 1, 1, 3); V.el.querySelector(".pl-i").after(PLN.cv);
  if (!plDessine()) return; void PLN.cv.offsetWidth; V.el.classList.add("gl"); plReveil(6000); }
/* La photo que la page emporte en partant */
function plFige(p){ const V = PLN.v, c = p?.querySelector(".pl-c"); if (!c) return; try { if (V?.el.contains(c)) plDessine(); const n = document.createElement("canvas"), k = Math.min(1, 1.6 / (PLN.D || 1)); n.width = Math.round(c.width * k); n.height = Math.round(c.height * k); n.className = "pl-c"; n.getContext("2d").drawImage(c, 0, 0, n.width, n.height); c.replaceWith(n); } catch { c.remove(); p.querySelector(".pl")?.classList.remove("gl"); } }
/* Où tout se met. Des écarts, jamais des places : la page peut être en train de glisser (oePlace) */
const plH = () => { const s = scroller(); return s === document.scrollingElement ? innerHeight : s.clientHeight || innerHeight; };
function plCadre(){
  const V = PLN.v; if (!V?.el.isConnected) return; const {el, C, host, mot, sc} = V, W = sc ? sc.clientWidth : host.clientWidth, H = V.H = sc ? plH() : host.clientHeight, pc = V.pc = W >= 700, px = v => v.toFixed(1) + "px"; if (!W || !H) return; let ar = PL_AR[V.quoi] || .53; if (pc) ar = Math.min(ar, .62);
  /* le mot d'abord : sa taille, puis sa place, au bas de l'image. Ce qui le précède (la date, une fenêtre ouverte) peut la repousser, jamais la recouvrir */
  const nuit = !sc || oeSombre(), sous = nuit ? 0 : 46; /* le jour, ce qui suit attend que l'image soit finie : du texte foncé dessus ne se lirait pas */
  let bas = ar * H, mt = null; if (mot) { motPose(mot, Math.min(W - 32, sc ? 1e3 : mot.parentNode.clientWidth - 6, pc ? 760 : 520), V.max || (pc ? 148 : 112), V.min || (pc ? 88 : 62), pc ? 116 : 82); mot.style.marginTop = "0px"; const y = sc ? oePlace(mot).y : mot.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop, h = mot.offsetHeight, haut = C.h && !pc, m = haut ? Math.max(0, (V.fin ? 24 : 58) - y) : Math.max(V.air ?? 96, bas + 8 - h - y); mot.style.marginTop = px(m); /* un mot derrière la tête : il est en haut, et sa place en bas reste vide */ mot.style.marginBottom = haut ? px(Math.max(0, bas + 8 - y - m - h) + sous) : sous ? px(sous) : ""; bas = Math.max(bas, y + m + h - 8); mt = [y + m, y + m + h, haut ? bas - 70 : bas]; }
  const S = Math.round(bas + (nuit ? 92 : 78)), r = C.r, g = sc ? host.offsetLeft : 0; let w, x, y, fe = 0;
  if (!pc) { w = Math.max(W + 24, (S + 10) / r); x = (W - w) / 2; y = -8; } else { w = clamp(W * .66, Math.min(W + 24, S / r), Math.max(1040, S / r)); x = W - w + 12; y = -clamp(C.fy * w * r - S * .40, 8, Math.max(8, w * r - S)); fe = x > 1 ? .34 : 0; }
  const h = w * r; V.g = {fh:nuit ? 150 : 84, pcx:pc && sc ? scroller().offsetLeft : 0, W, S, x, y, w, h, m0:nuit ? bas - 26 : bas + 2, m1:nuit ? S : bas + 50, bas, fe, mt:mt || [-999, -999, bas]};
  el.style.cssText = `left:${-g}px;width:${W}px;height:${S}px;--b:${px(bas)};--m0:${px(V.g.m0)}`; el.classList.toggle("large", !!fe); if (fe && !nuit) el.style.setProperty("--fd", C.pn[1]); if (sc) host.style.setProperty("--sc-b", px(bas)); V.fg?.classList.toggle("large", pc); const im = `left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)}`; for (const e of [V.a, V.b]) if (e) { const t = e.style.transform; e.style.cssText = im + (t ? `;transform:${t}` : ""); }
  el.style.setProperty("--vd", C.pn[2]);
  if (V.fg) { V.fg.style.cssText = `left:${-g}px;width:${W}px;height:${S}px;--b:${px(bas)};--m0:${px(V.g.m0)};--vd:${C.pn[2]}`; V.fg.querySelector("img").style.cssText = im; }
  if (sc) ambVerre(bas); if (el.classList.contains("gl")) plDessine(); const G = {x0:x + (sc && W < document.documentElement.clientWidth ? scroller().offsetLeft : 0), y0:y, w, h, W:sc ? document.documentElement.clientWidth : W, y1:bas + 30}; sc ? ambPose(G) : ambFin(host, V.k, G); }

/* ---------- Le doigt ---------- */
for (const e of ["pointermove", "touchmove"]) addEventListener(e, z => { const V = PLN.v; if (!V || calm()) return; const p = z.touches?.[0] || z, i = PLN.inc; i.tx = clamp((p.clientX / innerWidth - .5) * -2, -1, 1); i.ty = clamp((p.clientY / innerHeight - .5) * -2, -1, 1); i.m = 1.4; PLN.dx = p.clientX - (V.g?.pcx || 0); PLN.dy = p.clientY; plReveil(); }, {passive:true});
addEventListener("pointerdown", () => { if (PLN.v && !calm()) plReveil(); }, {passive:true});
addEventListener("DOMContentLoaded", () => $("#scroller")?.addEventListener("scroll", () => { const V = PLN.v; if (!V?.sc || !V.g) return; const b = V.sc.scrollTop, y = clamp(b, 0, V.g.S); if (b < 0 || V.tire) { V.tire = b < 0; for (const e of [V.el, V.fg]) if (e) e.style.transform = b < 0 ? `translateY(${b}px) scale(${(1 - b / V.g.S).toFixed(4)})` : ""; } if (y === PLN.s) return; PLN.s = y; for (const e of [V.el, V.fg]) if (e) { e.style.setProperty("--pls", y + "px"); e.style.setProperty("--plh", (y ? Math.min(V.g.fh, 30 + y * 1.6) : 0) + "px"); } if (V.el.classList.contains("gl")) plDessine(); plReveil(2500); }, {passive:true}));
document.addEventListener("visibilitychange", () => { if (!document.hidden && PLN.v) plReveil(5000); });
addEventListener("resize", () => { clearTimeout(PLN.rz); PLN.rz = setTimeout(plCadre, 120); }); document.fonts?.ready.then(() => { if (typeof state !== "undefined") plCadre(); });
