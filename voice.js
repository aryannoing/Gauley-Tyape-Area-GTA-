// Talk to friends in the party. Sound goes straight from player to player, never through a server of ours.
{
const {max,min,sqrt,pow}=Math,now=()=>performance.now();
// speech settings for the line: one channel, repairs lost pieces, sends nothing in silence
const tune=s=>s.replace(/a=fmtp:(\d+) ([^\r\n]*useinbandfec[^\r\n]*)/g,(m,p,r)=>'a=fmtp:'+p+' '+r.replace(/;?(usedtx|stereo|maxaveragebitrate|maxplaybackrate)=\d+/g,'')+';usedtx=1;stereo=0;maxaveragebitrate=28000');
JK.Voice=class{
  constructor(net,say){this.net=net;this.say=say;this.out=new Map();this.in=new Map();this.muted=new Set();this.retry=new Map();this.change=()=>{};this.duck=()=>{};this.dist=()=>null;this.mode='Hold to talk';this.range='Everywhere';this.mic=null;this.held=false;this.hush=false;this.talking=false;this.lv=0;this.floor=.012;this.err='';this.n=0;net.call=c=>this.answer(c);setInterval(()=>this.tick(),40);const g=()=>this.wake();for(const e of['pointerdown','keydown','touchend'])addEventListener(e,g,{capture:true,passive:true})}
  get can(){return this.net.kind==='code'&&(this.net.state==='on'||this.net.state==='again')&&!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)}
  get live(){return!!this.mic&&(this.mode==='Open mic'?!this.hush:this.held)}
  wake(){if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});for(const o of this.in.values())if(o.stuck){const q=o.a.play();q&&q.then&&q.then(()=>{o.stuck=false},()=>{})}}
  context(){if(!this.ctx||this.ctx.state==='closed')this.ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});return this.ctx}
  setMode(m){if(m===this.mode)return;this.mode=m;this.hush=false;this.held=false;if(m==='Off')this.disarm();else if(m==='Open mic'&&this.can)this.arm();this.change()}
  /* ---------- your microphone: cut the rumble, even out loud and soft, close the door when you are quiet ---------- */
  async arm(){if(this.mic)return true;if(this.arming)return this.arming;if(!this.can){this.err='Join a party first.';this.change();return false}return this.arming=(async()=>{const g=this.seq=(this.seq||0)+1;let m=null;try{try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch(e){}m=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})}catch(e){this.err=e.name==='NotFoundError'?'No microphone found.':e.name==='NotReadableError'?'Another app is using the microphone.':'The microphone is blocked. Allow it for this game, then try again.';this.change();return false}finally{this.arming=null}
      if(g!==this.seq||!this.can||this.mode==='Off'){for(const t of m.getTracks())t.stop();return false}this.mic=m;this.err='';this.send=m;this.gate=null;
      try{const C=this.context();this.wake();const s=C.createMediaStreamSource(m),hp=C.createBiquadFilter(),pr=C.createBiquadFilter(),cp=C.createDynamicsCompressor(),up=C.createGain(),dl=C.createDelay(.2),gt=C.createGain(),an=C.createAnalyser(),d=C.createMediaStreamDestination();hp.type='highpass';hp.frequency.value=130;pr.type='peaking';pr.frequency.value=2600;pr.Q.value=.8;pr.gain.value=3.5;cp.threshold.value=-30;cp.knee.value=12;cp.ratio.value=4.5;cp.attack.value=.004;cp.release.value=.18;up.gain.value=1.7;dl.delayTime.value=.07;gt.gain.value=0;an.fftSize=512;s.connect(hp);hp.connect(an);hp.connect(pr);pr.connect(cp);cp.connect(up);up.connect(dl);dl.connect(gt);gt.connect(d);if(d.stream.getAudioTracks().length){this.send=d.stream;this.gate=gt;this.an=an;this.buf=new Float32Array(512);this.nodes=[s,hp,pr,cp,up,dl,gt,an]}}catch(e){console.warn('voice',e)}
      const t=m.getAudioTracks()[0];if(t){t.onended=()=>{if(this.mic===m){this.disarm();this.err='The microphone was turned off.';this.change()}};if(!this.gate)t.enabled=false}this.sync();this.change();return true})()}
  disarm(){this.seq=(this.seq||0)+1;for(const o of this.out.values())try{o.c.close()}catch(e){}this.out.clear();this.retry.clear();if(this.mic){for(const t of this.mic.getTracks()){t.onended=null;t.stop()}for(const n of this.nodes||[])try{n.disconnect()}catch(e){}this.nodes=null;this.mic=this.send=this.gate=this.an=null;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}}this.held=false;this.talking=false;this.net.mic=0;this.change()}
  async press(on){if(this.mode==='Off')return;if(this.mode==='Open mic'){if(on)this.toggle();return}this.held=on;if(on&&!this.mic){this.want=true;const ok=await this.arm();if(ok&&!this.held)this.say('Microphone ready. Hold to talk')}this.change()}
  async toggle(){if(this.mode==='Off')return;if(!this.mic){this.hush=false;await this.arm()}else this.hush=!this.hush;this.change()}
  mute(id){this.muted.has(id)?this.muted.delete(id):this.muted.add(id);this.change()}
  /* ---------- lines to friends ---------- */
  close(id){const o=this.out.get(id);if(o){this.out.delete(id);try{o.c.close()}catch(e){}}}
  sync(){const p=this.net.peer,M=this.net.members,t=now();if(this.mic&&p&&!p.destroyed&&!p.disconnected)for(const m of M.values()){if(!m.peer||m.peer===p.id)continue;const o=this.out.get(m.id);if(o){const q=o.c.peerConnection,s=q?q.connectionState:'new';if(s==='connected'){o.ok=true;this.retry.delete(m.id)}if(o.to===m.peer&&s!=='failed'&&s!=='closed'&&(o.ok||t-o.t<14000)&&!(s==='disconnected'&&(o.dis=(o.dis||0)+1)>16))continue;if(o.to===m.peer){const r=this.retry.get(m.id)||{n:0};r.n++;r.at=t+min(30000,1500*pow(2,r.n));this.retry.set(m.id,r)}this.close(m.id)}const r=this.retry.get(m.id);if(r&&t<r.at&&(!o||o.to===m.peer))continue;let c=null;try{c=p.call(m.peer,this.send,{metadata:{p:this.net.me},sdpTransform:tune})}catch(e){}if(!c)continue;const q={c,to:m.peer,t};this.out.set(m.id,q);c.on('close',()=>{if(this.out.get(m.id)===q)this.out.delete(m.id)});c.on('error',()=>{})}
    for(const id of[...this.out.keys()])if(!M.has(id))this.close(id);for(const id of[...this.in.keys()])if(!M.has(id)&&this.net.state==='on')this.drop(id)}
  // only party members are let through. The list can arrive a moment after the call
  answer(c,n=0){const M=this.net.members;let id=null;const q=c.metadata&&String(c.metadata.p||'');if(q&&M.has(q)&&(!M.get(q).peer||M.get(q).peer===c.peer))id=q;else for(const m of M.values())if(m.peer===c.peer||m.v<2&&m.id===c.peer)id=m.id;if(!id){if(n<12&&this.net.state!=='off')setTimeout(()=>this.answer(c,n+1),500);else try{c.close()}catch(e){}return}
    c.on('stream',s=>this.hear(id,c,s));c.on('close',()=>{const o=this.in.get(id);if(o&&o.c===c)this.drop(id)});c.on('error',()=>{});c.answer(undefined,{sdpTransform:tune})}
  hear(id,c,s){const was=this.in.get(id);if(was&&was.c===c&&was.s===s)return;if(was)this.drop(id,true);const a=document.createElement('audio');a.autoplay=true;a.playsInline=true;a.setAttribute('playsinline','');a.srcObject=s;a.volume=0;const o={a,c,s,lv:0,v:0,an:null,g:null,stuck:false};document.body.append(a);
    try{const C=this.context(),src=C.createMediaStreamSource(s);o.an=C.createAnalyser();o.an.fftSize=512;o.d=new Float32Array(512);src.connect(o.an);o.src=src;
      // iPhones ignore the volume of a sound element, so there the sound goes through the mixer instead
      if(a.volume!==0){a.muted=true;o.g=C.createGain();o.g.gain.value=0;src.connect(o.g);o.g.connect(C.destination)}}catch(e){}
    const q=a.play();q&&q.catch&&q.catch(()=>{o.stuck=true});this.in.set(id,o);this.change()}
  drop(id,quiet){const o=this.in.get(id);if(!o)return;this.in.delete(id);try{o.src&&o.src.disconnect();o.g&&o.g.disconnect()}catch(e){}o.a.srcObject=null;o.a.remove();if(!quiet)this.change()}
  end(){this.disarm();for(const id of[...this.in.keys()])this.drop(id);this.muted.clear()}
  /* ---------- 25 times a second ---------- */
  tick(){this.n++;const st=this.net.state;if(this.net.kind!=='code'||st==='off'||st==='wait'||st==='none'){if(this.mic||this.in.size||this.out.size)this.end();return}
    if(this.mode==='Open mic'&&!this.mic&&!this.arming&&!this.err&&this.auto){this.auto=false;this.arm()}
    const rms=(an,d)=>{an.getFloatTimeDomainData(d);let q=0;for(let i=0;i<d.length;i++)q+=d[i]*d[i];return sqrt(q/d.length)},t=now();
    if(this.mic){let open=false;const l=this.an?rms(this.an,this.buf):0;this.lv=max(l,this.lv*.82);if(this.mode==='Open mic'){if(!this.talking)this.floor+=(min(l,.06)-this.floor)*(l<this.floor?.2:.012);const th=max(.010,this.floor*2.6);if(!this.hush&&(l>th||!this.gate))this.hang=t+520;open=!this.hush&&t<(this.hang||0)}else{if(this.held)this.hang=t+160;open=t<(this.hang||0)}
      if(this.gate){const C=this.ctx;this.gate.gain.setTargetAtTime(open?1:0,C.currentTime,open?.008:.05)}else{const k=this.mic.getAudioTracks()[0];if(k&&k.enabled!==open)k.enabled=open}if(open!==this.talking){this.talking=open;this.change()}this.net.mic=open?2:this.live||this.mode==='Hold to talk'?1:0}
    let any=false;for(const[id,o]of this.in){if(o.an){o.lv=max(rms(o.an,o.d),o.lv*.8)}const mu=this.muted.has(id),d=this.dist(id);let v=mu?0:1;if(this.range==='Nearby')v*=d==null?0:d>160?0:1/(1+pow(max(0,d-12)/34,1.7));else if(d!=null&&d>40)v*=.86;o.v+=(v-o.v)*.3;if(o.g)o.g.gain.value=o.v*1.15;else o.a.volume=min(1,max(0,o.v));if(o.lv>.012&&v>.15)any=true}
    if(any)this.dk=t+500;const q=t<(this.dk||0);if(q!==this.dkd){this.dkd=q;this.duck(q)}
    if(this.n%8===0)this.sync()}
  speaking(id){const o=this.in.get(id);return!!o&&o.lv>.012&&!this.muted.has(id)}
  // can we hear each other? 'on', 'try' while it connects, 'no' when the network blocks it
  link(id){const o=this.out.get(id),r=this.retry.get(id);if(this.in.has(id)||o&&o.ok)return'on';return r&&r.n>2?'no':'try'}
};
JK.Voice.tune=tune;
}
