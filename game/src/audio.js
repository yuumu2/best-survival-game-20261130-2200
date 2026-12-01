import { lightLevel } from './clock.js';
export function makeAudio() {
  let context, master, bed, nextCrackle=0;
  function tone(freq,end,duration,volume,type='sine',delay=0) {
    if (!context || context.state!=='running') return;
    const at=context.currentTime+delay, o=context.createOscillator(), g=context.createGain();
    o.type=type;
    o.frequency.setValueAtTime(freq,at);
    o.frequency.exponentialRampToValueAtTime(end,at+duration);
    g.gain.setValueAtTime(volume,at);
    g.gain.exponentialRampToValueAtTime(.0001,at+duration);
    o.connect(g).connect(master);
    o.start(at);
    o.stop(at+duration);
  }
  return {
    unlock() {
      if (!context) {
        context=new AudioContext();
        master=context.createGain(); master.gain.value=.32; master.connect(context.destination);
        const drone=context.createOscillator();
        bed=context.createGain(); bed.gain.value=0;
        drone.type='triangle'; drone.frequency.value=49;
        drone.connect(bed).connect(master); drone.start();
      }
      if (context.state==='suspended') context.resume();
    },
    update(clock,lit,events,active) {
      if (!context) return;
      bed.gain.setTargetAtTime(active ? (1-lightLevel(clock))*.058 : 0,context.currentTime,.2);
      if (active && lit && context.currentTime>=nextCrackle) {
        nextCrackle=context.currentTime+.09+Math.random()*.35;
        tone(390+Math.random()*500,61,.065,.035,'triangle');
      }
      for (const event of events) {
        if (event==='chop') tone(125,45,.12,.22,'triangle');
        if (event==='pickup') tone(520,840,.13,.09);
        if (event==='munch') { tone(230,65,.10,.18,'triangle'); tone(170,55,.13,.12,'triangle',.10); }
        if (event==='whoosh') tone(220,35,.21,.14,'triangle');
        if (event==='hiss') tone(540,85,.5,.035,'sawtooth');
        if (event==='stamp') tone(105,35,.22,.18,'triangle');
        if (event==='dawn') [392,494,587,784].forEach((note,i)=>tone(note,note,.65,.12,'sine',i*.14));
      }
    }
  };
}
