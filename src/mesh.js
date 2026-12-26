// Mesh compresse: si percorre la superficie da un triangolo al vicino, tenendo il bordo attivo in una lista doppia di lati.
// Per ogni lato un simbolo: 0 vertice nuovo, 1 il successivo del bordo, 2 il precedente, 3 nessun triangolo oltre il lato, 4 un altro vertice gia' noto.
// Un vertice nuovo si prevede dal parallelogramma sul lato, e si salva solo la differenza. L'encoder e' in forme/ricodifica.mjs.
function percorri(m,u){
  const n=m.n,T=m.t,I=new Uint32Array(T*3),pa=new Int32Array(n),pb=new Int32Array(n),pc=new Int32Array(n),L=3*T+6,A=new Int32Array(L),B=new Int32Array(L),C=new Int32Array(L),P=new Int32Array(L),N=new Int32Array(L);
  let e=0,v=0,t=0,s=m.c,x=m.x;const lato=(a,b,c)=>{A[e]=a;B[e]=b;C[e]=c;return e++},lega=(a,b)=>{N[a]=b;P[b]=a},nuovo=(a,b,c)=>{pa[v]=a;pb[v]=b;pc[v]=c;return v++};
  const intero=()=>{let z=0,k=0,b;do{b=u[x++];z|=(b&127)<<k;k+=7}while(b&128);return z};
  while(t<T){const w=[0,0,0];for(let k=0;k<3;k++){const d=intero();w[k]=d?v-d:nuovo(v-1,-1,-1)}
    const[a0,b0,c0]=w;I.set(w,3*t++);const l1=lato(b0,a0,c0),l2=lato(c0,b0,a0),l3=lato(a0,c0,b0);lega(l1,l3);lega(l3,l2);lega(l2,l1);let g=l1,vivi=3;
    while(vivi>0){const a=A[g],b=B[g],c=C[g],p=P[g],q=N[g],k=u[s++];
      if(k===3){lega(p,q);vivi--;g=q;continue}
      let z;if(k===0)z=nuovo(a,b,c);else if(k===1)z=B[q];else if(k===2)z=A[p];else{const d=u[x++];if(!d)z=v-intero();else if(d<128){let r=g;for(let i=0;i<d;i++)r=N[r];z=B[r]}else{let r=g;for(let i=128;i<=d;i++)r=P[r];z=A[r]}}
      const o=3*t++;I[o]=a;I[o+1]=b;I[o+2]=z;
      if(k===1){const d=lato(a,z,b),r=N[q];lega(p===q?d:p,d);lega(d,r===g?d:r);vivi--;g=d}
      else if(k===2){const d=lato(z,b,a),r=P[p];lega(r===g?d:r,d);lega(d,q);vivi--;g=d}
      else{const d=lato(a,z,b),f=lato(z,b,a);lega(p===g?f:p,d);lega(d,f);lega(f,q===g?d:q);vivi++;g=f}}}
  return{I,pa,pb,pc}}
function mesh(m,u){const n=m.n,{I,pa,pb,pc}=percorri(m,u),V=new Float32Array(n*3),NN=new Float32Array(n*3),AO=new Float32Array(n),E=m.e===undefined?null:new Float32Array(n),h=new Int32Array(n),s8=x=>x<<24>>24;
  for(let e=0;e<3;e++){const o=m.p+e*n*2,f=(m.hi[e]-m.lo[e])/16383;for(let i=0;i<n;i++){const z=u[o+i]|u[o+n+i]<<8,a=pa[i],b=pb[i];h[i]=(a<0?0:b<0?h[a]:h[a]+h[b]-h[pc[i]])+(z>>1^-(z&1));V[i*3+e]=m.lo[e]+h[i]*f}}
  const medio=(o,des)=>{for(let i=0;i<n;i++){const a=pa[i],b=pb[i];des[i]=s8(u[o+i]+(a<0?0:b<0?des[a]:des[a]+des[b]>>1))}},nx=new Int32Array(n),ny=new Int32Array(n);medio(m.r,nx);medio(m.r+n,ny);
  for(let i=0;i<n;i++){let x=nx[i]/127,y=ny[i]/127,z=1-Math.abs(x)-Math.abs(y);if(z<0){const X=x;x=(1-Math.abs(y))*(X<0?-1:1);y=(1-Math.abs(X))*(y<0?-1:1)}const l=Math.hypot(x,y,z)||1;NN[i*3]=x/l;NN[i*3+1]=y/l;NN[i*3+2]=z/l}
  medio(m.a,h);for(let i=0;i<n;i++)AO[i]=(h[i]&255)/255;if(E){medio(m.e,h);for(let i=0;i<n;i++)E[i]=(h[i]&255)/255*.3}
  return{I,V,N:NN,AO,E}}
