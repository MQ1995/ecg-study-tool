// Unisce i dizionari e si ferma se in una lingua manca un testo. it.txt: testi italiani, uno per riga; <lingua>.txt: le traduzioni, stessa riga
const fs=require('fs'),D=__dirname+'/',R=f=>fs.readFileSync(D+f,'utf8').replace(/\n+$/,'').split('\n'),K=R('it.txt'),o={};let ko=0;
for(const f of fs.readdirSync(D).filter(f=>/^[a-z]{2}\.txt$/.test(f)&&f!=='it.txt')){const l=f.slice(0,2),a=R(f),b=[];
 if(a.length!==K.length)b.push(`${a.length} testi invece di ${K.length}`);
 K.forEach((k,i)=>{const t=a[i];if(typeof t!=='string'||!t.trim()){b.push((i+1)+': vuoto');return}const tag=s=>(s.match(/<\/?b>/g)||[]).join();if(tag(k)!==tag(t))b.push((i+1)+': grassetti diversi');if(/<(?!\/?b>)/.test(t))b.push((i+1)+': tag non previsto');const num=s=>(s.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/\d+/g)||[]).sort().join();if(num(k)!==num(t)&&!process.env.ZITTO)console.log(l+' '+(i+1)+' numeri: '+num(k)+' | '+num(t));if(k.includes('{x}')!==t.includes('{x}'))b.push((i+1)+': manca {x}')});
 if(b.length){ko=1;console.error(l+': '+b.slice(0,8).join('; '))}o[l]=a}
if(ko&&!process.env.PROVA)process.exit(1);
fs.writeFileSync(D+'languages.dati.js','const CHIAVI='+JSON.stringify(K)+',DIZ='+JSON.stringify(o)+';\n');
