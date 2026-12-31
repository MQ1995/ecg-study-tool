// ===================================================================
// RITMI. Ogni voce è una sequenza di attivazioni del modello (mappa + istante d'inizio).
// Il tracciato è sempre la somma, cella per cella, di potenziale × peso della derivazione:
// gli stessi pesi W del battito normale. Nessuna curva è disegnata.
// ===================================================================
const RDT=2, KEYS=['D1','D2','V1','V2','V3','V4','V5','V6','X','Y','Z'];
const cl01=x=>x<0?0:x>1?1:x, ss_=(a,b,t)=>{const u=cl01((t-a)/(b-a));return u*u*(3-2*u)};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// ripolarizzazione tabulata (come vm, ma veloce)
const TB={v:null,a:null};for(const[k,tau]of[['v',PAR.tau],['a',30]]){const f=TB[k]=new Float32Array(2000);for(let i=0;i<2000;i++)f[i]=Math.pow(1+Math.exp((i-1000)/tau),-PAR.nu)}
const vq=(u,ap,ty)=>{if(u<-12)return 0;const x=u-ap;if(x>990)return 0;const f=ty===2?TB.v:TB.a,q=x<-999?0:x+1000,i=q|0;return(u>16?1:1/(1+Math.exp(-u/2)))*(f[i]+(f[i+1]-f[i])*(q-i))};

// I calcoli lunghi sono generatori: ogni yield è un punto in cui possono fermarsi. `tutto` li svolge in una volta sola; `aPassi` a fette di pochi
// millisecondi, e fra una fetta e l'altra la pagina risponde (con `pausa` si decide quanto aspettare). Se `vivo` diventa falso si ferma e restituisce null: lo stesso generatore può riprendere dopo.
const tutto=g=>{let r;do r=g.next();while(!r.done);return r.value};
const respiro=(()=>{const c=new MessageChannel(),q=[];c.port1.onmessage=()=>q.shift()();return()=>new Promise(f=>{q.push(f);c.port2.postMessage(0)})})();
async function aPassi(g,vivo=()=>true,ms=10,pausa=respiro){for(;;){if(!vivo())return null;const t=performance.now();let r;do r=g.next();while(!r.done&&performance.now()-t<ms);if(r.done)return r.value;await pausa()}}

function Ritmi(H,E){
  const W=E.W,{nx,ny,nz,h}=GR,N=H.N,cells=H.cells,M=cells.length,ix=new Int32Array(N).fill(-1);cells.forEach((a,c)=>ix[a]=c);
  const pos=cells.map(a=>GR.pos(a%nx,((a/nx)|0)%ny,(a/(nx*ny))|0)),hc=pos.map(toH),isV=cells.map(a=>H.typ[a]===2),AT=atriTAC(),isRA=cells.map((a,c)=>!isV[c]&&AT.dx[a]===1);
  const nb=[];for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(a||b||c)nb.push([a+nx*(b+ny*c),h*Math.hypot(a,b,c)]);
  // vicini di ogni cella, una volta sola
  const nn=cells.map((a,c)=>{const o=[];for(const[d,l]of nb){const b=ix[a+d];if(b>=0&&isV[b]===isV[c])o.push(b,l)}return o});
  // Contributo di una cella attivata in A, con potenziale lungo ap, a tutte le undici derivazioni: F = [istante][derivazione], istanti t0+i·passo da i0 a i1.
  // È il ciclo più pesante dei ritmi: pesi di fila in un solo array e niente chiamate all'interno
  const WP=new Float64Array(M*11);for(let c=0;c<M;c++)for(let q=0;q<11;q++)WP[c*11+q]=W[q][c];
  function versa(F,c,A,ap,g,f,t0,passo,i0,i1,min){const z=c*11,a=WP[z],b=WP[z+1],d=WP[z+2],e=WP[z+3],h=WP[z+4],k=WP[z+5],l=WP[z+6],m=WP[z+7],n=WP[z+8],o=WP[z+9],p=WP[z+10];
    for(let i=i0,j=i0*11;i<=i1;i++,j+=11){const u=t0+i*passo-A,x=u-ap;if(u<-12||x>990)continue;const y=x<-999?0:x+1000,r=y|0,v=g*(u>16?1:1/(1+Math.exp(-u/2)))*(f[r]+(f[r+1]-f[r])*(y-r));if(v<=min)continue;
      F[j]+=v*a;F[j+1]+=v*b;F[j+2]+=v*d;F[j+3]+=v*e;F[j+4]+=v*h;F[j+5]+=v*k;F[j+6]+=v*l;F[j+7]+=v*m;F[j+8]+=v*n;F[j+9]+=v*o;F[j+10]+=v*p}}
  // velocità come nel modello, con lo strato rapido regolabile
  const speed=(kL=1,kR=kL,kM=1)=>cells.map((a,c)=>{if(!isV[c])return PAR.vAtr;const q=hc[c],p=pos[c],e=lvEpi(q),en=lvEndo(q),r=rvOut(q,p),rs=-(r+RVW);
    if(e<.02)return(en<.28&&q[0]>.9)?PAR.vEndo*kL:(rs>0&&e>-.28&&q[0]>1.6)?PAR.vRvEndo*.8*kR:PAR.vMyo*kM;return(r<-.17&&q[0]>1.2)?PAR.vRvEndo*kR:PAR.vMyo*1.15*kM});
  // --- mappa di attivazione da una o più sorgenti: [cella, istante]
  function mappa(ventr,seeds,o={}){
    const at=new Float64Array(N).fill(1e9),sp=o.sp||speed(),hp=[];
    const push=(t,a)=>{let i=hp.length;hp.push([t,a]);while(i){const p=(i-1)>>1;if(hp[p][0]<=t)break;hp[i]=hp[p];i=p}hp[i]=[t,a]};
    const pop=()=>{const r=hp[0],l=hp.pop();if(hp.length){let i=0;for(;;){let c=2*i+1;if(c>=hp.length)break;if(c+1<hp.length&&hp[c+1][0]<hp[c][0])c++;if(hp[c][0]>=l[0])break;hp[i]=hp[c];i=c}hp[i]=l}return r};
    for(const[c,t]of seeds){at[cells[c]]=t;push(t,c)}
    while(hp.length){const[t,c]=pop();if(t>at[cells[c]])continue;const q=nn[c];for(let i=0;i<q.length;i+=2){const b=q[i];if(o.stop&&o.stop(c,b))continue;const u=t+q[i+1]*2/(sp[c]+sp[b])*.95;if(u<at[cells[b]]-1e-4){at[cells[b]]=u;push(u,b)}}}
    return finisci({at,apd:H.apd,ventr},o)}
  function finisci(m,o={}){let a=1e9,b=0;for(let c=0;c<M;c++)if(isV[c]===m.ventr){const t=m.at[cells[c]];if(t<1e8){a=Math.min(a,t);b=Math.max(b,t)}}m.min=a;m.max=b;m.amp=o.amp||null;m.inj=o.inj||null;if(o.apd)m.apd=o.apd;m.wf=new Map();return m}
  const NV=finisci({at:H.at,apd:H.apd,ventr:true}),NA=finisci({at:H.at,apd:H.apd,ventr:false});
  const vicina=(p,ventr,test)=>{let b=-1,d=1e9;for(let c=0;c<M;c++)if(isV[c]===ventr&&(!test||test(c))){const e=V3.len(V3.sub(pos[c],p));if(e<d){d=e;b=c}}return b};
  const macchia=(p,R,t,ventr=true)=>{const o=[];for(let c=0;c<M;c++)if(isV[c]===ventr){const d=V3.len(V3.sub(pos[c],p));if(d<R)o.push([c,t+d/.19])}return o.length?o:[[vicina(p,ventr),t]]};
  // --- forma d'onda di una mappa: Σ peso × potenziale. d = variazione di durata del potenziale d'azione
  function*onda(m,d=0){const k=Math.round(d);let w=m.wf.get(k);if(w)return w;const t0=Math.floor((m.min-14)/RDT)*RDT;let mx=0;for(let c=0;c<M;c++)if(isV[c]===m.ventr&&m.at[cells[c]]<1e8)mx=Math.max(mx,m.at[cells[c]]+m.apd[cells[c]]+d);
    const n=Math.ceil((mx+170-t0)/RDT),F=new Float64Array(n*11),f=m.ventr?TB.v:TB.a;
    for(let c=0;c<M;c++){if(!(c&127))yield;if(isV[c]!==m.ventr)continue;const a=cells[c],A=m.at[a];if(A>1e8)continue;const ap=Math.max(60,m.apd[a]+d),g=m.amp?m.amp[c]:1;versa(F,c,A,ap,g,f,t0,RDT,Math.max(0,Math.floor((A-12-t0)/RDT)),Math.min(n-1,Math.floor((A+ap+160-t0)/RDT)),1e-5)}
    const o=KEYS.map((_,q)=>Float32Array.from({length:n},(_,i)=>F[i*11+q]));
    w={t0,n,o};m.wf.set(k,w);return w}
  const deriva=raw=>{const S={};KEYS.forEach((k,m)=>{const g=m<8?MV:1;S[k]=raw[m].map(v=>v*g)});const lin=(a,b)=>S.D1.map((v,i)=>a*v+b*S.D2[i]);S.D3=lin(-1,1);S.aVR=lin(-.5,-.5);S.aVL=lin(1,-.5);S.aVF=lin(-.5,1);return S};
  // --- scenario ad anello: eventi {k:'v'|'a',o,m,d,...} con o = scarto rispetto ai tempi del battito normale
  function*scenario(def){const L=def.L,n=Math.round(L/RDT),raw=KEYS.map(()=>new Float32Array(n)),ev=def.ev.map(e=>({d:0,...e})).sort((a,b)=>a.o+a.m.min-b.o-b.m.min);
    for(const e of ev){const w=yield*onda(e.m,e.d),s=Math.round((e.o+w.t0)/RDT);for(let i=0;i<w.n;i++){const j=((s+i)%n+n)%n;for(let q=0;q<11;q++)raw[q][j]+=w.o[q][i]}}
    if(def.caos)for(const x of def.caos)for(let q=0;q<11;q++)for(let i=0;i<n;i++)raw[q][i]+=x.raw[q][i];
    const all=[];for(const z of[-L,0,L])for(const e of ev)all.push({...e,o:e.o+z,s:e.o+z+e.m.min-6});
    const V=all.filter(e=>e.k==='v'),A=all.filter(e=>e.k==='a');
    const last2=(l,t)=>{let i=l.length-1;while(i>=0&&l[i].s>t)i--;const o=[];if(i>=0)o.push(l[i]);if(i>0)o.push(l[i-1]);return o};
    const cond=t=>{const g=[-999,-999,-999,-999,-999],a=last2(A,t).find(e=>e.sin),v=last2(V,t)[0];let nxt=V.find(e=>e.via&&e.via.o+L*0===a?.o&&e.s>=t-60);
      if(a){g[0]=t-a.o;const D=a.D||0,x=t-a.o;if(x<330+D&&!a.salta){const y=x<112?x:x<186+D?112+(x-112)*74/(74+D):x-D;g[1]=y;if(y>190){g[2]=y;g[3]=y}}else if(a.blocco==='nodo'&&x<330)g[1]=Math.min(x,a.A0||150);else if(a.blocco==='his'&&x<330)g[1]=Math.min(x,192)}
      if(v&&v.via==='giunz'){const x=t-v.o;if(x<330){g[1]=x>=170?x:-999;g[2]=g[3]=x}}
      if(def.taglia)for(const i of def.taglia)g[i]=-999;return g};
    const s={id:def.id,nome:def.nome,L,S:deriva(raw),ev:t=>({v:last2(V,t),a:last2(A,t)}),cond,mech:meccanica(V,A,def,L),marks:etichette(ev,def,L),evs:ev,info:def.info,w12:def.w12||2500,...def.extra};
    s.phase=t=>fase(s,V,A,def,t);s.phases=FASI;return s}
  // --- meccanica: riempimento, spinta atriale ed eiezione nascono dagli eventi
  function meccanica(V,A,def,L){const st=4,n=L/st|0,v=new Float32Array(n),m=new Float32Array(n),a=new Float32Array(n),c=new Float32Array(n),pp=new Float32Array(n);let x=.8,ves=.4,cur=null,libera=-1e9,chiuso=-1e9;
    if(def.fermo){v.fill(.93);m.fill(.35);const k=def.vuoto?0:1;return t=>({v:.93+k*(.004*Math.sin(t/23)+.003*Math.sin(t/37+1)),m:.3,a:0,c:0,p:0,sys:0})}
    for(let r=0;r<2;r++)for(let i=0;i<n;i++){const t=i*st;let e=null;for(const q of V)if(q.s<=t&&(!e||q.s>e.s))e=q;const u=e?t-(e.o+e.m.min):9999,ds=e?Math.max(.45,1+(e.d||0)/330):1;
      if(e!==cur){if(cur&&r+i>0)libera=chiuso;cur=e}
      // ritmi veloci: la sistole meccanica si accorcia e lascia almeno un quarto del ciclo al riempimento
      let per=1e9;if(e)for(const q of V)if(q.s>e.s)per=Math.min(per,q.s-e.s);
      let mi=1,ao=0;const pre=54,ej0=90,rl=Math.min(172+265*ds,Math.max(200,.74*per)),ej1=ej0+(rl-ej0)*.77;
      pp[i]=u>30&&u<rl?ss_(30,ej0+2,u)*(1-ss_(ej1+4,rl-4,u)):0;if(u>=pre-24&&u<rl)mi=u<pre+2?1-ss_(pre-24,pre+2,u):ss_(rl-24,rl,u);if(u>=ej0&&u<ej1){ao=ss_(ej0,ej0+16,u)*(1-ss_(ej1-16,ej1,u));if(u-st<ej0)ves=Math.max(.36,.40+(x<.8?(.8-x)*.35:0)+(def.deb||0));x+=(ves-x)*st/(72*ds)}
      // se il battito nuovo arriva prima del rilasciamento, la valvola resta chiusa finché la pressione non scende
      if(u<rl)chiuso=e.o+e.m.min+rl;if(t<libera&&libera-t<500)mi*=ss_(libera-24,libera,t);
      let at=0;for(const q of A)if(!q.fib){const z=t-q.o;if(z>105&&z<280){at=Math.max(at,ss_(115,185,z)-ss_(195,275,z));if(z<215&&mi>.8)x+=.0062*st/4*(q.pic||1)*(x<1?1:0)}}
      if(mi>.4)x+=(.80-Math.min(x,.80))*st/62;x=Math.min(x,1.02);v[i]=x;m[i]=mi;a[i]=ao;c[i]=at*(def.kA??1)}
    for(const[f,k]of[[m,.3],[pp,.14]])for(let r=0;r<2;r++)for(let i=0;i<n;i++){const o=f[(i+n-1)%n];f[i]=Math.max(o-k,Math.min(o+k,f[i]))}   // niente scatti
    const g=(f,t)=>{const y=t/st,i=Math.min(n-1,y|0),j=(i+1)%n;return f[i]+(f[j]-f[i])*(y-i)};return t=>({v:g(v,t),m:g(m,t),a:g(a,t),p:g(pp,t),c:g(c,t)+(def.trem?def.trem*Math.sin(t/19)*Math.sin(t/31):0),sys:0})}
  const NOMI={a:'P',v:'QRS'};
  function etichette(ev,def,L){const o=[];for(const e of ev){if(e.nolab)continue;const t=((e.o+e.m.min)%L+L)%L;o.push({t:t-4,w:Math.max(e.k==='a'?90:70,e.m.max-e.m.min+8),n:e.lab||NOMI[e.k],bad:e.bad})}if(def.fasce)o.push(...def.fasce);return o}
  const FASI=[['Diastole','Le cellule sono a riposo: nessuna differenza, nessun vettore.','I ventricoli si riempiono.'],
    ['Onda P: si attivano gli atri','Il fronte attraversa gli atri. Vettore piccolo.','Gli atri stanno per contrarsi e spingere l’ultima quota di sangue.'],
    ['Attesa fra atri e ventricoli','L’impulso è nel nodo AV e nel fascio di His: troppo poco tessuto per vedersi.','Gli atri si contraggono.'],
    ['P bloccata','L’impulso si ferma prima dei ventricoli: dopo questa P non c’è il QRS.','Gli atri si contraggono, i ventricoli restano fermi: manca un’eiezione.'],
    ['QRS: si attivano i ventricoli','Il fronte percorre le pareti dei ventricoli. Più strada fa nel muscolo, più il QRS è largo.','I ventricoli stanno per contrarsi.'],
    ['Battito ventricolare','Il fronte parte da un punto del ventricolo e avanza da cellula a cellula, senza la rete rapida.','La contrazione è meno coordinata, spesso con poco riempimento.'],
    ['Ripolarizzazione (ST e T)','I ventricoli sono depolarizzati, poi si ripolarizzano.','Eiezione, poi rilassamento.'],
    ['Attività atriale caotica','Più fronti girano negli atri. I ventricoli per ora sono a riposo.','Gli atri tremano senza contrarsi davvero: manca la loro spinta.'],
    ['Giro nell’atrio destro','Il fronte gira attorno alla tricuspide e poi ricomincia. I ventricoli per ora sono a riposo.','Gli atri si contraggono rapidissimi e spingono poco.'],
    ['Fibrillazione ventricolare','Molti fronti si inseguono e si spezzano. Non c’è un vettore ordinato.','I ventricoli tremano: nessuna eiezione, nessun polso.'],
    ['Diastole con zona lesa','Le cellule lese sono meno polarizzate delle sane già a riposo. L’elettrocardiografo riporta comunque la linea a zero: la differenza si vede poi nel tratto ST.','I ventricoli si riempiono.'],
    ['Nessuna attività','Nessuna cellula si attiva.','Cuore fermo: nessun polso.'],
    // BAV completo: i ventricoli hanno un ritmo loro, quindi un QRS può seguire la P per caso e non manca nessuna eiezione
    ['P non condotta','L’impulso si ferma nel nodo AV. I ventricoli seguono il ritmo di scappamento: se arriva un QRS, non dipende da questa P.','Gli atri si contraggono per conto loro, senza coordinarsi con i ventricoli.']];
  function fase(s,V,A,def,t){if(def.fermo)return FASI[def.vuoto?11:9];const v=s.ev(t).v[0],a=s.ev(t).a[0];if(v){const u=t-v.o;if(u<v.m.max+4)return FASI[v.bad?5:4];if(u<v.m.max+300+(v.d||0))return FASI[6]}
    if(def.atri==='fa')return FASI[7];if(def.atri==='fl')return FASI[8];if(a){const u=t-a.o;if(u<a.m.max+6)return FASI[1];if(a.salta&&u<a.m.max+260)return FASI[def.diss?12:3];if(!a.salta&&u<222+(a.D||0))return FASI[2]}return FASI[s.lesa?10:0]}

  // ---------------------------------------------------------------- automa eccitabile (FA e FV)
  // Ogni cella si attiva se una vicina attiva la raggiunge quando ha finito il periodo refrattario.
  function*automa(ventr,o){const id=[];for(let c=0;c<M;c++)if(isV[c]===ventr)id.push(c);const lo=new Int32Array(M).fill(-1);id.forEach((c,i)=>lo[c]=i);const n=id.length,r=rng(o.seme),sp=o.sp;
    // refrattarietà disomogenea: rumore liscio nello spazio
    const g=[];for(let i=0;i<22;i++)g.push([(r()-.5)*2.2,(r()-.5)*2.2,(r()-.5)*2.2,r()*6.28]);const erp=new Float32Array(n);for(let i=0;i<n;i++){const p=pos[id[i]];let s=0;for(const q of g)s+=Math.sin(p[0]*q[0]+p[1]*q[1]+p[2]*q[2]+q[3]);erp[i]=o.erp*(1+o.var*Math.max(-1.6,Math.min(1.6,s/Math.sqrt(11))))}
    const nI=[],nD=[];for(let i=0;i<n;i++){const q=nn[id[i]],a=[],b=[];for(let k=0;k<q.length;k+=2)if(q[k+1]<h*1.5){a.push(lo[q[k]]);b.push(q[k+1]*2/(sp[id[i]]+sp[q[k]])*.98)}nI.push(Int32Array.from(a));nD.push(Float32Array.from(b))}
    const T=o.T,B=Array.from({length:T+400},()=>[]),lst=new Float32Array(n).fill(-1e4),ev=Array.from({length:n},()=>[]),ea=Array.from({length:n},()=>[]),al=o.rest||0,tr=o.tRest||60,cur=erp.map(x=>x*(1-.75*al));
    const put=(t,i)=>{const b=t|0;if(b>=0&&b<T)B[b].push(i,t)};o.stim(put,lo,lst);let tot=0;
    for(let b=0;b<T;b++){if(!(b&15))yield;const q=B[b];for(let k=0;k<q.length;k+=2){const i=q[k],t=q[k+1];if(t<lst[i]+cur[i])continue;const di=t-lst[i]-cur[i];cur[i]=erp[i]*(1-al*Math.exp(-di/tr));lst[i]=t;ev[i].push(t);ea[i].push(cur[i]*o.kApd);tot++;const I=nI[i],D=nD[i];for(let j=0;j<I.length;j++){const c=I[j],u=t+D[j],R=lst[c]+cur[c];if(u>=R)put(u,c);else if(R<t+o.fin&&lst[c]<t-20)put(R+D[j],c)}}B[b]=null}
    // finestra [T0,T0+L): attività, tracciato
    const T0=o.T0,L=o.L,ok=t=>t>T0-600&&t<T0+L+5,E_=ev.map(l=>Float32Array.from(l.filter(ok).map(t=>t-T0))),EA=ev.map((l,i)=>Float32Array.from(ea[i].filter((_,k)=>ok(l[k])))),ty=ventr?2:1,pt=new Int32Array(n);let lastT=1e9;
    const trova=(i,t)=>{const l=E_[i];let p=pt[i];if(p>=l.length)p=l.length-1;while(p>0&&l[p]>t)p--;while(p+1<l.length&&l[p+1]<=t)p++;pt[i]=p;return l.length&&l[p]<=t?t-l[p]:1e9};
    // ogni cella conta dall'attivazione in corso fino alla successiva, per 600 ms al massimo
    const step=4,m=L/step|0,f=ventr?TB.v:TB.a,F=new Float64Array((m+1)*11);for(let i=0;i<n;i++){if(!(i&31))yield;const l=E_[i];for(let p=0;p<l.length;p++){const a=l[p],fine=p+1<l.length?Math.ceil(l[p+1]/step)-1:m;versa(F,id[i],a-4,EA[i][p],1,f,0,step,Math.max(0,Math.ceil(a/step)),Math.min(m,fine,Math.floor((a+600)/step)),1e-4)}}
    const raw0=KEYS.map((_,q)=>Float32Array.from({length:m+1},(_,k)=>F[k*11+q]));
    const N2=Math.round(L/RDT),raw=raw0.map(a=>{let s=0;for(const v of a)s+=v;s/=a.length;const z=new Float32Array(N2);for(let i=0;i<N2;i++){const y=i*RDT/step,j=y|0;z[i]=a[j]+(a[Math.min(m,j+1)]-a[j])*(y-j)-s}return z});
    const cella=new Int32Array(N).fill(-1);id.forEach((c,i)=>cella[cells[c]]=i);
    return{raw,ev:E_,grezzi:ev,n,tot,id,lo,trova:(a,t)=>trova(cella[a],t),ap:a=>{const i=cella[a];return EA[i][pt[i]]},riempi:(t,out)=>{for(let i=0;i<n;i++){const u=trova(i,t);out[cells[id[i]]]=u>600?0:vq(u+4,EA[i][pt[i]],ty)}}}}
  const statoCaos=X=>(t,a)=>{const u=X.trova(a,t),ap=X.ap(a),r=u-ap;if(u>1e8)return[0,0,0];const on=vq(u+4,ap,X.ty),f=Math.max(0,1-u/26),z=ss_(-70,10,r)*(1-ss_(30,110,r));return[255*on|0,255*f|0,255*z|0]};
  return{M,cells,pos,hc,isV,isRA,speed,mappa,finisci,macchia,vicina,scenario,automa,statoCaos,NV,NA,W,ix,nn}}
