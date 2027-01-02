// Riding with friends. On claude.ai: everyone with the page open. Everywhere else: a lobby with a lobby code.
// One player (the leader) passes positions around. If the leader leaves or loses signal, the next one takes over and the lobby goes on.
{
const N=27,MAXP=12,V=2,okS=s=>Array.isArray(s)&&s.length>=N&&s.length<64&&s.every(v=>typeof v==='number'&&isFinite(v)),clean=(n,m=14)=>String(n||'').replace(/[\u0000-\u001f<>\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim().slice(0,m),nm=n=>clean(n)||'Rider';
const L='ABCDEFGHJKMNPQRSTUVWXYZ',rnd=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join(''),code=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>L[x%L.length]).join('');
const now=()=>performance.now(),nap=ms=>new Promise(r=>setTimeout(r,ms)),ID=/^[\w-]{6,64}$/;
// digits kept for each number, so a position is small
const DG=[2,2,2,3,2,2,1,2,0,1,0,0,0,2,1,1,2,2,2,2,1,0,0,0,2,3,0,2,2,0,3],slim=s=>s.map((v,i)=>{const p=10**(DG[i]??2);return Math.round(v*p)/p});
const hubId=(c,e)=>'jktm1-'+c+(e>1?'-'+e:''),topic=c=>'jktm1/'+c+'/';
class Net{
  constructor(){this.peers=new Map();this.members=new Map();this.state='off';this.kind=null;this.code='';this.name='Rider';this.me='m'+rnd(6);this.t=0;this.e=0;this.change=()=>{};this.say=()=>{};this.on=()=>{};this.near=()=>true;this.where='menu';this.seen=new Map();this.banned=new Set();this.go=0}
  set(s){this.state=s;this.change()}
  // your place in the group, so nobody starts inside somebody else
  get slot(){return this.state!=='on'?0:this.kind==='web'?(this.peers.size?1+Math.floor(Math.random()*4):0):this.hub_?0:Math.max(0,(this.ordr||[]).indexOf(this.me))}
  get lead(){return!!this.hub_}
  get leader(){return this.hub_?this.me:this.boss||''}
  /* ---------- who rides: what the game draws ---------- */
  // every position carries the moment it was sent. The quickest packets show how far the two clocks are apart, so a late packet is put where it belongs
  time(p,s){const q=s[30],t=now()/1000;if(!(q>0)){p.off=null;p.yr=0;return}if(p.q!=null&&q<p.q&&p.q-q<30)return;const d=t-q;p.off=p.off==null||Math.abs(d-p.off)>20?d:Math.min(d,p.off+.0006);const g=p.q==null?0:q-p.q;if(g>.02&&g<1.2&&p.s){const a=s[3]-p.s[3],y=Math.atan2(Math.sin(a),Math.cos(a))/g;p.yr=(p.yr||0)+(Math.max(-1.6,Math.min(1.6,y))-(p.yr||0))*.45;const v=(s[6]-p.s[6])/g;p.ac=(p.ac||0)+(Math.max(-12,Math.min(9,v))-(p.ac||0))*.35}else if(g>=1.2)p.yr=p.ac=0;p.q=q}
  // seconds since the friend really was there
  age(p){if(p.off==null||p.q==null)return Math.min(.45,(now()-p.at)/1000);const m=this.members.get(p.id),way=Math.min(.35,((m&&m.ping||0)+(this.ping||0))/2000);return Math.max(0,Math.min(.9,now()/1000-p.off-p.q+way))}
  got(id,name,s){if(!okS(s))return;let p=this.peers.get(id);if(p&&s[30]>0&&p.q!=null&&s[30]<=p.q&&p.q-s[30]<30)return;if(!p){if(this.peers.size>=MAXP-1)return;this.peers.set(id,p={id,name:nm(name),s,at:now(),gap:80});if(this.kind==='web')this.say(p.name+' joined');this.change()}else{const t=now(),d=t-p.at;if(d<1200)p.gap+=(d-p.gap)*.12}const n=nm(name);if(name&&n!==p.name){p.name=n;p.tag=null;this.change()}this.time(p,s);p.s=s;p.at=now()}
  drop(id,quiet){const p=this.peers.get(id);if(!p)return;this.peers.delete(id);if(!quiet&&this.kind==='web')this.say(p.name+' left');this.change()}
  /* ---------- claude.ai page ---------- */
  async web(){if(!window.claude||!window.claude.use)return false;this.kind='web';this.set('wait');let r=null;try{r=await window.claude.use('room')}catch(e){}if(!r){this.set('none');return true}this.room=r;try{const last=new Map();r.onPeers(ch=>{const seen=new Set();for(const p of(ch&&ch.peers)||[]){if(p.sameTab||p.kind==='agent')continue;const d=p.presence;if(!d||!d.s)continue;seen.add(p.peer);if(last.get(p.peer)!==d){last.set(p.peer,d);this.got(p.peer,d.n,d.s);const q=this.peers.get(p.peer);if(q){q.by=p.by;q.b=d.b&&typeof d.b==='object'?d.b:null}}}for(const id of[...this.peers.keys()])if(!seen.has(id)){last.delete(id);this.drop(id)}},()=>{for(const id of[...this.peers.keys()])this.drop(id);this.set('none')});this.set('on')}catch(e){this.set('none')}return true}
  /* ---------- connections ---------- */
  async lib(){if(window.Peer)return;await new Promise((a,b)=>{const s=document.createElement('script');s.src=(window.JK_SRC||(p=>p))('peerjs.js');s.onload=a;s.onerror=b;document.head.append(s)})}
  open(id,ms=12000){return new Promise((ok,no)=>{const o=window.JK_PEER||{},p=id?new Peer(id,o):new Peer(o),t=setTimeout(()=>{p.destroy();no(new Error('slow'))},ms);let up=false;p.on('open',()=>{clearTimeout(t);up=true;p.wait=800;ok(p)});p.on('disconnected',()=>{if(p.destroyed||!up)return;setTimeout(()=>{try{!p.destroyed&&p.disconnected&&p.reconnect()}catch(e){}},p.wait=Math.min(15000,(p.wait||800)*1.7))});p.on('error',e=>{if(!up){clearTimeout(t);p.destroy();no(e)}else if(e.type==='unavailable-id'&&p===this.hub)this.lost()})})}
  // the line for voice and for calling out. It stays the same when the leader changes, so voice goes on
  async line(){if(this.peer&&!this.peer.destroyed)return this.peer;await this.lib();const g=this.go,p=await this.open();if(g!==this.go&&!this.code){p.destroy();throw new Error('left')}p.on('call',q=>this.call&&this.call(q));return this.peer=p}
  /* ---------- starting, joining, leaving ---------- */
  async host(c,e=1){c||this.leave();const g=this.go=c?this.go:this.go+1;this.kind='code';if(!c){this.pub=!!this.open_;this.set('wait')}let hub=null,cc=c;
    try{this.line().then(()=>this.hub_&&this.roster(),()=>{});await this.lib();for(let i=0;i<(c?1:3)&&!hub;i++){cc=c||code();try{hub=await this.open(hubId(cc,e),c?6000:12000)}catch(x){if(x.type==='unavailable-id'&&c)return false;if(x.type!=='unavailable-id')throw x}}}catch(x){console.warn('meeting point',x&&x.type||x)}
    if(g!==this.go){hub&&hub.destroy();return false}cc=cc||code();
    for(const r of this.relays||[])r.close();this.via=null;const T=topic(cc);this.relays=JK.RELAYS.map(u=>new JK.Relay(u,T+'c/+',(t,d,r)=>{if(g!==this.go||!this.hub_)return;const id=t.slice(T.length+2);if(ID.test(id))this.fromGuest({far:id,r},d)}));
    if(!hub){try{await Promise.race([Promise.any(this.relays.map(r=>r.ready())),nap(9000).then(()=>{throw new Error('slow')})])}catch(x){if(g===this.go&&!c)this.fail(x);return false}if(g!==this.go)return false}
    this.code=cc;this.e=e;this.hub=hub;this.hub_=true;this.boss='';this.ord=this.ord||0;this.lone=now();
    for(const m of this.members.values()){m.link=null;m.at=now()}
    if(hub){hub.on('connection',k=>{const ln={k};k.on('data',d=>{if(g===this.go&&this.hub_)this.fromGuest(ln,d)});const bye=()=>{const m=ln.pid&&this.members.get(ln.pid);if(m&&m.link===ln){m.link=null;m.at=Math.min(m.at,now()-9000)}};k.on('close',bye);k.on('error',bye)});hub.on('call',q=>this.call&&this.call(q))}
    this.err='';this.clock();this.keep();this.set('on');this.roster();return true}
  async join(c){c=String(c||'').toUpperCase().replace(/[^A-Z]/g,'');if(c.length!==5){this.err='A lobby code has 5 letters.';this.change();return false}this.leave();this.kind='code';this.code='';const g=++this.go;this.set('wait');
    try{await this.dial(c,1,g,15000);return true}catch(x){if(g===this.go)this.fail(x);return false}}
  // back into the last party: join it, or open it again under the same code
  async rejoin(c){if(await this.join(c))return true;if(!/No lobby/.test(this.err||''))return false;this.err='';this.pub=!!this.open_;const g=++this.go;this.kind='code';this.set('wait');for(let e=1;e<4;e++){if(g!==this.go)return false;if(await this.host(c,e))return true}if(g===this.go)this.fail(new Error('slow'));return false}
  // finds whoever leads the lobby now. After a handover the meeting point has a number, so the newest wins
  dial(c,from,g,ms){return new Promise(async(ok,no)=>{let done=false,best=null,bad=0,asked=0,direct=false,timer=0;const T=topic(c),rid=this.rid='r'+rnd(8),K=[],R=[];
      const end=(f,x)=>{if(done)return;done=true;clearTimeout(timer);clearTimeout(hard);clearInterval(hey);for(const q of K)if(!best||q.k!==best.k)try{q.k.close()}catch(e){}for(const r of R)if(!best||r!==best.r){r.put(T+'c/'+rid,{bye:1});r.close()}f(x)};
      const hard=setTimeout(()=>end(no,Object.assign(new Error('slow'),{type:bad&&bad>=asked?'peer-unavailable':'slow'})),ms);
      const hello=d=>({v:V,p:this.me,n:this.name,st:this.where,pi:this.peer&&this.peer.id||'',hi:1});
      const take=()=>{if(done||g!==this.go){end(no,new Error('left'));return}const b=best;this.take(c,b,g);end(ok)};
      const word=(d,w)=>{if(done||g!==this.go||!d||typeof d!=='object')return;if(d.full||d.kick===this.me){best=null;end(no,Object.assign(new Error('no'),{type:d.full?'full':'kicked'}));return}if(d.to&&d.to!==rid&&d.to!==this.me)return;const old=!d.v;if(!old&&!d.r)return;const e=old?w.e||1:d.e||1;if(!best||e>best.e||e===best.e&&w.k&&!best.k){best={...w,e,old,first:d};clearTimeout(timer);timer=setTimeout(take,w.k?350:1400)}};
      const hey=setInterval(()=>{if(g!==this.go){end(no,new Error('left'));return}for(const q of K)if(q.k.open)q.k.send(hello());for(const r of R)if(r.up)r.put(T+'c/'+rid,hello())},900);
      for(const u of JK.RELAYS){const r=new JK.Relay(u,T+'h',(t,d)=>{if(done){if(this.via===r)this.fromHost(d,g);return}word(d,{r})});R.push(r);r.ready().then(()=>!done&&r.put(T+'c/'+rid,hello()))}
      try{const p=await this.line();if(done||g!==this.go)return;direct=true;const miss=x=>{if(x.type==='peer-unavailable'&&String(x.message).includes('jktm1-'+c)){bad++;if(bad>=asked&&!best)setTimeout(()=>{if(!best)end(no,Object.assign(new Error('gone'),{type:'peer-unavailable'}))},ms>8000?4500:1200)}};p.on('error',miss);
        for(let e=from;e<from+4;e++){const k=p.connect(hubId(c,e),{reliable:false,serialization:'json'});if(!k)continue;asked++;K.push({k,e});k.on('open',()=>{if(!done)k.send(hello())});k.on('data',d=>{if(done){if(this.up===k)this.fromHost(d,g);return}word(d,{k,e})});k.on('close',()=>{if(this.up===k&&g===this.go)this.lost()})}
      }catch(x){if(!direct&&x.message==='left')end(no,x)}})}
  take(c,b,g){this.code=c;this.e=b.e;this.up=b.k||null;this.via=b.k?null:b.r;this.relays=b.r&&!b.k?[b.r]:null;this.hub_=false;this.old=b.old;this.heard=now();this.err='';this.boss='';this.clock();this.keep();this.set('on');this.fromHost(b.first,g)}
  keep(){try{localStorage.setItem('jkroom',JSON.stringify({c:this.code,t:Date.now()}))}catch(e){}}
  get last(){try{const q=JSON.parse(localStorage.getItem('jkroom')||'null');return q&&/^[A-Z]{5}$/.test(q.c)&&Date.now()-q.t<3*3600e3?q.c:''}catch(e){return''}}
  fail(x){const t=x&&x.type;this.stop();this.err=t==='peer-unavailable'?'No lobby with that code. Check the letters, and that your friends still have the game open.':t==='full'?'That lobby is full. It holds '+MAXP+' riders.':t==='kicked'?'The leader removed you from this lobby.':navigator.onLine===false?'You are offline. Connect to the internet first.':'Could not connect. Check your internet and try again.';this.change()}
  // puts everything down without a word
  stop(){this.go++;clearInterval(this.tm);this.tm=0;clearInterval(this.pm);this.pm=0;for(const r of this.relays||[])r.close();this.relays=null;this.via=null;const a=this.hub,b=this.peer;this.hub=this.peer=null;this.hub_=false;this.up=null;setTimeout(()=>{for(const p of[a,b])try{p&&p.destroy()}catch(e){}},260);this.code='';this.boss='';this.ord=0;this.busy=false;this.members.clear();for(const id of[...this.peers.keys()])this.peers.delete(id);this.set('off')}
  leave(forget=true){if(this.kind==='web')return;if(this.state==='on'&&this.code){if(this.hub_){const n=this.heirs()[0];this.toAll({v:V,e:this.e,end:1,next:n||''},true);this.toAll({end:1},false,true)}else this.toHost({v:V,p:this.me,bye:1})}if(forget&&this.code)try{localStorage.removeItem('jkroom')}catch(e){}this.stop();this.banned.clear();this.err=''}
  // who takes over, in order
  heirs(){return[...this.members.values()].filter(m=>m.v>=2&&m.st!=='away'&&m.id!==this.boss).sort((a,b)=>a.o-b.o).map(m=>m.id)}
  /* ---------- the leader goes: carry on without them ---------- */
  async lost(next){if(this.state!=='on'||this.busy||this.kind!=='code')return;if(this.hub_&&!this.members.size){return}this.busy=true;const c=this.code,g=this.go,was=this.e,lead=this.hub_,all=this.heirs().filter(i=>i!==this.me),t0=now();const mine=lead?99:this.rank(next);
    if(lead){const h=this.hub;this.hub=null;this.hub_=false;try{h&&h.destroy()}catch(e){}}this.up=null;for(const r of this.relays||[])r.close();this.relays=null;this.via=null;const gone=this.boss;if(next!=null&&gone){this.members.delete(gone);this.drop(gone,true)}this.set('again');
    // a leader who said goodbye needs no waiting; one who went quiet gets a few seconds to come back
    let turn=next!=null?300+mine*6000:5500+mine*5000,E=was+1;if(next&&next===this.me)turn=200;if(next!=null)await nap(next===this.me?220:900);
    while(g===this.go&&now()-t0<50000){const left=turn-(now()-t0);if(left<=0){const did=await this.host(c,E);if(did){this.busy=false;if(gone&&next==null){this.members.delete(gone);this.drop(gone,true)}this.say('You lead the lobby now');this.change();return}E++;turn=now()-t0+6500}
      if(g!==this.go)return;try{await this.dial(c,next!=null?was+1:was,g,3300);this.busy=false;this.say('Back in the lobby');return}catch(x){if(g!==this.go)return;if(x.type==='full'||x.type==='kicked'){this.fail(x);return}}await nap(300)}
    if(g===this.go){this.fail(new Error('slow'));this.err='Lost the lobby. You can rejoin from the Friends screen.';this.change()}}
  rank(next){const o=this.ordr||[],L=o.filter(i=>i!==this.boss&&i!==next),k=L.indexOf(this.me);return next===this.me?0:(next?1:0)+Math.max(0,k<0?L.length:k)}
  /* ---------- leader's side ---------- */
  fromGuest(ln,d){if(!d||typeof d!=='object')return;if(!ln.k){const L=this.fars||(this.fars=new Map());let q=L.get(ln.far);if(!q){if(!d.hi&&!d.p)return;if(L.size>60)L.clear();L.set(ln.far,q=ln)}q.r=ln.r;ln=q}
    const old=!d.v;let id=ln.pid;if(!id){id=old?(ln.k?ln.k.peer:ln.far):String(d.p||'');if(!ID.test(id)||id===this.me||d.bye)return;if(this.banned.has(id)){this.back(ln,{v:V,e:this.e,kick:id,to:id});return}let m=this.members.get(id);if(!m){if(!old&&!d.n){this.back(ln,this.sheet());return}if(this.members.size>=MAXP-1){this.back(ln,{v:V,e:this.e,full:1,to:ln.far||id});return}this.members.set(id,m={id,name:nm(d.n),v:old?1:2,st:old?'ride':'menu',o:++this.ord,at:now(),peer:'',ping:0,sent:new Map()});this.say(m.name+' joined the lobby');this.on('join',m);this.change()}
      if(m.link&&m.link!==ln&&m.link.k&&m.link.k.open&&!ln.k)return;if(m.link&&m.link!==ln&&m.link.k)try{const q=m.link;q.pid='';q.k.close()}catch(e){}m.link=ln;m.sent=new Map();ln.pid=id;this.roster()}
    const m=this.members.get(id);if(!m){ln.pid='';return}if(m.link!==ln){if(d.bye)return;if(m.link&&m.link.k&&m.link.k.open&&!ln.k)return;m.link=ln}m.at=now();
    if(d.bye){if(m.link===ln)this.gone(id);return}
    if(d.n){const n=nm(d.n);if(n!==m.name){m.name=n;const p=this.peers.get(id);if(p){p.name=n;p.tag=null}this.change()}}
    if(!old){if(d.pi!=null&&d.pi!==m.peer){m.peer=ID.test(d.pi)?d.pi:'';this.change()}if(['menu','ride','away'].includes(d.st)&&d.st!==m.st){m.st=d.st;this.change()}if(typeof d.mic==='number')m.mic=d.mic;if(typeof d.q==='number'){const q=now()-d.q;if(q>=0&&q<5000)m.ping=Math.round(m.ping?m.ping+(q-m.ping)*.4:q)}if(d.hi)this.back(ln,this.sheet());if(d.c)this.pass(d.c,id);if(Array.isArray(d.tr)&&d.tr.length<=24&&now()-(m.trt||0)>140){m.trt=now();this.roadTo(id,d.tr)}}
    if(d.s&&okS(d.s)){if(old&&m.st!=='ride')m.st='ride';if(m.st!=='menu'){this.got(id,m.name,d.s);m.sq=(m.sq||0)+1}}if(m.st==='menu')this.drop(id,true);
    if(now()-(this.pl||0)>70)this.pump()}
  back(ln,d){try{if(ln.k){if(ln.k.open)ln.k.send(d)}else ln.r.put(topic(this.code)+'h',d)}catch(e){}}
  gone(id){const m=this.members.get(id);if(!m)return;this.members.delete(id);if(m.link){m.link.pid='';if(m.link.far&&this.fars)this.fars.delete(m.link.far);else if(m.link.k){const k=m.link.k;setTimeout(()=>{try{k.close()}catch(e){}},300)}}this.drop(id,true);this.say(m.name+' left the lobby');this.on('leave',m);for(const q of this.members.values())if(q.v<2)this.back(q.link||{k:0,r:{put(){}}},{i:id,bye:1});if(!this.members.size)this.lone=now();this.roster();this.change()}
  kick(id){if(!this.hub_)return;const m=this.members.get(id);if(!m)return;this.banned.add(id);if(m.link){this.back(m.link,{v:V,e:this.e,kick:id});this.back(m.link,{v:V,e:this.e,kick:id})}this.gone(id)}
  sheet(){return{v:V,e:this.e,l:this.me,u:this.pub?1:0,t:Math.round(now()),r:[[this.me,this.name,this.where,this.peer&&this.peer.id||'',0,0,this.mic||0],...[...this.members.values()].sort((a,b)=>a.o-b.o).map(m=>[m.id,m.name,m.st,m.peer||'',m.ping,m.o,m.mic||0])]}}
  roster(){if(this.hub_&&this.state==='on')this.toAll(this.sheet())}
  toAll(d,twice,oldOnly){const R=new Set();for(const m of this.members.values()){const l=m.link;if(!l||(m.v<2)!==!!oldOnly)continue;if(l.k){this.back(l,d);if(twice)this.back(l,d)}else if(l.r)R.add(l.r)}for(const r of R){r.put(topic(this.code)+'h',d)}}
  // positions, in one bundle for each rider. Riders far away are sent less often
  pump(){const t=now();if(!this.hub_||this.state!=='on')return;const n=this.members.size,every=n>8?95:n>5?75:60;if(t-(this.pl||0)<every)return;this.pl=t;this.pn=(this.pn||0)+1;const S=[];if(this.mine&&this.where!=='menu')S.push([this.me,this.mine,this.mq||0,this.name]);for(const m of this.members.values()){const p=this.peers.get(m.id);if(p&&m.st!=='menu')S.push([m.id,m.v<2?(p.sl||0)===p.s?p.ss:(p.sl=p.s,p.ss=slim(p.s)):p.s,m.sq||0,m.name])}const R=new Set();
    for(const m of this.members.values()){const l=m.link;if(!l)continue;if(!l.k){R.add(l.r);continue}if(!l.k.open||l.k.dataChannel&&l.k.dataChannel.bufferedAmount>24000)continue;const at=this.peers.get(m.id),b=[];for(const[id,s,q,nn]of S){if(id===m.id||m.sent.get(id)===q)continue;if(at&&this.pn%8&&!this.near(at.s,s))continue;m.sent.set(id,q);if(m.v<2)this.back(l,id===this.me?{n:nn,s}:{i:id,n:nn,s});else b.push([id,s])}if(b.length)this.back(l,{v:V,e:this.e,b})}
    if(R.size&&t-(this.rl||0)>170){this.rl=t;const b=S.map(q=>[q[0],q[1]]);if(b.length)for(const r of R)r.put(topic(this.code)+'h',{v:V,e:this.e,b})}}
  /* ---------- everyone else's side ---------- */
  toHost(d){try{if(this.up){if(this.up.open&&(!this.up.dataChannel||this.up.dataChannel.bufferedAmount<20000))this.up.send(d)}else if(this.via)this.via.put(topic(this.code)+'c/'+this.rid,d)}catch(e){}}
  fromHost(d,g){if(g!==this.go||!d||typeof d!=='object'||this.hub_)return;if(d.v&&(d.e||1)<this.e)return;if(d.to&&d.to!==this.me&&d.to!==this.rid)return;this.heard=now();
    if(!d.v){if(d.end){this.lost('');return}const id=d.i||'host';if(this.peer&&id===this.peer.id)return;if(!this.members.has(id)&&!d.bye)this.members.set(id,{id,name:nm(d.n),v:1,st:'ride',o:id==='host'?0:9,at:now(),peer:id==='host'?hubId(this.code,1):id,ping:0});if(id==='host')this.boss='host';if(d.bye){this.members.delete(id);this.drop(id,true)}else if(d.s)this.got(id,d.n,d.s);this.change();return}
    if(d.kick===this.me){const x={type:'kicked'};try{localStorage.removeItem('jkroom')}catch(e){}this.fail(x);this.on('kicked');return}
    if(d.end){this.lost(typeof d.next==='string'?d.next:'');return}
    if(d.r)this.list(d);
    if(d.b&&Array.isArray(d.b))for(const q of d.b){if(!Array.isArray(q)||q[0]===this.me||!ID.test(q[0]))continue;const m=this.members.get(q[0]);if(m&&m.st!=='menu')this.got(q[0],m.name,q[1])}
    if(d.c)this.hear(d.c);if(Array.isArray(d.tr)&&Array.isArray(d.tr[1])&&this.members.has(d.tr[0])&&this.onRoad)this.onRoad(d.tr[0],d.tr[1])}
  list(d){if(!Array.isArray(d.r)||d.r.length>MAXP)return;if(typeof d.t==='number')this.toHost({v:V,p:this.me,q:d.t});const was=this.members,first=!this.boss,M=new Map();let mine=false;this.boss=String(d.l||'');this.ordr=[];let diff=first||this.pub!==(d.u===1);this.pub=d.u===1;for(const q of d.r){if(!Array.isArray(q)||!ID.test(q[0]))continue;this.ordr.push(q[0]);if(q[0]===this.me){this.ping=q[4]|0;mine=true;continue}const o=was.get(q[0]),m={id:q[0],name:nm(q[1]),st:['menu','ride','away'].includes(q[2])?q[2]:'ride',peer:ID.test(q[3]||'')?q[3]:'',ping:q[4]|0,o:q[5]|0,mic:q[6]|0,v:2,at:now(),sent:new Map()};M.set(m.id,m);if(!o){diff=true;if(!first){this.say(m.name+' joined the lobby');this.on('join',m)}}else if(o.name!==m.name||o.st!==m.st||o.peer!==m.peer||o.mic!==m.mic||Math.abs(o.ping-m.ping)>25)diff=true;const p=this.peers.get(m.id);if(p&&p.name!==m.name){p.name=m.name;p.tag=null}if(p&&m.st==='menu')this.drop(m.id,true)}
    for(const[id,o]of was)if(!M.has(id)){diff=true;this.drop(id,true);if(!first){this.say(o.name+' left the lobby');this.on('leave',o)}}if(!mine)this.toHost({v:V,p:this.me,n:this.name,st:this.where,pi:this.peer&&this.peer.id||'',hi:1});this.ord=Math.max(0,...[...M.values()].map(m=>m.o));this.members=M;if(diff)this.change()}
  // the traffic around a group comes from one rider in it; the others draw the same cars
  road(L){if(this.state!=='on'||this.kind!=='code'||!L)return;if(this.hub_)this.roadTo(this.me,L);else if(!this.old&&this.up)this.toHost({v:V,p:this.me,tr:L})}
  roadTo(from,L){const a=from===this.me?this.mine:(this.peers.get(from)||{}).s;if(!a)return;for(const m of this.members.values()){if(m.id===from||m.v<2||!m.link||!m.link.k)continue;const p=this.peers.get(m.id);if(!p||!this.near(a,p.s))continue;const k=m.link.k;if(k.dataChannel&&k.dataChannel.bufferedAmount>16000)continue;this.back(m.link,{v:V,e:this.e,tr:[from,L]})}if(from!==this.me&&this.mine&&this.near(a,this.mine)&&this.onRoad)this.onRoad(from,L)}
  /* ---------- messages: sent three times, shown once ---------- */
  cast(k,x){if(this.state!=='on'||this.kind!=='code')return false;const c={i:rnd(4),k,x,p:this.me,n:this.name};this.seen.set(c.i,now());const f=()=>{if(this.state!=='on')return;this.hub_?this.toAll({v:V,e:this.e,c}):this.toHost({v:V,p:this.me,c})};f();setTimeout(f,260);setTimeout(f,800);return true}
  pass(c,from){if(!c||typeof c!=='object'||typeof c.i!=='string'||c.i.length>16||this.seen.has(c.i))return;const m=this.members.get(from),t=now();if(!m)return;m.talk=(m.talk||[]).filter(q=>t-q<6000);if(m.talk.length>=6)return;m.talk.push(t);const q={i:c.i,k:clean(c.k,10),x:c.x,p:from,n:m.name};if(JSON.stringify(q).length>600)return;const f=()=>this.hub_&&this.toAll({v:V,e:this.e,c:q});f();setTimeout(f,260);setTimeout(f,800);this.hear(q)}
  hear(c){if(!c||typeof c.i!=='string'||this.seen.has(c.i)||c.p===this.me)return;this.seen.set(c.i,now());if(this.seen.size>200)for(const[k,t]of this.seen)if(now()-t>20000)this.seen.delete(k);const m=this.members.get(c.p);if(m)this.on(clean(c.k,10),m,c.x)}
  /* ---------- once a second, also in the menu and when the game is in the background ---------- */
  clock(){clearInterval(this.tm);clearInterval(this.pm);this.pm=setInterval(()=>this.pump(),33);this.tm=setInterval(()=>this.beat(),1000)}
  beat(){if(this.state!=='on'||this.kind!=='code')return;const t=now(),st=document.hidden?'away':this.game||'menu';if(this.where!==st){this.where=st;if(st==='menu')this.mine=null;this.change()}if((this.kp=(this.kp||0)+1)%30===0)this.keep();
    // the whole game was asleep (phone in the pocket): nobody is to blame for the silence
    const slept=this.bt&&t-this.bt>5000;this.bt=t;if(slept){for(const m of this.members.values())m.at=t;this.heard=t-2500;if(this.hub_){this.lone=t;this.look()}}
    if(this.hub_){for(const m of[...this.members.values()])if(t-m.at>(m.st==='away'?45000:15000))this.gone(m.id);this.roster();if(!this.members.size&&t-this.lone>9000){this.lone=t;this.look()}}
    else{this.toHost({v:V,p:this.me,n:this.name,st:this.where,pi:this.peer&&this.peer.id||'',mic:this.mic||0});if(this.old)return;if(t-this.heard>6000)this.lost()}}
  // a leader with nobody around looks whether the lobby went on under someone else
  async look(){if(this.looking||!this.hub_||!this.hub)return;this.looking=true;const g=this.go;try{const p=await this.line(),f=await new Promise(r=>{let ok=0;const K=[];for(let e=1;e<6;e++)if(e!==this.e){const k=p.connect(hubId(this.code,e),{reliable:false,serialization:'json'});if(!k)continue;K.push(k);k.on('open',()=>k.send({v:V,p:this.me+'x',ask:1}));k.on('data',d=>{if(d&&d.v&&d.n2!=null&&(d.n2>0||d.e>this.e))ok=Math.max(ok,d.e)})}setTimeout(()=>{for(const k of K)try{k.close()}catch(e){}r(ok)},3200)});if(f&&g===this.go&&this.hub_&&!this.members.size){const h=this.hub,c=this.code;this.hub=null;this.hub_=false;try{h.destroy()}catch(e){}for(const r of this.relays||[])r.close();this.relays=null;this.busy=true;this.set('again');try{await this.dial(c,f,g,9000)}catch(x){if(g===this.go){let did=false;for(let e=f+1;e<f+4&&!did&&g===this.go;e++)did=await this.host(c,e)}}this.busy=false}}catch(e){}this.looking=false}
  rest(){this.game='menu';this.mine=null;this.beat();if(this.room)try{const q=this.room.presence({s:null});q&&q.catch&&q.catch(()=>{})}catch(e){}}
  // the game gives its position here on every picture while you ride
  send(s,dt){this.game='ride';if(this.where==='menu'&&!document.hidden){this.where='ride';this.beat()}this.t+=dt;if(this.state!=='on'||this.t<(this.kind==='web'?.066:.062))return;this.t=0;
    if(this.room){s=s.map(v=>Math.round(v*1000)/1000);try{const q=this.room.presence({n:this.name,s,b:this.bests?this.bests():{}});q&&q.catch&&q.catch(()=>{})}catch(e){}return}
    this.mine=slim(s);this.mq=(this.mq||0)+1;if(this.hub_)this.pump();else{this.alt=!this.alt;if(this.up||this.alt)this.toHost(this.old?{n:this.name,s:this.mine}:{v:V,p:this.me,s:this.mine})}}
}
{const f=Net.prototype.fromGuest;Net.prototype.fromGuest=function(ln,d){if(d&&d.ask&&ln.k){this.back(ln,{v:V,e:this.e,n2:this.members.size});return}f.call(this,ln,d)}}
JK.Net=Net;JK.netSize=N;JK.maxParty=MAXP;
}
