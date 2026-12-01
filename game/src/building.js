import { T, C, builds, distance, clamp } from './config.js';
import { emberRain } from './clock.js';
import { affords, spend } from './inventory.js';
import { count, floater } from './world.js';
export const nearbyFire = (world,player) => world.fires.find(f => distance(f,player)<T.reach+14);
export const fireRadius = fire => fire.fuel > 0 ? T.radius*(.47+.53*clamp(fire.fuel/T.fuel,0,1)) : 0;
export function placement(world,p,index,point) {
  if (!builds[index] || !affords(p.inventory,builds[index].cost)) return false;
  if (index===2) return p.torch<=0;
  if (index===0 && world.fires.length>=T.fires) return false;
  return distance(p,point)<=170 && point.x>155 && point.x<T.width-155 &&
    point.y>130 && point.y<T.height-130 &&
    [...world.fires,...world.walls].every(b => distance(b,point)>58);
}
export function place(world,p,index,point) {
  if (!placement(world,p,index,point)) return false;
  spend(p.inventory,builds[index].cost);
  if (index===0) world.fires.push({...point,fuel:0,burned:0,roasting:0});
  if (index===1) world.walls.push({...point,hp:T.wallHp});
  if (index===2) p.torch=T.torchTime;
  world.events.push('pickup');
  return true;
}
export function fireAction(world,p,feedFirst=false) {
  const fire=nearbyFire(world,p);
  if (!fire) return;
  if (!feedFirst && fire.fuel>0 && p.inventory[1] && fire.roasting<=0) {
    p.inventory[1]--;
    fire.roasting=T.roastTime;
    return;
  }
  if (!p.inventory[0]) return;
  p.inventory[0]--;
  fire.fuel+=fire.fuel>0 ? T.fuel : T.initialFuel;
  world.goals.fire=true;
  world.feats.add('First Fire');
  world.events.push('pickup');
}
export function updateBuildings(world,p,clock,dt) {
  if (clock.phase==='night' && world.fires.some(f => f.fuel>0)) count(world,'uptime',dt);
  for (const f of world.fires) {
    const used=Math.min(f.fuel,dt*(emberRain(clock)?T.rainBurn:1));
    f.fuel-=used;
    f.burned+=used;
    while (f.burned>=T.fuel-1e-8) {
      f.burned-=T.fuel;
      count(world,'burned');
    }
    if (f.roasting<=0 || !used) continue;
    f.roasting-=dt;
    if (f.roasting<=1e-8) {
      f.roasting=0;
      p.inventory[3]++;
      world.goals.roast=true;
      floater(world,'+1 ROASTED BERRY',f.x,f.y-26,C.gold);
      world.events.push('pickup');
    }
  }
  p.torch=Math.max(0,p.torch-dt);
  for (const m of world.motes) {
    m.life-=dt;
    m.age+=dt;
    const fire=world.fires.filter(f => f.fuel>0).sort((a,b)=>distance(a,m)-distance(b,m))[0];
    if (!fire) continue;
    const d=distance(m,fire);
    if (d<12) {
      fire.fuel+=T.moteFuel;
      m.life=0;
    } else {
      m.x+=(fire.x-m.x)/d*132*dt;
      m.y+=(fire.y-m.y)/d*132*dt;
    }
  }
  world.motes=world.motes.filter(m => m.life>0);
  world.walls=world.walls.filter(w => w.hp>0);
}
