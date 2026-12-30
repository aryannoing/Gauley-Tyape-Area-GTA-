// Claude sign-in for the web version: name, picture, saved best times and the group leaderboard.
// Nothing here (or anywhere in the game) asks Claude's AI for anything, so playing uses no Claude credits.
{
const okT=v=>typeof v==='number'&&isFinite(v)&&v>5&&v<3600,key=i=>'t'+i;
class Account{
  constructor(){this.id=null;this.name='';this.pic='';this.rows=new Map();this.state='none';this.saved=null;this.change=()=>{};this.local={get:()=>0,put:()=>{}}}
  get web(){return !!(window.claude&&window.claude.use)}
  mine(){const o={};for(let i=1;i<=8;i++){const t=this.local.get(i);if(okT(t))o[key(i)]=t}return o}
  async init(){if(!this.web)return;this.state='wait';this.change();const u=this.user=await window.claude.use('user').catch(()=>null);if(u){const m=await u.me();this.id=m.id;this.name=m.name||'';this.pic=m.avatarUrl||''}this.state=this.id?'in':'guest';this.change();
    const db=this.id?await window.claude.use('db').catch(()=>null):null;if(!db)return;this.db=db;try{
      db.collection('times').onSnapshot(s=>{this.rows.clear();for(const d of s.docs)this.rows.set(d.id,d.data()||{});const me=this.rows.get(this.id),fresh=!(s.metadata&&s.metadata.fromCache);if(me)for(let i=1;i<=8;i++){const t=me[key(i)],l=this.local.get(i);if(okT(t)&&(!l||t<l))this.local.put(i,t)}if(fresh){this.saved=me||{};this.push()}this.change()},()=>{this.db=null;this.change()})}catch(e){this.db=null}}
  async push(){ // save only when a time is better than the stored one
    if(!this.db||!this.saved||this.busy||this.refused)return;const a=this.mine(),o={};let d=false;for(let i=1;i<=8;i++){const k=key(i),s=this.saved[k],t=a[k],b=okT(s)&&okT(t)?Math.min(s,t):okT(t)?t:okT(s)?s:null;if(b!=null)o[k]=b;if(b!=null&&b!==s)d=true}if(!d)return;this.busy=true;try{await this.db.doc('times/'+this.id).set(o);this.saved=o}catch(e){this.refused=true}this.busy=false;this.change()}
  async board(i,peers){const best=new Map(),add=(id,t,n)=>{if(okT(t)&&(!best.has(id)||t<best.get(id).t))best.set(id,{id,t,n})};for(const[id,r]of this.rows)add(id,r[key(i)],'');for(const p of peers)if(p.b)add(p.by||p.id,p.b[key(i)],p.name);add(this.id||'me',this.local.get(i),'You');
    const L=[...best.values()].sort((a,b)=>a.t-b.t).slice(0,20);let ps={};if(this.user&&L.length)ps=await this.user.profiles(L.map(q=>q.id));return L.map(q=>({t:q.t,me:q.id===(this.id||'me'),name:(ps[q.id]&&ps[q.id].name)||q.n||'Rider',pic:ps[q.id]?ps[q.id].avatarUrl:''}))}
}
JK.Account=Account;
}
