// Talk to friends in a room. Sound goes straight from player to player.
{
const {hypot,max,min}=Math;
JK.Voice=class{
  constructor(net,say){this.net=net;this.say=say;this.mic=null;this.live=false;this.out=new Map();this.in=new Map();this.muted=new Set();this.change=()=>{}}
  get can(){return this.net.kind==='code'&&this.net.state==='on'&&!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)}
  full(id){return id==='host'?'jktm1-'+this.net.code:id}
  // called when the room opens: answer anyone who calls
  watch(){const p=this.net.peer;if(!p||p===this.p)return;this.end();this.p=p;p.on('call',c=>{const id=c.peer==='jktm1-'+this.net.code?'host':c.peer;c.answer();this.hear(id,c)})}
  hear(id,c){c.on('stream',s=>{const o=this.in.get(id);if(o)o.a.remove();const a=document.createElement('audio');a.autoplay=true;a.playsInline=true;a.srcObject=s;a.volume=0;document.body.append(a);const q=a.play();q&&q.catch&&q.catch(()=>{});let an=null;try{const C=this.ctx||(this.ctx=new(window.AudioContext||window.webkitAudioContext)());an=C.createAnalyser();an.fftSize=256;C.createMediaStreamSource(s).connect(an)}catch(e){}this.in.set(id,{a,c,an,d:new Uint8Array(128),lv:0});this.change()});c.on('close',()=>this.drop(id));c.on('error',()=>this.drop(id))}
  drop(id){const o=this.in.get(id);if(o){o.a.srcObject=null;o.a.remove();this.in.delete(id);this.change()}}
  async start(){if(!this.can){this.err='Join a room with friends first.';this.change();return false}try{try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch(e){}this.mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});this.err='';this.ring();return true}catch(e){this.err=e.name==='NotFoundError'?'No microphone found.':'The microphone is blocked. Allow it for this game, then try again.';this.change();return false}}
  ring(){if(!this.mic||!this.p)return;for(const id of this.net.peers.keys())if(!this.out.has(id)){const c=this.p.call(this.full(id),this.mic);if(!c)continue;this.out.set(id,c);c.on('close',()=>this.out.delete(id));c.on('error',()=>this.out.delete(id))}for(const id of[...this.out.keys()])if(!this.net.peers.has(id)){try{this.out.get(id).close()}catch(e){}this.out.delete(id)}}
  async talk(on){if(on&&!this.mic&&!(await this.start()))return;this.live=on;if(this.mic)for(const t of this.mic.getAudioTracks())t.enabled=on;this.change()}
  mute(id){this.muted.has(id)?this.muted.delete(id):this.muted.add(id);this.change()}
  end(){for(const c of this.out.values())try{c.close()}catch(e){}this.out.clear();for(const id of[...this.in.keys()])this.drop(id);if(this.mic){for(const t of this.mic.getTracks())t.stop();this.mic=null;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}}this.live=false;this.p=null;this.change()}
  // near friends are loud, far friends are quiet but never silent, like a helmet radio
  update(dist,vol){if(this.net.state!=='on'||this.net.kind!=='code'){if(this.p)this.end();return}this.watch();this.ring();for(const[id,o]of this.in){if(o.an){o.an.getByteTimeDomainData(o.d);let m=0;for(const v of o.d)m=max(m,Math.abs(v-128));o.lv=max(m/128,o.lv*.8)}const d=dist(id);o.a.volume=this.muted.has(id)||vol<=0?0:min(1,d==null?.45:.45+.55/(1+(d/25)**2))}}
  speaking(id){const o=this.in.get(id);return!!o&&o.lv>.06}
};
}
