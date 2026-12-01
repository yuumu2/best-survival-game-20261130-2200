import { T, C, distance } from './config.js';
import { count, floater, moveInside } from './world.js';
import { emptyStores, eat } from './inventory.js';
import { fireAction, place } from './building.js';
export function makePlayer() {
  return {x:1200,y:800,angle:-1.57,health:T.health,hunger:T.hunger,
    inventory:emptyStores(),torch:0,swing:0,immune:0,progress:0,target:null,selected:-1,vx:0,vy:0};
}
export function gatherTarget(world,p) {
  return [...world.nodes.filter(n=>n.stock),...world.walls.filter(w=>w.hp<T.wallHp)]
    .filter(n=>distance(p,n)<T.reach).sort((a,b)=>distance(p,a)-distance(p,b))[0];
}
export function hurt(world,p,enemy) {
  if (p.immune>0) return;
  p.health-=T.bite;
  p.immune=T.immunity;
  count(world,'damage',T.bite);
  const angle=Math.atan2(p.y-enemy.y,p.x-enemy.x);
  p.x+=Math.cos(angle)*T.knockback;
  p.y+=Math.sin(angle)*T.knockback;
  moveInside(p);
}
export function updatePlayer(world,p,clock,action,dt) {
  const length=Math.max(1,Math.hypot(action.x,action.y));
  p.vx=action.x/length; p.vy=action.y/length;
  p.x+=p.vx*T.speed*dt; p.y+=p.vy*T.speed*dt;
  moveInside(p);
  if (action.x || action.y) p.angle=Math.atan2(action.y,action.x);
  if (action.aim !== undefined) p.angle=action.aim;
  p.immune=Math.max(0,p.immune-dt);
  p.swing=Math.max(0,p.swing-dt);
  if (action.swing && p.swing===0) {
    p.swing=T.swingTime;
    p.swingAngle=p.angle;
    p.hit=new Set();
    world.events.push('whoosh');
  }
  p.hunger=Math.max(0,p.hunger-T.hunger/T.hungerTime*(clock.phase==='night'?T.nightHunger:1)*dt);
  if (!p.hunger) {
    p.health-=T.starvation*dt;
    count(world,'damage',T.starvation*dt);
  }
  if (action.eat) eat(world,p);
  if (action.fire) fireAction(world,p,action.feed);
  if (action.select!==undefined) p.selected=action.select===p.selected ? -1 : action.select;
  if (action.place && place(world,p,p.selected,action.place)) p.selected=-1;
  const target=action.gather && gatherTarget(world,p);
  if (target!==p.target) {
    p.target=target; p.progress=0;
  }
  if (!target) return;
  p.progress+=dt;
  if (p.progress<T.gather-1e-8) return;
  p.progress=0;
  if (!target.kind) {
    target.hp=Math.min(T.wallHp,target.hp+T.repair);
    floater(world,'PALISADE REPAIRED',target.x,target.y-25,C.gold);
  } else {
    const [index,base,name]={tree:[0,2,'KINDLING'],bush:[1,1,'EMBERBERRY'],rock:[2,1,'STONE']}[target.kind];
    const amount=base+(world.random()<.35?1:0);
    p.inventory[index]+=amount;
    target.stock--;
    count(world,'gathered',amount);
    world.goals.gather=p.inventory[0]>=5 && p.inventory[1]>=1 && p.inventory[2]>=3 || world.goals.gather;
    floater(world,`+${amount} ${name}`,target.x,target.y-43,C.gold);
  }
  world.events.push('chop','pickup');
}
