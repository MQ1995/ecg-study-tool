// Viste schematiche dell'app: triangolo di Einthoven, cerchio degli assi, sezione trasversale del torace.
// Le prime due sono disegni sul piano frontale attorno al cuore. La terza taglia davvero, in orizzontale, i modelli di cuore, pelle e ossa alla quota FETTA_Y.
const FETTA={x:-9,z:-9,l:19}; // riquadro della sezione del cuore, in cm
function VISTE(K){
const{THREE,scene,st,vec,V3,AXS,Cv,tipAt,FO,U,heart,heartMat,el,clamp,at,box}=K,tr=K.tr,rad=Math.PI/180,Y=new THREE.Vector3(0,1,0),C=[Cv.x,Cv.y,Cv.z];
const NOMI=['triangolo','cerchio','sezione'],ARTI=['D1','D2','D3','aVR','aVL','aVF'],PETTO=['V1','V2','V3','V4','V5','V6'],GRADI={D1:0,D2:60,D3:120,aVR:-150,aVL:-30,aVF:90};
const piano=(g,l)=>vec([Math.cos(g*rad),-Math.sin(g*rad),0]).multiplyScalar(l),con=(g,l)=>Cv.clone().add(piano(g,l));
const G={};for(const k of NOMI){G[k]=new THREE.Group();G[k].visible=false;scene.add(G[k])}
const mat=(o=1)=>new THREE.MeshBasicMaterial({transparent:true,opacity:o,depthTest:false,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
const M={asse:mat(.6),tenue:mat(.3),ombra:mat(.95),ombraT:mat(.6),filo:mat(.8),anello:mat(.55),oro:mat(1),norma:mat(.3),fuori:mat(.1)};
function asta(g,r,m,ro){const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,12),m);q.renderOrder=ro;q.frustumCulled=false;g.add(q);const f=(a,b)=>{q.visible=!!a;if(!a)return;const d=b.clone().sub(a),L=d.length();q.visible=L>.03;if(!q.visible)return;q.position.copy(a).addScaledVector(d,.5);q.quaternion.setFromUnitVectors(Y,d.multiplyScalar(1/L));q.scale.set(1,L,1)};f.m=q;return f}
// scritte: i nomi delle derivazioni sono pulsanti
const velo=document.createElement('div');velo.id='v-lab';box.append(velo);
const scritta=(t,c,p,lead)=>{const d=document.createElement(lead?'button':'span');d.className='v-s '+(c||'');if(lead){d.type='button';d.tabIndex=-1;
  // toccato seleziona, trascinato muove la scena come se il pulsante non ci fosse
  let g=null,via=false;d.onclick=()=>{if(!via)K.setLead(lead)};d.onpointerdown=e=>{g=e;via=false};d.onpointerup=d.onpointercancel=()=>g=null;d.onpointermove=e=>{if(!g||g.pointerId!==e.pointerId||Math.hypot(e.clientX-g.clientX,e.clientY-g.clientY)<6)return;K.cv.dispatchEvent(new PointerEvent('pointerdown',g));g=null;via=true}}d.textContent=tr(t);velo.append(d);return{d,t,p,lead,dx:0,dy:0}};
const pr=new THREE.Vector3(),testa=document.querySelector('.testa');let stretto=null;
const S={triangolo:[],cerchio:[],sezione:[]};

// ------------------------------------------------------------------ triangolo
const LATO={D1:-90,D2:150,D3:30},RI=4.7,LU=RI*Math.sqrt(3),TRI={};
for(const l in LATO){const o=Cv.clone().add(piano(LATO[l],RI)),u=vec(AXS[l]);TRI[l]={o,u,lato:asta(G.triangolo,.05,M.asse,10),om:asta(G.triangolo,.21,M.ombra,12),filo:asta(G.triangolo,.045,M.filo,11)};TRI[l].lato(o.clone().addScaledVector(u,-LU),o.clone().addScaledVector(u,LU));
 S.triangolo.push(Object.assign(scritta(l,'v-der',o,l),{dx:l==='D1'?0:l==='D2'?-34:34,dy:l==='D1'?-20:0}))}
for(const[g,t]of[[-150,'braccio destro'],[-30,'braccio sinistro'],[90,'gamba sinistra']])S.triangolo.push(Object.assign(scritta(t,'v-nota',con(g,RI*2)),{angolo:g}));

// ------------------------------------------------------------------ cerchio dei sei assi
const RC=9.6,anello=(r1,r2,a,b,m,ro)=>{const g=new THREE.RingGeometry(r1,r2,Math.max(8,Math.round(Math.abs(b-a)/3)),1,-b*rad,(b-a)*rad),q=new THREE.Mesh(g,m);q.position.copy(Cv);q.renderOrder=ro;q.frustumCulled=false;G.cerchio.add(q);return q};
anello(RC-.05,RC+.05,0,360,M.anello,10);const FASCE=[['Normale',-30,90],['Deviato a destra',90,180],['Estremo',180,270],['Deviato a sinistra',270,330]].map(([n,a,b])=>({n,a,b,m:anello(RC-.62,RC-.12,a+.6,b-.6,mat(.2),9)}));
for(const l of ARTI)asta(G.cerchio,.035,M.tenue,9)(con(GRADI[l]+180,RC),con(GRADI[l],RC));
for(let g=0;g<360;g+=30)asta(G.cerchio,.05,M.anello,10)(con(g,RC-.1),con(g,RC+.35));
const grado=g=>(g<0?'−':g>0&&g<180?'+':g===180?'±':'')+Math.abs(g)+'°';
for(const l of ARTI){const s=scritta(l,'v-der v-gr',con(GRADI[l],RC+1.7),l);s.gr=GRADI[l];s.dx=Math.cos(s.gr*rad)*12;s.dy=l==='aVF'?9:0;S.cerchio.push(s)}
for(const g of[30,180,150,-120,-90,-60])S.cerchio.push(Object.assign(scritta('','v-grado',con(g,RC+1.15)),{testo:grado(g),dx:Math.cos(g*rad)*16}));
const scelto=asta(G.cerchio,.06,M.asse,10),sceltoOm=asta(G.cerchio,.21,M.ombra,12),filoC=asta(G.cerchio,.045,M.filo,11);
const ago=asta(G.cerchio,.14,M.oro,14),punta=new THREE.Mesh(new THREE.ConeGeometry(.42,1.3,24),M.oro);punta.renderOrder=14;punta.frustumCulled=false;G.cerchio.add(punta);
const dida={triangolo:null,cerchio:Object.assign(scritta('','v-dida',con(90,RC+1.7)),{dy:45}),sezione:Object.assign(scritta('','v-dida',vec([-.4,FETTA_Y,-16.6])),{dy:33})};S.cerchio.push(dida.cerchio);S.sezione.push(dida.sezione);

// QRS più vicino all'istante mostrato, in qualunque ritmo
const qrs=()=>{const sc=K.sc(),t=st.t;let b=null,d0=9e9;for(const m of K.marks(t-1500,t+1500)){if(m.n==='P'||m.n==='T')continue;const d=t<m.t?m.t-t:t>m.t+m.w?t-m.t-m.w:0;if(d<d0){d0=d;b=m}}return b};
const netta=(l,m)=>{let a=0,b=0;const sc=K.sc(),z=at(sc.S[l],m.t);for(let t=m.t;t<=m.t+m.w;t+=2){const v=at(sc.S[l],t)-z;a=Math.max(a,v);b=Math.min(b,v)}return[a,-b]};
// come si fa sulla carta: R meno S in D1 e in aVF; aVF è registrata con ampiezza ridotta di √3/2
const asseQRS=m=>{const[a,b]=netta('D1',m),[c,d]=netta('aVF',m),x=a-b,y=(c-d)*2/Math.sqrt(3);return Math.hypot(x,y)<.08?null:Math.round(Math.atan2(y,x)/rad)};
const fascia=a=>FASCE[a>=-30&&a<=90?0:a>90?1:a<-90?2:3];
const transizione=m=>{for(let i=1;i<6;i++){const[r0,s0]=netta(PETTO[i-1],m),[r1,s1]=netta(PETTO[i],m);if(r0<s0&&r1>=s1)return[PETTO[i-1],PETTO[i]]}return null};

// ------------------------------------------------------------------ sezione trasversale
const taglia=(V,D,I,y)=>{const s=[],Y=i=>V[i+1]+(D?D[i+1]:0)-y;for(let t=0;t<I.length;t+=3){const i=[I[t]*3,I[t+1]*3,I[t+2]*3],h=i.map(Y);if(h[0]<0===h[1]<0&&h[1]<0===h[2]<0)continue;const p=[];for(let e=0;e<3;e++){let a=i[e],b=i[(e+1)%3],ya=h[e],yb=h[(e+1)%3];if(ya<0===yb<0)continue;if(a>b){[a,b]=[b,a];[ya,yb]=[yb,ya]}const k=ya/(ya-yb),f=c=>{const x=V[a+c]+(D?D[a+c]:0),z=V[b+c]+(D?D[b+c]:0);return x+(z-x)*k};p.push([f(0),f(2),a+'_'+b])}if(p.length===2)s.push(p)}return s};
// i segmenti si uniscono per lato della mesh: due triangoli vicini danno lo stesso punto
const catene=s=>{const m=new Map();s.forEach((q,i)=>q.forEach(p=>{const l=m.get(p[2]);l?l.push(i):m.set(p[2],[i])}));const fatto=new Uint8Array(s.length),out=[];for(let i=0;i<s.length;i++){if(fatto[i])continue;fatto[i]=1;const c=[...s[i]];for(const capo of[0,1])for(;;){const e=capo?c[0]:c[c.length-1],n=m.get(e[2]).find(j=>!fatto[j]);if(n===undefined)break;fatto[n]=1;const o=s[n][0][2]===e[2]?s[n][1]:s[n][0];capo?c.unshift(o):c.push(o)}out.push(c)}return out};
const contorni=g=>catene(taglia(g.attributes.position.array,g.attributes.aD?.array,g.index.array,FETTA_Y));
const sezOm={};for(const l of PETTO)sezOm[l]=asta(G.sezione,.21,M.ombra,12);let FE=null; // si prepara alla prima apertura
const BX=[-21.5,-19.5,42,36],DPC=42; // riquadro del torace (x, z, larghezza, altezza) e punti per cm
const giro=(P,cs,f)=>{for(const c of cs){c.forEach((p,i)=>i?P.lineTo(...f(p)):P.moveTo(...f(p)));P.closePath()}return P};
function preparaFetta(){const Q={},corpo=['osso_sterno','osso_rachide','osso_scapole','osso_coste','cartilagini'],H_=['grasso','vene','arterie','cave','aorta','fibroso','atri','ventricoli'];for(const k of[...corpo,...H_])Q[k]=contorni(FO[k]);
 const dentro=(c,x,z)=>{let k=false;for(let i=0,j=c.length-1;i<c.length;j=i++){const a=c[i],b=c[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])k=!k}return k};
 const pelle=contorni(FO.corpo).filter(c=>dentro(c,C[0],C[2])); // solo il torace, senza le braccia
 // punto della pelle sul raggio che va dal centro del cuore a ogni elettrodo del petto
 const RAGGI={};for(const l of PETTO){const p=el[l].p,dx=p.x-C[0],dz=p.z-C[2],L=Math.hypot(dx,dz),u=[dx/L,dz/L];let r=0;const c=pelle[0];for(let i=0,j=c.length-1;i<c.length;j=i++){const a=c[i],b=c[j],ex=b[0]-a[0],ez=b[1]-a[1],D=u[0]*ez-u[1]*ex;if(Math.abs(D)<1e-9)continue;const ax=a[0]-C[0],az=a[1]-C[2],t=(ax*ez-az*ex)/D,s=(ax*u[1]-az*u[0])/D;if(s>=0&&s<=1&&t>r)r=t}RAGGI[l]={u,r}}
 // piano del torace: un disegno con il foro del cuore, da cui si vede dentro
 const cv=document.createElement('canvas');cv.width=BX[2]*DPC;cv.height=BX[3]*DPC;const g=cv.getContext('2d'),f=p=>[(p[0]-BX[0])*DPC,(p[1]-BX[1])*DPC],tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.flipY=false;tx.anisotropy=8;
 const piatto=(l,h,x,z)=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute([x,FETTA_Y,z,x+l,FETTA_Y,z,x+l,FETTA_Y,z+h,x,FETTA_Y,z+h],3));q.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));q.setIndex([0,1,2,0,2,3]);return q};
 const lastra=new THREE.Mesh(piatto(BX[2],BX[3],BX[0],BX[1]),new THREE.MeshBasicMaterial({map:tx,transparent:true,alphaTest:.5,toneMapped:false,side:THREE.DoubleSide}));lastra.renderOrder=-1;G.sezione.add(lastra);
 const dipingi=()=>{const s=K.tema()==='scuro',T=s?{pelle:'#33414e',orlo:'#93aabd',polm:'#1b2732',polmO:'#4d6274',osso:'#c9bd9f',ossoO:'#8b8069',cart:'#7fa3b3'}:{pelle:'#d5dfe7',orlo:'#567991',polm:'#a9c0d0',polmO:'#7f9db2',osso:'#efe3c6',ossoO:'#a2926f',cart:'#b9d6e0'};
  const P=(cs,c,o,w=1.5)=>{const q=giro(new Path2D(),cs,f);g.fillStyle=c;g.fill(q,'evenodd');if(o){g.strokeStyle=o;g.lineWidth=w;g.stroke(q)}};
  g.globalCompositeOperation='source-over';g.clearRect(0,0,cv.width,cv.height);g.lineJoin='round';P(pelle,T.pelle,T.orlo,5);P(POLMONI,T.polm,T.polmO,2.5);P(Q.cartilagini,T.cart);for(const k of corpo.slice(0,4))P(Q[k],T.osso,T.ossoO,2);
  g.globalCompositeOperation='destination-out';g.fillStyle='#000';for(const k of H_)for(const c of Q[k])g.fill(giro(new Path2D(),[c],f));tx.needsUpdate=true};
 // piano del cuore: una maschera dice che tessuto c'è in ogni punto, il colore lo dà l'attivazione come nel resto del cuore
 const N=1024,m=document.createElement('canvas');m.width=m.height=N;const h=m.getContext('2d'),fm=p=>[(p[0]-FETTA.x)/FETTA.l*N,(p[1]-FETTA.z)/FETTA.l*N];h.fillStyle='#000';h.fillRect(0,0,N,N);
 for(const[k,c]of[['grasso','#00f'],['vene','#ff0'],['arterie','#ff0'],['cave','#ff0'],['aorta','#ff0'],['fibroso','#ff0'],['atri','#0f0'],['ventricoli','#f00']]){h.fillStyle=c;h.fill(giro(new Path2D(),Q[k],fm),'evenodd')}
 const tm=new THREE.CanvasTexture(m);tm.flipY=false;tm.generateMipmaps=false;tm.minFilter=THREE.LinearFilter;U.tFet.value=tm;
 // il piano è diritto nello spazio disegnato: qui si cercano i punti a riposo da cui proviene, che portano con sé l'attivazione
 const n=170,g0=26,gr=[],inv=(x,z)=>{const q=[x,FETTA_Y,z];let p=q;for(let i=0;i<14;i++){const d=K.tac(p);p=q.map((v,c)=>v-d[c])}return p};for(let j=0;j<=g0;j++)for(let i=0;i<=g0;i++)gr.push(inv(FETTA.x+FETTA.l*i/g0,FETTA.z+FETTA.l*j/g0));
 const Pz=new Float32Array((n+1)**2*3),D=new Float32Array(Pz.length),Nn=new Float32Array(Pz.length),I=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=i/n*g0,z=j/n*g0,a=Math.min(g0-1,x|0),b=Math.min(g0-1,z|0),u=x-a,v=z-b,k=(j*(n+1)+i)*3,q=[FETTA.x+FETTA.l*i/n,FETTA_Y,FETTA.z+FETTA.l*j/n];for(let c=0;c<3;c++){const w=(gr[b*(g0+1)+a][c]*(1-u)+gr[b*(g0+1)+a+1][c]*u)*(1-v)+(gr[(b+1)*(g0+1)+a][c]*(1-u)+gr[(b+1)*(g0+1)+a+1][c]*u)*v;Pz[k+c]=w;D[k+c]=q[c]-w}Nn[k+1]=-1;if(i<n&&j<n){const e=j*(n+1)+i;I.push(e,e+1,e+n+1,e+1,e+n+2,e+n+1)}}
 const gc=new THREE.BufferGeometry();gc.setAttribute('position',new THREE.BufferAttribute(Pz,3));gc.setAttribute('normal',new THREE.BufferAttribute(Nn,3));gc.setAttribute('aD',new THREE.BufferAttribute(D,3));gc.setIndex(I);const cuore=new THREE.Mesh(gc,heartMat(5,{color:0xd88a78,roughness:.62,clearcoat:.12,noAO:true}));cuore.frustumCulled=false;heart.add(cuore);
 // elettrodi sul bordo della pelle, con l'asse che esce verso la traccia
 for(const l of PETTO){const{u,r}=RAGGI[l],q=el[l].g.clone();q.children[2].visible=false;q.position.set(C[0]+u[0]*r,FETTA_Y,C[2]+u[1]*r);q.quaternion.setFromUnitVectors(Y,new THREE.Vector3(u[0],0,u[1]));q.visible=true;G.sezione.add(q);
  const a=asta(G.sezione,.04,M.tenue,9);a(Cv.clone().setY(FETTA_Y),new THREE.Vector3(C[0]+u[0]*(r+.4),FETTA_Y,C[2]+u[1]*(r+.4)));RAGGI[l].asta=a.m;RAGGI[l].g=q}
 FE={dipingi,cuore,RAGGI,pelle,Q};dipingi();scriviTracce()}
// tracce accanto agli elettrodi
const TW=78,TH=46,TR={};
function scriviTracce(){for(const l of PETTO){const s=scritta(l,'v-der v-tr',null,l);s.d.innerHTML=`<b><i style="background:#${K.ECOL[l].toString(16).padStart(6,'0')}"></i>${l}</b><svg viewBox="0 0 ${TW} ${TH}" aria-hidden="true"><path/><circle r="3"/></svg>`;s.d.setAttribute('aria-label',l);const[p,c]=s.d.lastChild.children;TR[l]={s,p,c};S.sezione.push(s)}
 for(const[t,x,z]of[['petto',-14.5,13.6],['schiena',-.4,-16.6]])S.sezione.push(scritta(t,'v-nota',vec([x,FETTA_Y,z])));for(const[t,x]of[['polmone destro',-9.2],['polmone sinistro',6.9]])S.sezione.push(scritta(t,'v-org',vec([x,FETTA_Y,x<0?-4.6:-6.4])))}
// le tracce si dispongono in pixel: V1-V4 in fila sopra il petto, V5 e V6 di fianco al loro elettrodo
function disponiTracce(){const[W,H]=K.misure(),s=W<=560,bs=H<260,lw=bs?38:s?56:86,lh=bs?18:s?46:62,P={};let y5=0;for(const l of PETTO){pr.copy(FE.RAGGI[l].g.position).project(K.cam);P[l]=[(pr.x+1)/2*W,(1-pr.y)/2*H]}
 const alto=Math.min(...PETTO.slice(0,4).map(l=>P[l][1])),cx=(P.V1[0]+P.V4[0])/2;largo(s||bs||K.libera()?0:Math.round(cx-2*lw-testa.offsetLeft-10));PETTO.forEach((l,i)=>{const p=P[l],x=i<4?cx+(i-1.5)*lw:Math.min(p[0]+lw/2+12,W-lw/2-4),y=i<4?alto-lh/2-(bs?4:10):i===5?Math.max(p[1],y5+lh+2):y5=Math.max(p[1]-4,s&&K.etiOn.has('camere')?px(BORDO[2])[1]+lh/2+15:0);if(i===5)fondo=y+lh/2;K.place(TR[l].s.d,FE.RAGGI[l].g.position,x-p[0],y-p[1])})}
// nomi delle camere e dell'aorta alla quota del taglio, fuori dal torace, con una linea fino alla cavità. L'atrio sinistro sta più in alto: qui non c'è
let fondo=0;const nav=document.querySelector('.nav');
// un titolo lungo va a capo prima di toccare le tracce
let lt=0;function largo(v){v=v&&Math.max(150,v);if(v!==lt){lt=v;testa.style.maxWidth=v?v+'px':''}}
const NS='http://www.w3.org/2000/svg',fili=document.getElementById('fili'),CAM=[['Ventricolo destro','camere',[-.4,6.9],0],['Atrio destro','camere',[-2.6,2.9],0],['Ventricolo sinistro','camere',[4.3,4.6],1],['Aorta discendente','vasi',[1.65,-1.9],1]].map(([t,g,p,lato])=>{const s=scritta(t,'v-cam'),l=document.createElementNS(NS,'path'),c=document.createElementNS(NS,'circle');c.setAttribute('r',2.8);fili.append(l,c);s.d.style.display=l.style.display=c.style.display='none';return Object.assign(s,{g,lato,l,c,q:vec([p[0],FETTA_Y,p[1]])})});S.sezione.push(...CAM);
const px=v=>{pr.copy(v).project(K.cam);return[(pr.x+1)/2*K.misure()[0],(1-pr.y)/2*K.misure()[1]]},BORDO=[[-15.6,6.3],[-17,-.4],[13.4,11.4],[16.2,-5.6]].map(p=>vec([p[0],FETTA_Y,p[1]]));
function nomi(){const[W,H]=K.misure(),su=ora==='sezione'&&H>=260;CAM.forEach((s,i)=>{const on=su&&K.etiOn.has(s.g),v=on?'':'none';for(const e of[s.d,s.l,s.c])if(e.style.display!==v)e.style.display=v;if(!on)return;const w=s.w||=s.d.offsetWidth,b=px(BORDO[i]),a=px(s.q);if(i===3)b[1]=Math.max(b[1],fondo+(s.lh||=s.d.offsetHeight)/2+3);const x=s.lato?Math.min(b[0]+8,W-w-(W>560&&b[1]<nav.offsetTop+nav.offsetHeight+14?72:6)):Math.max(b[0]-8,w+6);
 s.d.style.transform=`translate(${s.lato?'0':'-100%'},-50%) translate(${x.toFixed(1)}px,${b[1].toFixed(1)}px)`;s.l.setAttribute('d',`M${x.toFixed(1)} ${b[1].toFixed(1)}h${s.lato?-6:6}L${a[0].toFixed(1)} ${a[1].toFixed(1)}`);s.c.setAttribute('cx',a[0].toFixed(1));s.c.setAttribute('cy',a[1].toFixed(1))})}
let scala={};function tracce(){const sc=K.sc(),L=K.span(),w=sc.single?L:Math.min(L,1100),t=st.t%L,t0=sc.single?0:clamp(t-w*.6,0,L-w),k=sc.id;if(scala.id!==k){let a=.2,b=-.2;for(const l of PETTO)for(const v of sc.S[l]){if(v>a)a=v;if(v<b)b=v}scala={id:k,a,b}}
 const Yv=v=>4+(scala.a-v)/(scala.a-scala.b)*(TH-8),X=q=>(q-t0)/w*TW;
 // il disegno copre due finestre, con punti a istanti fissi, e scorre: ricampionandolo a ogni fotogramma le punte dei QRS cambierebbero altezza
 const c=Math.floor(t0/w),q0=c*w,q1=Math.min(q0+2*w,L-1);for(const l of PETTO){const o=TR[l];if(o.k!==k+c){o.k=k+c;let d='';for(let q=q0;q<=q1;q+=4)d+=(d?'L':'M')+((q-q0)/w*TW).toFixed(2)+' '+Yv(at(sc.S[l],q)).toFixed(2);o.p.setAttribute('d',d)}o.p.setAttribute('transform',`translate(${X(q0).toFixed(2)} 0)`);o.c.setAttribute('cx',X(t).toFixed(1));o.c.setAttribute('cy',Yv(at(sc.S[l],t)).toFixed(1))}}

// ------------------------------------------------------------------ comandi
const attiva=()=>K.CO()?.on?'':st.dis||'';let ora='';
// VISIBILITÀ: la chiama tidy()
function mostra(){const k=attiva();if(k!=='sezione')largo(0);if(k==='sezione'&&!FE)preparaFetta();for(const n of NOMI){G[n].visible=n===k;if(n!==k)for(const q of S[n])q.d.style.display='none'}ora=k;velo.dataset.v=k;const taglio=k==='sezione'&&st.mode==='spaccato';U.uFet.value=taglio?1:0;if(FE)FE.cuore.visible=taglio;scegli();nomi();return k}
function dice(s,h){if(s.h!==h){s.h=h;s.lb=0;s.d.innerHTML=h}}
let fatto='';
// a ogni istante nuovo
function aggiorna(){if(!ora)return;const d=tipAt(st.t%K.sc().L),tip=Cv.clone().add(d);
 if(ora==='triangolo'){for(const l in TRI){const q=TRI[l],k=clamp(d.dot(q.u),-LU,LU),f=q.o.clone().addScaledVector(q.u,k);q.om(q.o,f);d.length()>.3?q.filo(tip,f):q.filo()}return}
 if(ora==='cerchio'){if(GRADI[st.lead]!==undefined){const u=vec(AXS[st.lead]),f=Cv.clone().addScaledVector(u,d.dot(u));sceltoOm(Cv,f);d.length()>.3?filoC(tip,f):filoC()}else{sceltoOm();filoC()}}
 if(ora==='sezione'){tracce();const o=Cv.clone().setY(FETTA_Y);for(const l of PETTO){const q=FE.RAGGI[l];sezOm[l](o,o.clone().add(vec([q.u[0],0,q.u[1]]).multiplyScalar(d.dot(vec(AXS[l])))));sezOm[l].m.scale.x=sezOm[l].m.scale.z=l===st.lead?1:.62}}
 const m=qrs(),k=ora+K.sc().id+(m?m.t:'')+document.documentElement.lang;if(k===fatto)return;fatto=k;
 if(ora==='cerchio'){const a=m&&asseQRS(m),ok=a!==null&&a!==false&&m,fa=ok&&fascia(a);ago.m.visible=punta.visible=!!ok;if(ok){ago(Cv,con(a,RC-2.1));punta.position.copy(con(a,RC-1.5));punta.quaternion.setFromUnitVectors(Y,piano(a,1))}for(const q of FASCE)q.m.material.opacity=q===fa?.75:.2;
  dice(dida.cerchio,ok?'<i class="v-oro"></i>'+tr('Asse del QRS')+': <b>'+grado(a)+'</b>, '+(L=>L==='de'?tr(fa.n):tr(fa.n).toLocaleLowerCase(L))(document.documentElement.lang):tr('Asse del QRS non misurabile'))}
 else{const z=m&&transizione(m);dice(dida.sezione,z?tr('Transizione')+': <b>\u2066'+z.join('-')+'\u2069</b>':'')}}
// a ogni fotogramma: le scritte seguono la scena
function passo(){if(!ora)return;const s=box.clientWidth<=560;const[W,H]=K.misure(),bs=H<260;velo.classList.toggle('stretto',s);velo.classList.toggle('basso',bs);if(ora==='sezione'){if(s!==stretto){stretto=s;for(const q of CAM)q.w=q.lh=0}disponiTracce();nomi()}for(const q of S[ora]){if(q.d.className.includes('v-tr')||q.q)continue;let dx=q.dx,dy=q.dy;if(q.angolo!==undefined){const lat=q.angolo!==90;dx=lat?(q.angolo<-90?-1:1)*(bs?38:s?0:40):0;dy=lat?(bs?-4:-24):bs?12:22}const di=q.d.className.includes('v-dida');if(q.t==='schiena')q.p.set(...(s||bs?[-.4,FETTA_Y,-16.6]:[15.4,FETTA_Y,-11]));if(q.t==='petto')q.p.set(...(s||bs?[-14.5,FETTA_Y,13.6]:[15.4,FETTA_Y,14.8]));if(!s&&!bs&&q.d.className.includes('v-lato'))dx=Math.max(0,(q.lb||=q.d.offsetWidth)/2-28);if(di&&(bs||!s&&ora==='sezione')){pr.copy(q.p).project(K.cam);dx=(q.lb||=q.d.offsetWidth)/2+10-(pr.x+1)/2*W;dy=(bs?84:testa.offsetTop+testa.offsetHeight+24)-(1-pr.y)/2*H;if(!bs)dx+=18}K.place(q.d,q.p,dx,dy,!q.p||di&&q.h==='')}}
function scegli(){for(const k in S)for(const q of S[k])if(q.lead)q.d.classList.toggle('su',q.lead===st.lead);for(const l in TRI)TRI[l].lato.m.material=l===st.lead?M.ombra:M.asse;for(const l in TRI)TRI[l].lato.m.scale.x=TRI[l].lato.m.scale.z=l===st.lead?1.5:1;const g=GRADI[st.lead];g===undefined?scelto():scelto(con(g+180,RC),con(g,RC));if(FE)for(const l of PETTO){const a=FE.RAGGI[l].asta,s=l===st.lead;a.material=s?M.asse:M.tenue;a.scale.x=a.scale.z=s?1.6:1;sezOm[l].m.material=s?M.ombra:M.ombraT;sezOm[l].m.renderOrder=s?12.5:12}}
function lingua(){fatto='';for(const q of S.sezione)q.lb=0;for(const q of CAM)q.w=q.lh=0;for(const k in S)for(const q of S[k]){if(q.d.className.includes('v-tr')||q.d.className.includes('v-dida'))continue;if(q.testo)q.d.textContent=q.testo;else if(q.gr!==undefined)q.d.innerHTML=tr(q.t)+' <i>\u2066'+grado(q.gr)+'\u2069</i>';else q.d.textContent=tr(q.t)}}
function tema(){const s=K.tema()==='scuro',A=s?0x72c8ff:0x0b76c9;for(const m of[M.asse,M.ombra,M.ombraT,M.filo,M.tenue])m.color.set(A);M.anello.color.set(s?0xb4bfc9:0x5d6b78);M.oro.color.set(s?0xffd15c:0xd98200);FASCE.forEach((q,i)=>q.m.material.color.set(i?(s?0xb4bfc9:0x5d6b78):(s?0x2bdf7a:0x04a548)));FE?.dipingi()}
tema();lingua();
return{nomi,NOMI,mostra,aggiorna,passo,scegli,lingua,tema,asseQRS,transizione,qrs,get attiva(){return ora},get FE(){return FE}}}
