// A small message relay (MQTT over a secure web socket), for friends whose networks don't let them link directly.
// Carries only rider names and bike positions. Never the microphone or your face photo.
{
const E=new TextEncoder(),D=new TextDecoder(),str=s=>{const b=E.encode(s);return[b.length>>8,b.length&255,...b]},pack=(t,b)=>{const l=[];let n=b.length;do{let x=n%128;n=n>>7;l.push(n?x|128:x)}while(n);return Uint8Array.from([t,...l,...b])};
JK.RELAYS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
JK.Relay=class{
  constructor(url,topic,got){this.url=url;this.topic=topic;this.got=got;this.up=false;this.dead=false;this.wait=[];this.buf=new Uint8Array(0);this.go()}
  go(){if(this.dead)return;let w;try{w=this.w=new WebSocket(this.url,'mqtt')}catch(e){return}w.binaryType='arraybuffer';this.buf=new Uint8Array(0);
    w.onopen=()=>w.send(pack(0x10,[...str('MQTT'),4,2,0,40,...str('jk'+Math.random().toString(36).slice(2,14))]));
    w.onmessage=e=>{const n=new Uint8Array(e.data),b=new Uint8Array(this.buf.length+n.length);b.set(this.buf);b.set(n,this.buf.length);this.buf=b;this.read()};
    w.onclose=()=>{this.up=false;clearInterval(this.ping);if(!this.dead)this.re=setTimeout(()=>this.go(),2500)};w.onerror=()=>{}}
  read(){for(;;){const b=this.buf;if(b.length<2)return;let i=1,n=0,m=1,x;do{if(i>=b.length)return;x=b[i++];n+=(x&127)*m;m*=128}while(x&128&&i<5);if(n>20000){this.w.close();return}if(b.length<i+n)return;const t=b[0]>>4,p=b.subarray(i,i+n);this.buf=b.slice(i+n);
    if(t===2){if(p[1]){this.w.close();return}this.w.send(pack(0x82,[0,1,...str(this.topic),0]));this.ping=setInterval(()=>{try{this.w.send(Uint8Array.from([0xc0,0]))}catch(e){}},25000)}
    else if(t===9){this.up=true;for(const f of this.wait.splice(0))f()}
    else if(t===3){const l=p[0]<<8|p[1];let d;try{d=JSON.parse(D.decode(p.subarray(2+l)))}catch(e){continue}if(d&&typeof d==='object')this.got(D.decode(p.subarray(2,2+l)),d,this)}}}
  ready(){return this.up?Promise.resolve():new Promise(r=>this.wait.push(r))}
  put(topic,d){if(!this.up||this.w.readyState!==1||this.w.bufferedAmount>30000)return;this.w.send(pack(0x30,[...str(topic),...E.encode(JSON.stringify(d))]))}
  close(){this.dead=true;this.up=false;clearTimeout(this.re);clearInterval(this.ping);const w=this.w;setTimeout(()=>{try{w.close()}catch(e){}},120)}
};
}
