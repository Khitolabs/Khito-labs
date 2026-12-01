/* Química general I (Chang): vistas y laboratorios interactivos */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const K={q:'#7e22ce',qs:'#f1e6fb',a:'#2453c9',b:'#d9480f',r:'#2b8a3e',d:'#7048e8',w:'#c92a2a',f:'#e67700',t:'#0f766e',ink:'#1c2230',mut:'#5d6577',ax:'#9aa1b0',gr:'#eeeae0',line:'#e3ddcf',soft:'#e6ecfb'};
const TAU=Math.PI*2,DEG=Math.PI/180;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

/* ---------- estilos propios del área ---------- */
{const st=document.createElement('style');st.textContent=`
:root{--qu:#7E22CE;--qu-soft:rgba(126,34,206,.10)}
body{--qu:#C084FC;--qu-soft:rgba(192,132,252,.14)}
html.kl-light body{--qu:#7E22CE;--qu-soft:rgba(126,34,206,.10)}
.theme-qu{--fis:var(--qu);--fis-soft:var(--qu-soft)}
.choice.qu:hover{border-color:var(--qu)}
.choice.qu .go{color:var(--qu)}
.course.qu-c .num{color:var(--qu)}
.course.qu-c:hover{border-color:var(--qu)}
.course.qu-c .tag{background:var(--qu-soft);color:var(--qu)}
.course.qu-c.soon{opacity:.6;pointer-events:none}
.sr-gh.qu{color:var(--qu)}
.qu-in{font:500 .95rem "JetBrains Mono",monospace;border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--kl-raise);color:var(--ink);width:100%;max-width:280px}
.qu-sel{font:500 .9rem Inter,sans-serif;border:1px solid var(--line);border-radius:10px;padding:7px 10px;background:var(--kl-raise);color:var(--ink);max-width:100%}
.qu-chk{display:inline-flex;align-items:center;gap:6px;font-size:.88rem;color:var(--muted);cursor:pointer}
.qu-chk input{accent-color:var(--qu);width:16px;height:16px}
.qu-ok{color:var(--kl-c-green);font-weight:700}.qu-no{color:var(--kl-c-red);font-weight:700}
.view.theme-qu .controls .slider input{width:110px}
.qu-see{display:block;margin-top:14px;padding:12px 16px;border-left:4px solid var(--qu);background:var(--qu-soft);border-radius:0 12px 12px 0;font-size:.95rem}
`;document.head.appendChild(st);}

/* ---------- formato ---------- */
function nf(x,d=2){if(!isFinite(x))return x>0?'∞':'−∞';const s=(Math.abs(x)<0.5*10**-d?0:x).toFixed(d);return s.replace('-','−').replace('.',',');}
function sci(x,d=3){if(x===0)return '0';if(!isFinite(x))return '∞';
  const e=Math.floor(Math.log10(Math.abs(x)));if(e>=-3&&e<5)return nf(x,Math.max(0,d-1-e));
  const m=x/10**e;return nf(m,d-1)+'×10<sup>'+String(e).replace('-','−')+'</sup>';}
const sciT=(x,d=3)=>sci(x,d).replace(/<sup>(.*?)<\/sup>/,(m,e)=>e.split('').map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)]||(c==='−'?'⁻':c)).join(''));
const row=(k,v)=>`<div><span class="k">${k}</span> = <b>${v}</b></div>`;
const rowT=t=>`<div class="k" style="margin-top:6px">${t}</div>`;
const sep='<div style="border-top:1px solid var(--line);margin:6px 0"></div>';
const sub=s=>String(s).replace(/(\d+)/g,'<sub>$1</sub>');
const subT=s=>String(s).replace(/\d/g,c=>'₀₁₂₃₄₅₆₇₈₉'[+c]);

/* ---------- canvas ---------- */
function fit(cv,aspect,maxH,minH){
  const w=cv.parentElement.clientWidth||600;let h=Math.round(w*aspect);
  if(maxH)h=Math.min(h,maxH);if(minH)h=Math.max(h,minH);
  const dpr=window.devicePixelRatio||1;
  if(cv._w!==w||cv._h!==h||cv._d!==dpr){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cv.style.height=h+'px';cv._w=w;cv._h=h;cv._d=dpr;}
  const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  return {ctx,w,h};}
const vis=el=>el&&el.offsetParent!==null&&el.parentElement.clientWidth>10;
function niceStep(span,n){const raw=span/n,p=10**Math.floor(Math.log10(raw)),m=raw/p;return (m<1.5?1:m<3.5?2:m<7.5?5:10)*p;}
function ticks(a,b,n=5){const s=niceStep(b-a,n),out=[];for(let v=Math.ceil(a/s-1e-9)*s;v<=b+1e-9;v+=s)out.push(Math.abs(v)<s*1e-9?0:v);return out;}
/* ejes: o={l,t,w,h,xr,yr,xl,yl,xt,yt,xf,yf,logy} */
function axes(ctx,o){
  const X=x=>o.l+(x-o.xr[0])/(o.xr[1]-o.xr[0])*o.w;
  const Y=o.logy?(y=>o.t+o.h-(Math.log10(y)-o.yr[0])/(o.yr[1]-o.yr[0])*o.h):(y=>o.t+o.h-(y-o.yr[0])/(o.yr[1]-o.yr[0])*o.h);
  ctx.save();ctx.font='11px Inter, sans-serif';ctx.lineWidth=1;
  const xt=o.xt||ticks(o.xr[0],o.xr[1],Math.max(3,Math.round(o.w/80)));
  const yt=o.yt||(o.logy?null:ticks(o.yr[0],o.yr[1],Math.max(3,Math.round(o.h/50))));
  const dg=t=>t&&t.length>1?Math.max(0,-Math.floor(Math.log10(Math.abs(t[1]-t[0]))+1e-9)):1;
  const xf=o.xf||(v=>nf(v,dg(xt)));const yf=o.yf||(v=>nf(v,dg(yt)));
  ctx.strokeStyle=K.gr;ctx.fillStyle=K.mut;ctx.textAlign='center';ctx.textBaseline='top';
  xt.forEach(v=>{const x=X(v);ctx.beginPath();ctx.moveTo(x,o.t);ctx.lineTo(x,o.t+o.h);ctx.stroke();ctx.fillText(xf(v),x,o.t+o.h+4);});
  ctx.textAlign='right';ctx.textBaseline='middle';
  if(o.logy){for(let e=Math.ceil(o.yr[0]);e<=o.yr[1];e++){const y=Y(10**e);ctx.beginPath();ctx.moveTo(o.l,y);ctx.lineTo(o.l+o.w,y);ctx.stroke();ctx.fillText(o.yf?o.yf(10**e):sciT(10**e,1),o.l-5,y);}}
  else yt.forEach(v=>{const y=Y(v);ctx.beginPath();ctx.moveTo(o.l,y);ctx.lineTo(o.l+o.w,y);ctx.stroke();ctx.fillText(yf(v),o.l-5,y);});
  ctx.strokeStyle=K.ax;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(o.l,o.t);ctx.lineTo(o.l,o.t+o.h);ctx.lineTo(o.l+o.w,o.t+o.h);ctx.stroke();
  ctx.font='600 12px Inter, sans-serif';ctx.fillStyle=K.ink;
  if(o.xl){ctx.textAlign='right';ctx.textBaseline='bottom';ctx.fillText(o.xl,o.l+o.w,o.t+o.h-4);}
  if(o.yl){ctx.textAlign='left';ctx.textBaseline='top';ctx.fillText(o.yl,o.l+6,o.t+2);}
  ctx.restore();
  return {X,Y,o};}
function clipBox(ctx,o){ctx.save();ctx.beginPath();ctx.rect(o.l,o.t,o.w,o.h);ctx.clip();}
function curve(ctx,A,f,x0,x1,col,lw=2.5,dash=null,n=400){
  ctx.save();clipBox(ctx,A.o);ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.lineJoin='round';if(dash)ctx.setLineDash(dash);
  ctx.beginPath();let pen=false;
  for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=f(x);
    if(!isFinite(y)||(A.o.logy&&y<=0)){pen=false;continue;}
    let py=A.Y(y);py=Math.max(-5e3,Math.min(5e3,py));
    if(pen)ctx.lineTo(A.X(x),py);else{ctx.moveTo(A.X(x),py);pen=true;}}
  ctx.stroke();ctx.restore();ctx.restore();}
function dot(ctx,x,y,r,col,stroke){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=col;ctx.fill();if(stroke){ctx.lineWidth=2;ctx.strokeStyle=stroke;ctx.stroke();}}
function label(ctx,t,x,y,col=K.ink,align='left',base='middle',font='600 12px Inter, sans-serif'){
  ctx.save();ctx.font=font;ctx.textAlign=align;ctx.textBaseline=base;ctx.lineWidth=4;ctx.strokeStyle='rgba(255,255,255,.92)';ctx.lineJoin='round';ctx.strokeText(t,x,y);ctx.fillStyle=col;ctx.fillText(t,x,y);ctx.restore();}
function arrow(ctx,x1,y1,x2,y2,col,lw=2.5,dash){
  const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy);if(L<1)return;const ux=dx/L,uy=dy/L,hd=Math.min(11,L*.45);
  ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=lw;ctx.lineCap='round';if(dash)ctx.setLineDash(dash);
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2-ux*hd*.8,y2-uy*hd*.8);ctx.stroke();ctx.setLineDash([]);
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-ux*hd-uy*hd*.5,y2-uy*hd+ux*hd*.5);ctx.lineTo(x2-ux*hd+uy*hd*.5,y2-uy*hd-ux*hd*.5);ctx.closePath();ctx.fill();ctx.restore();}
function line(ctx,x1,y1,x2,y2,col,lw=2,dash){ctx.save();ctx.strokeStyle=col;ctx.lineWidth=lw;if(dash)ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore();}
function poly(ctx,pts,col,lw=2,dash,fill){ctx.save();ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}if(col){ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.lineJoin='round';if(dash)ctx.setLineDash(dash);ctx.stroke();}ctx.restore();}
function rrect(ctx,x,y,w,h,r,fill,stroke,lw=1.5){ctx.save();ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}ctx.restore();}
/* espectro visible: color de una longitud de onda (nm) */
function wlRGB(l,a=1){
  let r=0,g=0,b=0;
  if(l>=380&&l<440){r=-(l-440)/60;b=1;}else if(l>=440&&l<490){g=(l-440)/50;b=1;}else if(l>=490&&l<510){g=1;b=-(l-510)/20;}
  else if(l>=510&&l<580){r=(l-510)/70;g=1;}else if(l>=580&&l<645){r=1;g=-(l-645)/65;}else if(l>=645&&l<=780){r=1;}
  let f=l<380||l>780?0:l<420?.3+.7*(l-380)/40:l>700?.3+.7*(780-l)/80:1;
  const c=v=>Math.round(255*Math.pow(v*f,.8));return `rgba(${c(r)},${c(g)},${c(b)},${a})`;}
/* mezcla lineal de dos colores hex */
function mix(c1,c2,t){const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));const a=p(c1),b=p(c2);return `rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(t,0,1))).join(',')})`;}

/* ---------- controles ---------- */
function sl(sec,id,fmt,cb){const el=sec.querySelector('#'+id),b=el.parentElement.querySelector('b');
  const up=()=>{if(b)b.textContent=fmt?fmt(+el.value):el.value;};el.addEventListener('input',()=>{up();cb&&cb();});up();
  const g=()=>+el.value;g.set=v=>{el.value=v;up();};return g;}
function segm(sec,id,attr,cb){const c=sec.querySelector('#'+id);let v=c.querySelector('button.on').dataset[attr];
  c.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;c.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));v=b.dataset[attr];cb&&cb(v);});
  return ()=>v;}
function drag(cv,pick,move,end){
  let on=null;const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  cv.addEventListener('pointerdown',e=>{const p=pos(e);on=pick(p[0],p[1]);if(on!=null){cv.setPointerCapture(e.pointerId);move(on,p[0],p[1],e);e.preventDefault();}});
  cv.addEventListener('pointermove',e=>{if(on==null)return;const p=pos(e);move(on,p[0],p[1],e);});
  const up=()=>{if(on!=null&&end)end(on);on=null;};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);}

/* ---------- constantes ---------- */
const R=8.314,RL=0.082057,NA=6.02214e23,KB=1.380649e-23,H=6.62607e-34,C0=2.99792e8,RH=2.18e-18,FAR=96485;

/* ---------- tabla periódica (Z = 1–86) ----------
   [símbolo, nombre, masa (g/mol), EN Pauling, EI₁ (kJ/mol), radio atómico (pm), categoría]
   categorías: a alcalino, t alcalinotérreo, m transición, p metal del bloque p, s semimetal, n no metal, h halógeno, g gas noble, l lantánido */
const EL=[null,
['H','Hidrógeno',1.008,2.20,1312,37,'n'],['He','Helio',4.003,null,2372,31,'g'],
['Li','Litio',6.941,0.98,520,152,'a'],['Be','Berilio',9.012,1.57,899,112,'t'],['B','Boro',10.81,2.04,801,85,'s'],['C','Carbono',12.01,2.55,1086,77,'n'],['N','Nitrógeno',14.01,3.04,1402,75,'n'],['O','Oxígeno',16.00,3.44,1314,73,'n'],['F','Flúor',19.00,3.98,1681,72,'h'],['Ne','Neón',20.18,null,2081,70,'g'],
['Na','Sodio',22.99,0.93,496,186,'a'],['Mg','Magnesio',24.31,1.31,738,160,'t'],['Al','Aluminio',26.98,1.61,578,143,'p'],['Si','Silicio',28.09,1.90,787,118,'s'],['P','Fósforo',30.97,2.19,1012,110,'n'],['S','Azufre',32.07,2.58,1000,103,'n'],['Cl','Cloro',35.45,3.16,1251,99,'h'],['Ar','Argón',39.95,null,1521,98,'g'],
['K','Potasio',39.10,0.82,419,227,'a'],['Ca','Calcio',40.08,1.00,590,197,'t'],['Sc','Escandio',44.96,1.36,633,162,'m'],['Ti','Titanio',47.87,1.54,659,147,'m'],['V','Vanadio',50.94,1.63,651,134,'m'],['Cr','Cromo',52.00,1.66,653,128,'m'],['Mn','Manganeso',54.94,1.55,717,127,'m'],['Fe','Hierro',55.85,1.83,763,126,'m'],['Co','Cobalto',58.93,1.88,760,125,'m'],['Ni','Níquel',58.69,1.91,737,124,'m'],['Cu','Cobre',63.55,1.90,746,128,'m'],['Zn','Cinc',65.38,1.65,906,134,'m'],['Ga','Galio',69.72,1.81,579,135,'p'],['Ge','Germanio',72.63,2.01,762,122,'s'],['As','Arsénico',74.92,2.18,947,120,'s'],['Se','Selenio',78.97,2.55,941,117,'n'],['Br','Bromo',79.90,2.96,1140,114,'h'],['Kr','Kriptón',83.80,3.00,1351,112,'g'],
['Rb','Rubidio',85.47,0.82,403,248,'a'],['Sr','Estroncio',87.62,0.95,550,215,'t'],['Y','Itrio',88.91,1.22,600,180,'m'],['Zr','Circonio',91.22,1.33,640,160,'m'],['Nb','Niobio',92.91,1.60,652,146,'m'],['Mo','Molibdeno',95.95,2.16,684,139,'m'],['Tc','Tecnecio',98,1.90,702,136,'m'],['Ru','Rutenio',101.07,2.20,710,134,'m'],['Rh','Rodio',102.91,2.28,720,134,'m'],['Pd','Paladio',106.42,2.20,804,137,'m'],['Ag','Plata',107.87,1.93,731,144,'m'],['Cd','Cadmio',112.41,1.69,868,151,'m'],['In','Indio',114.82,1.78,558,166,'p'],['Sn','Estaño',118.71,1.96,709,140,'p'],['Sb','Antimonio',121.76,2.05,834,140,'s'],['Te','Teluro',127.60,2.10,869,142,'s'],['I','Yodo',126.90,2.66,1008,133,'h'],['Xe','Xenón',131.29,2.60,1170,131,'g'],
['Cs','Cesio',132.91,0.79,376,265,'a'],['Ba','Bario',137.33,0.89,503,222,'t'],
['La','Lantano',138.91,1.10,538,187,'l'],['Ce','Cerio',140.12,1.12,534,null,'l'],['Pr','Praseodimio',140.91,1.13,527,null,'l'],['Nd','Neodimio',144.24,1.14,533,null,'l'],['Pm','Prometio',145,null,540,null,'l'],['Sm','Samario',150.36,1.17,545,null,'l'],['Eu','Europio',151.96,null,547,null,'l'],['Gd','Gadolinio',157.25,1.20,593,null,'l'],['Tb','Terbio',158.93,null,566,null,'l'],['Dy','Disprosio',162.50,1.22,573,null,'l'],['Ho','Holmio',164.93,1.23,581,null,'l'],['Er','Erbio',167.26,1.24,589,null,'l'],['Tm','Tulio',168.93,1.25,597,null,'l'],['Yb','Iterbio',173.05,null,603,null,'l'],['Lu','Lutecio',174.97,1.27,524,null,'l'],
['Hf','Hafnio',178.49,1.30,659,159,'m'],['Ta','Tántalo',180.95,1.50,761,146,'m'],['W','Wolframio',183.84,2.36,770,139,'m'],['Re','Renio',186.21,1.90,760,137,'m'],['Os','Osmio',190.23,2.20,840,135,'m'],['Ir','Iridio',192.22,2.20,880,136,'m'],['Pt','Platino',195.08,2.28,870,139,'m'],['Au','Oro',196.97,2.54,890,144,'m'],['Hg','Mercurio',200.59,2.00,1007,151,'m'],['Tl','Talio',204.38,1.62,589,171,'p'],['Pb','Plomo',207.2,2.33,716,175,'p'],['Bi','Bismuto',208.98,2.02,703,155,'p'],['Po','Polonio',209,2.00,812,164,'s'],['At','Astato',210,2.20,899,142,'h'],['Rn','Radón',222,null,1037,140,'g']
];
const SYM={};EL.forEach((e,z)=>{if(e)SYM[e[0]]=z;});
const CATN={a:'metal alcalino',t:'metal alcalinotérreo',m:'metal de transición',p:'metal del bloque p',s:'semimetal',n:'no metal',h:'halógeno',g:'gas noble',l:'lantánido'};
const CATC={a:'#f4b6b6',t:'#f7d3a6',m:'#f3e6a1',p:'#c9e5b4',s:'#b9e1d6',n:'#bcd6f5',h:'#d4c6f3',g:'#efc4e6',l:'#e3d7c6'};
/* posición (periodo, grupo) en la tabla; lantánidos en la fila 8 */
function pos(z){
  if(z<=2)return [1,z===1?1:18];
  const P=[[3,10,2],[11,18,3]];for(const [a,b,p] of P)if(z>=a&&z<=b){const k=z-a;return [p,k<2?k+1:k+11];}
  if(z<=36)return [4,z-18];if(z<=54)return [5,z-36];
  if(z<=56)return [6,z-54];if(z<=71)return [8,z-57+3];return [6,z-68];}

/* ---------- configuración electrónica ---------- */
const ORB=['1s','2s','2p','3s','3p','4s','3d','4p','5s','4d','5p','6s','4f','5d','6p'];
const CAP={s:2,p:6,d:10,f:14};
const EXC={24:{'4s':1,'3d':5},29:{'4s':1,'3d':10},41:{'5s':1,'4d':4},42:{'5s':1,'4d':5},44:{'5s':1,'4d':7},45:{'5s':1,'4d':8},46:{'5s':0,'4d':10},47:{'5s':1,'4d':10},
  57:{'4f':0,'5d':1},58:{'4f':1,'5d':1},64:{'4f':7,'5d':1},78:{'6s':1,'5d':9},79:{'6s':1,'5d':10}};
function config(z){const occ={};let n=z;
  for(const o of ORB){if(n<=0)break;const c=Math.min(n,CAP[o[1]]);occ[o]=c;n-=c;}
  if(EXC[z])Object.assign(occ,EXC[z]);
  Object.keys(occ).forEach(k=>{if(!occ[k])delete occ[k];});return occ;}
const NOBLE=[2,10,18,36,54,86],NOBS={2:'He',10:'Ne',18:'Ar',36:'Kr',54:'Xe',86:'Rn'};
const sortOrb=(a,b)=>(+a[0]-+b[0])||('spdf'.indexOf(a[1])-'spdf'.indexOf(b[1]));
function configStr(z,html=true){const occ=config(z);let core=0;for(const g of NOBLE)if(g<z)core=g;
  const co=core?config(core):{};const parts=[];
  Object.keys(occ).sort(sortOrb).forEach(o=>{const e=occ[o]-(co[o]||0);if(e>0)parts.push(html?`${o}<sup>${e}</sup>`:o+'^'+e);});
  /* orden de escritura habitual: por n creciente */
  return (core?`[${NOBS[core]}] `:'')+parts.join(' ');}
/* carga nuclear efectiva (reglas de Slater) sobre el electrón de valencia ns/np de mayor n */
function slater(z){const occ=config(z);const ks=Object.keys(occ);
  const nmax=Math.max(...ks.filter(o=>o[1]==='s'||o[1]==='p').map(o=>+o[0]));
  const dOut=ks.find(o=>o[1]==='d'&&+o[0]===nmax);
  if(dOut){/* caso Pd: el electrón más externo es nd */let S=(occ[dOut]-1)*0.35;ks.forEach(o=>{if(o!==dOut)S+=occ[o]*1.0;});return {S,Zef:z-S,n:nmax,orb:dOut};}
  let S=0,same=-1;
  ks.forEach(o=>{const n=+o[0],l=o[1],e=occ[o];
    if(n===nmax&&(l==='s'||l==='p'))same+=e;else if(n===nmax-1)S+=e*0.85;else if(n<nmax-1)S+=e*1.0;});
  S+=same*(nmax===1?0.30:0.35);
  return {S,Zef:z-S,n:nmax,orb:nmax+(ks.some(o=>o===nmax+'p')?'p':'s')};}
/* ---------- fórmulas químicas ---------- */
function parseFormula(str){
  const s=String(str).replace(/\s+/g,'').replace(/[·•*]/g,'.').replace(/[₀-₉]/g,c=>'0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(c)]);
  if(!s)throw new Error('Escribe una fórmula');
  const parts=s.split('.');const tot={};
  parts.forEach(p=>{let k=1;const m=p.match(/^(\d+)(.*)$/);if(m&&/^[A-Z(\[]/.test(m[2])){k=+m[1];p=m[2];}
    let i=0;
    function group(){const acc={};
      while(i<p.length){const c=p[i];
        if(c==='('||c==='['){i++;const g=group();if(p[i]!==')'&&p[i]!==']')throw new Error('Falta cerrar un paréntesis');i++;const n=num();for(const e in g)acc[e]=(acc[e]||0)+g[e]*n;}
        else if(c===')'||c===']')return acc;
        else if(/[A-Z]/.test(c)){let sym=c;i++;if(i<p.length&&/[a-z]/.test(p[i])){sym+=p[i];i++;}
          if(!SYM[sym])throw new Error('Elemento desconocido: '+sym);const n=num();acc[sym]=(acc[sym]||0)+n;}
        else throw new Error('Carácter no válido: '+c);}
      return acc;}
    function num(){let d='';while(i<p.length&&/\d/.test(p[i])){d+=p[i];i++;}return d?+d:1;}
    const g=group();if(i<p.length)throw new Error('Paréntesis sin abrir');
    for(const e in g)tot[e]=(tot[e]||0)+g[e]*k;});
  return tot;}
const molar=f=>{const c=typeof f==='string'?parseFormula(f):f;let M=0;for(const e in c)M+=c[e]*EL[SYM[e]][2];return M;};

/* ================= VISTAS ================= */
const V=[];
const QG='Química general I';
const svgQ=(f,s)=>`<svg viewBox="0 0 300 150" aria-hidden="true"><text x="150" y="${s?74:88}" text-anchor="middle" font-family="Inter" font-size="${f.length>12?24:30}" font-weight="700" fill="#7e22ce">${f}</text>${s?`<text x="150" y="110" text-anchor="middle" font-family="Inter,sans-serif" font-size="14" fill="#9aa1b0">${s}</text>`:''}</svg>`;
function topicPage(o){const p=o.pre;return `<section class="view theme-qu" data-view="${o.id}">
<div class="eyebrow">${QG} · ${o.unit}</div><h1>${o.title}</h1><p class="lead">${o.lead}</p>
<div class="toc"><a href="#${p}-res" data-scroll>Resumen</a><a href="#${p}-lab" data-scroll>Visualiza</a><a href="#${p}-leyes" data-scroll>Leyes y fórmulas</a><a href="#${p}-ej" data-scroll>Ejemplo</a></div>
<div class="block" id="${p}-res"><h2><span class="ico">≡</span>Resumen</h2><ul class="keypoints">${o.res.map(r=>`<li>${r}</li>`).join('')}</ul>${o.see?`<span class="qu-see">${o.see}</span>`:''}</div>
<div class="block" id="${p}-lab"><h2><span class="ico">◎</span>Visualiza</h2>${o.lab}</div>
<div class="block" id="${p}-leyes"><h2><span class="ico">§</span>Leyes y fórmulas</h2><div class="laws">${o.laws.map(l=>`<div class="law"><h3>${l[0]}</h3><div class="eq">\\[ ${l[1]} \\]</div><p>${l[2]}</p></div>`).join('')}</div></div>
<div class="block" id="${p}-ej"><h2><span class="ico">✎</span>Ejemplo resuelto</h2><div class="example"><p><b>${o.ex[0]}</b></p><ol>${o.ex[1].map(s=>`<li>${s}</li>`).join('')}</ol>${o.ex[2]?`<p style="margin:.6em 0 0">${o.ex[2]}</p>`:''}</div></div>
<div class="pager"><a href="#${o.prev[0]}"><small>${o.prev[0]==='quimica-general-1'?'← Volver':'← Anterior'}</small>${o.prev[1]}</a><a class="next" href="#${o.next[0]}"><small>Siguiente →</small>${o.next[1]}</a></div>
<p class="note">Contenido de referencia: Chang y Goldsby, <i>Química</i> (12.ª ed.), ${o.ref}. Redacción y simulaciones propias.</p></section>`;}
const lab2=(cv,ctrl,rd,hint)=>`<div class="two"><div><div class="canvas-box"><canvas id="${cv}"></canvas></div>${ctrl?`<div class="controls">${ctrl}</div>`:''}</div><div><div class="readout" id="${rd}"></div>${hint?`<p class="hint" style="margin-top:12px">${hint}</p>`:''}</div></div>`;
const tabs=T=>`<div class="tabs">${T.map((t,i)=>`<button data-t="${t[0]}"${i?'':' class="on"'}>${t[1]}</button>`).join('')}</div>`+T.map((t,i)=>`<div class="tabpane${i?'':' on'}" data-pane="${t[0]}">${t[2]}</div>`).join('');
const slider=(id,lab,min,max,step,val)=>`<label class="slider">${lab} <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><b></b></label>`;
const seg=(id,attr,opts)=>`<div class="seg" id="${id}">${opts.map((o,i)=>`<button data-${attr}="${o[0]}"${i?'':' class="on"'}>${o[1]}</button>`).join('')}</div>`;
const sel=(id,opts,v)=>`<select id="${id}" class="qu-sel">${opts.map((o,i)=>`<option value="${o[0]}"${(v!=null?o[0]===v:!i)?' selected':''}>${o[1]}</option>`).join('')}</select>`;
const chk=(id,t,on)=>`<label class="qu-chk"><input type="checkbox" id="${id}"${on?' checked':''}>${t}</label>`;

/* ---- temario ---- */
const UN=[
 ['Unidad I · Estequiometría','caps. 1–3',[
  ['q1-mol','Átomos, mol y fórmulas','Masa atómica, número de Avogadro, masa molar, composición porcentual y fórmula empírica.','n = m/𝓜','6,022×10²³'],
  ['q1-estequiometria','Reacciones y reactivo limitante','Ecuaciones balanceadas, relaciones molares, reactivo limitante, rendimiento teórico y porcentual.','aA + bB → cC','reactivo limitante']]],
 ['Unidad II · Reacciones en disolución','cap. 4',[
  ['q1-disolucion','Reacciones en disolución acuosa','Electrolitos, precipitación, ácido-base, redox, molaridad, dilución y titulación.','M = n/V','titulación']]],
 ['Unidad III · Gases','cap. 5',[
  ['q1-gases','Leyes de los gases','Boyle, Charles y Avogadro, ecuación del gas ideal, densidad, masa molar y ley de Dalton.','PV = nRT','gas ideal'],
  ['q1-teoria-cinetica','Teoría cinética y gases reales','Distribución de Maxwell, rapidez cuadrática media, ley de Graham y ecuación de van der Waals.','√(3RT/𝓜)','Maxwell · van der Waals']]],
 ['Unidad IV · Termoquímica','cap. 6',[
  ['q1-termoquimica','Termoquímica','Primera ley, entalpía, calorimetría, ley de Hess y entalpías estándar de formación.','ΔH° = ΣΔH°f','Hess']]],
 ['Unidad V · Estructura atómica y periodicidad','caps. 7–8',[
  ['q1-atomo','Teoría cuántica y estructura electrónica','Fotones, espectro del hidrógeno, modelo de Bohr, De Broglie, números cuánticos y orbitales.','1/λ = R(1/n₁² − 1/n₂²)','átomo de H'],
  ['q1-periodicidad','Configuración electrónica y tabla periódica','Aufbau, Pauli y Hund, carga nuclear efectiva, radio, energía de ionización y electronegatividad.','Z_ef = Z − σ','tendencias']]],
 ['Unidad VI · Enlace químico','caps. 9–10',[
  ['q1-enlace','Enlace iónico y covalente','Estructuras de Lewis, ciclo de Born-Haber, energía reticular, electronegatividad y polaridad.','U = −ΔH°f + …','Born-Haber'],
  ['q1-geometria','Geometría molecular y orbitales moleculares','RPECV, momento dipolar, hibridación y diagramas de orbitales moleculares de diatómicas.','RPECV','orden de enlace']]],
 ['Unidad VII · Líquidos, sólidos y disoluciones','caps. 11–12',[
  ['q1-estados','Fuerzas intermoleculares, líquidos y sólidos','Fuerzas de London y dipolo, puente de hidrógeno, presión de vapor, diagramas de fase y celdas cúbicas.','ln P = −ΔH/RT + C','Clausius-Clapeyron'],
  ['q1-coligativas','Propiedades de las disoluciones','Concentraciones, ley de Henry, ley de Raoult y propiedades coligativas.','ΔT_f = iK_f m','coligativas']]]
];
const ORDER=[];UN.forEach(u=>u[2].forEach(t=>ORDER.push([t[0],t[1]])));
const nav=id=>{const i=ORDER.findIndex(t=>t[0]===id);return {prev:i?ORDER[i-1]:['quimica-general-1',QG],next:i<ORDER.length-1?ORDER[i+1]:['quimica-general-1-ejercicios','Ejercicios resueltos']};};
const UNIT=id=>{const u=UN.find(u=>u[2].some(t=>t[0]===id));return u[0];};

/* ---- área ---- */
V.push(String.raw`<section class="view theme-qu" data-view="quimica">
  <div class="eyebrow">Química</div>
  <h1>Elige el curso</h1>
  <p class="lead">Química general en dos cursos, siguiendo a Chang. El primero construye la materia: estequiometría, gases, energía, estructura atómica, enlace y estados de agregación. El segundo estudia cómo y hacia dónde ocurren las reacciones: cinética, equilibrio, ácidos y bases, termodinámica química y electroquímica. Para un estudiante de física, aquí reaparecen la teoría cinética, la mecánica cuántica y la termodinámica, ahora aplicadas a la materia real.</p>
  <a class="course qu-c" href="#quimica-general-1"><div class="num">I</div><div><h3>Química general I <span style="font-weight:500;color:var(--muted);font-family:Inter;font-size:.85rem">· Chang</span></h3><p>Mol y fórmulas · Estequiometría · Disoluciones y titulación · Gases · Teoría cinética · Termoquímica · Átomo de hidrógeno · Tabla periódica · Enlace · RPECV y orbitales moleculares · Fases · Propiedades coligativas</p></div><span class="tag">12 temas</span></a>
  <div class="course qu-c soon" aria-disabled="true"><div class="num">II</div><div><h3>Química general II <span style="font-weight:500;color:var(--muted);font-family:Inter;font-size:.85rem">· Chang</span></h3><p>Cinética · Equilibrio químico · Ácidos y bases · Equilibrios iónicos · Termodinámica química · Electroquímica · Química nuclear</p></div><span class="tag">próximamente</span></div>
</section>`);

/* ---- curso ---- */
V.push(`<section class="view theme-qu" data-view="quimica-general-1">
  <div class="eyebrow">Química · Chang y Goldsby, <i>Química</i> (12.ª ed.), caps. 1–12</div>
  <h1>Química general I</h1>
  <p class="lead">La materia vista desde dentro: cuántos átomos hay en una muestra, cómo se combinan, cómo se comportan los gases, cuánta energía se intercambia, por qué la tabla periódica tiene la forma que tiene y qué mantiene unidas a las moléculas. Cada tema tiene resumen, laboratorio interactivo, leyes y un ejemplo resuelto; donde la química se apoya en física (teoría cinética, átomo de hidrógeno, termodinámica) hay enlaces a los cursos de física de la página.</p>
  <a class="ex-banner" href="#quimica-general-1-ejercicios"><div class="bi">✎</div><div><b>Ejercicios resueltos</b><span>15 ejercicios de Química general I con solución paso a paso</span></div><span class="go">Practicar →</span></a>
${UN.map(u=>`  <h2 class="unit-h">${u[0]} <span style="font-weight:500;color:var(--muted);font-size:.85rem">· ${u[1]}</span></h2>
  <div class="topics unit-g">${u[2].map(t=>`<a class="topic" href="#${t[0]}"><div class="thumb">${svgQ(t[3],t[4])}</div><div class="body"><h3>${t[1]}</h3><p>${t[2]}</p><span class="go">Abrir tema →</span></div></a>`).join('')}</div>`).join('\n')}
</section>`);

/* ================= UNIDAD I ================= */
V.push(topicPage({id:'q1-mol',pre:'qmo',unit:UNIT('q1-mol'),...nav('q1-mol'),ref:'caps. 2 y 3 (§3.1–3.6)',
title:'Átomos, mol y fórmulas',
lead:String.raw`Una cucharada de agua tiene más moléculas que estrellas hay en el universo observable. Para contar partículas tan pequeñas con una balanza, la química usa el mol: un puente entre la escala atómica (unidades de masa atómica) y la escala de laboratorio (gramos).`,
res:[String.raw`<b>Masa atómica.</b> Se mide en unidades de masa atómica: \(1\ \text{u}=\tfrac{1}{12}m(^{12}\text{C})=1{,}6605\times10^{-27}\ \text{kg}\). La masa atómica de la tabla es el promedio ponderado por abundancia isotópica: \(\bar m=\sum_i x_i m_i\). Por eso el cloro vale 35,45 u (75,8 % de \(^{35}\)Cl y 24,2 % de \(^{37}\)Cl).`,
String.raw`<b>El mol.</b> Es la cantidad de sustancia que contiene \(N_A=6{,}02214\times10^{23}\) entidades. La elección no es arbitraria: \(N_A\times1\ \text{u}=1\ \text{g}\), de modo que la masa de un mol en gramos coincide numéricamente con la masa de una partícula en u.`,
String.raw`<b>Masa molar.</b> \(\mathcal M\) (g/mol) es la suma de las masas atómicas de la fórmula. Las tres conversiones básicas son \(n=m/\mathcal M\) y \(N=nN_A\).`,
String.raw`<b>Composición porcentual.</b> La fracción en masa del elemento \(i\) es \(w_i=\nu_i\,\mathcal M_i/\mathcal M\), con \(\nu_i\) el subíndice en la fórmula. No depende del tamaño de la muestra.`,
String.raw`<b>Fórmula empírica.</b> Del análisis se obtienen porcentajes; se pasa a moles (\(w_i/\mathcal M_i\)), se divide entre el menor y se multiplica por un entero pequeño hasta obtener subíndices enteros. Da la proporción más simple, no el tamaño de la molécula.`,
String.raw`<b>Fórmula molecular.</b> Es un múltiplo entero de la empírica: \(k=\mathcal M_{\text{molecular}}/\mathcal M_{\text{empírica}}\). Glucosa, formaldehído y ácido acético comparten la empírica CH\(_2\)O.`,
String.raw`<b>Espectrometría de masas.</b> Iones acelerados por una diferencia de potencial \(V\) y desviados por un campo \(B\) describen círculos de radio \(r=\sqrt{2mV/q}/B\): las masas de los isótopos se separan por \(r\propto\sqrt{m/q}\).`],
lab:tabs([['mm','Masa molar',lab2('qmo-cv',`<input class="qu-in" id="qmo-f" value="CuSO4·5H2O" spellcheck="false" autocomplete="off">${slider('qmo-m','masa (g)',0.1,100,0.1,10)}`,'qmo-read',String.raw`Escribe cualquier fórmula: admite paréntesis y hidratos (por ejemplo <code>Ca(OH)2</code>, <code>Fe2(SO4)3</code>, <code>CuSO4·5H2O</code>). Las barras dan la fracción en masa de cada elemento; la lectura convierte la masa elegida a moles y número de partículas.`)],
 ['emp','Fórmula empírica',lab2('qmo-ev',`${slider('qmo-pc','% C',0,90,0.1,40.0)}${slider('qmo-ph','% H',0,20,0.05,6.7)}`,'qmo-eread',String.raw`El resto hasta 100 % es oxígeno. Cada barra es el número de moles por 100 g dividido entre el menor; la fórmula empírica aparece cuando todas caen sobre un entero (líneas grises) tras multiplicar por un factor pequeño. Prueba 40,0 % C y 6,7 % H (glucosa, ácido acético) o 54,5 % C y 9,1 % H (acetaldehído).`)]]),
laws:[['Mol',String.raw`n=\frac{m}{\mathcal M}=\frac{N}{N_A},\qquad N_A=6{,}02214\times10^{23}\ \text{mol}^{-1}`,'Cantidad de sustancia: el número de partículas en unidades de Avogadro.'],
['Masa atómica promedio',String.raw`\bar m=\sum_i x_i\,m_i`,String.raw`\(x_i\): abundancia fraccional del isótopo \(i\).`],
['Masa molar',String.raw`\mathcal M=\sum_i \nu_i\,\mathcal M_i`,String.raw`\(\nu_i\): número de átomos del elemento \(i\) en la fórmula.`],
['Composición porcentual',String.raw`\%_i=\frac{\nu_i\,\mathcal M_i}{\mathcal M}\times100`,'Ley de las proporciones definidas: no depende de la muestra.'],
['Fórmula molecular',String.raw`(\text{empírica})_k,\qquad k=\frac{\mathcal M}{\mathcal M_{\text{emp}}}`,'k entero; exige conocer la masa molar por otra medida.'],
['Espectrómetro de masas',String.raw`\frac{m}{q}=\frac{B^2r^2}{2V}`,'Ion acelerado por V y curvado por un campo B perpendicular.']],
ex:[String.raw`Un compuesto contiene 40,92 % de C, 4,58 % de H y 54,50 % de O (ácido ascórbico, vitamina C). Su masa molar es 176 g/mol. Halla las fórmulas empírica y molecular.`,
[String.raw`En 100 g: \(n_C=40{,}92/12{,}01=3{,}407\), \(n_H=4{,}58/1{,}008=4{,}54\), \(n_O=54{,}50/16{,}00=3{,}406\) mol.`,
String.raw`Dividiendo entre el menor (3,406): C 1,000; H 1,33; O 1,000. El 1,33 sugiere \(4/3\).`,
String.raw`Multiplicando por 3: C\(_3\)H\(_4\)O\(_3\), con \(\mathcal M_{\text{emp}}=3(12{,}01)+4(1{,}008)+3(16{,}00)=88{,}06\) g/mol.`,
String.raw`\(k=176/88{,}06=2{,}00\Rightarrow\) fórmula molecular C\(_6\)H\(_8\)O\(_6\).`],
'Un decimal como 1,33 o 1,5 nunca se redondea: indica que hay que multiplicar por 3 o por 2.']}));

V.push(topicPage({id:'q1-estequiometria',pre:'qes',unit:UNIT('q1-estequiometria'),...nav('q1-estequiometria'),ref:'cap. 3 (§3.7–3.10)',
title:'Reacciones y reactivo limitante',
lead:String.raw`Una ecuación química balanceada es una ley de conservación escrita en clave: los átomos no se crean ni se destruyen, solo se reorganizan. Sus coeficientes son razones entre moles, y con ellos se predice cuánto producto se forma y qué reactivo se acaba primero.`,
res:[String.raw`<b>Balancear es conservar.</b> Para cada elemento \(e\), \(\sum_{\text{reactivos}}\nu_j a_{ej}=\sum_{\text{productos}}\nu_j a_{ej}\), donde \(a_{ej}\) es el número de átomos de \(e\) en la especie \(j\). Es un sistema lineal homogéneo; los coeficientes son el vector del núcleo con enteros mínimos.`,
String.raw`<b>Coeficientes como razones molares.</b> En \(aA+bB\to cC\), reaccionan \(a\) mol de A por cada \(b\) mol de B y se forman \(c\) mol de C. Nunca son razones de masa.`,
String.raw`<b>Avance de reacción.</b> Con \(\xi\) (mol), \(n_j=n_j^0+\nu_j\xi\), con \(\nu_j<0\) para reactivos. Esto unifica todos los cálculos estequiométricos.`,
String.raw`<b>Reactivo limitante.</b> El que da el menor \(\xi_{\max}=\min_j\big(n_j^0/|\nu_j|\big)\) sobre los reactivos. Los demás quedan en exceso.`,
String.raw`<b>Rendimiento teórico.</b> La cantidad de producto si todo el limitante reacciona: \(n_C=c\,\xi_{\max}\). El rendimiento porcentual es real/teórico × 100; nunca supera el 100 % salvo error experimental.`,
String.raw`<b>Ruta de cálculo.</b> gramos de A \(\xrightarrow{1/\mathcal M_A}\) mol de A \(\xrightarrow{c/a}\) mol de C \(\xrightarrow{\mathcal M_C}\) gramos de C. Toda estequiometría pasa por moles.`],
lab:lab2('qes-cv',`${sel('qes-r',[['0','2H₂ + O₂ → 2H₂O'],['1','N₂ + 3H₂ → 2NH₃'],['2','CH₄ + 2O₂ → CO₂ + 2H₂O'],['3','4NH₃ + 5O₂ → 4NO + 6H₂O'],['4','2Al + 3Cl₂ → 2AlCl₃'],['5','Fe₂O₃ + 3CO → 2Fe + 3CO₂'],['6','C₃H₈ + 5O₂ → 3CO₂ + 4H₂O']])}${slider('qes-ma','masa de A (g)',0.5,200,0.5,20)}${slider('qes-mb','masa de B (g)',0.5,200,0.5,20)}${slider('qes-y','rendimiento (%)',10,100,1,85)}`,'qes-read',String.raw`Barras claras: moles iniciales. Barras oscuras: moles al final, cuando el reactivo limitante (borde rojo) se agota. Mueve las masas hasta que ambos reactivos se acaben a la vez: esa es la proporción estequiométrica.`),
laws:[['Conservación de la masa',String.raw`\sum_{\text{reactivos}}m=\sum_{\text{productos}}m`,'Lavoisier: consecuencia de conservar cada tipo de átomo.'],
['Avance de reacción',String.raw`n_j=n_j^0+\nu_j\,\xi`,String.raw`\(\nu_j\) estequiométrico con signo (negativo para reactivos).`],
['Reactivo limitante',String.raw`\xi_{\max}=\min_{\text{reactivos}}\frac{n_j^0}{|\nu_j|}`,'El reactivo que alcanza n = 0 primero.'],
['Rendimiento teórico',String.raw`m_C^{\text{teo}}=\nu_C\,\xi_{\max}\,\mathcal M_C`,'Si todo el limitante se convierte en producto.'],
['Rendimiento porcentual',String.raw`\%R=\frac{m_{\text{real}}}{m^{\text{teo}}}\times100`,'Pérdidas, reacciones laterales o equilibrio lo reducen.']],
ex:[String.raw`La urea se obtiene por 2NH\(_3\) + CO\(_2\) → (NH\(_2\))\(_2\)CO + H\(_2\)O. Se mezclan 637,2 g de NH\(_3\) con 1142 g de CO\(_2\). ¿Cuál es el limitante y cuánta urea se forma?`,
[String.raw`\(n_{NH_3}=637{,}2/17{,}03=37{,}42\) mol; \(n_{CO_2}=1142/44{,}01=25{,}95\) mol.`,
String.raw`\(\xi_{\max}\): por NH\(_3\), \(37{,}42/2=18{,}71\) mol; por CO\(_2\), \(25{,}95/1=25{,}95\) mol. El menor es el del NH\(_3\): es el limitante.`,
String.raw`Urea formada: \(n=1\cdot18{,}71\) mol, \(m=18{,}71\times60{,}06=1124\) g.`,
String.raw`CO\(_2\) sobrante: \(25{,}95-18{,}71=7{,}24\) mol \(=319\) g.`],
'El limitante no es el reactivo con menos masa, ni siquiera el de menos moles: es el que tiene menor n⁰/|ν|.']}));

/* ================= UNIDAD II ================= */
V.push(topicPage({id:'q1-disolucion',pre:'qdi',unit:UNIT('q1-disolucion'),...nav('q1-disolucion'),ref:'cap. 4',
title:'Reacciones en disolución acuosa',
lead:String.raw`La mayor parte de la química de la vida y del laboratorio ocurre en agua. Al disolverse, muchas sustancias se separan en iones que reaccionan entre sí: precipitan, se neutralizan o intercambian electrones. Con la molaridad, la estequiometría se hace midiendo volúmenes.`,
res:[String.raw`<b>Electrolitos.</b> Los fuertes (sales solubles, ácidos y bases fuertes) se disocian por completo; los débiles (ácido acético, NH\(_3\)) solo en parte; los no electrolitos (glucosa, etanol) no producen iones. La conductividad lo delata.`,
String.raw`<b>Precipitación.</b> Dos disoluciones de sales solubles pueden formar un sólido insoluble. La ecuación iónica neta deja fuera los iones espectadores: Ag\(^+\)(ac) + Cl\(^-\)(ac) → AgCl(s).`,
String.raw`<b>Ácido-base (Brønsted).</b> Un ácido dona H\(^+\) y una base lo acepta. La neutralización fuerte-fuerte tiene como reacción neta H\(^+\) + OH\(^-\) → H\(_2\)O.`,
String.raw`<b>Redox.</b> Transferencia de electrones: el que se oxida pierde electrones (aumenta su número de oxidación) y el que se reduce los gana. Se balancean por semirreacciones, igualando los electrones.`,
String.raw`<b>Molaridad.</b> \(M=n_{\text{soluto}}/V_{\text{disolución}}\) (mol/L). Al diluir se conservan los moles de soluto: \(M_1V_1=M_2V_2\).`,
String.raw`<b>Titulación.</b> Se añade una disolución de concentración conocida hasta el punto de equivalencia, en que los moles añadidos son estequiométricamente iguales a los del analito: \(\nu_b\,M_aV_a=\nu_a\,M_bV_b\). Un indicador cambia de color cerca de ese punto.`],
lab:tabs([['tit','Titulación ácido-base',lab2('qdi-cv',`${slider('qdi-ca','[HCl] (M)',0.02,0.5,0.005,0.1)}${slider('qdi-va','V de HCl (mL)',5,50,0.5,25)}${slider('qdi-cb','[NaOH] (M)',0.02,0.5,0.005,0.1)}${slider('qdi-vb','NaOH añadido (mL)',0,60,0.05,15)}${sel('qdi-ind',[['f','fenolftaleína (8,2–10)'],['m','rojo de metilo (4,4–6,2)'],['b','azul de bromotimol (6,0–7,6)']])}`,'qdi-read',String.raw`Ácido fuerte con base fuerte. El matraz cambia de color según el indicador; la curva de pH se traza a medida que añades base. Cerca del punto de equivalencia una sola gota (0,05 mL) cambia el pH varias unidades: por eso la titulación es tan precisa.`)],
 ['dil','Dilución',lab2('qdi-dv',`${slider('qdi-m1','M de la disolución madre',0.1,5,0.05,2)}${slider('qdi-v1','alícuota V₁ (mL)',1,100,1,25)}${slider('qdi-v2','volumen final V₂ (mL)',10,1000,5,250)}`,'qdi-dread',String.raw`Se toma una alícuota de la disolución madre (izquierda) y se lleva a un matraz aforado (derecha). El número de moles de soluto no cambia; la intensidad del color es proporcional a la concentración.`)]]),
laws:[['Molaridad',String.raw`M=\frac{n_{\text{soluto}}}{V_{\text{disolución}}}`,'mol/L. Depende ligeramente de T porque V cambia.'],
['Dilución',String.raw`M_1V_1=M_2V_2`,'Conservación de los moles de soluto.'],
['Punto de equivalencia',String.raw`\frac{M_aV_a}{\nu_a}=\frac{M_bV_b}{\nu_b}`,'Moles de ácido y base en proporción estequiométrica.'],
['pH (fuerte-fuerte)',String.raw`\text{pH}=-\log[\text{H}^+],\quad[\text{H}^+]=\frac{n_a-n_b}{V_a+V_b}`,String.raw`Antes de la equivalencia; después, \([\text{OH}^-]=\frac{n_b-n_a}{V_a+V_b}\) y \(\text{pH}=14-\text{pOH}\).`],
['Producto iónico del agua',String.raw`K_w=[\text{H}^+][\text{OH}^-]=1{,}0\times10^{-14}`,'A 25 °C. Se estudia a fondo en Química general II.'],
['Balance redox',String.raw`\sum(\text{e}^-\ \text{cedidos})=\sum(\text{e}^-\ \text{ganados})`,'Se igualan los electrones de las semirreacciones.']],
ex:[String.raw`¿Cuántos mL de NaOH 0,610 M se necesitan para neutralizar 20,0 mL de H\(_2\)SO\(_4\) 0,245 M?`,
[String.raw`Reacción: H\(_2\)SO\(_4\) + 2NaOH → Na\(_2\)SO\(_4\) + 2H\(_2\)O.`,
String.raw`\(n_{H_2SO_4}=0{,}245\times0{,}0200=4{,}90\times10^{-3}\) mol.`,
String.raw`\(n_{NaOH}=2\times4{,}90\times10^{-3}=9{,}80\times10^{-3}\) mol.`,
String.raw`\(V=9{,}80\times10^{-3}/0{,}610=0{,}0161\) L \(=16{,}1\) mL.`],
'El factor 2 viene de la estequiometría: cada H₂SO₄ aporta dos protones.']}));

/* ================= UNIDAD III ================= */
V.push(topicPage({id:'q1-gases',pre:'qga',unit:UNIT('q1-gases'),...nav('q1-gases'),ref:'cap. 5 (§5.1–5.6)',
title:'Leyes de los gases',
lead:String.raw`Los gases son el estado más simple de la materia: a presiones moderadas sus moléculas están tan separadas que casi no interactúan, y todos obedecen la misma ecuación sin importar su identidad química. Esa universalidad es lo que permitió medir masas molares antes de conocer los átomos.`,
res:[String.raw`<b>Presión.</b> Fuerza por unidad de área que ejercen los choques moleculares. \(1\ \text{atm}=760\ \text{mmHg}=101\,325\ \text{Pa}\); un barómetro de mercurio la equilibra con una columna \(P=\rho g h\).`,
String.raw`<b>Leyes empíricas.</b> Boyle: \(PV=\text{cte}\) a \(T\) y \(n\) fijos. Charles y Gay-Lussac: \(V\propto T\) a \(P\) fija, con \(T\) en kelvin (extrapolando, \(V\to0\) en \(-273{,}15\ ^\circ\text{C}\)). Avogadro: \(V\propto n\) a \(P\) y \(T\) fijas.`,
String.raw`<b>Gas ideal.</b> Las tres leyes se combinan en \(PV=nRT\), con \(R=0{,}082057\ \text{L·atm/(mol·K)}=8{,}314\ \text{J/(mol·K)}\). En TPE (0 °C, 1 atm) un mol ocupa 22,41 L.`,
String.raw`<b>Densidad y masa molar.</b> De \(PV=(m/\mathcal M)RT\): \(\rho=P\mathcal M/RT\). Midiendo la densidad de un gas se obtiene \(\mathcal M\).`,
String.raw`<b>Ley de Dalton.</b> En una mezcla cada gas ejerce su presión como si estuviera solo: \(P=\sum P_i\), con \(P_i=x_iP\) y \(x_i=n_i/n\) la fracción molar. Al recoger un gas sobre agua hay que restar la presión de vapor del agua.`,
String.raw`<b>Estequiometría de gases.</b> A \(T\) y \(P\) iguales, los volúmenes de gas guardan la misma razón que los moles: en N\(_2\) + 3H\(_2\) → 2NH\(_3\), 1 L de N\(_2\) consume 3 L de H\(_2\).`],
see:String.raw`La deducción microscópica de \(PV=nRT\) está en el tema siguiente y en <a href="#tme-cinetica">Teoría cinética</a> de Termodinámica y mecánica estadística.`,
lab:lab2('qga-cv',`${seg('qga-mode','m',[['T','T constante'],['P','P constante'],['V','V constante']])}${slider('qga-n','n (mol)',0.2,3,0.05,1)}${slider('qga-T','T (K)',100,800,1,300)}${slider('qga-V','V (L)',5,60,0.5,24.6)}${slider('qga-P','P (atm)',0.2,5,0.01,1)}`,'qga-read',String.raw`Izquierda: el gas en un cilindro con émbolo; el número de partículas es proporcional a \(n\) y su rapidez a \(\sqrt T\). Derecha: plano P–V con la isoterma actual. Elige qué variable se mantiene fija: las otras se ajustan para cumplir \(PV=nRT\).`),
laws:[['Gas ideal',String.raw`PV=nRT`,'R = 0,082057 L·atm/(mol·K) = 8,314 J/(mol·K).'],
['Ecuación combinada',String.raw`\frac{P_1V_1}{T_1}=\frac{P_2V_2}{T_2}`,'Para una cantidad fija de gas.'],
['Densidad de un gas',String.raw`\rho=\frac{P\,\mathcal M}{RT}`,'Permite medir masas molares.'],
['Ley de Dalton',String.raw`P=\sum_i P_i,\qquad P_i=x_iP=\frac{n_i}{n}P`,'Los gases ideales no interactúan.'],
['Volumen molar',String.raw`V_m=\frac{RT}{P}=22{,}41\ \text{L/mol}\ \ (\text{TPE})`,'0 °C y 1 atm.'],
['Barómetro',String.raw`P=\rho g h`,'760 mm de Hg a nivel del mar.']],
ex:[String.raw`Un gas desconocido de 1,79 g ocupa 1,00 L a 27 °C y 1,00 atm. ¿Cuál es su masa molar? ¿Puede ser N\(_2\), O\(_2\) o CO\(_2\)?`,
[String.raw`\(n=\dfrac{PV}{RT}=\dfrac{1{,}00\times1{,}00}{0{,}08206\times300{,}15}=0{,}04060\) mol.`,
String.raw`\(\mathcal M=m/n=1{,}79/0{,}04060=44{,}1\) g/mol.`,
String.raw`Coincide con CO\(_2\) (44,01 g/mol) y descarta N\(_2\) (28) y O\(_2\) (32).`],
String.raw`Ojo: N\(_2\)O y C\(_3\)H\(_8\) también tienen 44 g/mol. La masa molar descarta candidatos, pero identificar el gas exige otra prueba (por ejemplo, si arde).`]}));

V.push(topicPage({id:'q1-teoria-cinetica',pre:'qtc',unit:UNIT('q1-teoria-cinetica'),...nav('q1-teoria-cinetica'),ref:'cap. 5 (§5.7–5.8)',
title:'Teoría cinética y gases reales',
lead:String.raw`¿Por qué un gas ideal cumple \(PV=nRT\)? Porque la presión es transferencia de momento en choques contra las paredes, y la temperatura mide la energía cinética media de traslación. Cuando las moléculas se acercan, sus atracciones y su volumen propio rompen la idealidad: aparece la ecuación de van der Waals.`,
res:[String.raw`<b>Postulados.</b> Moléculas puntuales en movimiento aleatorio, sin fuerzas salvo en choques elásticos, con energía cinética media proporcional a \(T\).`,
String.raw`<b>Presión cinética.</b> Contando el momento transferido a una pared: \(PV=\tfrac13Nm\langle u^2\rangle\). Comparando con \(PV=nRT\): \(\tfrac12m\langle u^2\rangle=\tfrac32k_BT\).`,
String.raw`<b>Rapidez cuadrática media.</b> \(u_{rms}=\sqrt{3RT/\mathcal M}\) (con \(\mathcal M\) en kg/mol). A 25 °C el N\(_2\) se mueve a 515 m/s y el H\(_2\) a 1920 m/s.`,
String.raw`<b>Distribución de Maxwell.</b> \(f(u)=4\pi\big(\tfrac{\mathcal M}{2\pi RT}\big)^{3/2}u^2e^{-\mathcal Mu^2/2RT}\). Su máximo es \(u_{mp}=\sqrt{2RT/\mathcal M}\), la media \(\bar u=\sqrt{8RT/\pi\mathcal M}\), y \(u_{mp}<\bar u<u_{rms}\).`,
String.raw`<b>Ley de Graham.</b> La velocidad de efusión por un orificio es proporcional a \(\bar u\): \(r_1/r_2=\sqrt{\mathcal M_2/\mathcal M_1}\). Así se enriqueció el uranio con UF\(_6\).`,
String.raw`<b>Gases reales.</b> \(\big(P+a\tfrac{n^2}{V^2}\big)(V-nb)=nRT\): \(a\) corrige las atracciones (reducen la presión sobre la pared) y \(b\) el volumen excluido. El factor de compresibilidad \(Z=PV/nRT\) mide la desviación.`,
String.raw`<b>Punto crítico.</b> Por encima de \(T_c=\tfrac{8a}{27Rb}\) la isoterma de van der Waals ya no tiene lazo: no hay transición líquido-vapor. Para CO\(_2\), \(T_c\approx304\) K.`],
see:String.raw`Deducción completa de la distribución de Maxwell y del teorema de equipartición en <a href="#tme-cinetica">Teoría cinética</a> (Termodinámica y mecánica estadística).`,
lab:tabs([['mb','Distribución de Maxwell',lab2('qtc-cv',`${slider('qtc-T','T (K)',50,2000,10,300)}${chk('qtc-g0','H₂',false)} ${chk('qtc-g1','He',true)} ${chk('qtc-g2','N₂',true)} ${chk('qtc-g3','O₂',false)} ${chk('qtc-g4','CO₂',true)} ${chk('qtc-g5','UF₆',false)}`,'qtc-read',String.raw`Cada curva es \(f(u)\) normalizada (área 1). Las marcas sobre el eje son \(u_{mp}\), \(\bar u\) y \(u_{rms}\) del primer gas activo. Sube la temperatura: la distribución se ensancha y su pico baja, porque el área se conserva.`)],
 ['vdw','Van der Waals',lab2('qtc-vv',`${sel('qtc-gas',[['CO2','CO₂'],['N2','N₂'],['H2O','H₂O'],['NH3','NH₃'],['CH4','CH₄'],['He','He']])}${slider('qtc-tr','T / T_c',0.8,1.6,0.01,0.95)}${slider('qtc-vr','V_m (L/mol)',0.03,1.5,0.005,0.3)}`,'qtc-vread',String.raw`Isoterma de van der Waals (morado) frente al gas ideal (gris) para un mol. Bajo \(T_c\) aparece el lazo, que en la realidad se sustituye por la meseta de coexistencia líquido-vapor. El punto marca el volumen molar elegido.`)]]),
laws:[['Presión cinética',String.raw`PV=\tfrac13 N m\langle u^2\rangle`,'Momento transferido a las paredes.'],
['Energía cinética media',String.raw`\langle E_k\rangle=\tfrac32 k_BT=\tfrac32\frac{RT}{N_A}`,'La temperatura mide la agitación molecular.'],
['Rapideces características',String.raw`u_{mp}=\sqrt{\tfrac{2RT}{\mathcal M}},\ \ \bar u=\sqrt{\tfrac{8RT}{\pi\mathcal M}},\ \ u_{rms}=\sqrt{\tfrac{3RT}{\mathcal M}}`,String.raw`Con \(R=8{,}314\) J/(mol·K) y \(\mathcal M\) en kg/mol.`],
['Ley de Graham',String.raw`\frac{r_1}{r_2}=\sqrt{\frac{\mathcal M_2}{\mathcal M_1}}`,'Efusión: la rapidez media controla el flujo por el orificio.'],
['Van der Waals',String.raw`\Big(P+\frac{an^2}{V^2}\Big)(V-nb)=nRT`,'a: atracciones; b: volumen excluido por mol.'],
['Constantes críticas',String.raw`T_c=\frac{8a}{27Rb},\quad P_c=\frac{a}{27b^2},\quad V_c=3nb`,'Punto de inflexión horizontal de la isoterma.']],
ex:[String.raw`Calcula la presión de 1,00 mol de CO\(_2\) en 0,500 L a 300 K con la ecuación de van der Waals (\(a=3{,}59\ \text{L}^2\text{atm/mol}^2\), \(b=0{,}0427\) L/mol) y compárala con la del gas ideal.`,
[String.raw`Ideal: \(P=\dfrac{nRT}{V}=\dfrac{0{,}08206\times300}{0{,}500}=49{,}2\) atm.`,
String.raw`Término de volumen: \(\dfrac{nRT}{V-nb}=\dfrac{24{,}62}{0{,}4573}=53{,}8\) atm.`,
String.raw`Término de atracción: \(\dfrac{an^2}{V^2}=\dfrac{3{,}59}{0{,}250}=14{,}4\) atm.`,
String.raw`\(P_{vdW}=53{,}8-14{,}4=39{,}5\) atm, es decir \(Z=39{,}5/49{,}2=0{,}80\).`],
'A esta densidad dominan las atracciones: el gas real ejerce menos presión que el ideal.']}));

/* ================= UNIDAD IV ================= */
V.push(topicPage({id:'q1-termoquimica',pre:'qth',unit:UNIT('q1-termoquimica'),...nav('q1-termoquimica'),ref:'cap. 6',
title:'Termoquímica',
lead:String.raw`Toda reacción química absorbe o libera energía. La termoquímica la contabiliza con la primera ley de la termodinámica y una función de estado especialmente útil a presión constante: la entalpía. Como es función de estado, basta una tabla de entalpías de formación para predecir el calor de miles de reacciones.`,
res:[String.raw`<b>Sistema y entorno.</b> Exotérmico: el sistema cede calor (\(q<0\)); endotérmico: lo absorbe (\(q>0\)). La convención de signos es la del sistema.`,
String.raw`<b>Primera ley.</b> \(\Delta U=q+w\), con \(w=-P_{\text{ext}}\Delta V\) para trabajo de expansión. \(U\) es función de estado; \(q\) y \(w\) no.`,
String.raw`<b>Entalpía.</b> \(H=U+PV\). A presión constante \(\Delta H=q_P\). Para reacciones con gases, \(\Delta H=\Delta U+\Delta n_{\text{gas}}RT\): la diferencia es pequeña salvo que cambie mucho el número de moles de gas.`,
String.raw`<b>Calorimetría.</b> \(q=mc\Delta T=C\Delta T\). En una bomba calorimétrica (V constante) se mide \(\Delta U\); en un calorímetro a presión constante (vaso de café), \(\Delta H\).`,
String.raw`<b>Ley de Hess.</b> Si una reacción es suma de otras, su \(\Delta H\) es la suma de los \(\Delta H\): consecuencia directa de que \(H\) es función de estado. Invertir una reacción cambia el signo; multiplicarla escala \(\Delta H\).`,
String.raw`<b>Entalpías de formación.</b> \(\Delta H_f^\circ\) es el calor de formar 1 mol del compuesto a partir de sus elementos en su forma más estable a 1 atm (y por convención, 25 °C). Para los elementos en ese estado, \(\Delta H_f^\circ=0\). Entonces \(\Delta H^\circ_r=\sum\nu\Delta H_f^\circ(\text{prod})-\sum\nu\Delta H_f^\circ(\text{react})\).`],
see:String.raw`La primera ley y las funciones de estado con todo detalle en <a href="#tme-primera-ley">Primera ley</a> (Termodinámica y mecánica estadística).`,
lab:tabs([['cal','Calorímetro',lab2('qth-cv',`${sel('qth-met',[['Al','aluminio (0,900 J/g·°C)'],['Fe','hierro (0,444)'],['Cu','cobre (0,385)'],['Ag','plata (0,235)'],['Au','oro (0,129)']])}${slider('qth-mm','masa del metal (g)',5,300,1,100)}${slider('qth-Tm','T del metal (°C)',30,300,1,100)}${slider('qth-mw','masa de agua (g)',20,500,1,100)}${slider('qth-Tw','T del agua (°C)',0,40,0.5,20)}`,'qth-read',String.raw`Un trozo de metal caliente se sumerge en agua dentro de un calorímetro aislado. Las curvas muestran cómo ambas temperaturas convergen a la temperatura final, que se obtiene de \(q_{\text{metal}}+q_{\text{agua}}=0\). El agua, con su enorme calor específico, apenas cambia.`)],
 ['hess','Entalpías de formación',lab2('qth-hv',`${sel('qth-rx',[['0','CH₄ + 2O₂ → CO₂ + 2H₂O(l)'],['1','C₃H₈ + 5O₂ → 3CO₂ + 4H₂O(l)'],['2','C₂H₅OH(l) + 3O₂ → 2CO₂ + 3H₂O(l)'],['3','C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O(l)'],['4','CaCO₃ → CaO + CO₂'],['5','2Al + Fe₂O₃ → Al₂O₃ + 2Fe'],['6','N₂ + 3H₂ → 2NH₃'],['7','2C₂H₂ + 5O₂ → 4CO₂ + 2H₂O(l)']])}`,'qth-hread',String.raw`Diagrama de entalpía con los elementos en su estado estándar como referencia (\(H=0\)). La reacción se descompone en «descomponer reactivos en elementos» y «formar productos a partir de elementos»: la ley de Hess hace el resto.`)]]),
laws:[['Primera ley',String.raw`\Delta U=q+w,\qquad w=-P_{\text{ext}}\Delta V`,'Signos desde el punto de vista del sistema.'],
['Entalpía',String.raw`\Delta H=\Delta U+P\Delta V=\Delta U+\Delta n_{\text{gas}}RT`,'A presión constante, ΔH = q_P.'],
['Calorimetría',String.raw`q=m\,c\,\Delta T=C\,\Delta T`,'c: calor específico (J/g·°C); C: capacidad calorífica (J/°C).'],
['Ley de Hess',String.raw`\Delta H_{\text{total}}=\sum_k\Delta H_k`,'H es función de estado: solo importan los estados inicial y final.'],
['Entalpía de reacción',String.raw`\Delta H^\circ_r=\sum\nu_p\,\Delta H^\circ_f(\text{p})-\sum\nu_r\,\Delta H^\circ_f(\text{r})`,'Elementos en su estado estándar: ΔH°f = 0.'],
['Bomba calorimétrica',String.raw`q_V=\Delta U=-C_{\text{cal}}\Delta T`,'Volumen constante: no hay trabajo de expansión.']],
ex:[String.raw`Calcula \(\Delta H^\circ\) para la combustión del metano a partir de \(\Delta H^\circ_f\): CH\(_4\)(g) \(-74{,}85\); CO\(_2\)(g) \(-393{,}5\); H\(_2\)O(l) \(-285{,}8\) kJ/mol. ¿Cuánto calor da 1,00 kg de metano?`,
[String.raw`CH\(_4\) + 2O\(_2\) → CO\(_2\) + 2H\(_2\)O(l). El O\(_2\) es elemento: \(\Delta H^\circ_f=0\).`,
String.raw`\(\Delta H^\circ=[-393{,}5+2(-285{,}8)]-[-74{,}85]=-965{,}1+74{,}85=-890{,}3\) kJ/mol.`,
String.raw`\(n=1000/16{,}04=62{,}34\) mol \(\Rightarrow q=62{,}34\times890{,}3=5{,}55\times10^4\) kJ liberados.`,
String.raw`\(\Delta U=\Delta H-\Delta n_{\text{gas}}RT\), con \(\Delta n_{\text{gas}}=1-3=-2\): \(\Delta U=-890{,}3+2(8{,}314\times10^{-3})(298)=-885{,}3\) kJ/mol.`],
'El poder calorífico del gas natural, unos 55 MJ/kg, sale directamente de esta tabla.']}));

/* ================= UNIDAD V ================= */
V.push(topicPage({id:'q1-atomo',pre:'qat',unit:UNIT('q1-atomo'),...nav('q1-atomo'),ref:'cap. 7',
title:'Teoría cuántica y estructura electrónica',
lead:String.raw`El espectro de líneas del hidrógeno fue la huella digital que obligó a cuantizar la energía. De Bohr a Schrödinger, la química heredó de la física una idea central: los electrones ocupan orbitales con energías discretas, etiquetados por números cuánticos. Toda la tabla periódica se apoya en esto.`,
res:[String.raw`<b>Luz.</b> Onda con \(c=\lambda\nu\) y, a la vez, flujo de fotones de energía \(E=h\nu=hc/\lambda\), con \(h=6{,}626\times10^{-34}\) J·s (Planck y el efecto fotoeléctrico de Einstein).`,
String.raw`<b>Espectro del hidrógeno.</b> Solo emite a longitudes de onda discretas: \(\tfrac1\lambda=R_\infty\big(\tfrac1{n_f^2}-\tfrac1{n_i^2}\big)\), con \(R_\infty=1{,}097\times10^7\ \text{m}^{-1}\). Series de Lyman (UV, \(n_f=1\)), Balmer (visible, \(n_f=2\)) y Paschen (IR, \(n_f=3\)).`,
String.raw`<b>Modelo de Bohr.</b> Cuantizando el momento angular, \(E_n=-R_H/n^2\) con \(R_H=2{,}18\times10^{-18}\) J \(=13{,}6\) eV y radios \(r_n=n^2a_0\) (\(a_0=52{,}9\) pm). Explica el hidrógeno, pero falla en átomos con más electrones.`,
String.raw`<b>De Broglie y Heisenberg.</b> Toda partícula tiene \(\lambda=h/mu\); un electrón confinado forma ondas estacionarias. \(\Delta x\,\Delta p\ge\hbar/2\): no hay órbitas definidas, solo probabilidades.`,
String.raw`<b>Orbitales.</b> Las soluciones de la ecuación de Schrödinger para el H son \(\psi_{n\ell m_\ell}\); \(|\psi|^2\) es densidad de probabilidad. La probabilidad radial \(P(r)=r^2|R_{n\ell}|^2\) tiene \(n-\ell-1\) nodos.`,
String.raw`<b>Números cuánticos.</b> \(n=1,2,\dots\) (capa y tamaño); \(\ell=0,\dots,n-1\) (forma: s, p, d, f); \(m_\ell=-\ell,\dots,\ell\) (orientación); \(m_s=\pm\tfrac12\) (espín). Una capa admite \(2n^2\) electrones.`,
String.raw`<b>Átomos polielectrónicos.</b> La repulsión entre electrones rompe la degeneración en \(\ell\): \(E(ns)<E(np)<E(nd)\). Por eso 4s se llena antes que 3d.`],
see:String.raw`El tratamiento físico completo está en Física moderna: <a href="#fm-bohr">Espectros y modelo de Bohr</a>, <a href="#fm-hidrogeno">Átomo de hidrógeno</a> y <a href="#fm-spin">Spin y principio de Pauli</a>.`,
lab:tabs([['lv','Niveles y espectro',lab2('qat-cv',`${slider('qat-ni','n superior',2,7,1,5)}${slider('qat-nf','n inferior',1,6,1,2)}${seg('qat-mode','m',[['e','emisión'],['a','absorción']])}`,'qat-read',String.raw`Niveles de Bohr del hidrógeno a escala de energía. La flecha marca la transición elegida y la franja inferior muestra la línea correspondiente dentro de su serie (Lyman, Balmer o Paschen). Solo la serie de Balmer cae en el visible.`)],
 ['rad','Orbitales del H',lab2('qat-rv',`${sel('qat-orb',[['1,0','1s'],['2,0','2s'],['2,1','2p'],['3,0','3s'],['3,1','3p'],['3,2','3d'],['4,0','4s'],['4,1','4p'],['4,2','4d'],['4,3','4f']],'2,0')}${chk('qat-cmp','comparar con 1s',true)}`,'qat-rread',String.raw`Probabilidad radial \(P(r)=r^2R_{n\ell}^2\) en unidades del radio de Bohr \(a_0\). La línea discontinua marca el radio de Bohr \(n^2a_0\) y los círculos los nodos radiales. Abajo, una «nube» de puntos muestreada con esa distribución.`)]]),
laws:[['Fotón',String.raw`E=h\nu=\frac{hc}{\lambda}`,'h = 6,626×10⁻³⁴ J·s; c = 2,998×10⁸ m/s.'],
['Fórmula de Rydberg',String.raw`\frac{1}{\lambda}=R_\infty\Big(\frac{1}{n_f^2}-\frac{1}{n_i^2}\Big)`,'R∞ = 1,097×10⁷ m⁻¹ para el hidrógeno.'],
['Energías de Bohr',String.raw`E_n=-\frac{R_H}{n^2},\qquad R_H=\frac{m_ee^4}{8\varepsilon_0^2h^2}=2{,}18\times10^{-18}\ \text{J}`,'El cero de energía es el electrón libre en reposo.'],
['Radios de Bohr',String.raw`r_n=n^2a_0,\qquad a_0=\frac{4\pi\varepsilon_0\hbar^2}{m_ee^2}=52{,}9\ \text{pm}`,'En el modelo cuántico, máximo de P(r) para ℓ = n − 1.'],
['De Broglie',String.raw`\lambda=\frac{h}{mu}`,'Ondas de materia; base de la microscopía electrónica.'],
['Incertidumbre',String.raw`\Delta x\,\Delta p\ge\frac{\hbar}{2}`,'Heisenberg: no existen trayectorias electrónicas definidas.']],
ex:[String.raw`¿Qué longitud de onda emite un átomo de H cuando su electrón pasa de \(n=5\) a \(n=2\)? ¿De qué color es?`,
[String.raw`\(\Delta E=R_H\big(\tfrac{1}{2^2}-\tfrac{1}{5^2}\big)=2{,}18\times10^{-18}(0{,}25-0{,}04)=4{,}58\times10^{-19}\) J.`,
String.raw`\(\lambda=\dfrac{hc}{\Delta E}=\dfrac{(6{,}626\times10^{-34})(2{,}998\times10^{8})}{4{,}58\times10^{-19}}=4{,}34\times10^{-7}\) m \(=434\) nm.`,
String.raw`Es la línea H\(_\gamma\) de la serie de Balmer, en el violeta.`],
'Las cuatro líneas visibles del hidrógeno (656, 486, 434 y 410 nm) terminan todas en n = 2.']}));

V.push(topicPage({id:'q1-periodicidad',pre:'qpe',unit:UNIT('q1-periodicidad'),...nav('q1-periodicidad'),ref:'caps. 7 (§7.8–7.9) y 8',
title:'Configuración electrónica y tabla periódica',
lead:String.raw`Mendeleiev ordenó los elementos por sus propiedades químicas sin saber por qué se repetían. La mecánica cuántica dio la respuesta: la tabla periódica es el mapa del llenado de orbitales, y las tendencias en tamaño, energía de ionización y electronegatividad se explican con una sola magnitud, la carga nuclear efectiva.`,
res:[String.raw`<b>Principio de exclusión de Pauli.</b> Dos electrones de un átomo no pueden tener los cuatro números cuánticos iguales: cada orbital admite dos electrones con espines opuestos.`,
String.raw`<b>Aufbau y regla de Hund.</b> Los orbitales se llenan en orden de energía creciente (regla \(n+\ell\): 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d …). En orbitales degenerados, los electrones se reparten con espines paralelos antes de aparearse.`,
String.raw`<b>Bloques.</b> La forma de la tabla refleja la capacidad de cada subcapa: 2 columnas del bloque s, 6 del p, 10 del d y 14 del f. Los elementos de un grupo tienen la misma configuración de valencia. Hay excepciones como Cr (3d\(^5\)4s\(^1\)) y Cu (3d\(^{10}\)4s\(^1\)).`,
String.raw`<b>Carga nuclear efectiva.</b> \(Z_{ef}=Z-\sigma\): los electrones internos apantallan al núcleo. Las reglas de Slater estiman \(\sigma\). \(Z_{ef}\) crece a lo largo de un periodo y casi no cambia al bajar en un grupo.`,
String.raw`<b>Radio atómico.</b> Disminuye a lo largo de un periodo (más \(Z_{ef}\), misma capa) y aumenta al bajar en un grupo (nueva capa, \(r\sim n^2a_0/Z_{ef}\)). Los cationes son menores y los aniones mayores que sus átomos.`,
String.raw`<b>Energía de ionización.</b> Energía para arrancar el electrón más externo en fase gaseosa. Sigue la tendencia opuesta al radio, con mínimos tras capas o subcapas llenas (B tras Be, O tras N por apareamiento).`,
String.raw`<b>Afinidad electrónica y electronegatividad.</b> La afinidad mide la energía liberada al captar un electrón; la electronegatividad (escala de Pauling) mide la tendencia de un átomo enlazado a atraer electrones. Máximo en el flúor (3,98).`],
see:String.raw`La exclusión de Pauli como propiedad de fermiones idénticos se trata en <a href="#fm-spin">Spin y principio de Pauli</a>.`,
lab:tabs([['tab','Tabla interactiva',lab2('qpe-cv',`${sel('qpe-p',[['c','color por categoría'],['en','electronegatividad'],['ie','energía de ionización'],['r','radio atómico'],['z','Z_ef (Slater)']])}`,'qpe-read',String.raw`Toca un elemento para ver su configuración, su carga nuclear efectiva (reglas de Slater, para el electrón ns/np más externo) y sus propiedades. El color sigue la propiedad elegida; en gris, datos no disponibles (gases nobles sin electronegatividad, lantánidos).`)],
 ['tr','Tendencias',lab2('qpe-tv',`${sel('qpe-q',[['ie','energía de ionización'],['r','radio atómico'],['en','electronegatividad'],['z','Z_ef (Slater)']])}${slider('qpe-zmax','hasta Z',18,86,1,54)}`,'qpe-tread',String.raw`La propiedad frente al número atómico. Los gases nobles (líneas verticales) cierran cada periodo: la periodicidad es la de las capas electrónicas.`)]]),
laws:[['Capacidad de una capa',String.raw`N_{\max}(n)=2\sum_{\ell=0}^{n-1}(2\ell+1)=2n^2`,'Pauli: dos electrones por orbital.'],
['Carga nuclear efectiva',String.raw`Z_{ef}=Z-\sigma`,'σ: constante de apantallamiento.'],
['Reglas de Slater (ns, np)',String.raw`\sigma=0{,}35\,N_{n}+0{,}85\,N_{n-1}+1{,}00\,N_{\le n-2}`,'N: electrones en el mismo grupo (sin contar el propio), en la capa n − 1 y más internas. En 1s se usa 0,30.'],
['Tamaño hidrogenoide',String.raw`\langle r\rangle\sim\frac{n^2a_0}{Z_{ef}}`,'Explica por qué el radio cae a lo largo del periodo.'],
['Energía de ionización',String.raw`\text{X}(g)\to\text{X}^+(g)+e^-,\qquad I_1>0`,'I₁ < I₂ < I₃ …; gran salto al tocar una capa interna.'],
['Electronegatividad de Mulliken',String.raw`\chi_M=\tfrac12(I_1+A)`,'Proporcional a la escala de Pauling.']],
ex:[String.raw`Usa las reglas de Slater para comparar la carga nuclear efectiva del electrón de valencia en Na (Z = 11) y en Cl (Z = 17). ¿Qué predice para sus radios?`,
[String.raw`Na: 1s\(^2\) 2s\(^2\)2p\(^6\) 3s\(^1\). \(\sigma=8(0{,}85)+2(1{,}00)=8{,}80\), así que \(Z_{ef}=2{,}20\).`,
String.raw`Cl: 1s\(^2\) 2s\(^2\)2p\(^6\) 3s\(^2\)3p\(^5\). Mismo grupo: \(6(0{,}35)=2{,}10\); \(n=2\): \(8(0{,}85)=6{,}80\); \(n=1\): \(2{,}00\). \(\sigma=10{,}90\), \(Z_{ef}=6{,}10\).`,
String.raw`Con \(r\propto n^2/Z_{ef}\) y \(n=3\) en ambos: \(r_{Cl}/r_{Na}\approx2{,}20/6{,}10=0{,}36\).`,
String.raw`Valores medidos: 99 pm y 186 pm, razón 0,53. La tendencia es correcta aunque el modelo exagera el efecto.`],
'Dentro de un periodo cada protón añadido solo es apantallado un 35 % por el electrón que llega con él.']}));

/* ================= UNIDAD VI ================= */
V.push(topicPage({id:'q1-enlace',pre:'qen',unit:UNIT('q1-enlace'),...nav('q1-enlace'),ref:'cap. 9',
title:'Enlace iónico y covalente',
lead:String.raw`Los átomos se unen porque así bajan su energía. En el enlace iónico, un metal cede electrones a un no metal y los iones se atraen con la fuerza de Coulomb; en el covalente, dos átomos comparten pares de electrones. Entre ambos extremos, la diferencia de electronegatividad decide cuán polar es el enlace.`,
res:[String.raw`<b>Símbolos de Lewis y regla del octeto.</b> Los elementos representativos tienden a rodearse de ocho electrones de valencia (dos el H). Hay excepciones: octeto incompleto (BF\(_3\)), electrones impares (NO) y octeto expandido en el periodo 3 o mayor (SF\(_6\)).`,
String.raw`<b>Energía reticular.</b> \(U\) es la energía necesaria para separar un mol de sólido iónico en iones gaseosos. Crece con las cargas y disminuye con la distancia, \(U\propto|z_+z_-|/r_0\): MgO (3890 kJ/mol) frente a NaCl (787 kJ/mol).`,
String.raw`<b>Ciclo de Born-Haber.</b> \(U\) no se mide directamente: se obtiene cerrando un ciclo de Hess con la sublimación del metal, su ionización, la disociación del no metal, su afinidad electrónica y la entalpía de formación del sólido.`,
String.raw`<b>Enlace covalente.</b> Un par compartido (enlace sencillo), dos (doble) o tres (triple). Al aumentar el orden de enlace, la longitud disminuye y la energía aumenta: C–C 154 pm, C=C 133 pm, C≡C 120 pm.`,
String.raw`<b>Polaridad.</b> Con \(\Delta\chi=|\chi_A-\chi_B|\): \(\Delta\chi<0{,}5\) covalente casi no polar, \(0{,}5\)–\(2\) covalente polar, \(>2\) predominantemente iónico. Pauling estimó el carácter iónico como \(1-e^{-\Delta\chi^2/4}\).`,
String.raw`<b>Carga formal y resonancia.</b> \(CF=V-N-\tfrac12E\) (valencia menos electrones no enlazantes menos la mitad de los enlazantes). La estructura más probable minimiza las cargas formales. Cuando ninguna estructura única basta (O\(_3\), CO\(_3^{2-}\), benceno), la real es un híbrido de resonancia.`,
String.raw`<b>Entalpías de enlace.</b> \(\Delta H^\circ\approx\sum BE(\text{rotos})-\sum BE(\text{formados})\): una estimación rápida, válida sobre todo en fase gaseosa.`],
lab:tabs([['bh','Ciclo de Born-Haber',lab2('qen-cv',`${sel('qen-s',[['NaCl','NaCl'],['KCl','KCl'],['LiF','LiF'],['NaBr','NaBr'],['MgO','MgO'],['CaO','CaO']])}`,'qen-read',String.raw`Diagrama de energía del ciclo, partiendo de los elementos en su estado estándar. Las flechas hacia arriba cuestan energía; las hacia abajo la liberan. La flecha morada final es la energía reticular, que cierra el ciclo.`)],
 ['bl','Energía reticular',lab2('qen-lv',`${slider('qen-z','|z₊ z₋|',1,4,1,1)}${slider('qen-r0','r₀ (pm)',150,400,1,282)}${slider('qen-n','exponente de Born n',5,12,0.5,8)}`,'qen-lread',String.raw`Energía por par de iones en una red tipo NaCl (constante de Madelung 1,748): atracción de Coulomb (azul), repulsión de Born (naranja) y su suma (morado). El mínimo está, por construcción, en \(r_0\); su profundidad es la energía reticular de Born-Landé.`)],
 ['pol','Polaridad del enlace',lab2('qen-pv',`<input class="qu-in" id="qen-a" value="H" style="max-width:90px" spellcheck="false"> <input class="qu-in" id="qen-b" value="Cl" style="max-width:90px" spellcheck="false">`,'qen-pread',String.raw`Escribe dos símbolos. La barra coloca la diferencia de electronegatividad en el continuo que va del enlace covalente puro al iónico, con el carácter iónico estimado por Pauling.`)]]),
laws:[['Energía de Coulomb',String.raw`E=\frac{z_+z_-e^2}{4\pi\varepsilon_0 r}`,'Atracción entre un par de iones; negativa para cargas opuestas.'],
['Born-Landé',String.raw`U=\frac{N_AMz_+|z_-|e^2}{4\pi\varepsilon_0r_0}\Big(1-\frac1n\Big)`,'M: constante de Madelung (1,748 para NaCl); n: exponente de Born.'],
['Ciclo de Born-Haber',String.raw`\Delta H^\circ_f=\Delta H_{\text{sub}}+I+\tfrac12D+A_e-U`,'Ley de Hess aplicada a la formación del sólido iónico (afinidad con su signo de energía).'],
['Carga formal',String.raw`CF=V-N-\tfrac12E`,'V: electrones de valencia; N: no enlazantes; E: enlazantes.'],
['Carácter iónico (Pauling)',String.raw`f_{\text{iónico}}=1-e^{-(\Delta\chi)^2/4}`,'Estimación empírica a partir de la electronegatividad.'],
['Entalpía de enlace',String.raw`\Delta H^\circ\approx\sum BE_{\text{rotos}}-\sum BE_{\text{formados}}`,'Energías medias de enlace en fase gaseosa.']],
ex:[String.raw`Calcula la energía reticular del NaCl con el ciclo de Born-Haber. Datos (kJ/mol): sublimación del Na 108; \(I_1\)(Na) 496; enlace Cl–Cl 242,8; afinidad electrónica del Cl \(-349\); \(\Delta H^\circ_f\)(NaCl) \(-411\).`,
[String.raw`Pasos hacia los iones gaseosos: Na(s)→Na(g) \(+108\); Na(g)→Na\(^+\)(g) \(+496\); ½Cl\(_2\)→Cl(g) \(+121{,}4\); Cl(g)+e\(^-\)→Cl\(^-\)(g) \(-349\).`,
String.raw`Suma: \(\Delta H_{\text{iones}}=108+496+121{,}4-349=+376{,}4\) kJ/mol.`,
String.raw`Ciclo: \(\Delta H^\circ_f=\Delta H_{\text{iones}}-U\Rightarrow U=376{,}4-(-411)=787\) kJ/mol.`],
'Formar los iones gaseosos cuesta energía; lo que hace estable al NaCl es la enorme energía liberada al ordenarse la red.']}));

V.push(topicPage({id:'q1-geometria',pre:'qge',unit:UNIT('q1-geometria'),...nav('q1-geometria'),ref:'cap. 10',
title:'Geometría molecular y orbitales moleculares',
lead:String.raw`La forma de una molécula decide su polaridad, su olor, su reactividad y si una enzima la reconoce. La teoría de repulsión de pares (RPECV) predice esa forma contando pares de electrones; la hibridación la describe con orbitales atómicos, y la teoría de orbitales moleculares explica lo que las estructuras de Lewis no pueden, como el paramagnetismo del O\(_2\).`,
res:[String.raw`<b>RPECV.</b> Los dominios electrónicos (enlaces, sencillos o múltiples, y pares libres) alrededor del átomo central se alejan al máximo: 2 lineal, 3 trigonal plana, 4 tetraédrica, 5 bipiramidal trigonal, 6 octaédrica.`,
String.raw`<b>Forma molecular.</b> Se nombra según la posición de los átomos, no de los pares libres. Notación AX\(_m\)E\(_n\): NH\(_3\) es AX\(_3\)E (piramidal), H\(_2\)O es AX\(_2\)E\(_2\) (angular).`,
String.raw`<b>Pares libres.</b> Ocupan más espacio que los enlazantes y cierran los ángulos: 109,5° (CH\(_4\)), 107,3° (NH\(_3\)), 104,5° (H\(_2\)O). En la bipirámide trigonal van a posiciones ecuatoriales.`,
String.raw`<b>Momento dipolar.</b> \(\vec\mu=\sum_i q_i\vec r_i\), en debye (1 D \(=3{,}336\times10^{-30}\) C·m). Una molécula con enlaces polares puede ser apolar si los dipolos se cancelan por simetría (CO\(_2\), CCl\(_4\)).`,
String.raw`<b>Hibridación.</b> Combinaciones lineales de orbitales atómicos del átomo central que apuntan hacia los dominios: sp (180°), sp\(^2\) (120°), sp\(^3\) (109,5°), sp\(^3\)d, sp\(^3\)d\(^2\). Los enlaces dobles y triples añaden enlaces \(\pi\) con orbitales p sin hibridar.`,
String.raw`<b>Orbitales moleculares.</b> Combinando orbitales atómicos se obtienen orbitales enlazantes (energía menor) y antienlazantes (mayor). Orden de enlace \(=\tfrac12(n_{\text{enl}}-n_{\text{antienl}})\); si hay electrones desapareados, la molécula es paramagnética.`,
String.raw`<b>Diatómicas del periodo 2.</b> Hasta N\(_2\) el \(\pi_{2p}\) queda por debajo del \(\sigma_{2p}\) por la mezcla s-p; en O\(_2\) y F\(_2\) el orden se invierte. El O\(_2\) tiene dos electrones desapareados en \(\pi^*_{2p}\).`],
lab:tabs([['vs','RPECV en 3D',lab2('qge-cv',`${slider('qge-x','átomos enlazados (X)',1,6,1,4)}${slider('qge-e','pares libres (E)',0,3,1,0)}${chk('qge-dom','mostrar dominios',true)}`,'qge-read',String.raw`Arrastra la molécula para girarla. Esferas moradas: átomos enlazados; lóbulos amarillos: pares libres. La lectura da la geometría de los dominios, la forma molecular y un ejemplo real.`)],
 ['om','Orbitales moleculares',lab2('qge-mv',`${sel('qge-mol',[['2','H₂'],['4','He₂'],['6','Li₂'],['8','Be₂'],['10','B₂'],['12','C₂'],['14','N₂'],['16','O₂'],['18','F₂'],['20','Ne₂']],'16')}${slider('qge-q','carga del ion',-2,2,1,0)}`,'qge-mread',String.raw`Diagrama de orbitales moleculares con su llenado (Aufbau, Pauli, Hund). Para Z ≤ 7 se usa el orden con mezcla s-p (π₂ₚ bajo σ₂ₚ). Cambia la carga para ver O₂⁺, O₂⁻ o N₂⁺.`)]]),
laws:[['Número estérico',String.raw`SN=X+E`,'Átomos enlazados más pares libres del átomo central.'],
['Momento dipolar',String.raw`\vec\mu=\sum_i q_i\vec r_i,\qquad 1\ \text{D}=3{,}336\times10^{-30}\ \text{C·m}`,'Suma vectorial de los dipolos de enlace.'],
['Híbridos sp³',String.raw`\psi=\tfrac12\big(s\pm p_x\pm p_y\pm p_z\big)`,'Cuatro orbitales equivalentes hacia los vértices de un tetraedro.'],
['Ángulo tetraédrico',String.raw`\theta=\arccos\!\big(-\tfrac13\big)=109{,}47^\circ`,'Ángulo entre híbridos sp³.'],
['CLOA (H₂⁺)',String.raw`\psi_\pm=\frac{\phi_A\pm\phi_B}{\sqrt{2(1\pm S)}}`,'Combinación enlazante (+) y antienlazante (−); S: solapamiento.'],
['Orden de enlace',String.raw`OE=\tfrac12\big(n_{\text{enl}}-n_{\text{antienl}}\big)`,'OE = 0: la molécula no es estable.']],
ex:[String.raw`Escribe la configuración de orbitales moleculares del O\(_2\) y del O\(_2^+\). Calcula sus órdenes de enlace y predice cuál tiene el enlace más corto y si son paramagnéticos.`,
[String.raw`O\(_2\) (16 e\(^-\), 12 de valencia): \((\sigma_{2s})^2(\sigma^*_{2s})^2(\sigma_{2p})^2(\pi_{2p})^4(\pi^*_{2p})^2\).`,
String.raw`Enlazantes de valencia: 8; antienlazantes: 4. \(OE=\tfrac12(8-4)=2\). Los dos \(\pi^*\) están desapareados (Hund): paramagnética.`,
String.raw`O\(_2^+\): se quita un electrón \(\pi^*\). \(OE=\tfrac12(8-3)=2{,}5\), con un electrón desapareado: también paramagnética.`,
String.raw`Mayor orden, enlace más corto y fuerte: O\(_2^+\) (112 pm) frente a O\(_2\) (121 pm).`],
'La estructura de Lewis O=O no puede explicar que el oxígeno líquido quede atrapado entre los polos de un imán.']}));

/* ================= UNIDAD VII ================= */
V.push(topicPage({id:'q1-estados',pre:'qet',unit:UNIT('q1-estados'),...nav('q1-estados'),ref:'cap. 11',
title:'Fuerzas intermoleculares, líquidos y sólidos',
lead:String.raw`Las fuerzas entre moléculas son entre diez y cien veces más débiles que los enlaces, pero deciden si una sustancia es gas, líquido o sólido a temperatura ambiente. El agua hierve a 100 °C y el metano, de masa parecida, a −162 °C: la diferencia es el puente de hidrógeno.`,
res:[String.raw`<b>Fuerzas intermoleculares.</b> Ion-dipolo, dipolo-dipolo, dipolo inducido y dispersión de London. Las de London existen siempre y crecen con la polarizabilidad (más electrones, moléculas más grandes y alargadas).`,
String.raw`<b>Puente de hidrógeno.</b> Interacción especialmente fuerte entre un H unido a N, O o F y un par libre de otro N, O o F. Explica el alto punto de ebullición del agua y la menor densidad del hielo.`,
String.raw`<b>Presión de vapor.</b> En equilibrio dinámico líquido-vapor, la presión del vapor depende solo de \(T\). Clausius-Clapeyron: \(\ln P=-\Delta H_{\text{vap}}/RT+C\). El punto de ebullición es la \(T\) a la que \(P_{\text{vap}}=P_{\text{ext}}\).`,
String.raw`<b>Punto crítico.</b> Por encima de \(T_c\) y \(P_c\) no se distinguen líquido y gas: fluido supercrítico (el CO\(_2\) supercrítico descafeína el café).`,
String.raw`<b>Diagramas de fase.</b> Curvas de coexistencia sólido-líquido, líquido-vapor y sólido-vapor que se cruzan en el punto triple. La pendiente de la curva de fusión del agua es negativa: el hielo funde al presionarlo.`,
String.raw`<b>Sólidos cristalinos.</b> Celdas unitarias cúbicas simple, centrada en el cuerpo y centrada en las caras, con 1, 2 y 4 átomos por celda y fracciones de empaquetamiento 52 %, 68 % y 74 %. La difracción de rayos X mide las distancias: \(2d\sin\theta=n\lambda\).`],
see:String.raw`La ecuación de Clapeyron \(dP/dT=\Delta H/T\Delta V\) se deduce en <a href="#tme-fases">Equilibrio de fases</a> (Termodinámica y mecánica estadística).`,
lab:tabs([['ph','Diagrama de fases',lab2('qet-cv',`${sel('qet-s',[['w','agua'],['c','dióxido de carbono']])}${slider('qet-T','T (°C)',-100,420,1,25)}${slider('qet-P','log₁₀ P (atm)',-4,3,0.01,0)}`,'qet-read',String.raw`Diagrama P–T en escala logarítmica de presión (esquemático, con los puntos triple y crítico reales). Mueve el punto o los deslizadores: la lectura indica la fase estable. Observa que el CO₂ no puede ser líquido a 1 atm: el hielo seco sublima.`)],
 ['vp','Presión de vapor',lab2('qet-vv',`${chk('qet-l0','éter dietílico',true)} ${chk('qet-l1','metanol',false)} ${chk('qet-l2','etanol',true)} ${chk('qet-l3','benceno',false)} ${chk('qet-l4','agua',true)}${slider('qet-pe','P externa (mmHg)',100,1500,5,760)}`,'qet-vread',String.raw`Curvas de Clausius-Clapeyron a partir de \(\Delta H_{\text{vap}}\) y del punto de ebullición normal. La línea horizontal es la presión externa: donde la corta cada curva está su punto de ebullición. Baja la presión para simular una montaña alta.`)],
 ['cel','Celdas cúbicas',lab2('qet-uv',`${seg('qet-c','c',[['fcc','centrada en las caras'],['bcc','centrada en el cuerpo'],['sc','simple']])}${slider('qet-r','radio atómico (pm)',100,250,1,144)}${slider('qet-M','masa molar (g/mol)',5,250,0.01,196.97)}`,'qet-uread',String.raw`Arrastra para girar la celda (las esferas se dibujan a un tercio de su tamaño para ver el interior). A partir del radio y del tipo de celda se calcula la arista, la fracción de empaquetamiento y la densidad. El oro (fcc, r = 144 pm, 196,97 g/mol) debe dar unos 19,3 g/cm³.`)]]),
laws:[['Clausius-Clapeyron',String.raw`\ln\frac{P_2}{P_1}=\frac{\Delta H_{\text{vap}}}{R}\Big(\frac{1}{T_1}-\frac{1}{T_2}\Big)`,String.raw`Supone \(\Delta H\) constante, vapor ideal y \(V_{\text{líq}}\ll V_{\text{gas}}\).`],
['Clapeyron',String.raw`\frac{dP}{dT}=\frac{\Delta H}{T\,\Delta V}`,'Pendiente de cualquier curva de coexistencia.'],
['Átomos por celda',String.raw`N_{sc}=1,\quad N_{bcc}=2,\quad N_{fcc}=4`,'Vértices cuentan 1/8, caras 1/2, centro 1.'],
['Arista y radio',String.raw`a_{sc}=2r,\quad a_{bcc}=\frac{4r}{\sqrt3},\quad a_{fcc}=2\sqrt2\,r`,'Los átomos se tocan a lo largo de la arista, la diagonal del cubo o la de una cara.'],
['Densidad del cristal',String.raw`\rho=\frac{N\,\mathcal M}{N_A\,a^3}`,'N: átomos por celda.'],
['Ley de Bragg',String.raw`2d\sin\theta=n\lambda`,'Interferencia constructiva de rayos X en planos separados d.']],
ex:[String.raw`La presión de vapor del éter dietílico es 401 mmHg a 18 °C y su \(\Delta H_{\text{vap}}=26{,}0\) kJ/mol. ¿Cuál es a 32 °C?`,
[String.raw`\(T_1=291{,}15\) K, \(T_2=305{,}15\) K.`,
String.raw`\(\ln\dfrac{P_2}{401}=\dfrac{26\,000}{8{,}314}\Big(\dfrac{1}{291{,}15}-\dfrac{1}{305{,}15}\Big)=3127\times1{,}576\times10^{-4}=0{,}493\).`,
String.raw`\(P_2=401\,e^{0{,}493}=401\times1{,}637=656\) mmHg.`],
'Un aumento de solo 14 °C eleva la presión de vapor un 64 %: la dependencia es exponencial.']}));

V.push(topicPage({id:'q1-coligativas',pre:'qco',unit:UNIT('q1-coligativas'),...nav('q1-coligativas'),ref:'cap. 12',
title:'Propiedades de las disoluciones',
lead:String.raw`Disolver sal en agua baja su punto de congelación; por eso se sala el hielo en las carreteras. Este efecto, y otros tres parecidos, no dependen de qué soluto se disuelve sino de cuántas partículas hay: son las propiedades coligativas. Su origen es entrópico y se deduce del potencial químico.`,
res:[String.raw`<b>Unidades de concentración.</b> Porcentaje en masa, fracción molar \(x_i=n_i/n\), molaridad \(M\) (mol/L de disolución) y molalidad \(m\) (mol/kg de disolvente). La molalidad no depende de la temperatura.`,
String.raw`<b>Solubilidad.</b> «Lo semejante disuelve a lo semejante». La solubilidad de los gases disminuye al subir \(T\) y crece con la presión según la ley de Henry: \(c=kP\) (por eso burbujea una bebida al abrirla).`,
String.raw`<b>Ley de Raoult.</b> En una disolución ideal, la presión de vapor de cada componente es \(P_i=x_iP_i^\circ\). Con dos componentes volátiles, el vapor se enriquece en el más volátil: base de la destilación fraccionada.`,
String.raw`<b>Descenso de la presión de vapor.</b> Con un soluto no volátil, \(\Delta P=x_2P_1^\circ\). Es la raíz de los otros efectos coligativos.`,
String.raw`<b>Ebullición y congelación.</b> \(\Delta T_b=K_bm\) y \(\Delta T_f=K_fm\). Para el agua, \(K_b=0{,}52\) y \(K_f=1{,}86\) °C·kg/mol. Las constantes dependen solo del disolvente.`,
String.raw`<b>Presión osmótica.</b> \(\pi=MRT\): la presión que hay que aplicar para detener el paso de disolvente a través de una membrana semipermeable. Es tan sensible que sirve para medir masas molares de proteínas.`,
String.raw`<b>Electrolitos.</b> El factor de van't Hoff \(i\) cuenta partículas por fórmula (ideal: 2 para NaCl, 3 para CaCl\(_2\)); en la práctica es algo menor por la formación de pares iónicos.`],
see:String.raw`La deducción desde el potencial químico \(\mu=\mu^\circ+RT\ln x\) conecta con <a href="#tme-fases">Equilibrio de fases</a>.`,
lab:tabs([['ra','Ley de Raoult',lab2('qco-cv',`${slider('qco-x','x (benceno) en el líquido',0,1,0.01,0.5)}${chk('qco-dev','desviación positiva (no ideal)',false)}`,'qco-read',String.raw`Mezcla benceno-tolueno a 25 °C (\(P^\circ\) = 95,1 y 28,4 mmHg). Líneas discontinuas: presiones parciales; morada: presión total. El punto naranja da la composición del vapor en equilibrio, más rica en benceno. Activa la desviación para ver una mezcla no ideal.`)],
 ['cg','Propiedades coligativas',lab2('qco-gv',`${sel('qco-sv',[['w','agua'],['bz','benceno'],['aa','ácido acético'],['ch','ciclohexano']])}${slider('qco-m','molalidad m (mol/kg)',0,5,0.01,1)}${slider('qco-i','factor de van’t Hoff i',1,3,0.05,1)}`,'qco-gread',String.raw`Termómetro de la izquierda: el disolvente puro; de la derecha: la disolución. El intervalo de temperaturas en que es líquida se ensancha por ambos lados. La lectura incluye la presión osmótica a 25 °C (con \(M\approx m\), válido en disoluciones acuosas diluidas).`)]]),
laws:[['Ley de Raoult',String.raw`P_i=x_iP_i^\circ`,'Disolución ideal: interacciones A–B iguales a A–A y B–B.'],
['Ley de Henry',String.raw`c=kP`,'Solubilidad de un gas proporcional a su presión parcial.'],
['Ebullición y congelación',String.raw`\Delta T_b=iK_bm,\qquad \Delta T_f=iK_fm`,'m: molalidad; i: factor de van’t Hoff.'],
['Constante crioscópica',String.raw`K_f=\frac{R\,T_f^{\,2}\,\mathcal M_{\text{disolv}}}{\Delta H_{\text{fus}}}`,'Para el agua: 8,314(273,15)²(0,018)/6010 = 1,86 K·kg/mol.'],
['Presión osmótica',String.raw`\pi=iMRT`,'Análoga a la ecuación del gas ideal (van’t Hoff).'],
['Composición del vapor',String.raw`y_A=\frac{x_AP_A^\circ}{x_AP_A^\circ+x_BP_B^\circ}`,'Ley de Dalton aplicada al vapor de Raoult.']],
ex:[String.raw`Se disuelven 651 g de etilenglicol (C\(_2\)H\(_6\)O\(_2\), 62,07 g/mol) en 2505 g de agua. Calcula los puntos de congelación y de ebullición de la disolución.`,
[String.raw`\(n=651/62{,}07=10{,}49\) mol; \(m=10{,}49/2{,}505=4{,}19\) mol/kg.`,
String.raw`\(\Delta T_f=1{,}86\times4{,}19=7{,}79\ ^\circ\)C \(\Rightarrow T_f=-7{,}79\ ^\circ\)C.`,
String.raw`\(\Delta T_b=0{,}52\times4{,}19=2{,}18\ ^\circ\)C \(\Rightarrow T_b=102{,}18\ ^\circ\)C.`],
'El mismo anticongelante protege el radiador en invierno y evita que hierva en verano.']}));

/* inserción de las vistas antes de la página de ejercicios */
{const anchor=document.querySelector('.view[data-view="ejercicios"]');const tmp=document.createElement('div');tmp.innerHTML=V.join('\n');
 [...tmp.children].forEach(n=>anchor.parentNode.insertBefore(n,anchor));}

/* ================= LABORATORIOS ================= */
const LABS={};
const fmtF=c=>Object.keys(c).map(e=>e+(c[e]>1?sub(c[e]):'')).join('');

/* ---------- I · mol ---------- */
LABS['q1-mol']=function(sec){
  const cv=$('#qmo-cv',sec),rd=$('#qmo-read',sec),inp=$('#qmo-f',sec),ev=$('#qmo-ev',sec),erd=$('#qmo-eread',sec);
  const gm=sl(sec,'qmo-m',v=>nf(v,1),()=>draw()),gc=sl(sec,'qmo-pc',v=>nf(v,1),()=>draw()),gh=sl(sec,'qmo-ph',v=>nf(v,2),()=>draw());
  inp.addEventListener('input',()=>draw());
  const COLS=[K.q,K.a,K.b,K.r,K.f,K.d,K.t,K.w];
  function drawM(){if(!vis(cv))return;const {ctx,w,h}=fit(cv,.62,380,250);
    let c;try{c=parseFormula(inp.value);}catch(e){label(ctx,e.message,w/2,h/2,K.w,'center');rd.innerHTML=rowT(e.message);return;}
    const M=molar(c),els=Object.keys(c);
    const P=axes(ctx,{l:48,t:22,w:w-64,h:h-60,xr:[0,els.length],yr:[0,100],xt:[],yl:'% en masa'});
    const bw=Math.min(70,P.o.w/els.length*.6);
    els.forEach((e,i)=>{const pc=100*c[e]*EL[SYM[e]][2]/M,x=P.X(i+.5),y=P.Y(pc);
      rrect(ctx,x-bw/2,y,bw,P.Y(0)-y,6,COLS[i%COLS.length]+'cc',null);
      label(ctx,e,x,P.Y(0)+12,K.ink,'center','middle','700 13px Inter, sans-serif');label(ctx,nf(pc,1)+' %',x,y-10,K.ink,'center');});
    const m=gm(),n=m/M,atoms=Object.values(c).reduce((s,v)=>s+v,0);
    rd.innerHTML=`<div style="font-weight:600;margin-bottom:6px">${inp.value.replace(/\d+/g,'<sub>$&</sub>').replace(/^<sub>(\d+)<\/sub>/,'$1')}</div>`+row('masa molar 𝓜',nf(M,2)+' g/mol')+
      els.map(e=>row(`${e}: ${c[e]} × ${nf(EL[SYM[e]][2],3)}`,nf(c[e]*EL[SYM[e]][2],2)+' g/mol')).join('')+sep+
      row('masa',nf(m,1)+' g')+row('n = m/𝓜',sci(n,4)+' mol')+row('fórmulas unidad N = nN<sub>A</sub>',sci(n*NA,4))+row('átomos totales',sci(n*NA*atoms,4));}
  function drawE(){if(!vis(ev))return;const {ctx,w,h}=fit(ev,.62,380,250);
    const pc=gc(),ph=gh(),po=100-pc-ph;
    if(po<0){label(ctx,'C + H no puede superar el 100 %',w/2,h/2,K.w,'center');erd.innerHTML=rowT('Reduce los porcentajes.');return;}
    const E=[['C',pc,12.01],['H',ph,1.008],['O',po,16.00]].filter(e=>e[1]>0.05);
    const mol=E.map(e=>e[1]/e[2]),mn=Math.min(...mol),rat=mol.map(m=>m/mn);
    let k=1;for(let t=1;t<=8;t++){if(rat.every(r=>Math.abs(r*t-Math.round(r*t))<0.1)){k=t;break;}if(t===8)k=0;}
    const kk=k||1,top=Math.max(4,Math.ceil(Math.max(...rat)*kk)+1);
    const P=axes(ctx,{l:44,t:22,w:w-60,h:h-60,xr:[0,E.length],yr:[0,top],xt:[],yl:'moles relativos × k'});
    for(let j=1;j<=top;j++)line(ctx,P.o.l,P.Y(j),P.o.l+P.o.w,P.Y(j),K.ax,1,[4,4]);
    const bw=Math.min(70,P.o.w/E.length*.55);
    E.forEach((e,i)=>{const v=rat[i]*kk,x=P.X(i+.5),y=P.Y(v);rrect(ctx,x-bw/2,y,bw,P.Y(0)-y,6,[K.ink,K.a,K.w][['C','H','O'].indexOf(e[0])]+'aa',null);
      label(ctx,e[0],x,P.Y(0)+12,K.ink,'center','middle','700 13px Inter, sans-serif');label(ctx,nf(v,2),x,y-10,K.ink,'center');});
    const f=E.map((e,i)=>e[0]+(Math.round(rat[i]*kk)>1?Math.round(rat[i]*kk):'')).join('');
    erd.innerHTML=row('% O (resto)',nf(po,1)+' %')+sep+E.map((e,i)=>row(`n(${e[0]}) en 100 g`,nf(mol[i],3)+' mol → ÷ menor = '+nf(rat[i],3))).join('')+sep+
      (k?row('factor k',k)+row('fórmula empírica',sub(f))+row('𝓜 empírica',nf(molar(f),2)+' g/mol'):rowT('No aparece una proporción entera con k ≤ 8: revisa los datos (los análisis reales tienen error de ±0,3 %).'));}
  function draw(){drawM();drawE();}
  return {draw};};

/* ---------- I · estequiometría ---------- */
const RXS=[
 [[['H2',2],['O2',1]],[['H2O',2]]],
 [[['N2',1],['H2',3]],[['NH3',2]]],
 [[['CH4',1],['O2',2]],[['CO2',1],['H2O',2]]],
 [[['NH3',4],['O2',5]],[['NO',4],['H2O',6]]],
 [[['Al',2],['Cl2',3]],[['AlCl3',2]]],
 [[['Fe2O3',1],['CO',3]],[['Fe',2],['CO2',3]]],
 [[['C3H8',1],['O2',5]],[['CO2',3],['H2O',4]]]];
LABS['q1-estequiometria']=function(sec){
  const cv=$('#qes-cv',sec),rd=$('#qes-read',sec),rs=$('#qes-r',sec);
  const ga=sl(sec,'qes-ma',v=>nf(v,1),()=>draw()),gb=sl(sec,'qes-mb',v=>nf(v,1),()=>draw()),gy=sl(sec,'qes-y',v=>v+' %',()=>draw());
  rs.addEventListener('change',()=>draw());
  function draw(){if(!vis(cv))return;const {ctx,w,h}=fit(cv,.62,380,260);
    const [re,pr]=RXS[+rs.value];const sp=[...re.map(s=>[...s,-1]),...pr.map(s=>[...s,1])];
    const n0=[ga()/molar(re[0][0]),gb()/molar(re[1][0])];
    const xis=n0.map((n,i)=>n/re[i][1]),xi=Math.min(...xis),lim=xis[0]<=xis[1]?0:1;
    const ini=sp.map((s,i)=>i<2?n0[i]:0),fin=sp.map((s,i)=>i<2?n0[i]-s[1]*xi:s[1]*xi);
    const top=Math.max(...ini,...fin)*1.15||1;
    const P=axes(ctx,{l:52,t:24,w:w-68,h:h-66,xr:[0,sp.length],yr:[0,top],xt:[],yl:'n (mol)'});
    const bw=Math.min(28,P.o.w/sp.length*.3);
    sp.forEach((s,i)=>{const x=P.X(i+.5),col=i<2?K.a:K.r;
      const y0=P.Y(ini[i]),y1=P.Y(fin[i]);
      if(ini[i]>0)rrect(ctx,x-bw-2,y0,bw,P.Y(0)-y0,4,col+'44',i===lim?K.w:null,2.5);
      rrect(ctx,x+2,y1,bw,P.Y(0)-y1,4,col+'dd',null);
      label(ctx,subT(s[0]),x,P.Y(0)+12,K.ink,'center','middle','700 12px Inter, sans-serif');
      if(i===1&&sp.length>2)line(ctx,P.X(2),P.o.t,P.X(2),P.Y(0),K.ax,1.5,[5,4]);});
    label(ctx,'reactivos',P.X(1),P.o.t+6,K.a,'center');label(ctx,'productos',P.X(2+(sp.length-2)/2),P.o.t+6,K.r,'center');
    const Y=gy()/100,p0=pr[0],mt=p0[1]*xi*molar(p0[0]),ex=1-lim,mex=(n0[ex]-re[ex][1]*xi)*molar(re[ex][0]);
    const ratio=re[1][1]*molar(re[1][0])/(re[0][1]*molar(re[0][0]));
    rd.innerHTML=re.map((s,i)=>row(`n⁰(${sub(s[0])}) = m/𝓜`,nf(n0[i],3)+' mol → n⁰/ν = '+nf(xis[i],3))).join('')+sep+
      row('reactivo limitante',`<span class="qu-no">${sub(re[lim][0])}</span>`)+row('avance ξ<sub>máx</sub>',nf(xi,3)+' mol')+
      row(`sobra de ${sub(re[ex][0])}`,nf(mex,2)+' g')+sep+
      pr.map(s=>row(`${sub(s[0])} teórico`,nf(s[1]*xi*molar(s[0]),2)+' g')).join('')+row(`${sub(p0[0])} real (${gy()} %)`,nf(mt*Y,2)+' g')+
      rowT(`Proporción estequiométrica: m(${sub(re[1][0])})/m(${sub(re[0][0])}) = ${nf(ratio,3)}`);}
  return {draw};};

/* ---------- II · disoluciones ---------- */
const IND={f:[8.2,10,'#ffffff','#e64980','fenolftaleína'],m:[4.4,6.2,'#e03131','#f2c94c','rojo de metilo'],b:[6.0,7.6,'#f2c94c','#1c7ed6','azul de bromotimol']};
function indColor(k,pH){const [a,b,c1,c2]=IND[k];if(k==='b'){const t=(pH-a)/(b-a);return t<0.5?mix(c1,'#40c057',t*2):mix('#40c057',c2,(t-0.5)*2);}return mix(c1,c2,(pH-a)/(b-a));}
function pHsf(na,nb,Vt){const d=(na-nb)/Vt,Hp=d/2+Math.sqrt(d*d/4+1e-14);return -Math.log10(Hp);}
function flask(ctx,x,y,wd,ht,fill,lev){/* matraz Erlenmeyer: base en (x,y), ancho wd, alto ht; lev = fracción llena */
  const neck=wd*.22,yN=y-ht*.62;ctx.save();ctx.beginPath();ctx.moveTo(x-neck/2,y-ht);ctx.lineTo(x-neck/2,yN);ctx.lineTo(x-wd/2,y);ctx.lineTo(x+wd/2,y);ctx.lineTo(x+neck/2,yN);ctx.lineTo(x+neck/2,y-ht);
  ctx.save();ctx.clip();const yl=y-ht*.62*lev;ctx.fillStyle=fill;ctx.fillRect(x-wd,yl,wd*2,y-yl);ctx.restore();
  ctx.strokeStyle=K.ink;ctx.lineWidth=2;ctx.stroke();ctx.restore();}
LABS['q1-disolucion']=function(sec){
  const cv=$('#qdi-cv',sec),rd=$('#qdi-read',sec),dv=$('#qdi-dv',sec),drd=$('#qdi-dread',sec),ind=$('#qdi-ind',sec);
  const gca=sl(sec,'qdi-ca',v=>nf(v,3),()=>draw()),gva=sl(sec,'qdi-va',v=>nf(v,1),()=>draw()),gcb=sl(sec,'qdi-cb',v=>nf(v,3),()=>draw()),gvb=sl(sec,'qdi-vb',v=>nf(v,2),()=>draw());
  const gm1=sl(sec,'qdi-m1',v=>nf(v,2),()=>draw()),gv1=sl(sec,'qdi-v1',v=>v,()=>draw()),gv2=sl(sec,'qdi-v2',v=>v,()=>draw());
  ind.addEventListener('change',()=>draw());
  function drawT(){if(!vis(cv))return;const {ctx,w,h}=fit(cv,.62,400,280);
    const ca=gca(),va=gva(),cb=gcb(),vb=gvb(),na=ca*va/1000,nb=cb*vb/1000,veq=1000*na/cb,k=ind.value;
    const pH=pHsf(na,nb,(va+vb)/1000);
    /* matraz y bureta */
    const fx=w*.16,fy=h-26,fw=Math.min(110,w*.22);
    line(ctx,fx,24,fx,fy-110,K.ax,8);rrect(ctx,fx-7,20,14,Math.max(4,(fy-140)*(1-vb/60)),3,'#a5d8ff',K.ink,1);
    flask(ctx,fx,fy,fw,120,indColor(k,pH),Math.min(1,(va+vb)/110+.15));
    label(ctx,'pH '+nf(pH,2),fx,fy+12,K.ink,'center');
    const P=axes(ctx,{l:w*.36,t:20,w:w*.62-14,h:h-56,xr:[0,60],yr:[0,14],xl:'V NaOH (mL)',yl:'pH'});
    const [a,b]=IND[k];ctx.save();clipBox(ctx,P.o);ctx.fillStyle=indColor(k,(a+b)/2).replace('rgb','rgba').replace(')',',.18)');ctx.fillRect(P.o.l,P.Y(b),P.o.w,P.Y(a)-P.Y(b));ctx.restore();ctx.restore();
    curve(ctx,P,v=>pHsf(na,cb*v/1000,(va+v)/1000),0,60,K.ax,2,[5,4],600);
    curve(ctx,P,v=>pHsf(na,cb*v/1000,(va+v)/1000),0,vb,K.q,3,null,400);
    if(veq<=60){line(ctx,P.X(veq),P.o.t,P.X(veq),P.Y(0),K.b,1.4,[3,3]);label(ctx,'equivalencia',P.X(veq)+4,P.o.t+10,K.b);}
    dot(ctx,P.X(vb),P.Y(pH),6,K.q,'#fff');
    const st=Math.abs(vb-veq)<0.05?'en el punto de equivalencia':vb<veq?'antes de la equivalencia (exceso de HCl)':'después de la equivalencia (exceso de NaOH)';
    rd.innerHTML=row('n(HCl)',sci(na,3)+' mol')+row('n(NaOH) añadido',sci(nb,3)+' mol')+row('V de equivalencia',nf(veq,2)+' mL')+sep+
      row('pH',nf(pH,2))+row('indicador',IND[k][4]+(pH<a?' (forma ácida)':pH>b?' (forma básica)':' (en viraje)'))+rowT(st);}
  function drawD(){if(!vis(dv))return;const {ctx,w,h}=fit(dv,.5,320,220);
    const m1=gm1(),v1=gv1(),v2=Math.max(gv2(),v1),m2=m1*v1/v2;
    const base='#7e22ce',c=t=>mix('#ffffff',base,Math.min(1,t/5)*.9+.05);
    flask(ctx,w*.25,h-30,Math.min(140,w*.3),h*.75,c(m1),.7);flask(ctx,w*.72,h-30,Math.min(140,w*.3),h*.75,c(m2),Math.min(1,.15+.85*v2/1000));
    arrow(ctx,w*.4,h*.45,w*.56,h*.45,K.ink,2.5);label(ctx,v1+' mL',w*.48,h*.45-14,K.ink,'center');
    label(ctx,nf(m1,2)+' M',w*.25,h-14,K.ink,'center');label(ctx,nf(m2,3)+' M',w*.72,h-14,K.ink,'center');
    drd.innerHTML=row('moles en la alícuota',sci(m1*v1/1000,3)+' mol')+row('M₂ = M₁V₁/V₂',nf(m2,4)+' M')+row('factor de dilución',nf(v2/v1,1)+'×')+(gv2()<v1?rowT('V₂ no puede ser menor que V₁.'):'');}
  function draw(){drawT();drawD();}
  return {draw};};

/* ---------- III · gases ---------- */
LABS['q1-gases']=function(sec){
  const cv=$('#qga-cv',sec),rd=$('#qga-read',sec);
  let mode='T';
  const gn=sl(sec,'qga-n',v=>nf(v,2),()=>upd()),gT=sl(sec,'qga-T',v=>v,()=>upd()),gV=sl(sec,'qga-V',v=>nf(v,1),()=>upd()),gP=sl(sec,'qga-P',v=>nf(v,2),()=>upd());
  const iV=$('#qga-V',sec),iP=$('#qga-P',sec);
  segm(sec,'qga-mode','m',v=>{mode=v;upd();});
  let V=24.6,Pr=1,parts=[];
  function upd(){const n=gn(),T=gT();
    if(mode==='P'){iP.disabled=false;iV.disabled=true;Pr=gP();V=n*RL*T/Pr;gV.set(clamp(V,5,60));}
    else{iP.disabled=true;iV.disabled=false;V=gV();Pr=n*RL*T/V;gP.set(clamp(Pr,0.2,5));}
    const N=Math.round(clamp(n*24,4,72));while(parts.length<N)parts.push({x:Math.random(),y:Math.random(),a:Math.random()*TAU});parts.length=N;draw();}
  function draw(){if(!vis(cv))return;const {ctx,w,h}=fit(cv,.62,400,280);
    const n=gn(),T=gT();
    /* cilindro */
    const L=18,B=h-30,cw=w*.36,ht=B-40,vx=L+cw*clamp(V,0,60)/60;
    rrect(ctx,L,40,cw,ht,6,null,K.ax,2);ctx.save();ctx.fillStyle='rgba(126,34,206,.06)';ctx.fillRect(L,40,vx-L,ht);ctx.restore();
    parts.forEach(p=>dot(ctx,L+6+p.x*(vx-L-12),46+p.y*(ht-12),3.2,K.q));
    rrect(ctx,vx,36,8,ht+8,3,K.mut,null);line(ctx,vx+8,40+ht/2,L+cw+12,40+ht/2,K.mut,4);
    label(ctx,'V = '+nf(V,1)+' L',L+cw/2,22,K.ink,'center');
    /* gráfica */
    const l=w*.46,ww=w*.52;
    if(mode==='T'){const P=axes(ctx,{l,t:20,w:ww,h:h-56,xr:[0,60],yr:[0,5],xl:'V (L)',yl:'P (atm)'});
      [150,300,450,600,750].forEach(t=>curve(ctx,P,v=>n*RL*t/v,1,60,K.line,1.5));curve(ctx,P,v=>n*RL*T/v,1,60,K.q,3);dot(ctx,P.X(V),P.Y(Pr),6,K.b,'#fff');label(ctx,'isoterma '+T+' K',P.X(Math.min(55,V+6)),P.Y(n*RL*T/Math.min(55,V+6))-12,K.q);}
    else if(mode==='P'){const P=axes(ctx,{l,t:20,w:ww,h:h-56,xr:[0,800],yr:[0,60],xl:'T (K)',yl:'V (L)'});
      curve(ctx,P,t=>n*RL*t/Pr,0,800,K.q,3);dot(ctx,P.X(T),P.Y(V),6,K.b,'#fff');label(ctx,'Charles: V ∝ T',P.X(80),P.o.t+12,K.q);}
    else{const P=axes(ctx,{l,t:20,w:ww,h:h-56,xr:[0,800],yr:[0,5],xl:'T (K)',yl:'P (atm)'});
      curve(ctx,P,t=>n*RL*t/V,0,800,K.q,3);dot(ctx,P.X(T),P.Y(Pr),6,K.b,'#fff');label(ctx,'Gay-Lussac: P ∝ T',P.X(80),P.o.t+12,K.q);}
    const Ek=1.5*KB*T,urms=Math.sqrt(3*R*T/0.02801);
    rd.innerHTML=row('n',nf(n,2)+' mol')+row('T',T+' K = '+nf(T-273.15,1)+' °C')+row('V',nf(V,2)+' L')+row('P = nRT/V',nf(Pr,3)+' atm = '+nf(Pr*760,0)+' mmHg')+sep+
      row('volumen molar V/n',nf(V/n,2)+' L/mol')+row('densidad si fuera N₂',nf(Pr*28.01/(RL*T),3)+' g/L')+row('⟨E<sub>k</sub>⟩ por molécula',sci(Ek,3)+' J')+
      rowT(mode==='T'?'Boyle: a T fija, PV = constante.':mode==='P'?'Charles: a P fija, V/T = constante.':'Gay-Lussac: a V fijo, P/T = constante.');}
  function tick(dt){const s=Math.sqrt(gT()/300)*0.35*dt;parts.forEach(p=>{p.x+=Math.cos(p.a)*s;p.y+=Math.sin(p.a)*s*1.6;
      if(p.x<0){p.x=-p.x;p.a=Math.PI-p.a;}if(p.x>1){p.x=2-p.x;p.a=Math.PI-p.a;}if(p.y<0){p.y=-p.y;p.a=-p.a;}if(p.y>1){p.y=2-p.y;p.a=-p.a;}});draw();}
  upd();return {draw,tick};};

/* ---------- III · teoría cinética ---------- */
const GASM=[['H₂',2.016],['He',4.003],['N₂',28.01],['O₂',32.00],['CO₂',44.01],['UF₆',352.02]];
const VDW={CO2:['CO₂',3.59,0.0427],N2:['N₂',1.39,0.0391],H2O:['H₂O',5.46,0.0305],NH3:['NH₃',4.17,0.0371],CH4:['CH₄',2.25,0.0428],He:['He',0.034,0.0237]};
LABS['q1-teoria-cinetica']=function(sec){
  const cv=$('#qtc-cv',sec),rd=$('#qtc-read',sec),vv=$('#qtc-vv',sec),vrd=$('#qtc-vread',sec),gs=$('#qtc-gas',sec),iv=$('#qtc-vr',sec);
  const gT=sl(sec,'qtc-T',v=>v,()=>draw()),gtr=sl(sec,'qtc-tr',v=>nf(v,2),()=>draw()),gvr=sl(sec,'qtc-vr',v=>nf(v,3),()=>draw());
  GASM.forEach((g,i)=>$('#qtc-g'+i,sec).addEventListener('change',()=>draw()));
  const COL=[K.r,K.f,K.a,K.t,K.q,K.w];
  const fMB=(u,M,T)=>{const a=M/1000/(2*R*T);return 4*Math.PI*Math.pow(a/Math.PI,1.5)*u*u*Math.exp(-a*u*u);};
  function drawMB(){if(!vis(cv))return;const {ctx,w,h}=fit(cv,.62,400,270);
    const T=gT(),on=GASM.map((g,i)=>$('#qtc-g'+i,sec).checked?i:-1).filter(i=>i>=0);
    if(!on.length){label(ctx,'Activa al menos un gas',w/2,h/2,K.mut,'center');rd.innerHTML='';return;}
    const ump=i=>Math.sqrt(2*R*T/(GASM[i][1]/1000));
    const umax=Math.min(Math.max(...on.map(i=>ump(i)))*3,12000),fmax=Math.max(...on.map(i=>fMB(ump(i),GASM[i][1],T)))*1.12;
    const P=axes(ctx,{l:58,t:20,w:w-74,h:h-56,xr:[0,umax],yr:[0,fmax*1e3],xl:'u (m/s)',yl:'f(u) (10⁻³ s/m)'});
    on.forEach(i=>{curve(ctx,P,u=>fMB(u,GASM[i][1],T)*1e3,0,umax,COL[i],3);const u=ump(i);label(ctx,GASM[i][0],P.X(u),P.Y(fMB(u,GASM[i][1],T)*1e3)-12,COL[i],'center');});
    const i0=on[0],M=GASM[i0][1]/1000,us=[['u_mp',Math.sqrt(2*R*T/M)],['ū',Math.sqrt(8*R*T/(Math.PI*M))],['u_rms',Math.sqrt(3*R*T/M)]];
    us.forEach((u,k)=>{line(ctx,P.X(u[1]),P.Y(0),P.X(u[1]),P.Y(fMB(u[1],GASM[i0][1],T)*1e3),COL[i0],1.4,[3,3]);});
    rd.innerHTML=`<div style="font-weight:600;margin-bottom:6px">T = ${T} K</div>`+on.map(i=>{const m=GASM[i][1]/1000;return row(GASM[i][0]+' u<sub>mp</sub> · ū · u<sub>rms</sub>',nf(Math.sqrt(2*R*T/m),0)+' · '+nf(Math.sqrt(8*R*T/(Math.PI*m)),0)+' · '+nf(Math.sqrt(3*R*T/m),0)+' m/s');}).join('')+
      (on.length>1?sep+row(`Graham r(${GASM[on[0]][0]})/r(${GASM[on[1]][0]})`,nf(Math.sqrt(GASM[on[1]][1]/GASM[on[0]][1]),3)):'')+
      sep+row('⟨E<sub>k</sub>⟩ = 3RT/2',nf(1.5*R*T/1000,3)+' kJ/mol (igual para todos)');}
  let lastG=null;
  function drawV(){if(!vis(vv))return;const {ctx,w,h}=fit(vv,.62,400,270);
    const [nm,a,b]=VDW[gs.value];
    if(lastG!==gs.value){lastG=gs.value;iv.min=(1.15*b).toFixed(3);iv.max=(30*b).toFixed(3);iv.step=(b/100).toFixed(4);gvr.set(4*b);}
    const Tc=8*a/(27*RL*b),Pc=a/(27*b*b),T=gtr()*Tc,Vm=gvr();
    const Pv=v=>RL*T/(v-b)-a/(v*v),Pi=v=>RL*T/v;
    const P=axes(ctx,{l:52,t:20,w:w-68,h:h-56,xr:[0,30*b],yr:[-0.4*Pc,2.6*Pc],xl:'V_m (L/mol)',yl:'P (atm)'});
    line(ctx,P.o.l,P.Y(0),P.o.l+P.o.w,P.Y(0),K.ax,1);
    curve(ctx,P,Pi,b*0.3,30*b,K.ax,2,[5,4],500);curve(ctx,P,Pv,b*1.02,30*b,K.q,3,null,800);
    dot(ctx,P.X(3*b),P.Y(Pc),5,K.b);label(ctx,'punto crítico',P.X(3*b)+8,P.Y(Pc)-10,K.b);
    dot(ctx,P.X(Vm),P.Y(Pv(Vm)),6,K.a,'#fff');
    const Z=Pv(Vm)*Vm/(RL*T);
    vrd.innerHTML=`<div style="font-weight:600;margin-bottom:6px">${nm}: a = ${nf(a,3)} L²·atm/mol², b = ${nf(b,4)} L/mol</div>`+
      row('T<sub>c</sub> = 8a/27Rb',nf(Tc,1)+' K')+row('P<sub>c</sub> = a/27b²',nf(Pc,1)+' atm')+row('V<sub>c</sub> = 3b',nf(3*b,3)+' L/mol')+sep+
      row('T',nf(T,1)+' K')+row('V<sub>m</sub>',nf(Vm,3)+' L/mol')+row('P van der Waals',nf(Pv(Vm),2)+' atm')+row('P ideal',nf(Pi(Vm),2)+' atm')+row('Z = PV/RT',nf(Z,3))+
      rowT(T<Tc?'T < T_c: la isoterma tiene un lazo (región de coexistencia líquido-vapor).':'T > T_c: no hay transición líquido-vapor.');}
  gs.addEventListener('change',()=>draw());
  function draw(){drawMB();drawV();}
  return {draw};};

/* ---------- IV · termoquímica ---------- */
const CESP={Al:0.900,Fe:0.444,Cu:0.385,Ag:0.235,Au:0.129};
const HF={'CH4':-74.85,'O2':0,'CO2':-393.5,'H2O(l)':-285.8,'C3H8':-103.9,'C2H5OH(l)':-276.98,'C6H12O6':-1274.5,'CaCO3':-1206.9,'CaO':-635.6,'Al':0,'Fe2O3':-822.2,'Al2O3':-1669.8,'Fe':0,'N2':0,'H2':0,'NH3':-46.3,'C2H2':226.6};
const HRX=[[[['CH4',1],['O2',2]],[['CO2',1],['H2O(l)',2]]],[[['C3H8',1],['O2',5]],[['CO2',3],['H2O(l)',4]]],[[['C2H5OH(l)',1],['O2',3]],[['CO2',2],['H2O(l)',3]]],
  [[['C6H12O6',1],['O2',6]],[['CO2',6],['H2O(l)',6]]],[[['CaCO3',1]],[['CaO',1],['CO2',1]]],[[['Al',2],['Fe2O3',1]],[['Al2O3',1],['Fe',2]]],[[['N2',1],['H2',3]],[['NH3',2]]],[[['C2H2',2],['O2',5]],[['CO2',4],['H2O(l)',2]]]];
LABS['q1-termoquimica']=function(sec){
  const cv=$('#qth-cv',sec),rd=$('#qth-read',sec),hv=$('#qth-hv',sec),hrd=$('#qth-hread',sec),met=$('#qth-met',sec),rx=$('#qth-rx',sec);
  const gmm=sl(sec,'qth-mm',v=>v,()=>draw()),gTm=sl(sec,'qth-Tm',v=>v,()=>draw()),gmw=sl(sec,'qth-mw',v=>v,()=>draw()),gTw=sl(sec,'qth-Tw',v=>nf(v,1),()=>draw());
  met.addEventListener('change',()=>draw());rx.addEventListener('change',()=>draw());
  function drawC(){if(!vis(cv))return;const {ctx,w,h}=fit(cv,.62,380,260);
    const c=CESP[met.value],mm=gmm(),Tm=gTm(),mw=gmw(),Tw=gTw(),Cm=mm*c,Cw=mw*4.184,Tf=(Cm*Tm+Cw*Tw)/(Cm+Cw),tau=1.6;
    const P=axes(ctx,{l:48,t:20,w:w-64,h:h-56,xr:[0,10],yr:[Math.min(Tw,Tm)-5,Math.max(Tw,Tm)+5],xl:'t (min)',yl:'T (°C)'});
    curve(ctx,P,t=>Tf+(Tm-Tf)*Math.exp(-t/tau),0,10,K.b,3);curve(ctx,P,t=>Tf+(Tw-Tf)*Math.exp(-t/tau),0,10,K.a,3);
    line(ctx,P.o.l,P.Y(Tf),P.o.l+P.o.w,P.Y(Tf),K.q,1.5,[5,4]);label(ctx,'T_f = '+nf(Tf,2)+' °C',P.o.l+P.o.w-4,P.Y(Tf)-12,K.q,'right');
    label(ctx,'metal',P.X(.4),P.Y(Tf+(Tm-Tf)*Math.exp(-.4/tau))+(Tm>Tw?-12:12),K.b);label(ctx,'agua',P.X(.4),P.Y(Tf+(Tw-Tf)*Math.exp(-.4/tau))+(Tm>Tw?12:-12),K.a);
    const q=Cw*(Tf-Tw);
    rd.innerHTML=row('C del metal = mc',nf(Cm,1)+' J/°C')+row('C del agua',nf(Cw,1)+' J/°C')+sep+row('T<sub>f</sub> = ΣCT/ΣC',nf(Tf,2)+' °C')+
      row('q ganado por el agua',nf(q,0)+' J')+row('q cedido por el metal',nf(Cm*(Tf-Tm),0)+' J')+rowT('q<sub>metal</sub> + q<sub>agua</sub> = 0: el calorímetro aislado no intercambia calor con el entorno.');}
  function drawH(){if(!vis(hv))return;const {ctx,w,h}=fit(hv,.62,400,270);
    const [re,pr]=HRX[+rx.value],sR=re.reduce((s,x)=>s+x[1]*HF[x[0]],0),sP=pr.reduce((s,x)=>s+x[1]*HF[x[0]],0),dH=sP-sR;
    const lo=Math.min(0,sR,sP),hi=Math.max(0,sR,sP),pad=(hi-lo)*.18+20;
    const P=axes(ctx,{l:62,t:24,w:w-78,h:h-52,xr:[0,3],yr:[lo-pad,hi+pad],xt:[],yl:'H (kJ)'});
    const lev=(x0,x1,y,col,t)=>{line(ctx,P.X(x0),P.Y(y),P.X(x1),P.Y(y),col,3.5);label(ctx,t,P.X((x0+x1)/2),P.Y(y)+(y>=0?-12:14),col,'center');};
    const fmt=a=>a.map(x=>(x[1]>1?x[1]:'')+subT(x[0])).join(' + ');
    lev(1.05,1.95,0,K.ink,'elementos (H = 0)');lev(0.1,0.9,sR,K.a,fmt(re));lev(2.1,2.9,sP,K.r,fmt(pr));
    if(Math.abs(sR)>1)arrow(ctx,P.X(0.9),P.Y(sR),P.X(1.05),P.Y(0),K.a,2,[4,3]);
    if(Math.abs(sP)>1)arrow(ctx,P.X(1.95),P.Y(0),P.X(2.1),P.Y(sP),K.r,2,[4,3]);
    arrow(ctx,P.X(0.5),P.Y(sR),P.X(2.5),P.Y(sP),K.q,3);
    label(ctx,'ΔH° = '+nf(dH,1)+' kJ',P.X(1.5),P.Y((sR+sP)/2)+(dH<0?-14:14),K.q,'center');
    hrd.innerHTML=re.map(x=>row(`${x[1]} × ΔH°f(${sub(x[0])})`,nf(x[1]*HF[x[0]],2)+' kJ')).join('')+row('Σ reactivos',nf(sR,2)+' kJ')+sep+
      pr.map(x=>row(`${x[1]} × ΔH°f(${sub(x[0])})`,nf(x[1]*HF[x[0]],2)+' kJ')).join('')+row('Σ productos',nf(sP,2)+' kJ')+sep+
      row('ΔH°<sub>r</sub>',`<span class="${dH<0?'qu-ok':'qu-no'}">${nf(dH,1)} kJ</span>`)+rowT(dH<0?'Exotérmica: los productos están más abajo en el diagrama.':'Endotérmica: hay que aportar calor.');}
  function draw(){drawC();drawH();}
  return {draw};};

/* ---------- V · átomo de hidrógeno ---------- */
const SER={1:['Lyman','ultravioleta'],2:['Balmer','visible / UV cercano'],3:['Paschen','infrarrojo'],4:['Brackett','infrarrojo'],5:['Pfund','infrarrojo'],6:['Humphreys','infrarrojo']};
function laguerre(k,a,x){if(k===0)return 1;let L0=1,L1=1+a-x;for(let j=1;j<k;j++){const L2=((2*j+1+a-x)*L1-(j+a)*L0)/(j+1);L0=L1;L1=L2;}return L1;}
LABS['q1-atomo']=function(sec){
  const cv=$('#qat-cv',sec),rd=$('#qat-read',sec),rv=$('#qat-rv',sec),rrd=$('#qat-rread',sec),orb=$('#qat-orb',sec),cmp=$('#qat-cmp',sec);
  let mode='e';const gni=sl(sec,'qat-ni',v=>v,()=>draw()),gnf=sl(sec,'qat-nf',v=>v,()=>draw());
  segm(sec,'qat-mode','m',v=>{mode=v;draw();});orb.addEventListener('change',()=>draw());cmp.addEventListener('change',()=>draw());
  const En=n=>-13.606/(n*n),lam=(a,b)=>1/(1.09678e7*(1/(a*a)-1/(b*b)))*1e9;
  function drawL(){if(!vis(cv))return;const {ctx,w,h}=fit(cv,.66,420,300);
    const nu=gni(),nl=gnf();const sh=78,L=58,Wd=w*.42;
    const Y=E=>20+(h-sh-30)*(E/-14.2);
    for(let n=1;n<=7;n++){const y=Y(En(n));line(ctx,L,y,L+Wd,y,n===nu||n===nl?K.ink:K.ax,n===nu||n===nl?2.5:1.3);label(ctx,'n='+n,L-6,y,K.mut,'right','middle','600 11px Inter, sans-serif');if(n<=4||n===7)label(ctx,nf(En(n),2)+' eV',L+Wd+6,y,K.mut,'left','middle','11px Inter, sans-serif');}
    line(ctx,L,Y(0),L+Wd,Y(0),K.ax,1,[4,4]);label(ctx,'0 (ionizado)',L+Wd+6,Y(0)-6,K.mut,'left','middle','11px Inter, sans-serif');
    /* espectro */
    const sy=h-sh+16,sx0=24,sx1=w-16,X=l=>sx0+(Math.log10(l)-Math.log10(80))/(Math.log10(2000)-Math.log10(80))*(sx1-sx0);
    ctx.save();for(let l=380;l<=750;l+=2){ctx.fillStyle=wlRGB(l,.55);ctx.fillRect(X(l),sy,X(l+2)-X(l)+1,26);}ctx.restore();
    rrect(ctx,sx0,sy,sx1-sx0,26,4,null,K.ax,1);
    [1,2,3].forEach(f=>{for(let i=f+1;i<=9;i++){const l=lam(f,i);line(ctx,X(l),sy,X(l),sy+26,K.mut,1);}});
    [100,200,400,700,1000,2000].forEach(l=>label(ctx,l+' nm',X(l),sy+38,K.mut,'center','middle','10px Inter, sans-serif'));
    if(nu<=nl){rd.innerHTML=rowT('El nivel superior debe ser mayor que el inferior.');return;}
    const xA=L+Wd*.55,y1=Y(En(nu)),y2=Y(En(nl)),l=lam(nl,nu),col=l>=380&&l<=750?wlRGB(l):(mode==='e'?K.q:K.a);
    mode==='e'?arrow(ctx,xA,y1,xA,y2,col,3.5):arrow(ctx,xA,y2,xA,y1,col,3.5);
    ctx.save();ctx.strokeStyle=l>=380&&l<=750?wlRGB(l):K.q;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(X(l),sy-6);ctx.lineTo(X(l),sy+30);ctx.stroke();ctx.restore();
    const dE=En(nu)-En(nl),EJ=dE*1.602177e-19;
    rd.innerHTML=row('transición',(mode==='e'?nu+' → '+nl+' (emisión)':nl+' → '+nu+' (absorción)'))+row('serie',SER[nl][0]+' ('+SER[nl][1]+')')+sep+
      row('ΔE',nf(dE,3)+' eV = '+sci(EJ,3)+' J')+row('λ = hc/ΔE',nf(l,1)+' nm')+row('ν = c/λ',sci(C0/(l*1e-9),3)+' Hz')+row('número de onda',sci(1/(l*1e-7),4)+' cm⁻¹')+
      rowT(l>=380&&l<=750?'Línea visible.':l<380?'Ultravioleta: invisible al ojo.':'Infrarrojo: invisible al ojo.');}
  const rnd=[];for(let i=0;i<900;i++)rnd.push([Math.random(),Math.random()]);
  function Rnl(n,l,r){const x=2*r/n;return Math.pow(x,l)*Math.exp(-x/2)*laguerre(n-l-1,2*l+1,x);}
  function dist(n,l,rmax,N=900){const ys=[];let s=0;for(let i=0;i<=N;i++){const r=rmax*i/N,v=r*r*Rnl(n,l,r)**2;ys.push(v);s+=v;}const dr=rmax/N;return {ys:ys.map(v=>v/(s*dr)),dr};}
  function drawR(){if(!vis(rv))return;const {ctx,w,h}=fit(rv,.6,380,260);
    const [n,l]=orb.value.split(',').map(Number),rmax=Math.max(8,2.2*n*n+8),D=dist(n,l,rmax),D1=dist(1,0,rmax);
    const ymax=Math.max(...D.ys,cmp.checked?Math.max(...D1.ys):0)*1.1,pw=w*.66;
    const P=axes(ctx,{l:44,t:20,w:pw-54,h:h-56,xr:[0,rmax],yr:[0,ymax],xl:'r / a₀',yl:'P(r)'});
    if(cmp.checked&&!(n===1))curve(ctx,P,r=>D1.ys[Math.round(r/D1.dr)],0,rmax,K.ax,2,[5,4],400);
    curve(ctx,P,r=>D.ys[Math.round(r/D.dr)],0,rmax,K.q,3,null,600);
    line(ctx,P.X(n*n),P.o.t,P.X(n*n),P.Y(0),K.b,1.4,[3,3]);label(ctx,'n²a₀',P.X(n*n)+4,P.o.t+10,K.b);
    const nodes=[];for(let i=2;i<900;i++){const r0=rmax*(i-1)/900,r1=rmax*i/900;const a=laguerre(n-l-1,2*l+1,2*r0/n),b=laguerre(n-l-1,2*l+1,2*r1/n);if(a*b<0)nodes.push((r0+r1)/2);}
    nodes.forEach(r=>{ctx.beginPath();ctx.arc(P.X(r),P.Y(0),5,0,TAU);ctx.strokeStyle=K.b;ctx.lineWidth=2;ctx.stroke();});
    /* nube */
    const cx=pw+(w-pw)/2,cy=h/2-6,Rp=Math.min((w-pw)/2-6,h/2-20),cdf=[];let s=0;D.ys.forEach(v=>{s+=v*D.dr;cdf.push(s);});
    ctx.save();ctx.fillStyle='rgba(126,34,206,.5)';rnd.forEach(([u,t])=>{let k=cdf.findIndex(c=>c>=u);if(k<0)k=cdf.length-1;const r=k*D.dr;const rr=r/rmax*Rp;ctx.fillRect(cx+rr*Math.cos(TAU*t),cy+rr*Math.sin(TAU*t),1.6,1.6);});ctx.restore();
    label(ctx,'corte de la nube',cx,h-10,K.mut,'center','middle','11px Inter, sans-serif');
    const name=n+'spdf'[l];
    rrd.innerHTML=row('orbital',name)+row('n, ℓ',n+', '+l)+row('nodos radiales n − ℓ − 1',n-l-1)+row('nodos angulares ℓ',l)+sep+
      row('⟨r⟩ = [3n² − ℓ(ℓ+1)]a₀/2',nf((3*n*n-l*(l+1))/2,2)+' a₀ = '+nf((3*n*n-l*(l+1))/2*52.92,1)+' pm')+row('energía E<sub>n</sub>',nf(En(n),3)+' eV')+row('degeneración 2ℓ+1',2*l+1+' orbitales');}
  function draw(){drawL();drawR();}
  return {draw};};

/* ---------- V · tabla periódica ---------- */
LABS['q1-periodicidad']=function(sec){
  const cv=$('#qpe-cv',sec),rd=$('#qpe-read',sec),tv=$('#qpe-tv',sec),trd=$('#qpe-tread',sec),qs=$('#qpe-q',sec);
  let prop='c',selZ=17,G=null;
  const ps=$('#qpe-p',sec);ps.addEventListener('change',()=>{prop=ps.value;draw();});qs.addEventListener('change',()=>draw());
  const gz=sl(sec,'qpe-zmax',v=>v,()=>draw());
  const val=(z,p)=>{const e=EL[z];if(p==='en')return e[3];if(p==='ie')return e[4];if(p==='r')return e[5];if(p==='z')return e[6]==='l'?null:slater(z).Zef;return null;};
  const UNI={en:'',ie:' kJ/mol',r:' pm',z:''},NAM={en:'electronegatividad',ie:'EI₁',r:'radio atómico',z:'Z_ef'};
  function info(z){const e=EL[z],sz=slater(z),[p,g]=pos(z);
    return `<div style="font-weight:600;margin-bottom:6px">${z} · ${e[0]} · ${e[1]}</div>`+row('masa atómica',nf(e[2],e[2]>200?1:3)+' u')+row('configuración',configStr(z))+row('categoría',CATN[e[6]])+(p<8?row('periodo · grupo',p+' · '+g):row('periodo',6+' (bloque f)'))+sep+
      row('Z<sub>ef</sub> (Slater, '+sz.orb+')',nf(sz.Zef,2)+' (σ = '+nf(sz.S,2)+')')+row('electronegatividad',e[3]!=null?nf(e[3],2):'—')+row('EI₁',e[4]!=null?e[4]+' kJ/mol = '+nf(e[4]/96.485,2)+' eV':'—')+row('radio atómico',e[5]!=null?e[5]+' pm':'—');}
  function drawT(){if(!vis(cv))return;const W=cv.parentElement.clientWidth||600,cs=(W-12)/18;const {ctx,w,h}=fit(cv,(cs*7.4+14)/W,600,150);
    const vals=[];for(let z=1;z<=86;z++){const v=val(z,prop);if(v!=null)vals.push(v);}const mn=Math.min(...vals),mx=Math.max(...vals);
    G={cs};
    for(let z=1;z<=86;z++){const [p,g]=pos(z),x=6+(g-1)*cs,y=6+(p<8?p-1:6.3)*cs;
      let fill;if(prop==='c')fill=CATC[EL[z][6]];else{const v=val(z,prop);fill=v==null?'#e9e7ef':mix('#f3eafc','#5b1394',(v-mn)/(mx-mn));}
      rrect(ctx,x+1,y+1,cs-2,cs-2,Math.min(5,cs*.12),fill,z===selZ?K.b:'rgba(0,0,0,.12)',z===selZ?2.5:1);
      const dark=prop!=='c'&&val(z,prop)!=null&&(val(z,prop)-mn)/(mx-mn)>.55;
      ctx.save();ctx.fillStyle=dark?'#fff':K.ink;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font=`700 ${Math.max(8,cs*.36)}px Inter, sans-serif`;ctx.fillText(EL[z][0],x+cs/2,y+cs*.56);
      if(cs>30){ctx.font=`${Math.max(7,cs*.2)}px Inter, sans-serif`;ctx.fillText(z,x+cs/2,y+cs*.22);}ctx.restore();}
    /* hueco del bloque f */
    label(ctx,'57–71',6+2*cs+cs/2,6+5*cs+cs*.55,K.mut,'center','middle','600 10px Inter, sans-serif');
    if(prop!=='c'){const lx=6+2.6*cs,ly=6+1.2*cs,lw=7*cs;const gr=ctx.createLinearGradient(lx,0,lx+lw,0);gr.addColorStop(0,'#f3eafc');gr.addColorStop(1,'#5b1394');ctx.fillStyle=gr;ctx.fillRect(lx,ly,lw,cs*.35);
      label(ctx,nf(mn,prop==='en'||prop==='z'?2:0)+UNI[prop],lx,ly+cs*.7,K.ink,'left');label(ctx,nf(mx,prop==='en'||prop==='z'?2:0)+UNI[prop],lx+lw,ly+cs*.7,K.ink,'right');label(ctx,NAM[prop],lx+lw/2,ly-8,K.ink,'center');}
    rd.innerHTML=info(selZ);}
  cv.addEventListener('click',e=>{if(!G)return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left-6,y=e.clientY-r.top-6,g=Math.floor(x/G.cs)+1;let p=Math.floor(y/G.cs)+1;
    if(y>6.15*G.cs)p=8;for(let z=1;z<=86;z++){const q=pos(z);if(q[0]===p&&q[1]===g){selZ=z;draw();return;}}});
  function drawR(){if(!vis(tv))return;const {ctx,w,h}=fit(tv,.6,380,260);
    const q=qs.value,zm=gz(),pts=[];for(let z=1;z<=zm;z++){const v=val(z,q);if(v!=null)pts.push([z,v]);}
    const ys=pts.map(p=>p[1]),P=axes(ctx,{l:52,t:20,w:w-68,h:h-56,xr:[0,zm+1],yr:[0,Math.max(...ys)*1.1],xl:'Z',yl:NAM[q]+UNI[q]});
    NOBLE.forEach(z=>{if(z<=zm){line(ctx,P.X(z),P.o.t,P.X(z),P.Y(0),K.ax,1,[4,4]);label(ctx,EL[z][0],P.X(z),P.o.t+8,K.mut,'center');}});
    poly(ctx,pts.map(p=>[P.X(p[0]),P.Y(p[1])]),K.q,1.8);pts.forEach(p=>dot(ctx,P.X(p[0]),P.Y(p[1]),p[0]===selZ?6:3,p[0]===selZ?K.b:K.q));
    const v=val(selZ,q);trd.innerHTML=info(selZ)+sep+rowT(q==='ie'?'Máximos en los gases nobles; caídas bruscas al empezar una capa (alcalinos) y pequeñas en B, Al (subcapa p) y O, S (apareamiento).':q==='r'?'Saltos hacia arriba al empezar cada periodo; descenso a lo largo de él. La serie 3d apenas cambia de tamaño.':q==='en'?'Crece hacia la derecha y hacia arriba: máximo en F.':'Z_ef crece ~0,65 por elemento en un periodo y cae al empezar una nueva capa.');}
  function draw(){drawT();drawR();}
  return {draw};};

/* ---------- VI · enlace ---------- */
const BH={NaCl:[['Na(s) → Na(g)',108],['Na(g) → Na⁺(g) + e⁻',496],['½Cl₂(g) → Cl(g)',121.4],['Cl(g) + e⁻ → Cl⁻(g)',-349],-411],
 KCl:[['K(s) → K(g)',89],['K(g) → K⁺(g) + e⁻',419],['½Cl₂(g) → Cl(g)',121.4],['Cl(g) + e⁻ → Cl⁻(g)',-349],-436.7],
 LiF:[['Li(s) → Li(g)',159.4],['Li(g) → Li⁺(g) + e⁻',520],['½F₂(g) → F(g)',79.4],['F(g) + e⁻ → F⁻(g)',-328],-616],
 NaBr:[['Na(s) → Na(g)',108],['Na(g) → Na⁺(g) + e⁻',496],['½Br₂(l) → Br(g)',111.9],['Br(g) + e⁻ → Br⁻(g)',-325],-361.1],
 MgO:[['Mg(s) → Mg(g)',147.1],['Mg(g) → Mg⁺(g) + e⁻',738],['Mg⁺(g) → Mg²⁺(g) + e⁻',1451],['½O₂(g) → O(g)',249.2],['O(g) + e⁻ → O⁻(g)',-141],['O⁻(g) + e⁻ → O²⁻(g)',844],-601.8],
 CaO:[['Ca(s) → Ca(g)',178],['Ca(g) → Ca⁺(g) + e⁻',590],['Ca⁺(g) → Ca²⁺(g) + e⁻',1145],['½O₂(g) → O(g)',249.2],['O(g) + e⁻ → O⁻(g)',-141],['O⁻(g) + e⁻ → O²⁻(g)',844],-635.6]};
LABS['q1-enlace']=function(sec){
  const cv=$('#qen-cv',sec),rd=$('#qen-read',sec),ss=$('#qen-s',sec),lv=$('#qen-lv',sec),lrd=$('#qen-lread',sec),pv=$('#qen-pv',sec),prd=$('#qen-pread',sec),ia=$('#qen-a',sec),ib=$('#qen-b',sec);
  const gz=sl(sec,'qen-z',v=>v,()=>draw()),gr=sl(sec,'qen-r0',v=>v,()=>draw()),gn=sl(sec,'qen-n',v=>nf(v,1),()=>draw());
  ss.addEventListener('change',()=>draw());[ia,ib].forEach(i=>i.addEventListener('input',()=>draw()));
  function drawB(){if(!vis(cv))return;const {ctx,w,h}=fit(cv,.66,420,300);
    const d=BH[ss.value],steps=d.slice(0,-1),Hf=d[d.length-1];let cum=0;const lev=[0];steps.forEach(s=>{cum+=s[1];lev.push(cum);});
    const U=cum-Hf,top=Math.max(...lev)*1.08,bot=Math.min(Hf,0)*1.25-40;
    const P=axes(ctx,{l:58,t:16,w:w-70,h:h-34,xr:[0,steps.length+2],yr:[bot,top],xt:[],yl:'H (kJ/mol)'});
    const bw=P.o.w/(steps.length+2);
    line(ctx,P.X(0.1),P.Y(0),P.X(1),P.Y(0),K.ink,3);label(ctx,'elementos',P.X(0.55),P.Y(0)+13,K.ink,'center','middle','600 11px Inter, sans-serif');
    steps.forEach((s,i)=>{const x=P.X(i+1)-bw*.0,y0=P.Y(lev[i]),y1=P.Y(lev[i+1]);line(ctx,x,y1,x+bw*.9,y1,K.ink,2);
      arrow(ctx,x+bw*.2,y0,x+bw*.2,y1,s[1]>0?K.b:K.r,2.5);
      label(ctx,(s[1]>0?'+':'')+nf(s[1],1),x+bw*.28,(y0+y1)/2,s[1]>0?K.b:K.r,'left','middle','600 11px Inter, sans-serif');});
    const xe=P.X(steps.length+1);line(ctx,P.X(0.1),P.Y(Hf),xe+bw*.9,P.Y(Hf),K.q,3);label(ctx,'sólido '+ss.value,P.X(.55),P.Y(Hf)+13,K.q,'center','middle','600 11px Inter, sans-serif');
    arrow(ctx,P.X(.5),P.Y(0),P.X(.5),P.Y(Hf),K.a,2,[4,3]);
    arrow(ctx,xe+bw*.45,P.Y(cum),xe+bw*.45,P.Y(Hf),K.q,4);label(ctx,'−U',xe+bw*.52,(P.Y(cum)+P.Y(Hf))/2,K.q,'left');
    rd.innerHTML=steps.map(s=>row(s[0],(s[1]>0?'+':'')+nf(s[1],1))).join('')+row('Σ (iones gaseosos)',nf(cum,1))+sep+row('ΔH°<sub>f</sub>('+ss.value+')',nf(Hf,1))+row('U = Σ − ΔH°<sub>f</sub>',`<b>${nf(U,0)} kJ/mol</b>`)+
      rowT(ss.value==='MgO'||ss.value==='CaO'?'La segunda afinidad electrónica del O es positiva: el O²⁻ aislado es inestable y solo existe gracias a la red.':'Formar los iones gaseosos es endotérmico; la red lo compensa con creces.');}
  function drawL(){if(!vis(lv))return;const {ctx,w,h}=fit(lv,.6,380,260);
    const z=gz(),r0=gr(),n=gn(),A=1.3893e5*1.7476*z,B=A*Math.pow(r0,n-1)/n,U=A/r0*(1-1/n);
    const P=axes(ctx,{l:58,t:20,w:w-74,h:h-56,xr:[0.6*r0,3*r0],yr:[-1.5*U,1.2*U],xl:'r (pm)',yl:'E (kJ/mol)'});
    line(ctx,P.o.l,P.Y(0),P.o.l+P.o.w,P.Y(0),K.ax,1);
    curve(ctx,P,r=>-A/r,0.6*r0,3*r0,K.a,2,[5,4]);curve(ctx,P,r=>B/Math.pow(r,n),0.6*r0,3*r0,K.b,2,[5,4]);curve(ctx,P,r=>-A/r+B/Math.pow(r,n),0.6*r0,3*r0,K.q,3);
    dot(ctx,P.X(r0),P.Y(-U),6,K.q,'#fff');label(ctx,'−U',P.X(r0)+10,P.Y(-U)+12,K.q);
    lrd.innerHTML=row('constante de Madelung M',nf(1.7476,4))+row('Coulomb en r₀',nf(-A/r0,0)+' kJ/mol')+row('repulsión en r₀',nf(A/(n*r0),0)+' kJ/mol')+sep+row('U Born-Landé',`<b>${nf(U,0)} kJ/mol</b>`)+
      rowT('Con |z₊z₋| = 1, r₀ = 282 pm y n = 8 (NaCl) da unos 754 kJ/mol; el valor de Born-Haber es 787 kJ/mol. Duplicar ambas cargas cuadruplica U (MgO).');}
  function drawP(){if(!vis(pv))return;const {ctx,w,h}=fit(pv,.36,220,150);
    const a=SYM[ia.value.trim()],b=SYM[ib.value.trim()];
    if(!a||!b||EL[a][3]==null||EL[b][3]==null){label(ctx,'Escribe dos símbolos con electronegatividad conocida',w/2,h/2,K.mut,'center');prd.innerHTML='';return;}
    const d=Math.abs(EL[a][3]-EL[b][3]),f=1-Math.exp(-d*d/4),x0=20,x1=w-20,y=h/2-6;
    const gr=ctx.createLinearGradient(x0,0,x1,0);gr.addColorStop(0,'#d0ebff');gr.addColorStop(.5/3.3,'#e5dbff');gr.addColorStop(2/3.3,'#f3d9fa');gr.addColorStop(1,'#ffc9c9');rrect(ctx,x0,y-14,x1-x0,28,8,null,K.ax,1);
    ctx.save();ctx.fillStyle=gr;ctx.fillRect(x0,y-14,x1-x0,28);ctx.restore();
    [[0.5,'0,5'],[2,'2,0']].forEach(([v,t])=>{const x=x0+(x1-x0)*v/3.3;line(ctx,x,y-18,x,y+18,K.ax,1.5,[3,3]);label(ctx,t,x,y+28,K.mut,'center');});
    label(ctx,'covalente no polar',x0+4,y-26,K.mut,'left');label(ctx,'polar',x0+(x1-x0)*1.25/3.3,y-26,K.mut,'center');label(ctx,'iónico',x1-4,y-26,K.mut,'right');
    const xd=x0+(x1-x0)*Math.min(d,3.3)/3.3;dot(ctx,xd,y,9,K.q,'#fff');
    const cls=d<0.5?'covalente no polar':d<2?'covalente polar':'predominantemente iónico';
    prd.innerHTML=row(`χ(${EL[a][0]})`,nf(EL[a][3],2))+row(`χ(${EL[b][0]})`,nf(EL[b][3],2))+row('Δχ',nf(d,2))+sep+row('tipo de enlace',cls)+row('carácter iónico (Pauling)',nf(100*f,0)+' %')+
      (d>0.05?rowT(`El extremo negativo (δ−) está en ${EL[a][3]>EL[b][3]?EL[a][0]:EL[b][0]}.`):'');}
  function draw(){drawB();drawL();drawP();}
  return {draw};};

/* ---------- VI · geometría molecular ---------- */
const nrm=v=>{const l=Math.hypot(...v);return v.map(c=>c/l);};
const DIRS={1:[[0,0,1]],2:[[0,0,1],[0,0,-1]],3:[0,120,240].map(a=>[Math.cos(a*DEG),Math.sin(a*DEG),0]),
 4:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(nrm),5:[[Math.cos(0),Math.sin(0),0],[Math.cos(120*DEG),Math.sin(120*DEG),0],[Math.cos(240*DEG),Math.sin(240*DEG),0],[0,0,1],[0,0,-1]],
 6:[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]]};
const SHAPE={'1,0':['lineal','HCl','—'],'1,1':['lineal','—','—'],'1,2':['lineal','OH⁻ (A–X con 2 pares)','—'],'1,3':['lineal','HF, Cl–Cl','—'],
 '2,0':['lineal','CO₂, BeCl₂','180°'],'3,0':['trigonal plana','BF₃, SO₃','120°'],'2,1':['angular','SO₂, O₃','≈ 119°'],
 '4,0':['tetraédrica','CH₄, NH₄⁺','109,5°'],'3,1':['piramidal trigonal','NH₃','107,3°'],'2,2':['angular','H₂O','104,5°'],
 '5,0':['bipiramidal trigonal','PCl₅','90° y 120°'],'4,1':['balancín','SF₄','≈ 102° y 173°'],'3,2':['forma de T','ClF₃','≈ 87,5°'],'2,3':['lineal','XeF₂, I₃⁻','180°'],
 '6,0':['octaédrica','SF₆','90°'],'5,1':['piramidal cuadrada','BrF₅','≈ 85°'],'4,2':['cuadrada plana','XeF₄','90°'],'3,3':['forma de T','—','≈ 90°']};
const HYB={2:'sp',3:'sp²',4:'sp³',5:'sp³d',6:'sp³d²'},DOMG={2:'lineal',3:'trigonal plana',4:'tetraédrica',5:'bipiramidal trigonal',6:'octaédrica'};
const MOL={2:'H',4:'He',6:'Li',8:'Be',10:'B',12:'C',14:'N',16:'O',18:'F',20:'Ne'};
const BD={2:[74,436],6:[267,105],10:[159,290],12:[124,599],14:[110,941],16:[121,498],18:[142,157]};
LABS['q1-geometria']=function(sec){
  const cv=$('#qge-cv',sec),rd=$('#qge-read',sec),dom=$('#qge-dom',sec),mv=$('#qge-mv',sec),mrd=$('#qge-mread',sec),ms=$('#qge-mol',sec);
  const gx=sl(sec,'qge-x',v=>v,()=>draw()),ge=sl(sec,'qge-e',v=>v,()=>draw()),gq=sl(sec,'qge-q',v=>(v>0?'+':'')+v,()=>draw());
  dom.addEventListener('change',()=>draw());ms.addEventListener('change',()=>draw());
  let yaw=0.6,pit=0.35,held=false,last=null;
  drag(cv,(x,y)=>{held=true;last=[x,y];return 1;},(i,x,y)=>{yaw+=(x-last[0])*0.01;pit=clamp(pit+(y-last[1])*0.01,-1.5,1.5);last=[x,y];draw();},()=>{held=false;});
  function rot(v){const [x,y,z]=v,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit);
    const x1=cy*x+sy*y,y1=-sy*x+cy*y;return [x1,cp*y1-sp*z,sp*y1+cp*z];}
  function drawV(){if(!vis(cv))return;const {ctx,w,h}=fit(cv,.66,400,280);
    const X=gx(),E=ge(),SN=X+E;
    if(SN>6){label(ctx,'Máximo 6 dominios alrededor del átomo central',w/2,h/2,K.w,'center');rd.innerHTML=rowT('Reduce X o E: X + E ≤ 6.');return;}
    const D=DIRS[SN].slice();let lp=[];
    if(SN===5)lp=[0,1,2].slice(0,E);else if(SN===6)lp=[0,1,2,3].slice(0,E);else lp=[...Array(E).keys()];
    const cx=w/2,cy=h/2,S=Math.min(w,h)*.32;const items=[];
    D.forEach((d,i)=>{const r=rot(d);items.push({lp:lp.includes(i),r});});
    items.sort((a,b)=>a.r[2]-b.r[2]);
    const proj=(r,f=1)=>[cx+S*f*r[0],cy-S*f*r[1]*0.98];
    const centre=()=>{const g=ctx.createRadialGradient(cx-6,cy-6,2,cx,cy,22);g.addColorStop(0,'#c9ccd6');g.addColorStop(1,'#5d6577');ctx.beginPath();ctx.arc(cx,cy,20,0,TAU);ctx.fillStyle=g;ctx.fill();label(ctx,'A',cx,cy,'#fff','center');};
    let drawn=false;
    items.forEach(it=>{if(!drawn&&it.r[2]>0){centre();drawn=true;}
      if(it.lp){const [px,py]=proj(it.r,.62),ang=Math.atan2(py-cy,px-cx),len=Math.hypot(px-cx,py-cy);
        ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);ctx.beginPath();ctx.ellipse(len*.55,0,len*.6+10,16,0,0,TAU);ctx.fillStyle='rgba(245,184,28,.45)';ctx.fill();ctx.strokeStyle='rgba(176,120,0,.8)';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
        const [qx,qy]=proj(it.r,.75);dot(ctx,qx-3,qy,2.6,K.ink);dot(ctx,qx+3,qy,2.6,K.ink);}
      else{const [px,py]=proj(it.r);line(ctx,cx,cy,px,py,K.mut,5);const rr=15+it.r[2]*3;const g=ctx.createRadialGradient(px-4,py-4,2,px,py,rr);g.addColorStop(0,'#e5c8fb');g.addColorStop(1,'#7e22ce');ctx.beginPath();ctx.arc(px,py,rr,0,TAU);ctx.fillStyle=g;ctx.fill();label(ctx,'X',px,py,'#fff','center');}});
    if(!drawn)centre();
    if(dom.checked&&SN>1){ctx.save();ctx.globalAlpha=.35;D.forEach(d=>{const [px,py]=proj(rot(d),1.25);line(ctx,cx,cy,px,py,K.ax,1,[3,4]);});ctx.restore();}
    const s=SHAPE[X+','+E]||['—','—','—'];
    rd.innerHTML=row('notación','AX'+sub(X)+(E?'E'+(E>1?sub(E):''):''))+row('número estérico',SN)+row('geometría de dominios',SN>1?DOMG[SN]:'—')+row('forma molecular',`<b>${s[0]}</b>`)+row('ángulo',s[2])+row('hibridación del central',SN>1?HYB[SN]:'—')+row('ejemplo',s[1])+
      rowT(E&&SN===5?'En la bipirámide los pares libres van a posiciones ecuatoriales (menos repulsiones a 90°).':E===2&&SN===6?'Los dos pares libres se colocan opuestos (trans): XeF₄ queda cuadrada plana.':'Arrastra para girar.');}
  function drawM(){if(!vis(mv))return;const {ctx,w,h}=fit(mv,.66,420,300);
    const Z=+ms.value/2,q=gq(),low=Z<=7;
    const light=Z<=2;
    const levels=light?[['σ1s',1,0,-1],['σ*1s',1,1,1]]:low?[['σ2s',1,0,-3],['σ*2s',1,1,-1.6],['π2p',2,0,0],['σ2p',1,0,0.9],['π*2p',2,1,2.3],['σ*2p',1,1,3.6]]:[['σ2s',1,0,-3],['σ*2s',1,1,-1.6],['σ2p',1,0,-0.2],['π2p',2,0,0.7],['π*2p',2,1,2.3],['σ*2p',1,1,3.6]];
    let ne=(light?2*Z:2*(Z-2))-q;
    if(ne<0||ne>(light?4:16)){label(ctx,'Carga no válida para esta molécula',w/2,h/2,K.w,'center');mrd.innerHTML='';return;}
    const occ=levels.map(()=>[]);let left=ne;
    levels.forEach((L,i)=>{const cap=2*L[1];const k=Math.min(cap,left);left-=k;const o=new Array(L[1]).fill(0);for(let j=0;j<k;j++)o[j%L[1]]++;occ[i]=o;});
    const yr=light?[-1.6,1.6]:[-3.6,4.2],Y=v=>20+(h-40)*(1-(v-yr[0])/(yr[1]-yr[0])),xc=w/2;
    levels.forEach((L,i)=>{const y=Y(L[3]),n=L[1],sp=58,x0=xc-(n-1)*sp/2;
      for(let j=0;j<n;j++){const x=x0+j*sp;line(ctx,x-22,y,x+22,y,L[2]?K.b:K.a,3);
        const e=occ[i][j];if(e>=1)arrow(ctx,x-6,y+12,x-6,y-12,K.ink,2);if(e>=2)arrow(ctx,x+6,y-12,x+6,y+12,K.ink,2);}
      label(ctx,L[0],xc+(n-1)*sp/2+34,y,L[2]?K.b:K.a,'left');});
    /* orbitales atómicos */
    const ao=light?[['1s',-0.1]]:[['2s',-2.3],['2p',1.4]];
    ao.forEach(a=>{[w*.13,w*.87].forEach(x=>{line(ctx,x-18,Y(a[1]),x+18,Y(a[1]),K.ax,2);label(ctx,a[0],x,Y(a[1])+14,K.mut,'center');});
      levels.forEach(L=>{if((a[0]==='1s'&&L[0].includes('1s'))||(a[0]==='2s'&&L[0].includes('2s'))||(a[0]==='2p'&&L[0].includes('2p'))){line(ctx,w*.13+18,Y(a[1]),xc-60,Y(L[3]),K.line,1,[3,3]);line(ctx,w*.87-18,Y(a[1]),xc+60,Y(L[3]),K.line,1,[3,3]);}});});
    label(ctx,MOL[+ms.value],w*.13,16,K.ink,'center');label(ctx,MOL[+ms.value],w*.87,16,K.ink,'center');
    let nb=0,na=0,unp=0;levels.forEach((L,i)=>occ[i].forEach(e=>{if(L[2])na+=e;else nb+=e;if(e===1)unp++;}));
    const OE=(nb-na)/2,name=MOL[+ms.value]+'₂'+(q?(Math.abs(q)>1?'²':'')+(q>0?'⁺':'⁻'):'');
    const cfg=levels.map((L,i)=>{const e=occ[i].reduce((s,v)=>s+v,0);return e?`(${L[0].replace(/(\d)(s|p)$/,'<sub>$1$2</sub>')})<sup>${e}</sup>`:'';}).join('');
    mrd.innerHTML=`<div style="font-weight:600;margin-bottom:6px">${name}</div>`+row('electrones '+(light?'':'de valencia'),ne)+row('configuración',(light?'':'KK ')+cfg)+sep+
      row('orden de enlace',nf(OE,1))+row('electrones desapareados',unp)+row('magnetismo',unp?'<span class="qu-ok">paramagnética</span>':'diamagnética')+
      (q===0&&BD[+ms.value]?row('longitud · energía de enlace',BD[+ms.value][0]+' pm · '+BD[+ms.value][1]+' kJ/mol'):'')+(OE<=0?rowT('Orden de enlace 0: la molécula no es estable.'):'');}
  function tick(dt){if(!held&&cv.offsetParent){yaw+=dt*0.25;drawV();}}
  function draw(){drawV();drawM();}
  return {draw,tick};};

/* ---------- VII · estados de agregación ---------- */
const PD={w:{n:'agua',tr:[273.16,0.00603],cr:[647.1,218],nb:[373.15,1],Hs:51100,sl:-133,rg:[-60,420]},c:{n:'CO₂',tr:[216.55,5.11],cr:[304.13,72.8],nb:null,Hs:26100,sl:50,rg:[-120,60]}};
const LIQ=[['éter dietílico',26.0,34.6,K.r],['metanol',35.3,64.7,K.f],['etanol',39.3,78.3,K.a],['benceno',31.0,80.1,K.d],['agua',40.79,100,K.q]];
LABS['q1-estados']=function(sec){
  const cv=$('#qet-cv',sec),rd=$('#qet-read',sec),ss=$('#qet-s',sec),vv=$('#qet-vv',sec),vrd=$('#qet-vread',sec),uv=$('#qet-uv',sec),urd=$('#qet-uread',sec),iT=$('#qet-T',sec);
  const gT=sl(sec,'qet-T',v=>v+' °C',()=>draw()),gP=sl(sec,'qet-P',v=>sciT(10**v,2)+' atm',()=>draw()),gpe=sl(sec,'qet-pe',v=>v,()=>draw());
  const gr=sl(sec,'qet-r',v=>v,()=>draw()),gM=sl(sec,'qet-M',v=>nf(v,2),()=>draw());
  let cell='fcc';segm(sec,'qet-c','c',v=>{cell=v;draw();});
  LIQ.forEach((l,i)=>$('#qet-l'+i,sec).addEventListener('change',()=>draw()));
  let lastS=null,PDG=null;
  ss.addEventListener('change',()=>draw());
  function curves(d){const lv=T=>{/* ln P lineal en 1/T por tramos */const pts=d.nb?[d.tr,d.nb,d.cr]:[d.tr,d.cr];let k=0;while(k<pts.length-2&&T>pts[k+1][0])k++;
      const [T1,P1]=pts[k],[T2,P2]=pts[k+1],s=Math.log(P2/P1)/(1/T1-1/T2);return P1*Math.exp(s*(1/T1-1/T));};
    const sb=T=>d.tr[1]*Math.exp(-d.Hs/R*(1/T-1/d.tr[0])),Tm=P=>d.tr[0]+(P-d.tr[1])/d.sl;return {lv,sb,Tm};}
  function phase(d,T,P){const c=curves(d);if(T>=d.cr[0])return P>=d.cr[1]?'fluido supercrítico':'gas';
    const Pb=T<d.tr[0]?c.sb(T):c.lv(T);if(P<Pb)return 'gas';return T<c.Tm(P)?'sólido':'líquido';}
  drag(cv,(x,y)=>PDG?1:null,(i,x,y)=>{const P=PDG;gT.set(Math.round(clamp(P.ix(x),+iT.min,+iT.max)));gP.set(clamp(P.iy(y),-4,3).toFixed(2));draw();});
  function drawP(){if(!vis(cv))return;const {ctx,w,h}=fit(cv,.66,420,280);
    const d=PD[ss.value];if(lastS!==ss.value){lastS=ss.value;iT.min=d.rg[0];iT.max=d.rg[1];gT.set(ss.value==='w'?25:-78);gP.set(0);}
    const c=curves(d),K0=273.15,T=gT(),lp=gP(),Pa=10**lp;
    const P=axes(ctx,{l:58,t:20,w:w-74,h:h-56,xr:d.rg,yr:[-4,3],logy:true,xl:'T (°C)',yl:'P (atm)'});
    PDG={ix:x=>d.rg[0]+(x-P.o.l)/P.o.w*(d.rg[1]-d.rg[0]),iy:y=>-4+(P.o.t+P.o.h-y)/P.o.h*7};
    /* regiones sombreadas por muestreo */
    ctx.save();clipBox(ctx,P.o);const stp=6;for(let x=P.o.l;x<P.o.l+P.o.w;x+=stp)for(let y=P.o.t;y<P.o.t+P.o.h;y+=stp){const ph=phase(d,PDG.ix(x+stp/2)+K0,10**PDG.iy(y+stp/2));
      ctx.fillStyle=ph==='sólido'?'rgba(36,83,201,.10)':ph==='líquido'?'rgba(43,138,62,.10)':ph==='gas'?'rgba(230,119,0,.08)':'rgba(126,34,206,.10)';ctx.fillRect(x,y,stp,stp);}ctx.restore();ctx.restore();
    curve(ctx,P,t=>c.lv(t+K0),d.tr[0]-K0,d.cr[0]-K0,K.ink,2.5);curve(ctx,P,t=>c.sb(t+K0),d.rg[0],d.tr[0]-K0,K.ink,2.5);
    ctx.save();clipBox(ctx,P.o);ctx.strokeStyle=K.ink;ctx.lineWidth=2.5;ctx.beginPath();for(let k=0;k<=60;k++){const lpp=Math.log10(d.tr[1])+k/60*(3-Math.log10(d.tr[1])),pp=10**lpp,t=c.Tm(pp)-K0;k?ctx.lineTo(P.X(t),P.Y(pp)):ctx.moveTo(P.X(t),P.Y(pp));}ctx.stroke();ctx.restore();ctx.restore();
    dot(ctx,P.X(d.tr[0]-K0),P.Y(d.tr[1]),5,K.b);label(ctx,'punto triple',P.X(d.tr[0]-K0)+8,P.Y(d.tr[1])+12,K.b);
    dot(ctx,P.X(d.cr[0]-K0),P.Y(d.cr[1]),5,K.b);label(ctx,'punto crítico',P.X(d.cr[0]-K0)-6,P.Y(d.cr[1])-12,K.b,'right');
    line(ctx,P.o.l,P.Y(1),P.o.l+P.o.w,P.Y(1),K.ax,1,[4,4]);label(ctx,'1 atm',P.o.l+P.o.w-4,P.Y(1)-8,K.mut,'right');
    dot(ctx,P.X(T),P.Y(Pa),7,K.q,'#fff');
    const ph=phase(d,T+K0,Pa);
    rd.innerHTML=`<div style="font-weight:600;margin-bottom:6px">${d.n}</div>`+row('T',T+' °C')+row('P',sci(Pa,3)+' atm')+row('fase estable',`<b>${ph}</b>`)+sep+
      row('punto triple',nf(d.tr[0]-K0,2)+' °C · '+sci(d.tr[1],3)+' atm')+row('punto crítico',nf(d.cr[0]-K0,1)+' °C · '+nf(d.cr[1],1)+' atm')+
      rowT(ss.value==='w'?'La curva de fusión del agua tiene pendiente negativa (Clapeyron con ΔV < 0): el hielo es menos denso que el líquido.':'A 1 atm el CO₂ sólido sublima a −78,5 °C: solo hay CO₂ líquido por encima de 5,1 atm.');}
  function drawV(){if(!vis(vv))return;const {ctx,w,h}=fit(vv,.62,400,270);
    const Pe=gpe(),on=LIQ.map((l,i)=>$('#qet-l'+i,sec).checked?i:-1).filter(i=>i>=0);
    const P=axes(ctx,{l:58,t:20,w:w-74,h:h-56,xr:[0,130],yr:[0,1600],xl:'T (°C)',yl:'P vap (mmHg)'});
    line(ctx,P.o.l,P.Y(Pe),P.o.l+P.o.w,P.Y(Pe),K.ink,1.8,[6,4]);label(ctx,'P ext',P.o.l+4,P.Y(Pe)-9,K.ink);
    let txt='';on.forEach(i=>{const [n,dH,Tb,col]=LIQ[i],Tbk=Tb+273.15,Pf=t=>760*Math.exp(-dH*1000/R*(1/(t+273.15)-1/Tbk));
      curve(ctx,P,Pf,0,130,col,3);const Tq=1/(1/Tbk-R*Math.log(Pe/760)/(dH*1000))-273.15;
      if(Tq<=130){dot(ctx,P.X(Tq),P.Y(Pe),5,col,'#fff');}txt+=row(n,'P(25 °C) = '+nf(Pf(25),0)+' mmHg · T<sub>eb</sub> = '+nf(Tq,1)+' °C');});
    vrd.innerHTML=row('presión externa',Pe+' mmHg = '+nf(Pe/760,3)+' atm')+sep+txt+rowT('A 3000 m de altitud la presión es unos 525 mmHg y el agua hierve a unos 90 °C.');}
  let uy=0.7,up=0.45,ul=null;
  drag(uv,(x,y)=>{ul=[x,y];return 1;},(i,x,y)=>{uy+=(x-ul[0])*0.01;up=clamp(up+(y-ul[1])*0.01,-1.4,1.4);ul=[x,y];drawU();});
  function drawU(){if(!vis(uv))return;const {ctx,w,h}=fit(uv,.6,360,250);
    const r=gr(),M=gM(),N={sc:1,bcc:2,fcc:4}[cell],a=cell==='sc'?2*r:cell==='bcc'?4*r/Math.sqrt(3):2*Math.SQRT2*r;
    const ro=v=>{const [x,y,z]=v.map(c=>c-.5),cy=Math.cos(uy),sy=Math.sin(uy),cp=Math.cos(up),sp=Math.sin(up);const x1=cy*x+sy*z,z1=-sy*x+cy*z;return [x1,cp*y-sp*z1,sp*y+cp*z1];};
    const S=Math.min(w*.55,h)*.5,cx=w*.3,cy=h/2,pr=v=>[cx+S*v[0],cy-S*v[1]];
    const corners=[];for(let i=0;i<8;i++)corners.push([i&1,(i>>1)&1,(i>>2)&1]);
    const at=corners.slice();if(cell==='bcc')at.push([.5,.5,.5]);if(cell==='fcc')at.push([.5,.5,0],[.5,.5,1],[.5,0,.5],[.5,1,.5],[0,.5,.5],[1,.5,.5]);
    const edges=[];corners.forEach((p,i)=>corners.forEach((q,j)=>{if(j>i&&Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])+Math.abs(p[2]-q[2])===1)edges.push([p,q]);}));
    edges.forEach(([p,q])=>{const A=pr(ro(p)),B=pr(ro(q));line(ctx,A[0],A[1],B[0],B[1],K.ax,1.5);});
    const rr=S*r/a*0.36;at.map(ro).sort((p,q)=>p[2]-q[2]).forEach(p=>{const [x,y]=pr(p);const g=ctx.createRadialGradient(x-rr*.3,y-rr*.3,1,x,y,rr);g.addColorStop(0,'rgba(240,215,120,.85)');g.addColorStop(1,'rgba(176,120,0,.75)');ctx.beginPath();ctx.arc(x,y,rr,0,TAU);ctx.fillStyle=g;ctx.fill();});
    const f=N*4/3*Math.PI*r**3/a**3,rho=N*M/(NA*(a*1e-10)**3),CN={sc:6,bcc:8,fcc:12}[cell];
    label(ctx,{sc:'cúbica simple',bcc:'centrada en el cuerpo',fcc:'centrada en las caras'}[cell],w*.78,30,K.ink,'center');
    label(ctx,'a = '+nf(a,1)+' pm',w*.78,56,K.mut,'center');label(ctx,'empaquetamiento '+nf(100*f,1)+' %',w*.78,80,K.mut,'center');
    urd.innerHTML=row('átomos por celda',N)+row('número de coordinación',CN)+row('arista a',nf(a,1)+' pm')+row('fracción de empaquetamiento',nf(100*f,1)+' %')+sep+
      row('masa de la celda',sci(N*M/NA,3)+' g')+row('volumen de la celda',sci((a*1e-10)**3,3)+' cm³')+row('densidad ρ',`<b>${nf(rho,2)} g/cm³</b>`)+
      rowT('Datos reales: Au fcc 144 pm, 19,3 g/cm³; Fe bcc 126 pm, 55,85 g/mol, 7,87 g/cm³; Po sc 167 pm, 9,2 g/cm³.');}
  function draw(){drawP();drawV();drawU();}
  return {draw};};

/* ---------- VII · disoluciones ---------- */
const SOLV={w:['agua',0,100,1.86,0.52],bz:['benceno',5.5,80.1,5.12,2.53],aa:['ácido acético',16.6,117.9,3.90,2.93],ch:['ciclohexano',6.6,80.7,20.0,2.79]};
LABS['q1-coligativas']=function(sec){
  const cv=$('#qco-cv',sec),rd=$('#qco-read',sec),dev=$('#qco-dev',sec),gv=$('#qco-gv',sec),grd=$('#qco-gread',sec),sv=$('#qco-sv',sec);
  const gx=sl(sec,'qco-x',v=>nf(v,2),()=>draw()),gm=sl(sec,'qco-m',v=>nf(v,2),()=>draw()),gi=sl(sec,'qco-i',v=>nf(v,2),()=>draw());
  dev.addEventListener('change',()=>draw());sv.addEventListener('change',()=>draw());
  const PA=95.1,PB=28.4;
  function drawR(){if(!vis(cv))return;const {ctx,w,h}=fit(cv,.62,400,270);
    const A=dev.checked?0.9:0,gA=x=>Math.exp(A*(1-x)**2),gB=x=>Math.exp(A*x*x);
    const pA=x=>x*gA(x)*PA,pB=x=>(1-x)*gB(x)*PB,Pt=x=>pA(x)+pB(x),yv=x=>pA(x)/Pt(x);
    const P=axes(ctx,{l:52,t:20,w:w-68,h:h-56,xr:[0,1],yr:[0,dev.checked?140:110],xl:'fracción molar de benceno',yl:'P (mmHg)'});
    curve(ctx,P,pA,0,1,K.a,2,[5,4]);curve(ctx,P,pB,0,1,K.r,2,[5,4]);curve(ctx,P,Pt,0,1,K.q,3);
    ctx.save();clipBox(ctx,P.o);ctx.strokeStyle=K.f;ctx.lineWidth=2.5;ctx.beginPath();for(let k=0;k<=200;k++){const x=k/200;k?ctx.lineTo(P.X(yv(x)),P.Y(Pt(x))):ctx.moveTo(P.X(yv(x)),P.Y(Pt(x)));}ctx.stroke();ctx.restore();ctx.restore();
    const x=gx(),y=yv(x),p=Pt(x);line(ctx,P.X(x),P.Y(p),P.X(y),P.Y(p),K.ink,1.5,[3,3]);dot(ctx,P.X(x),P.Y(p),6,K.q,'#fff');dot(ctx,P.X(y),P.Y(p),6,K.f,'#fff');
    label(ctx,'líquido',P.X(.06),P.Y(Pt(.06))-12,K.q);label(ctx,'vapor',P.X(.5),P.Y(Pt(yinv(.5)))+14,K.f);
    function yinv(t){let lo=0,hi=1;for(let k=0;k<40;k++){const m=(lo+hi)/2;yv(m)<t?lo=m:hi=m;}return (lo+hi)/2;}
    rd.innerHTML=row('x<sub>benceno</sub> en el líquido',nf(x,2))+row('P<sub>benceno</sub>',nf(pA(x),1)+' mmHg')+row('P<sub>tolueno</sub>',nf(pB(x),1)+' mmHg')+row('P total',nf(p,1)+' mmHg')+sep+
      row('y<sub>benceno</sub> en el vapor',nf(y,3))+rowT(dev.checked?'Desviación positiva: las atracciones A–B son más débiles que A–A y B–B, la presión supera la ideal.':'Condensar ese vapor y volver a evaporarlo lo enriquece aún más: es la destilación fraccionada.');}
  function drawG(){if(!vis(gv))return;const {ctx,w,h}=fit(gv,.62,400,270);
    const [n,Tf,Tb,Kf,Kb]=SOLV[sv.value],m=gm(),i=gi(),dTf=i*Kf*m,dTb=i*Kb*m;
    const lo=Tf-Math.max(8,dTf*1.15),hi=Tb+Math.max(6,dTb*1.3);
    const P=axes(ctx,{l:56,t:20,w:w-72,h:h-40,xr:[0,2],yr:[lo,hi],xt:[],yl:'T (°C)'});
    const bar=(x,a,b,col,t)=>{rrect(ctx,P.X(x)-26,P.Y(b),52,P.Y(a)-P.Y(b),10,col,null);label(ctx,t,P.X(x),P.Y(b)-12,K.ink,'center');
      label(ctx,nf(b,2)+' °C',P.X(x)+34,P.Y(b),K.ink,'left');label(ctx,nf(a,2)+' °C',P.X(x)+34,P.Y(a),K.ink,'left');};
    bar(.55,Tf,Tb,'rgba(36,83,201,.35)',n+' puro');bar(1.45,Tf-dTf,Tb+dTb,'rgba(126,34,206,.4)','disolución');
    const pi=i*m*0.08206*298.15;
    grd.innerHTML=row('K<sub>f</sub> · K<sub>b</sub>',nf(Kf,2)+' · '+nf(Kb,2)+' °C·kg/mol')+row('ΔT<sub>f</sub> = iK<sub>f</sub>m',nf(dTf,2)+' °C')+row('ΔT<sub>b</sub> = iK<sub>b</sub>m',nf(dTb,2)+' °C')+sep+
      row('congela a',nf(Tf-dTf,2)+' °C')+row('hierve a',nf(Tb+dTb,2)+' °C')+(sv.value==='w'?row('π ≈ imRT (25 °C)',nf(pi,2)+' atm'):'')+
      rowT('K_f es siempre mayor que K_b: el efecto sobre la congelación es el más fácil de medir (crioscopía).');}
  function draw(){drawR();drawG();}
  return {draw};};

/* ---------- integración con el router ---------- */
const inst={};let cur=null;
function hook(){
  const id=(location.hash||'').slice(1);cur=null;
  if(!LABS[id])return;const sec=document.querySelector(`.view[data-view="${id}"]`);if(!sec)return;
  if(!inst[id]){
    try{inst[id]=LABS[id](sec)||{};}catch(e){console.error(e);return;}
    $$('.tabs',sec).forEach(bar=>bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
      bar.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
      const blk=bar.closest('.block');blk.querySelectorAll('.tabpane').forEach(p=>p.classList.toggle('on',p.dataset.pane===b.dataset.t));
      requestAnimationFrame(()=>inst[id].draw&&inst[id].draw());}));
  }
  cur=id;requestAnimationFrame(()=>{try{inst[id].draw&&inst[id].draw();}catch(e){console.error(e);}});
}
addEventListener('hashchange',()=>requestAnimationFrame(hook));
requestAnimationFrame(hook);
let rz=0;addEventListener('resize',()=>{cancelAnimationFrame(rz);rz=requestAnimationFrame(()=>{if(cur&&inst[cur]&&inst[cur].draw)inst[cur].draw();});});
let last=performance.now();
(function loop(t){const dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;
  if(cur&&inst[cur]&&inst[cur].tick&&!document.hidden){try{inst[cur].tick(dt);}catch(e){console.error(e);}}
  requestAnimationFrame(loop);})(last);
})();
