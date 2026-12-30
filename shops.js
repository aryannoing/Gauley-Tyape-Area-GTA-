// Showrooms and service centres along the real road.
{
const R=JK.route,{abs,floor,max}=Math;
JK.shopList=Object.fromEntries([['Buwa',0,1],['Classic350',16000,1.25],['Ninja400',42000,1.65],['R1',98000,2.3],['ZX10R',102000,2.35],['S1000RR',110000,2.45],['Hayabusa',115000,2.5],['PanigaleV4',140000,2.8],['H2R',240000,3.5],...JK.bikes2.shop].map(q=>[q[0],[q[1],q[2]]]));
JK.price=id=>JK.shopList[id][0];
const B=[
 ['Bajaj Showroom','बजाज',['Pulsar135'],'#1c4f9c','#12305f'],
 ['Royal Enfield Showroom','रोयल इनफिल्ड',['Classic350','Hunter350','CafeRacer'],'#8a1a1a','#4a0d0d'],
 ['Yamaha Showroom','यामाहा',['FZ16','R3','MT07','R1','YZ250'],'#1a3fb0','#0d2266'],
 ['TVS Showroom','टिभिएस',['Apache180'],'#1f6a9a','#12405f'],
 ['KTM Showroom','केटिएम',['KTM450','Duke1290'],'#e8641a','#9a3c08'],
 ['Kawasaki Showroom','कावासाकी',['Ninja400','Z1000','ZX10R','H2R'],'#2f8a2a','#174a14'],
 ['Harley Showroom','हार्ले',['StreetBob'],'#c25a12','#2a1a10'],
 ['Suzuki Showroom','सुजुकी',['Hayabusa'],'#1f4a9a','#a01c22'],
 ['Aprilia Showroom','एप्रिलिया',['RS660'],'#a3141c','#15171b'],
 ['BMW Showroom','बिएमडब्लु',['S1000RR'],'#3f7fc0','#1a3a5f'],
 ['Ducati Showroom','डुकाटी',['Monster','PanigaleV4'],'#c01420','#6a0a10']];
const bad=S=>S<200||S>R.total-900||R.bridges.some(b=>S>b[0]-60&&S<b[1]+60)||R.hill(S)>.55;
// slide along the road until there is a flat, straight, free piece
const spot=(S,side)=>{for(let k=0;k<160;k++){const s=S+(k%2?1:-1)*(k>>1)*45;if(bad(s)||JK.lots.some(l=>abs(l.S-s)<75))continue;let y0=1e9,y1=-1e9;for(const d of[-30,0,30]){const c=R.at(s+d);y0=Math.min(y0,c.y);y1=max(y1,c.y)}if(y1-y0>1.6)continue;const a=R.at(s-40),b=R.at(s),c=R.at(s+40),t=abs((b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x))/1600;if(t>.12)continue;return s}return null};
let n=0;const add=(kind,S,i,x)=>{const side=i%2?1:-1,s=spot(S,side);if(s==null)return;const lane=R.lanes(s)[0]/2;JK.lots.push({id:kind+n,i:n++,kind,S:s,off:side*(lane+(kind==='show'?14.2:13.6)),plan:kind==='show'?'S':kind==='gear'?'C':'G',r:kind==='show'?15:13,wall:kind==='show'?0xe9ebee:0xd8cfb8,trim:kind==='show'?0x2a2f35:0x3a4048,inn:0xeef0f2,roof:0x4a5560,tier:3,price:0,...x})};
// one round of brands near the start of the career, one towards each end
const home=258620;B.forEach((b,i)=>{for(const S of[home+(i<4?2600+i*2300:-(9000+i*3700))*(i<4&&i%2?1:-1)*(i<4?1:-1),9000+i*17500,335000+i*10800]){const o={en:b[0],np:b[1],name:b[0],bikes:b[2],col:b[3],col2:b[4]};add('show',S,i+floor(S/9000),o)}});
for(let k=0,S=4200;S<R.total;S+=11500,k++)add('serv',S,k,{en:'Bato Service Centre',np:'मर्मत केन्द्र',name:'Bato Service Centre',col:'#f2c21a',col2:'#a56d08',bikes:[]});const GE={en:'Himal Riding Gear',np:'राइडिङ पोसाक',name:'Himal Riding Gear',col:'#b3202e',col2:'#3a1018',bikes:[]};add('gear',home+1700,0,GE);for(let k=0,S=7000;S<R.total;S+=23000,k++)add('gear',S,k+1,GE);
add('serv',home+900,1,{en:'Bato Service Centre',np:'मर्मत केन्द्र',name:'Bato Service Centre',col:'#e0a51f',col2:'#8a5a08',bikes:[]});
}
