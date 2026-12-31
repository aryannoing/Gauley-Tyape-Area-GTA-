// Holds the frame rate. Slow: lower the resolution, then update shadows less often, and only then drop the effects.
// Fast again: goes back up, and remembers a level that turned out to be too much.
// On phones it also goes above normal sharpness while it holds a full 60, and knows a battery saver that caps at 30.
JK.Pace=class{
  constructor(goal,max=1){this.full=goal;this.max=max;this.reset()}
  reset(){this.ao=this.aoG=this.aoH=0;this.aoU=99;this.goal=this.full;this.scale=1;this.sh=0;this.cut=false;this.cap=0;this.top=this.max;this.n=this.t=this.hit=this.good=this.bad=0;this.up=99;this.hold=0}
  /** dt of one drawn frame; fx: are the effects on. Gives true when something changed */
  frame(dt,fx){
    if(dt>.085&&this.hit<2){this.hit++;return false} // a single hitch (a new stretch arriving) is not a slow device
    this.n++;this.t+=dt;if(this.t<1.5)return false;const f=this.n/this.t,g=this.goal,s=this.scale;this.n=this.t=this.hit=0;this.up++;this.aoU++;if(this.aoH>0)this.aoH--;
    if(this.cap>=3){if(f>38){this.reset();return true}} // the battery saver was switched off
    else if(f>28.2&&f<31.6&&g>31){if(++this.cap>=3){this.goal=30;this.scale=1;this.top=1;this.sh=0;this.good=this.bad=0;return s!==1}}else this.cap=0; // exactly 30 whatever we draw: a cap, not a slow phone
    if(s>1.01&&f<56){this.good=0;this.top=Math.max(1,s-.15);this.hold=200;this.scale=this.top;return true} // extra sharpness only while it is free
    if(f<g*.945){this.good=this.aoG=0;if(this.aoU<4)this.aoH=80;if(fx&&this.ao<2){this.ao++;return true} // the soft shading gets simpler first, you notice that least
      if(this.up<4){this.top=Math.max(.55,s-.05);this.hold=40} // the last step up was too much
      const lo=fx?.68:.5;if(s>lo+.01){this.scale=Math.max(lo,s*Math.max(.8,Math.sqrt(f/g)));return true}
      if(!this.sh){this.sh=1;return true}
      if(fx&&++this.bad>2){this.cut=true;this.scale=.85;this.bad=0;return true}return false}
    this.bad=0;if(this.hold>0&&--this.hold===0)this.top=this.max;
    if(fx&&this.ao&&s>=.99&&!this.aoH&&f>g*.97&&++this.aoG>=6){this.aoG=0;this.aoU=0;this.ao--;return true}
    if((s>=.99?f>57.3&&this.cap<3:f>g*.965)&&++this.good>=(s>=.99?4:5)&&s<this.top-.01){this.good=0;this.up=0;this.scale=Math.min(this.top,s<.99?Math.min(1,s+.07):s+.15);return true}
    return false}
};
