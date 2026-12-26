// Riceve le segnalazioni scritte nell'app e apre la issue su GitHub, così chi segnala non ha bisogno di un account.
// La chiave della GitHub App resta qui (secret GITHUB_KEY): nella pagina pubblica non c'è nessuna chiave.
// Non conserva nulla: l'indirizzo IP serve solo a limitare gli invii ripetuti e non finisce nella issue.
const API='https://api.github.com',MAX=3000,AL_GIORNO=60;
const testo=(x,n)=>typeof x==='string'?x.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,n):'';
const riga=(x,n)=>testo(x,n).replace(/\s+/g,' ');
// testo di sconosciuti: niente menzioni, rimandi ad altre issue, HTML, immagini o link mascherati
export const innocuo=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/@/g,'@\u200b').replace(/#(?=\d)/g,'#\u200b').replace(/[\\`*_\[\]!|~]/g,'\\$&').replace(/^(\s*)#/gm,'$1\\#');
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');

// la chiave di GitHub è in formato PKCS#1; il Worker legge solo PKCS#8, che è lo stesso contenuto con un'intestazione davanti
function pkcs8(pem){const d=Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s/g,'')),c=>c.charCodeAt(0));if(!/BEGIN RSA/.test(pem))return d;
 const L=n=>n<128?[n]:n<256?[129,n]:[130,n>>8,n&255],testa=[2,1,0,48,13,6,9,42,134,72,134,247,13,1,1,1,5,0,4,...L(d.length)];return Uint8Array.from([48,...L(testa.length+d.length),...testa,...d])}
async function firma(env){const ora=Math.floor(Date.now()/1000),e=new TextEncoder(),j=o=>b64(e.encode(JSON.stringify(o))),t=j({alg:'RS256',typ:'JWT'})+'.'+j({iat:ora-60,exp:ora+540,iss:String(env.APP_ID)});
 const k=await crypto.subtle.importKey('pkcs8',pkcs8(env.GITHUB_KEY),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);return t+'.'+b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',k,e.encode(t)))}
async function gh(via,chiave,corpo){const r=await fetch(API+via,{method:corpo?'POST':'GET',headers:{authorization:'Bearer '+chiave,accept:'application/vnd.github+json','x-github-api-version':'2022-11-28','user-agent':'ecg-study-tool-reports'},body:corpo&&JSON.stringify(corpo)});if(!r.ok)throw Error(`GitHub ${r.status} ${via}`);return r.json()}

export default{async fetch(req,env){
 const da=req.headers.get('origin'),ok=da==='null'||(env.ORIGINI||'').split(',').includes(da); // "null": copia dell'app aperta dal computer
 const rispondi=(stato,o)=>new Response(o?JSON.stringify(o):null,{status:stato,headers:{'content-type':'application/json','cache-control':'no-store',vary:'origin',...(ok?{'access-control-allow-origin':da,'access-control-allow-methods':'POST','access-control-allow-headers':'content-type','access-control-max-age':'86400'}:{})}});
 if(!ok)return rispondi(403,{errore:'origine'});
 if(req.method==='OPTIONS')return rispondi(204);
 if(req.method!=='POST')return rispondi(405,{errore:'metodo'});
 if(!/^application\/json/.test(req.headers.get('content-type')||''))return rispondi(415,{errore:'formato'});
 let d;try{const s=await req.text();if(s.length>12000)return rispondi(413,{errore:'lungo'});d=JSON.parse(s)}catch{return rispondi(400,{errore:'formato'})}
 if(!d||typeof d!=='object')return rispondi(400,{errore:'formato'});
 if(d.sito)return rispondi(200,{}); // campo invisibile: lo riempiono solo i programmi automatici
 const t=testo(d.testo,MAX);if(t.length<3)return rispondi(400,{errore:'vuoto'});
 const ip=req.headers.get('cf-connecting-ip')||'?';
 if(!(await env.SINGOLO.limit({key:ip})).success||!(await env.TUTTI.limit({key:'tutti'})).success)return rispondi(429,{errore:'troppe'});
 try{const jwt=await firma(env),R='/repos/'+env.REPO,inst=await gh(R+'/installation',jwt),{token}=await gh(`/app/installations/${inst.id}/access_tokens`,jwt,{repositories:[env.REPO.split('/')[1]],permissions:{issues:'write'}});
  const ieri=Date.now()-864e5,ultime=await gh(R+'/issues?state=all&sort=created&direction=desc&per_page=100',token);
  if(ultime.filter(i=>i.user?.type==='Bot'&&Date.parse(i.created_at)>ieri).length>=AL_GIORNO)return rispondi(429,{errore:'troppe'});
  const dove=riga(d.dove,120)||'App',prima=riga(t,70),link=typeof d.link==='string'&&d.link.length<600&&/^https:\/\/[^\s()<>\[\]]+$/.test(d.link)&&(env.PAGINE||'').split(',').some(p=>d.link.startsWith(p))?d.link:'';
  const contesto=(Array.isArray(d.contesto)?d.contesto:[]).slice(0,8).map(x=>riga(x,240)).filter(Boolean).map(x=>'- '+innocuo(x));if(link)contesto.push('- Open the app here: '+link);
  const i=await gh(R+'/issues',token,{title:`[${dove}] ${prima}${t.length>prima.length?'…':''}`.replace(/@/g,'@\u200b'),labels:['from the app'],
   body:innocuo(t).split('\n').map(x=>'> '+x).join('\n')+'\n\n**Where**\n'+contesto.join('\n')+'\n\n<sub>Sent anonymously from the app. The text above was written by a reader and has not been checked.</sub>'});
  return rispondi(201,{url:i.html_url})
 }catch(e){console.error(e.message);return rispondi(502,{errore:'github'})}
}};
