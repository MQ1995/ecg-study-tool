import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const $=i=>document.getElementById(i), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const sst=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
// aspetta che lo schermo sia aggiornato prima di un calcolo lungo; il limite serve alle schede in secondo piano, dove requestAnimationFrame è fermo
const pause=()=>new Promise(r=>{const v=setTimeout(r,120);requestAnimationFrame(()=>setTimeout(()=>{clearTimeout(v);r()},8))});
const vec=a=>new THREE.Vector3(a[0],a[1],a[2]);

// ------------------------------------------------------------------ lingue: il testo italiano è la chiave; DIZ = {en:[...],...} nello stesso ordine di CHIAVI
const B_=(w,...c)=>c.map((k,i)=>`<path fill="${k}" d="${w==='v'?`M${i*24/c.length} 0h${24/c.length}v16h-${24/c.length}z`:`M0 ${i*16/c.length}h24v${16/c.length}H0z`}"/>`).join('');
const stella=(x,y,r,c,a=0)=>`<path fill="${c}" d="M${Array.from({length:10},(_,i)=>{const q=(i%2?.382:1)*r,b=a+i*Math.PI/5-Math.PI/2;return(x+q*Math.cos(b)).toFixed(2)+' '+(y+q*Math.sin(b)).toFixed(2)}).join('L')}z"/>`;
const LINGUE={
 en:['English','<path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="3.2" d="M0 0l24 16M24 0L0 16"/><path stroke="#c8102e" stroke-width="1.3" d="M0 0l24 16M24 0L0 16"/><path stroke="#fff" stroke-width="5.2" d="M12 0v16M0 8h24"/><path stroke="#c8102e" stroke-width="3" d="M12 0v16M0 8h24"/>'],
 it:['Italiano',B_('v','#009246','#fff','#ce2b37')],
 es:['Español','<path fill="#aa151b" d="M0 0h24v16H0z"/><path fill="#f1bf00" d="M0 4h24v8H0z"/><path fill="#aa151b" d="M6 6h3v3.2a1.5 1.5 0 0 1-3 0z"/>'],
 fr:['Français',B_('v','#0055a4','#fff','#ef4135')],
 pt:['Português (Brasil)','<path fill="#009b3a" d="M0 0h24v16H0z"/><path fill="#fedf00" d="M12 1.8L21.8 8 12 14.2 2.2 8z"/><circle cx="12" cy="8" r="3.6" fill="#002776"/><path d="M8.6 7.2a9 9 0 0 1 6.8 2.4" stroke="#fff" stroke-width=".8" fill="none"/>'],
 de:['Deutsch',B_('o','#000','#d00','#ffce00')],
 pl:['Polski',B_('o','#fff','#dc143c')],
 tr:['Türkçe','<path fill="#e30a17" d="M0 0h24v16H0z"/><circle cx="8.5" cy="8" r="4" fill="#fff"/><circle cx="9.5" cy="8" r="3.2" fill="#e30a17"/>'+stella(14.2,8,2,'#fff',-Math.PI/10)],
 el:['Ελληνικά',B_('o',...[0,1,0,1,0,1,0,1,0].map(b=>b?'#fff':'#0d5eaf'))+'<path fill="#0d5eaf" d="M0 0h8.89v8.89H0z"/><path fill="#fff" d="M3.56 0h1.77v8.89H3.56zM0 3.56h8.89v1.77H0z"/>'],
 ru:['Русский',B_('o','#fff','#0039a6','#d52b1e')],
 ar:['العربية',B_('o','#ce1126','#fff','#000')+'<path fill="#c09300" d="M12 5.8l1.7 1v2.6L12 10.4l-1.7-1V6.8z"/>'],
 hi:['हिन्दी',B_('o','#ff9933','#fff','#138808')+'<circle cx="12" cy="8" r="2" fill="none" stroke="#000080" stroke-width=".6"/><circle cx="12" cy="8" r=".6" fill="#000080"/>'],
 zh:['简体中文','<path fill="#de2910" d="M0 0h24v16H0z"/>'+stella(4.5,4.5,2.6,'#ffde00')+[[8.6,1.8],[10.2,3.4],[10.2,5.8],[8.6,7.4]].map(p=>stella(p[0],p[1],.9,'#ffde00')).join('')],
 ja:['日本語','<path fill="#fff" d="M0 0h24v16H0z"/><circle cx="12" cy="8" r="4.8" fill="#bc002d"/>'],
 ko:['한국어','<path fill="#fff" d="M0 0h24v16H0z"/><g transform="rotate(-33.7 12 8)"><path fill="#cd2e3a" d="M8 8a4 4 0 0 1 8 0z"/><path fill="#0047a0" d="M8 8a4 4 0 0 0 8 0z"/><circle cx="10" cy="8" r="2" fill="#cd2e3a"/><circle cx="14" cy="8" r="2" fill="#0047a0"/></g><g stroke="#000" stroke-width=".7"><path d="M4 4.6l1.7-2.5M4.8 5.1l1.7-2.5M5.6 5.6l1.7-2.5M16.7 12.9l1.7-2.5M17.5 13.4l1.7-2.5M18.3 13.9l1.7-2.5M4 11.4l1.7 2.5M4.8 10.9l1.7 2.5M5.6 10.4l1.7 2.5M16.7 3.1l1.7 2.5M17.5 2.6l1.7 2.5M18.3 2.1l1.7 2.5"/></g>']};
const bandiera=k=>`<svg class="band" viewBox="0 0 24 16" aria-hidden="true">${LINGUE[k][1]}</svg>`;
const IDX=new Map(CHIAVI.map((k,i)=>[k,i])),MANCANTI=new Set();
let LG='en',DIZ_=DIZ.en;
// Onest e Avenir Next hanno solo qualche lettera greca (π, μ): per il greco si usa il font di sistema, che le ha tutte
let FONT;
const tr=s=>{if(!s||LG==='it')return s;const v=DIZ_?.[IDX.get(s)];if(v===undefined){MANCANTI.add(s);return s}return v};
const trx=(s,x)=>tr(s).replace('{x}',x),dec=s=>/^(en|zh|ja|ko|hi|ar)$/.test(LG)?s:s.replace('.',',');
// testi composti dal codice nuovo
const SCRITTI=['Fasi','Fasi del battito','{x} battiti al minuto','Nessun battito efficace','Invia segnalazione','Invio in corso…','Descrivi l’errore prima di inviare.','Invio non riuscito. Il testo è ancora qui: controlla la connessione e riprova.','Sono arrivate troppe segnalazioni in poco tempo. Il testo è ancora qui: riprova più tardi.','Inviala dal tuo account GitHub'];
// testi fissi della pagina: raccolti una volta in italiano, riscritti a ogni cambio di lingua
const FISSI=[];
function raccogli(){const bl='.guida p,.guida li,.guida h3,.guida dt,.guida dd';document.querySelectorAll(bl).forEach(e=>{const h=e.innerHTML.trim();FISSI.push([h,v=>e.innerHTML=v])});
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const e=n.parentElement;if(e.closest(bl+',script,style,#load,#labels,#passi,#mom-t,[data-lingue]'))continue;const m=n.data.match(/^(\s*)([\s\S]*?)(\s*)$/),q=n;if(!/\p{L}/u.test(m[2]))continue;FISSI.push([m[2],v=>q.data=m[1]+v+m[3]])}
 document.querySelectorAll('[aria-label]').forEach(e=>FISSI.push([e.getAttribute('aria-label'),v=>e.setAttribute('aria-label',v)]));document.querySelectorAll('[title]').forEach(e=>FISSI.push([e.title,v=>e.title=v]));
 FISSI.push(['Dal cuore all’ECG: un battito in 3D',v=>document.title=tr('ECG da zero')+' | '+v],['Guarda un cuore in 3D attivarsi e contrarsi mentre l’ECG si scrive: 21 ritmi, 12 derivazioni e una spiegazione per ogni momento del battito.',v=>document.querySelector('meta[name=description]').content=v])}
function usaLingua(k){LG=LINGUE[k]&&(k==='it'||DIZ[k])?k:'en';DIZ_=DIZ[LG];FONT=LG==='el'?'system-ui,"Segoe UI",Roboto,sans-serif':'Testo,"Avenir Next","Segoe UI",Roboto,system-ui,sans-serif';document.documentElement.lang=LG==='zh'?'zh-Hans':LG==='pt'?'pt-BR':LG;for(const[s,f]of FISSI)f(tr(s))}
// lingua: quella del link, poi quella scelta a mano, poi la prima del browser che l'app conosce, infine l'inglese
const linguaBrowser=()=>{for(const l of navigator.languages?.length?navigator.languages:[navigator.language||'']){const k=l.toLowerCase().split('-')[0];if(LINGUE[k]&&(k==='it'||DIZ[k]))return k}return'en'};
{let k=linguaBrowser();try{k=JSON.parse(localStorage.getItem('cuore-ecg-2'))?.lingua||k}catch{}const h=new URLSearchParams(location.hash.slice(1)).get('lang');raccogli();usaLingua(LINGUE[h]?h:k)}

// ------------------------------------------------------------------ meccanica
const VK=[[0,.80],[125,.815],[185,.92],[235,1],[305,1],[360,.80],[430,.58],[510,.44],[578,.40],[655,.40],[700,.56],[765,.74],[815,.79],[860,.80]];
const VS=VK.map((k,i)=>{const a=VK[(i-1+VK.length)%VK.length],b=VK[(i+1)%VK.length];if(i===0||i===VK.length-1)return .0001;const d0=(k[1]-a[1])/(k[0]-a[0]),d1=(b[1]-k[1])/(b[0]-k[0]);return d0*d1<=0?0:2*d0*d1/(d0+d1)});
function volume(t){let i=1;while(i<VK.length-1&&t>VK[i][0])i++;const a=VK[i-1],b=VK[i],h=b[0]-a[0],u=(t-a[0])/h;
  return a[1]*(1+2*u)*(1-u)**2+VS[i-1]*h*u*(1-u)**2+b[1]*u*u*(3-2*u)+VS[i]*h*u*u*(u-1)}
// Mitrale: si apre del tutto nel riempimento rapido e con la spinta atriale, nel mezzo galleggia socchiusa.
// La chiude la pressione del ventricolo, circa 30 ms dopo l'inizio del QRS; press: pressione che gonfia i lembi (0-1)
const mitral=t=>{const x=t<200?t+RR:t;return (1-sst(250,276,t)+sst(652,680,t))*(1-.38*(sst(745,830,x)-sst(945,1000,x))-.22*(t<400?sst(195,245,t):0))};
const press=t=>sst(250,312,t)-sst(585,655,t);
const aortic=t=>sst(300,318,t)-sst(566,584,t);
const atrialC=t=>sst(115,185,t)-sst(195,275,t);
const LVL=7.95;

// ------------------------------------------------------------------ superfici scolpite (Blender), incorporate e compresse
async function forme(){const b=atob(FORME_B64),c=new Uint8Array(b.length);for(let i=0;i<c.length;i++)c[i]=b.charCodeAt(i);
  const u=new Uint8Array(await new Response(new Blob([c]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),G={};
  for(const k in FORME_META){if(k==='sezione')continue;const q=mesh(FORME_META[k],u),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(q.V,3));g.setAttribute('normal',new THREE.BufferAttribute(q.N,3));g.setAttribute('aO',new THREE.BufferAttribute(q.AO,1));if(q.E)g.setAttribute('aE',new THREE.BufferAttribute(q.E,1));g.setIndex(new THREE.BufferAttribute(q.I,1));G[k]=g}
  const {k:K,p,f:pf_}=FORME_META.sezione,d=new Uint8Array(K*K*4);for(let c=0;c<4;c++)for(let j=0;j<K;j++){let q=0;for(let i=0;i<K;i++){q=(q+u[p+c*K*K+j*K+i])&255;d[(j*K+i)*4+c]=q}}
  const t=new THREE.DataTexture(d,K,K,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;G.sezione=t;
  const d2=new Uint8Array(K*K);for(let j=0;j<K;j++){let q=0;for(let i=0;i<K;i++){q=(q+u[pf_+j*K+i])&255;d2[j*K+i]=q}}const t2=new THREE.DataTexture(d2,K,K,THREE.RedFormat);t2.minFilter=t2.magFilter=THREE.LinearFilter;t2.needsUpdate=true;G.sezione2=t2;return G}

// ------------------------------------------------------------------ proporzioni da TAC
// I ventricoli del calcolo restano sulla geometria di model.js, gli atri sono quelli della TAC; il disegno si sposta, punto per punto, verso il cuore medio da TAC.
// Colori e taglio leggono la posizione a riposo (vRest), quindi ogni punto porta con sé la sua attivazione.
const TK=TAC.c.length/3,TI=1/(2*TAC.s*TAC.s);
// I centri stanno su una griglia: la gaussiana si scompone per asse, e la somma si fa prima lungo z, poi y, poi x (pochi esponenziali per punto invece di uno per centro).
const TG=[0,1,2].map(e=>{const v=[...new Set(TAC.c.filter((_,i)=>i%3===e))].sort((a,b)=>a-b);return{v:Float64Array.from(v),d:new Float64Array(v.length),x:new Float64Array(v.length)}});
const TW=[],TO=new Float64Array(3); // TW: per ogni x le righe y con le sole z occupate, coi pesi
TG[0].v.forEach((x,i)=>{TW[i]=[];TG[1].v.forEach((y,j)=>{const r=[];for(let k=0;k<TK;k++)if(TAC.c[k*3]===x&&TAC.c[k*3+1]===y)r.push([TG[2].v.indexOf(TAC.c[k*3+2]),TAC.w[k*3],TAC.w[k*3+1],TAC.w[k*3+2]]);if(r.length)TW[i].push({j,z:Uint8Array.from(r,q=>q[0]),w:Float64Array.from(r.flatMap(q=>q.slice(1)))})})});
function tacIn(px,py,pz,J){for(let k=0;k<3;k++){const g=TG[k],q=k===0?px:k===1?py:pz,v=g.v,D=g.d,E=g.x;for(let i=0;i<v.length;i++){const d=q-v[i];D[i]=d;E[i]=Math.exp(-d*d*TI)}}
 const ex=TG[0].x,ey=TG[1].x,ez=TG[2].x,dx=TG[0].d,dy=TG[1].d,dz=TG[2].d;let x=0,y=0,z=0,j0=0,j1=0,j2=0,j3=0,j4=0,j5=0,j6=0,j7=0,j8=0;
 for(let i=0;i<TW.length;i++){const R=TW[i],a=ex[i],da=dx[i];let u=0,v=0,w=0,uy=0,vy=0,wy=0,uz=0,vz=0,wz=0;
  for(let r=0;r<R.length;r++){const q=R[r],Z=q.z,W=q.w,b=ey[q.j],db=dy[q.j];let s=0,t=0,o=0,sz=0,tz=0,oz=0;
   if(J)for(let k=0,m=0;k<Z.length;k++,m+=3){const e=ez[Z[k]],d=dz[Z[k]],A=W[m]*e,B=W[m+1]*e,C=W[m+2]*e;s+=A;t+=B;o+=C;sz+=A*d;tz+=B*d;oz+=C*d}
   else for(let k=0,m=0;k<Z.length;k++,m+=3){const e=ez[Z[k]];s+=W[m]*e;t+=W[m+1]*e;o+=W[m+2]*e}
   s*=b;t*=b;o*=b;u+=s;v+=t;w+=o;if(J){uy+=s*db;vy+=t*db;wy+=o*db;uz+=sz*b;vz+=tz*b;wz+=oz*b}}
  u*=a;v*=a;w*=a;x+=u;y+=v;z+=w;if(J){j0+=u*da;j3+=v*da;j6+=w*da;j1+=uy*a;j4+=vy*a;j7+=wy*a;j2+=uz*a;j5+=vz*a;j8+=wz*a}}
 TO[0]=x;TO[1]=y;TO[2]=z;if(J){const k=-2*TI;J[0]=k*j0;J[1]=k*j1;J[2]=k*j2;J[3]=k*j3;J[4]=k*j4;J[5]=k*j5;J[6]=k*j6;J[7]=k*j7;J[8]=k*j8}return TO}
const tac=p=>{const o=tacIn(p[0],p[1],p[2]);return[o[0],o[1],o[2]]};
const JT=new Float64Array(9);
// Per valvole e corde, che cambiano forma a ogni fotogramma: lo spostamento è liscio (gaussiane larghe 2,6 cm), quindi si legge su una griglia
// a passo h e si interpola. I nodi si calcolano con tacIn la prima volta che servono; fuori dalla scatola lo·hi vale il calcolo esatto.
function griglia(lo,hi,h){const n=lo.map((v,c)=>Math.ceil((hi[c]-v)/h)+1),[nx,ny,nz]=n,sy=nx*3,sz=sy*ny,V=new Float32Array(sz*nz).fill(NaN),o=new Float64Array(3);
 const nodo=(i,j,k)=>{const q=k*sz+j*sy+i*3;if(V[q]!==V[q])V.set(tacIn(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h),q)};
 return(x,y,z)=>{const a=(x-lo[0])/h,b=(y-lo[1])/h,c=(z-lo[2])/h,i=Math.floor(a),j=Math.floor(b),k=Math.floor(c);if(!(i>=0&&j>=0&&k>=0&&i<nx-1&&j<ny-1&&k<nz-1))return tacIn(x,y,z);
  const q=k*sz+j*sy+i*3;for(let e=0;e<8;e++){const w=q+(e&1)*3+(e>>1&1)*sy+(e>>2)*sz;if(V[w]!==V[w])nodo(i+(e&1),j+(e>>1&1),k+(e>>2))}
  const u=a-i,v=b-j,w=c-k,u1=1-u,v1=1-v,w1=1-w,p0=u1*v1*w1,p1=u*v1*w1,p2=u1*v*w1,p3=u*v*w1,p4=u1*v1*w,p5=u*v1*w,p6=u1*v*w,p7=u*v*w;
  for(let m=0;m<3;m++){const r=q+m,s=r+sz;o[m]=V[r]*p0+V[r+3]*p1+V[r+sy]*p2+V[r+sy+3]*p3+V[s]*p4+V[s+3]*p5+V[s+sy]*p6+V[s+sy+3]*p7}return o}}
// come computeVertexNormals di three, ma direttamente sugli array: nelle valvole si rifà a ogni fotogramma
function normali(g){const P=g.attributes.position.array,N=g.attributes.normal.array,I=g.index.array;N.fill(0);
 for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,bx=P[b],by=P[b+1],bz=P[b+2],ux=P[c]-bx,uy=P[c+1]-by,uz=P[c+2]-bz,vx=P[a]-bx,vy=P[a+1]-by,vz=P[a+2]-bz,x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  N[a]+=x;N[a+1]+=y;N[a+2]+=z;N[b]+=x;N[b+1]+=y;N[b+2]+=z;N[c]+=x;N[c+1]+=y;N[c+2]+=z}
 for(let i=0;i<N.length;i+=3){const x=N[i],y=N[i+1],z=N[i+2],l=1/(Math.sqrt(x*x+y*y+z*z)||1);N[i]=x*l;N[i+1]=y*l;N[i+2]=z*l}}
// attributi: aD spostamento, aM correzione della normale (cofattori della matrice jacobiana)
function conTac(g,da=0,a_=g.attributes.position.count){const P=g.attributes.position,N=g.attributes.normal,n=P.count,J=JT;let D=g.userData.D,M=g.userData.M;if(!da){D=g.userData.D=new Float32Array(n*3);M=g.userData.M=new Float32Array(n*3)}for(let i=da;i<a_;i++){const d=tacIn(P.getX(i),P.getY(i),P.getZ(i),N?J:null);D[i*3]=d[0];D[i*3+1]=d[1];D[i*3+2]=d[2];if(!N)continue;
  const a=J[0]+1,b=J[1],c=J[2],e=J[3],f=J[4]+1,h=J[5],k=J[6],l=J[7],m=J[8]+1,x=N.getX(i),y=N.getY(i),z=N.getZ(i),X=(f*m-h*l)*x+(h*k-e*m)*y+(e*l-f*k)*z,Y=(c*l-b*m)*x+(a*m-c*k)*y+(b*k-a*l)*z,Z=(b*h-c*f)*x+(c*e-a*h)*y+(a*f-b*e)*z,q=Math.hypot(X,Y,Z)||1;M[i*3]=X/q-x;M[i*3+1]=Y/q-y;M[i*3+2]=Z/q-z}
  if(a_===n){g.setAttribute('aD',new THREE.BufferAttribute(D,3));g.setAttribute('aM',new THREE.BufferAttribute(M,3));g.userData={}}return g}
const ridice=(g,p)=>{const a=g.attributes.aD;for(let i=0;i<a.count;i++)a.array.set(tacIn(p[i*3],p[i*3+1],p[i*3+2]),i*3);a.needsUpdate=true}; // valvole e corde, che cambiano forma

// ------------------------------------------------------------------ calcolo
const step=async s=>{$('load-t').textContent=tr(s);await pause()};
async function start(){
await step('Propago l’impulso nel muscolo…');const H=heartModel();
await step('Ricavo le 12 derivazioni…');const E0=computeECG(H),{S,dt,nT}=E0;
// Scenario = un tratto di tempo che si ripete, con il suo tracciato e la sua meccanica. Il battito normale è il primo.
let SC={id:'normale',L:RR,single:true,S,mech:t=>({v:volume(t),m:mitral(t),a:aortic(t),c:atrialC(t),p:press(t),sys:t>300&&t<660?1:0}),
  ev:t=>({v:[{o:0,m:H}],a:[{o:0,m:H}]}),cond:t=>[t,t,t,t,t],bands:[[48,164,'P'],[164,T_QRS,'PQ'],[T_QRS,306,'QRS'],[306,400,'ST'],[400,592,'T']]};
const NORM=SC;
const at=(a,t)=>{const n=a.length,x=clamp(((t%SC.L+SC.L)%SC.L)/dt,0,n-1.001),i=x|0;return a[i]+(a[i+1]-a[i])*(x-i)};
const dip=t=>[at(SC.S.X,t),at(SC.S.Y,t),at(SC.S.Z,t)];
let dMax=0;for(let i=0;i<nT;i++)dMax=Math.max(dMax,Math.hypot(S.X[i],S.Y[i],S.Z[i]));
const VSC=8.2/dMax, C=[1.7,-1.1,2.3];
// assi delle derivazioni
const ang=d=>[Math.cos(d*Math.PI/180),-Math.sin(d*Math.PI/180),0];
const AXS={D1:ang(0),D2:ang(60),D3:ang(120),aVR:ang(-150),aVL:ang(-30),aVF:ang(90)};
for(let i=1;i<=6;i++)AXS['V'+i]=V3.norm(V3.sub(ELE['V'+i],C));
// onda che si avrebbe con la sola proiezione geometrica (scala ai minimi quadrati)
const proj=S=>{const o={},n=S.X.length;for(const l of LEADS){const u=AXS[l],p=new Float32Array(n);let a=0,b=0;for(let i=0;i<n;i++){p[i]=S.X[i]*u[0]+S.Y[i]*u[1]+S.Z[i]*u[2];a+=p[i]*S[l][i];b+=p[i]*p[i]}const k=Math.max(a/b,0);o[l]=p.map(v=>v*k)}return o};
SC.PROJ=proj(S);

// ------------------------------------------------------------------ scena
await step('Modello il cuore…');const FO=await forme();
const cv=$('stage'),box=$('stage-box');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=.92;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,2,900);
const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.45;
const key=new THREE.DirectionalLight(0xfff1e2,1.7);key.position.set(14,26,34);scene.add(key);
const rim=new THREE.DirectionalLight(0x8fc4ff,.8);rim.position.set(-26,10,-22);scene.add(rim);
const ctl=new OrbitControls(cam,cv);ctl.enableDamping=true;ctl.dampingFactor=.09;ctl.minDistance=7;ctl.maxDistance=620;ctl.enablePan=true;ctl.screenSpacePanning=true;ctl.zoomToCursor=true;ctl.cursor.set(0,-35,0);ctl.maxTargetRadius=95;

// texture 3D: tempi di attivazione, durate del potenziale d'azione, distanze
// solo colore: estende la mappa di attivazione oltre le celle del modello, a strati, così copre anche i lembi di muscolo sottili della base
function dilate(src,ok,def,passi=18){const{nx,ny}=GR,o=src.slice(),m=ok.slice(),st=[1,-1,nx,-nx,nx*ny,-nx*ny],lo=nx*ny,hi=H.N-nx*ny,visto=new Uint8Array(H.N);let fr=[];for(let a=0;a<H.N;a++)if(m[a])fr.push(a);
  for(let it=0;it<passi;it++){const add=[],val=[];for(const f of fr)for(const e of st){const a=f+e;if(a<lo||a>=hi||m[a]||visto[a])continue;visto[a]=1;let s=0,c=0;for(const d of st)if(m[a+d]){s+=o[a+d];c++}add.push(a);val.push(s/c)}for(let k=0;k<add.length;k++){o[add[k]]=val[k];m[add[k]]=1}fr=add}
  for(let a=0;a<H.N;a++)if(!m[a])o[a]=def;return o}
const half=THREE.DataUtils.toHalfFloat;
function tex3(chs){const n=chs.length,d=new Uint16Array(H.N*4);for(let a=0;a<H.N;a++)for(let c=0;c<n;c++)d[a*4+c]=half(clamp(chs[c][a],-2000,2000));const t=new THREE.Data3DTexture(d,GR.nx,GR.ny,GR.nz);t.format=THREE.RGBAFormat;t.type=THREE.HalfFloatType;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t}
const okV=H.typ.map((v,a)=>v===2&&H.at[a]<1e8?1:0),okA=H.typ.map((v,a)=>v===1&&H.at[a]<1e8?1:0),zero=new Float32Array(H.N);
const mapT=new Map(); // ogni mappa di attivazione ha le sue texture: ventricoli e atri
function texOf(m,ty){const k=ty===2?'V':'A';let e=mapT.get(m);if(!e)mapT.set(m,e={});if(!e[k]){const ok=ty===2?okV:okA,q=ok.map((v,a)=>v&&m.at[a]<1e8?1:0);
  // rientro (flutter): il tempo salta da fine giro a inizio giro, e sfumare il salto disegna un fronte fermo. Si sfuma la fase, come punto su un cerchio: lì il salto non c'è
  if(m.ciclo){const f=g=>dilate(Float32Array.from(m.at,(v,a)=>q[a]?g(v/m.ciclo*2*Math.PI):0),q,0);return e[k]=tex3([dilate(Float32Array.from(m.at),q,2000),dilate(m.apd,q,140),f(Math.cos),f(Math.sin)])}
  e[k]=tex3([dilate(Float32Array.from(m.at),q,2000),dilate(m.apd,q,ty===2?300:140),m.inj&&ty===2?dilate(m.inj,q,0):zero])}return e[k]}
// stato cella per cella, per i ritmi caotici: ogni punto vicino al muscolo copia la cella più vicina
function dyn(ok){const n=new Int32Array(H.N).fill(-1);let fr=[];for(let a=0;a<H.N;a++)if(ok[a]){n[a]=a;fr.push(a)}const{nx,ny}=GR,st=[1,-1,nx,-nx,nx*ny,-nx*ny];for(let it=0;it<16;it++){const nx_=[];for(const a of fr)for(const d of st){const b=a+d;if(b>=0&&b<H.N&&n[b]<0){n[b]=n[a];nx_.push(b)}}fr=nx_}
  const ix=[];for(let a=0;a<H.N;a++)if(n[a]>=0)ix.push(a,n[a]);const d=new Uint8Array(H.N*4),t=new THREE.Data3DTexture(d,GR.nx,GR.ny,GR.nz);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return{ix:Int32Array.from(ix),d,t}}
const DY={V:dyn(okV),A:dyn(okA)};
const U={uTv:{value:0},uTa:{value:0},uTv2:{value:-999},uTa2:{value:-999},uCi:{value:0},uK:{value:0},uD:{value:0},uTw:{value:0},uA:{value:0},uCut:{value:0},uVal:{value:0},uN:{value:new THREE.Vector3()},uDa:{value:new THREE.Vector4()},uDyn:{value:new THREE.Vector2()},uG:{value:[0,0,0,0,0]},
  tV:{value:texOf(H,2)},tA:{value:texOf(H,1)},tV2:{value:texOf(H,2)},tA2:{value:texOf(H,1)},tDV:{value:DY.V.t},tDA:{value:DY.A.t},tSec:{value:FO.sezione},tSec2:{value:FO.sezione2},uFet:{value:0},tFet:{value:null}};
const glv=a=>`vec3(${a.map(v=>v.toFixed(5)).join(',')})`;
const DEFORM=`
uniform float uK,uD,uTw,uA;attribute vec3 aD,aM;varying vec3 vRest;
const vec3 HO=${glv(O)},HA=${glv(AX)},HU=${glv(EU)},HW=${glv(EW)};
float prof(float s,float l,float r){float q=(max(s,0.)-${LV.cs.toFixed(2)})/l;return r*sqrt(max(0.,1.-q*q));}
vec3 squeeze(vec3 p,vec3 c,vec3 r,float a){float d=length((p-c)/r);return c+(p-c)*(1.-.15*a*(1.-smoothstep(1.02,1.5,d)));}
vec3 deform(vec3 p){
  vec3 p0=p;p=squeeze(p,${glv(RA.c)},${glv(RA.r)},uA);p=squeeze(p,${glv(LA.c)},${glv(LA.r)},uA);
  vec3 d=p-HO;float s=dot(d,HA),u=dot(d,HU),w=dot(d,HW),r=length(vec2(u,w));
  float wv=smoothstep(-1.8,.4,s),k=uK*wv,re=prof(s,${LV.li.toFixed(2)},${LV.ri.toFixed(2)}),rp=max(prof(s,${LV.le.toFixed(2)},${LV.re.toFixed(2)}),re+.001);
  float c=k*re*re,q=r<re?r*sqrt(1.-k):(r<rp?sqrt(max(0.,r*r-c)):sqrt(max(0.,rp*rp-c))+(r-rp)*(1.-.45*k));
  float f=q/max(r,1e-4),an=uTw*wv*(s/8.-.35),ca=cos(an),sa=sin(an);
  float u2=(u*ca-w*sa)*f,w2=(u*sa+w*ca)*f;
  s+=uD*(s>0.?clamp(1.-s/8.8,0.,1.):smoothstep(-6.5,0.,s));
  return mix(p0,HO+HA*s+HU*u2+HW*w2,(1.-smoothstep(6.,8.5,r))*max(smoothstep(1.25,2.3,length(p0.xz-vec2(2.05,mix(-3.65,-2.5,smoothstep(1.,-7.,p0.y))))),smoothstep(6.8,7.8,p0.y))*(1.-(1.-smoothstep(-1.2,.3,p0.x))*(1.-smoothstep(-4.8,-2.2,p0.y))));} // aorta discendente e cava inferiore restano ferme
vec3 deformN(vec3 p,vec3 n){vec3 a=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,a);vec3 o=deform(p);return normalize(cross(deform(p+a*.05)-o,deform(p+b*.05)-o));}
`;
const ELEC=`
uniform float uTv,uTa,uTv2,uTa2,uCi,uCut,uVal,uFet;uniform sampler2D tFet;varying vec3 vTac;uniform vec2 uDyn;uniform vec4 uDa;uniform vec3 uN;uniform highp sampler3D tV,tA,tV2,tA2,tDV,tDA;uniform sampler2D tSec,tSec2;varying vec3 vRest;varying float vO,vE,vV;
const vec3 GO=vec3(${GR.x0.toFixed(3)},${GR.y0.toFixed(3)},${GR.z0.toFixed(3)}),GS=vec3(${(GR.nx*GR.h).toFixed(3)},${(GR.ny*GR.h).toFixed(3)},${(GR.nz*GR.h).toFixed(3)});
vec3 uvw(vec3 p){return (p-GO+${(GR.h/2).toFixed(4)})/GS;}
float hash(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
// x: quanto è depolarizzato, y: fronte che avanza, z: ricarica in corso
vec3 state(float uT,float at,float apd,float tau,float nu){float u=uT-at,up=1./(1.+exp(clamp(-u/2.,-30.,30.))),e=pow(1.+exp(clamp((u-apd)/tau,-30.,30.)),-nu);
  return vec3(up*e,exp(-pow((u-1.)/3.4,2.)),up*4.*e*(1.-e)*smoothstep(.02,.3,1.-e));}
vec3 stV(vec3 p,out float inj){vec4 A=texture(tV,p);inj=A.z;if(uDyn.x>.5)return texture(tDV,p).xyz;vec4 B=texture(tV2,p);return max(state(uTv,A.x,A.y+uDa.x,${PAR.tau.toFixed(1)},${PAR.nu.toFixed(3)}),state(uTv2,B.x,B.y+uDa.y,${PAR.tau.toFixed(1)},${PAR.nu.toFixed(3)}));}
vec3 stA(vec3 p){if(uDyn.y>.5)return texture(tDA,p).xyz;vec4 A=texture(tA,p);
  if(uCi>0.){if(uTa<-900.)return vec3(0.);float u=mod(uTa-atan(A.w,A.z)/6.2831853*uCi,uCi),d=A.y+uDa.z;return max(state(u,0.,d,30.,${PAR.nu.toFixed(3)}),max(state(u-uCi,0.,d,30.,${PAR.nu.toFixed(3)}),state(u+uCi,0.,d,30.,${PAR.nu.toFixed(3)})));}
  vec4 B=texture(tA2,p);return max(state(uTa,A.x,A.y+uDa.z,30.,${PAR.nu.toFixed(3)}),state(uTa2,B.x,B.y+uDa.w,30.,${PAR.nu.toFixed(3)}));}
void paint(vec3 st,float inj,inout vec3 col,inout vec3 em){
  vec3 on=vec3(.80,.20,.015),re=vec3(.05,.20,.62);
  float ij=smoothstep(.15,.6,inj);col=mix(col,vec3(.13,.055,.19),ij*.85);float k=1.-.62*ij;
  col=mix(col,on,st.x*.80*k);col=mix(col,re,st.z*.78*k);
  em+=(on*st.x*.16*(1.-st.z)+re*st.z*.16)*k+vec3(1.,.74,.26)*st.y*.95*(1.-.5*ij);}
// fibre muscolari: striature elicoidali attorno all'asse del cuore (rumore periodico nell'angolo)
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float pn(vec2 p,vec2 m){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,m),b=mod(i+1.,m);return mix(mix(h2(a),h2(vec2(b.x,a.y)),f.x),mix(h2(vec2(a.x,b.y)),h2(b),f.x),f.y);}
float fib(vec3 p){vec3 d=p-vec3(${O.map(v=>v.toFixed(4)).join(',')});float s=dot(d,vec3(${AX.map(v=>v.toFixed(5)).join(',')})),t=atan(dot(d,vec3(${EW.map(v=>v.toFixed(5)).join(',')})),dot(d,vec3(${EU.map(v=>v.toFixed(5)).join(',')})))/6.2831853+.5;
  return pn(vec2(t*16.+s*.35,s*5.+t*70.),vec2(16.,70.))*.6+pn(vec2(t*34.,s*11.+t*150.),vec2(34.,150.))*.4;}
`;
const fl=v=>v.toFixed(4),QUOTA=`
float quota(float s,float t,float cr){float f=smoothstep(2.6,.2,s),b=f*(-.65*exp(-pow((t-.7)/1.7,2.))+.35*exp(-pow((t+4.)/1.6,2.)));vec2 a=vec2(${fl(AOC[0][1])},${fl(AOC[0][2])});
  ${AOC.slice(1).map((q,i)=>`a=mix(a,vec2(${fl(q[1])},${fl(q[2])}),clamp((s-(${fl(AOC[i][0])}))/(${fl(q[0]-AOC[i][0])}),0.,1.));`).join('')}
  float k=smoothstep(-.4,-1.4,s);return mix(b,a.y,(1.-smoothstep(.8+.75*k,1.75+.55*k,max(a.x-t,(t-a.x)*(1.45-.45*k))))*smoothstep(2.4,-.1,s)*(cr+(1.-cr)*smoothstep(2.6,2.2,t-a.x)));}
bool via(vec3 p,float cr){vec3 d=p-HOc;return dot(d,uN)>quota(dot(d,${glv(AX)}),dot(d,${glv(TD)}),cr);}`;
// vista dal piano delle valvole: atri tolti poco sopra gli anelli AV, aorta e polmonare tagliate sopra le commessure (quote nello spazio della TAC)
const PV=SEMIL.piani,sopra=k=>`dot(vTac-${glv(PV[k].c)},${glv(PV[k].n)})`,SOPRA={
  av:`{float a=${sopra('mi')},b=${sopra('tr')},k=clamp(dot(vTac-${glv(PV.mi.c)},${glv(V3.sub(PV.tr.c,PV.mi.c))})/${V3.dot(V3.sub(PV.tr.c,PV.mi.c),V3.sub(PV.tr.c,PV.mi.c)).toFixed(4)},0.,1.);hv=mix(a,b,k*k*(3.-2.*k))+.10;}`,
  ao:`hv=distance(vTac,${glv(PV.ao.c)})>3.6?1.:${sopra('ao')}+.012;`,pu:`hv=distance(vTac,${glv(PV.pu.c)})>3.4?1.:${sopra('pu')}+.012;`};
SOPRA.grasso=SOPRA.av+`if(distance(vTac,${glv(PV.pu.c)})<4.2)hv=min(hv,${sopra('pu')}+.7);`;
// sbocco del seno coronarico nell'atrio destro: foro ellittico nella parete (v2/forme/seno_coronarico.js), nello spazio della TAC
const SENO={c:[-.8673,-2.6278,1.0114],n:[-.6739,.6727,.3054],t:[-.5931,-.7391,.3194],b:[.4406,.0341,.8971],a:.43,l:.29},FORO=`vec3 sd=vTac-${glv(SENO.c)};float sn=dot(sd,${glv(SENO.n)}),sr=length(vec2(dot(sd,${glv(SENO.t)})/${SENO.a.toFixed(3)},dot(sd,${glv(SENO.b)})/${SENO.l.toFixed(3)}));`;
// teste dei muscoli papillari: in punta il muscolo diventa tessuto fibroso, chiaro, e da lì nascono le corde
const TESTE=[...LVPAP,...RVPAP].flatMap(q=>q.tips.map(toW));
const heartMats=[];
function heartMat(kind,opt){ // 0 ventricoli, 1 atri, 2 passivo, 3 sezione, 4 grasso
  const{corda,imb,noAO,tagX,atr,aor,orlo,intero,pieno,intima,velo,piano,seno,...o2}=opt,m=new THREE.MeshPhysicalMaterial({roughness:.46,clearcoat:.4,clearcoatRoughness:.38,side:THREE.DoubleSide,...o2});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aO,aE,aV;varying float vO,vE,vV;varying vec3 vTac;\n'+DEFORM).replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(deformN(position,normal)+aM);').replace('#include <begin_vertex>',`vRest=position;vTac=position+aD;vV=${corda?'aV':'0.'};vO=${kind===3||opt.noAO?'1.':'aO'};vE=${kind===4?'aE':'1.'};vec3 transformed=deform(position)+aD;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+ELEC)
     .replace('#include <clipping_planes_fragment>',(kind===3?`vec2 sq=vec2((dot(vRest-HOc,${glv(AX)})-(${SEC.s0.toFixed(2)}))/${SEC.ds.toFixed(2)},(dot(vRest-HOc,${glv(TD)})-(${SEC.t0.toFixed(2)}))/${SEC.dt.toFixed(2)});vec4 sdv=(texture2D(tSec,sq)*255.-128.)/127.*.5;float dV=sdv.x,dA=sdv.y,dP=sdv.z,dW=sdv.w,dF=(texture2D(tSec2,sq).x*255.-128.)/127.*.5;${opt.atr?'dV=dP=dW=9.;':'dA=9.;'}float dM=min(dV,dA);if(sq.x<.002||sq.y<.002||sq.x>.998||sq.y>.998||min(min(dM,dP),min(dW,dF))>0.0)discard;bool fbr=dF<0.;bool ves=dW<0.&&dM>0.,fat=!ves&&dM>0.;`:kind===5?`vec4 fe=texture2D(tFet,(vTac.xz-vec2(${fl(FETTA.x)},${fl(FETTA.z)}))/${fl(FETTA.l)});if(max(fe.r,max(fe.g,fe.b))<.5)discard;`:`if(uFet>.5&&vTac.y<${fl(FETTA_Y)})discard;`+(opt.intero?'':corda?'if(uCut>.5&&vV>.5)discard;':opt.orlo?'if(!via(vRest,1.))discard;':'if(uCut>.5&&(via(vRest,'+(kind===1?'0.':'1.')+')'+(opt.tagX?'||true':'')+')'+(opt.aor?`&&vRest.z>-1.&&dot(vRest-${glv(FIN.c)},${glv(FIN.n)})<0.`:'')+')discard;'))+(aor&&!noAO?`if(${sopra('ao')}<-1.66&&distance(vTac,${glv(PV.ao.c)})<3.2)discard;`:'')+(imb?`if(${sopra('pu')}<.22&&distance(vTac,${glv(PV.pu.c)})<3.2)discard;`:'')+(seno?`{${FORO}if(${{foro:'sr<1.&&abs(sn)<.5',vena:'sn<.7&&(sr<1.?sn>-.10:sr<2.4&&sn>-.13)',grasso:'sr<1.4&&sn>-.62&&sn<.5'}[seno]})discard;}`:'')+(piano?`if(uVal>.5){float hv=0.;${SOPRA[piano]}if(hv>0.)discard;}`:'')+'\n#include <clipping_planes_fragment>')
     .replace('void main() {',`const vec3 HOc=${glv(O)};${kind===0?`const vec3 TESTE[${TESTE.length}]=vec3[${TESTE.length}](${TESTE.map(glv).join(',')});`:''}${QUOTA}\nvoid main() {`)
     .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 elE=vec3(0.);float nz=noise(vRest*2.3)*.6+noise(vRest*vec3(9.,5.,9.))*.4,fb=${kind===0||kind===4||kind===3||kind===5?'fib(vRest)':'nz'},inj=0.;vec3 st;`+(kind===2?'diffuseColor.rgb*=.86+.28*nz;':`
      ${kind===4?'vec3 fatC=diffuseColor.rgb*(.78+.44*nz);diffuseColor.rgb=vec3(.254,.030,.022);':''}
      diffuseColor.rgb*=${kind===1?'.80+.42*nz':kind===3||kind===5?'(.70+.42*fb+.22*nz)*(1.-.30*smoothstep(.62,.74,noise(vRest*vec3(4.,9.,6.))))':'.62+.42*fb+.34*nz'};`+
      (kind===1?'st=stA(uvw(vRest));':kind===5?'bool fev=min(fe.r,fe.g)>.7;if(fev||fe.b>.5){diffuseColor.rgb=(fev?vec3(.66,.46,.38):vec3(.62,.42,.17))*(.8+.4*nz);st=vec3(0.);}else if(fe.r>=fe.g)st=stV(uvw(vRest),inj);else st=stA(uvw(vRest));':kind===3?'if(dV<dA)st=stV(uvw(vRest),inj);else st=stA(uvw(vRest));if(fat){diffuseColor.rgb=vec3(.62,.42,.17)*(.8+.4*nz);st=vec3(0.);inj=0.;}if(ves){diffuseColor.rgb=vec3(.62,.36,.30);st=vec3(0.);inj=0.;}if(fbr){diffuseColor.rgb=vec3(.80,.76,.66)*(.9+.2*nz);st=vec3(0.);inj=0.;}':'st=stV(uvw(vRest),inj);')+
      `paint(st,inj,diffuseColor.rgb,elE);`+(kind===5?'':`if(uFet>.5){float pf=.16+.5*exp((${fl(FETTA_Y)}-vTac.y)/1.1);diffuseColor.rgb*=pf;elE*=pf;}`)+(kind===3?'float ed=(fbr?0.:smoothstep(-.055,-.015,min(min(dM,dP),dW)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.72,.62),ed*.55);elE*=1.-.5*ed;':'')+(kind===4?'float th=smoothstep(.015,.13,vE);diffuseColor.rgb=mix(diffuseColor.rgb,fatC,th);elE*=1.-th;':''))+
      (kind===0?`{float dp=9.;for(int i=0;i<${TESTE.length};i++)dp=min(dp,distance(vRest,TESTE[i]));float te=smoothstep(.46,.10,dp+(nz-.5)*.22);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.60,.50)*(.86+.28*nz),te*.88);elE*=1.-te;}`:'')+`float ao=mix(uVal>.5?.62:.30,1.,smoothstep(0.,.85,vO));diffuseColor.rgb*=ao;elE*=mix(.6,1.,ao);`+(aor?`if(${noAO?'true':'!gl_FrontFacing'}){float os=min(distance(vRest,${glv(SEMIL.osti[0])}),distance(vRest,${glv(SEMIL.osti[1])}));diffuseColor.rgb*=mix(.10,1.,smoothstep(.17,.25,os));}`:'')+(piano==='av'||piano==='grasso'?`if(uVal>.5&&!gl_FrontFacing){diffuseColor.rgb=${piano==='av'?'vec3(.72,.34,.27)*(.85+.3*nz)':'vec3(.70,.50,.24)*(.8+.4*nz)'};elE*=0.;}`:'')+(velo?'{float fr=abs(dot(normalize(vNormal),normalize(vViewPosition)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.27,.22),.34*fr*fr*(.75+.5*nz));}':'')+(seno==='vena'?`if(!gl_FrontFacing){${FORO}diffuseColor.rgb*=mix(.35,.8,smoothstep(-.45,-.1,sn));}`:'')+(pieno?'if(!gl_FrontFacing)diffuseColor.rgb=vec3(.66,.50,.40);':'')+(intima?`{vec3 ra=vRest-${glv(RP.an.aortica.c)};float za=dot(ra,${glv(RP.an.aortica.n)});diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.44,.36)*(.86+.28*nz),smoothstep(.0,.16,za)*(1.-smoothstep(1.7,1.9,length(ra-za*${glv(RP.an.aortica.n)}))));}`:''))
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {float hb=${kind===3||kind===5?'nz*.012':kind===0?'fb*.030+nz*.018':kind===4?'mix(fb*.03,nz*.06,smoothstep(.015,.13,vE))':'nz*.022'};vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt_=dot(sx,r1);vec3 gg=sign(dt_)*(dFdx(hb)*r1+dFdy(hb)*r2);float kk=smoothstep(.10,.02,length(sx));normal=normalize(abs(dt_)*normal-gg*kk);}`+(piano==='av'||piano==='grasso'?'if(uVal>.5&&!gl_FrontFacing)normal=normalize(vViewPosition);':'')+(pieno?'if(!gl_FrontFacing)normal=normalize(vViewPosition);':''))
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=elE;')};
  m.customProgramCacheKey=()=>'k'+kind+(corda?'c':'')+(imb?'m':'')+(noAO?'n':'')+(tagX?'x':'')+(atr?'a':'')+(aor?'o':'')+(orlo?'r':'')+(intero?'i':'')+(pieno?'p':'')+(intima?'t':'')+(velo?'v':'')+(seno||'')+(piano||'');heartMats.push(m);return m}

const heart=new THREE.Group();scene.add(heart);
const put=(k,mat)=>{const m=new THREE.Mesh(conTac(FO[k]),mat);m.frustumCulled=false;heart.add(m);return m};
const mVent=put('ventricoli',heartMat(0,{color:0x8a3029,clearcoat:.24,clearcoatRoughness:.52})),mAtr=put('atri',heartMat(1,{color:0x9a4038,seno:'foro'}));const mFib=put('fibroso',heartMat(2,{color:0xe0d8c6,roughness:.5,intima:true}));const mGra=put('grasso',heartMat(4,{color:0xd6ac6a,roughness:.55,seno:'grasso'}));
const ART=0xb8453c,VEN=0x4d628f;put('aorta',heartMat(2,{color:ART,roughness:.5,aor:true,piano:'ao'}));put('polmonare',heartMat(2,{color:0x5a6ea6,roughness:.5,tagX:true,imb:true,piano:'pu'}));const VENOSI=[put('cave',heartMat(2,{color:VEN,roughness:.5,intero:true})),put('vene_polmonari',heartMat(2,{color:0xa8504a,roughness:.5}))];
put('arterie',heartMat(2,{color:0xc2231c,roughness:.32}));put('vene',heartMat(2,{color:0x3c5196,roughness:.34,seno:'vena'}));
// orlo dello sbocco: un anello di endocardio che copre lo spessore della parete
{const nu=48,nv=10,r=.055,P=[],N=[],I=[],mix=(...k)=>SENO.c.map((v,c)=>v+SENO.t[c]*k[0]+SENO.b[c]*k[1]+SENO.n[c]*k[2]);for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu*2*Math.PI,w=j/nv*2*Math.PI,q=mix((SENO.a+r*.5+r*Math.cos(w))*Math.cos(u),(SENO.l+r*.5+r*Math.cos(w))*Math.sin(u),-.045+r*1.3*Math.sin(w));let p=q;for(let k=0;k<30;k++){const d=tac(p);p=q.map((v,c)=>v-d[c])}P.push(...p)}
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;I.push(a,b,a+1,b,b+1,a+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();g.setAttribute('aO',new THREE.Float32BufferAttribute(new Float32Array(P.length/3).fill(.9),1));const m=new THREE.Mesh(conTac(g),heartMat(1,{color:0x9a4038}));m.frustumCulled=false;mAtr.add(m)}
// piano di sezione: contiene l'asse lungo del ventricolo sinistro
U.uN.value.set(...NC);
// le due superfici del taglio si vedono solo nello spaccato: si calcolano a piccoli passi dopo l'apertura, o tutte insieme se servono prima
const TAGLI=[];function finisciTaglio(ms=Infinity){const t=performance.now();while(TAGLI.length){if(TAGLI[0]())TAGLI.shift();if(performance.now()-t>ms)break}return!TAGLI.length}
const capGeo=cr=>{const g=new THREE.PlaneGeometry(1,1,320,320),p=g.attributes.position,n=g.attributes.normal,e=.004;let da=0;TAGLI.push(()=>{const a_=Math.min(p.count,da+321);for(let i=da;i<a_;i++){const x=p.getX(i)+.5,y=p.getY(i)+.5,q=secP(x,y,cr),a=V3.sub(secP(x+e,y,cr),q),b=V3.sub(secP(x,y+e,cr),q);let m=V3.norm(V3.cross(a,b));if(V3.dot(m,NC)<0)m=V3.mul(m,-1);p.setXYZ(i,...q);n.setXYZ(i,...m)}conTac(g,da,a_);da=a_;return da===p.count});return g};
const mCap=new THREE.Group();for(const cr of[1,0]){const m=new THREE.Mesh(capGeo(cr),heartMat(3,{color:0xd88a78,roughness:.62,clearcoat:.12,atr:!cr}));m.frustumCulled=false;mCap.add(m)}// bordo superiore della finestra aortica
{const g=new THREE.BufferGeometry(),R=RP.orlo,n=R.length/2,P=[],N=[],I=[];for(let i=0;i<=n;i++)for(const k of[0,1]){P.push(...R[(i%n)*2+k]);N.push(...FIN.n)}for(let i=0;i<n;i++){const a=2*i;I.push(a,a+1,a+2,a+1,a+3,a+2)}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);const m=new THREE.Mesh(conTac(g),heartMat(2,{color:0xe0a48f,roughness:.6,noAO:true,orlo:true}));m.material.side=THREE.DoubleSide;m.frustumCulled=false;mCap.add(m)}
mCap.visible=false;heart.add(mCap);

// valvole
const valves=[];
// corde tendinee: vedi rami.js
const cordM=heartMat(2,{color:0xf0e2d0,roughness:.38,clearcoat:.5,noAO:true,corda:true});
const LEMBO={color:0xd6d0c0,roughness:.42,clearcoat:.35,noAO:true,pieno:true};
// lembi: [centro (rad), semiampiezza, lunghezza, festoni]; K = punto d'incontro dei margini a valvola chiusa
// G = anello misurato sulla TAC: centro, assi e, a ogni angolo, raggio e quota dell'attacco
const PASSO_V=.1; // cm
function valve(G,LM,kind,tips,K=[0,0]){const AVk=kind==='AV',ctr=G.c,N=vec(G.n),a=vec(G.a),b=vec(G.b),giro=(L,t)=>{const n=L.length,x=((t/(2*Math.PI))%1+1)%1*n,i=x|0;return L[i%n]+(L[(i+1)%n]-L[i%n])*(x-i)};
  // colonne: ogni lembo ha i suoi vertici, così fra un lembo e l'altro resta la commessura
  const col=[];LM.forEach((l,q)=>{const n=Math.round(30*l[1]/1.05/2)*2;for(let i=0;i<=n;i++)col.push({l,q,d:(i/n*2-1),last:i===n})});
  const nc=col.length,row=13,nv=nc*row,g0=new THREE.BufferGeometry(),g=new THREE.BufferGeometry(),p=new Float32Array(nv*3),P=new Float32Array(nv*6),ix=[],I=[];for(let j=0;j<row-1;j++)for(let i=0;i<nc-1;i++){if(col[i].last)continue;const q=j*nc+i;ix.push(q,q+1,q+nc,q+1,q+nc+1,q+nc)}
  // guscio: due facce più il bordo, così il lembo ha un vero spessore (circa mezzo millimetro, di più alla radice e al margine)
  const orlo=(u,w)=>I.push(u,u+nv,w,w,u+nv,w+nv);for(let k=0;k<ix.length;k+=3)I.push(ix[k],ix[k+1],ix[k+2],ix[k]+nv,ix[k+2]+nv,ix[k+1]+nv);
  for(let i=0;i<nc-1;i++)if(!col[i].last)orlo((row-1)*nc+i,(row-1)*nc+i+1),orlo(i+1,i);
  for(let i=0;i<nc;i++)for(let j=0;j<row-1;j++){if(i===0||col[i-1].last)orlo(j*nc+i,(j+1)*nc+i);if(col[i].last)orlo((j+1)*nc+i,j*nc+i)}
  g0.setAttribute('position',new THREE.BufferAttribute(p,3));g0.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nv*3),3));g0.setIndex(ix);
  for(const[k,v]of[['position',P],['normal',new Float32Array(nv*6)],['aD',new Float32Array(nv*6)]])g.setAttribute(k,new THREE.BufferAttribute(v,3));g.setIndex(I);
  const m=new THREE.Mesh(g,heartMat(2,{...LEMBO}));m.frustumCulled=false;heart.add(m);
  const pt=[ctr,...(tips||[]).map(q=>toW(q[1]))],me=Math.max(...G.r)+.6,sposta=griglia([0,1,2].map(c=>Math.min(...pt.map(q=>q[c]))-me),[0,1,2].map(c=>Math.max(...pt.map(q=>q[c]))+me),PASSO_V);
  const cg=tips&&corde(heart,tips.map(([m,t])=>{const tip=vec(toW(t));return{tip,ax:tip.clone().sub(vec(toW(m))).normalize()}}),LM.map((l,q)=>({da:col.findIndex(c=>c.q===q),n:col.filter(c=>c.q===q).length,porta:LM.length===2&&q===0})),nc,row,cordM,LM.length*37,sposta);
  // Lembi chiusi: i margini si toccano lungo le linee fra K e le commessure e, per le valvole AV, scendono
  // accostati nel ventricolo; il corpo del lembo si gonfia verso l'atrio in proporzione alla pressione (pr).
  const forma=(o,pr)=>{const f=new Float64Array(nv*3);for(let j=0;j<row;j++)for(let i=0;i<nc;i++){const{l,d}=col[i],t=l[0]+d*l[1],w=j/(row-1),e=Math.abs(d),ct=Math.cos(t),sn=Math.sin(t),r=giro(G.r,t),zr=giro(G.z,t)*(1-w);
     const fes=AVk?(.86+.14*Math.abs(Math.cos(d*Math.PI/2*l[3])))*(1-.05*Math.sin(d*23+l[0]*5)):1,lun=l[2]*(AVk?.20+.80*Math.pow(1-e*e,.85):.55+.45*Math.pow(Math.max(0,1-e*e),.6))*fes;
     const ro=r*(1-(AVk?.30+.10*(1-e):.22)*w*Math.min(1,lun/1.3)),zo=lun*w,bo=AVk?.10*Math.sin(Math.PI*w)*(1-e*e):0;
     const wc=.68,x=Math.min(1,w/wc),y=Math.max(0,(w-wc)/(1-wc)),tc=l[0]+Math.sign(d||1)*l[1],rc=giro(G.r,tc),gap=.03*(1-e),ea=e*.97;
     // mitrale: le commessure non sono opposte, la linea di chiusura è un arco (a sorriso) e non una V
     const kl=Math.hypot(K[0],K[1])||1,mx=-K[0]/kl,my=-K[1]/kl,cx0=rc*Math.cos(tc),cy0=rc*Math.sin(tc),cm=LM.length===2?cx0*mx+cy0*my:0,e2=LM.length===2?ea*ea:ea;
     const ex=K[0]*(1-e2)+(cx0-cm*mx)*ea+cm*mx*e2+gap*Math.cos(l[0]),ey=K[1]*(1-e2)+(cy0-cm*my)*ea+cm*my*e2+gap*Math.sin(l[0]);
     // vicino all'attacco il lembo AV resta in piano: la parete atriale sporge di 1-3 mm sull'anello e non va attraversata
     const cx=r*ct*(1-x)+ex*x,cy=r*sn*(1-x)+ey*x,xb=AVk?Math.max(0,(x-.3)/.7):x,bel=Math.sin(Math.PI*Math.min(1,xb*1.04))*(1-.75*e*e),z0=1-.8*e*e;
     const zc=AVk?z0*(.62*x*x*(3-2*x)*(1-.35*pr)+.16*(1-pr)*bel-.50*pr*bel*(1-.25*Math.pow(Math.abs(Math.sin(d*Math.PI/2*l[3])),4)*(l[3]>1?1:0))+.42*y)+.08*Math.sin(Math.PI*Math.min(1,x/.3)):z0*(-.42*bel+.10*x+.2*y);
     let X=cx+((ro+bo)*ct-cx)*o,Y=cy+((ro+bo)*sn-cy)*o,z=zc+(zo-zc)*o;
     z+=zr;
     const q=vec(ctr).addScaledVector(a,X).addScaledVector(b,Y).addScaledVector(N,z);f.set([q.x,q.y,q.z],(j*nc+i)*3)}return f};
  // la forma è lineare nell'apertura e, a valvola non del tutto aperta, nella pressione: bastano tre forme (chiusa senza e con pressione, aperta) per avere tutte le altre, esatte
  const F0=forma(0,0),F1=forma(0,1),FA=forma(1,0),SP=Float64Array.from({length:row},(_,j)=>{const w=j/(row-1);return .5*(.045+.05*Math.exp(-((w/.15)**2))+.02*w*w)});
  const v={kind,last:-1,lp:-1,set(o,pr){if(Math.abs(o-this.last)<.002&&Math.abs(pr-this.lp)<.004)return;this.last=o;this.lp=pr;const k1=(1-o)*pr,k0=(1-o)-k1;for(let i=0;i<p.length;i++)p[i]=F0[i]*k0+F1[i]*k1+FA[i]*o;
     normali(g0);const N0=g0.attributes.normal.array,D=g.attributes.aD;for(let j=0;j<row;j++)for(let i=0;i<nc;i++){const k=j*nc+i,h=SP[j],d=sposta(p[k*3],p[k*3+1],p[k*3+2]);for(let c=0;c<3;c++){const x=p[k*3+c],e=N0[k*3+c]*h;P[k*3+c]=x+e;P[(k+nv)*3+c]=x-e;D.array[k*3+c]=D.array[(k+nv)*3+c]=d[c]}}
     D.needsUpdate=true;g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;normali(g);if(cg)cg(p,(1-o)*(.35+.65*pr),this.studio)}};if(cg){v.studio=true;for(const[o,q]of[[1,0],[.5,0],[0,1]])v.set(o,q);v.studio=false}valves.push(v)}
// Semilunari: tre tasche inserite a corona nei seni misurati (forme/semilunari.js). Tre forme già pronte, chiusa, a metà
// e aperta, unite da una parabola: posizione nella TAC (v) e nella geometria del calcolo (r) si muovono insieme.
const leggi=q=>{const b=atob(q.d),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const w=new Uint16Array(u.buffer),f=new Float32Array(w.length);for(let i=0;i<f.length;i++)f[i]=q.lo[i%3]+w[i]/65535*(q.hi[i%3]-q.lo[i%3]);return f};
function semilunare(S,kind){
  const V=leggi(S.v),R=leggi(S.r),n=V.length/3,nr=SEMIL.righe,nc=SEMIL.colonne,I=[],pv=new Float32Array(n),pr=new Float32Array(n),D=new Float32Array(n);
  for(let c=0;c<3;c++)for(let i=0;i<nc-1;i++)for(let j=0;j<nr;j++){const a=(c*nc+i)*nr,k=(j+1)%nr;I.push(a+j,a+nr+j,a+k,a+k,a+nr+j,a+nr+k)}
  for(let c=0;c<3;c++)for(const[i,v]of[[0,0],[nc-1,1]])for(let j=0;j<nr/2-1;j++){const a=(c*nc+i)*nr,q=[a+j,a+j+1,a+nr-1-j,a+j+1,a+nr-2-j,a+nr-1-j];I.push(...(v?q.reverse():q))} // chiude le estremità
  // le facce devono guardare fuori: se il volume racchiuso viene negativo si inverte il giro
  let vol=0;for(let k=0;k<I.length;k+=3){const[a,b,c]=[I[k]*3,I[k+1]*3,I[k+2]*3];vol+=V[a]*(V[b+1]*V[c+2]-V[b+2]*V[c+1])-V[a+1]*(V[b]*V[c+2]-V[b+2]*V[c])+V[a+2]*(V[b]*V[c+1]-V[b+1]*V[c])}
  if(vol<0)for(let k=0;k<I.length;k+=3)[I[k+1],I[k+2]]=[I[k+2],I[k+1]];
  const g=new THREE.BufferGeometry(),gv=new THREE.BufferGeometry();gv.setAttribute('position',new THREE.BufferAttribute(pv,3));gv.setIndex(I);gv.computeVertexNormals();
  g.setAttribute('position',new THREE.BufferAttribute(pr,3));g.setAttribute('normal',gv.attributes.normal);g.setAttribute('aD',new THREE.BufferAttribute(D,3));g.setIndex(I);
  const O=new Float32Array(n),W=nr/2-3;for(let k=0;k<n;k++){const j=k%nr,su=j>=nr/2,w=clamp((su?nr-2-j:j-1)/W);O[k]=su?.12+.73*Math.pow(w,.9):.55+.30*w}g.setAttribute('aO',new THREE.BufferAttribute(O,1));
  const m=new THREE.Mesh(g,heartMat(2,{...LEMBO,color:0xe6dccb,noAO:false,velo:true,pieno:false,tagX:kind==='pu'}));m.frustumCulled=false;heart.add(m);
  valves.push({kind,last:-1,set(o){if(Math.abs(o-this.last)<.002)return;this.last=o;const a=(1-o)*(1-2*o),b=4*o*(1-o),c=o*(2*o-1);for(let i=0;i<n;i++){pv[i]=a*V[i]+b*V[i+n]+c*V[i+2*n];pr[i]=a*R[i]+b*R[i+n]+c*R[i+2*n];D[i]=pv[i]-pr[i]}
    normali(gv);for(const k of['position','normal','aD'])g.attributes[k].needsUpdate=true}})}
const AN=RP.an,verso=(G,q)=>{const d=V3.sub(q,G.c);return Math.atan2(V3.dot(d,G.b),V3.dot(d,G.a))},tM=verso(AN.mitrale,AN.aortica.c),tT=verso(AN.tricuspide,AN.mitrale.c);
// mitrale: lembo anteriore dal lato dell'aorta, posteriore a tre festoni; tricuspide: settale, anteriore, posteriore
valve(AN.mitrale,[[tM,1.12,1.75,1],[tM+Math.PI,2.0,1.0,3]],'AV',LVPAP.flatMap(q=>q.tips.map(t=>[q.mid,t])),[-.28*Math.cos(tM),-.28*Math.sin(tM)]);
valve(AN.tricuspide,[[tT,.95,.95,1],[tT+2.22,1.27,1.5,1],[tT-1.87,.92,1.1,2]],'AV',RVPAP.flatMap(q=>q.tips.map(t=>[q.mid,t])));
semilunare(SEMIL.ao,'ao');semilunare(SEMIL.pu,'pu');
// parete interna dei due vasi attorno alle valvole e corona fibrosa della polmonare: è qui che si inseriscono le cuspidi
function rivesti(S,mat){const V=leggi(S.v),r=leggi(S.r),n=V.length/3,G=n/S.righe,I=[];for(let j=0;j<S.righe-1;j++)for(let i=0;i<G;i++){const a=j*G+i,b=j*G+(i+1)%G;I.push(a,a+G,b,b,a+G,b+G)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(V.slice(),3));g.setIndex(I);g.computeVertexNormals();g.setAttribute('position',new THREE.BufferAttribute(r,3));g.setAttribute('aD',new THREE.BufferAttribute(V.map((v,i)=>v-r[i]),3));const m=new THREE.Mesh(g,mat);m.frustumCulled=false;heart.add(m);return m}
const FODERA=rivesti(SEMIL.pareti.ao,heartMat(2,{color:0xb5483d,roughness:.5,noAO:true,aor:true,piano:'ao'}));rivesti(SEMIL.pareti.pu,heartMat(2,{color:0x6d7fb0,roughness:.5,noAO:true,tagX:true,piano:'pu'}));rivesti(SEMIL.pareti.im,heartMat(2,{color:0x5a6ea6,roughness:.5,noAO:true,tagX:true,piano:'pu'}));rivesti(SEMIL.pareti.co,heartMat(2,{color:0xd9c3b0,roughness:.5,noAO:true,tagX:true}));
const mSche=put('scheletro',heartMat(2,{color:0xe6dfce,roughness:.55,intima:true,intero:true}));mSche.visible=false; // scheletro fibroso, solo nella vista delle valvole
const ORLI=SEMIL.orli.map((R,k)=>{const n=R.length/2,I=[],g=new THREE.BufferGeometry(),N=SEMIL.piani[k?'pu':'ao'].n;for(let i=0;i<n;i++){const a=2*i,b=2*((i+1)%n);I.push(a,a+1,b,a+1,b+1,b)}g.setAttribute('position',new THREE.Float32BufferAttribute(R.flat(),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(R.flatMap(()=>N),3));g.setIndex(I);const m=new THREE.Mesh(conTac(g),heartMat(2,{color:k?0xa9b4d2:0xe0a48f,roughness:.95,clearcoat:0,noAO:true,intero:true}));m.frustumCulled=false;m.visible=false;heart.add(m);return m});

// ------------------------------------------------------------------ sistema di conduzione
R.compile(scene,cam); // gli shader si compilano in parallelo mentre si prepara il resto
await step('Traccio il sistema di conduzione…');
const atCell=(p,ty)=>{let b=1e9,d0=1.6;const i0=Math.round((p[0]-GR.x0)/GR.h),j0=Math.round((p[1]-GR.y0)/GR.h),k0=Math.round((p[2]-GR.z0)/GR.h);for(let k=-4;k<=4;k++)for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const a=GR.id(i0+i,j0+j,k0+k);if(H.typ[a]!==ty||H.at[a]>1e8)continue;const d=Math.hypot(i,j,k)*GR.h;if(d<d0){d0=d;b=H.at[a]}}return b<1e8?b:300};
const cond=new THREE.Group();scene.add(cond);
const condMat=new THREE.ShaderMaterial({uniforms:{uG:U.uG,uK:U.uK,uD:U.uD,uTw:U.uTw,uA:U.uA,uCut:U.uCut,uN:U.uN,uAl:{value:1},uF:{value:0}},transparent:true,depthTest:false,depthWrite:false,
  // uF: nelle lezioni i fasci sono pieni e più spessi, con il bordo scuro che li stacca dal muscolo
  vertexShader:DEFORM+'attribute float aT,aG,aR;uniform float uG[5],uCut,uF;varying float vF;varying float vU,vG;void main(){vU=uG[int(aG+.5)]-aT;vG=aG;vRest=position;vec4 mv=modelViewMatrix*vec4(deform(position+normal*aR*uF*.75)+aD,1.);vF=abs(dot(normalize(normalMatrix*normal),normalize(mv.xyz)));gl_Position=projectionMatrix*mv;if(uCut>.5){vec4 q=projectionMatrix*(mv-vec4(normalize(mv.xyz)*(aG<.5?.4-.15*uF:.4+.3*uF),0.));gl_Position.z=q.z/q.w*gl_Position.w;}}',
  // nello spaccato la rete resta intera, anche nella metà tolta: è lei che si vuole seguire. I tratti dietro il muscolo li disegna condDietro, in trasparenza
  fragmentShader:`uniform float uAl,uF;varying float vU,vF;
void main(){float u=vU,h=exp(-pow(u/7.,2.)),tr=u>0.?exp(-u/45.):0.;float on=max(h,tr*.7);vec3 c=mix(vec3(.62,.70,.50),vec3(.92,1.,.35),on),p=mix(vec3(.50,.66,.10),vec3(.96,1.,.52),on)*mix(.28,1.,smoothstep(.25,.62,vF));gl_FragColor=vec4(mix(c,p,uF),uAl*mix(.30+.7*max(h,tr*.6),1.,uF));\n#include <colorspace_fragment>\n}`});
const condDietro=condMat.clone();condDietro.uniforms={...condMat.uniforms,uAl:{value:.3}};condDietro.depthTest=true;condDietro.depthFunc=THREE.GreaterDepth;const DIETRO=[],FILI=[];
// tutte le fibre in una sola geometria: due disegni invece di uno o due per fibra
function unisciFibre(){const g=mergeGeometries(FILI);for(const f of FILI)f.dispose();FILI.length=0;for(const[m,o]of[[condDietro,5.9],[condMat,6]]){const f=new THREE.Mesh(g,m);f.frustumCulled=false;f.renderOrder=o;cond.add(f);if(m===condDietro){f.visible=false;DIETRO.push(f)}}}
// r: un raggio, oppure [inizio, fine]
function wire(pts,ts,r,grp=0,passo){const n=pts.length-1,[r0,r1]=Array.isArray(r)?r:[r,r],g=conTac(tubo(pts,pts.map((_,i)=>r0+(r1-r0)*i/n),ts,passo));g.setAttribute('aG',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.aT.count).fill(grp),1));FILI.push(g)}
// Pareti vere, lette dalla superficie dei ventricoli: per ogni quota s e angolo a, dove il raggio che parte dall'asse incontra l'endocardio.
// S: endocardio sinistro; D: faccia destra del setto; L: endocardio della parete libera destra
const PAR3=(()=>{const NS=80,NA=128,s0=-.4,ds=.1,g=FO.ventricoli,P=g.attributes.position,I=g.index,n=I?I.count:P.count,C=Array.from({length:NS*NA},()=>[]),H=[[],[],[]],da=2*Math.PI/NA;
 const q=(i,o)=>{const v=I?I.getX(i):i,d=[P.getX(v)-O[0],P.getY(v)-O[1],P.getZ(v)-O[2]],u=V3.dot(d,EU),w=V3.dot(d,EW);o[0]=(V3.dot(d,AX)-s0)/ds;o[1]=Math.atan2(w,u)/da;o[2]=Math.hypot(u,w)};
 for(let i=0;i<n;i+=3){for(let k=0;k<3;k++)q(i+k,H[k]);const[A,B,D]=H;for(const X of[B,D]){while(X[1]-A[1]>NA/2)X[1]-=NA;while(A[1]-X[1]>NA/2)X[1]+=NA}
  const de=(B[0]-A[0])*(D[1]-A[1])-(D[0]-A[0])*(B[1]-A[1]);if(Math.abs(de)<1e-9||Math.max(A[1],B[1],D[1])-Math.min(A[1],B[1],D[1])>24)continue;
  for(let x=Math.max(0,Math.ceil(Math.min(A[0],B[0],D[0])));x<=Math.min(NS-1,Math.max(A[0],B[0],D[0]));x++)for(let y=Math.ceil(Math.min(A[1],B[1],D[1]));y<=Math.max(A[1],B[1],D[1]);y++){const u=((x-A[0])*(D[1]-A[1])-(D[0]-A[0])*(y-A[1]))/de,v=((B[0]-A[0])*(y-A[1])-(x-A[0])*(B[1]-A[1]))/de;if(u<0||v<0||u+v>1)continue;C[x*NA+((y%NA)+NA)%NA].push((A[2]+(B[2]-A[2])*u+(D[2]-A[2])*v)*(de>0?1:-1))}}
 const S=new Float32Array(NS*NA),D=S.slice(),L=S.slice();
 C.forEach((h,i)=>{h.sort((a,b)=>Math.abs(a)-Math.abs(b));const c=Math.cos((i%NA)*da),en=h.filter(v=>v>0),e=c<.3?en.filter(v=>v<3).pop():en[0];if(!e){S[i]=D[i]=L[i]=NaN;return}
  const x=-h.find(v=>v<0&&-v>e+.3);S[i]=e;D[i]=Math.min(x||9,e+1.25);const l=en[en.length-1];L[i]=c>0&&l>D[i]+.05?l:D[i]});
 // i buchi prendono il vicino, poi una mediana e una media tolgono i salti fra le trabecole
 const vic=(M,x,y)=>M[clamp(x,0,NS-1)*NA+((y%NA)+NA)%NA],liscia=M=>{for(let k=0;k<12;k++){const c=M.slice();let b=0;for(let i=0;i<M.length;i++)if(isNaN(M[i])){b=1;for(const[dx,dy]of[[1,0],[0,1],[0,-1],[-1,0]]){const v=vic(c,(i/NA|0)+dx,i%NA+dy);if(!isNaN(v)){M[i]=v;break}}}if(!b)break}
  for(const m of[1,0]){const c=M.slice();for(let i=0;i<M.length;i++){const z=[];for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++)z.push(vic(c,(i/NA|0)+dx,i%NA+dy));M[i]=m?z.sort((a,b)=>a-b)[4]:z.reduce((a,b)=>a+b)/9}}return M};
 const f=(M,k)=>(s,a)=>{const x=clamp((s-s0)/ds,0,NS-1.001),y=a/da,i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,r=(vic(M,i,j)*(1-v)+vic(M,i,j+1)*v)*(1-u)+(vic(M,i+1,j)*(1-v)+vic(M,i+1,j+1)*v)*u+k;return toW([s,r*Math.cos(a),r*Math.sin(a)])};
 return{S:f(liscia(S),.05),D:f(liscia(D),-.05),L:f(liscia(L),.05)}})();
const sL=PAR3.S,sR=PAR3.D,sP=PAR3.L;
// angolo a cui la parete tocca il piano dello spaccato: le branche scendono lì dal fascio di His, così si vedono anche nel cuore aperto
const orlo=(f,s)=>{let a=.1,b=1.3;for(let i=0;i<18;i++){const m=(a+b)/2,d=V3.sub(f(s,m),O);if(V3.dot(d,NC)>quota(V3.dot(d,AX),V3.dot(d,TD),1)-.03)a=m;else b=m}return b};
// percorso fitto sulla parete fra punti [s, a, istante]; f sceglie la faccia
const lungo=(f,K,n=6)=>{const cu=new THREE.CatmullRomCurve3(K.map(k=>vec([k[0],k[1],0]))),p=[],t=[],m=(K.length-1)*n;for(let i=0;i<=m;i++){const x=i/n,j=Math.min(K.length-2,x|0),q=cu.getPoint(i/m);p.push(f(q.x,q.y));t.push(K[j][2]+(K[j+1][2]-K[j][2])*(x-j))}return[p,t]};
const AVN=toW([-.55,2.45,1.0]),HIS=toW([.15,2.02,.58]),HB=toW([.75,1.96,.3]); // His entra nella cresta del setto e lì si divide
{const S1=T_SA,A=112;
 // vie degli atri: preferenziali, non cordoni isolati; seguono la parete vera, letta dalla superficie degli atri
 const PA=FO.atri.attributes.position.array,parete=p=>{let b=0,d0=1e9;for(let i=0;i<PA.length;i+=3){const x=PA[i]-p[0],y=PA[i+1]-p[1],z=PA[i+2]-p[2],d=x*x+y*y+z*z;if(d<d0){d0=d;b=i}}return[PA[b],PA[b+1],PA[b+2]]};
 const via=(K,ts,r,n=22)=>{const cu=new THREE.CatmullRomCurve3(K.map(vec));let q=[];for(let i=0;i<=n;i++){const p=cu.getPoint(i/n).toArray();const w=Math.min(1,Math.sin(i/n*Math.PI)*1.5),m=parete(p),d=V3.sub(m,p),l=V3.len(d);q.push(V3.add(p,d,w*Math.min(1,.75/(l+1e-6))))}for(let k=0;k<4;k++)q=q.map((p,i)=>i&&i<n?p.map((v,c)=>.5*v+.25*(q[i-1][c]+q[i+1][c])):p);wire(q,q.map((_,i)=>{const x=i/n*(ts.length-1),j=Math.min(ts.length-2,x|0);return ts[j]+(ts[j+1]-ts[j])*(x-j)}),r);return q};
 cond.userData.post=via([SA,[-3.11,3.61,.54],[-2.9,3.41,-.63],[-2.06,2.64,-1.32],[-1.2,2.2,-1.05],[-.8,1.75,-.1],[-.45,.95,1.1],AVN],[S1,70,92,A],[.050,.036],30); // gira dietro lo sbocco della cava, poi scende sulla faccia destra del setto
 cond.userData.vie=via([SA,[-3.3,2.2,1.0],[-2.7,.3,1.6],AVN],[S1,68,92,A],[.050,.036]);via([SA,[-2.1,2.7,3.0],[-1.2,1.0,3.2],AVN],[S1,68,92,A],[.050,.036]);
 // fascio di Bachmann, sul tetto degli atri: nell'atrio sinistro si apre in rami sottili
 {const b=[SA,...CALC.bachmann.slice(1)],q=via(b,b.map((p,i)=>i?atCell(p,1):S1),[.058,.034],28),r0=caso(5);cond.userData.bach=q;
  for(const[k,g,L]of[[19,1,7],[22,-1,8],[25,1,8],[28,-.45,9],[28,.5,9]]){let p=q[k],d=V3.norm(V3.sub(q[k],q[k-2])),c=[0,0,0];for(const v of CALC.bachmann)c=V3.add(c,v,1/CALC.bachmann.length);let nr=V3.norm(V3.sub(p,[c[0],c[1]-2,c[2]]));d=V3.norm(V3.add(d,V3.cross(nr,d),g*.8));const P=[p],T=[atCell(p,1)];
   for(let i=0;i<L;i++){const n=V3.add(parete(V3.add(p,d,.26)),[0,0,0]);if(V3.len(V3.sub(n,p))<.05)break;const e=V3.norm(V3.sub(n,p));d=V3.norm(V3.add(V3.mul(d,.6),e,.4));d=V3.norm(V3.add(d,V3.cross(nr,d),(r0()-.5)*.5));P.push(n);T.push(Math.max(T[T.length-1]+.5,atCell(n,1)));p=n}
   if(P.length>3){for(let k=0;k<2;k++)for(let i=1;i<P.length-1;i++)P[i]=P[i].map((v,c)=>.5*v+.25*(P[i-1][c]+P[i+1][c]));wire(P,T,[.028,.010])}}}
 const HM=HIS.map((v,i)=>v*.35+HB[i]*.65);wire([AVN,HIS,HM],[A+8,186,193],[.095,.080],1);
 // branca sinistra: esce sotto la valvola aortica come un nastro e si sfiocca subito sulla faccia sinistra del setto.
 // I tre fascicoli arrivano ai punti d'ingresso del calcolo; da loro nasce la rete
 const rn=caso(11),VL=[],VR=[],segna=(V,p,t,ramo)=>p.forEach((q,i)=>i%2||V.push({p:q,t:t[i],ramo}));
 {const[p,t]=lungo(sL,[[1.45,201],[1.75,205],[2,208]].map(([s,t])=>[s,orlo(sL,s),t]));wire([HM,...p],[193,...t],[.080,.058],2)}
 const semiL=[],a2=orlo(sL,2);
 for(let i=0;i<8;i++){const u=i/7*2-1,s=1.55+i*.07,a=orlo(sL,s);semiL.push({f:sL,s,a,t:204+4*rn(),p:sL(s,a),th:u*1.1+.12*(rn()-.5),r:.026,ramo:-20,lungo:2.2,trop:.075})}
 PAR.lv.forEach((q,k)=>{const h=q[0],a0=Math.atan2(h[2],h[1]),K=[],on=[.10,-.12,.12][k];for(let i=0;i<=7;i++){const u=i/7,z=on*Math.sin(u*2*Math.PI)*(1-u*.4);K.push([2+(h[0]-2)*u+(k?0:z*.6),a2+(a0-a2)*Math.sin(u*Math.PI/2)+(k?z:0),208+(T_QRS+q[1]-208)*u])}
  const[p,t]=lungo(sL,K);wire(p,t,[.050,k?.026:.012],2);segna(VL,p,t,-1-k);
  // rami laterali lungo il fascicolo, ad angolo acuto e alternati; in punta il fascicolo si apre
  const n=p.length-1,to=x=>{const i=Math.min(K.length-2,x*(K.length-1)|0),f=x*(K.length-1)-i;return K[i].map((v,c)=>v+(K[i+1][c]-v)*f)};
  const dir=x=>{const A=to(Math.max(0,x-.04)),B=to(Math.min(1,x+.04)),P=sL(A[0],A[1]),e=.04,X=V3.norm(V3.sub(sL(A[0]+e,A[1]),P)),Y=V3.norm(V3.sub(sL(A[0],A[1]+e),P)),d=V3.sub(sL(B[0],B[1]),P);return Math.atan2(V3.dot(d,Y),V3.dot(d,X))};
  (k?[.10,.24,.38,.52,.66,.80,.92]:[.35,.6,.85]).forEach((x,i)=>{const[s,a,t]=to(x),z=(i+k)%2?1:-1;semiL.push({f:sL,s,a,t,p:sL(s,a),th:dir(x)+z*(.42+.25*rn()),r:.027,ramo:-1-k})});
  const[s,a,tt]=K[7];for(const z of[-.45,.4])semiL.push({f:sL,s,a,t:tt,p:sL(s,a),th:k?dir(1)+z:Math.sign(a0-a2)*(1.05+z),r:.020,ramo:-1-k,trop:k?.05:.09})});
 // branca destra: un cordone sottile, senza rami fino in basso, sulla faccia destra del setto fin dove il setto si salda alla parete libera; poi risale su questa fino al punto d'ingresso
 const hr=PAR.rv[0][0],aR=Math.atan2(hr[2],hr[1]),tR=T_QRS+PAR.rv[0][1],semiR=[];
 {const KD=[...[[1.4,200],[1.9,204],[2.6,208],[3.4,212],[4.2,216]].map(([s,t])=>[s,orlo(sR,s),t]),[5.3,0,221],[6,-.36,225]],KP=[[6,-.44,226],[5.6,-.4,(226+tR)/2],[hr[0],aR,tR]],[p,t]=lungo(sR,KD),[p2,t2]=lungo(sP,KP),n=p.length;{const q=[...p,...p2];for(let k=0;k<6;k++)for(let i=n-6;i<n+6;i++)q[i]=q[i].map((v,c)=>.5*v+.25*(q[i-1][c]+q[i+1][c]));p.splice(0,n,...q.slice(0,n));p2.splice(0,p2.length,...q.slice(n))}wire([HM,...p,...p2],[193,...t,...t2],[.060,.030],3);segna(VR,[...p,...p2],[...t,...t2],-9);
  for(const[k,th]of[[3,-.7],[4,.75],[4,-.8],[5,.8],[5,-.9]]){const[s,a,t]=KD[k];semiR.push({f:sR,s,a,t,p:sR(s,a),th,r:.022,ramo:-9})}
  for(const[k,th]of[[1,2.2],[1,-2.3],[2,1.3],[2,-1.4],[2,2.6],[2,-2.8],[2,3.1]]){const[s,a,t]=KP[k];semiR.push({f:sP,s,a,t,p:sP(s,a),th,r:.024,ramo:-9,trop:0})}}
 // rete di Purkinje sull'endocardio delle due camere: si ferma prima della base, dove nel cuore vero mancano le fibre
 const istante=q=>{const t=atCell(q,2);return t<300?t:0},gira=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const rete=(semi,g,o)=>cresci(semi,{istante,rn,...o}).forEach(b=>wire(b.P,b.T,[b.r,b.figlio||b.r*(b.libero?.2:.8)],g,.12));
 rete(semiL,2,{maglia:.60,vecchi:VL,largo:(s,a,f,th)=>s<7.1&&s>(Math.abs(gira(a)-a2)<1?Math.cos(th)<.2?1.95:1.4:2.5)});
 rete(semiR,3,{maglia:.64,vecchi:VR,largo:(s,a,f)=>{a=gira(a);return f===sP?s>1.9&&s<6.3&&Math.abs(a)<1.02:s>2.9&&s<6.2&&Math.abs(a)<.95}});
 unisciFibre();
 const ball=(p,r,c)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.95}));m.position.set(...V3.add(p,tac(p)));m.renderOrder=7;cond.add(m);return m};
 cond.userData.sa=ball(SA,.24,0xe6ff6a);cond.userData.av=ball(AVN,.20,0xe6ff6a)}
const tacN={sa:tac(SA),av:tac(AVN)};

// ------------------------------------------------------------------ torace, coste, elettrodi
await step('Modello torace e coste…');
const fres=(col,pw,a,side)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side,uniforms:{c:{value:new THREE.Color(col)},a:{value:a}},
  vertexShader:'varying vec3 n,v,w;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;w=position;gl_Position=projectionMatrix*q;}',
  fragmentShader:`uniform vec3 c;uniform float a;varying vec3 n,v,w;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),${pw});gl_FragColor=vec4(c,a*f+.03);\n#include <colorspace_fragment>\n}`});
const torso=new THREE.Mesh(FO.corpo,fres(0xa9c6dc,'1.8',.72,THREE.FrontSide));torso.renderOrder=3;scene.add(torso);
// ossa: contorni netti e centro trasparente; davanti al cuore si fanno da parte
const PIENE={value:0}; // 1: nella lezione sugli spazi le ossa restano visibili anche davanti al cuore
const boneM=(c,a)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new THREE.Color(c)},a:{value:a},hc:{value:new THREE.Vector3(1.7,.2,1.4)},uO:PIENE},
  vertexShader:'attribute float aO;varying float o;varying vec3 n,v;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;o=aO;gl_Position=projectionMatrix*q;}',
  fragmentShader:`uniform vec3 c,hc;uniform float a,uO;varying float o;varying vec3 n,v;void main(){vec3 N=normalize(n),E=normalize(v);float d=abs(dot(N,E)),f=pow(1.-d,1.7),l=.55+.45*max(0.,dot(N,normalize(vec3(.35,.65,.7))));
   vec3 H=(viewMatrix*vec4(hc,1.)).xyz;float k=length(-v.xy*(H.z/-v.z)-H.xy),fr=smoothstep(-2.,3.,-v.z-H.z),fd=mix(1.,.30+.70*smoothstep(5.,11.,k),fr);
   gl_FragColor=vec4(c*l*mix(.45,1.,o),min(1.,a*(1.+.55*uO)*mix(.24+.76*f,.62+.38*f,uO*fr)*mix(fd,1.,uO)));\n#include <colorspace_fragment>\n}`});
const OSSO=boneM(0xf2e6cc,.50),CART=boneM(0xa9d3e0,.46);const ribs=new THREE.Group();scene.add(ribs);{const b=OSSO,c=CART;for(const k of['osso_sterno','osso_rachide','osso_scapole','osso_coste','osso_clavicole','cartilagini']){const m=new THREE.Mesh(FO[k],k==='cartilagini'?c:b);m.renderOrder=k==='osso_rachide'||k==='osso_scapole'?1:2;ribs.add(m)}}
// Colori IEC. Gli arti conducono quasi come fili: il calcolo legge il potenziale alla radice dell'arto (ELE), il disegno mette l'elettrodo dove si applica davvero.
const ECOL={R:0xe5383b,L:0xffd23f,F:0x2fa84f,N:0x1b1c20,V1:0xe5383b,V2:0xffd23f,V3:0x2fa84f,V4:0x9a5a2c,V5:0x2b2b30,V6:0x8a4fc7},ENAME={R:'Braccio destro',L:'Braccio sinistro',F:'Gamba sinistra',N:'Gamba destra (terra)'};
const SHOW={...Object.fromEntries(Object.keys(PELLE).map(k=>[k,PELLE[k][0]])),R:LIMB.R.p,L:LIMB.L.p,F:LIMB.F.p,N:LIMB.N.p},el={},labs=$('labels');
const mkLab=(t,c='')=>{const d=document.createElement('span');d.className='lab '+c;d.textContent=t;labs.appendChild(d);return d};
const BOX=[64,-66,6],cables=new THREE.Group();scene.add(cables);
for(const k in SHOW){const p=SHOW[k],lm_=LIMB[k],n=lm_?lm_.n:PELLE[k][1],g=new THREE.Group(),s=lm_?1.5:1,em=k==='N'?0x333840:ECOL[k];
 const a=new THREE.Mesh(new THREE.CylinderGeometry(.85*s,.85*s,.12,28),new THREE.MeshStandardMaterial({color:0xf3f0ea,roughness:.8})),b=new THREE.Mesh(new THREE.CylinderGeometry(.45*s,.52*s,.4*s,24),new THREE.MeshStandardMaterial({color:ECOL[k],roughness:.35,emissive:em,emissiveIntensity:.25})),h=new THREE.Mesh(new THREE.TorusGeometry(1.2*s*(lm_?1.6:1),.09*(lm_?3.2:1),8,40),new THREE.MeshBasicMaterial({color:0x72c8ff}));
 b.position.y=.25*s;h.rotation.x=Math.PI/2;g.add(a,b,h);g.position.set(...p);g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vec(n));scene.add(g);el[k]={g,h,limb:!!lm_,lab:mkLab(ENAME[k]||k,'elt'),p:vec(V3.add(p,n,.5))};
 if(lm_){ // fascia colorata e cavo fino all'elettrocardiografo
  const band=new THREE.Mesh(new THREE.CylinderGeometry(1,1,2.6,40,1,true),new THREE.MeshStandardMaterial({color:ECOL[k],roughness:.5,side:THREE.DoubleSide,emissive:em,emissiveIntensity:.3}));band.position.set(...lm_.c);{const d=V3.norm(V3.mul(lm_.d,-1)),x=V3.norm(V3.add(lm_.u,d,-V3.dot(lm_.u,d)));band.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(vec(x),vec(d),vec(V3.cross(x,d))));band.scale.set(lm_.a,1,lm_.b)};scene.add(band);el[k].band=band;
  const y=BOX[1]+({R:2.4,L:3.4,F:1.4,N:.4})[k],e=[BOX[0]-4,y,BOX[2]],q=k==='L'?[p,[45,-43,13],[55,-54,11],e]:k==='R'?[p,[-28,-54,14],[0,-70,15],[36,-72,12],e]:k==='F'?[p,[15,-114,9],[36,-92,12],[52,-72,9],e]:[p,[-3,-116,12],[16,-100,15],[42,-77,12],e];
  const c=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map(vec)),70,.34,8),new THREE.MeshStandardMaterial({color:k==='N'?0x4a4e57:ECOL[k],roughness:.5,emissive:em,emissiveIntensity:.25,transparent:true}));cables.add(c);el[k].cable=c}}
{const b=new THREE.Mesh(new THREE.BoxGeometry(9,11,3),new THREE.MeshStandardMaterial({color:0xd6dde2,roughness:.5}));b.position.set(BOX[0]+.5,BOX[1]+1,BOX[2]);const s=new THREE.Mesh(new THREE.PlaneGeometry(7,4.6),new THREE.MeshBasicMaterial({color:0x143a2c}));s.position.set(BOX[0]+.5,BOX[1]+3.2,BOX[2]+1.56);
 const w=[];for(let i=0;i<=60;i++){const v=at(S.D2,i/60*RR);w.push(new THREE.Vector3(BOX[0]-2.6+i/60*6.2,BOX[1]+2.2+v*2,BOX[2]+1.62))}const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(w),new THREE.LineBasicMaterial({color:0x7dffb0}));cables.add(b,s,l)}
const boxLab=mkLab('Elettrocardiografo'),sg1=[mkLab('+','pol'),mkLab('−','pol neg'),mkLab('−','pol neg'),mkLab('−','pol neg')];
// tratto fra i due elettrodi usati
// Un nastro sempre rivolto a chi guarda, largo in pixel: linea netta al centro e alone attorno. Grigio al polo −, azzurro al polo +.
// L'alone respira ma non scorre: qualcosa che corre lungo l'asse sembrerebbe corrente nel corpo.
const fermoMoto=matchMedia('(prefers-reduced-motion:reduce)'),pair=new THREE.Group(),pairU={wh:{value:new THREE.Vector2(1,1)},cP:{value:new THREE.Color()},cM:{value:new THREE.Color()},re:{value:.6},al:{value:1}},TRATTI=[0,1,2].map(i=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,-1,0,0,1,0,1,-1,0,1,1,0]),3));g.setIndex([0,2,1,1,2,3]);
 const u={...pairU,a:{value:new THREE.Vector3()},b:{value:new THREE.Vector3()},lu:{value:new THREE.Vector2(0,1)}},m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,uniforms:u,
  vertexShader:'uniform vec3 a,b;uniform vec2 wh;varying float d,l,L;void main(){vec4 A=projectionMatrix*viewMatrix*vec4(a,1.),B=projectionMatrix*viewMatrix*vec4(b,1.);vec2 p=A.xy/A.w*wh*.5,q=B.xy/B.w*wh*.5,v=q-p;L=max(length(v),1.);v/=L;float k=15.;l=position.x*L+(position.x*2.-1.)*k;d=position.y*k;vec2 s=p+v*l+vec2(-v.y,v.x)*d;gl_Position=vec4(s/wh*2.,0.,1.);}',
  fragmentShader:`uniform vec3 cP,cM;uniform vec2 lu;uniform float re,al;varying float d,l,L;void main(){float e=max(max(-l,l-L),0.),r=length(vec2(e,d)),n=1.-smoothstep(1.3,2.3,r),h=exp(-r*r/38.)*.62*re+exp(-r*r/9.)*.25;float t=mix(lu.x,lu.y,clamp(l/L,0.,1.));vec3 c=mix(cM,cP,smoothstep(.05,.7,t));gl_FragColor=vec4(c,al*max(n,h*(.45+.55*smoothstep(0.,.6,t))));\n#include <colorspace_fragment>\n}`}));
 m.renderOrder=9;m.frustumCulled=false;m.visible=!i;pair.add(m);return{m,set(a,b,x,y){m.visible=!!a;if(a){u.a.value.set(...a);u.b.value.set(...b);u.lu.value.set(x,y)}}}});scene.add(pair);

// ------------------------------------------------------------------ vettore, asse, ombra, traccia
const top=(c,o=1)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthTest:false,depthWrite:false,toneMapped:false});
const Y=new THREE.Vector3(0,1,0);
function arrow(r,mat,ro){const g=new THREE.Group(),s=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,20),mat),h=new THREE.Mesh(new THREE.ConeGeometry(r*2.7,1,28),mat);g.add(s,h);g.traverse(o=>o.renderOrder=ro);scene.add(g);
 return{g,set(a,v,min=.12){const L=v.length();g.visible=L>min;if(!g.visible)return;const hl=Math.min(r*6.5,L*.55),k=Math.min(1,L/(r*7));g.position.copy(a);g.quaternion.setFromUnitVectors(Y,v.clone().multiplyScalar(1/L));s.scale.set(k,L-hl,k);s.position.y=(L-hl)/2;h.scale.set(k,hl,k);h.position.y=L-hl/2}}}
const vecMat=new THREE.MeshStandardMaterial({color:0x2bff5e,emissive:0x14ff4a,emissiveIntensity:.75,roughness:.35,depthTest:false,transparent:true});
const aVec=arrow(.23,vecMat,20);
function rod(r,mat,ro){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,12),mat);m.renderOrder=ro;scene.add(m);return(a,b)=>{const d=b.clone().sub(a),L=d.length();m.visible=L>.03;if(!m.visible)return;m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(Y,d.multiplyScalar(1/L));m.scale.set(1,L,1)}}
const assM=top(0x72c8ff,.55),ombM=top(0x72c8ff,.95),scM=top(0x9dffb4,.8);const axisRod=rod(.045,assM,10),shadow=rod(.19,ombM,12);
const dashG=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),dash=new THREE.Line(dashG,new THREE.LineDashedMaterial({color:0xffffff,dashSize:.3,gapSize:.24,transparent:true,opacity:.75,depthTest:false}));dash.renderOrder=13;dash.frustumCulled=false;scene.add(dash);
const linkG=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()]),link=new THREE.LineSegments(linkG,new THREE.LineDashedMaterial({color:0x72c8ff,dashSize:.5,gapSize:.5,transparent:true,opacity:.35,depthTest:false}));link.renderOrder=9;link.frustumCulled=false;scene.add(link);
const lp=mkLab('+','pol'),lm=mkLab('−','pol neg');
const Cv=vec(C),tipAt=t=>vec(dip(t)).multiplyScalar(VSC);
const TR=600,trail=new THREE.Mesh(new THREE.BufferGeometry(),scM);trail.renderOrder=11;trail.frustumCulled=false;scene.add(trail);

// frecce locali: ogni regione di muscolo e il suo dipolo
const regs=(()=>{const m=new Map(),{nx,ny}=GR,st=[1,nx,nx*ny];for(const a of H.cells){const p=GR.pos(a%nx,((a/nx)|0)%ny,(a/(nx*ny))|0),q=toH(p);let k;if(H.typ[a]===2){const lv=lvEpi(q)<.02,nA=lv?8:6;k=(lv?'L':'R')+Math.min(4,(q[0]/1.75)|0)+'_'+((((Math.atan2(q[2],q[1])/(2*Math.PI)+1.0625)%1)*nA)|0)}else{const dx=atriTAC().dx[a];k='A'+(dx?'d':'s')+(p[1]>1.4?1:0)+(p[2]>(dx?1.5:-1.8)?1:0)}
   let r=m.get(k);if(!r)m.set(k,r={n:0,c:[0,0,0],e:[]});r.n++;r.c=V3.add(r.c,p);st.forEach((d,i)=>{const b=a+d;if(H.typ[b]===H.typ[a])r.e.push(a,b,i)})}
  const out=[];for(const r of m.values())if(r.n>=25)out.push({p:vec(V3.mul(r.c,1/r.n)),e:Int32Array.from(r.e)});return out})();
const locMat=new THREE.MeshBasicMaterial({color:0xffe08a,depthTest:false,transparent:true,opacity:.95,toneMapped:false}),locA=regs.map(r=>arrow(.075,locMat,15));locA.forEach(a=>a.g.visible=false);

// ------------------------------------------------------------------ tema: gli stessi oggetti su fondo chiaro o scuro
const TEMI={chiaro:{asse:0x0b76c9,spento:0x8797a5,pelle:[0x567991,.60],osso:[0x8b7a5e,.46],cart:[0x4f8ba1,.42],vet:[0x04a548,0x008f3a,.45],scia:0x0a9a4c,filo:0x16202c},
 scuro:{asse:0x72c8ff,spento:0xb4bfc9,pelle:[0xa9c6dc,.72],osso:[0xf2e6cc,.50],cart:[0xa9d3e0,.46],vet:[0x2bff5e,0x14ff4a,.75],scia:0x9dffb4,filo:0xffffff}};
let tema='scuro',CO=null,VI=null; // CO: le lezioni (corso.js); VI: le viste schematiche (viste.js)
function usaTema(k){tema=TEMI[k]?k:'scuro';const T=TEMI[tema],f=(m,[c,a])=>{m.uniforms.c.value.set(c);m.uniforms.a.value=a};document.documentElement.dataset.tema=tema;cssM.clear();document.querySelector('meta[name=theme-color]').content=tema==='chiaro'?'#eaf0f3':'#121b24';
 f(torso.material,T.pelle);f(OSSO,T.osso);f(CART,T.cart);for(const m of[assM,ombM,link.material])m.color.set(T.asse);pairU.cP.value.set(T.asse);pairU.cM.value.set(T.spento);vecMat.color.set(T.vet[0]);vecMat.emissive.set(T.vet[1]);vecMat.emissiveIntensity=T.vet[2];scM.color.set(T.scia);dash.material.color.set(T.filo);link.material.opacity=tema==='chiaro'?.55:.35;
 $('b-tema').setAttribute('aria-pressed',tema==='scuro');if(st.a)setLead(st.lead);CO?.tema();VI?.tema();dirty=true}

// ------------------------------------------------------------------ stato e testi
const st={t:0,play:false,v:.1,lead:'D2',mode:'intero',ribs:true,cond:true,loc:false,trail:true,proj:false,body:false,pos:['F'],neg:['R']};
const PH=[
 [48,'Riposo (tratto TP)','Tutte le cellule sono polarizzate e nello stesso stato: nessuna differenza, nessun vettore. La linea piatta è lo zero di riferimento.','Ventricoli rilassati: si riempiono piano, con le valvole atrioventricolari aperte.'],
 [100,'Onda P: atrio destro','Il nodo senoatriale attiva l’atrio destro. Vettore piccolo, verso il basso e in avanti: in V1 la P comincia verso l’alto.','Gli atri sono elettricamente attivi, ma non si sono ancora contratti.'],
 [164,'Onda P: atrio sinistro','Il fronte passa all’atrio sinistro, che sta dietro: il vettore gira verso sinistra e all’indietro. Per questo in V1 la fine della P va in giù.','Comincia la contrazione degli atri.'],
 [T_QRS,'Tratto PQ','L’impulso attraversa lento il nodo AV e poi corre nel fascio di His. È troppo poco tessuto per vedersi in superficie.','Gli atri spingono l’ultima quota di sangue nei ventricoli.'],
 [236,'QRS: si attiva il setto','Il setto si attiva da sinistra a destra. Vettore breve in avanti, verso V1 e V2: è la loro r iniziale. In V6 di solito c’è una piccola q: qui è appena accennata.','Ventricoli pieni e ancora rilassati.'],
 [254,'QRS: grande massa ventricolare','Il fronte attraversa le pareti dall’interno verso l’esterno. Il ventricolo sinistro, più spesso, prevale: vettore ampio verso sinistra e all’indietro. R alta in V5 e V6, S profonda in V1 e V2.','I ventricoli stanno appena per contrarsi: l’elettricità arriva sempre prima.'],
 [306,'Fine del QRS: le basi','Si attivano per ultime le zone alte e posteriori. Poi il vettore si annulla: siamo al punto J.','I ventricoli si tendono e la pressione sale: gonfia i lembi di mitrale e tricuspide come vele e li chiude (primo tono, S1). Papillari e corde li trattengono. Per un attimo tutte le valvole sono chiuse e il volume non cambia: la parete spinge, ma il cuore non si rimpicciolisce ancora.'],
 [400,'Tratto ST','Tutto il muscolo ventricolare è attivato allo stesso livello: nessuna differenza, linea quasi piatta.','Eiezione rapida: la valvola aortica è aperta e il ventricolo si svuota. Qui nasce il polso.'],
 [592,'Onda T','Le cellule si ripolarizzano. L’esterno della parete, attivato per ultimo, si ripolarizza per primo: perciò la T ha di solito lo stesso verso del QRS.','L’eiezione rallenta e finisce. La valvola aortica si chiude: secondo tono (S2).'],
 [660,'Fine della ripolarizzazione','Le cellule sono di nuovo tutte a riposo: il vettore è sparito.','Rilassamento isovolumetrico: la pressione cade, il volume non cambia ancora.'],
 [861,'Riposo (tratto TP)','Nessun vettore: il tracciato resta sulla linea di base fino alla prossima P.','Riempimento: prima rapido, poi lento. Qui il cuore riceve gran parte del sangue.']];
NORM.phase=t=>{const p=PH.find(q=>t<q[0])||PH[PH.length-1];return[p[1],p[2],p[3]]};
const LT={D1:'dal braccio destro al sinistro: guarda la parete laterale',D2:'dal braccio destro alla gamba sinistra: guarda la parete inferiore',D3:'dal braccio sinistro alla gamba sinistra: guarda la parete inferiore',aVR:'verso il braccio destro: guarda il cuore da destra in alto',aVL:'verso il braccio sinistro: guarda la parete laterale alta',aVF:'verso i piedi: guarda la parete inferiore',V1:'4º spazio intercostale, a destra dello sterno: guarda setto e ventricolo destro',V2:'4º spazio intercostale, a sinistra dello sterno: guarda il setto',V3:'a metà strada tra V2 e V4: guarda la parete anteriore',V4:'5º spazio intercostale, linea emiclaveare: guarda la parete anteriore, vicino all’apice',V5:'stessa altezza di V4, ascellare anteriore: guarda la parete laterale',V6:'stessa altezza di V4, ascellare media: guarda la parete laterale'};

const LX=['Qui la proiezione da sola non basta: il muscolo proprio sotto l’elettrodo pesa più del vettore totale. È l’effetto della vicinanza.',
 'Il tracciato è sulla linea di base: il vettore è quasi nullo, oppure è perpendicolare a questa derivazione.',
 'Il tracciato è sopra la linea: nel complesso il vettore punta verso il polo +.','Il tracciato è sotto la linea: nel complesso il vettore si allontana dal polo +.'];
const VALV=['Mitrale e tricuspide aperte, aortica e polmonare chiuse.','Tutte le valvole sono chiuse.','Mitrale e tricuspide chiuse, aortica e polmonare aperte.','Tutte le valvole sono aperte.'];

// ------------------------------------------------------------------ carta ECG
const cssM=new Map(),css=n=>{let v=cssM.get(n);if(v===undefined)cssM.set(n,v=getComputedStyle($('foglio')).getPropertyValue(n).trim());return v};
function fit(c){const r=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);return[g,w,h]}

// Carta quadrata: un quadretto misura mm pixel nei due sensi (40 ms × 0,1 mV). Lo decide l'altezza, poi la larghezza lo aggiusta:
// con un battito che si ripete la carta contiene battiti interi, così il cursore la percorre tutta e riparte da sinistra nello stesso punto del ciclo; negli altri ritmi ci sta tutto il ciclo (6-10 secondi). Così la carta non si sposta mai, nemmeno quando il ciclo ricomincia
const ML=46,MR=12,MT=26,carta=()=>{const c=$('strip'),[a,b]=rngOf()[st.lead],w=Math.max(1,c.clientWidth-ML-MR),m=Math.max(1,(c.clientHeight-MT-8)/(Math.max(1,b-a+.25)*10)),n=Math.max(1,Math.ceil(w/m*40/RR-.05));return SC.single?{mm:w/(n*RR/40),w:n*RR}:{mm:Math.min(m,w/(SC.L/40)),w:0}};
const cartaMm=()=>carta().mm,winW=()=>carta().w||Math.max(200,($('strip').clientWidth-ML-MR)/cartaMm()*40);     // durata mostrata
const span=()=>SC.single?winW():SC.L;                                  // durata percorsa dal cursore
function curve(g,a,X,Yf,t0,t1){g.beginPath();const d=Math.max(dt,(winW()>2500?4:2));for(let t=t0;t<t1;t+=d)t===t0?g.moveTo(X(t),Yf(at(a,t))):g.lineTo(X(t),Yf(at(a,t)));g.lineTo(X(t1),Yf(at(a,SC.single?t1:Math.min(t1,span()-3))));g.stroke()}
const rngs=new Map();const rngOf=()=>{let r=rngs.get(SC);if(!r){r={};for(const l of LEADS){let a=0,b=0;for(const v of SC.S[l]){a=Math.min(a,v);b=Math.max(b,v)}r[l]=[a,b]}rngs.set(SC,r)}return r};
function drawStrip(){if($('strip').clientHeight<50||$('strip').clientWidth<120)return;const[g,w,h]=fit($('strip')),W0=winW(),p0=0,X=t=>ML+(t-p0)/W0*(w-ML-MR);const[a,b]=rngOf()[st.lead],top_=MT,H0=h-top_-8,mm=cartaMm(),mv=mm*10,y0=top_+4+(H0-(b-a)*mv)/2+b*mv,Yf=v=>y0-v*mv,px=(w-ML-MR)/W0;
 g.fillStyle=css('--paper');g.fillRect(ML,top_,w-ML-MR,h-top_);g.save();g.beginPath();g.rect(ML,top_,w-ML-MR,h-top_);g.clip();
 {const q=qui();if(!st.muto&&tratti().length>1){const n=SC.single?Math.floor(st.t/SC.L)*SC.L:0,a=Math.max(p0,q.a+n),b=Math.min(p0+W0,q.b+n);g.fillStyle=css('--qui');g.fillRect(X(a),top_,X(b)-X(a),h-top_)}} // il momento in corso
 const fine=px*40>3.2,g1=css('--g1'),g2=css('--g2');g.lineWidth=1;for(const q of[0,1]){if(!q&&!fine)continue;g.strokeStyle=q?g2:g1;g.beginPath();for(let i=0;i*40<=W0;i++)if((i%5===0)==!!q){g.moveTo(X(p0+i*40),top_);g.lineTo(X(p0+i*40),h)}for(let i=-40;i<40;i++)if((i%5===0)==!!q){const y=Yf(i*.1);if(y<top_||y>h)continue;g.moveTo(ML,y);g.lineTo(w,y)}g.stroke()}g.restore();
 g.font='600 12px '+FONT;g.textAlign='center';g.textBaseline='middle';
 let fine_=-99,mx_=0;const pill=(p,q,n,on,al)=>{n=tr(n);g.fillStyle=css(al?'--allarme':on?'--ink':'--band');{let m=(X(p)+X(q))/2;const t_=g.measureText(n).width+7;let w=Math.max(X(q)-X(p)-2,t_);if(m-w/2<fine_&&fine_+w/2-m<16)m=fine_+w/2;if(m-w/2<fine_-.01){w=Math.max(4,Math.min(X(q)-X(p)-2,2*(m-fine_)-2));n=''}if(w>3){g.beginPath();g.roundRect(m-w/2,3,w,18,4);g.fill();fine_=m+w/2+1}mx_=m}g.fillStyle=css(on||al?'--page':'--ink2');g.fillText(n,mx_,12.5)};
if(!st.muto){const M=marks(p0,p0+W0).map(m=>({...m,a:Math.max(p0,m.t),b:Math.min(p0+W0,m.t+m.w),on:st.t>=m.t&&st.t<m.t+m.w})).filter(m=>m.b>m.a).sort((a,b)=>a.a-b.a);if(SC.single||stannoIn(g,M,X))for(const m of M)pill(m.a,m.b,m.n,m.on,m.bad);else dueRighe(g,M,X)}
 g.save();g.beginPath();g.rect(ML,top_,w-ML-MR,h-top_);g.clip();g.lineJoin='round';g.lineCap='round';const end=SC.single?p0+W0:Math.min(p0+W0,SC.L);
 if(st.proj){g.strokeStyle=css('--blue');g.lineWidth=1.5;g.setLineDash([5,4]);curve(g,SC.PROJ[st.lead],X,Yf,p0,end);g.setLineDash([])}
 const lw=W0>2500?1.7:2.4;g.strokeStyle=css('--trace');g.lineWidth=lw*.7;g.globalAlpha=+css('--resto');curve(g,SC.S[st.lead],X,Yf,p0,end);g.globalAlpha=1;g.lineWidth=lw;curve(g,SC.S[st.lead],X,Yf,p0,Math.max(p0+1,st.t));g.restore();
 const v=at(SC.S[st.lead],st.t);g.strokeStyle=css('--ora');g.globalAlpha=.5;g.lineWidth=1;g.beginPath();g.moveTo(X(st.t),top_);g.lineTo(X(st.t),h);g.stroke();g.globalAlpha=1;g.fillStyle=css('--ora');g.beginPath();g.arc(X(st.t),Yf(v),5,0,7);g.fill();
 g.fillStyle=css('--ink');g.textAlign='left';{const n=tr(st.lead);g.font='600 16px '+FONT;g.fillText(n,10,Yf(0))}g.font='11px '+FONT;g.fillStyle=css('--ink2');g.textAlign='right';if(LG==='ar')g.direction='rtl';g.fillText(tr(fine?'1 quadretto = 40 ms × 0,1 mV':'1 quadrato = 200 ms × 0,5 mV'),w-MR-6,h-8);g.direction='ltr'}
// i nomi stanno tutti in fila, ciascuno sopra la sua onda?
function stannoIn(g,M,X){let f=-99;for(const m of M){const w=Math.max(X(m.b)-X(m.a)-2,g.measureText(tr(m.n)).width+7),c=(X(m.a)+X(m.b))/2;if(c-w/2<f-2)return false;f=c+w/2+1}return true}
// Se non ci stanno, due righe come in un diagramma a scala: sopra le P, sotto i QRS. Il nome è una volta sola a sinistra
// e ogni segno sta esattamente sopra la sua onda, così si vedono le P bloccate e le P senza rapporto con i QRS
function dueRighe(g,M,X){const P=M.filter(m=>m.n==='P'),Q=M.filter(m=>m.n!=='P'),due=P.length&&Q.length;
 for(const[R,nome,y]of[[P,'P',due?6.5:12.5],[Q,'QRS',due?19:12.5]]){if(!R.length)continue;g.font='600 11px '+FONT;g.textAlign='left';g.fillStyle=css('--ink2');g.fillText(tr(nome),10,y+.5,ML-14);g.textAlign='center';
  R.forEach((m,i)=>{const c=(X(m.a)+X(m.b))/2,w=Math.max(4,X(m.b)-X(m.a)),t=m.n===nome?'':tr(m.n),l=t?g.measureText(t).width+6:0,bordo=q=>q?Math.abs((X(q.a)+X(q.b))/2-c)-(q.n===m.n?l/2:Math.max(4,X(q.b)-X(q.a))/2)-1:1e3,ci=t&&l/2<=Math.min(bordo(R[i-1]),bordo(R[i+1])),z=ci?Math.max(w,l):w,h=ci?12:10;
   g.fillStyle=css(m.bad?'--allarme':m.on?'--ink':'--ink2');g.globalAlpha=m.on||m.bad?1:.7;g.beginPath();g.roundRect(c-z/2,y-h/2,z,h,Math.min(3,z/2));g.fill();g.globalAlpha=1;if(ci){g.fillStyle=css('--page');g.fillText(t,c,y+.5)}})}}
// etichette sopra la striscia: P e QRS di ogni battito
function marks(a,b){const o=[];if(SC.single){for(let k=Math.floor(a/RR);k*RR<b;k++)for(const[p,q,n]of SC.bands)if(n==='P'||n==='QRS'||n==='T')o.push({t:k*RR+p,w:q-p,n})}else for(const m of SC.marks)if(m.t+m.w>a&&m.t<b)o.push(m);return o}
function drawMech(){if($('mech').clientHeight<30)return;const[g,w,h]=fit($('mech')),W0=winW(),p0=0,X=t=>ML+(t-p0)/W0*(w-ML-MR),y1=h-17,Yf=v=>y1-(v-.32)/.72*(y1-6),sp=Math.max(4,W0/300),V=t=>SC.mech((t%SC.L+SC.L)%SC.L).v,fine=SC.single?p0+W0:Math.min(p0+W0,SC.L);
 g.fillStyle=css('--band');g.fillRect(ML,0,w-ML-MR,h-14);
 g.beginPath();g.moveTo(X(p0),h-14);for(let t=p0;t<=fine;t+=sp)g.lineTo(X(t),Yf(V(t)));g.lineTo(X(fine),h-14);g.fillStyle=css('--volf');g.fill();g.beginPath();for(let t=p0;t<=fine;t+=sp)t===p0?g.moveTo(X(t),Yf(V(t))):g.lineTo(X(t),Yf(V(t)));g.strokeStyle=css('--vol');g.lineWidth=2;g.stroke();
 g.font='600 11px '+FONT;g.textBaseline='middle';g.textAlign='center';
 const largo=RR/W0*(w-ML-MR);if(SC.id==='normale')for(let k=Math.floor(p0/RR);k*RR<p0+W0;k++)for(const[t0,n]of[[268,'S1'],[584,'S2']]){const x=X(k*RR+t0);if(x<ML||x>w-MR)continue;g.strokeStyle=css('--ink');g.lineWidth=2.5;g.beginPath();g.moveTo(x,6);g.lineTo(x,20);g.stroke();g.fillStyle=css('--ink');if(largo>110)g.fillText(tr(n),x+(n==='S1'?0:13),n==='S1'?30:13)}
 g.font='11px '+FONT;g.fillStyle=css('--ink2');if(SC.id==='normale')for(const[p,q,n]of[[310,575,'eiezione'],[660,861,'riempimento']])if(largo>330)g.fillText(tr(n),(X(p)+X(q))/2,h-6);
 g.textAlign='left';{const n=tr('Volume del ventricolo sinistro');g.fillText(n,ML+2,h-6)}
 g.strokeStyle=css('--ora');g.globalAlpha=.5;g.lineWidth=1;g.beginPath();g.moveTo(X(st.t),0);g.lineTo(X(st.t),h-14);g.stroke();g.globalAlpha=1;g.fillStyle=css('--ora');g.beginPath();g.arc(X(st.t),Yf(V(st.t)),4,0,7);g.fill()}
const GRID=[['D1','aVR','V1','V4'],['D2','aVL','V2','V5'],['D3','aVF','V3','V6']];
function draw12(){if($('twelve').clientHeight<60||$('twelve').clientWidth<120)return;const[g,w,h]=fit($('twelve')),cw=w/4,ch=h/3,W0=SC.single?RR:SC.w12||2000,t_=SC.single?st.t%RR:st.t,p0=SC.single?0:Math.min(Math.floor(t_/W0)*W0,Math.max(0,SC.L-W0)),mm=cw/((W0+40)/40),R_=rngOf();
 g.fillStyle=css('--paper');g.fillRect(0,0,w,h);g.lineWidth=1;const fine=mm>3;for(const q of[0,1]){if(!q&&!fine)continue;g.strokeStyle=css(q?'--g2':'--g1');g.beginPath();for(let i=0;i*mm<=Math.max(w,h);i++)if((i%5===0)==!!q){const p=Math.round(i*mm)+.5;g.moveTo(p,0);g.lineTo(p,h);g.moveTo(0,p);g.lineTo(w,p)}g.stroke()}
 // 1 mm = 0,1 mV; se la cella è bassa si riduce il guadagno per tutte
 let need=3.1;for(const l of LEADS)need=Math.max(need,R_[l][1]-R_[l][0]+.3);const k=Math.min(Math.max(mm,3.4)*10,(ch-20)/need);
 GRID.forEach((r,j)=>r.forEach((l,i)=>{const x0=i*cw,on=l===st.lead,X=t=>x0+(t-p0)/40*mm;let y0=j*ch+(i<2?ch*.62:l==='V1'||l==='V2'||l==='V3'?ch*.42:ch*.66);y0=clamp(y0,j*ch+14+R_[l][1]*k,(j+1)*ch-5+R_[l][0]*k);const Yf=v=>y0-v*k;
  if(on){g.fillStyle=css('--sel');g.fillRect(x0+1,j*ch+1,cw-2,ch-2);g.strokeStyle=css('--blue');g.lineWidth=2;g.strokeRect(x0+2,j*ch+2,cw-4,ch-4)}
  g.lineJoin='round';g.strokeStyle=css('--trace');g.lineWidth=1.2;g.globalAlpha=+css('--resto')+.04;curve(g,SC.S[l],X,Yf,p0,p0+W0);g.globalAlpha=1;g.lineWidth=1.7;curve(g,SC.S[l],X,Yf,p0,Math.max(p0+1,t_));
  g.fillStyle=css('--ora');g.beginPath();g.arc(X(t_),Yf(at(SC.S[l],t_)),2.8,0,7);g.fill();g.fillStyle=css('--ink');g.font='700 12px '+FONT;g.textAlign='left';g.textBaseline='top';g.fillText(tr(l),x0+7,j*ch+7)}))}

// ------------------------------------------------------------------ fotogramma
let W=0,Ht=0;const prj=new THREE.Vector3();
function place(d,p,dx=0,dy=0,hide){prj.copy(p).project(cam);const x=(prj.x+1)/2*W+dx,y=(1-prj.y)/2*Ht+dy,ok=!hide&&prj.z<1&&x>6&&x<W-6&&y>8&&y<Ht-8;d.style.display=ok?'':'none';if(ok)d.style.transform=`translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}
let goal=null,inq=null,libK='';
// su telefono titolo e comandi coprono una parte della scena: LIB = quanto togliere sopra e sotto, il cuore si inquadra in quel che resta
const LIB=[0,0],telefono=()=>box.clientWidth<=560,misuraLibero=()=>{const o=$('orlo').offsetHeight,t=app.querySelector('.testa'),p=app.querySelector('.piede');if(speciale()&&box.clientHeight<260){LIB[0]=speciale()==='sezione'?26:16;LIB[1]=p.offsetHeight+18}else if(speciale()==='sezione'&&!telefono()){LIB[0]=LIB[1]=0}else if(speciale()&&!telefono()){LIB[0]=o;LIB[1]=p.offsetHeight+12}else if(CO?.on||!telefono()){LIB[0]=o*.6;LIB[1]=0}else{LIB[0]=o+Math.max(0,t.offsetTop-o+t.offsetHeight-(speciale()==='sezione'?2:16));LIB[1]=p.offsetHeight+10}return LIB.join()};
// inquadratura scelta: si ripete da sola quando cambia lo spazio, finché non ci si muove a mano
const inquadra=f=>{inq=f;st.libera=false;f()};
const polar=l=>({pos:{D1:['L'],D2:['F'],D3:['F'],aVR:['R'],aVL:['L'],aVF:['F']}[l]||[l],neg:{D1:['R'],D2:['R'],D3:['L'],aVR:['L','F'],aVL:['R','F'],aVF:['R','L']}[l]||['R','L','F']});
// ------------------------------------------------------------------ elettrodi degli arti scambiati
// Ogni cavo registra il potenziale del punto in cui si trova. Con φ(braccio destro)=0 il braccio sinistro vale D1 e la gamba sinistra D2; la gamba destra ha in pratica
// lo stesso potenziale della sinistra. Da qui tutte le derivazioni si ricavano senza altre ipotesi; le precordiali cambiano solo se cambia la media dei tre arti.
const SCAMBI={RL:['R','L','D1 è capovolta, D2 e D3 si scambiano fra loro, e così aVR e aVL. aVF resta uguale. Può sembrare una destrocardia, ma le precordiali non cambiano.'],RF:['R','F','D2 è capovolta, D1 e D3 si capovolgono e si scambiano fra loro, aVR e aVF si scambiano. aVL resta uguale. In un battito normale D1, D2, D3 e aVF diventano negative e aVR positiva.'],LF:['L','F','D3 è capovolta, D1 e D2 si scambiano fra loro, e così aVL e aVF. aVR resta uguale. Si nota poco: un indizio è una P più alta in D1 che in D2.'],RN:['R','N','D2 diventa quasi una linea piatta, perché i suoi due elettrodi sono entrambi sulle gambe. D1 mostra D3 capovolta, aVR e aVF sono uguali. Cambiano un po’ anche le precordiali.'],LN:['L','N','D3 diventa quasi una linea piatta, perché i suoi due elettrodi sono entrambi sulle gambe. D1 e D2 sono uguali, e così aVL e aVF. Cambiano un po’ anche le precordiali.']};
let scam='';const posto=k=>{const s=SCAMBI[scam];return!s?k:s[0]===k?s[1]:s[1]===k?s[0]:k};
const pesi=(l,q=posto)=>{const P={R:[0,0],L:[1,0],F:[0,1],N:[0,1]},[r,s,f]=['R','L','F'].map(k=>P[q(k)]),c=(a,b,d)=>[0,1].map(i=>a*r[i]+b*s[i]+d*f[i]);return l==='D1'?c(-1,1,0):l==='D2'?c(-1,0,1):l==='D3'?c(0,-1,1):l==='aVR'?c(1,-.5,-.5):l==='aVL'?c(-.5,1,-.5):l==='aVF'?c(-.5,-.5,1):c(-1/3,-1/3,-1/3).map(v=>v+1/3)};
const mescola=S=>{const o={...S};for(const l of LEADS){const[a,b]=pesi(l),v=l[0]==='V'?S[l]:null;o[l]=S.D1.map((x,i)=>a*x+b*S.D2[i]+(v?v[i]:0))}return o};
function registra(s){const S=s.S0||=s.S,P=s.P0||=s.PROJ||proj(S);s.S=scam?mescola(S):S;s.PROJ=scam?mescola(P):P;rngs.delete(s)}
// direzione vera della derivazione, da dove stanno davvero gli elettrodi; nulla se è piatta
const dirVera=l=>{if(l[0]==='V'||!scam)return AXS[l];const[a,b]=pesi(l),u=[0,1,2].map(i=>a*AXS.D1[i]+b*AXS.D2[i]);return V3.len(u)<.01?null:V3.norm(u)};
function diceScambio(l){if(l[0]==='V')return tr(pesi(l).some(v=>Math.abs(v)>.01)?'Con questo scambio cambia un po’, perché si sposta il riferimento comune delle precordiali.':'Con questo scambio resta uguale.');const p=pesi(l);if(p.every(v=>Math.abs(v)<.01))return tr('Con questo scambio è una linea piatta.');
 for(const k of[1,-1,.5])for(const m of[l,'D1','D2','D3','aVR','aVL','aVF']){const q=pesi(m,x=>x);if(p.every((v,i)=>Math.abs(v-k*q[i])<.01))return m===l&&k===1?tr('Con questo scambio resta uguale.'):trx(k===1?'Con questo scambio registra {x}.':k<0?'Con questo scambio registra {x} capovolta.':'Con questo scambio registra {x}, alta la metà.',tr(m))}return''}
function scriviScambio(){const q=document.querySelectorAll('#t-der [data-scam]');q.forEach(b=>{b.setAttribute('aria-pressed',b.dataset.scam===scam);if(scam&&b.dataset.scam===scam)$('scam-n').textContent=b.textContent});$('scam-t').textContent=scam?tr(SCAMBI[scam][2]):'';$('scam-b').hidden=!scam;$('b-scam').hidden=!scam}
function scambia(k,vedi){k=SCAMBI[k]?k:'';if(k!==scam){scam=k;registra(SC);for(const p of['R','L','F','N']){const c=ECOL[posto(p)],em=posto(p)==='N'?0x333840:c,e=el[p];for(const m of[e.g.children[1].material,e.band.material,e.cable.material]){m.color.set(m===e.cable.material&&posto(p)==='N'?0x4a4e57:c);m.emissive.set(em)}document.querySelector(`#mini [data-e="${p}"]`)?.style.setProperty('--c','#'+c.toString(16).padStart(6,'0'))}
  if(k&&speciale())setView('corpo');setLead(st.lead)}scriviScambio();if(vedi)misuraLibero();dirty=true}
function setLead(l){st.lead=l;const d=$('der');d.textContent=tr(l);d.setAttribute('aria-label',trx('Derivazione {x}',tr(l)));$('der-n').textContent=trx('Derivazione {x}','').trim();for(const o of document.querySelectorAll('#t-der [data-der]')){o.textContent=tr(o.dataset.der);o.setAttribute('aria-pressed',o.dataset.der===l)}stringi(d);document.querySelectorAll('#cells button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===l));$('lead-n').textContent=trx('Derivazione {x}',tr(l));$('lead-d').textContent=(s=>s[0].toLocaleUpperCase(LG)+s.slice(1))(scam?diceScambio(l):tr(LT[l]+'.'));
 const P_=polar(l),pos=P_.pos.map(posto),neg=P_.neg.map(posto),lim=l[0]!=='V',ver=dirVera(l);st.piatta=!ver;st.pos=pos;st.neg=neg;
 for(const k in el){const on=pos.includes(k),n=neg.includes(k),e=el[k];e.on=on;e.off=n;e.h.visible=on||(n&&e.limb);e.h.material.color.set(on?TEMI[tema].asse:TEMI[tema].spento);e.lab.classList.toggle('on',on);
  if(e.cable){e.cable.material.opacity=on||n?1:.35;e.cable.scale.setScalar(1);e.band.material.emissiveIntensity=on||n?.75:.2}
  const m=document.querySelector(`#mini [data-e="${k}"]`);if(m){m.classList.toggle('on',on);m.classList.toggle('neg',n);m.querySelector('text').textContent=on?'+':n?'−':''}}
 const u=vec(ver||[0,0,0]);st.u=u;st.len=l[0]==='V'?vec(ELE[l]).sub(Cv).length()-.8:10.5;const a=Cv.clone().addScaledVector(u,l[0]==='V'?-5:-st.len),b=Cv.clone().addScaledVector(u,st.len);axisRod(a,b);st.a=a;st.b=b;
 const p=linkG.attributes.position,e=SHOW[pos[0]],n=neg.length===1?SHOW[neg[0]]:null;p.setXYZ(0,b.x,b.y,b.z);p.setXYZ(1,...e);p.setXYZ(2,a.x,a.y,a.z);p.setXYZ(3,...(n||[a.x,a.y,a.z]));p.needsUpdate=true;link.computeLineDistances();
 st.pair=lim;if(lim){const p=SHOW[pos[0]],a=SHOW[neg[0]],b=SHOW[neg[1]]; // aVR, aVL, aVF: il − è la media degli altri due, a metà strada fra loro
  if(b){const m=V3.mul(V3.add(a,b),.5);TRATTI[0].set(m,p,.12,1);TRATTI[1].set(a,m,0,.12);TRATTI[2].set(b,m,0,.12)}else{TRATTI[0].set(a,p,0,1);TRATTI[1].set();TRATTI[2].set()}}
 else{TRATTI[0].set(C,SHOW[pos[0]],0,1);TRATTI[1].set();TRATTI[2].set()} // V1-V6: il − è la media dei tre arti, in pratica il centro del torace
 if(st.eye)inquadra(VIEWS.elettrodo);tidy();VI?.scegli();dirty=true}
let dirty=true,phL='';
const cellV=new Float32Array(H.N);let cellT=-1,cellS=null;
// potenziale di ogni cella, da tutti i battiti in corso
function cells(t){if(cellT===t&&cellS===SC)return cellV;cellT=t;cellS=SC;if(SC.cells){SC.cells(t,cellV);if(SC.dynV&&SC.dynA)return cellV}
 const e=SC.ev(t);for(const a of H.cells){const ty=H.typ[a];if(ty===2?SC.dynV:SC.dynA)continue;let v=0;for(const q of ty===2?e.v:e.a){const m=q.m;if(m.at[a]<1e8)v=Math.max(v,(m.amp?m.amp[KR.ix[a]]:1)*vm(t-q.o,m.at[a],m.apd[a]+(q.d||0),ty))}cellV[a]=v}return cellV}
function dynTex(D,t,ty){const f=SC.state,s=dynBuf,{ix,d}=D;for(const a of H.cells)if(H.typ[a]===ty){const q=f(t,a);s[a*4]=q[0];s[a*4+1]=q[1];s[a*4+2]=q[2]}for(let i=0;i<ix.length;i+=2){const o=ix[i]*4,b=ix[i+1]*4;d[o]=s[b];d[o+1]=s[b+1];d[o+2]=s[b+2]}D.t.needsUpdate=true}
const dynBuf=new Uint8Array(H.N*4);
function update(){
 const t=st.t%SC.L,e=SC.ev(t),M=SC.mech(t),v=M.v,ed=clamp((1-v)/.6);
 const f1=(q,i)=>q[i]?t-q[i].o:-999;U.uTv.value=f1(e.v,0);U.uTv2.value=f1(e.v,1);U.uTa.value=f1(e.a,0);U.uTa2.value=f1(e.a,1);
 if(e.v[0])U.tV.value=texOf(e.v[0].m,2);if(e.v[1])U.tV2.value=texOf(e.v[1].m,2);if(e.a[0]){U.tA.value=texOf(e.a[0].m,1);U.uCi.value=e.a[0].m.ciclo||0}if(e.a[1])U.tA2.value=texOf(e.a[1].m,1);
 U.uDa.value.set(e.v[0]?.d||0,e.v[1]?.d||0,e.a[0]?.d||0,e.a[1]?.d||0);U.uDyn.value.set(SC.dynV?1:0,SC.dynA?1:0);if(SC.dynV)dynTex(DY.V,t,2);if(SC.dynA)dynTex(DY.A,t,1);U.uG.value=SC.cond(t);
 // prima della sistole atriale il ventricolo è un po' meno pieno: stessa legge, valori piccoli
 U.uD.value=1.3*ed;U.uK.value=Math.max(0,1-v/(1-U.uD.value/LVL));const pr=M.p??0;U.uTw.value=.38*ed+.07*pr*(1-ed);U.uA.value=M.c;for(const[k,p]of[['sa',SA],['av',AVN]])cond.userData[k].position.set(...V3.add(defJ(p),tacN[k]));
 const m=M.m,a=M.a;valves.forEach(q=>q.set(q.kind==='AV'?m:a,pr));
 const d=CO?.vett?.()||tipAt(t),tip=Cv.clone().add(d);aVec.set(Cv,d);
 const f=Cv.clone().addScaledVector(st.u,d.dot(st.u));shadow(Cv,f);dash.visible=d.length()>.3;const p=dashG.attributes.position;p.setXYZ(0,tip.x,tip.y,tip.z);p.setXYZ(1,f.x,f.y,f.z);p.needsUpdate=true;dash.computeLineDistances();
 trail.visible=st.trail;trailTo(t);
 if(st.loc){const cv_=cells(t);regs.forEach((r,i)=>{const o=[0,0,0];for(let k=0;k<r.e.length;k+=3){const ty=H.typ[r.e[k]];o[r.e[k+2]]-=(ty===2?PAR.gV:PAR.gA)*GR.h*(cv_[r.e[k+1]]-cv_[r.e[k]])}locA[i].set(r.p,vec(o).multiplyScalar(VSC*3.2),.2)})}else locA.forEach(q=>q.g.visible=false);
 const ph=SC.phase(t),key=SC.id+ph[0]+t.toFixed(0);if(key!==phL){phL=key;racconta(ph)}
 const mv=at(SC.S[st.lead],t);$('lead-v').textContent=(Math.abs(mv)<.005?'':mv<0?'−':'+')+dec(Math.abs(mv).toFixed(2))+' mV';
 const pv=at(SC.PROJ[st.lead],t);$('lead-x').textContent=tr(Math.abs(mv)>=.1&&pv*mv<=0?LX[0]:Math.abs(mv)<.035?LX[1]:mv>0?LX[2]:LX[3]);
 $('val').textContent=tr(VALV[m>.5?(a>.5?3:0):(a>.5?2:1)]);if(st.play)$('lead-x').textContent='';$('ms').textContent=SC.single?Math.round(t)+' ms':dec((st.t/1000).toFixed(2))+' s';
 const r=$('time');r.max=span()-1;r.value=st.t;r.style.setProperty('--p',(st.t/r.max).toFixed(4));const vt=Math.round(t)+' ms, '+tr(ph[0]);r.setAttribute('aria-valuetext',vt);const fo=$('foglio');fo.setAttribute('aria-valuemax',r.max);fo.setAttribute('aria-valuenow',Math.round(st.t));fo.setAttribute('aria-valuetext',vt);
 VI?.aggiorna();drawStrip();drawMech();draw12()}
// ---- quando disegnare. Con la scena ferma non si ridisegna nulla; ogni evento o modifica la risveglia per quasi un secondo, così etichette e assestamenti finiscono il loro movimento
let last=0,fino=0,disegni=0;const sveglia=()=>{fino=performance.now()+900},ascolto={capture:true,passive:true};
for(const e of['pointerdown','pointerup','pointercancel','wheel','keydown','keyup','click','input','change','focusin','transitionend','fullscreenchange','hashchange','resize','pageshow'])addEventListener(e,sveglia,ascolto);
addEventListener('pointermove',e=>{if(e.buttons)sveglia()},ascolto);document.addEventListener('visibilitychange',sveglia);cv.addEventListener('webglcontextrestored',()=>dirty=true);
// la camera si confronta con l'ultimo disegno, non con il fotogramma prima: così lo smorzamento finisce senza scarti
const camK=new Float64Array(32),camMossa=()=>{cam.updateMatrixWorld();const a=cam.matrixWorld.elements,b=cam.projectionMatrix.elements;let m=false;for(let i=0;i<16;i++)if(Math.abs(a[i]-camK[i])>(i>11?1e-4:1e-6)||Math.abs(b[i]-camK[i+16])>1e-6){m=true;break}if(m){camK.set(a);camK.set(b,16)}return m};
// ---- nitidezza. In movimento scende di un quarto se i fotogrammi sono lenti e, dopo un tratto fluido, riprova a risalire; ogni tentativo fallito raddoppia l'attesa, così non oscilla. A scena ferma torna sempre piena
const fpsA=[],prPiena=()=>Math.min(devicePixelRatio,2);let prTetto=prPiena(),prMoto=prTetto,prOra=prTetto,motoT=0,nitT=6000,attesa=8000,saliT=0,provaT=-1e9;
function nitidezza(n,raw,attivo){const mx=prPiena(),mn=Math.min(1,mx);if(mx!==prTetto){prMoto=prMoto===prTetto?mx:Math.min(prMoto,mx);prTetto=mx;dirty=true}
 if(attivo){motoT=n;fpsA.push(raw);if(fpsA.length>120)fpsA.shift();if(n>nitT&&fpsA.length===120&&!document.hidden){nitT=n+2500;const m=[...fpsA].sort((a,b)=>a-b)[60],lenti=fpsA.filter(x=>x>25).length;
  if(m>18.5||lenti>12){if(prMoto>mn){prMoto=Math.max(mn,prMoto-.25);fpsA.length=0;if(n-provaT<15000)attesa=Math.min(attesa*2,3e5);provaT=-1e9;saliT=n+attesa}}
  else if(prMoto<mx&&n>saliT&&m<17.5&&lenti<3){prMoto=Math.min(mx,prMoto+.25);fpsA.length=0;provaT=n;saliT=n+attesa}}}
 const pr=n-motoT<350?prMoto:mx;if(pr===prOra)return false;prOra=pr;R.setPixelRatio(pr);return true}
function frame(n){requestAnimationFrame(frame);const raw=n-last,dtm=Math.min(60,raw);last=n;
 if(st.play&&!calcola){st.t=(st.t+dtm*st.v)%span();dirty=true}else if(st.t>=span())st.t%=span();
 if(goal){const k=1-Math.exp(-dtm/130);cam.position.lerp(goal.p,k);ctl.target.lerp(goal.t,k);if(cam.position.distanceTo(goal.p)<.05)goal=null}
 muoviTasti(dtm);ctl.update();const w=box.clientWidth,h=box.clientHeight,lb=misuraLibero();if(w!==W||h!==Ht||lb!==libK){W=w;Ht=h;libK=lb;R.setSize(w,h,false);cam.aspect=w/h;if(w>700&&!CO?.on)cam.setViewOffset(w,h,-Math.min(70,w*.06),speciale()?(LIB[1]-LIB[0])/2:0,w,h);else if(LIB[0]!==LIB[1])cam.setViewOffset(w,h,speciale()&&h<260?-72:0,(LIB[1]-LIB[0])/2,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix();dirty=true;if(inq&&!st.libera)inq()}
 if(CO?.on){CO.passo(n,dtm);if(CO.piena)return;if(!CO.lab||dirty){if(CO.vett)dirty=true}}
 const attivo=camMossa()||dirty||!!goal||!!CO?.on||pair.visible&&!fermoMoto.matches;if(attivo)sveglia();
 if(!nitidezza(n,raw,attivo)&&!attivo&&n>fino)return;
 if(dirty&&!CO?.lab){update();dirty=false}
 if(pair.visible){pairU.wh.value.set(W,Ht);pairU.re.value=fermoMoto.matches?.75:.72+.28*Math.sin(n/420)}
 disegni++;R.render(CO?.lab?CO.scena:scene,cam);CO?.fine();if(CO?.lab)return;
 // se a sinistra non c'è posto per «− Braccio destro», i nomi degli arti salgono sopra i poli come sul telefono
 const eR=el.R,xR=st.body?(prj.copy(eR.p).project(cam).x+1)/2*W:W,strR=W<560||st.body&&xR-46-(eR.w||=eR.lab.offsetWidth)<8;
 for(const k in el){const e=el[k],isV=!e.limb,out=isV&&e.p.clone().sub(new THREE.Vector3(0,e.p.y,-1.2)).dot(cam.position.clone().sub(e.p))<0,sd=k==='R'||k==='N'?-1:1;
  place(e.lab,e.p,isV?0:sd*(e.on||e.off?42:16)+(strR?(k==='N'||k==='F'?sd*((e.w||=e.lab.offsetWidth)/2-34):sd*((e.w||=e.lab.offsetWidth)/2-12))-sd*(e.on||e.off?42:16):sd*(e.w||=e.lab.offsetWidth)/2),isV?-20:strR?(k==='N'?42:k==='F'?24:-24):k==='N'||k==='F'?-2:0,isV?!e.g.visible||(st.body&&!e.on)||(out&&!e.h.visible):!st.body)}
 const lim=st.lead[0]!=='V';const ds=!!speciale();place(lp,st.b,0,0,st.eye||st.body||ds||st.piatta);place(lm,st.a,0,0,st.eye||st.body||ds||st.piatta);VI?.passo();
 place(sg1[0],el[st.pos[0]].p,lim?(st.pos[0]==='R'?-24:24):22,0,!st.body);for(let i=0;i<3;i++){const k=st.neg[i];place(sg1[i+1],k?el[k].p:Cv,k==='R'?-24:24,0,!st.body||!k)}
 place(boxLab,bxP,0,14,!st.body);disponiEti(n,dtm)}
const bxP=vec([BOX[0]+.5,BOX[1]-5,BOX[2]]);

// ------------------------------------------------------------------ etichette anatomiche
// deformazione del battito, uguale a deform() degli shader, perché il punto indicato segua il muscolo
function defJ(p){const mix=(a,b,k)=>a+(b-a)*k,k_=U.uK.value,D=U.uD.value,tw=U.uTw.value,uA=U.uA.value;let q=p;for(const A of[RA,LA]){const e=V3.sub(q,A.c),d=Math.hypot(e[0]/A.r[0],e[1]/A.r[1],e[2]/A.r[2]);q=V3.add(A.c,e,1-.15*uA*(1-sst(1.02,1.5,d)))}
 const d=V3.sub(q,O);let s=V3.dot(d,AX);const u=V3.dot(d,EU),w=V3.dot(d,EW),r=Math.hypot(u,w),pr=(l,c)=>{const x=(Math.max(s,0)-LV.cs)/l;return c*Math.sqrt(Math.max(0,1-x*x))},wv=sst(-1.8,.4,s),k=k_*wv,re=pr(LV.li,LV.ri),rp=Math.max(pr(LV.le,LV.re),re+.001),c=k*re*re,
 h=r<re?r*Math.sqrt(1-k):(r<rp?Math.sqrt(Math.max(0,r*r-c)):Math.sqrt(Math.max(0,rp*rp-c))+(r-rp)*(1-.45*k)),f=h/Math.max(r,1e-4),an=tw*wv*(s/8-.35),ca=Math.cos(an),sa=Math.sin(an),u2=(u*ca-w*sa)*f,w2=(u*sa+w*ca)*f;s+=D*(s>0?clamp(1-s/8.8):sst(-6.5,0,s));
 const g=(1-sst(6,8.5,r))*Math.max(sst(1.25,2.3,Math.hypot(p[0]-2.05,p[2]-mix(-3.65,-2.5,sst(1,-7,p[1])))),sst(6.8,7.8,p[1]))*(1-(1-sst(-1.2,.3,p[0]))*(1-sst(-4.8,-2.2,p[1])));return p.map((v,i)=>mix(v,O[i]+AX[i]*s+EU[i]*u2+EW[i]*w2,g))}
const NSVG='http://www.w3.org/2000/svg',fili=$('fili'),etiOn=new Set(),PTC={'Nodo senoatriale':[SA],'Vie internodali':[13,16].map(i=>cond.userData.vie[i]),'Fascio di Bachmann':[13,16,10].map(i=>cond.userData.bach[i]),'Nodo atrioventricolare':[AVN],'Fascio di His':[HIS],'Branca destra':[sR(3,orlo(sR,3))],'Branca sinistra':[sL(1.8,orlo(sL,1.8))],'Fibre di Purkinje':[...PAR.lv.map(q=>sL(q[0][0]+.3,Math.atan2(q[0][2],q[0][1]))),sP(4.6,-.3)]},
 tolto=p=>{const d=V3.sub(p,O);return V3.dot(d,NC)>quota(V3.dot(d,AX),V3.dot(d,TD),1)+.2},ETIS=ETI.map(([n,g,pt])=>{pt=PTC[n]||pt;const d=mkLab(n,'');d.className='eti';d.style.display='none';const l=document.createElementNS(NSVG,'path'),c=document.createElementNS(NSVG,'circle');c.setAttribute('r',2.8);l.style.display=c.style.display='none';fili.append(l,c);return{n,g,d,l,c,pt:pt.map(p=>({p,t:tac(p),m:g==='valvole'?1:g==='coronarie'?.3:0})),v:-1,su:false}}),PUNTI=ETIS.flatMap(e=>e.pt);
// Che cosa si vede: si disegna il solo cuore in piccolo, con gli stessi tagli e lo stesso battito, e si confronta la profondità di ogni punto con la superficie davanti
const NP=Math.max(1,PUNTI.length),rtS=new THREE.WebGLRenderTarget(384,288,{depthTexture:new THREE.DepthTexture(384,288,THREE.UnsignedIntType)}),rtP=new THREE.WebGLRenderTarget(NP,1,{depthBuffer:false}),camS=cam.clone(),
 matP=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{td:{value:rtS.depthTexture},P:{value:Array.from({length:NP},()=>new THREE.Vector4())},pv:{value:new THREE.Matrix4()},nf:{value:new THREE.Vector2(cam.near,cam.far)}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform highp sampler2D td;uniform vec4 P[${NP}];uniform mat4 pv;uniform vec2 nf;void main(){vec4 q=P[int(gl_FragCoord.x)],c=pv*vec4(q.xyz,1.);vec2 u=c.xy/c.w*.5+.5,px=1./vec2(textureSize(td,0));float v=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){if(max(abs(float(i)),abs(float(j)))>1.+q.w)continue;float d=texture2D(td,u+vec2(i,j)*px).x,z=nf.x*nf.y/(nf.y-(nf.y-nf.x)*d);if(c.w-z<.22+.2*q.w&&z-c.w<.3+.5*q.w)v+=1.;}gl_FragColor=vec4(step(q.w>0.?1.:3.,v));}`}),
 scP=new THREE.Scene(),visti=new Uint8Array(NP*4);{const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),matP);m.frustumCulled=false;m.layers.set(2);scP.add(m)}
camS.layers.set(2);heart.traverse(o=>o.layers.enable(2));scene.traverse(o=>{if(o.isLight)o.layers.enable(2)});
// nelle lezioni comandano loro: solo i nomi scelti dal passo, con il testo del passo; fuori dalle lezioni è null e valgono le caselle
let soloEti=null;
function indica(q){for(const e of ETIS){e.d.style.display=e.l.style.display=e.c.style.display='none';e.su=false;const t=tr(q?.[e.n]||e.n);if(e.d.textContent!==t){e.d.textContent=t;e.w=0}}soloEti=q;etiK='';dirty=true}
// nella sezione trasversale camere e vasi hanno i nomi disegnati da viste.js
const accesa=e=>soloEti?e.n in soloEti:etiOn.has(e.g)&&!(speciale()==='sezione'&&(e.g==='camere'||e.g==='vasi'));
let etiT=0,etiCorre=false,etiPronte=false,etiK='';
function profondita(){camS.copy(cam,false);camS.layers.set(2);camS.updateMatrixWorld();R.setRenderTarget(rtS);R.clear();R.render(scene,camS);R.setRenderTarget(null)}
async function guardaEti(n){if(etiCorre||st.mode==='trasparente'||n-etiT<130)return;const k=cam.position.toArray().concat(ctl.target.toArray()).map(x=>x.toFixed(2)).join()+st.mode+idR+(st.play?Math.floor(n/300):st.t.toFixed());if(k===etiK)return;etiCorre=true;etiT=n;
 try{if(!etiPronte){R.setRenderTarget(rtS);const a=R.compileAsync(scene,camS);R.setRenderTarget(null);await a;etiPronte=true}
  etiK=k;PUNTI.forEach((q,i)=>matP.uniforms.P.value[i].set(...V3.add(defJ(q.p),q.t),q.m));profondita();matP.uniforms.pv.value.multiplyMatrices(camS.projectionMatrix,camS.matrixWorldInverse);R.setRenderTarget(rtP);R.render(scP,camS);R.setRenderTarget(null);await R.readRenderTargetPixelsAsync(rtP,0,0,NP,1,visti);PUNTI.forEach((q,i)=>q.v=visti[i*4]>127)}catch(e){console.error(e)}etiCorre=false;sveglia()}
// le valvole si vedono solo aprendo il cuore; nella vista delle valvole gli atri, le vene e i vasi lontani sono tolti
const TOLTI=/^(Atrio|Auricola|Ven[ae] (cava|polm)|Arteria|Arco|Aorta disc|Tronco brac|Carotide|Succlavia|Apice)/,cePer=(e,m)=>m==='intero'?e.g!=='valvole':m==='valvole'?!TOLTI.test(e.n):m!=='spaccato'||e.n!=='Scheletro fibroso';
const prE=(q,mosso)=>{prj.set(...V3.add(mosso?defJ(q.p):q.p,q.t)).project(cam);return[(prj.x+1)/2*W,(1-prj.y)/2*Ht]};
// Disposizione: due colonne ai lati del cuore, in ordine di altezza e senza sovrapposizioni. Si calcola sulla posizione a riposo, così il battito muove solo l'estremo della linea
function disponiEti(n,dt_){const attive=(soloEti?Object.keys(soloEti).length:etiOn.size)&&!st.body&&!st.eye&&W>0;if(attive&&ETIS.some(e=>e.g!=='conduzione'&&accesa(e)))guardaEti(n);const vis=[],tra=st.mode==='trasparente';
 for(const e of ETIS){let i=-1;if(attive&&accesa(e)&&cePer(e,st.mode)){if(e.g==='conduzione')i=st.cond&&st.mode!=='valvole'?Math.max(0,e.pt.findIndex(q=>st.mode!=='spaccato'||!tolto(q.p))):-1;else if(tra)i=0;else i=e.v>=0&&e.pt[e.v].v?e.v:e.pt.findIndex(q=>q.v)}e.v=i;if(i>=0){e.r=prE(e.pt[i]);if(e.r[0]<4||e.r[0]>W-4||e.r[1]<4||e.r[1]>Ht-4)e.v=-1;else vis.push(e)}}
 const picc=W<560,h=picc?18:23,/* nelle lezioni in basso a sinistra c’è il pulsante di pausa */alti=[app.querySelector('.testa').offsetHeight+$('orlo').offsetHeight+(picc?22:44),picc?app.querySelector('.nav').offsetTop+app.querySelector('.nav').offsetHeight+14:innerWidth<=900?64:30],piede=app.querySelector('.piede').offsetHeight+22,mini=0;
 const xs=vis.length?ETIS.flatMap(e=>cePer(e,st.mode)?e.pt.map(q=>prE(q)[0]):[]).filter(x=>x>0&&x<W):[];const lo=Math.min(...xs),hi=Math.max(...xs),cx=(lo+hi)/2,lati=[[],[]],piedi=[piede+(soloEti&&picc?48:0),piede],cap=[0,1].map(i=>Math.max(1,Math.floor((Ht-alti[i]-piedi[i]-h/2)/h)+1));
 vis.forEach(e=>lati[e.r[0]<cx+(e.n==='Branca destra'?(hi-lo)*.2:0)?0:1].push(e));for(const i of[0,1])while(lati[i].length>cap[i]&&lati[1-i].length<cap[1-i]){let b=lati[i][0];for(const e of lati[i])if(Math.abs(e.r[0]-cx)<Math.abs(b.r[0]-cx))b=e;lati[i].splice(lati[i].indexOf(b),1);lati[1-i].push(b)}
 const mostra=new Set();lati.forEach((L,i)=>{if(L.length>cap[i]){L.sort((a,b)=>ETIS.indexOf(a)-ETIS.indexOf(b));L.length=cap[i]}if(!L.length)return;L.sort((a,b)=>a.r[1]-b.r[1]);const giu=Ht-piedi[i]-h/2;let y=alti[i]-h;for(const e of L)e.ty=y=Math.max(e.r[1],y+h);y=giu+h;for(let j=L.length-1;j>=0;j--)y=L[j].ty=Math.min(L[j].ty,y-h);
  for(const e of L)e.d.style.display='';const lw=Math.max(...L.map(e=>e.w||=e.d.offsetWidth)),m=picc?14:30,x=i?Math.min(hi+m,W-lw-(picc?6:70)):Math.max(lo-m,lw+8);for(const e of L){e.tx=x;e.lato=i;mostra.add(e)}});
 const k=1-Math.exp(-dt_/90);for(const e of ETIS){const on=mostra.has(e);if(!on){if(e.su||e.d.style.display!=='none'){e.d.style.display=e.l.style.display=e.c.style.display='none';e.su=false}continue}
  if(!e.su){e.x=e.tx;e.y=e.ty;e.su=true;e.l.style.display=e.c.style.display=''}else{e.x+=(e.tx-e.x)*k;e.y+=(e.ty-e.y)*k}
  const a=prE(e.pt[e.v],true),f=q=>q.toFixed(1);e.d.style.transform=`translate(${e.lato?'0':'-100%'},-50%) translate(${f(e.x)}px,${f(e.y)}px)`;e.l.setAttribute('d',`M${f(e.x)} ${f(e.y)}h${e.lato?-8:8}L${f(a[0])} ${f(a[1])}`);e.c.setAttribute('cx',f(a[0]));e.c.setAttribute('cy',f(a[1]))}}
const caselle=[...document.querySelectorAll('[data-eti]')];let etiPrima=null;
function usaEti(v,salva=true){etiOn.clear();for(const k of v)if(caselle.some(c=>c.dataset.eti===k))etiOn.add(k);caselle.forEach(c=>c.checked=etiOn.has(c.dataset.eti));$('e-tutte').checked=etiOn.size===caselle.length;$('e-tutte').indeterminate=etiOn.size>0&&etiOn.size<caselle.length;if(etiOn.size)etiPrima=[...etiOn];app.classList.toggle('con-eti',etiOn.size>0);$('b-eti').setAttribute('aria-pressed',etiOn.size>0);etiK='';VI?.nomi();dirty=true;if(salva&&!speciale())memoria.scrivi({etichette:[...etiOn]})}
const tutteEti=()=>usaEti(etiOn.size?[]:etiPrima||caselle.map(c=>c.dataset.eti));$('b-eti').onclick=tutteEti;
caselle.forEach(c=>c.onchange=()=>usaEti(caselle.filter(q=>q.checked).map(q=>q.dataset.eti)));$('e-tutte').onchange=e=>usaEti(e.target.checked?caselle.map(c=>c.dataset.eti):[]);

// ------------------------------------------------------------------ comandi
const tgt=vec([.8,1.2,1]),SPECIALI=['triangolo','cerchio','sezione'],fitD=()=>{const h=box.clientHeight;return h/Math.min(box.clientWidth,Math.max(90,h-LIB[0]-LIB[1]))};
function look(d,dist,t=tgt,fx){const q=vec(V3.norm(d));goal={t:t.clone(),p:t.clone().addScaledVector(q,dist*(fx||fitD()))}}
const ht=vec([1.6,-.3,1.6]);
// su telefono lo spazio è poco: stesse viste, più vicine e centrate sul cuore
const intorno=(d,dist)=>telefono()?look(d,dist*.7,ht):look(d,dist);
const VIEWS={corpo:()=>{if(telefono())return look([.10,.03,1],350,vec([9,-70,0]));const a=box.clientWidth/box.clientHeight;look([.10,.03,1],a<1?Math.max(560,300/a):Math.max(470,250/a),vec(a<1?[9,-70,0]:[10,-66,0]),1)},davanti:()=>intorno([0,.02,1],66),sinistra:()=>intorno([1,.04,.02],62),piedi:()=>intorno([0,-1,.08],62),obliquo:()=>intorno([.52,.24,.95],64),cuore:()=>look([.3,.15,1],36,ht),elettrodo:()=>{const u=V3.add(dirVera(st.lead)||AXS[st.lead],[0,.001,.03]);look(u,(st.lead[0]==='V'?44:50)*(telefono()?.62:1),ht)},
 triangolo:()=>look([.02,.03,1],telefono()?58:54,Cv.clone().add(vec([0,-.4,0]))),cerchio:()=>look([.02,.03,1],telefono()?72:61,Cv.clone().add(vec([0,-1.4,0]))),sezione:()=>{const w=box.clientWidth,h=box.clientHeight;if(telefono()||h<260)return look([0,-1,.02],98,vec([1,FETTA_Y,-.6]));
  // il torace (33,8 × 27,8 cm) riempie l'altezza sotto le tracce, anche dietro i comandi; ai lati resta posto per i nomi
  const p=app.querySelector('.piede').offsetHeight,s=Math.min((h-112)/27.8,(w-330)/33.8),su=100+Math.max(0,h-p-150-27.8*s)/2;look([0,-1,.02],h/(2*s*Math.tan(cam.fov*Math.PI/360)),vec([.8,FETTA_Y,14.9-(h/2-su)/s]),1)}};
// viste schematiche: ognuna si apre con l'aspetto del cuore che le serve; uscendo torna quello di prima
let aspettoPrima=null,etiFuori=null;
// anche le etichette: ogni vista schematica ha le sue, e fuori tornano quelle scelte
const ETV={triangolo:[],cerchio:[],sezione:['camere','vasi']};function cambiaDis(v){if(st.dis)ETV[st.dis]=[...etiOn];else etiFuori=[[...etiOn],etiPrima];st.dis=v;if(v)usaEti(ETV[v],false);else if(etiFuori){usaEti(etiFuori[0],false);etiPrima=etiFuori[1];etiFuori=null}}
const speciale=()=>CO?.on?'':st.dis||'';
function setView(v){const sp=SPECIALI.includes(v);if(sp)scambia('');/* il triangolo e la ruota spiegano le derivazioni con gli elettrodi al posto giusto */if(sp&&v!==st.dis){aspettoPrima??=st.mode;cambiaDis(v);st.view=v;st.near=st.eye=st.body=false;setMode(v==='sezione'?'spaccato':'intero')}else if(!sp&&st.dis){cambiaDis('');const m=aspettoPrima;aspettoPrima=null;setMode(m==='trasparente'?m:'intero')}
 if(st.mode==='valvole')setMode('intero');st.view=v;st.near=v==='cuore';st.eye=v==='elettrodo';st.body=v==='corpo';if(!sp&&v!=='cuore'&&v!=='elettrodo'&&st.mode==='spaccato')setMode('intero');inquadra(VIEWS[v]);if(sp&&goal){misuraLibero();VIEWS[v]();cam.position.copy(goal.p);ctl.target.copy(goal.t);goal=null}tidy()}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));$('mini').onclick=()=>setView('corpo');
ctl.addEventListener('start',()=>{goal=null;st.libera=true;if(st.eye){st.eye=false;tidy()}});
// asse, vettore e sistema di conduzione stanno sul livello 1: nella vista delle valvole la camera non li guarda
scene.traverse(o=>{if([9,10,11,12,13,20].includes(o.renderOrder))o.layers.set(1)});cond.traverse(o=>o.layers.set(1));cam.layers.enable(1);
const CV=vec([0,1,2].map(i=>['mi','tr','ao','pu'].reduce((q,k)=>q+SEMIL.piani[k].c[i]/4,0))); // centro delle quattro valvole
const DV=V3.norm([-.57,.74,-.36]),ALTO=(()=>{const v=V3.sub(SEMIL.piani.mi.c,SEMIL.piani.tr.c),l=V3.norm(V3.add(v,DV,-V3.dot(v,DV)));return V3.norm(V3.cross(l,DV))})(); // mitrale a sinistra e tricuspide a destra, alla stessa altezza
function orienta(u){cam.up.copy(u);ctl._quat.setFromUnitVectors(cam.up,new THREE.Vector3(0,1,0));ctl._quatInverse.copy(ctl._quat).invert()}
const nomeAspetto=()=>{$('b-aspetto').firstChild.textContent=document.querySelector('#t-aspetto [data-mode='+st.mode+']').textContent;$('b-aspetto').setAttribute('aria-label',tr('Aspetto del cuore')+': '+$('b-aspetto').firstChild.textContent)};
// fasci pieni: si coprono fra loro nel modo giusto solo se scrivono la profondità
function condDi(){const s=st.mode==='spaccato'&&speciale()!=='sezione';DIETRO.forEach(d=>d.visible=s);condMat.depthWrite=s&&condMat.uniforms.uF.value>0}
const velato=(q,tr)=>{q.transparent=tr;q.opacity=tr?.26:1;q.depthWrite=!tr;q.needsUpdate=true};
function setMode(m){// le valvole hanno una vista loro; nel triangolo e nel cerchio lo spaccato chiude il disegno, nella sezione trasversale segue il piano del torace
 if(st.dis&&!CO?.on&&(m==='valvole'||m==='spaccato'&&st.dis!=='sezione')){cambiaDis('');aspettoPrima=null;st.view='davanti'}
 const oriz=speciale()==='sezione',sp=m==='spaccato'&&!oriz;st.mode=m;if(sp)finisciTaglio();nomeAspetto();document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===m));U.uCut.value=sp?1:0;condMat.depthTest=sp;condDi();const val=m==='valvole';U.uVal.value=val?1:0;VENOSI.forEach(q=>q.visible=!val);mAtr.visible=mFib.visible=mGra.visible=!val;mSche.visible=val;FODERA.visible=m!=='intero';ORLI.forEach(q=>q.visible=val);mCap.visible=sp;
 heartMats.forEach(q=>velato(q,m==='trasparente'));if(sp){st.eye=st.body=false;inquadra(()=>look(V3.add(NC,[0,-.05,.45]),39,ht))}if(val){st.eye=st.body=false;inquadra(()=>look(DV,25,vec(V3.add([CV.x,CV.y,CV.z],V3.mul(ALTO,(ALTO[1]<0?-1:1)*.9)))))}orienta(val?vec(ALTO).multiplyScalar(vec(ALTO).y<0?-1:1):new THREE.Vector3(0,1,0));key.position.set(...(val?[-22,36,6]:[14,26,34]));key.intensity=val?2.3:1.7;cam.layers[val?'disable':'enable'](1);box.closest('section').classList.toggle('valv',val);rim.intensity=val?.3:.8;tidy();dirty=true}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
document.querySelectorAll('[data-t]').forEach(c=>c.onchange=()=>{st[c.dataset.t]=c.checked;cond.visible=st.cond;tidy();dirty=true});
// da vicino, senza il torace, l'elettrodo si vede solo nell'app, dove ha nome, + e −: nelle lezioni resterebbe un disco sospeso nel vuoto
function tidy(){dirty=true;const dis=VI?.mostra()||'';box.closest('section').classList.toggle('figura',!!st.body);box.closest('section').classList.toggle('disegno',!!dis);const near=!!dis||st.mode==='spaccato'||st.mode==='valvole'||st.near||st.eye;ribs.visible=st.ribs&&!near;for(const k in el){const e=el[k];if(e.limb){e.g.visible=e.band.visible=!near;continue}e.g.visible=st.eye||dis?false:!near||(e.h.visible&&!CO?.on)}torso.visible=!near;cables.visible=!!st.body;pair.visible=st.body?!!st.pair:!!st.petto;link.visible=!st.body&&!dis;if(!CO?.on)for(const m of[assM,ombM,dash.material])m.visible=!dis}
const play=p=>{st.play=p;app.classList.toggle('corre',p);phL='';dirty=true;$('play').setAttribute('aria-label',tr(p?'Pausa':'Avvia'));$('play').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path '+(p?'stroke-width="3.6" d="M8.3 6.6v10.8M15.7 6.6v10.8':'d="M8 5.6v12.8L18.6 12z')+'"/></svg>'};$('play').onclick=()=>play(!st.play);
const go=t=>{const L=span();play(false);scheda('mom');st.t=SC.single?(t%L+L)%L:clamp(t,0,L-1);dirty=true};
const speed=v=>{st.v=+v;$('speed').value=v;stringi($('speed'))};
$('time').oninput=e=>go(+e.target.value);$('speed').onchange=e=>speed(e.target.value);
// Velocità rispetto al tempo reale (1× = un secondo al secondo)
for(const v of[.05,.1,.25,.5,1])$('speed').add(new Option('',v));speed(.1);
{const c=$('foglio');let on=false;const f=e=>{const q=c.getBoundingClientRect(),w=winW(),L=span(),t=on+clamp(e.clientX-q.left-ML,0,q.width-ML-MR-1)/(q.width-ML-MR)*w;go(Math.min(t,L-1))};c.onpointerdown=e=>{on=0;c.setPointerCapture(e.pointerId);f(e)};c.onpointermove=e=>on!==false&&f(e);c.onpointerup=c.onpointercancel=()=>on=false}
GRID.flat().forEach(l=>{const b=document.createElement('button');b.type='button';b.dataset.l=l;b.onclick=()=>setLead(l);$('cells').appendChild(b)});
addEventListener('keydown',e=>{const g=e.target.tagName,m=e.target.getAttribute?.('role');if(document.querySelector('dialog[open]')||/INPUT|SELECT/.test(g)||m==='separator')return;if(e.key===' '&&g!=='BUTTON'){e.preventDefault();play(!st.play)}
 if(!e.ctrlKey&&!e.metaKey&&!e.altKey){const k=e.key.toLowerCase();if(TASTI[e.code]){premuti.add(e.code);return}
  if(!e.repeat&&/^\d$/.test(k)&&g!=='BUTTON'){const v=['corpo','davanti','obliquo','sinistra','piedi','cuore','elettrodo',...SPECIALI][(+k||10)-1];setView(v);return}
  if(k==='+'||k==='='){avvicina(.8);return}if(k==='-'||k==='_'){avvicina(1.25);return}if(e.code==='KeyF'&&inq){inquadra(inq);return}if(e.code==='KeyL'&&!e.repeat){tutteEti();return}}
 if((e.key==='ArrowUp'||e.key==='ArrowDown')&&!e.altKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();passo(e.key==='ArrowDown'?1:-1);return}
 const f={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!f)return;if(e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();vaiA(ruotaV(f[0]*.2,f[1]*.2))}else if(e.shiftKey){e.preventDefault();sposta(f[0],f[1])}else if(f[0]&&!e.metaKey&&!e.altKey&&!e.ctrlKey){e.preventDefault();go(st.t+f[0]*(SC.single?4:20))}});
{const o=new ResizeObserver(()=>requestAnimationFrame(()=>dirty=true));for(const i of['twelve','strip','mech'])o.observe($(i))}
// scia del vettore: ultimi 900 ms al massimo, ricostruita quando cambia finestra
let trK=null;function trailTo(t){const Lw=Math.min(SC.L,RR),b0=Math.floor(t/Lw)*Lw,k=SC.id+b0;if(k!==trK){trK=k;const q=[];for(let i=0;i<=TR;i++)q.push(tipAt(Math.min(b0+i/TR*(Lw-4),SC.L-3)).add(Cv));trail.geometry.dispose();trail.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q,false,'catmullrom',.4),TR,.045,5)}trail.geometry.setDrawRange(0,Math.floor(clamp((t-b0)/(Lw-4))*TR)*5*6)}
function setScenario(s){SC=s;registra(s);st.t=0;trK=null;phL='';cellS=null;for(const e of document.querySelectorAll('.k-inj'))e.hidden=!s.lesa;speed(s.single?.1:.5);costruisciPassi();$('tabs').hidden=s===NORM;scheda(s===NORM?'mom':'info');dirty=true}
// selettore: ogni voce si calcola alla prima apertura
const KR=Ritmi(H,E0),VO=VOCI(KR),scen=new Map(),lista=$('lista');
{let gr;const voce=(id,nome)=>{const m=MINI[id],b=document.createElement('button'),k=Math.max(1.5,m.b-m.a+.3)*100,y=-(m.b+m.a)*50-k/2;b.type='button';b.className='voce';b.dataset.id=id;b.innerHTML='<b></b><span class="carta"><svg viewBox="0 '+y+' 258 '+k+'" preserveAspectRatio="none" aria-hidden="true"><path d="M'+m.d+'"/></svg><em></em></span>';b.firstChild.dataset.it=nome;b.querySelector('em').dataset.it=m.l;b.onclick=()=>{$('scelta').close();scegli(id,true)};gr.appendChild(b)};
 GRUPPI.forEach((n,i)=>{const h=document.createElement('h3');h.dataset.it=n;lista.appendChild(h);gr=document.createElement('div');gr.className='gr';lista.appendChild(gr);if(i===0)voce('normale','Battito normale');VO.filter(v=>v.g===i).forEach(v=>voce(v.id,v.nome))})}
let idR='normale';const scriviNome=()=>{{const n=tr(idR==='normale'?'Battito normale':VO.find(v=>v.id===idR).nome),c=/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]$/.test(n)?n.slice(-1):n.match(/\S{1,16}$/)[0];$('nome').textContent=n.slice(0,-c.length);$('nome-c').textContent=c} // la freccia resta attaccata all'ultima parola
};const scriviInfo=()=>{const v=VO.find(q=>q.id===idR);if(v){$('origine').hidden=!v.da;if(v.da){$('inf-o').innerHTML=tr(v.da);for(const b of document.querySelectorAll('[data-or]'))b.setAttribute('aria-pressed',b.dataset.or===idR)}$('inf-c').textContent=tr(v.info.c);$('inf-g').textContent=tr(v.info.g);$('inf-s').textContent=tr(v.info.s)}};
// Un ritmo si calcola a piccoli passi, col battito fermo e i comandi attivi. Se intanto se ne sceglie un altro il calcolo si sospende, e riprende da lì quando si torna
const lavori=new Map();let giroS=0,calcola=false;async function scegli(id,avvia){const g=++giroS;idR=id;scriviNome();lista.querySelectorAll('.voce').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id.split('-')[0]));let q=scen.get(id);calcola=id!=='normale'&&!q;$('calc').textContent=calcola?tr('Calcolo…'):'';if(id==='normale'){setScenario(NORM);scriviFreq()}else{if(!q){await new Promise(f=>setTimeout(f,30));if(!lavori.has(id))lavori.set(id,VO.find(v=>v.id===id).crea());q=await aPassi(lavori.get(id),()=>g===giroS);if(!q)return;lavori.delete(id);scen.set(id,q);calcola=false;$('calc').textContent=''}
  scriviInfo();setScenario(q);scriviFreq();if(q.lesa&&!speciale()){/* la camera va sulla zona lesa, ma non nelle viste schematiche: girarle le rende illeggibili */setMode(q.lesa.m||'intero');if(q.lesa.d){st.near=true;st.eye=st.body=false;tidy();inquadra(()=>look(q.lesa.d,36,ht))}}}play(avvia||st.play);$('corpo').scrollTop=0}
// ------------------------------------------------------------------ guscio dell'app: pannelli, maniglie, navigazione, condivisione
const app=$('app');
const memoria={leggi(){try{return JSON.parse(localStorage.getItem('cuore-ecg-2'))||{}}catch{return{}}},scrivi(o){try{localStorage.setItem('cuore-ecg-2',JSON.stringify({...this.leggi(),...o}))}catch{}}};
const numero=(x,d)=>Number.isFinite(x)?x:d;
// ---- momenti: tratti di tempo in cui la fase resta la stessa. Nel battito normale sono i passi del racconto; negli altri ritmi la lista mostra ogni fase una volta sola
const momenti=new WeakMap();
function tratti(){let o=momenti.get(SC);if(o)return o;o=[];const f=SC.phase,L=SC.L;let u=f(0),a=0;for(let x=2;x<L;x+=2){const p=f(x);if(p!==u&&p[0]+p[1]!==u[0]+u[1]){o.push({a,b:x,p:u});u=p;a=x}}o.push({a,b:L,p:u});
 const g=o.filter(q=>q.b-q.a>=10||o.length<3);for(let i=1;i<g.length;i++)g[i-1].b=g[i].a;momenti.set(SC,g);return g}
const qui=()=>{const t=st.t%SC.L,g=tratti();return g.find(q=>t<q.b)||g[g.length-1]};
const chiave=p=>p[0]+p[1],salta=q=>go((SC.single?Math.floor(st.t/SC.L)*SC.L:0)+(q.a+q.b)/2);
function passo(d){const g=tratti(),i=g.indexOf(qui()),n=i+d;if(g.length<2){scheda('mom');play(false);return}if(SC.single){const giro=Math.floor(st.t/SC.L)+(n<0?-1:n>=g.length?1:0),q=g[(n+g.length)%g.length];go(giro*SC.L+(q.a+q.b)/2)}else salta(g[(n+g.length)%g.length])}
const righe=new Map(),faseE=document.createElement('div');faseE.id='fase';faseE.innerHTML='<p><b></b> <span></span></p><p><b></b> <span></span></p><p id="val"></p>';$('passi').after(faseE);
function costruisciPassi(){righe.clear();$('passi').replaceChildren();for(const q of tratti()){const k=chiave(q.p);if(righe.has(k))continue;const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.className='passo';b.innerHTML='<span></span><i></i>';if(SC.single)b.lastChild.textContent=Math.round(q.a)+' ms';
  b.onclick=()=>{if(SC.single){salta(q);return}const t=st.t%SC.L,g=tratti().filter(x=>chiave(x.p)===k),ora=qui();salta(!st.play&&chiave(ora.p)===k?g.find(x=>x.a>t)||g[0]:g.find(x=>x.b>t)||g[0])};li.append(b);$('passi').append(li);righe.set(k,{li,b,p:q.p})}scriviPassi()}
function scriviPassi(){for(const q of righe.values())q.b.firstChild.textContent=tr(q.p[0]);const b=faseE.querySelectorAll('b');b[0].textContent=tr('Attività elettrica.');b[1].textContent=tr('Attività meccanica.');$('mom-t').hidden=SC!==NORM;$('mom-t').textContent=tr('Fasi del battito');phL=''}
// su telefono sotto la carta resta una riga col momento in corso; toccandola si apre la spiegazione
function apriLettura(v,salva=true){app.classList.toggle('leggi',v);$('b-leggi').setAttribute('aria-expanded',v);if(v)$('corpo').scrollTop=0;if(salva)memoria.scrivi({leggi:v});dirty=true}
$('b-leggi').onclick=()=>apriLettura(!app.classList.contains('leggi'));apriLettura(!!memoria.leggi().leggi,false);
let attiva=null;function racconta(ph){const q=righe.get(chiave(ph))||righe.get(chiave(qui().p));if(q&&q!==attiva){attiva?.li.classList.remove('ora');attiva?.b.removeAttribute('aria-current');q.li.classList.add('ora');q.b.setAttribute('aria-current','step');attiva=q;q.li.append(faseE)}if(attiva)for(const i of[0,1])$('b-leggi').children[i].textContent=attiva.b.children[i].textContent;
 if(!st.play){const s=faseE.querySelectorAll('span');s[0].textContent=tr(ph[1]);s[1].textContent=tr(ph[2]);if(q&&!$('momenti').hidden){const c=$('corpo'),r=c.getBoundingClientRect(),a=q.b.getBoundingClientRect(),z=faseE.getBoundingClientRect();if(a.top<r.top)c.scrollTop+=a.top-r.top-8;else if(z.bottom>r.bottom)c.scrollTop+=Math.min(z.bottom-r.bottom+8,a.top-r.top-8)}}}
// due schede, solo per i ritmi che hanno una loro spiegazione; fermarsi su un istante porta al suo racconto
function scheda(k){const i=k==='info'&&SC!==NORM;$('info').hidden=!i;$('momenti').hidden=i;$('s-info').setAttribute('aria-selected',i);$('s-mom').setAttribute('aria-selected',!i);$('s-info').tabIndex=i?0:-1;$('s-mom').tabIndex=i?-1:0}
$('s-info').onclick=()=>scheda('info');$('s-mom').onclick=()=>scheda('mom');$('tabs').onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();const i=$('info').hidden;scheda(i?'info':'mom');$(i?'s-info':'s-mom').focus()}};
$('p-prec').onclick=()=>passo(-1);$('p-succ').onclick=()=>passo(1);
// l'origine dell'extrasistole: si riparte poco prima del battito anticipato, con la stessa derivazione e la stessa vista
for(const b of document.querySelectorAll('[data-or]'))b.onclick=async()=>{const p=st.play,v=st.v;await scegli(b.dataset.or);if(idR!==b.dataset.or)return;speed(v);st.t=p?2050:2445;play(p);dirty=true};
$('b-scam').onclick=()=>scambia('');
function scriviFreq(){const n=SC===NORM?60000/RR:SC.dynV||SC.id==='asis'?0:SC.evs.filter(e=>e.k==='v').length*60000/SC.L;$('freq').textContent=SC.id==='tdp'?'':n?trx('{x} battiti al minuto',(SC.dynA?'≈ ':'')+Math.round(n)):tr('Nessun battito efficace')}
// ---- raccolta dei ritmi
const sc=$('scelta');$('b-ritmi').onclick=()=>{sc.showModal();lista.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'center'})};$('r-x').onclick=()=>sc.close();sc.onclick=e=>{if(e.target===sc)sc.close()};
// ---- una derivazione o dodici
function dodici(v){app.classList.toggle('dodici',v);$('p-12').hidden=!v;$('b-12').setAttribute('aria-pressed',v);memoria.scrivi({dodici:v});misuraBarre();dirty=true}
$('b-12').onclick=()=>dodici($('p-12').hidden);
$('b-tema').onclick=()=>{usaTema(tema==='chiaro'?'scuro':'chiaro');memoria.scrivi({tema})};
// ogni menu è largo quanto il valore mostrato, così la freccia resta accanto al testo; `max` usa il valore più lungo
function stringi(e,max){const metro=stringi.m??=document.createElement('canvas').getContext('2d');metro.font=getComputedStyle(e).font;const w=o=>metro.measureText(o).width,V=e.options?[...e.options].map(o=>o.text):LEADS.map(tr);e.parentNode.style.setProperty('--val',Math.ceil(max?Math.max(...V.map(w)):w(e.options?e.selectedOptions[0]?.text||'':e.textContent))+1+'px')}
// i comandi si accorciano solo se le parole della lingua scelta non ci stanno, anche con i valori più lunghi
function misuraBarre(){const C=app.classList,B=app.querySelector('.ctl'),Z=app.querySelector('.app-az');C.remove('ctl-corta','ctl-min','ctl-micro','az-corte');for(const e of B.querySelectorAll('.vel'))e.parentNode.style.setProperty('--nome',Math.ceil(e.offsetWidth)+6+'px');const M=B.querySelectorAll('select,#der');for(const e of M)stringi(e,true);for(const c of['ctl-corta','ctl-min','ctl-micro'])if(B.scrollWidth>B.clientWidth)C.add(c);for(const e of M)stringi(e);if(Z.scrollWidth>Z.clientWidth)C.add('az-corte')}
addEventListener('resize',()=>{for(const e of ETIS)e.w=0;chiudi();misuraBarre();dirty=true});
// ---- menu: sopra o sotto il pulsante, dove c'è posto
const tendine=[...document.querySelectorAll('[data-menu]')],chiudi=f=>tendine.forEach(b=>{if(b===f||$(b.dataset.menu).hidden)return;$(b.dataset.menu).hidden=true;b.setAttribute('aria-expanded',false)});
tendine.forEach(b=>b.onclick=()=>{const t=$(b.dataset.menu);chiudi(b);t.hidden=!t.hidden;b.setAttribute('aria-expanded',!t.hidden);if(t.hidden)return;t.style.maxHeight='none';const r=b.getBoundingClientRect(),su=r.top,giu=innerHeight-r.bottom,sopra=su>giu;t.style.maxHeight=Math.max(su,giu)-18+'px';t.style.left=clamp(r.left,8,Math.max(8,innerWidth-t.offsetWidth-8))+'px';t.style.top=sopra?'auto':r.bottom+8+'px';t.style.bottom=sopra?innerHeight-r.top+8+'px':'auto'});
$('t-der').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.der)setLead(b.dataset.der);else scambia(b.dataset.scam);chiudi();if(!e.detail)$('der').focus()});
for(const k of['t-vista','t-aspetto'])$(k).addEventListener('click',e=>{if(e.target.closest('button'))chiudi()});
addEventListener('pointerdown',e=>{if(!e.target.closest?.('.tendina,[data-menu]'))chiudi()},true);addEventListener('keydown',e=>{if(e.key==='Escape'){const b=tendine.find(q=>!$(q.dataset.menu).hidden);if(b){chiudi();b.focus()}}});
$('c-vol').onchange=e=>{$('mech').hidden=!e.target.checked;memoria.scrivi({volume:e.target.checked})};
// navigazione nella scena
ctl.mouseButtons.MIDDLE=THREE.MOUSE.PAN;cv.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault()});
function strumento(s){app.classList.toggle('sposta',s);$('n-sposta').setAttribute('aria-pressed',s);ctl.mouseButtons.LEFT=s?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;ctl.mouseButtons.RIGHT=s?THREE.MOUSE.ROTATE:THREE.MOUSE.PAN;ctl.touches.ONE=s?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE}
$('n-sposta').onclick=()=>strumento(!app.classList.contains('sposta'));
// chi si muove a mano parte sempre dalla meta in corso, così i comandi ripetuti si sommano
const vista=()=>goal?{p:goal.p.clone(),t:goal.t.clone()}:{p:cam.position.clone(),t:ctl.target.clone()};
function vaiA(v){st.libera=true;if(st.eye){st.eye=false;tidy()}const d=v.t.clone().sub(ctl.cursor);if(d.length()>ctl.maxTargetRadius){const n=d.clone().setLength(ctl.maxTargetRadius).sub(d);v.t.add(n);v.p.add(n)}goal=v}
function sposta(x,y){const v=vista(),k=v.p.distanceTo(v.t)*.06,d=new THREE.Vector3(x*k,y*k,0).applyQuaternion(cam.quaternion);v.p.add(d);v.t.add(d);vaiA(v)}
function avvicina(f){const v=vista(),d=v.p.clone().sub(v.t);d.setLength(clamp(d.length()*f,ctl.minDistance,ctl.maxDistance));v.p.copy(v.t).add(d);vaiA(v)}
// Rotella e touchpad. Il pizzico arriva come rotella con Ctrl e lo gestisce OrbitControls, come la rotella del mouse; due dita spostano, con Alt ruotano.
// Un gesto è touchpad se ha una componente orizzontale o passi piccoli; la scelta vale finché il gesto non si interrompe
const manuale=()=>ctl.dispatchEvent({type:'start'}),ruotaV=(x,y)=>{const S_=new THREE.Spherical(),q=new THREE.Quaternion().setFromUnitVectors(cam.up,new THREE.Vector3(0,1,0)),v=vista(),d=v.p.sub(v.t).applyQuaternion(q);S_.setFromVector3(d);S_.theta-=x;S_.phi=clamp(S_.phi-y,.01,Math.PI-.01);v.p.setFromSpherical(S_).applyQuaternion(q.invert()).add(v.t);return v};
const trasla=(x,y)=>{const k=2*cam.position.distanceTo(ctl.target)*Math.tan(cam.fov*Math.PI/360)/Math.max(1,Ht),d=new THREE.Vector3(x*k,y*k,0).applyQuaternion(cam.quaternion);cam.position.add(d);ctl.target.add(d)};
const aTocco=e=>{if(e.deltaMode)return false;if(e.deltaX)return true;const a=Math.abs(e.deltaY),w=Math.abs(e.wheelDeltaY||0);if(w&&w%120===0&&w!==a*3)return false;return a<50};
let ruTipo=false,ruT=-1e9;cv.parentElement.addEventListener('wheel',e=>{if(e.timeStamp-ruT>220)ruTipo=aTocco(e);else if(e.deltaX&&!e.shiftKey)ruTipo=true;ruT=e.timeStamp;if(e.ctrlKey||e.metaKey||(!ruTipo&&!e.altKey&&!e.shiftKey))return; // avvicina: ci pensa OrbitControls
 e.preventDefault();e.stopPropagation();manuale();const u=e.deltaMode?18:1,x=e.deltaX*u,y=e.deltaY*u;if(e.altKey){const v=ruotaV(x*.005,y*.005);cam.position.copy(v.p)}else if(e.shiftKey&&!x)trasla(y,0);else trasla(x,-y)},{capture:true,passive:false});
// Il pizzico vale su tutta la scena, anche sopra titolo, legenda, pulsanti e miniature: altrimenti il browser ingrandirebbe la pagina intera
const scena3d=box.closest('section');scena3d.addEventListener('wheel',e=>{if(e.target===cv||!(e.ctrlKey||e.metaKey)&&(e.defaultPrevented||!e.target.closest('#v-lab')))return;e.preventDefault();cv.dispatchEvent(new WheelEvent('wheel',e))},{passive:false});
// Safari su Mac: il pizzico arriva come evento «gesture»
if(!navigator.maxTouchPoints){let g0=1;const no=e=>e.preventDefault();document.addEventListener('gesturestart',e=>{no(e);g0=e.scale},{passive:false});document.addEventListener('gesturechange',e=>{no(e);if(!scena3d.contains(e.target))return;const d=-195*Math.log(e.scale/g0);g0=e.scale;cv.dispatchEvent(new WheelEvent('wheel',{deltaY:d,ctrlKey:true,clientX:e.clientX,clientY:e.clientY,bubbles:true,cancelable:true}))},{passive:false});document.addEventListener('gestureend',no,{passive:false})}
// tasti tenuti premuti: WASD sposta, Q ed E ruotano. Si guarda la posizione del tasto, così vale anche sulle tastiere non QWERTY
const premuti=new Set(),TASTI={KeyW:[0,1,0],KeyS:[0,-1,0],KeyA:[-1,0,0],KeyD:[1,0,0],KeyQ:[0,0,-1],KeyE:[0,0,1]};
function muoviTasti(ms){if(!premuti.size)return;let x=0,y=0,r=0;for(const k of premuti){const q=TASTI[k];x+=q[0];y+=q[1];r+=q[2]}if(!x&&!y&&!r)return;manuale();const v=Ht*.75*ms/1000;if(x||y)trasla(x*v,y*v);if(r)cam.position.copy(ruotaV(r*1.5*ms/1000,0).p)}
addEventListener('keyup',e=>premuti.delete(e.code));addEventListener('blur',()=>premuti.clear());
$('n-piu').onclick=()=>avvicina(.75);$('n-meno').onclick=()=>avvicina(1/.75);$('n-centro').onclick=()=>inq&&inquadra(inq);
cv.addEventListener('dblclick',e=>{const q=cv.getBoundingClientRect(),n=cam.getWorldDirection(new THREE.Vector3()),r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2((e.clientX-q.left)/q.width*2-1,1-(e.clientY-q.top)/q.height*2),cam);const c=r.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n,ctl.target),new THREE.Vector3());if(!c)return;const v=vista(),d=c.sub(v.t);v.t.add(d);v.p.add(d);vaiA(v)});
// guida, condivisione
const gu=$('guida');$('b-guida').onclick=()=>gu.showModal();$('g-x').onclick=()=>gu.close();gu.onclick=e=>{if(e.target===gu)gu.close()};
// i link portano sempre alla pagina online, anche da una copia sul computer
const SITO='https://mq1995.github.io/ecg-study-tool/',casa=()=>/^https?:$/.test(location.protocol)&&!/^(localhost|127\.|\[::1)/.test(location.hostname)?location.href.split('#')[0]:SITO;
function creaLink(){const n=x=>+x.toFixed(1),q=new URLSearchParams({lang:LG,ritmo:idR,der:st.lead,t:Math.round(st.t%SC.L),aspetto:st.mode,vista:st.view||'obliquo'});if(etiOn.size||speciale())q.set('etichette',[...etiOn].join('.'));if(scam)q.set('elettrodi',scam);if(st.libera)q.set('cam',[...cam.position.toArray(),...ctl.target.toArray()].map(n).join(','));return casa()+'#'+q}
// segnalazioni: il testo va a un piccolo servizio (report/worker.js) che apre la issue su GitHub. Il punto si fissa quando si apre la finestra.
const POSTA='https://ecg-reports.mq1995.workers.dev/',REPO='https://github.com/MQ1995/ecg-study-tool/issues/new',piatto=s=>String(s).replace(/<[^>]+>/g,'').replace(/\s+/g,' '),inglese=s=>piatto(DIZ.en[IDX.get(s)]??s);
const programma=()=>{const u=navigator.userAgent,b=[['Edge','Edg\\w*'],['Opera','OPR'],['Samsung Internet','SamsungBrowser'],['Chrome','CriOS'],['Firefox','FxiOS'],['Firefox','Firefox'],['Chrome','Chrome'],['Safari','Version']].map(([n,r])=>[n,u.match(new RegExp(r+'/(\\d+)'))]).find(q=>q[1]),s=['iPhone','iPad','Android','Windows','Mac','Linux'].find(k=>u.includes(k));return(b?b[0]+' '+b[1][1]:'browser')+(s?' on '+s:'')};
function puntoApp(){const l=CO?.dove(),v=VO.find(v=>v.id===idR),n=v?v.nome:'Battito normale',m=SC.phase(st.t)[0]||'',fine=[...(scam?[`Electrodes swapped: ${scam}`]:[]),`Language: ${LG}`,`Device: ${programma()}, ${innerWidth}×${innerHeight}`];
 if(l)return{qui:piatto(tr(l.nome))+(l.passo?(LG==='ar'?'، ':', ')+tr('{0} di {1}').replace('{0}',l.passo).replace('{1}',l.di)+': '+piatto(tr(l.titolo)):''),dove:l.passo?`Lesson ${l.n}, step ${l.passo} of ${l.di}`:'Lesson index',contesto:[...(l.passo?[`Lesson: ${l.n}. ${inglese(l.nome)}`,`Step: ${l.passo} of ${l.di}, "${inglese(l.titolo)}"`]:['Lesson index']),...fine],link:casa()};
 return{qui:tr(n)+(m?': '+tr(m):''),dove:inglese(n),contesto:[`Rhythm: ${inglese(n)}`,...(m?[`Moment: ${inglese(m)} (${Math.round(st.t%SC.L)} ms)`]:[]),`Lead: ${inglese(st.lead)}`,...fine],link:creaLink()}}
const sg=$('segnala');let punto=null,invio=false;
const diSg=(t,link)=>{const e=$('sg-esito');e.textContent=t?tr(t):'';if(link){const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener';a.textContent=tr('Inviala dal tuo account GitHub');e.append(' ',a)}};
const tastoSg=()=>{$('sg-invia').disabled=invio;$('sg-invia').textContent=tr(invio?'Invio in corso…':'Invia segnalazione')};
document.addEventListener('click',e=>{if(!e.target.closest?.('.b-segnala'))return;punto=puntoApp();$('sg-dove').textContent=punto.qui;diSg('');tastoSg();versoSg();$('sg-ok').hidden=true;$('sg-f').hidden=false;if(gu.open)gu.close();sg.showModal();$('sg-testo').focus()});
const versoSg=()=>$('sg-testo').dir=$('sg-testo').value?'auto':LG==='ar'?'rtl':'ltr';$('sg-testo').oninput=()=>{diSg('');versoSg()};$('sg-x').onclick=$('sg-fine').onclick=()=>sg.close();sg.onclick=e=>{if(e.target===sg&&!$('sg-testo').value.trim())sg.close()}; // un clic fuori non chiude se c'è già del testo
$('sg-f').onsubmit=async e=>{e.preventDefault();if(invio)return;const t=$('sg-testo').value.trim();if(t.length<3){diSg('Descrivi l’errore prima di inviare.');$('sg-testo').focus();return}
 invio=true;tastoSg();diSg('');const{dove,contesto,link}=punto;let r=null,u='';try{if(POSTA){r=await fetch(POSTA,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({testo:t,dove,contesto,link,sito:$('sg-sito').value}),signal:AbortSignal.timeout(20000)});if(r.ok)u=(await r.json()).url||''}}catch{r=null}
 invio=false;tastoSg();if(r?.ok){$('sg-testo').value='';$('sg-vedi').hidden=!u.startsWith('https://github.com/');$('sg-vedi').href=u;$('sg-f').hidden=true;$('sg-ok').hidden=false;$('sg-ok').focus();return}
 if(r?.status===429)diSg('Sono arrivate troppe segnalazioni in poco tempo. Il testo è ancora qui: riprova più tardi.');
 else diSg('Invio non riuscito. Il testo è ancora qui: controlla la connessione e riprova.',REPO+'?title='+encodeURIComponent(`[${dove}] `)+'&body='+encodeURIComponent(t.slice(0,1500)+'\n\n---\n'+[...contesto,link].map(x=>'- '+x).join('\n')))};
const co=$('cond'),esito=t=>$('c-esito').textContent=t;$('b-cond').onclick=()=>{esito('');$('c-altro').hidden=!navigator.share;co.showModal()};$('c-x').onclick=()=>co.close();co.onclick=e=>{if(e.target===co)co.close()};
const copia=async(u,t)=>{try{await navigator.clipboard.writeText(u);esito(tr('Link copiato'))}catch{prompt(tr(t),u)}};
$('c-vista').onclick=()=>copia(creaLink(),'Copia il link a questa vista');$('c-app').onclick=()=>copia(casa(),'Copia il link all’app');
$('c-altro').onclick=async()=>{try{await navigator.share({title:document.title,url:creaLink()})}catch(e){if(e.name!=='AbortError')console.warn(e)}};
function testoAiuto(){$('aiuto').textContent=tr(matchMedia('(pointer:coarse)').matches?'Un dito ruota il cuore, due dita lo spostano e lo avvicinano.':'Trascina per ruotare. Per spostare: due dita sul touchpad, tasto destro o WASD. Per avvicinare: pizzico o rotella.')}
// lingua: riscrive i testi fissi, poi tutto ciò che la scena compone da sola
function scriviLingua(){dirty=true;scriviScambio();VI?.lingua();for(const o of $('speed').options)o.text=(LG==='ar'?'\u2066':'')+dec(o.value)+'×'+(LG==='ar'?'\u2069':'');const b=$('b-lingua');b.innerHTML=bandiera(LG)+'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg>';b.setAttribute('aria-label',tr('Lingua')+': '+LINGUE[LG][0]);$('i-lin').value=LG;document.querySelectorAll('#t-lingua button').forEach(q=>q.setAttribute('aria-pressed',q.dataset.k===LG));
 lista.querySelectorAll('[data-it]').forEach(e=>e.textContent=tr(e.dataset.it));document.querySelectorAll('#cells button').forEach(q=>q.setAttribute('aria-label',trx('Derivazione {x}',tr(q.dataset.l))));boxLab.textContent=tr('Elettrocardiografo');for(const e of ETIS){e.d.textContent=tr(e.n);e.w=0}for(const k in el){delete el[k].w;if(ENAME[k])el[k].lab.textContent=tr(ENAME[k])}
 nomeAspetto();scriviNome();scriviFreq();scriviPassi();if(!$('aiuto').hidden)testoAiuto();scriviInfo();setLead(st.lead);play(st.play);misuraBarre();dirty=true}
function cambiaLingua(k){ETIS.forEach(e=>e.w=0);usaLingua(k);scriviLingua();memoria.scrivi({lingua:LG});CO?.lingua()}
for(const k in LINGUE){if(k!=='it'&&!DIZ[k])continue;const b=document.createElement('button');b.type='button';b.dataset.k=k;b.lang=k;b.innerHTML=bandiera(k)+'<bdi>'+LINGUE[k][0]+'</bdi>';b.onclick=()=>{chiudi();cambiaLingua(k);$('b-lingua').focus()};$('t-lingua').appendChild(b);$('i-lin').add(new Option(LINGUE[k][0],k))}
$('i-lin').onchange=e=>cambiaLingua(e.target.value);
let daLink=false;
async function apri(h){const q=new URLSearchParams(h.slice(1)),id=q.get('ritmo'),lg=q.get('lang');if(LINGUE[lg]&&lg!==LG){usaLingua(lg);scriviLingua();CO?.lingua()}if(!id||!(id==='normale'||VO.some(v=>v.id===id)))return;daLink=true;scambia(q.get('elettrodi')||'');await scegli(id);if(LEADS.includes(q.get('der')))setLead(q.get('der'));const v=q.get('vista'),a=q.get('aspetto');if(Object.hasOwn(VIEWS,v))setView(v);if(['intero','spaccato','trasparente','valvole'].includes(a))setMode(a);
 if(q.has('etichette'))usaEti(q.get('etichette').split('.'),false);const c=(q.get('cam')||'').split(',').map(Number);if(c.length===6&&c.every(x=>Number.isFinite(x)&&Math.abs(x)<700)){goal=null;st.libera=true;cam.position.set(c[0],c[1],c[2]);ctl.target.set(c[3],c[4],c[5])}else if(goal){cam.position.copy(goal.p);ctl.target.copy(goal.t);goal=null}go(numero(parseFloat(q.get('t')),0))}
addEventListener('hashchange',()=>apri(location.hash));
async function avvio(){const m=memoria.leggi();usaTema(m.tema);if(m.volume===true){$('c-vol').checked=true;$('mech').hidden=false}if(m.dodici===true)dodici(true);
 if(Array.isArray(m.etichette))usaEti(m.etichette,false);await scegli('normale');scriviLingua();
 if(location.hash)await apri(location.hash)}
function suggerisci(){if(!memoria.leggi().visto){const e=$('aiuto');testoAiuto();e.hidden=false;ctl.addEventListener('start',function f(){ctl.removeEventListener('start',f);e.classList.add('via');memoria.scrivi({visto:true})});if(telefono())addEventListener('pointerdown',()=>{e.classList.add('via');memoria.scrivi({visto:true})},{once:true});setTimeout(()=>e.classList.add('via'),telefono()?7000:14000)}}
// primo ingresso: lezioni o simulazione
const ing=$('ingresso');
function ingresso(){ing.returnValue='';ing.showModal()}

$('i-lez').onclick=()=>ing.close('lezioni');$('i-sim').onclick=()=>ing.close('simulazione');
ing.onclose=()=>{memoria.scrivi({ingresso:1,invito:1});$('c-invito').hidden=true;ing.returnValue==='lezioni'?CO.entra():suggerisci()};

document.fonts?.ready.then(()=>{misuraBarre();dirty=true});
VI=VISTE({tr,at,THREE,scene,st,vec,V3,AXS,Cv,tipAt,FO,U,heart,heartMat,el,clamp,box,tac,sc:()=>SC,marks,place,span:()=>SC.L,setLead,CO:()=>CO,tema:()=>tema,cam,cv,ECOL,etiOn,libera:()=>st.libera,misure:()=>[W,Ht]});
CO=CORSO({tr,dec,at,sc:()=>SC,pelle:SHOW,punto:n=>{const e=ETIS.find(q=>q.n===n);return e&&vec(e.pt[0].p)},THREE,$,clamp,sst,vec,V3,scene,cam,ctl,R,st,regs,cells,GR,H,PAR,AXS,Cv,VSC,tipAt,RR,css,fit,font:()=>FONT,dt,PROJ:()=>NORM.PROJ,app,memoria,box,cv,vecMat,NC,ht,look,inquadra,tidy,setMode,setView,setLead,play,scegli,scambia,velocita:speed,misura:misuraBarre,
 tema:()=>tema,ritmo:()=>idR,misure:()=>[W,Ht],sporca:()=>dirty=true,indica,ossa:v=>{PIENE.value=v?1:0;dirty=true},fasci:(v,pieni)=>{st.cond=cond.visible=v;condMat.uniforms.uF.value=pieni?1:0;condDi();dirty=true},ridimensiona:()=>{W=0},fermo:t=>{st.play=false;st.t=t;dirty=true},petto:v=>{st.petto=v;tidy();dirty=true},ingresso,asseMat:v=>{for(const m of[assM,ombM,dash.material,link.material])m.visible=v}});
setLead('D2');setMode('intero');setScenario(NORM);setView('obliquo');cam.position.copy(goal.p);ctl.target.copy(goal.t);goal=null;await avvio();
window.__ecg={valves,tacIn,get CO(){return CO},THREE,ETIS,PUNTI,etiOn,usaEti,defJ,tac,profondita,rtS,camS,cond:{SA,AVN,HIS,HB,sL,sR,sP,g:cond,PAR,bach:CALC.bachmann},torso,SHOW,dodici,tratti,passo,usaTema,scheda,creaLink,cambiaLingua,MANCANTI,testi:()=>[...FISSI.map(q=>q[0]),...PH.flatMap(p=>p.slice(1)),...Object.values(LT).map(t=>t+'.'),...LX,...VALV,...VO.flatMap(v=>[v.nome,v.info.c,v.info.g,v.info.s]),...GRUPPI,...SCRITTI],heart,scegli,VO,st,S,go,setLead,setMode,setView,VIEWS,cam,ctl,R,dip,H,setScenario,NORM,look:(d,dist,t)=>look(d,dist,t?vec(t):ht,1),play,fps:()=>1000/(fpsA.reduce((a,b)=>a+b,0)/fpsA.length),get disegni(){return disegni},get SC(){return SC},get dirty(){return dirty},redraw(){dirty=true}};
// A pagina aperta, a piccoli passi e nei momenti liberi del browser, ciò che altrimenti bloccherebbe il primo clic: le superfici del taglio, i programmi grafici di «Trasparente» e le cellule delle lezioni
const libero=()=>new Promise(f=>self.requestIdleCallback?requestIdleCallback(f,{timeout:200}):setTimeout(f,24));
function*scorta(){while(!finisciTaglio(0))yield;dirty=true;const di=new Map();scene.traverse(o=>{if(heartMats.includes(o.material))di.set(o.material,o)});for(const[q,o]of di){if(!q.transparent){velato(q,true);R.compile(o,cam,scene);velato(q,false)}yield}yield*CO.prepara()}
requestAnimationFrame(n=>{last=n;frame(n);$('load').remove();misuraBarre();if(!daLink)memoria.leggi().ingresso?suggerisci():ingresso();else suggerisci();play(!daLink&&!matchMedia('(prefers-reduced-motion:reduce)').matches);setTimeout(()=>aPassi(scorta(),()=>true,4,libero),400)});
}
start().catch(e=>{console.error(e);$('load-t').textContent=tr('Non riesco a mostrare la scena 3D: serve un browser recente con WebGL 2 attivo.')+' ('+e.message+')'});
