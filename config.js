// Every number worth tuning, in one place. Change a value, save, reload the game.
window.JK=window.JK||{};
JK.cfg={
  bike:{
    maxLean:1.0,        // times each bike's own lean limit (0.8 cautious, 1.1 knee down)
    leanSpeed:1.0,      // how quickly it tips into a bend
    wobble:1.0,         // shimmy when you flick it side to side (0 turns it off)
    pitch:1.25,         // how much the nose lifts under power and dives under brakes
    springs:185,        // suspension stiffness (lower is softer)
    damping:10.5,       // suspension damping (lower is bouncier)
    bumps:1.0,          // size of the bumps you feel
    grip:1.0,           // tyre grip
    slip:.3,            // how much the back steps out in Easy and Normal (0 none, 1 lively). Pro always slides more
    brakes:1.0,         // brake force
    rearSlip:1.0,       // how far the back steps out when you brake while leaning
    wheelie:1.0         // height of the assisted wheelie
  },
  camera:{ barTilt:1.0, fov:74, fovSpeed:15, shake:1.0, lag:9, lean:1.0 },
  look:{ fog:1.0, sun:1.0 },        // fog: 0.7 clearer, 1.4 thicker
  // one row for each Graphics setting. distances are metres.
  // trees: full detail up to farTrees, simple up to midTrees, a picture of the tree beyond that
  quality:{
    Low:   {pixels:1.15, shadow:1024, shadowRange:16, shadowEvery:1, draw:420,  farTrees:26, midTrees:70,  grass:46,   people:12, cars:8 },
    Medium:{pixels:1.5,  shadow:1024, shadowRange:36, shadowEvery:2, draw:800,  farTrees:38, midTrees:105, grass:75,  people:22, cars:11},
    High:  {pixels:2,    shadow:2048, shadowRange:52, shadowEvery:1, draw:1500, farTrees:55, midTrees:150, grass:120, people:32, cars:16},
    Insane:{pixels:2,    shadow:4096, shadowRange:70, shadowEvery:1, draw:2000, farTrees:75, midTrees:200, grass:170, people:36, cars:18}
  },
  phone:{people:9, cars:6}          // caps on phones, whatever the setting
};
