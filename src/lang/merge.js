// Unisce i dizionari e si ferma se in una lingua manca un testo.
// it.txt: testi italiani dell'app, uno per riga; <lingua>.txt: le traduzioni, stessa riga. lezioni/: lo stesso per le lezioni.
const fs=require('fs'),D=__dirname+'/',R=f=>fs.readFileSync(D+f,'utf8').replace(/\n+$/,'').split('\n'),o={};let ko=0,K=[];
const tag=s=>(s.match(/<\/?(b|i|br)>/g)||[]).sort().join(),segna=s=>(s.match(/\{\w\}/g)||[]).sort().join(),acapo=s=>s.split('\\n').length;
const num=s=>(s.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/\d+/g)||[]).sort().join();
for(const dir of['','lezioni/']){const k0=R(dir+'it.txt');K.push(...k0);
 for(const f of fs.readdirSync(D).filter(f=>/^[a-z]{2}\.txt$/.test(f)&&f!=='it.txt')){const l=f.slice(0,2),b=[];let a=[];try{a=R(dir+f)}catch{b.push('manca '+dir+f)}
  if(a.length&&a.length!==k0.length)b.push(`${a.length} testi invece di ${k0.length}`);
  if(a.length)k0.forEach((k,i)=>{const t=a[i];if(typeof t!=='string'||!t.trim()){b.push((i+1)+': vuoto');return}if(tag(k)!==tag(t))b.push((i+1)+': tag diversi');if(/<(?!\/?(b|i|br)>)/.test(t))b.push((i+1)+': tag non previsto');if(segna(k)!==segna(t))b.push((i+1)+': segnaposto diversi');if(acapo(k)!==acapo(t))b.push((i+1)+': a capo diversi');if(num(k)!==num(t)&&!process.env.ZITTO)console.log(l+' '+dir+(i+1)+' numeri: '+num(k)+' | '+num(t))});
  if(b.length){ko=1;console.error(l+' '+dir+': '+b.length+' problemi: '+b.slice(0,+process.env.PROBLEMI||8).join('; '))}(o[l]||=[]).push(...k0.map((k,i)=>a[i]||k))}}
if(ko&&!process.env.PROVA)process.exit(1);
const N=s=>s.replace(/\\n/g,'\n');
fs.writeFileSync(D+'languages.dati.js','const CHIAVI='+JSON.stringify(K.map(N))+',DIZ='+JSON.stringify(Object.fromEntries(Object.entries(o).map(([l,a])=>[l,a.map(N)])))+';\n');
