// Holds the frame rate. Slow: lower the resolution, then update shadows less often, and only then drop the effects.
// Fast again: goes back up, and remembers a level that turned out to be too much.
JK.Pace=class{
  constructor(goal){this.goal=goal;this.reset()}
  reset(){this.scale=1;this.sh=0;this.cut=false;this.top=1;this.n=this.t=this.hit=this.good=this.bad=0;this.up=99;this.hold=0}
  /** dt of one drawn frame; fx: are the effects on. Gives true when something changed */
  frame(dt,fx){
    if(dt>.085&&this.hit<2){this.hit++;return false} // a single hitch (a new stretch arriving) is not a slow device
    this.n++;this.t+=dt;if(this.t<1.5)return false;const f=this.n/this.t,g=this.goal;this.n=this.t=this.hit=0;this.up++;
    if(f<g*.945){this.good=0;if(this.up<4){this.top=Math.max(.55,this.scale-.05);this.hold=40} // the last step up was too much
      const lo=fx?.68:.5;if(this.scale>lo+.01){this.scale=Math.max(lo,this.scale*Math.max(.8,Math.sqrt(f/g)));return true}
      if(!this.sh){this.sh=1;return true}
      if(fx&&++this.bad>2){this.cut=true;this.scale=.85;this.bad=0;return true}return false}
    this.bad=0;if(this.hold>0&&--this.hold===0)this.top=1;
    if(f>g*.965&&++this.good>=5&&this.scale<this.top-.01){this.good=0;this.up=0;this.scale=Math.min(this.top,this.scale+.07);return true}
    return false}
};
