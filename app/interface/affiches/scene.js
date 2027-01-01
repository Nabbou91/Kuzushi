/* Tako · interface/affiches/scene.js
   Le rendu d'une affiche : le relief, la lumière qui suit le doigt, l'éclat, l'air.
   ============================== LA SCÈNE (5.1) ==============================
   « Inspire toi de ce qui se fait de mieux et fait passer le moteur graphique visuel etc à un niveau encore bien mieux. »

   Une affiche n'est plus deux cartons qui glissent : c'est un relief. Chaque point sait à quelle distance il est et vers où il regarde. Alors la
   caméra tourne vraiment autour du visage, la main tendue avance, la lumière accroche le bord des épaules et les cheveux traînent derrière.

     relief     les scènes spatiales d'Apple : la profondeur, point par point, et le visage qui reste le pivot ;
     lumière    une lumière qu'on promène du doigt : volume, liseré sur le bord éclairé, ombre portée sur le décor, rayons qui passent autour de lui ;
     éclat      ce qui brille vraiment (la foudre, les yeux, une lame) déborde ; un tissu blanc, non ;
     vie        les mèches et les tissus suivent avec du retard, comme dans les jeux d'animé ; il respire ;
     air        des braises, des feuilles, de la brume, devant lui et derrière lui ;
     image      des couleurs plus larges que le web ordinaire quand l'écran les a (P3), un grain très fin, aucun bord net.

   Ici, seulement le dessin : ce qu'il y a dans la carte graphique et comment une image se fait. Où est l'affiche, quand elle vit, ce qu'elle
   porte : plans.js. Les cartes (profondeur, orientation, souplesse, éclat) : le paquet, kuzushi-fiches, anime/outils. */
"use strict";
const SC = {cv:null, gl:null, ko:false, T:new Map(), P:{}, R:null, p3:false, hdr:false, q:3};
/* Les réglages du dessin, à part : tout ce qui se dose est ici.
   6.3 : « certaines images qui agressent pas trop les yeux, c'est mieux que les couleurs pétillantes ». Les images du paquet sont mates ; le moteur
   ne leur remet ni éclat (halo), ni rayons, ni liseré brillant, ni couleurs plus larges que l'écran (gamut). Un peu de grain, comme un papier. */
const SC_R = {amp:31, avance:.17, relief:.55, creux:.55, liser:.34, ombre:.42, sculpt:.13, halo:.08, rayons:.12, brume:.34, flou:1.5, vent:1, souffle:1, gamut:0, grain:.017};

const SC_PLEIN = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0,1);}`;
/* la toile se compte en points, de haut en bas */
const SC_HAUT = `#version 300 es
in vec2 a;out vec2 p;uniform vec2 res;void main(){p=a*res;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0,1);}`;

const SC_OUTILS = `precision highp float;precision highp sampler2D;
uniform sampler2D ta,tb,m1,m2,no;
uniform vec4 q;uniform vec2 res,foc;uniform vec3 cam,nu,cl,co,c0,c1;uniform vec4 lum;uniform vec2 lag;
uniform float zf,tm,vent,flo,soufl,aF,elan,dpr;
#ifdef MOT
uniform sampler2D mo;uniform vec4 mq;uniform float mz;
#endif
#define L709(c) dot(c,vec3(.2126,.7152,.0722))
vec3 lin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
vec3 enc(vec3 c){c=max(c,0.);return max(1.055*pow(c,vec3(.416666667))-.055,0.);}
float ht(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
/* m1 : profondeur du personnage, du décor, souplesse du personnage, éclat ; m2 : orientation (x, y), souplesse du décor, matière */
vec2 dep(vec2 p){return (cam.xy+(p-foc)*cam.z)/q.zw;}
/* Ce qu'on voit au point p : on descend depuis le plus proche jusqu'à toucher le relief */
vec3 relief(vec2 p,bool pers){
  vec2 u0=(p-q.xy)/q.zw,d=dep(p);float lo=dot(abs(d)*q.zw,vec2(1));if(lo<.12){vec4 m=texture(m1,u0);return vec3(u0,pers?m.r:m.g);}
  /* un pas par point de déplacement, à peu près : presque rien au repos, de la précision quand l'angle est fort */
  float n=floor(clamp(lo*(pers?1.3:.6)+4.,5.,float(PAS)*(pers?2.5:1.))),pz=1.,pe=0.,z=1.;vec4 m=texture(m1,u0-d*(1.-zf));pe=1.-(pers?m.r:m.g);
  for(float i=1.;i<=n;i++){z=1.-i/n;m=texture(m1,u0-d*(z-zf));float e=z-(pers?m.r:m.g);if(e<=0.){for(int j=0;j<3;j++){float c=(z+pz)*.5;m=texture(m1,u0-d*(c-zf));if(c-(pers?m.r:m.g)<=0.)z=c;else pz=c;}z=(z+pz)*.5;break;}pz=z;pe=e;}
  return vec3(u0-d*(z-zf),z);}
/* le vent : rien à la racine, tout à la pointe ; l'onde court le long de la mèche, et le retard (lag) tire la pointe */
vec2 souple(vec2 u,float w){if(w<.01)return vec2(0);float f=u.y*4.+u.x*2.5;vec2 b=texture(no,u*vec2(.55,.42)+vec2(-tm*.021,tm*.009)).rg-.5;
  float s=sin(tm*1.55-w*2.6+f)*.62+sin(tm*2.7-w*4.4+f*1.9)*.24;return ((vec2(s,s*.34)*.9+b*2.2)*w*w*vent+lag*w)*vec2(1.,q.z/q.w);}
float net(sampler2D t){return max(0.,log2(float(textureSize(t,0).x)/(q.z*dpr))-.25);}
vec4 flou(sampler2D t,vec2 u,float r,float ph){ /* r : en points */
  float R=r*float(textureSize(t,0).x)/q.z;if(R<.8)return textureLod(t,u,net(t));float l=max(0.,log2(R*.62)-.3);vec4 s=vec4(0);vec2 k=R/vec2(textureSize(t,0));
  for(int i=0;i<FLOU;i++){float j=float(i)+.5,a=j*2.39996+ph;s+=textureLod(t,clamp(u+vec2(cos(a),sin(a))*k*sqrt(j/float(FLOU)),.002,.998),l);}return s/float(FLOU);}
`;
/* La scène en un point : sa couleur (lumière linéaire, sans plafond), ce qui éclaire (pour les rayons), ce qui brille (pour l'éclat) */
const SC_SCENE = `
struct Vu{vec3 c;vec3 e;float s;float a;float z;float m;};
Vu scene(vec2 p,float fl){
  Vu o;float ph=ht(floor(p*dpr))*6.2832;
  /* le personnage */
  vec4 f=vec4(0);vec3 rc=vec3(0);vec4 mc=vec4(0),n2=vec4(0);
  #ifdef PERSO
  {vec2 pc=p;float u_y=clamp((p.y-q.y)/q.w,0.,1.);pc.y+=soufl*(1.-u_y)*(1.-u_y*.3);float lo=dot(abs(dep(pc)*q.zw),vec2(1));
   /* loin de lui, rien à chercher : son contour, flouté d'autant qu'il peut bouger, le dit d'un seul coup d'œil */
   if(textureLod(tb,(pc-q.xy)/q.zw,log2((lo+14.)*float(textureSize(tb,0).x)/q.z)).a>.0008){
   rc=relief(pc,true);vec4 m=texture(m1,rc.xy);rc.xy-=souple(rc.xy,m.b);
   {float dc=abs(rc.z-zf);f=flou(tb,rc.xy,max(0.,dc-.30)*flo*1.1+fl,ph);
    #if PAS>8
    /* au bord de ce qui dépasse, quatre rayons au lieu d'un : un contour sans marches d'escalier */
    if(lo>.6&&fl<.01){vec2 k=normalize(dep(pc)*q.zw+1e-4)/q.zw*1.4;if(abs(texture(m1,rc.xy+k).r-texture(m1,rc.xy-k).r)>.035){vec2 so=souple(rc.xy,m.b);float l=net(tb);for(int i=0;i<3;i++)f+=textureLod(tb,relief(pc+(i==0?vec2(.36,.14):i==1?vec2(-.14,.36):vec2(-.36,-.14))/dpr,true).xy-so,l);f*=.25;}}
    #endif
    } /* au-delà du bord, la dernière colonne continue (CLAMP_TO_EDGE) : un angle fort ne découvre jamais la limite de l'image */
   mc=texture(m1,rc.xy);n2=texture(m2,rc.xy);}}
  #endif
  f*=aF;
  /* le décor : plus flou à mesure qu'il s'éloigne du visage */
  vec3 rb=vec3((p-q.xy)/q.zw,0.),b=vec3(0);vec4 mb=vec4(0);o.m=0.;
  if(f.a<.996){ /* là où il le cache en entier, le décor ne se calcule pas */
  rb=relief(p,false);mb=texture(m1,rb.xy);vec2 ub=rb.xy-souple(rb.xy,texture(m2,rb.xy).b)*.8;
  #ifdef DECOR
  b=lin(flou(ta,clamp(ub,.002,.998),flo*(.35+1.5*max(0.,zf-rb.z))+fl,ph).rgb)*nu;
  #else
  {vec2 d=(ub-vec2(.5,.34))/vec2(.74,.5);float k=texture(no,ub*vec2(.5,.4)+vec2(tm*.006,-tm*.004)).r;float g=smoothstep(1.15,.0,length(d)+k*.5-.25);b=mix(c0*.55,co*.62,g*g);b+=cl*pow(g,5.)*.16;}
  #endif
  #ifdef PERSO
  /* son ombre sur le décor, du côté opposé à la lumière ; et la lumière du décor qui mord sur son bord */
  {float R=float(textureSize(tb,0).x);vec2 so=-lum.xy*vec2(9.,11.)/q.zw;float sh=textureLod(tb,rb.xy+so,log2(R/46.)).a*aF;b*=1.-OMB*sh*(1.-f.a)*(.55+.45*rb.z/max(zf,.1));
   b=mix(b,b*(c0*1.5+.25),.35*sh*(1.-f.a));}
  #endif
  #ifdef MOT
  /* le mot est une vraie chose dans la scène : il glisse entre le décor et lui, et prend son ombre */
  {vec2 um=(p-mq.xy-(cam.xy+(p-foc)*cam.z)*(mz-zf))/mq.zw;if(um.x>0.&&um.x<1.&&um.y>0.&&um.y<1.){vec4 t=texture(mo,um);if(t.a>.002){vec3 k=lin(t.rgb/t.a);
   #ifdef PERSO
   float sh=textureLod(tb,rc.xy-lum.xy*vec2(5.,7.)/q.zw,3.8).a,s2=textureLod(tb,rc.xy-lum.xy*vec2(2.,3.)/q.zw,2.2).a;k*=(1.-.46*sh*(1.-f.a))*mix(vec3(1),c0*.9+.38,s2*(1.-f.a)*.62);
   #endif
   b=mix(b,k,t.a);o.m=t.a*(1.-f.a);}}}
  #endif
  }
  vec3 n=vec3((n2.rg-.50196)*2.,0.);n.z=sqrt(max(.02,1.-dot(n.xy,n.xy)));
  vec3 F=vec3(0);
  #ifdef PERSO
  if(f.a>.003){
    F=lin(clamp(f.rgb/f.a,0.,1.));float y=L709(F);
    vec3 L=normalize(vec3(lum.xy,lum.z)),L0=normalize(vec3(lum.xy*.35,1.6));
    float d=dot(n,L)-dot(vec3(0,0,1),L),d0=dot(n,L0)-L0.z;
    float vol=SCU*d0*2.2+REL*d*lum.w;
    #if OMBRES>0
    {float oc=0.;vec2 st=L.xy*vec2(1.,1.)*26./q.zw/float(OMBRES);float ph2=.5+.5*ht(floor(p*dpr)+7.);for(int i=1;i<=OMBRES;i++){float k=float(i)-1.+ph2;float h=texture(m1,rc.xy+st*k).r-mc.r-.016-k*.012;oc=max(oc,h*(1.-k/float(OMBRES)*.6));}oc=smoothstep(.0,.16,oc);vol-=oc*(.10+.20*lum.w);}
    #endif
    /* un volume doux : les clairs prennent la lumière, les creux prennent l'ombre teintée de la scène */
    F*=mix(vec3(1),c1*.5+.30,n2.a*AO);
    vec3 up=F*(1.+max(vol,0.)*1.5)+cl*max(vol,0.)*(.10+.35*y);vec3 dn=F*mix(vec3(1),c1*.55+.38,clamp(-vol*1.9,0.,.72));F=vol>0.?up:dn;
    /* le liseré */
    float fr=pow(1.-n.z,1.6),lz=max(0.,dot(normalize(n.xy+1e-4),normalize(L.xy+1e-4)));
    float li=fr*smoothstep(.15,.95,lz)*(.28+.9*lum.w+elan*1.1)*LIS;F+=cl*li*(.16+.9*y+.25*mc.a);
    /* ce que le décor lui renvoie */
    float R=float(textureSize(tb,0).x);float bo=clamp(1.-textureLod(tb,rc.xy,log2(R/95.)).a*1.25,0.,1.);
    #ifdef DECOR
    F+=lin(textureLod(ta,clamp(rb.xy,.01,.99),6.).rgb)*nu*bo*.34;
    #endif
  }
  #endif
  float eb=mb.a*(1.-f.a),ec=mc.a*f.a;
  o.a=f.a;o.z=mix(rb.z,rc.z,f.a);o.c=mix(b,F,f.a);
  o.e=b*eb*1.7+F*ec*1.7;o.c+=o.e*.20;
  #ifdef DECOR
  o.s=smoothstep(.30,.95,L709(b))*(1.-f.a)+eb*.6;
  #else
  o.s=smoothstep(.02,.34,L709(b))*(1.-f.a)*.5+ec*.55;
  #endif
  return o;}
`;
/* 1. la petite scène : ce qui brille (couleur), ce qui éclaire (alpha) */
const SC_PETITE = `in vec2 p;out vec4 o;void main(){Vu v=scene(p,0.);vec3 h=max(v.c-vec3(.86),0.)*.5;float m=smoothstep(0.,26.,p.y+8.);o=vec4(min(v.e+h*h*.6,vec3(6.)),v.s);}`;
/* 2. l'éclat : descendre puis remonter, à chaque étage un flou deux fois plus large */
const SC_BAS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 px;void main(){vec4 s=texture(t,v)*4.;s+=texture(t,v+px*vec2(-1,-1));s+=texture(t,v+px*vec2(1,-1));s+=texture(t,v+px*vec2(-1,1));s+=texture(t,v+px*vec2(1,1));o=s*.125;}`;
const SC_MONTE = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec4 s=texture(t,v+px*vec2(-2,0))+texture(t,v+px*vec2(2,0))+texture(t,v+px*vec2(0,-2))+texture(t,v+px*vec2(0,2));s+=(texture(t,v+px*vec2(-1,1))+texture(t,v+px*vec2(1,1))+texture(t,v+px*vec2(-1,-1))+texture(t,v+px*vec2(1,-1)))*2.;o=s*k/12.;}`;
/* 3. les rayons : la lumière du décor tirée depuis sa source ; il les coupe en passant devant */
const SC_RAYON = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;uniform vec3 s;uniform float pas,al;void main(){vec2 d=(s.xy-v)*pas/12.;float w=1.,S=0.,W=0.;for(int i=0;i<12;i++){S+=(al>.5?texture(t,v+d*float(i)).a:texture(t,v+d*float(i)).r)*w;W+=w;w*=s.z;}o=vec4(S/W,0,0,1);}`;
/* 4. l'image */
const SC_FINALE = `in vec2 p;out vec4 o;uniform sampler2D ec,ra,av;uniform vec4 ma,av4;uniform vec3 mt,br;uniform vec4 hz;uniform float mr,ry,fe,p3,ex,gr,hx,pas;uniform vec2 sol;
float fbm(vec2 v){return texture(no,v).r*.55+texture(no,v*2.13+.37).g*.3+texture(no,v*4.7+.71).b*.15;}
void main(){
  Vu v=scene(p,0.);vec3 x=v.c;vec2 w=vec2(p.x/res.x,1.-p.y/res.y);
  /* la brume : derrière lui, plus dense au loin et en bas */
  vec2 bq=p/res.x;float h=p.y/res.y;float b1=fbm(bq*vec2(.62,1.05)+vec2(tm*.012,-tm*.003)),b2=fbm(bq*vec2(.9,1.7)+vec2(-tm*.017,tm*.004)+.3);
  float fo=smoothstep(.34,.78,b1)*(1.-v.a*.86)*(.25+.75*smoothstep(.2,1.,h))*(1.-v.z*.55)*br.x;
  #ifdef DECOR
  vec3 fc=lin(textureLod(ta,clamp((p-q.xy)/q.zw+vec2(0.,-.06),.02,.98),6.4).rgb)*nu*1.25+cl*.05+x*.25; /* de la couleur de l'air qu'elle traverse */
  #else
  vec3 fc=br.y*cl*.35+co*.34+x*.35;
  #endif
  x=mix(x,fc,clamp(fo,0.,.8));
  /* l'éclat et les rayons */
  vec3 g=texture(ec,w).rgb;x+=g*hx;float r=texture(ra,w).r;x+=(cl*.72+.28)*r*ry*(1.-v.a*.45);
  x*=ex;
  /* l'ombre des bords, de la couleur de la scène */
  {float d=length((p-sol)/vec2(1.,1.14))/(q.z*.62),m=smoothstep(.60,1.65,d)*.46;x=x*(1.-m)+c0*m*.5*(.3+L709(x));}
  /* les hautes lumières s'arrondissent au lieu de se couper */
  {float k=.70;vec3 z=max(x-k,0.);x=min(x,k)+(1.02-k)*(1.-exp(-z/(1.02-k)));}
  /* derrière le mot et le texte, seuls les clairs baissent : on lit sans voile sombre sur l'image */
  float t2=smoothstep(mt.z-84.,mt.z+12.,p.y),zm=smoothstep(mt.x-96.,mt.x+8.,p.y)*(1.-smoothstep(mt.y,mt.y+50.,p.y));
  zm*=1.-.86*smoothstep(mr-8.,mr+104.,p.x); /* l'ombre suit le mot, pas toute la largeur : un visage à côté garde sa lumière */
  #ifdef MOT
  zm*=1.-v.a; /* il passe devant le mot : lui reste comme il est */
  #endif
  float z=max(zm,t2);
  /* sous la date et les boutons du haut, pareil */
  float zh=hz.z>0.?1.-smoothstep(.45,1.,length((p-hz.xy)/hz.zw)):0.;z=max(z,zh);t2=max(t2,zh*.75);
  if(p3>.5){vec3 y=mat3(.8224621,.0331941,.0170827,.177538,.9668058,.0723974,0.,0.,.9105199)*x;x=mix(y,x,p3-1.);}
  vec3 e=enc(x);{float L=dot(e,vec3(.3,.59,.11)),pc=mix(.5,.4,t2),kn=pc*.6;if(L>kn&&v.m<.99){z*=1.-v.m;float q_=mix(1.,(kn+(pc-kn)*(1.-exp((kn-L)/(pc-kn))))/L,z);vec3 te=enc(c1);te/=max(.2,dot(te,vec3(.3,.59,.11)));e*=q_*mix(vec3(1),te,min(.85,(1.-q_)*mix(1.1,.7,v.a)));}}
  /* un grain très fin : aucun dégradé ne fait de marches */
  e+=(ht(p*dpr+fract(tm)*61.)+ht(p*dpr*1.37+fract(tm)*17.)-1.)*gr;
  /* aucun bord net : la brume mange l'image en bas, et en haut dès qu'elle passe sous l'heure */
  float br_=(b2-.5)*ma.w*.55,ba=smoothstep(ma.z,ma.z+ma.w,p.y+br_*smoothstep(ma.z-ma.w*.5,ma.z+ma.w*.4,p.y)),ha=1.-smoothstep(ma.x,ma.x+ma.y,p.y+(b1-.5)*ma.y*.3);
  ba=max(ba,smoothstep(res.y-16.,res.y-1.,p.y));float A=(1.-ba)*(1.-ha*ha)*smoothstep(-.001,fe,(p.x-q.x)/q.z);
  o=vec4(clamp(e,0.,1.)*A,A);
  /* d'une page à l'autre : l'affiche d'avant se dissout, le loin d'abord, une lueur au bord de ce qui arrive */
  if(av4.z<1.){vec2 ua=vec2(p.x/res.x,1.-(p.y+av4.x)/av4.y);vec4 a0=ua.y<0.||ua.y>1.?vec4(0):texture(av,ua)*(1.-ba);float m=clamp(b1*.9-.18,0.,1.)*.52+(1.-v.z)*.22+.26*length((p-sol)/res),av_=av4.z*.92-.10,k=smoothstep(m-.10,m+.14,av_),bo=k*(1.-k)*4.;o=mix(a0,o,k);o.rgb+=enc(cl)*bo*.42*max(o.a,.0);}}`;
const SC_COPIE = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 k,b;void main(){float y=1.-((1.-v.y)*k.x+k.y);o=y<0.||y>1.?vec4(0):texture(t,vec2(v.x,y))*(1.-smoothstep(b.x,b.y,1.-v.y));}`;
/* L'air : chaque grain sait à quelle distance il flotte ; s'il est derrière lui, on ne le voit pas */
const SC_GRAIN_V = `#version 300 es
precision highp float;layout(location=0) in vec4 g;layout(location=1) in vec4 h;uniform sampler2D tb,m1,no;uniform vec4 q,ma,ai,ven;uniform vec2 res,doigt;uniform vec3 cam;uniform vec2 foc;uniform float zf,tm,dpr,aF,elan,fo,pet;out vec2 k;out vec4 c;flat out vec4 f;
void main(){vec2 co=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;float z=g.w*1.35-.1,pr=.45+z*.9,t=tm*(.55+h.x*.9);
  vec2 D=res+vec2(90.,110.),P=g.xy*D+ven.xy*t*pr;vec2 tu=(texture(no,g.xy*3.+vec2(t*.013,t*.009)).rg-.5)*2.;P+=tu*ven.z*pr+vec2(sin(t*1.3+h.y*6.28),cos(t*1.1+h.z*6.28))*ven.w;P=mod(P,D)-vec2(45.,55.);
  vec2 dp=(cam.xy+(P-foc)*cam.z)*(z-zf);P+=dp;vec2 m=P-doigt;float r=exp(-dot(m,m)/5200.)*fo;P+=normalize(m+1e-3)*r*30.*pr;
  vec2 u=(P-dp-q.xy)/q.zw;float oc=0.;if(aF>.5&&z<.98){float a=textureLod(tb,u,3.).a,d=textureLod(m1,u,0.).r;oc=a*smoothstep(z-.06,z+.05,d);}
  #if GENRE==1||GENRE==3
  if(aF>.5)oc=max(oc,.86*smoothstep(.62,.97,textureLod(tb,u,6.).a)); /* une feuille frôle sa silhouette, jamais son visage */
  #endif
  float s=mix(ai.x,ai.y,g.z*g.z)*pr*(h.w>.93?ai.z:1.);f=vec4(h.w>.93?1.:0.,h.y,h.z,s);
  float an=h.y*6.28+t*ai.w*(h.z-.3);vec2 et=vec2(1);vec2 vi=normalize(ven.xy+vec2(.001,.0));
  #if GENRE==1
  float fl=cos(t*1.9*(.6+h.z)+h.x*9.);et=vec2(1.,.28+.72*abs(fl));
  #elif GENRE==2
  an=atan(vi.y,vi.x)+tu.x*.7;et=vec2(3.4,.5);
  #elif GENRE==3
  an=h.y*3.14+t*.35;et=vec2(1.,.45+.5*abs(sin(t*.9+h.x*7.)));
  #endif
  k=co;vec2 w=co*et*s;float ca=cos(an),sa=sin(an);w=mat2(ca,sa,-sa,ca)*w;vec2 R=P+w;
  float sc=.55+.45*sin(t*(1.6+h.z*2.4)+h.y*6.28),al=(1.-oc)*mix(1.,sc,.75)*(f.x>.5?.19:1.);
  float ba=smoothstep(ma.z,ma.z+ma.w,P.y),ha=1.-smoothstep(ma.x,ma.x+ma.y,P.y);c=vec4(h.x,h.y,h.z,al*(1.-ba)*(1.-ha));
  gl_Position=vec4(R.x/res.x*2.-1.,1.-R.y/res.y*2.,0,1);}`;
const SC_GRAIN_F = `#version 300 es
precision highp float;in vec2 k;in vec4 c;flat in vec4 f;out vec4 o;uniform vec3 k0,k1,k2;uniform float fo2,lumi;void main(){float d=length(k),a;vec3 x=mix(k0,k1,c.x);
  #if GENRE==1
  vec2 q=k;float ta=.62*(1.-q.x*q.x)*(1.-.35*q.x);a=smoothstep(.0,.10,ta-abs(q.y))*step(abs(q.x),1.);if(a<.01)discard;float ne=smoothstep(.07,.0,abs(q.y));x=mix(x,k2,.35*c.y+.25*step(0.,q.y))*(1.-.25*ne);o=vec4(x*a,a)*c.a*fo2;
  #elif GENRE==3
  a=smoothstep(1.,.72,d)*(.7+.3*k.x);x=mix(x,k2,smoothstep(.2,1.,d)*.4);o=vec4(x*a,a)*c.a*fo2;
  #elif GENRE==4
  a=smoothstep(1.,.5,d+.25*sin(atan(k.y,k.x)*3.+c.y*9.));o=vec4(x*a,a)*c.a*fo2;
  #else
  if(f.x>.5){a=smoothstep(1.,.35,d)*(.72+.28*smoothstep(.2,.8,d));o=vec4(x*a*c.a*fo2,a*c.a*fo2*.12);} /* de près, hors de la mise au point : un disque doux */
  else{a=exp(-d*d*3.6)+exp(-d*d*26.)*1.1;x=mix(x,k2,exp(-d*d*9.));o=vec4(x*a*c.a*fo2,0.);}
  #endif
  o*=lumi;}`;
/* Le bruit : quatre canaux qui se répètent sans couture, dessinés une fois */
const SC_BRUIT = `#version 300 es
precision highp float;in vec2 v;out vec4 o;float h(vec2 p,float s){return fract(sin(dot(p,vec2(127.1,311.7))+s*17.3)*43758.5453);}
float n(vec2 p,float P,float s){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(mod(i,P),s),h(mod(i+vec2(1,0),P),s),f.x),mix(h(mod(i+vec2(0,1),P),s),h(mod(i+vec2(1,1),P),s),f.x),f.y);}
float b(vec2 p,float P,float s){float a=.5,S=0.;for(int i=0;i<5;i++){S+=n(p*P,P,s+float(i))*a;P*=2.;a*=.5;}return S*1.03;}void main(){o=vec4(b(v,4.,1.),b(v,5.,2.),b(v,7.,3.),b(v,3.,4.));}`;
/* Les cartes arrivent en gris, empilées dans une seule image : on les range par quatre */
const SC_RANGE = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;uniform vec4 l;uniform float n;float g(float i){if(i<0.)return 0.;vec2 s=vec2(textureSize(t,0));float h=s.y/n;return texture(t,vec2(v.x,(i*h+clamp(v.y*h,.5,h-.5))/s.y)).r;}void main(){o=vec4(g(l.x),g(l.y),g(l.z),g(l.w));}`;

const scRgb = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v * (v * (v * .305306011 + .682171111) + .012522878); });
const SC_N = 8; /* les cartes empilées : profondeur ×2, orientation ×2, souplesse ×2, éclat, matière */
function scProg(vs, fs){
  const gl = SC.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); p[t] = x; }
  gl.bindAttribLocation(p, 0, vs === SC_GRAIN_V ? "g" : "a"); gl.linkProgram(p); return {p, u:null}; }
function scPret(P){ if (P.u) return P; const gl = SC.gl, p = P.p; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(p[gl.FRAGMENT_SHADER]) || "") + (gl.getShaderInfoLog(p[gl.VERTEX_SHADER]) || "") + (gl.getProgramInfoLog(p) || "nuanceur")); P.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const w = gl.getActiveUniform(p, i).name; P.u[w] = gl.getUniformLocation(p, w); } return P; }
/* Les niveaux : 3 un iPhone récent, 1 un téléphone qui peine */
const SC_Q = {3:{PAS:12, FLOU:9, OMBRES:7}, 2:{PAS:9, FLOU:6, OMBRES:4}, 1:{PAS:6, FLOU:4, OMBRES:0}};
const scTete = (q, C, mot) => `#version 300 es\n${Object.entries(SC_Q[q]).map(([k, v]) => `#define ${k} ${v}`).join("\n")}\n${C.f.b ? "#define PERSO\n" : ""}${C.f.a ? "#define DECOR\n" : ""}${mot ? "#define MOT\n" : ""}#define OMB ${SC_R.ombre.toFixed(3)}\n#define SCU ${SC_R.sculpt.toFixed(3)}\n#define REL ${SC_R.relief.toFixed(3)}\n#define LIS ${SC_R.liser.toFixed(3)}\n#define AO ${SC_R.creux.toFixed(3)}\n`;
function scProgs(q, C, mot){ const k = q + (C.f.b ? "b" : "") + (C.f.a ? "a" : "") + (mot ? "h" : ""); return SC.P[k] ||= {petite:scProg(SC_HAUT, scTete(1, C) + SC_OUTILS + SC_SCENE + SC_PETITE), finale:scProg(SC_HAUT, scTete(q, C, mot) + SC_OUTILS + SC_SCENE + SC_FINALE)}; }
const scGenre = g => SC.P["g" + g] ||= scProg(SC_GRAIN_V.replace("precision", `#define GENRE ${g}\nprecision`), SC_GRAIN_F.replace("precision", `#define GENRE ${g}\nprecision`));
function scOuvre(cv, perf = true){
  const gl = cv.getContext("webgl2", {alpha:true, premultipliedAlpha:true, antialias:false, depth:false, stencil:false, powerPreference:"high-performance", failIfMajorPerformanceCaveat:perf}); if (!gl) return null; SC.cv = cv; return scInit(gl); }
function scInit(gl){
  SC.gl = gl; SC.T.clear(); SC.P = {}; SC.R = null; SC.hdr = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");
  try { if (matchMedia("(color-gamut: p3)").matches && "drawingBufferColorSpace" in gl) { gl.drawingBufferColorSpace = "display-p3"; SC.p3 = gl.drawingBufferColorSpace === "display-p3"; } } catch {}
  SC.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, SC.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  SC.P.bas = scProg(SC_PLEIN, SC_BAS); SC.P.monte = scProg(SC_PLEIN, SC_MONTE); SC.P.rayon = scProg(SC_PLEIN, SC_RAYON); SC.P.range = scProg(SC_PLEIN, SC_RANGE); SC.P.bruit = scProg(SC_PLEIN, SC_BRUIT); SC.P.copie = scProg(SC_PLEIN, SC_COPIE); SC.av = null; SC.mo = null;
  SC.no = scCible(256, 256, false, true); scVers(SC.no); scDessus(SC.P.bruit); gl.bindTexture(gl.TEXTURE_2D, SC.no.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return gl; }
/* une image où dessiner */
function scCible(w, h, hdr, rep){
  const gl = SC.gl, t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (!ok && hdr) { gl.deleteTexture(t); gl.deleteFramebuffer(f); SC.hdr = false; return scCible(w, h, false, rep); } return {t, f, w, h}; }
const scJette = c => { if (c) { SC.gl.deleteTexture(c.t); SC.gl.deleteFramebuffer(c.f); } };
const scVers = c => { const gl = SC.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, c ? c.f : null); gl.viewport(0, 0, c ? c.w : SC.cv.width, c ? c.h : SC.cv.height); };
/* un passage plein cadre ; T : les images lues, U : les réglages (un nombre ou une liste) */
function scPose(P, T, U){
  const gl = SC.gl, {p, u} = scPret(P); gl.useProgram(p); let i = 0; for (const [k, t] of Object.entries(T || {})) { if (u[k] === undefined) continue; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[k], i++); }
  for (const [k, v] of Object.entries(U || {})) { const l = u[k]; if (l === undefined) continue; if (typeof v === "number") gl.uniform1f(l, v); else gl["uniform" + v.length + "f"](l, ...v); } }
function scDessus(P, T, U){ const gl = SC.gl; gl.disable(gl.BLEND); scPose(P, T, U); scCarre(); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
function scCarre(){ const gl = SC.gl; gl.bindBuffer(gl.ARRAY_BUFFER, SC.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 0); gl.disableVertexAttribArray(1); }
/* Une affiche dans la carte graphique : ses deux plans, et ses cartes rangées par quatre */
function scCharge(k, C, im){
  const gl = SC.gl, vu = SC.T.get(k); if (vu) { SC.T.delete(k); if (vu.C === C) { SC.T.set(k, vu); return vu; } scOublie(vu); /* la même affiche, refaite dans un paquet plus récent */ } const o = {C};
  const met = (s, mip) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, mip); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); for (const z of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, z, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); return t; };
  for (const z of ["a", "b"]) if (C.f[z]) o[z] = met(im[z], true);
  { const s = im.d, w = s.naturalWidth || s.width, h = Math.round((s.naturalHeight || s.height) / SC_N), t = met(s, false); o.m1 = scCible(w, h); scVers(o.m1); scDessus(SC.P.range, {t}, {l:[0, 1, 4, 6], n:SC_N}); o.m2 = scCible(w, h); scVers(o.m2); scDessus(SC.P.range, {t}, {l:[2, 3, 5, 7], n:SC_N}); gl.deleteTexture(t); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  SC.T.set(k, o); while (SC.T.size > 2) { const [z, v] = SC.T.entries().next().value; scOublie(v); SC.T.delete(z); } return o; }
function scOublie(o){ const gl = SC.gl; for (const z of ["a", "b"]) if (o[z]) gl.deleteTexture(o[z]); scJette(o.m1); scJette(o.m2); }
/* Les petites images du rendu, à la taille de la toile */
function scToiles(W, H){
  const k = W + "x" + H; if (SC.R?.k === k) return SC.R; if (SC.R) [...SC.R.B, ...SC.R.M, SC.R.r1, SC.R.r2].forEach(scJette); const R = SC.R = {k, B:[], M:[]}; let w = Math.round(W * 1.5), h = Math.round(H * 1.5);
  for (let i = 0; i < 6; i++) { R.B.push(scCible(w, h, SC.hdr)); if (i && i < 5) R.M.push(scCible(w, h, SC.hdr)); w = Math.max(4, w >> 1); h = Math.max(4, h >> 1); } R.r1 = scCible(R.B[3].w, R.B[3].h, SC.hdr); R.r2 = scCible(R.B[2].w, R.B[2].h, SC.hdr); return R; }
/* Les grains, toujours les mêmes */
const SC_G = (() => { let g = 7; const A = () => (g = g * 16807 % 2147483647) / 2147483647; return new Float32Array(Array.from({length:110 * 8}, A)); })();
/* genre : 0 lumière, 1 feuille, 2 étincelle, 3 pétale, 4 cendre ; n, tailles (petite, grande, ×près), rotation, vent (x, y, tourbillon, balancement), force */
const SC_AIR = {
  poussiere:{g:0, n:54, t:[.8, 2.6, 6.5], r:0, v:[3, -5, 26, 7], f:.75}, braise:{g:0, n:64, t:[.8, 2.9, 5], r:0, v:[7, -26, 46, 9], f:1}, lueur:{g:0, n:34, t:[1.2, 4.2, 5.5], r:0, v:[-2, -7, 30, 9], f:.8},
  feuille:{g:1, n:15, t:[4, 9, 2.1], r:.9, v:[-20, 17, 60, 12], f:.96}, petale:{g:3, n:24, t:[2.2, 5.4, 2.2], r:.5, v:[-15, 15, 52, 12], f:.9}, etincelle:{g:2, n:40, t:[1, 2.6, 5], r:0, v:[16, -30, 74, 6], f:1},
  cendre:{g:4, n:46, t:[.9, 2.8, 4], r:.3, v:[8, -12, 46, 9], f:.8}, goutte:{g:0, n:46, t:[.8, 2.3, 6], r:0, v:[-9, -3, 40, 11], f:.9}, neige:{g:0, n:54, t:[.9, 2.8, 5.5], r:0, v:[-5, 16, 34, 12], f:.9}};
function scGrains(T, U, C, lumi){
  const gl = SC.gl, L = C.air || [["poussiere"]]; SC.gb ||= (() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, SC_G, gl.STATIC_DRAW); return b; })(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); let deb = 0;
  for (const [nom, k0, k1, k2, mul] of L) { const A = SC_AIR[nom]; if (!A) continue; const n = Math.round(A.n * (mul || 1) * (SC.q > 1 ? 1 : .6)); scPose(scGenre(A.g), {tb:T.b || SC.no.t, m1:T.m1.t, no:SC.no.t}, {...U, aF:T.b ? 1 : 0, ai:[...A.t, A.r], ven:A.v, fo2:A.f * U.airF, lumi, k0:scEnc(k0 || C.l), k1:scEnc(k1 || C.l), k2:scEnc(k2 || "#ffffff")});
    gl.bindBuffer(gl.ARRAY_BUFFER, SC.gb); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, deb * 32 + i * 16); gl.vertexAttribDivisor(i, 1); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(n, 110 - deb)); deb = (deb + n) % 60; }
  gl.vertexAttribDivisor(0, 0); gl.vertexAttribDivisor(1, 0); gl.disableVertexAttribArray(1); }
const scEnc = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
/* Une image. C : l'affiche ; T : scCharge ; g : sa place ; e : l'instant (caméra, lumière, temps, arrivée) */
function scImage(C, T, g, e){
  const gl = SC.gl, {W, S, x, y, w, h} = g, D = e.D, cw = Math.round(W * D), ch = Math.round(S * D), cv = SC.cv; if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } const R = scToiles(W, S), P = scProgs(SC.q, C, !!e.mot), r = SC_R, E = e.elan;
  const vx = (C.v?.[0] ?? .5), vy = (C.v?.[1] ?? C.fy ?? .3), foc = [x + w * vx, y + h * vy], A = r.amp * (W > 699 ? 1.25 : 1), lu = e.lum, li = C.li || [.5, .12];
  const U = {q:[x, y, w, h], res:[W, S], foc, cam:[e.cx * A, e.cy * A * .8 + (e.s || 0) * -.10, E * r.avance], zf:C.v?.[2] ?? .6, tm:e.t, nu:(C.nu || [1, 1, 1]).map(v => v ** 2.2), cl:scRgb(C.l), co:scRgb(C.o), c0:scRgb(C.pn[1]), c1:scRgb(C.o).map((v, i, t) => v / Math.max(.05, ...t)), lum:[lu[0], lu[1], lu[2], lu[3]], lag:[e.lx * .012, e.ly * .012], vent:.0085 * r.vent * e.vie * (C.ve ?? 1), flo:r.flou * (C.fl ?? 1) + E * 5.5, soufl:Math.sin(e.t * 1.25) * 1.5 * r.souffle * e.vie, aF:1, elan:E, dpr:D, mq:e.mot ? [e.mot.x, e.mot.y, e.mot.w, e.mot.h] : [0, 0, 1, 1], mz:.30};
  const TX = {ta:T.a || SC.no.t, tb:T.b || SC.no.t, m1:T.m1.t, m2:T.m2.t, no:SC.no.t, mo:e.mot ? e.mot.t : SC.vide()};
  /* la petite scène et ses lueurs */
  const gU = {q:U.q, res:U.res, foc, cam:U.cam, zf:U.zf, tm:e.t, dpr:D, elan:E, doigt:e.doigt || [-999, -999], fo:e.force || 0, airF:e.air, ma:g.ma};
  scVers(R.B[0]); scDessus(P.petite, TX, U); if (e.air > .01) scGrains(T, {...gU}, C, .55); gl.disable(gl.BLEND);
  for (let i = 1; i < 6; i++) { scVers(R.B[i]); scDessus(SC.P.bas, {t:R.B[i - 1].t}, {px:[1 / R.B[i - 1].w, 1 / R.B[i - 1].h]}); }
  { let s = R.B[5]; for (let i = 4; i >= 1; i--) { const d = R.M[i - 1]; scVers(d); scDessus(SC.P.monte, {t:s.t}, {px:[.5 / s.w, .5 / s.h], k:1}); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); scPose(SC.P.monte, {t:R.B[i].t}, {px:[.25 / R.B[i].w, .25 / R.B[i].h], k:i === 1 ? .55 : .8}); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); s = d; } }
  const src = [(x + w * li[0] + U.cam[0] * (0 - U.zf)) / W, 1 - (y + h * li[1]) / S, .93]; scVers(R.r1); scDessus(SC.P.rayon, {t:R.B[3].t}, {s:src, pas:.9, al:1}); scVers(R.r2); scDessus(SC.P.rayon, {t:R.r1.t}, {s:src, pas:.14, al:0});
  /* l'image, à la taille de l'écran */
  scVers(null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const ry = (C.ra ?? .5) * (e.ra || 1) * r.rayons * (.42 + .25 * e.vie + E * 1.5);
  scDessus(P.finale, {...TX, ec:R.M[0].t, ra:R.r2.t, av:e.av?.t || SC.vide()}, {...U, av4:e.av ? [e.av.dy, e.av.S, e.av.k, 0] : [0, 1, 1, 0], ma:g.ma, mt:g.mt, mr:g.mr ?? 9999, hz:g.hz || [0, 0, 0, 0], br:[(C.br ?? .5) * r.brume * (1 + E * .6), .8, 0], ry, fe:g.fe || .0001, p3:SC.p3 ? 1 + r.gamut : 0, ex:1 + E * E * .55, gr:r.grain, hx:r.halo * (1 + E * 1.2 + .10 * Math.sin(e.t * 2.1) * e.vie), sol:[foc[0], foc[1] + h * .02]});
  if (e.air > .01) scGrains(T, gU, C, 1); gl.disable(gl.BLEND); }
/* Un point vide, pour les passages qui n'ont rien à lire là */
SC.vide = () => SC.v0 && SC.v0.gl === SC.gl ? SC.v0.t : (() => { const gl = SC.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); SC.v0 = {gl, t}; return t; })();
/* Une toile du navigateur (le mot) dans la carte graphique */
function scMot(c){ const gl = SC.gl; if (SC.mo) gl.deleteTexture(SC.mo); const t = SC.mo = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
/* La dernière image affichée, gardée pour le passage ; à prendre juste après l'avoir dessinée */
function scPhoto(){ const gl = SC.gl, {width:w, height:h} = SC.cv; if (!SC.av) { SC.av = {t:gl.createTexture()}; gl.bindTexture(gl.TEXTURE_2D, SC.av.t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, SC.av.t); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, w, h, 0); return SC.av; }
/* La montrer telle quelle, en attendant la suivante : S, la hauteur de la toile ; dy, de combien la page d'avant avait défilé */
function scCopie(av, g, D){ const cv = SC.cv, cw = Math.round(g.W * D), ch = Math.round(g.S * D); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } scVers(null); SC.gl.clearColor(0, 0, 0, 0); SC.gl.clear(SC.gl.COLOR_BUFFER_BIT); scDessus(SC.P.copie, {t:av.t}, {k:[g.S / av.S, av.dy / av.S], b:[g.ma[2] / g.S, 1]}); }
/* Les programmes d'une affiche sont-ils prêts ? Le téléphone les traduit à côté, sans rien figer, quand il sait le faire */
function scPrets(C, mot){ const gl = SC.gl, x = SC.par ??= gl.getExtension("KHR_parallel_shader_compile") || 0, P = scProgs(SC.q, C, mot), L = [P.petite, P.finale, SC.P.bas, SC.P.monte, SC.P.rayon, SC.P.range, ...(C.air || []).map(a => SC_AIR[a[0]] && scGenre(SC_AIR[a[0]].g))].filter(Boolean); return !x || L.every(p => p.u || gl.getProgramParameter(p.p, x.COMPLETION_STATUS_KHR)); }
