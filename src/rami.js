// ===================================================================
// RAMIFICAZIONI: corde tendinee e rete di Purkinje.
// Le une e le altre crescono come rami: un tronco si biforca, i figli partono nella direzione del padre e si assottigliano.
// Riferimenti: Lam e coll. 1970 (corde della mitrale); Tawara 1906, Sahli Costabal e coll. 2016 (rete di Purkinje).
// ===================================================================
const caso=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};

// tubo a sezione variabile lungo una curva morbida: raggi e istanti si danno punto per punto
function tubo(pts,rs,ts,passo=.09,K=6){
  const V=pts.map(p=>new THREE.Vector3(...p)),m=V.length-1,cu=new THREE.CatmullRomCurve3(V,false,'centripetal'),P=[],N=[],T=[],G=[],I=[];
  const c=new THREE.Vector3(),d=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3();let riga=0;
  const giro=x=>{const j=Math.min(m-1,x|0),f=x-j,r=rs[j]+(rs[j+1]-rs[j])*f,t=ts[j]+(ts[j+1]-ts[j])*f;cu.getPoint(x/m,c);cu.getTangent(x/m,d);
    if(!riga)u.set(Math.abs(d.x)<.8?1:0,Math.abs(d.x)<.8?0:1,0);u.addScaledVector(d,-u.dot(d)).normalize();v.crossVectors(d,u);
    for(let k=0;k<K;k++){const a=k/K*2*Math.PI,x=u.x*Math.cos(a)+v.x*Math.sin(a),y=u.y*Math.cos(a)+v.y*Math.sin(a),z=u.z*Math.cos(a)+v.z*Math.sin(a);P.push(c.x+x*r,c.y+y*r,c.z+z*r);N.push(x,y,z);T.push(t);G.push(r)}riga++};
  for(let j=0;j<m;j++){const n=Math.max(1,Math.round(V[j].distanceTo(V[j+1])/passo));for(let i=0;i<n;i++)giro(j+i/n)}giro(m);
  for(let i=0;i<riga-1;i++)for(let k=0;k<K;k++){const a=i*K+k,b=i*K+(k+1)%K;I.push(a,b,a+K,b,b+K,a+K)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aT',new THREE.Float32BufferAttribute(T,1));g.setAttribute('aR',new THREE.Float32BufferAttribute(G,1));g.setIndex(I);return g}

// Rete che cresce su una parete. Ogni punta avanza a piccoli passi, si scosta dai rami vicini e ogni tanto si biforca;
// quando ne incontra un altro ci si salda. Così nascono le maglie chiuse della rete vera.
// semi: {f parete, s, a, th direzione (0 = verso l'apice), t istante, r raggio}; vecchi: punti già occupati dai fascicoli
function cresci(semi,{maglia=.62,passo=.16,largo,istante,rn,vecchi=[],max=2600}){
  const nodi=[],cel=new Map(),key=(x,y,z)=>x+','+y+','+z,qd=p=>p.map(v=>Math.floor(v/maglia));
  const metti=(p,t,ramo)=>{const n={p,t,ramo,i:nodi.length},k=key(...qd(p));nodi.push(n);if(!cel.has(k))cel.set(k,[]);cel.get(k).push(n);return n};
  const vicini=p=>{const[x,y,z]=qd(p),o=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const c=cel.get(key(x+i,y+j,z+k));if(c)o.push(...c)}return o};
  vecchi.forEach(v=>metti(v.p,v.t,v.ramo));
  let id=1;const rami=[],nuovo=(o,padre,fratello)=>{const b={...o,th0:o.th,id:id++,padre,fratello,L:0,fine:maglia*((o.lungo||1.05)+1.0*rn()),w:0,P:[o.p||o.f(o.s,o.a)],T:[o.t]};rami.push(b);return b};
  let vive=semi.map(o=>nuovo(o,o.ramo,0));
  const asse=(b,s,a)=>{const e=.04,p=b.f(s,a),x=V3.mul(V3.sub(b.f(s+e,a),p),1/e),y=V3.mul(V3.sub(b.f(s,a+e),p),1/e);return[p,x,y,Math.max(.5,V3.len(x)),Math.max(.28,V3.len(y))]};
  while(vive.length&&nodi.length<max){const poi=[];for(const b of vive){
    const[p,X,Y,lx,ly]=asse(b,b.s,b.a),dir=V3.norm(V3.add(V3.mul(X,Math.cos(b.th)/lx),Y,Math.sin(b.th)/ly)),qui=vicini(p);let sx=0,sy=0;
    const estraneo=n=>n.ramo!==b.id&&!(b.L<maglia*1.5&&(n.ramo===b.padre||n.ramo===b.fratello));
    for(const n of qui)if(estraneo(n)){const d=V3.sub(p,n.p),l=V3.len(d)+1e-3;if(l<maglia*1.15){sx+=V3.dot(d,X)/lx/l**2;sy+=V3.dot(d,Y)/ly/l**2}}
    b.w=b.w*.72+(rn()-.5)*.27;const sp=(-Math.sin(b.th)*sx+Math.cos(b.th)*sy)*.05;b.th+=b.w+clamp(sp,-.16,.16)-(b.trop??.05)*Math.sin(b.th);b.th-=.06*(b.th-b.th0); // tiene la rotta: senza, qualche ramo si avvita su sé stesso
    b.s+=Math.cos(b.th)*passo/lx;b.a+=Math.sin(b.th)*passo/ly;b.L+=passo;
    const q=b.f(b.s,b.a),tp=b.T[b.T.length-1],t=Math.min(tp+passo/.1,Math.max(tp+passo/.4,istante(q)-2));
    if(!largo(b.s,b.a,b.f,b.th)){b.libero=true;continue}
    // incontro: si salda al nodo che ha davanti, non a quello di fianco
    let m=null,mv=1e9;for(const n of vicini(q))if(estraneo(n)){const d=V3.sub(n.p,q),l=V3.len(d);if(l>maglia*.62)continue;const c=V3.dot(d,dir)/(l+1e-6);if(c<.5)continue;const v=l*(1.6-c);if(v<mv){mv=v;m=n}}
    b.P.push(q);b.T.push(t);if(m&&b.L>maglia*.6){b.P.push(m.p);b.T.push(Math.max(t,m.t));continue}
    metti(q,t,b.id);
    if(b.L>=b.fine){const ap=.38+.32*rn(),k=.35+.3*rn(),o={f:b.f,s:b.s,a:b.a,t,p:q,trop:b.trop},r=Math.max(.0105,b.r*.80),c1=nuovo({...o,th:b.th+ap*k,r},b.id,0),c2=nuovo({...o,th:b.th-ap*(1-k)*1.25,r:Math.max(.0105,b.r*.66)},b.id,c1.id);c1.fratello=c2.id;b.figlio=r;poi.push(c1,c2)}else poi.push(b)}
   vive=poi}
  return rami.filter(b=>b.P.length>2&&!(b.libero&&b.L<maglia*.8))}

// Corde tendinee. Da ogni punta di un muscolo papillare partono pochi tronchi; ciascuno si divide due volte e arriva al lembo
// a ventaglio: le corde marginali sul bordo libero, quelle della zona ruvida un po' più in alto. Sul lembo anteriore della mitrale
// due corde portanti, più grosse. Le biforcazioni seguono il lembo in ogni istante; aD si legge una volta per anello, con `sposta`.
function corde(heart,punte,gruppi,nc,row,mat,seme,sposta){
  const rn=caso(seme),V=()=>new THREE.Vector3(),T=punte.map(p=>p.tip),RG=[],Q=8,K=6,CO=[0,1,2,3,4,5].map(k=>Math.cos(k/K*2*Math.PI)),SI=[0,1,2,3,4,5].map(k=>Math.sin(k/K*2*Math.PI));let alberi=null,g,p,nr,aD,aV;
  const raggio=n=>.0185*Math.pow(n,.56);
  function pianta(lp){alberi=[];const A=V();
    for(const{da,n,porta}of gruppi){let run=[];const vicina=i=>{A.fromArray(lp,((row-1)*nc+i)*3);let b=0,d=1e9;T.forEach((t,k)=>{const e=t.distanceTo(A);if(e<d){d=e;b=k}});return b};
      const chiudi=()=>{ // un tratto di margine che guarda la stessa punta: si divide in alberi, gli alberi in ciuffi
        const L=run.map(r=>r.i),t=run[0]?.t;run=[];if(!L.length)return;const na=Math.max(1,Math.round(L.length/5.2));for(let k=0;k<na;k++){const c=L.slice(Math.round(k*L.length/na),Math.round((k+1)*L.length/na));if(!c.length)continue;const ciuffi=[];
          for(let i=0;i<c.length;){const m=Math.min(c.length-i,c.length-i===4?2:rn()<.45?3:2);ciuffi.push({f:c.slice(i,i+m).map(x=>(row-1)*nc+x),q:.42+.26*rn()});i+=m}
          const me=c[c.length>>1];if(rn()<.8)ciuffi.push({f:[(row-4)*nc+me,(row-4)*nc+clamp(me+(rn()<.5?-2:2),da,da+n-1)],q:.60+.15*rn()});
          alberi.push({t,ciuffi,q:.30+.24*rn(),h:rn()*6.28})}};
      for(let i=0;i<n;i+=2){const c=da+i,t=vicina(c);if(run.length&&run[0].t!==t)chiudi();run.push({i:c,t})}chiudi();
      if(porta)for(const x of[.30,.70]){const c=da+Math.round(x*(n-1));alberi.push({t:vicina(c),q:.70,h:rn()*6.28,porta:1,ciuffi:[{f:[-3,-1,1,3].map(e=>(row-6)*nc+c+e),q:.35}]})}}
    // tratti: tronco, ciuffi, foglie
    for(const a of alberi){const n=a.ciuffi.reduce((s,c)=>s+c.f.length,0);a.r=a.porta?.046:raggio(n);a.sg={r0:a.r,r1:a.r*.86,base:1};RG.push(a.sg);for(const c of a.ciuffi){const r=a.porta?.036:raggio(c.f.length);c.sg={r0:Math.min(r*1.08,a.r*.86),r1:r*.90,rp:a.r*.86};RG.push(c.sg);c.fo=c.f.map(()=>{const s={rp:r*.90,r0:r*.72,r1:raggio(1)*(a.porta?1.25:.78),foglia:1};RG.push(s);return s})}}
    for(const s of RG){s.h=rn()*6.28;s.k=.6+.8*rn()}
    const nv=RG.length*Q*K,ix=[];RG.forEach((_,c)=>{for(let q=0;q<Q-1;q++)for(let k=0;k<K;k++){const a=(c*Q+q)*K+k,b=(c*Q+q)*K+(k+1)%K;ix.push(a,b,a+K,b,b+K,a+K)}});
    p=new Float32Array(nv*3);nr=new Float32Array(nv*3);aD=new Float32Array(nv*3);aV=new Float32Array(nv);g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nr,3));g.setAttribute('aD',new THREE.BufferAttribute(aD,3));g.setAttribute('aV',new THREE.BufferAttribute(aV,1));g.setIndex(ix);
    const m=new THREE.Mesh(g,mat);m.frustumCulled=false;heart.add(m)}
  const u=V(),v=V(),q=V(),d=V(),e=V(),rif=V(),bow=V(),ax=V();
  // curva di Hermite da A (tangente ta) a B (tangente tb), con una pancia quando la corda è lenta
  function traccia(c,A,ta,B,tb,lento){const s=RG[c],L=A.distanceTo(B),ml=L*.95;e.copy(B).sub(A).normalize();rif.set(0,0,1);if(Math.abs(e.z)>.8)rif.set(1,0,0);u.crossVectors(rif,e).normalize();v.crossVectors(e,u);bow.copy(u).multiplyScalar(Math.cos(s.h)).addScaledVector(v,Math.sin(s.h)).multiplyScalar(L*s.k*(.012+.085*lento));
    for(let i=0;i<Q;i++){const f=i/(Q-1),f2=f*f,f3=f2*f,h0=2*f3-3*f2+1,h1=f3-2*f2+f,h2=3*f2-2*f3,h3=f3-f2,b=4*f*(1-f),db=4*(1-2*f);
      q.copy(A).multiplyScalar(h0).addScaledVector(ta,h1*ml).addScaledVector(B,h2).addScaledVector(tb,h3*ml).addScaledVector(bow,b);
      d.copy(A).multiplyScalar(6*f2-6*f).addScaledVector(ta,(3*f2-4*f+1)*ml).addScaledVector(B,6*f-6*f2).addScaledVector(tb,(3*f2-2*f)*ml).addScaledVector(bow,db).normalize();
      u.crossVectors(rif,d).normalize();v.crossVectors(d,u);
      // si allarga dove entra nel papillare e nel lembo, e nelle biforcazioni, dove i rami partono spessi come il padre e restano uniti per un tratto
      let r=s.r0+(s.r1-s.r0)*f;if(s.base)r*=i?1+1.3*Math.exp(-f*L/.13):.05;else r+=(s.rp-r)*Math.exp(-Math.pow(f*L/.16,1.5));if(s.foglia)r*=1+.65*Math.exp(-(1-f)*L/.05);
      const D=sposta(q.x,q.y,q.z);for(let k=0;k<K;k++){const co=CO[k],si=SI[k],j=((c*Q+i)*K+k)*3,x=u.x*co+v.x*si,y=u.y*co+v.y*si,z=u.z*co+v.z*si;nr[j]=x;nr[j+1]=y;nr[j+2]=z;p[j]=q.x+x*r;p[j+1]=q.y+y*r;p[j+2]=q.z+z*r;aD[j]=D[0];aD[j+1]=D[1];aD[j+2]=D[2]}}}
  // le corde della zona ruvida arrivano dalla faccia ventricolare del lembo, senza attraversarlo
  let verso=0;const e1=V(),e2=V(),e3=V(),normale=(lp,k,o)=>{const f=(o,k)=>o.fromArray(lp,k*3),i=k%nc,di=i>0&&i<nc-1?1:0;f(o,k+(di||0)).sub(f(e1,k-(di||(i?1:-1))));f(e2,k+nc).sub(f(e3,k-nc));o.cross(e2).normalize();if(!verso){f(e1,k);e2.set(0,0,0);for(let i=0;i<nc;i+=3)e2.add(f(e3,(k-k%nc)+i));e2.multiplyScalar(1/Math.ceil(nc/3));verso=Math.sign(o.dot(e1.sub(e2)))||1}return o.multiplyScalar(verso)};
  const NN=V(),R=V(),C=V(),F1=V(),F2=V(),S2=V(),t0=V(),t1=V(),t2=V(),ts=V(),te=V(),x=V(),B=V();
  // nello spaccato una corda si vede intera o non si vede: sparisce se la sua radice o il suo punto sul lembo stanno nella parte tolta.
  // Si decide una volta sola (studio), con la valvola aperta e chiusa, così le corde non appaiono e scompaiono durante il battito
  const tolta=(o,m)=>{const h=V3.sub([o.x,o.y,o.z],O);return V3.dot(h,NC)>quota(V3.dot(h,AX),V3.dot(h,TD),1)+m?1:0},segna=(c,v)=>{for(let j=c*Q*K;j<(c+1)*Q*K;j++)aV[j]=Math.max(aV[j],v)};
  return(lp,ten,studio)=>{if(!alberi)pianta(lp);const lento=1-ten;let c=0;const foglia=(o,k)=>o.fromArray(lp,k*3);
    for(const a of alberi){C.set(0,0,0);let n=0;for(const q of a.ciuffi)for(const k of q.f){C.add(foglia(x,k));n++}C.multiplyScalar(1/n);if(a.porta)C.addScaledVector(normale(lp,a.ciuffi[0].f[1],NN),.55);
      const P=punte[a.t];ax.copy(P.ax);t0.copy(C).sub(P.tip).normalize();
      // le radici non escono tutte dallo stesso punto: si spargono sulla testa del papillare, ognuna dal lato verso cui va
      R.copy(t0).addScaledVector(ax,-t0.dot(ax)).multiplyScalar(.20).add(P.tip).addScaledVector(ax,-.09);R.x+=.035*Math.cos(a.h);R.y+=.035*Math.sin(a.h);
      const L=R.distanceTo(C);t1.copy(C).sub(R).normalize();F1.copy(R).lerp(C,a.q);x.set(Math.cos(a.h),Math.sin(a.h),Math.cos(a.h*2)).multiplyScalar(L*(.02+.05*lento));F1.add(x);
      ts.copy(ax).multiplyScalar(.55).add(t1).normalize();const c0=c;let vivi=0,vr=studio?tolta(R,.30):0;traccia(c++,R,ts,F1,t1,lento);
      for(const q of a.ciuffi){S2.set(0,0,0);for(const k of q.f)S2.add(foglia(x,k));S2.multiplyScalar(1/q.f.length);const alta=q.f[0]<(row-1)*nc;if(alta)S2.addScaledVector(normale(lp,q.f[0],NN),a.porta?.40:.14);F2.copy(F1).lerp(S2,q.q);t2.copy(S2).sub(F1).normalize();ts.copy(t1).multiplyScalar(1.1).add(t2).normalize();const c1=c;let vf=0;traccia(c++,F1,ts,F2,t2,lento);
        for(const k of q.f){foglia(B,k);if(alta)B.addScaledVector(NN,.008);x.copy(B).sub(F2).normalize();ts.copy(t2).multiplyScalar(1.2).add(x).normalize();
          te.fromArray(lp,(k-2*nc)*3).sub(B).normalize();if(alta)te.copy(x).addScaledVector(NN,a.porta?-.8:-.35).normalize();else te.multiplyScalar(.5).add(x).normalize(); // la corda marginale prosegue nella direzione del lembo
          if(studio){const w=vr||tolta(B,.06);segna(c,w);if(!w)vf++}
          traccia(c++,F2,ts,B,te,lento)}
        if(studio){segna(c1,vf?0:1);vivi+=vf}}
      if(studio){segna(c0,vivi?0:1);g.attributes.aV.needsUpdate=true}}
    for(const k of['position','normal','aD'])g.attributes[k].needsUpdate=true}}
