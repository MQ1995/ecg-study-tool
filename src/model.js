// ===================================================================
// MODELLO. Unità: cm e ms. x = sinistra del paziente, y = alto, z = avanti.
// ===================================================================
const V3 = {
  add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k], len:a=>Math.hypot(a[0],a[1],a[2]),
  norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
};
const RR=860, T_SA=40, T_QRS=220;            // 70 battiti/min

// --- Assi del cuore: s verso l'apice, u dal ventricolo sinistro al destro, w verso il basso
const O=[2.4,-0.1,1.4];
const AX=V3.norm([0.502,-0.663,0.640]);
const EU=(()=>{const g=[-0.550,0.165,0.583];return V3.norm(V3.add(g,AX,-V3.dot(g,AX)))})();
const EW=V3.cross(AX,EU);
const toH=p=>{const d=V3.sub(p,O);return[V3.dot(d,AX),V3.dot(d,EU),V3.dot(d,EW)]};
const toW=h=>V3.add(V3.add(V3.add(O,AX,h[0]),EU,h[1]),EW,h[2]);

// --- Distanze con segno (negativo = dentro)
function ell(x,y,z,a,b,c){const k0=Math.hypot(x/a,y/b,z/c),k1=Math.hypot(x/(a*a),y/(b*b),z/(c*c));return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1}
function smin(a,b,k){const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*0.25}
function caps(p,a,b,ra,rb){const pa=V3.sub(p,a),ba=V3.sub(b,a);const h=Math.max(0,Math.min(1,V3.dot(pa,ba)/V3.dot(ba,ba)));return Math.hypot(pa[0]-ba[0]*h,pa[1]-ba[1]*h,pa[2]-ba[2]*h)-(ra+(rb-ra)*h)}
function chain(p,pts){let d=1e9;for(let i=1;i<pts.length;i++)d=Math.min(d,caps(p,pts[i-1],pts[i],pts[i-1][3],pts[i][3]));return d}

const LV={cs:1,le:7.8,re:3.4,li:6.95,ri:2.35};
const lvEpi=h=>ell(h[0]-LV.cs,h[1],h[2],LV.le,LV.re,LV.re);
const lvEndo=h=>ell(h[0]-LV.cs,h[1],h[2],LV.li,LV.ri,LV.ri);
const PV=toW([-0.9,2.9,-2.6]), AV_=toW([-0.2,1.3,-0.6]);
const RVOT0=toW([1.6,3.1,-1.3]);
const rvOut=(h,p)=>smin(ell(h[0]-0.5,h[1]-1.9,h[2]+0.1,6.9,3.5,3.8),caps(p,RVOT0,PV,2.0,1.45),0.8);
const RVW=0.42;
const RA={c:[-1.5,0.9,1.5],r:[2.2,2.7,2.2]}, LA={c:[1.3,1.6,-1.9],r:[2.7,2.0,1.9]};
const raOut=p=>smin(ell(p[0]-RA.c[0],p[1]-RA.c[1],p[2]-RA.c[2],...RA.r),caps(p,[-1.6,2.6,2.6],[0.0,3.0,3.9],1.1,0.65),0.8);
const laOut=p=>smin(ell(p[0]-LA.c[0],p[1]-LA.c[1],p[2]-LA.c[2],...LA.r),caps(p,[3.0,2.1,-0.9],[4.0,2.5,1.6],0.95,0.6),0.7);
const MIT=[0,-0.75,0.45],TRI=[0,3.45,0.9];
const VES={
  aorta:[[...AV_,1.25],[0.5,2.6,2.4,1.4],[-0.5,4.6,1.9,1.35],[-0.3,6.9,0.9,1.3],[0.5,8.2,-0.7,1.25],[1.5,7.9,-2.6,1.15],[1.9,6.0,-4.0,1.1],[1.6,1,-5.0,1.0],[1.0,-6.5,-5.3,0.95],[0.5,-9.5,-5.3,0.95]],
  polm:[[...PV,1.35],[1.7,4.2,2.6,1.35],[1.7,5.6,0.6,1.3],[1.5,5.9,-0.7,1.15]],
  polmS:[[1.5,5.9,-0.7,1.0],[3.6,6.2,-1.9,0.95],[5.4,5.9,-2.8,0.7]],
  polmD:[[1.5,5.9,-0.7,1.0],[-1.4,5.3,-1.1,0.9],[-4.4,4.9,-1.5,0.65]],
  svc:[[-2.2,9.4,0.3,0.85],[-2.4,6,0.5,0.9],[-2.2,2.6,0.9,1.0]],
  ivc:[[-1.7,-7.5,-0.9,1.05],[-1.6,-4,-0.4,1.05],[-1.6,-0.6,0.7,1.1]],
  vp1:[[2.6,2.4,-2.4,0.6],[5.0,3.3,-3.1,0.5]], vp2:[[2.8,1.0,-2.5,0.6],[5.0,0.4,-3.2,0.5]],
  vp3:[[0,2.4,-2.4,0.6],[-2.9,3.2,-2.7,0.5]], vp4:[[0,1.0,-2.5,0.6],[-2.8,0.2,-2.8,0.5]]
};
const vessel=(k,p)=>chain(p,VES[k]);
const avPlane=h=>-h[0]-0.0;                    // <0 dalla parte dei ventricoli

// Tessuto: d<0 dentro il muscolo
function ventTissue(p,h){
  const e=lvEpi(h),i=lvEndo(h),r=rvOut(h,p);
  const cavR=Math.max(r+RVW,-e);
  const topR=Math.min(avPlane(h),caps(p,RVOT0,PV,2.0,1.45)+0.0);   // il cono d'efflusso sale oltre il piano valvolare
  const lv=Math.max(e,-i,avPlane(h));
  const rv=Math.max(r,-cavR,-e,topR);
  return Math.min(lv,rv);
}
function atriaTissue(p,h){
  const a=raOut(p),b=laOut(p),t=0.36;
  const br=Math.min(caps(p,[-1.2,3.2,0.8],[1.0,3.5,-1.3],0.42,0.42),caps(p,[-0.6,1.2,0.4],[0.5,1.4,-0.8],0.9,0.9)); // fascio di Bachmann e setto interatriale
  const sh=Math.min(Math.max(a,-(a+t)),Math.max(b,-(b+t)),Math.max(br,-(a+t),-(b+t)));
  const m=Math.hypot(h[1]-MIT[1],h[2]-MIT[2])-1.25,c=Math.hypot(h[1]-TRI[1],h[2]-TRI[2])-1.4;
  return Math.max(sh,-ventHull(p,h)+0.12,h[0]>-1.6?-Math.min(m,c):-9);
}
const ventHull=(p,h)=>Math.min(Math.max(lvEpi(h),avPlane(h)),Math.max(rvOut(h,p),Math.min(avPlane(h),caps(p,RVOT0,PV,2.0,1.45))));

// --- Elettrodi sul busto vero (corpo/): precordiali misurate sulla pelle, arti letti alla radice perché conducono quasi come fili
const ELE={R:[-19.43,9,-3],L:[17.57,9,-3],F:[8.07,-47,0],V1:[-3.33,-1.41,13.5],V2:[1.58,-1.5,13.56],V3:[4.35,-4.23,14.16],V4:[7.12,-6.96,13.2],V5:[15.11,-6.96,4.6],V6:[15.08,-6.96,-1]};
const LEADS=['D1','D2','D3','aVR','aVL','aVF','V1','V2','V3','V4','V5','V6'];

// --- Conduttore di volume e atri: calcolo.dati.js (CALC), preparato da calcolo/esporta.js.
// Il campo di ogni derivazione è risolto una volta sola nel busto vero (pelle, polmoni, sangue, passo 0,8 cm) e salvato come peso cella -> elettrodo.
// Gli atri sono la parete della TAC. zona: 1 destro, 2 sinistro, 3 fascio di Bachmann, 4 seno coronarico, 5 setto, 6 cresta terminale
const V_ATRI=[0,.055,.12,.17,.021,.014,.18],V_BB=.065; // cm/ms; V_BB = tratto destro del fascio di Bachmann, più lento. Scelte con calcolo/ritara_p.js
let AT_=null;
function atriTAC(){if(AT_)return AT_;const u=s=>{const b=atob(s),o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o.buffer};
  const n=GR.nx*GR.ny*GR.nz,id=new Uint16Array(u(CALC.id)),z=new Uint8Array(u(CALC.zone)),g=new Uint16Array(u(CALC.giro)),zona=new Uint8Array(n),dx=new Uint8Array(n),giro=new Float32Array(n);
  for(let i=0,a=0;i<id.length;i++){a+=id[i];zona[a]=z[i]&7;dx[a]=z[i]>>3;giro[a]=g[i]/65535}
  return AT_={zona,dx,giro,pesi:new Int16Array(u(CALC.pesi))}}

// --- Griglia del cuore
const GR={h:0.25,x0:-6,y0:-7.6,z0:-5,nx:64,ny:56,nz:58};
GR.pos=(i,j,k)=>[GR.x0+i*GR.h,GR.y0+j*GR.h,GR.z0+k*GR.h];
GR.id=(i,j,k)=>i+GR.nx*(j+GR.ny*k);

const PAR={ // punti d'ingresso della rete di Purkinje (coordinate del cuore, ritardo dall'inizio del QRS)
  lv:[[[1.3324,1.5824,-1.9962],0],[[5.5995,-.161,-1.9551],6.6359],[[5.3708,.385,1.9902],5.2573]],
  rv:[[[5.0951,4,-1.17],14.9368]],
  vMyo:.034845,vEndo:.243794,vRvEndo:.132123,vAtr:.095,
  apd:349.956,kAct:.654485,kEpi:33.4254,kApex:6.81372,kRV:-4.7193,tau:39.09,nu:2.664,gA:.597124,gV:1,sepEpi:.35
};
function heartModel(par=PAR){
  const AT=atriTAC();
  const {nx,ny,nz,h}=GR,N=nx*ny*nz,typ=new Uint8Array(N),dep=new Float32Array(N),spd=new Float32Array(N),sd=new Float32Array(N),HH=[];
  const at=new Float64Array(N).fill(1e9);   // 64 bit: arrotondare i tempi farebbe perdere celle alla coda
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const a=GR.id(i,j,k),p=GR.pos(i,j,k),q=toH(p),v=ventTissue(p,q);sd[a]=v;
    if(v<0.02){typ[a]=2;const e=lvEpi(q),en=lvEndo(q),r=rvOut(q,p);
      if(e<0.02){ // parete sinistra e setto
        const rvSide=-(r+RVW);                    // >0 se confina con la cavità destra
        const f=Math.max(0,Math.min(1,en/(en-e+1e-4)));
        const sep=Math.max(0,Math.min(1,(rvSide+0.2)/0.8));
        dep[a]=f*(1-sep*(1-par.sepEpi));
        spd[a]=(en<0.28&&q[0]>0.9)?par.vEndo:(rvSide>0&&e>-0.28&&q[0]>1.6)?par.vRvEndo*.8:par.vMyo;
      }else{const f=Math.max(0,Math.min(1,(r+RVW)/RVW));dep[a]=0.3+0.7*f;spd[a]=(r<-0.17&&q[0]>1.2)?par.vRvEndo:par.vMyo*1.15}
    }else if(AT.zona[a]){typ[a]=1;spd[a]=AT.zona[a]===3&&AT.dx[a]?V_BB:V_ATRI[AT.zona[a]]}
  }
  // Dijkstra con coda a priorità
  const hp=[];const push=(t,a)=>{let i=hp.length;hp.push([t,a]);while(i){const p=(i-1)>>1;if(hp[p][0]<=t)break;hp[i]=hp[p];i=p}hp[i]=[t,a]};
  const pop=()=>{const r=hp[0],l=hp.pop();if(hp.length){let i=0;for(;;){let c=2*i+1;if(c>=hp.length)break;if(c+1<hp.length&&hp[c+1][0]<hp[c][0])c++;if(hp[c][0]>=l[0])break;hp[i]=hp[c];i=c}hp[i]=l}return r};
  const near=(p,ty,rad=1.0)=>{let b=-1,d0=rad;for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=GR.id(i,j,k);if(typ[a]!==ty)continue;const d=V3.len(V3.sub(GR.pos(i,j,k),p));if(d<d0){d0=d;b=a}}return b};
  const seed=(p,ty,t)=>{const a=near(p,ty,1.6);if(a>=0){at[a]=t;push(t,a)}};
  seed(SA,1,T_SA+8);
  // l'impulso entra nel muscolo da un'area sotto l'endocardio, non da un punto
  const patch=(q,t,left)=>{const p=toW(q),R=1.1;for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=GR.id(i,j,k);if(typ[a]!==2)continue;const x=GR.pos(i,j,k),d=V3.len(V3.sub(x,p));if(d>R)continue;
    const g=toH(x),e=left?lvEndo(g):Math.max(0,-(rvOut(g,x)+RVW));if(left?e>0.45:lvEpi(g)<-0.3)continue;
    const u=t+d/0.19+Math.max(0,left?e:0)/par.vMyo*0.5;if(u<at[a]){at[a]=u;push(u,a)}}};
  par.lv.forEach(s=>patch(s[0],T_QRS+s[1],true));par.rv.forEach(s=>patch(s[0],T_QRS+s[1],false));
  const nb=[];for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(a||b||c)nb.push([a,b,c,a+nx*(b+ny*c),h*Math.hypot(a,b,c)]);
  while(hp.length){const[t,a]=pop();if(t>at[a])continue;for(const q of nb){const b=a+q[3];if(typ[b]!==typ[a])continue;const u=t+q[4]*2/(spd[a]+spd[b])*0.95;if(u<at[b]-1e-4){at[b]=u;push(u,b)}}}
  const cells=[],apd=new Float32Array(N);
  let vmin=1e9,vmax=0,amin=1e9,amax=0;
  for(let a=0;a<N;a++)if(typ[a]&&at[a]<1e8){cells.push(a);if(typ[a]===2){vmin=Math.min(vmin,at[a]);vmax=Math.max(vmax,at[a])}else{amin=Math.min(amin,at[a]);amax=Math.max(amax,at[a])}}
  for(const a of cells){const i=a%nx,j=((a/nx)|0)%ny,k=(a/(nx*ny))|0;
    if(typ[a]===2){const q=toH(GR.pos(i,j,k));apd[a]=par.apd-par.kAct*(at[a]-T_QRS)-par.kEpi*dep[a]-par.kApex*(q[0]/8)-par.kRV*Math.max(0,Math.min(1,(q[1]-2.2)/1.2))}else apd[a]=150-0.4*(at[a]-T_SA)}
  return{typ,dep,at,apd,cells,sd,vmin,vmax,amin,amax,N};
}
const SA=[-2.75,3.65,1.75];                   // giunzione fra cava superiore e atrio destro
function vm(t,at,apd,ty,par=PAR){ // potenziale normalizzato: 0 riposo, 1 depolarizzato
  const u=t-at;if(u<-12)return 0;const up=1/(1+Math.exp(-u/2));
  const tau=ty===2?par.tau:30;return up*Math.pow(1+Math.exp((u-apd)/tau),-par.nu);
}
const MV=2.747544;                                  // taratura in millivolt
// --- Dal cuore alla pelle
function computeECG(H,par=PAR,dt=2){
  const{nx,ny,nz}=GR,st=[1,nx,nx*ny],nT=Math.round(RR/dt),keys=['D1','D2','V1','V2','V3','V4','V5','V6','X','Y','Z'];
  const M=H.cells.length,W=keys.map(()=>new Float32Array(M));
  if(M!==CALC.celle)throw Error('pesi e celle non corrispondono: rifare calcolo/esporta.js');
  const Q=atriTAC().pesi;for(let m=0;m<8;m++)for(let c=0;c<M;c++)W[m][c]=Q[m*M+c]*CALC.scala[m];
  // X, Y, Z: il vettore cardiaco, dalla sola geometria
  H.cells.forEach((a,c)=>{st.forEach((d,i)=>{for(const s of[1,-1]){const b=a+s*d;if(H.typ[b]===H.typ[a]&&H.at[b]<1e8)W[8+i][c]+=(H.typ[a]===2?par.gV:par.gA)*s*GR.h}})});
  const out=keys.map(()=>new Float32Array(nT));
  // come vm(), ma a passi costanti gli esponenziali si ottengono moltiplicando; ogni cella pesa solo mentre e' attiva
  const v=new Float64Array(nT),su=Math.exp(-dt/2);
  const onda=(at,ap,ty,t0,n1)=>{const tau=ty===2?par.tau:30,giu=Math.exp(dt/tau);let n=Math.max(0,Math.ceil((at-12-t0)/dt)),u=n*dt+t0-at,a=Math.exp(-u/2),b=Math.exp((u-ap)/tau);
    for(;n<n1;n++){const y=(b<1e-6?1-par.nu*b:Math.pow(1+b,-par.nu))/(1+a);if(y<1e-7&&b>1)break;v[n]+=y;a*=su;b*=giu}};
  for(let c=0;c<M;c++){const a=H.cells[c],at=H.at[a],ap=H.apd[a],ty=H.typ[a];v.fill(0);onda(at,ap,ty,0,nT);onda(at,ap,ty,RR,Math.min(nT,Math.ceil(120/dt)));
    let i=0,f=nT;while(i<nT&&v[i]<=1e-5)i++;while(f>i&&v[f-1]<=1e-5)f--;for(let m=0;m<keys.length;m++){const o=out[m],w=W[m][c];for(let n=i;n<f;n++)o[n]+=v[n]*w}}
  const S={};keys.forEach((k,m)=>{const z=out[m][nT-10],g=m<8?MV:1;S[k]=out[m].map(v=>(v-z)*g)});
  const lin=(a,b)=>S.D1.map((v,i)=>a*v+b*S.D2[i]);
  S.D3=lin(-1,1);S.aVR=lin(-.5,-.5);S.aVL=lin(1,-.5);S.aVF=lin(-.5,1);
  return{S,W,dt,nT};
}
