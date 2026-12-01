import { T, C, distance } from './config.js';
import { fireRadius } from './building.js';
import { count, floater } from './world.js';
import { hurt } from './player.js';
export function treeline(world,p,index) {
  const angle=[-2.46,-1.58,-.61,2.55,1.6,.48][index%6];
  const x=1200+Math.cos(angle)*(Math.abs(Math.sin(angle))>.9?790:1040);
  const y=800+Math.sin(angle)*655;
  return {x,y};
}
function fireEdge(world,p,w) {
  return world.fires.find(f=>fireRadius(f)>0 && distance(w,f)<fireRadius(f)+34 && distance(p,f)<fireRadius(f)*.67);
}
function dartWindow(world,w) {
  return (world.time+w.index*2.1)%7.7>3.4;
}
export function wraithIntent(world,p,w) {
  if (w.chewing) return 'CHEW';
  if (!fireEdge(world,p,w)) return 'DRIFT';
  return dartWindow(world,w)?'DART':'CIRCLE';
}
function spawn(world,p,clock) {
  const index=world.spawnCount++;
  const brute=clock.night===3 && index%4===0;
  world.wraiths.push({...treeline(world,p,index),brute,hp:brute?T.bruteHp:T.wraithHp,
    heat:0,index,flash:0});
  world.events.push('hiss');
}
export function updateWraiths(world,p,clock,dt) {
  if (clock.phase!=='night') return;
  world.spawnIn-=dt;
  if (world.spawnIn<=0 && world.wraiths.length<T.cap+clock.night-1) {
    spawn(world,p,clock);
    world.spawnIn=T.spawn;
  }
  for (const w of world.wraiths) {
    w.flash=Math.max(0,w.flash-dt);
    const fire=world.fires.find(f=>distance(f,w)<fireRadius(f));
    const torch=p.torch>0 && distance(w,p)<T.torchRadius;
    w.heat=fire || torch ? w.heat+dt : Math.max(0,w.heat-dt*.25);
    const angle=Math.atan2(w.y-p.y,w.x-p.x);
    if (p.swing>0 && distance(w,p)<T.swingReach+(w.brute?17:0) && !p.hit.has(w) &&
        Math.cos(angle-p.swingAngle)>.30) {
      w.hp--;
      w.flash=.2;
      p.hit.add(w);
      w.x+=Math.cos(angle)*21;
      w.y+=Math.sin(angle)*21;
    }
    if (w.heat>=T.burnTime || w.hp<=0) {
      w.dead=true;
      count(world,'dissolved');
      world.motes.push({x:w.x,y:w.y,life:5,age:0,echo:{...w}});
      floater(world,'DISSOLVED +1',w.x,w.y-45,C.amber);
      continue;
    }
    let heading=angle+Math.PI;
    const edge=fireEdge(world,p,w);
    const dart=dartWindow(world,w);
    if (edge && !dart) {
      const around=Math.atan2(w.y-edge.y,w.x-edge.x);
      heading=around+(w.index%2?1:-1)*(distance(w,edge)<fireRadius(edge)? .73:1.82);
    }
    const speed=(w.brute?T.bruteSpeed:T.wraithSpeed)*(fire?.fuel>0?.66:1);
    const nx=w.x+Math.cos(heading)*speed*dt, ny=w.y+Math.sin(heading)*speed*dt;
    const wall=world.walls.find(b=>Math.abs(nx-b.x)<T.wallWidth/2+9 && Math.abs(ny-b.y)<T.wallDepth+9);
    if (wall) {
      wall.hp-=T.chew*(w.brute?2:1)*dt;
      w.chewing=true;
    } else {
      w.chewing=false;
      w.x=nx; w.y=ny;
    }
    if (distance(w,p)<(w.brute?33:23)) hurt(world,p,w);
  }
  world.wraiths=world.wraiths.filter(w=>!w.dead);
}
