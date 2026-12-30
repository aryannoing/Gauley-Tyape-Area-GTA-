// Keeps the game on the phone, so it opens fast and works without internet.
// update.json lists every file with its fingerprint. A kept file is used only if its fingerprint is the current one.
const KEEP='jk-files',BASE=new URL('./',self.location).href;let man=null;
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const key=h=>BASE+'kept/'+h,hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function list(fresh){const c=await caches.open(KEEP);if(fresh){try{const a=new AbortController(),t=setTimeout(()=>a.abort(),2500),r=await fetch(BASE+'update.json?t='+Date.now(),{cache:'no-store',signal:a.signal});if(r.ok){const x=await r.text();man=JSON.parse(x);await c.put(key('list'),new Response(x))}clearTimeout(t)}catch(e){}}
  if(!man){const r=await c.match(key('list'));if(r)man=await r.json()}return man}
async function tidy(){const c=await caches.open(KEEP),ok=new Set([key('list'),...Object.values(man.files).map(f=>key(f[0]))]);for(const q of await c.keys())if(!ok.has(q.url)&&!q.url.includes('/kept/x-'))await c.delete(q)}
const TYPE={js:'text/javascript; charset=utf-8',html:'text/html; charset=utf-8',png:'image/png'};
async function serve(req,p,nav){const m=await list(nav),c=await caches.open(KEEP),f=m&&m.files[p];
  if(!f){const k=key('x-'+encodeURIComponent(p));try{const r=await fetch(req);if(r.ok)await c.put(k,r.clone());return r}catch(e){const r=await c.match(k);if(r)return r;throw e}}
  const k=key(f[0]),hit=await c.match(k);if(hit)return hit;
  const r=await fetch(BASE+encodeURI(p)+'?h='+f[0].slice(0,12));if(!r.ok)return r;const b=await r.arrayBuffer(),h={'content-type':TYPE[p.split('.').pop()]||'application/octet-stream'};
  if(hex(await crypto.subtle.digest('SHA-256',b))===f[0]){try{await c.put(k,new Response(b.slice(0),{headers:h}))}catch(e){}}return new Response(b,{headers:h})}
self.addEventListener('fetch',e=>{const q=e.request,u=q.url;if(q.method!=='GET'||!u.startsWith(BASE))return;const nav=q.mode==='navigate',p=decodeURI(u.slice(BASE.length).split(/[?#]/)[0])||'index.html';if(/^(update\.(json|sig)|sw\.js)$/.test(p))return;e.respondWith(serve(q,p,nav));if(nav)e.waitUntil(new Promise(r=>setTimeout(r,8000)).then(()=>man&&tidy()))});
