// Keeps the PC folder up to date. Only runs when the game is opened as a file; the app and the web page have their own way.
// A page can't write into your folder, so newer files are kept in the browser and used in place of the old ones.
(()=>{
if(location.protocol!=='file:'||!window.JK_BUILD)return;
const B=JK_BUILD,BASE='https://raw.githubusercontent.com/aryannoing/Gauley-Tyape-Area-GTA-/main/',KEY='MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAteKlwtcOW/w1CILi7H8m782rQxp6EiEWwGUne+LgQ0cFI4/4nQdEY7sKiNmTmjci9YBMnQDQjJ0Ac5k0rww1RF40q6GAoTMehB45AVEfQveMPiU83GNyChrnkGS/njx3bdkfReQHUj03THq/86Ztdyo3vOFMjPKa62jrA+i/nsBXJlxhqguUHB1I+XRN4Yb0O6brG6+Rg7I0TD7bKtiP13jAGrUUMB6Td4iFkQtkZAvGZl0jPLIbA4fudZCd4c0iY52Iawrsi6V17zozryjyUG7uo3IBygMA4kK3FQhCBCW1b7mSsoCpDIBO5KB42Kv/jvehtMwA/hwOHYS+oMoPzwIDAQAB';
const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},set=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const db=()=>new Promise((a,b)=>{const q=indexedDB.open('jkup',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>a(q.result);q.onerror=()=>b(q.error)});
const tx=(d,m,f)=>new Promise((a,b)=>{const t=d.transaction('f',m),r=f(t.objectStore('f'));t.oncomplete=()=>a(r&&r.result);t.onerror=t.onabort=()=>b(t.error)});
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),sha=async b=>hex(await crypto.subtle.digest('SHA-256',b)),bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let act=get('jkup'),state='idle',pct=0,want='';const tries=get('jkup_t')||0;
if(act&&act.n<=B.n){set('jkup',null);set('jkup_t',null);act=null}
if(act&&tries>=4){set('jkup_skip',act.n);set('jkup',null);set('jkup_t',null);act=null} // it never reached the menu: go back
window.JKApp={info:()=>[act?act.v:B.v,state,pct,want].join('|'),ok(){set('jkup_t',null)},restart(){location.reload()},
  check(){if(state==='busy'||state==='ready')return;state='busy';pct=0;fetchNew().then(s=>state=s,e=>{console.warn(e);state=e&&e.name==='QuotaExceededError'?'full':'failed'})}};
async function fetchNew(){const u=BASE+'update.',t='?t='+Math.floor(Date.now()/6e4),[a,b]=await Promise.all(['json','sig'].map(async x=>{const r=await fetch(u+x+t);if(!r.ok)throw Error('web');return r.arrayBuffer()}));
  const k=await crypto.subtle.importKey('spki',bin(KEY),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',k,b,a))throw Error('not signed by us');
  const m=JSON.parse(new TextDecoder().decode(a));if(m.n<=Math.max(B.n,act?act.n:0)||m.n===get('jkup_skip'))return'latest';want=m.v;
  const d=await db(),keys=new Set(await tx(d,'readonly',s=>s.getAllKeys())),L=Object.entries(m.files).filter(([p,[h]])=>!(B.files[p]&&B.files[p][0]===h)&&!keys.has(h)),tot=L.reduce((n,x)=>n+x[1][1],0)||1;let done=0;
  for(const[p,[h,n]]of L){const r=await fetch(BASE+encodeURI(p)+'?h='+h.slice(0,8));if(!r.ok)throw Error('web');const f=await r.arrayBuffer();if(await sha(f)!==h)throw Error('bad file '+p);await tx(d,'readwrite',s=>s.put(f,h));done+=n;pct=Math.min(99,Math.round(done/tot*100))}
  const keep=new Set(['man']);for(const q of[m,act&&await tx(d,'readonly',s=>s.get('man'))])if(q)for(const x of Object.values(q.files))keep.add(x[0]);
  await tx(d,'readwrite',s=>{for(const x of keys)if(!keep.has(x))s.delete(x);s.put(m,'man')});set('jkup_t',null);set('jkup',{n:m.n,v:m.v});pct=100;return'ready'}
if(!act)return;
set('jkup_t',tries+1);document.write('<!--'); // the old scripts below are left out; the newer ones are started here
(async()=>{const d=await db(),m=await tx(d,'readonly',s=>s.get('man'));if(!m||m.n!==act.n)throw Error('nothing kept');const url={},raw={};
  await Promise.all(Object.entries(m.files).map(async([p,[h]])=>{if(B.files[p]&&B.files[p][0]===h)return;const f=await tx(d,'readonly',s=>s.get(h));if(!f)throw Error('missing '+p);raw[p]=f;url[p]=URL.createObjectURL(new Blob([f],{type:p.endsWith('.js')?'text/javascript;charset=utf-8':'application/octet-stream'}))}));
  window.JK_SRC=p=>url[p]||p;let list=(document.documentElement.outerHTML.match(/<script src="[^"]+"/g)||[]);
  if(raw['index.html']){const n=new DOMParser().parseFromString(new TextDecoder().decode(raw['index.html']),'text/html');list=[...n.querySelectorAll('script[src]')].map(s=>'<script src="'+s.getAttribute('src')+'"');for(const s of n.querySelectorAll('script'))s.remove();document.head.innerHTML=n.head.innerHTML;document.body.innerHTML=n.body.innerHTML;document.body.className=n.body.className}
  for(const x of list){const p=x.slice(13,-1);if(p==='boot.js'||p==='build.js')continue;const s=document.createElement('script');s.async=false;s.src=JK_SRC(p);document.body.append(s)}
})().catch(e=>{console.warn(e);set('jkup',null);set('jkup_t',null);location.reload()});
})();
