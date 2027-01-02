// The list of open lobbies. The leader of an open lobby says every few seconds: name, how many riders, where. Invite-only lobbies say nothing.
JK.initLobbies=H=>{
const{net}=H,T='jktm1/lobby/',BEAT=9000,GONE=27000,MAX=150,C=/^[A-Z]{5}$/,seen=new Map(),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},now=()=>performance.now(),clean=n=>String(typeof n==='string'?n:'').replace(/[\u0000-\u001f<>\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim().slice(0,14)||'Rider',claude=!!window.claude;
const css=el('style');css.textContent=`#nidle{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:0 44px;align-items:start}#nidle[hidden]{display:none}#nidle h3{margin:0 0 8px;font-size:18px}#lobs{display:grid;gap:6px;max-height:min(380px,52vh);overflow:auto;touch-action:pan-y}#lobs .lb{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:center;background:rgba(255,255,255,.07);border-radius:3px;padding:9px 9px 9px 13px}#lobs b{display:block;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#lobs span{display:block;color:#c4c4c4;font-size:14px;line-height:1.3}#lobs button{min-height:44px;min-width:76px;padding:0 16px;border-radius:3px;background:#f0f0f0;color:#000;font-weight:700;font-size:15px}#lobs button:disabled{background:rgba(255,255,255,.12);color:#b5b5b5}#lobs p{margin:0;color:#c4c4c4;font-size:16px;line-height:1.4}.lbs .seg{margin:6px 0}@media(max-width:640px){#nidle{grid-template-columns:1fr;gap:20px}}`;document.head.append(css);
const idle=document.getElementById('nidle'),left=el('div'),right=el('div'),box=el('div');left.append(...idle.childNodes);box.id='lobs';right.append(el('h3',null,'Open lobbies'),box);idle.append(left,right);
let R=null,told='',many=0,last=-1e9,soon=0,key='';
const mine=()=>net.state==='on'&&net.kind==='code'&&net.hub_&&net.pub?net.code:'';
const want=()=>!claude&&navigator.onLine!==false&&(!!mine()||!document.hidden&&(H.mode()==='menu'||!H.shut())&&!(net.state==='on'&&net.kind==='code'));
const up=()=>!!R&&R.some(r=>r.up),put=(t,d)=>{if(R)for(const r of R)r.put(T+t,d)};
const tell=()=>{const c=mine();if(!c)return;last=now();told=c;many=net.members.size;put(c,{n:net.name,c:many+1,S:H.mode()==='ride'?Math.round(H.S()):-1,e:net.e})};
const got=(t,d)=>{const q=t.slice(T.length);if(q==='ask'){if(mine()&&!soon&&now()-last>1200)soon=setTimeout(()=>{soon=0;tell()},100+Math.random()*700);return}if(!C.test(q)||q===net.code)return;if(d.bye){if(seen.delete(q))draw();return}const o=seen.get(q),e=+d.e||1;if(o&&e<o.e)return;if(!o&&seen.size>=MAX)return;seen.set(q,{e,at:now(),n:clean(d.n),c:Math.max(1,Math.min(JK.maxParty,Math.round(+d.c)||1)),S:typeof d.S==='number'&&H.ok(d.S)?d.S:-1});draw()};
const open=()=>{if(R)return;R=JK.RELAYS.map(u=>{const r=new JK.Relay(u,T+'+',got);r.ready().then(()=>{if(R&&R.includes(r)){r.put(T+'ask',{a:1});tell();draw()}});return r})};
const shut=()=>{if(!R)return;const q=R;R=null;for(const r of q)r.close();seen.clear();draw()};
// called whenever the party changes
const sync=()=>{const c=mine();if(told&&told!==c){if(!many||net.code===told&&net.hub_)put(told,{bye:1});told=''}if(want())open();else shut();if(c&&(told!==c||many!==net.members.size))tell()};
const list=()=>{const t=now();for(const[c,o]of seen)if(t-o.at>GONE)seen.delete(c);return[...seen].filter(([c])=>c!==net.code).sort((a,b)=>(a[1].c>=JK.maxParty)-(b[1].c>=JK.maxParty)||b[1].c-a[1].c||(a[0]<b[0]?-1:1))};
const draw=()=>{const L=list(),state=claude?'web':navigator.onLine===false?'off':!up()?'wait':'on',k=state+JSON.stringify(L.map(([c,o])=>[c,o.n,o.c,o.S<0?'':H.place(o.S)]));if(k===key)return;key=k;const top=box.scrollTop,f=document.activeElement&&document.activeElement.dataset.c;box.textContent='';
  if(!L.length)box.append(el('p',null,state==='off'?'You are offline.':state==='wait'?'Looking for lobbies':'No open lobbies right now. Start one and others can join you.'));
  for(const[c,o]of L){const d=el('div','lb'),t=el('div'),full=o.c>=JK.maxParty,b=el('button',null,full?'Full':'Join');t.append(el('b',null,o.n+"'s lobby"),el('span',null,o.c+' of '+JK.maxParty+' riders, '+(o.S<0?'in the menu':'near '+H.place(o.S))));b.disabled=full;b.dataset.c=c;b.setAttribute('aria-label',(full?'Full: ':'Join ')+o.n+"'s lobby");b.onclick=async()=>{if(!await net.join(c)&&/No lobby/.test(net.err||'')){seen.delete(c);draw()}};d.append(t,b);box.append(d);if(f===c)b.focus()}
  box.scrollTop=top;H.count(L.length)};
setInterval(()=>{sync();if(mine()&&now()-last>BEAT)tell();draw()},1000);
document.addEventListener('visibilitychange',sync);addEventListener('online',sync);addEventListener('offline',sync);
draw();sync();
return{sync,seen,get n(){return list().length}}};
