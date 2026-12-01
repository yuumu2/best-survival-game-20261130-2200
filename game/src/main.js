import { T, clamp, distance } from './config.js';
import { parseSeed } from './random.js';
import { clearing, advanceWorld, trace, regrow } from './world.js';
import { makeClock, tickClock, setPhase } from './clock.js';
import { makePlayer, updatePlayer } from './player.js';
import { updateBuildings } from './building.js';
import { updateWraiths } from './wraiths.js';
import { bindInput } from './input.js';
import { makeAudio } from './audio.js';
import { renderer, endButtons } from './render.js';
import { stageShot } from './shots.js';

export function newRun(seed,screen='play') {
  return {world:clearing(seed),p:makePlayer(),clock:makeClock(),cam:{x:560,y:426},screen};
}
function follow(scene,dt) {
  const {world,p,clock,cam}=scene;
  const near=clock.phase==='night'?world.wraiths.reduce((best,w)=>!best||distance(w,p)<distance(best,p)?w:best,null):null;
  const lerp=1-Math.exp(-dt*4.8);
  const dx=near?clamp((near.x-p.x)*.16,-70,70):0;
  const dy=near?clamp((near.y-p.y)*.16,-63,63):0;
  cam.x+=(clamp(p.x-T.viewW/2+p.vx*105+dx,0,T.width-T.viewW)-cam.x)*lerp;
  cam.y+=(clamp(p.y-T.viewH*.55+p.vy*72+dy,0,T.height-T.viewH)-cam.y)*lerp;
}
function recordDawn(scene) {
  const {world,p,clock}=scene;
  const stats=world.stats;
  const grade=stats.dissolved>=14&&stats.damage===0&&stats.uptime>57?'S':
    stats.dissolved>=7&&stats.damage<38&&stats.uptime>41?'A':
    stats.dissolved>=3&&stats.damage<68?'B':'C';
  world.reports.push({...stats,grade,night:clock.night});
  if (!stats.damage) world.feats.add('Unbitten');
  if (p.hunger>70) world.feats.add('Full Belly');
  if (clock.night===2 && stats.uptime>40) world.feats.add('Rain Keeper');
  if (clock.night===3) world.feats.add('Hollow Warden');
  if (p.hunger>50 && world.fires.some(f=>f.fuel>0)) p.health=Math.min(T.health,p.health+T.dawnHeal);
  regrow(world);
  world.wraiths=[];
  world.events.push('dawn','stamp');
  scene.screen='dawn';
}
export function nextDay(scene) {
  const {world,clock}=scene;
  if (clock.night===T.nights) { scene.screen='end';return; }
  clock.night++;
  setPhase(clock,'day');
  world.stats=trace();
  world.spawnCount=0;
  world.spawnIn=0;
  scene.screen='play';
}
export function stepRun(scene,action={}) {
  if (scene.screen!=='play') return;
  const {world,p,clock}=scene;
  world.events.length=0;
  const dt=T.step;
  advanceWorld(world,dt);
  updatePlayer(world,p,clock,{x:0,y:0,...action},dt);
  updateBuildings(world,p,clock,dt);
  updateWraiths(world,p,clock,dt);
  follow(scene,dt);
  if (p.health<=0) {scene.screen='end';return;}
  if (tickClock(clock,dt)==='dawn') recordDawn(scene);
}

function boot() {
  const canvas=document.querySelector('canvas');
  const status=document.querySelector('#status');
  const draw=renderer(canvas);
  const params=new URLSearchParams(location.search);
  let seed=parseSeed(params), scene=newRun(seed,'title');
  if (params.has('shot')) {
    scene=stageShot(params.get('shot'),seed,{newRun,stepRun,nextDay});
    draw(scene);
    requestAnimationFrame(()=>{
      draw(scene);
      window.__shotResult={screen:scene.screen,phase:scene.clock.phase,night:scene.clock.night,
        elapsed:scene.clock.elapsed,health:scene.p.health,hunger:scene.p.hunger,
        inventory:scene.p.inventory,grade:scene.world.reports.at(-1)?.grade,
        goals:scene.world.goals,report:scene.world.reports,floats:scene.world.floaters.map(f=>f.text),
        wraiths:scene.world.wraiths.map(w=>({x:w.x-scene.cam.x,y:w.y-scene.cam.y,heat:w.heat,chewing:w.chewing})),
        progress:scene.p.progress,swing:scene.p.swing,fuel:scene.world.fires.map(f=>f.fuel)};
      window.__shotReady=true;
    });
    return;
  }
  const audio=makeAudio();
  const input=bindInput(canvas,()=>audio.unlock());
  let last=performance.now(), acc=0, announced='';
  function restart(screen='play') {scene=newRun(seed,screen);}
  function buttons(a) {
    if (!a.click) return -1;
    return endButtons.findIndex(b=>input.mouse.x>=b.x&&input.mouse.x<=b.x+b.w&&input.mouse.y>=b.y&&input.mouse.y<=b.y+b.h);
  }
  function tick(action) {
    const current=scene.screen;
    if (current==='title') {
      if (action.confirm) restart();
    } else if (current==='paused') {
      if (action.pause||action.confirm) scene.screen='play';
    } else if (current==='dawn') {
      if (scene.world.reports.length===T.nights && (action.click||action.newSeed||action.title||action.again)) {
        scene.screen='end';
        tick(action);
      } else if (action.confirm) nextDay(scene);
    } else if (current==='end') {
      const button=buttons(action);
      if (action.newSeed||button===1) {
        seed=crypto.getRandomValues(new Uint32Array(1))[0];
        restart();
      } else if (action.title||button===2) restart('title');
      else if (action.again||button===0||(action.confirm&&!action.click)) restart();
    } else if (action.pause) scene.screen='paused';
    else stepRun(scene,action);
    audio.update(scene.clock,scene.world.fires.some(f=>f.fuel>0),scene.world.events,scene.screen==='play');
    scene.world.events.length=0;
  }
  function frame(now) {
    acc+=Math.min(T.maxFrame,(now-last)/1000);
    last=now;
    while(acc>=T.step) {
      tick(input.read(scene.cam,scene.p));
      acc-=T.step;
    }
    if (scene.screen!==announced) {
      announced=scene.screen;
      canvas.dataset.screen=announced;
      status.textContent={
        title:'Emberfall Hollow. Press Enter to begin.',
        play:`Vigil ${scene.clock.night}. Gather stores and keep the fire.`,
        paused:'Vigil paused. Press Escape or Enter to resume.',
        dawn:`Dawn report for night ${scene.clock.night}. Press Enter to continue.`,
        end:scene.world.reports.length===T.nights?'The Hollow wakes. Three nights kept.':'The light went out.'
      }[announced];
    }
    scene.mouse=input.mouse;
    draw(scene);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
if (typeof document!=='undefined') boot();
