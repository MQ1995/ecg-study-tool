// ===================================================================
// ANATOMIA: strumenti e misure comuni alla pagina e alla costruzione delle forme.
// Le pareti si costruiscono in forme/tessuti.js dai volumi della TAC; qui restano funzioni di base, papillari e superficie di taglio,
// nella geometria del calcolo (assi s, u, w di model.js).
// ===================================================================
const smax=(a,b,k)=>-smin(-a,-b,k);
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ss=(a,b,x)=>{const u=cl((x-a)/(b-a));return u*u*(3-2*u)};
const hsh=(i,j,k)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2147483647^0x5bd1e995);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295*2-1};
function noi(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
  const L=(a,b,t)=>a+(b-a)*t;return L(L(L(hsh(i,j,k),hsh(i+1,j,k),u),L(hsh(i,j+1,k),hsh(i+1,j+1,k),u),v),L(L(hsh(i,j,k+1),hsh(i+1,j,k+1),u),L(hsh(i,j+1,k+1),hsh(i+1,j+1,k+1),u),v),w)}
function spl(P,m=5){const o=[];const n=P.length;for(let i=0;i<n-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(n-1,i+2)];for(let q=0;q<m;q++){const t=q/m,t2=t*t,t3=t2*t;o.push(b.map((_,e)=>e===3?b[3]+(c[3]-b[3])*t:.5*(2*b[e]+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*t2+(3*b[e]-a[e]-3*c[e]+d[e])*t3)))}}o.push(P[n-1].slice());return o}

// --- interno dei ventricoli: trabecole (creste allungate verso l'apice) e muscoli papillari
function trab(h,f,seed){const r=Math.hypot(h[1],h[2])||1,c=h[1]/r,n=h[2]/r,w=.35*noi(h[0]*.9+seed,c*2,n*2);
  const a=noi(h[0]*.62+w,c*f+seed,n*f),b=noi(h[0]*.85+7.3,c*f*1.7-seed,n*f*1.7);return Math.max(1-Math.abs(a)/.26,.6*(1-Math.abs(b)/.3),0)}
const LVPAP=[{th:-2.42,b:5.7,t:3.15},{th:2.25,b:5.6,t:3.25}].map(q=>{const R=s=>2.35*Math.sqrt(1-((s-1)/6.95)**2),P=(s,r,t)=>[s,r*Math.cos(t),r*Math.sin(t)];
  return{base:P(q.b,R(q.b)-.1,q.th),mid:P((q.b+q.t)/2,R(4.4)*.74,q.th),tips:[P(q.t,1.05,q.th-.3),P(q.t+.3,1.2,q.th+.02),P(q.t+.12,1.08,q.th+.34)]}});
const RVPAP=[{base:[5.0,4.0,-.5],mid:[4.0,3.95,-.35],tips:[[2.75,3.85,-.1],[2.85,3.8,.35]]},{base:[4.3,2.7,3.0],mid:[3.4,2.85,2.75],tips:[[2.5,3.0,2.35]]},{base:[2.33,1.77,-0.89],mid:[2.11,2.04,-0.93],tips:[[1.77,2.32,-0.98]]}];
function papil(h,L,r0,r1){let d=9;for(const q of L){let e=caps(h,q.base,q.mid,r0,r0*.86);for(const t of q.tips)e=smin(e,caps(h,q.mid,t,r0*.72,r1),.25);d=Math.min(d,e)}return d}
const MODB=h=>caps(h,[4.7,2.95,-.75],[5.0,4.05,-.5],.2,.24);          // trabecola settomarginale
function triD(p,a,b,c,ra,rb,rc){ // triangolo spesso, con raggio diverso ai vertici
  const ab=V3.sub(b,a),ac=V3.sub(c,a),ap=V3.sub(p,a),d1=V3.dot(ab,ab),d2=V3.dot(ab,ac),d3=V3.dot(ac,ac),e1=V3.dot(ap,ab),e2=V3.dot(ap,ac),D=d1*d3-d2*d2,v=(d3*e1-d2*e2)/D,w=(d1*e2-d2*e1)/D;
  if(v>=0&&w>=0&&v+w<=1){const q=V3.add(V3.add(a,ab,v),ac,w);return V3.len(V3.sub(p,q))-(ra*(1-v-w)+rb*v+rc*w)}
  return Math.min(caps(p,a,b,ra,rb),caps(p,b,c,rb,rc),caps(p,a,c,ra,rc))}
const bumps=(p,f,o)=>{const n=noi(p[0]*f+o,p[1]*f,p[2]*f);return Math.abs(n)};       // solchi stretti fra piccoli lobi
// finestra nello spaccato: si apre solo l'aorta ascendente, sotto un piano perpendicolare al suo asse; il tronco polmonare è tolto
const AO=RP.AO,FIN=RP.FIN;
// Superficie di taglio: contiene l'asse lungo del ventricolo sinistro, si sposta per passare al centro di mitrale e
// tricuspide e si alza in una cresta che apre l'aorta per il lungo, fra i due atri. Quota lungo NC sopra il piano (s,t).
const phi=.42,NC=V3.norm(V3.add(V3.mul(EW,-Math.cos(phi)),EU,Math.sin(phi))),TD=V3.cross(NC,AX);
const SEC={s0:-8.4,ds:18.2,t0:-9,dt:18,n:1024};
const AOC=[4,8,12,18,24,30].map(i=>AO[i]).map(q=>{const d=V3.sub(q,O);return[V3.dot(d,AX),V3.dot(d,TD),V3.dot(d,NC)]});   // (s,t,n) dell'asse aortico
function aoAt(s){for(let i=1;i<AOC.length;i++)if(s>AOC[i][0]||i===AOC.length-1){const a=AOC[i-1],b=AOC[i],u=cl((s-a[0])/(b[0]-a[0]));return[a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]}}
// atri (cr=0): seguono la stessa cresta, così restano addossati all'aorta come nella TAC, e tornano alla quota di base solo oltre il suo fianco sinistro
function quota(s,t,cr=1){const f=ss(2.6,.2,s),b=f*(-.65*Math.exp(-(((t-.7)/1.7)**2))+.35*Math.exp(-(((t+4)/1.6)**2))),[ta,na]=aoAt(s),k=ss(-.4,-1.4,s),w=(1-ss(.8+.75*k,1.75+.55*k,Math.max(ta-t,(t-ta)*(1.45-.45*k))))*ss(2.4,-.1,s)*(cr+(1-cr)*ss(2.6,2.2,t-ta));return b+(na-b)*w}
const secP=(x,y,cr=1)=>{const s=SEC.s0+x*SEC.ds,t=SEC.t0+y*SEC.dt;return V3.add(V3.add(V3.add(O,AX,s),TD,t),NC,quota(s,t,cr))};
