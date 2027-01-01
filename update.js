// Keeping the app up to date. The Android app does the downloading (see Up.java); this shows what is going on.
{
JK.VER='3.3';
const A=window.JKApp,$=i=>document.getElementById(i);
const row=document.createElement('div');row.id='upd';row.innerHTML='<span></span><button class="act alt" hidden></button>';
const txt=row.firstChild,btn=row.lastChild,pill=document.createElement('button');pill.id='upill';pill.hidden=true;
const css=document.createElement('style');css.textContent='#upd{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:18px;max-width:440px;font-size:16px}#upd .act{width:auto;margin:0;padding:0 18px;white-space:nowrap}#upill{position:fixed;left:28px;top:22vh;z-index:5;min-height:44px;padding:0 20px;border-radius:22px;background:#f0f0f0;color:#000;font-weight:700;font-size:16px;box-shadow:0 6px 24px rgba(0,0,0,.45)}#upill[hidden]{display:none}@media(max-height:460px){#opts .seg button{font-size:13px;padding:0 2px}}';document.head.append(css);
$('sets').querySelector('.opts').after(row);document.body.append(pill);
if(A&&A.quit){const q=document.createElement('button');q.id='lq';q.title='Quit';q.innerHTML='<i>Quit</i>';q.onclick=()=>A.quit();q.insertAdjacentHTML('afterbegin',JK.icon('door'));$('mq').append(q);$('mq').style.gridTemplateColumns='repeat(6,1fr)'}
if(!A)txt.textContent='Version '+JK.VER;
else{
  let told=false;const see=()=>{let v=JK.VER,s='',p=0,w='';try{[v,s,p,w]=A.info().split('|')}catch(e){}
    txt.textContent={idle:'Version '+v,busy:+p?'Getting version '+(w||'')+', '+p+'%':'Looking for updates',latest:'Version '+v+', up to date',ready:'Version '+w+' is ready',failed:'Version '+v+'. Couldn’t check for updates. Are you online?',full:'Not enough free space to update',none:'Version '+v}[s]||'Version '+v;
    btn.hidden=s==='busy'||s==='none';btn.textContent=s==='ready'?'Restart now':'Check for updates';
    const menu=JK.game&&JK.game.mode==='menu';pill.hidden=!(s==='ready'&&menu&&!document.querySelector('.sheet:not([hidden])'));pill.textContent='Version '+w+' is ready. Tap to restart';
    if(menu&&!told){told=true;try{A.ok()}catch(e){}A.check()}};
  btn.onclick=()=>{/ready/.test(A.info())?A.restart():A.check();see()};pill.onclick=()=>A.restart();
  setInterval(see,700);setInterval(()=>A.check(),30*60e3);see()}
// iPhone and iPad: Safari has no full screen, the Home Screen gives one
{const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;let seen=1;try{seen=localStorage.getItem('jkios')}catch(e){}
if(ios&&!navigator.standalone&&!window.claude&&!seen){const d=document.createElement('button');d.id='ioshint';d.textContent='Full screen: Share, then Add to Home Screen';d.style.cssText='position:fixed;left:calc(24px + env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));z-index:6;max-width:min(400px,88vw);min-height:44px;padding:8px 18px;border-radius:22px;background:#f6f3ec;color:#1a0d24;font-weight:700;font-size:15px';d.onclick=()=>{try{localStorage.setItem('jkios','1')}catch(e){}d.remove()};
const t=setInterval(()=>{const g=JK.game;if(!g)return;if(g.mode==='menu'&&!d.isConnected)document.body.append(d);if(g.mode==='ride'){d.remove();clearInterval(t)}},600)}}
// keep the game on the device, so it opens fast and works offline (the public web page only)
if('serviceWorker'in navigator&&(/\.github\.io$/.test(location.hostname)||location.hostname==='127.0.0.1'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(e=>console.warn(e)));
}
