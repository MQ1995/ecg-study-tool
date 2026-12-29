// Cardiomiociti delle lezioni: un fascetto di cellule vere di forma, non capsule.
// Dall'istologia: allungate, estremità smussate, ramificate, unite testa a testa dai dischi intercalari (linee scure a gradini), striate, un nucleo ovale al centro.
// Fuori scala per scelta: le striature vere sono circa quattro volte più fitte, qui si perderebbero nei pixel.
function*MIOCITI(THREE,{A,B,clamp}){
 const D=1,RC=.375,H0=1.5,WC=.3; // passo fra le fibre, raggio e mezza lunghezza di una cellula
 let sd=11;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
 const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return b+(a-b)*h-k*h*(1-h)},smax=(a,b,k)=>-smin(-a,-b,k);
 const sst2=q=>{q=clamp((q-.6)/.4);return q*q*(3-2*q)};
 // ---- una forma: corpo e, se c'è, ramo verso +y; restituisce superficie, normali e coordinate lungo la cellula
 function*forma(ramo,s){const a=[s*2.1,s*3.7,s*5.3,s*1.7],P0=[-.35,.04],P1=[H0*.95,D*.9],dx=P1[0]-P0[0],dy=P1[1]-P0[1],LR=Math.hypot(dx,dy),ux=dx/LR,uy=dy/LR;
  const grad=(y,z,q)=>{const h=Math.sin(Math.floor((y+1)/.21)*12.9+Math.floor((z+1)/.25)*78.2+q)*43758.5;return(h-Math.floor(h))*.07};
  const corpo=(x,y,z)=>{const pg=ramo?sst2(.6+.4*(x+.35)/1.3):0;y+=.12*pg*(1-sst2(.6+.4*(x-.8)/(H0-.8)));const t=Math.atan2(z,y),r=RC*(1+.09*Math.sin(2*t+a[0]+.9*x)+.06*Math.sin(3*t+a[1]-.8*x)+.07*Math.sin(2.3*x+a[2])*(1-(x/H0)**2)+.09*Math.exp(-x*x/.2))*(1-.2*pg);return smax(Math.hypot(y,z)-r,Math.abs(x)-H0+grad(y,z,x>0?s:s+5),.06)};
  const lungo=(x,y)=>(x-P0[0])*ux+(y-P0[1])*uy,ram=(x,y,z)=>{const q=lungo(x,y),l=-(x-P0[0])*uy+(y-P0[1])*ux;return smax(Math.hypot(l,z*1.05)-(.205+.09*Math.exp(-q*q/.35)+.05*sst2(q/LR)+.012*Math.sin(5*q+a[3])),Math.max(-q,q-LR),.07)};
  const f=ramo?(x,y,z)=>smin(corpo(x,y,z),ram(x,y,z),.26):corpo;
  // reti di superficie: un vertice per cubetto attraversato, poi quadrilateri fra cubetti vicini
  const hx=.07,h=.055,x0=-H0-.1,y0=-.66,z0=-.54,nx=Math.ceil((2*H0+.2)/hx)+1,ny=Math.ceil(((ramo?D+.32:.54)-y0)/h)+1,nz=Math.ceil(1.08/h)+1,V=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k),no=new Int32Array(nx*ny*nz).fill(-1);
  for(let k=0;k<nz;k++,yield)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[id(i,j,k)]=f(x0+i*hx,y0+j*h,z0+k*h);
  const pos=[],nor=[],S=[],E=[],I=[];
  for(let k=0;k<nz-1;k++,yield)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let n=0,X=0,Y=0,Z=0;const c=(u,v,w)=>V[id(i+u,j+v,k+w)];
   const sp=(p,q)=>{const a_=c(...p),b_=c(...q);if((a_<0)===(b_<0))return;const t=a_/(a_-b_);X+=p[0]+(q[0]-p[0])*t;Y+=p[1]+(q[1]-p[1])*t;Z+=p[2]+(q[2]-p[2])*t;n++};
   for(const u of[0,1])for(const v of[0,1]){sp([0,u,v],[1,u,v]);sp([u,0,v],[u,1,v]);sp([u,v,0],[u,v,1])}if(!n)continue;
   const x=x0+(i+X/n)*hx,y=y0+(j+Y/n)*h,z=z0+(k+Z/n)*h,e=.012,g=[f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)],l=Math.hypot(...g)||1,q=lungo(x,y),w=ramo?clamp(.5+.5*(corpo(x,y,z)-ram(x,y,z))/.26):0;
   no[id(i,j,k)]=pos.length/3;pos.push(x,y,z);nor.push(g[0]/l,g[1]/l,g[2]/l);S.push(x*(1-w)+(P0[0]+q)*w);E.push((H0-Math.abs(x))*(1-w)+(LR-q)*w)}
  const quad=(a_,b_,c_,d_,g)=>{if(a_<0||b_<0||c_<0||d_<0)return;g?I.push(a_,b_,c_,a_,c_,d_):I.push(a_,c_,b_,a_,d_,c_)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=V[id(i,j,k)]<0,m=(a_,b_,c_)=>no[id(i+a_,j+b_,k+c_)];
   if(o!==V[id(i+1,j,k)]<0)quad(m(0,-1,-1),m(0,0,-1),m(0,0,0),m(0,-1,0),o);if(o!==V[id(i,j+1,k)]<0)quad(m(-1,0,-1),m(-1,0,0),m(0,0,0),m(0,0,-1),o);if(o!==V[id(i,j,k+1)]<0)quad(m(-1,-1,0),m(0,-1,0),m(0,0,0),m(-1,0,0),o)}
  return{pos,nor,S,E,I}}
 const LISCE=[],RAMI=[];for(const s of[1,2])LISCE.push(yield*forma(false,s));for(const s of[3,4,6])RAMI.push(yield*forma(true,s));
 // ---- il fascetto: fibre a nido d'ape, ognuna una fila di cellule sfalsata rispetto alle vicine
 const FIB=new Map(),key=(j,q)=>j+','+q;for(let j=-3;j<=3;j++)for(let q=-3;q<=3;q++){const y=j*D*.87,z=(q+(j&1?.5:0))*D,r=(y*y+z*z)/(B*B);if(r>=1.02)continue;const m=Math.max(1.35,A*Math.sqrt(1-Math.min(.9,r*.92))),n=Math.max(1,Math.round(2*m/3)),cel=[];let x=-m+(rn()-.5)*.5;const t=[...Array(n)].map(()=>.85+.3*rn()),so=t.reduce((a,b)=>a+b),tot=2*m+(rn()-.5)*.3;for(const u of t){const l=clamp(u/so*tot,2.1,3.7);cel.push([x,x+l]);x+=l-.06}const f=(cel[0][0]+x)/2*.7;FIB.set(key(j,q),{y,z,cel:cel.map(c=>c.map(v=>v-f))})}
 const P=[],N=[],LO=[],QQ=[],SE=[],IX=[],tr=[];
 // le fibre ondeggiano insieme alle vicine, più un poco ognuna per conto suo
 const onda=(x,y,z,Y,Z)=>[y+.13*Math.sin(.60*x+1.1*z+.6*y+.4)+.055*Math.sin(1.25*x+5*Y+3*Z),z+.12*Math.sin(.55*x+2.1+.9*y)+.055*Math.sin(1.1*x+4*Z+2*Y+1)];
 const fuori=F=>Math.hypot(F.y,F.z),TUTTE=[...FIB.values()].flatMap(F=>F.cel.map(c=>[F,c])).sort((a,b)=>fuori(b[0])-fuori(a[0])+.001*(a[1][0]-b[1][0]));
 for(const[F,[xa,xb]]of TUTTE){yield;const xm=(xa+xb)/2,hl=(xb-xa)/2,k=hl/H0;let v=null;
  const giri=[0,1,2,3,4,5].map(i=>{const t=i*Math.PI/3+Math.PI/2;return[i,rn()*.5-Math.hypot(F.y+D*Math.cos(t),F.z+D*Math.sin(t))]}).sort((a,b)=>a[1]-b[1]),ver=rn()<.5?1:-1;
  for(const[g]of giri){const t=g*Math.PI/3+Math.PI/2,Y=F.y+D*Math.cos(t),Z=F.z+D*Math.sin(t),X=xm+ver*hl*.92,o=[...FIB.values()].find(q=>Math.hypot(q.y-Y,q.z-Z)<.12);if(!o||!o.cel.some(c=>X>c[0]+.1&&X<c[1]-.1)||tr.some(q=>Math.hypot(q[0]-(X+xm)/2,q[1]-(Y+F.y)/2,q[2]-(Z+F.z)/2)<.95))continue;tr.push([(X+xm)/2,(Y+F.y)/2,(Z+F.z)/2]);v=[RAMI[Math.floor(rn()*3)],t];break}
  if(!v)v=[LISCE[rn()<.5?0:1],Math.floor(rn()*6)*Math.PI/3+rn()];
  const[G,t]=v,c=Math.cos(t),s=Math.sin(t),b=P.length/3,seme=rn();
  for(let i=0;i<G.pos.length;i+=3){const x=G.pos[i],y=G.pos[i+1],z=G.pos[i+2]*ver,nx=G.nor[i]/k*ver,ny=G.nor[i+1],nz=G.nor[i+2]*ver,l=Math.hypot(nx,ny,nz),wx=xm+x*k*ver,[wy,wz]=onda(wx,F.y+y*c-z*s,F.z+y*s+z*c,0,0);
   P.push(wx,wy,wz);N.push(nx/l,(ny*c-nz*s)/l,(ny*s+nz*c)/l);LO.push(x*k*ver,y,z);QQ.push(seme,c,s);SE.push(G.S[i/3]*k,G.E[i/3]*k)}
  for(const i of G.I)IX.push(b+i)}
 const g=new THREE.BufferGeometry(),at=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));at('position',P,3);at('normal',N,3);at('aL',LO,3);at('aQ',QQ,3);at('aSE',SE,2);g.setIndex(IX);
 // ---- colore: riposo, fronte, attiva e ricarica si leggono sul punto, così l'onda attraversa ogni cellula
 const col=h=>({value:new THREE.Color(h)}),u={uT:{value:0},uRi:{value:0},uTu:{value:1},uCo:{value:0},uTc:{value:-9},uAm:{value:0},uTi:col(0xb0504a),cR:col(0xb0504a),cF:col(0xffd84a),cD:col(0xf2762a),cB:col(0x4d86d8)};
 const mat=new THREE.MeshStandardMaterial({roughness:.5});mat.onBeforeCompile=q=>{Object.assign(q.uniforms,u);
  q.vertexShader=q.vertexShader.replace('#include <common>',`#include <common>
attribute vec3 aL,aQ;attribute vec2 aSE;uniform float uCo,uTc,uAm;
// accorciamento dietro il fronte: comincia un attimo dopo l'attivazione, sale in ${WC} e si somma lungo la fibra a partire dal centro
float acc(float x){return clamp((uTc-(.07+.86*(x+${A.toFixed(2)})/${(2*A).toFixed(2)}))/${WC.toFixed(2)},0.,1.);}
float som(float x){float u=(uTc-(.07+.86*(x+${A.toFixed(2)})/${(2*A).toFixed(2)}))/${WC.toFixed(2)};return u<0.?0.:u<1.?.5*u*u:u-.5;}
varying vec3 vP,vLo,vDi,vNo;varying vec2 vSE;varying float vSe;`).replace('#include <begin_vertex>',`float co=uCo+uAm*acc(position.x);vec3 transformed=vec3(position.x*(1.-.11*uCo)-.11*uAm*${(2*A/.86*WC).toFixed(4)}*(som(0.)-som(position.x)),position.yz*(1.+.055*co));
vP=position;vLo=aL;vSE=aSE;vSe=aQ.x;vNo=normal;vec3 di=transformed-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vDi=vec3(di.x,di.y*aQ.y+di.z*aQ.z,-di.y*aQ.z+di.z*aQ.y);`);
  q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
uniform float uT,uRi,uTu;uniform vec3 uTi,cR,cF,cD,cB;varying vec3 vP,vLo,vDi,vNo;varying vec2 vSE;varying float vSe;float gStr,gNuc,gFr;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float rum(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`).replace('#include <color_fragment>',`#include <color_fragment>
{float a=.07+.86*clamp((vP.x+${A.toFixed(2)})/${(2*A).toFixed(2)},0.,1.)-.03*(1.-dot(vP.yz,vP.yz)/${(B*B).toFixed(3)}),q=smoothstep(a-.05,a+.05,uT);vec3 c;
if(uRi>0.)c=uRi<.5?mix(cD,cB,uRi*2.):mix(cB,cR,uRi*2.-1.);else c=q<.5?mix(cR,cF,smoothstep(.05,.5,q)):mix(cF,cD,smoothstep(.55,1.,q));
gFr=uTu>.5||uRi>0.?0.:4.*q*(1.-q);c=mix(c,uTi,uTu);
c*=.9+.2*vSe;
// miofibrille: fasci sottili nel senso della lunghezza, ognuno con le striature un poco sfalsate
vec2 gi=vLo.yz/max(length(vLo.yz),.01);float fi=rum(gi*4.+20.*vSe+vSE.x*.35),ff=rum(gi*9.+9.*vSe+vSE.x*.3+7.);
float s=vSE.x/.118+.28*fi+vSe*7.,w=fwidth(s),vis=1.-smoothstep(.30,.60,w);gStr=sin(6.2832*s)*vis;
float testa=smoothstep(.62,.9,abs(vNo.x))*step(vSE.y,.2);
float ban=smoothstep(-.6,.7,sin(6.2832*s));c*=mix(1.,mix(1.10,.80,ban),vis*(1.-testa));c*=.86+.28*ff;
// estremità libere: si vedono le miofibrille tagliate
if(testa>0.){vec2 p=vLo.yz*17.;p.x+=.5*mod(floor(p.y),2.);float o=length(fract(p)-.5);c*=mix(1.,mix(1.12,.62,smoothstep(.22,.42,o)),testa);}
// disco intercalare: linea scura a gradini poco prima del confine
float gr=.045*floor(3.*rum(gi*2.4+31.*vSe));float e=vSE.y-.02-gr,aa=fwidth(vSE.y);float di=1.-smoothstep(.030,.036+aa,e);c*=1.-.50*di*(1.-testa);
// nucleo, visto attraverso la cellula: intersezione del raggio con un ellissoide al centro
vec3 ra=vec3(.34,.15,.15),o=vLo/ra,d=normalize(vDi)/ra;float A_=dot(d,d),B_=dot(o,d),C_=dot(o,o)-1.,dl=(B_*B_-A_*C_)/A_;gNuc=smoothstep(0.,.28,dl);
c=mix(c,c*vec3(.40,.27,.47)+vec3(.020,.008,.035),.80*gNuc);c*=1.+.25*(rum(vLo.xy*26.)-.5)*gNuc;
// le fibre interne prendono meno luce
vec2 ry=vP.yz;float lr=length(ry),ao=.55+.45*smoothstep(-.35,.75,dot(vNo.yz,ry/max(lr,.01)));ao*=mix(.55,1.,smoothstep(.2,1.25,lr));c*=mix(ao,1.,smoothstep(.75,1.,abs(vNo.x))*.5);
diffuseColor.rgb=c;}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
normal=normalize(normal+.09*cos(6.2832*(vSE.x/.118+vSe*7.))*(1.-gNuc)*(1.-smoothstep(.2,.5,fwidth(vSE.x/.118)))*normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz));`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=cF*.22*gFr;`)};
 const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;
 // dove finisce, durante la contrazione, il punto che a riposo sta in x (stessa formula dello shader)
 const som=x=>{const q=(u.uTc.value-(.07+.86*(x+A)/(2*A)))/WC;return q<0?0:q<1?.5*q*q:q-.5};
 return{mesh,u,posto:x=>x-.11*u.uAm.value*2*A/.86*WC*(som(0)-som(x))}}
