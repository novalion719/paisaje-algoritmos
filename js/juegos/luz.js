/* Actividad 4: Luz para el huerto (Analizar × Naturalista, optativa). 15 niveles.
   Se guía la luz de la luna con cristales. Cada planta pide su luz: desde el nivel 10 hay que reconocerla por la hoja.
   Tras cada intento se ve qué luz recibió cada una. Cada fallo evapora rocío; sin rocío, el viento mueve cristales.
   Siempre tiene solución: el huerto se construye siguiendo la luz y solo después se desordena o se guardan espejos en la caja. */
(function () {
'use strict';
const Z = window.Piezas, { $, $$, az, el, bar, espe, son, piedra, cristal, mal, di, fin } = Z;

/* ================= TEXTOS (se pueden cambiar sin tocar la mecánica) ================= */
const TEXTOS = {
  inicio: {
    1: 'Toca el espejo que brilla: la luz debe llegar a la planta.',
    2: 'Gira los espejos para llevar la luz de la luna hasta cada planta.',
    3: 'La luna está apagada. Imagina el camino, gira los espejos y enciéndela.',
    5: 'Los hongos quieren sombra: que ningún rayo los toque.',
    6: 'Ahora los espejos los pones tú: toca una casilla vacía. Otro toque lo gira y otro lo quita.',
    8: 'El cristal morado divide la luz: una parte sigue y otra se desvía.',
    10: 'Las plantas están cerradas. Reconócelas por la hoja y dales su color.',
    12: 'El prisma separa la luz blanca: rojo, azul y dorado.',
    14: 'SI el ojo recibe luz, ENTONCES la puerta de piedra se abre.'
  },
  siempre: 'Primero imagina el camino. Luego enciende la luna.',
  // lo que se lee al superar cada grupo de tres niveles
  lema: [
    'Así sembraban los fundadores: sin sol, llevando la luna de cristal en cristal hasta cada raíz.',
    'Quien imagina el camino antes de encender la luz, gasta menos rocío y pisa menos brotes.',
    'No todo quiere luz. Cuidar un huerto es saber también a quién dejar en la sombra.',
    'Cada hoja cuenta lo que la planta necesita. Solo hay que aprender a leerla.',
    'Una sola luz alcanza para muchos, si alguien aprende a repartirla.'
  ],
  gana: 'El huerto entero está despierto.', aLaPrimera: '¡Acertaste el camino de la luz a la primera!',
  avanza: 'La luz avanza…', caja: 'No quedan espejos en la caja. Quita uno: tócalo hasta que desaparezca.',
  hongo: 'Las plantas despertaron, pero un hongo recibe luz y se marchita. Busca otro camino.',
  ninguna: 'Ninguna planta despertó. Mira por dónde se fue la luz.', senal: 'Mira la señal de las otras: qué luz recibieron, o si no les llegó.'
};

const LISTA=['suelo','hongoa','hongob','piedra0','piedra1','piedra2',...[0,1,2,3].flatMap(i=>['planta'+i+'a','planta'+i+'b'])],IM={},trae=()=>LISTA.forEach(k=>{if(!IM[k]){IM[k]=new Image();IM[k].src='assets/puzles/'+k+'.webp'}});

/* ================= EL HUERTO (sin pantalla: se puede probar solo) =================
   Piezas: e espejo · p cristal doble · l lente de color · d prisma · g puerta · s ojo · f planta · h hongo · r piedra */
// [ancho, alto, espejos, dobles, lentes, prismas, puertas, espejos de sobra, piedras, hongos, ¿se planea?, espejos en la caja]
const LU=[0,[5,3,1,0,0,0,0,0,0,0,0,0],[5,3,2,0,0,0,0,0,0,0,0,0],[5,3,2,0,0,0,0,0,1,0,1,0],[6,4,3,0,0,0,0,0,2,0,1,0],[6,4,3,0,0,0,0,0,2,1,1,0],[5,3,1,0,0,0,0,0,1,0,1,1],[6,4,2,0,0,0,0,0,2,1,1,2],[6,4,2,1,0,0,0,0,2,1,1,1],[7,4,3,1,0,0,0,0,2,1,1,2],[7,4,2,1,1,0,0,0,2,1,1,1],[7,4,3,1,1,0,0,0,2,1,1,2],[8,5,2,0,0,1,0,0,3,1,1,2],[8,5,3,0,0,1,0,0,3,1,1,3],[8,5,3,1,0,0,1,0,3,1,1,3],[9,5,4,0,0,1,1,0,4,2,1,4]];
const COL=['#eaf4ff','#ff5f7f','#58b8ff','#ffc23c'],RGB=['214,232,255','255,80,110','70,160,255','255,180,50'],FLO=[['Flor de luna','blanca'],['Amapola','roja'],['Lirio','azul'],['Girasol','dorada']],DX=[1,0,-1,0],DY=[0,1,0,-1],REF=[[3,2,1,0],[1,0,3,2]];
const NHO=['redonda','con dientes','larga y fina','ancha'];
function huerto(n){const [A,B,T,PR,LE,DI,GA,DE,RC,SO,plan,CJ]=LU[n],k=(x,y)=>y*A+x;let G,sy;
 const traza=()=>{const ab=new Set();let r;for(let v=0;v<6;v++){const S=[],vi=new Set(),lu={},mh=[],oj=new Set(),Q=[[-1,sy,0,0,0]];while(Q.length){let [x,y,d,c,ini]=Q.pop();const x0=x,y0=y;let lg=ini;for(;;){x+=DX[d];y+=DY[d];lg++;if(x<0||y<0||x>=A||y>=B){S.push([x0,y0,x-DX[d]*.5,y-DY[d]*.5,c,ini]);break}const q=G[k(x,y)];if(!q||q.t==='g'&&ab.has(q.id))continue;S.push([x0,y0,x,y,c,ini]);const m=[x,y,d,c].join();if(vi.has(m))break;vi.add(m);if(q.t==='e')Q.push([x,y,REF[q.o][d],c,lg]);else if(q.t==='p')Q.push([x,y,REF[q.o][d],c,lg],[x,y,d,c,lg]);else if(q.t==='l')Q.push([x,y,d,q.c,lg]);else if(q.t==='d')c?Q.push([x,y,d,c,lg]):Q.push([x,y,(d+3)%4,1,lg],[x,y,d,2,lg],[x,y,(d+1)%4,3,lg]);else if(q.t==='s')oj.add(q.id);else if(q.t==='h')mh.push(k(x,y));else if(q.t==='f')(lu[k(x,y)]=lu[k(x,y)]||[]).push(c);break}}
   const F=Object.keys(G).filter(i=>G[i].t==='f'),bi=F.filter(i=>(lu[i]||[]).includes(G[i].c));r={S,lu,mh,ab:new Set(ab),oj,b:bi.length,f:F.length,ok:bi.length===F.length&&!mh.length};const t=ab.size;oj.forEach(i=>ab.add(i));if(ab.size===t)break}return r};
 const crea=()=>{G={};const tr=new Set();sy=n===1?1:az(B);let hs=[{x:-1,y:sy,d:0,c:0,u:[]}];const libre=h=>{const L=[];let x=h.x+DX[h.d],y=h.y+DY[h.d];while(x>=0&&y>=0&&x<A&&y<B&&!G[k(x,y)]){L.push([x,y]);x+=DX[h.d];y+=DY[h.d]}return L},dentro=(x,y,d)=>{const X=x+DX[d],Y=y+DY[d];return X>=0&&Y>=0&&X<A&&Y<B&&!G[k(X,Y)]};
  const it=bar([...Array(T).fill('e'),...Array(PR).fill('p'),...Array(LE).fill('l'),...Array(DI).fill('d')]);if(it[0]!=='e'){const i=it.indexOf('e');[it[0],it[i]]=[it[i],it[0]]}for(let g=0;g<GA;g++)it.splice(it.length-az(2),0,'g');let nc=az(3),id=0;
  for(const t of it){let ok=false;for(const h of bar(hs)){if((t==='l'||t==='d')&&h.c)continue;const L=libre(h),C=L.map((p,i)=>i).filter(i=>!tr.has(k(...L[i])));for(const i of bar(C)){const [x,y]=L[i],o0=az(2);let nh;if(t==='l'||t==='g'){if(i===L.length-1)continue;if(t==='l'){const c=1+(nc++)%3;G[k(x,y)]={t,c};nh=[{x,y,d:h.d,c,u:h.u}]}else{G[k(x,y)]={t,id};nh=[{x,y,d:h.d,c:h.c,u:[...h.u,id++]}]}}
      else if(t==='d'){const D=[(h.d+3)%4,h.d,(h.d+1)%4];if(!D.every(d=>dentro(x,y,d)))continue;G[k(x,y)]={t};nh=D.map((d,q)=>({x,y,d,c:q+1,u:h.u}))}
      else{const o=[o0,1-o0].find(o=>dentro(x,y,REF[o][h.d]));if(o===undefined||t==='p'&&i===L.length-1)continue;G[k(x,y)]={t,o};nh=[{x,y,d:REF[o][h.d],c:h.c,u:h.u}];if(t==='p')nh.push({x,y,d:h.d,c:h.c,u:h.u})}
      for(let q=0;q<=i;q++)tr.add(k(...L[q]));hs=hs.filter(z=>z!==h).concat(nh);ok=true;break}if(ok)break}if(!ok)return false}
  const ojo=new Map();for(let g=0;g<GA;g++){const c=bar(hs).find(h=>!ojo.has(h)&&h.u.every(u=>u<g));if(!c)return false;ojo.set(c,g)}if(GA&&!hs.some(h=>h.u.length&&!ojo.has(h)))return false;
  for(const h of hs){const L=libre(h),C=L.map((p,i)=>i).filter(i=>!tr.has(k(...L[i])));if(!C.length)return false;const i=el(C);for(let q=0;q<=i;q++)tr.add(k(...L[q]));G[k(...L[i])]=ojo.has(h)?{t:'s',id:ojo.get(h)}:{t:'f',c:h.c}}
  const li=bar(Array.from({length:A*B},(_,i)=>i).filter(i=>!G[i]&&!tr.has(i)));for(let q=0;q<DE&&li.length>2;q++)G[li.pop()]={t:'e',o:az(2),de:1};for(let q=0;q<SO&&li.length;q++)G[li.pop()]={t:'h'};for(let q=0;q<RC&&li.length;q++)G[li.pop()]={t:'r',v:Math.random()};return traza().ok};
 // se desordena o se guardan espejos en la caja; si aun así quedara resuelto, se hace otro huerto
 for(;;){while(!crea());const falta={};bar(Object.keys(G).filter(i=>G[i].t==='e'&&!G[i].de)).slice(0,CJ).forEach(i=>{falta[i]=G[i].o;delete G[i]});
  const E=Object.keys(G).filter(i=>'ep'.includes(G[i].t)),re=E.filter(i=>!G[i].de),sol={},mt=!re.length?0:n===1?1:Math.max(1,Math.ceil(re.length*.6));E.forEach(i=>sol[i]=G[i].o);bar(re).slice(0,mt).forEach(i=>G[i].o=1-sol[i]);
  if(!traza().ok)return {G,sy,traza,falta,E,sol,mt,VA:CJ?Array.from({length:A*B},(_,i)=>i).filter(i=>!G[i]):[]}}}

function luz(n,j){const [A,B,T,PR,LE,DI,GA,DE,RC,SO,plan,CJ]=LU[n],{G,sy,traza,falta,E,sol,mt,VA}=huerto(n),NC=Object.keys(falta).length;
 const HOJA=LE+DI>0;let roc=4;const op=mt,cc=80,mx=92,W=A*cc+mx,H=B*cc+8;const NADA={S:[],lu:{},mh:[],ab:new Set(),oj:new Set(),b:0,f:traza().f,ok:false};let gi=0,ya=false,guia=n===1,t=plan?NADA:traza(),ant=t.b,fr=plan?0:1e9,cor=false;const mios=()=>VA.filter(i=>G[i]);const cs=[...new Set(Object.values(G).filter(q=>q.t==='f').map(q=>q.c))].sort(),ay=[...cs.map(c=>HOJA?`<li><img class="hojs" alt="" src="assets/puzles/planta${c}a.webp">Hoja <b>${NHO[c]}</b> ➜ luz <b style="color:${COL[c]}">${FLO[c][1]}</b></li>`:`<li><i style="background:${COL[c]}"></i><b>${FLO[c][0]}</b>: SI recibe luz ${FLO[c][1]}, despierta</li>`),SO?'<li><i style="background:#8a5bd0"></i><b>Hongo</b>: SI recibe luz, se marchita</li>':'',GA?'<li><i style="background:#ff9a3c"></i><b>Ojo</b>: SI recibe luz, abre la puerta</li>':'',DI?'<li><i style="background:linear-gradient(90deg,#ff5f7f,#58b8ff,#ffc23c)"></i><b>Prisma</b>: separa la luz blanca en tres colores</li>':'',PR?'<li><i style="background:#b58cff"></i><b>Cristal morado</b>: divide la luz en dos</li>':''].join('');
 j.innerHTML=`<div class="mesa"><div class="campo" id="cam"><canvas id="lz"></canvas>${E.map(i=>`<button class="esp" data-i="${i}" aria-label="Girar ${G[i].t==='p'?'cristal doble':'espejo'}" style="left:${(mx+i%A*cc+5)/W*100}%;top:${((i/A|0)*cc+9)/H*100}%;width:${70/W*100}%;height:${70/H*100}%"></button>`).join('')}${VA.map(i=>`<button class="esp vac" data-v="${i}" aria-label="Casilla vacía: poner un espejo" style="left:${(mx+i%A*cc+3)/W*100}%;top:${((i/A|0)*cc+7)/H*100}%;width:${74/W*100}%;height:${74/H*100}%"></button>`).join('')}</div></div>
 <div class="lado"><h3>Plantas despiertas</h3><div class="num" id="fd"></div>${plan?`${CJ?'<p class="ama">Espejos por poner: <b id="cj"></b></p>':''}<button id="lun" class="oro">🌙 Encender la luna</button><p class="ama">Intentos: <b id="ps">0</b> · Te quedan: <span id="roc"></span></p>`:`<p class="ama">Giros: <b id="ps">0</b> · Se puede en: <b>${op}</b></p>`}<ul class="reglasL">${ay}</ul><button id="pi">💡 Pista</button></div>`;
 const yo=Z.vida,cv=$('#lz'),x=cv.getContext('2d'),fo=document.createElement('canvas'),lc=document.createElement('canvas'),fx2=fo.getContext('2d'),l=lc.getContext('2d');let es=1;const quieto=!Z.ctx.config.animaciones;
 // fondo fijo: tierra del huerto con surcos y piedras
 const suelo=()=>{fo.width=cv.width;fo.height=cv.height;const c=fx2;c.setTransform(es,0,0,es,0,0);c.fillStyle='#0b0f1a';c.fillRect(0,0,W,H);c.translate(mx,4);const S=IM.suelo;if(S.complete&&S.naturalWidth)c.drawImage(S,0,0,S.naturalWidth,Math.min(S.naturalHeight,S.naturalWidth*B/A),0,0,A*cc,B*cc);else{c.fillStyle='#4a3b2b';c.fillRect(0,0,A*cc,B*cc)}c.strokeStyle='#1a120a66';c.lineWidth=2;for(let i=0;i<=A;i++){c.beginPath();c.moveTo(i*cc,0);c.lineTo(i*cc,B*cc);c.stroke()}for(let i=0;i<=B;i++){c.beginPath();c.moveTo(0,i*cc);c.lineTo(A*cc,i*cc);c.stroke()}
  Object.keys(G).filter(i=>G[i].t==='r').forEach(i=>{const I=IM['piedra'+(G[i].v*3|0)];if(I.complete&&I.naturalWidth)c.drawImage(I,i%A*cc-6,(i/A|0)*cc-12,92,92)})};
 // las imágenes que lleguen tarde repintan el suelo
 LISTA.forEach(k=>{if(!IM[k].complete)IM[k].addEventListener('load',()=>{if(yo===Z.vida&&j.isConnected)suelo()},{once:true})});
 const mide=()=>{const m=$('.mesa',j);if(!m||!j.isConnected)return;const w=Math.max(200,Math.min(m.clientWidth-20,(m.clientHeight-16)*W/H)),d=Math.min(2,devicePixelRatio||1);$('#cam').style.width=w+'px';$('#cam').style.height=w*H/W+'px';cv.width=Math.round(w*d);cv.height=Math.round(w*d*H/W);es=cv.width/W;lc.width=cv.width>>1;lc.height=cv.height>>1;suelo()};mide();new ResizeObserver(mide).observe($('.mesa',j));
 const ang={},flo={},pue={},pol=Array.from({length:90},()=>[Math.random(),Math.random()*6.28,.3+Math.random(),Math.random()]);E.forEach(i=>ang[i]=G[i].o?45:-45);Object.keys(G).forEach(i=>{flo[i]=0;pue[i]=0});
 const P=(a,b)=>[a<0?-46:a*cc+cc/2,b*cc+cc/2],corta=s=>{const L=Math.abs(s[2]-s[0])+Math.abs(s[3]-s[1]),f=Math.max(0,Math.min(1,(fr-s[5])/Math.max(.01,L)));return f>=1?s:f<=0?null:[s[0],s[1],s[0]+(s[2]-s[0])*f,s[1]+(s[3]-s[1])*f,s[4],s[5]]},rayo=(c,s0,w,al,co)=>{const s=corta(s0);if(!s)return;const a=P(s[0],s[1]),b=P(s[2],s[3]);c.strokeStyle=`rgba(${co},${al})`;c.lineWidth=w;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()},luna=(c,X,Y,R,co,al)=>{const g=c.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,`rgba(${co},${al})`);g.addColorStop(1,`rgba(${co},0)`);c.fillStyle=g;c.fillRect(X-R,Y-R,2*R,2*R)};
 const pone=(k,a,y=-8,z=100)=>{const I=IM[k];if(a<=.01||!I.complete||!I.naturalWidth)return;x.globalAlpha=Math.min(1,a);x.drawImage(I,-z/2,y-z/2,z,z);x.globalAlpha=1};
 const dib=(T0)=>{x.setTransform(1,0,0,1,0,0);x.drawImage(fo,0,0);x.setTransform(es,0,0,es,mx*es,4*es);
  for(const i in G){const q=G[i],X=i%A*cc+cc/2,Y=(i/A|0)*cc+cc/2;x.save();x.translate(X,Y);if(q.t==='f'){const o=!cor&&(t.lu[i]||[]).includes(q.c);flo[i]+=((o?1:0)-flo[i])*.09;x.rotate(Math.sin(T0/900+ +i)*.03+(o||!plan?0:(4-roc)*.13*(+i%2?1:-1)));if(plan&&roc<3&&!o)x.filter='sepia(.55) saturate(.7)';pone('planta'+q.c+'a',1-flo[i]*1.2);pone('planta'+q.c+'b',flo[i]);x.filter='none'}
   else if(q.t==='h'){const m=!cor&&t.mh.includes(+i);flo[i]+=((m?1:0)-flo[i])*.1;pone('hongoa',1-flo[i]*1.1);pone('hongob',flo[i])}
   else if(q.t==='l'){x.strokeStyle='#d9b266';x.lineWidth=7;x.beginPath();x.arc(0,0,25,0,7);x.stroke();x.fillStyle=`rgba(${RGB[q.c]},.65)`;x.beginPath();x.arc(0,0,22,0,7);x.fill();x.fillStyle='#fff8';x.beginPath();x.ellipse(-8,-9,7,4,-.7,0,7);x.fill()}
   else if(q.t==='d'){const g=x.createLinearGradient(-26,0,26,0);g.addColorStop(0,'#fff');g.addColorStop(.5,'#cfe4ff');g.addColorStop(1,'#8fb0e0');x.fillStyle=g;x.strokeStyle='#fff';x.lineWidth=2.5;x.beginPath();x.moveTo(0,-29);x.lineTo(29,22);x.lineTo(-29,22);x.closePath();x.fill();x.stroke();x.strokeStyle='#ff5f7f';x.beginPath();x.moveTo(0,-20);x.lineTo(-14,14);x.stroke();x.strokeStyle='#58b8ff';x.beginPath();x.moveTo(0,-20);x.lineTo(0,16);x.stroke();x.strokeStyle='#ffc23c';x.beginPath();x.moveTo(0,-20);x.lineTo(14,14);x.stroke()}
   else if(q.t==='s'){const o=t.oj.has(q.id);x.fillStyle='#77706a';x.fillRect(-18,14,36,16);x.fillStyle='#fff3dc';x.beginPath();x.ellipse(0,-2,27,17,0,0,7);x.fill();x.fillStyle=o?'#ff9a3c':'#7a5a3a';x.beginPath();x.arc(0,-2,o?13:9,0,7);x.fill();x.fillStyle='#120a04';x.beginPath();x.arc(0,-2,5,0,7);x.fill()}
   else if(q.t==='g'){pue[i]+=((t.ab.has(q.id)?1:0)-pue[i])*.1;const y=pue[i]*62;x.beginPath();x.rect(-36,-36,72,72);x.clip();x.fillStyle='#a29a90';x.fillRect(-34,-34+y,68,68);x.strokeStyle='#5f5850';x.lineWidth=3;x.strokeRect(-32,-32+y,64,64);x.fillStyle='#ff9a3c';x.beginPath();x.ellipse(0,y,13,8,0,0,7);x.fill();x.fillStyle='#120a04';x.beginPath();x.arc(0,y,4,0,7);x.fill()}x.restore()}
  // luz: la escena se multiplica por un mapa de luces
  l.setTransform(1,0,0,1,0,0);l.globalCompositeOperation='source-over';l.fillStyle='#98a3c6';l.fillRect(0,0,lc.width,lc.height);l.setTransform(es/2,0,0,es/2,mx*es/2,2*es);l.globalCompositeOperation='lighter';l.lineCap='round';const pa=.92+Math.sin(T0/700)*.08;luna(l,-46,sy*cc+cc/2,210,RGB[0],.9*pa);t.S.forEach(s=>{for(const [w,q] of [[150,.06],[100,.1],[60,.14],[30,.2]])rayo(l,s,w,q*pa,RGB[s[4]])});for(const i in G)if(G[i].t==='f'&&flo[i]>.05)luna(l,i%A*cc+cc/2,(i/A|0)*cc+cc/2-10,95,RGB[G[i].c],flo[i]*.75);else if(G[i].t==='s'&&t.oj.has(G[i].id))luna(l,i%A*cc+cc/2,(i/A|0)*cc+cc/2,80,'255,150,60',.6);
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='multiply';x.drawImage(lc,0,0,cv.width,cv.height);x.setTransform(es,0,0,es,mx*es,4*es);x.globalCompositeOperation='lighter';x.lineCap='round';t.S.forEach((s,h)=>{for(const [w,q] of [[22,.1],[11,.25]])rayo(x,s,w,q*pa,RGB[s[4]]);rayo(x,s,3.6,.95,s[4]?RGB[s[4]]:'255,255,255');const s1=corta(s);if(!s1)return;const a=P(s1[0],s1[1]),b=P(s1[2],s1[3]),L=Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]));pol.forEach((p,z)=>{if(z%Math.max(1,t.S.length)!==h%90)return;const u=(p[0]+T0/9000*p[2])%1,o=Math.sin(T0/800+p[1])*11;x.fillStyle=`rgba(${RGB[s[4]]},${.5*Math.sin(u*3.14)})`;x.beginPath();x.arc(a[0]+(b[0]-a[0])*u+(b[1]-a[1])/L*o,a[1]+(b[1]-a[1])*u+(b[0]-a[0])/L*o,1.4+p[3]*1.4,0,7);x.fill()})});x.globalCompositeOperation='source-over';
  // qué le faltó a cada planta
  if(plan&&!cor&&!ya&&t!==NADA)for(const i in G)if(G[i].t==='f'){const R=[...new Set(t.lu[i]||[])];if(R.includes(G[i].c))continue;const X=i%A*cc+cc-15,Y=(i/A|0)*cc+15;x.fillStyle='#0b1022';x.strokeStyle='#ffb49e';x.lineWidth=2;x.beginPath();x.arc(X,Y,13,0,7);x.fill();x.stroke();if(R.length){x.fillStyle=COL[R[0]];x.beginPath();x.arc(X,Y,8,0,7);x.fill();x.strokeStyle='#0b1022';x.lineWidth=3;x.beginPath();x.moveTo(X-5,Y-5);x.lineTo(X+5,Y+5);x.moveTo(X+5,Y-5);x.lineTo(X-5,Y+5);x.stroke()}else{x.fillStyle='#ffb49e';x.font='700 17px "Trebuchet MS"';x.textAlign='center';x.fillText('?',X,Y+6)}}
  // luna y espejos por encima de la sombra: siempre se ven
  x.save();x.translate(-46,sy*cc+cc/2);const of=t===NADA;x.shadowColor='#dfeaff';x.shadowBlur=of?0:30*es;x.fillStyle=of?'#3c4256':'#f4f8ff';x.beginPath();x.arc(0,0,27,0,7);x.fill();x.shadowBlur=0;x.fillStyle=of?'#2c3144':'#c9d6ea';for(const [a,b,r] of [[-8,-7,6],[9,4,5],[-3,11,4]]){x.beginPath();x.arc(a,b,r,0,7);x.fill()}x.restore();
  [...E,...mios()].forEach(i=>{if(ang[i]===undefined)ang[i]=G[i].o?45:-45;const q=G[i],X=i%A*cc+cc/2,Y=(i/A|0)*cc+cc/2,me=q.o?45:-45;ang[i]+=(me-ang[i])*.25;const luzE=t.S.some(s=>s[2]===i%A&&s[3]===(i/A|0)&&fr>s[5]+1);x.save();x.translate(X,Y);x.strokeStyle=q.mio?'#7fe0ff':'#8a6a34';x.fillStyle='#141b30cc';x.lineWidth=3;x.beginPath();x.arc(0,0,32,0,7);x.fill();x.stroke();x.rotate(ang[i]*Math.PI/180);if(luzE){x.shadowColor='#bfe6ff';x.shadowBlur=16*es}const g=x.createLinearGradient(0,-10,0,10);if(q.t==='p'){g.addColorStop(0,'#d9c2ff');g.addColorStop(.5,'#8a5bf0');g.addColorStop(1,'#4b2a9a')}else{g.addColorStop(0,'#f4fdff');g.addColorStop(.45,'#8fcdf5');g.addColorStop(1,'#2468a8')}x.fillStyle=g;x.beginPath();x.moveTo(-31,0);x.lineTo(-22,-8);x.lineTo(22,-8);x.lineTo(31,0);x.lineTo(22,8);x.lineTo(-22,8);x.closePath();x.fill();x.shadowBlur=0;x.strokeStyle='#fff';x.lineWidth=1.6;if(q.t==='p')x.setLineDash([5,4]);x.stroke();x.setLineDash([]);x.strokeStyle='#ffffffb0';x.lineWidth=2;x.beginPath();x.moveTo(-18,-3);x.lineTo(14,-3);x.stroke();x.restore()})};
 let uz=0;(function f(z){if(yo!==Z.vida||!j.isConnected)return;if(cor)fr+=Math.min(.06,(z-uz)/1000)*15;uz=z;dib(quieto?0:z);requestAnimationFrame(f)})(performance.now());
 const cuenta=()=>{$('#fd').textContent=(cor?0:t.b)+' de '+t.f;$('#ps').textContent=gi;if(CJ)$('#cj').textContent=(NC-mios().length)+' de '+NC;if(plan)$('#roc').textContent='💧'.repeat(roc)+'·'.repeat(4-roc)},quita=()=>$$('.guia',j).forEach(z=>z.classList.remove('guia'));
 // qué falta para llegar a la solución conocida: quitar un espejo mal puesto, girar uno, poner otro o encender
 const paso=()=>{const so=mios().find(i=>falta[i]===undefined);if(so!==undefined)return `[data-v="${so}"]`;const i=E.find(q=>!G[q].de&&G[q].o!==sol[q]);if(i!==undefined)return `.esp[data-i="${i}"]`;const v=Object.keys(falta).find(q=>!G[q]||G[q].o!==falta[q]);if(v!==undefined)return `[data-v="${v}"]`;return plan?'#lun':null},
  señala=()=>{quita();const q=paso(),e=q&&$(q,j);if(e)e.classList.add('guia');return e},
  // una pista enseña un espejo hasta dejarlo bien; en el nivel 1 guía siempre
  sigue=b=>{if(!guia)return;if(n===1||paso()===guia){señala();return}guia=false;quita()};
 const nombra=(b,i)=>{const q=G[i],l='fila '+((i/A|0)+1)+', columna '+(i%A+1);b.setAttribute('aria-label',(q?(q.t==='p'?'Cristal doble':'Espejo')+' inclinado hacia la '+(q.o?'derecha':'izquierda'):'Casilla vacía: poner un espejo')+', '+l)};$$('.esp',j).forEach(b=>nombra(b,+(b.dataset.i||b.dataset.v)));cuenta();
 // al planear, cualquier cambio apaga la luna: hay que imaginar el camino
 const apaga=()=>{if(plan){t=NADA;fr=0;cor=false}},
  gana=()=>{ya=true;quita();$('#pi',j).disabled=true;di(TEXTOS.gana,'si');[0,1,2].forEach(q=>setTimeout(()=>cristal(600+q*150),q*200));fin(3,TEXTOS.lema[(n-1)/3|0],plan?`<p>${gi===1?TEXTOS.aLaPrimera:'Lo lograste en '+gi+' intentos.'}</p>`:'')},
  informa=()=>{if(t.b===t.f&&t.mh.length)di(TEXTOS.hongo,'no');else if(plan)di(t.b?t.b+(t.b===1?' planta despertó':' plantas despertaron')+'. '+TEXTOS.senal:TEXTOS.ninguna,'no');else if(t.b>ant)di('Una planta despertó.','si');else di('')};
 const enciende=async()=>{if(ya||cor)return;guia=false;quita();gi++;t=traza();fr=0;cor=true;cuenta();son(500,.4,'sine',.07);di(TEXTOS.avanza);const la=Math.max(...t.S.map(s=>s[5]+Math.abs(s[2]-s[0])+Math.abs(s[3]-s[1])));await espe(la/15*1000+120);if(yo!==Z.vida||!j.isConnected)return;cor=false;fr=1e9;cuenta();if(t.ok){gana();return}roc--;son(300,.25,'triangle',.07);cuenta();if(roc>0){informa();return}
  // sin rocío: sopla el viento seco y mueve el huerto. Nunca lo deja sin salida: todo se puede volver a girar o poner
  roc=4;const mv=[],ult=mios().slice(-1);ult.forEach(i=>{delete G[i];delete ang[i]});bar(E.filter(i=>G[i].t==='e')).slice(0,ult.length?1:2).forEach(i=>{G[i].o=1-G[i].o;mv.push(i)});$$('.esp',j).forEach(b=>nombra(b,+(b.dataset.i||b.dataset.v)));t=NADA;fr=0;cuenta();mal();if(!quieto)$('.mesa',j).animate([{transform:'translateX(0)'},{transform:'translateX(9px)'},{transform:'translateX(-6px)'},{transform:'translateX(0)'}],{duration:240,iterations:3});son(140,1.1,'sawtooth',.07);di('Se secó el rocío. '+(ult.length?'El viento devolvió un espejo a la caja'+(mv.length?' y giró otro':'')+'. ':mv.length?'El viento giró '+(mv.length===1?'un espejo':mv.length+' espejos')+'. ':'')+'La noche trae rocío nuevo.','no')};
 j.addEventListener('click',e=>{const b=e.target.closest('.esp');if(b){if(ya||cor)return;const i=+(b.dataset.i||b.dataset.v);
   if(b.dataset.v!==undefined){if(!G[i]){if(mios().length>=NC){mal();di(TEXTOS.caja,'no');return}G[i]={t:'e',o:0,mio:1};ang[i]=-45;piedra()}else if(G[i].o===0){G[i].o=1;cristal(560)}else{delete G[i];delete ang[i];piedra()}}
   else{G[i].o=1-G[i].o;cristal(520+az(5)*40)}
   nombra(b,i);if(plan){apaga();cuenta();di('');sigue();return}gi++;t=traza();cuenta();informa();ant=t.b;if(t.ok)gana();else sigue()}
  else if(e.target.closest('#lun'))enciende();else if(e.target.closest('#pi')&&!ya&&!cor){if(guia&&$('.guia',j))return;if(!Z.pista())return;guia=paso();señala()}});
 // teclado: las flechas pasan de una pieza a la más cercana; Enter o espacio la tocan
 Z.M.alTecla(e=>{const d={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];if(!d||ya||$('.vent'))return;e.preventDefault();const T0=$$('.esp',j),a=document.activeElement,P0=b=>{const i=+(b.dataset.i||b.dataset.v);return [i%A,i/A|0]};if(!a||!T0.includes(a)){if(T0[0])T0[0].focus();return}const [x0,y0]=P0(a);let m=1e9,r=null;T0.forEach(b=>{const [X,Y]=P0(b),f=(X-x0)*d[0]+(Y-y0)*d[1],l=Math.abs((X-x0)*d[1])+Math.abs((Y-y0)*d[0]);if(f>0&&f+l*2.1<m){m=f+l*2.1;r=b}});if(r)r.focus()});
 // para las pruebas: qué se toca ahora según la solución conocida
 window.__luz=()=>ya||cor?null:paso();
 if(n===1)señala();di(TEXTOS.inicio[n]||TEXTOS.siempre)}


window.JUEGOS.arbol={pantallaCompleta:true,huerto,niveles:LU,textos:TEXTOS,iniciar:(cont,ctx)=>{trae();return Z.montar(cont,ctx,{id:'luz',clase:'z-luz',titulo:'Luz para el huerto', corta: 'Gira los espejos: la luz debe llegar a cada planta',meta:'Lleva la luz de la luna a cada planta que la necesita.',consejo:'Imagina el camino de la luz antes de encender la luna. Si una planta no despertó, mira qué luz recibió.',logro:'El huerto despertó. Supiste qué necesitaba cada planta.',jugar:luz,

 historia:[['ini_ceniza','Aquí el sol no sale. Sin luz, nada crecía.'],['espejo','Los fundadores pulieron cristales para guiar la luz de la luna.'],['luna','Así cultivaron de noche. Haz que el huerto despierte.']],
 ayuda:[['espejo','Toca un espejo para girarlo.'],['flor','SI la planta recibe su luz, ENTONCES despierta.'],['luna','Si falta luz, mira dónde se corta el rayo.']]})}};
})();
