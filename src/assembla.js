// Compone la pagina finale: node src/assembla.js app.js uscita.html
// I dati grossi stanno in <script> a parte, prima dell'app: il browser li legge mentre arrivano e il caricamento mostra la percentuale vera.
const fs=require('fs'),{gzipSync}=require('zlib'),[,,app,uscita]=process.argv,D=__dirname+'/',R=f=>fs.readFileSync(D+f,'utf8'),PEZZO=480000;
const js=fs.readFileSync(app,'utf8'),blocchi=[];
for(const f of['tac','semilunari','calcolo','forme','lang/languages']){const s=R(f+'.dati.js').trim();if(s.includes('</script'))throw Error(f+': contiene </script');
 if(f!=='forme'){blocchi.push(s);continue}
 const m=s.match(/^([^]*)const FORME_B64="([^"]+)";?$/);if(!m)throw Error('forme.dati.js: formato inatteso');
 blocchi.push(m[1]+'let FORME_B64="";');for(let i=0;i<m[2].length;i+=PEZZO)blocchi.push('FORME_B64+="'+m[2].slice(i,i+PEZZO)+'";')}
const peso=s=>gzipSync(s).length,P=blocchi.map(peso),tot=P.reduce((a,b)=>a+b,0)+peso(js)+peso(R('page.src.html'));let fatto=peso(R('page.src.html'));
const dati=blocchi.map((s,i)=>{fatto+=P[i];return`<script>${s}\ndocument.getElementById('load-t').textContent='${Math.round(fatto/tot*100)}%'</script>`}).join('\n');
fs.writeFileSync(uscita,R('page.src.html').replace('<!--DATI-->',()=>dati).replace('/*APP*/',()=>js));
