import { T, distance } from './config.js';
import { placement } from './building.js';
import { gatherTarget } from './player.js';
import { places } from './world.js';

const hearth={x:1200,y:765};
const wall={x:1195,y:665};
const home={x:1200,y:806};
const campside={x:1180,y:797};
const torchStand={x:1350,y:750};
const storesIndex={tree:0,bush:1,rock:2};
function frameShot(scene,zoom,x,y) {
  scene.cam.x+=x;
  scene.cam.y+=y;
  scene.cam.zoom=zoom;
  return scene;
}
function swingSubject(p,wraiths) {
  if (p.swing<T.swingTime*.25 || p.swing>T.swingTime*.78) return;
  const sign=places[0];
  const progress=1-p.swing/T.swingTime;
  const trail=Array.from({length:13},(_,i)=>{
    const angle=p.swingAngle-1.1+progress*.85+i/12*(1.55+progress*.15);
    return {x:p.x+Math.cos(angle)*55,y:p.y-10+Math.sin(angle)*55};
  });
  if (trail.some(point=>Math.abs(point.x-sign.x)<74 && Math.abs(point.y-sign.y)<25)) return;
  return wraiths.find(w=>{
    const dx=w.x-p.x, dy=w.y-p.y, range=Math.hypot(dx,dy);
    return range>76 && range<139 && Math.cos(Math.atan2(dy,dx)-p.swingAngle)>.8 &&
      !w.flash && (Math.abs(w.x-sign.x)>105 || w.y<sign.y-23 || w.y>sign.y+90) &&
      trail.every(point=>Math.abs(point.x-w.x)>35 || point.y<w.y-73 || point.y>w.y+9);
  });
}
export function stageShot(name,seed,rules) {
  const {newRun,stepRun,nextDay}=rules;
  const scene=newRun(seed);
  const {world,p,clock}=scene;
  const tick=(a)=>stepRun(scene,a);
  function wait(seconds,action={}) {
    for(let i=0;i<Math.round(seconds/T.step)&&scene.screen==='play';i++) tick(action);
  }
  function walk(point,action={}) {
    for (let i=0;i<1200 && distance(p,point)>2.5 && scene.screen==='play';i++) {
      const d=distance(p,point);
      tick({x:(point.x-p.x)/d,y:(point.y-p.y)/d,...action});
    }
  }
  function harvest(node,times=2) {
    const offset={x:node.x,y:node.y+21};
    walk(offset);
    if(gatherTarget(world,p)!==node) walk(node);
    wait(T.gather*Math.min(times,node.stock),{gather:true});
    tick();
  }
  function stock(kind,amount) {
    const index=storesIndex[kind];
    for(let i=0;i<30 && p.inventory[index]<amount && scene.screen==='play';i++) {
      const nodes=world.nodes.filter(n=>n.kind===kind&&n.stock).sort((a,b)=>distance(a,p)-distance(b,p));
      if (!nodes.length) break;
      harvest(nodes[0],1);
    }
  }
  function build(index,point) {
    walk({x:point.x,y:point.y+41});
    if (placement(world,p,index,point)) {
      tick({select:index});
      tick({place:point});
    }
  }
  function feedTo(target) {
    const fire=world.fires[0];
    for(let i=0;fire&&fire.fuel<target && p.inventory[0] && i<26;i++) tick({fire:true,feed:true});
  }
  function prep(food,wood) {
    stock('tree',wood);
    stock('bush',food);
    walk(campside);
  }
  function nourish() {
    if(p.hunger<55 && p.inventory[3]) tick({eat:true});
    else if(p.hunger<37 && p.inventory[1] && !world.fires[0].roasting) tick({eat:true});
    if(p.inventory[1] && p.inventory[3]<3 && !world.fires[0].roasting) tick({fire:true});
  }
  function fight(low=false) {
    const fire=world.fires[0];
    const target=world.wraiths.reduce((best,w)=>!best||distance(p,w)<distance(p,best)?w:best,null);
    if(fire.fuel<19 && p.inventory[0]) {tick({fire:true,feed:true});return;}
    if (!low) nourish();
    else if (p.hunger<5 && p.inventory[1] && clock.elapsed<51) tick({eat:true});
    const roastBeat=low&&([3,8].some(second=>clock.elapsed>second && clock.elapsed<second+.05));
    if (roastBeat && !world.fires[0].roasting) {
      tick({fire:true});
    }
    const stand=low&&clock.elapsed>46?torchStand:campside;
    if (low && clock.elapsed>46 && clock.elapsed<46.1 && !p.torch) {
      tick({select:2});
      tick({place:stand});
    }
    const d=distance(p,stand);
    const a=target?Math.atan2(target.y-p.y,target.x-p.x):-1.57;
    tick({x:d>4?(stand.x-p.x)/d:0,y:d>4?(stand.y-p.y)/d:0,
      swing:target&&distance(target,p)<T.swingReach+15,aim:a});
  }
  if (name==='cover') {
    stock('tree',10);stock('bush',3);stock('rock',3);
    build(1,wall);walk({x:1146,y:805});
    while(scene.screen==='play' && (clock.phase!=='dusk'||clock.elapsed<10.8)) tick();
    tick({select:0});
    tick({place:hearth});
    walk({x:1145,y:790});
    tick({fire:true});
    return scene;
  }
  stock('tree',name==='day'?9:20);
  stock('rock',name==='night'?4:3);
  build(0,hearth);
  build(1,name==='night'?{x:1140,y:735}:wall);
  if (name==='day') {
    const tree=world.nodes.filter(n=>n.kind==='tree'&&n.stock).sort((a,b)=>distance(a,home)-distance(b,home))[0];
    walk({x:tree.x,y:tree.y+22});
    wait(1.78,{gather:true});
    return frameShot(scene,1.23,118,68);
  }
  const low=name==='night';
  prep(low?3:8,low?8:16);
  while (scene.screen==='play') {
    if(clock.phase==='dusk'&&clock.elapsed>10) feedTo(44);
    if(!low && p.hunger<51 && p.inventory[1]) tick({eat:true});
    if(clock.phase==='night') break;
    tick();
  }
  for(let night=1;night<=T.nights;night++) {
    let bestScore=-1, best;
    while(scene.screen==='play' && clock.phase==='night') {
      fight(low);
      if (low && p.torch>0 && clock.elapsed<59.9) {
        const dissolves=world.floaters.filter(f=>f.text==='DISSOLVED +1').length;
        const off=world.wraiths.some(w=>w.x<scene.cam.x||w.x>scene.cam.x+T.viewW||w.y<scene.cam.y||w.y>scene.cam.y+T.viewH);
        const subject=swingSubject(p,world.wraiths);
        const score=(subject?28:0)+Math.min(2,dissolves)*3+(p.swing>0?2:0)+(off?1:0)+
          (world.wraiths.some(w=>w.chewing)?4:0)+clock.elapsed/60+
          Math.min(distance(p,hearth),190)/40+(p.inventory[3]>0?1:0);
        if(score>bestScore){bestScore=score;best=structuredClone({...scene,world:{...world,random:null}});}
      }
    }
    if(low) {
      return best?frameShot(best,1.16,323,-13):scene;
    }
    if(scene.screen!=='dawn' || night===T.nights) return scene;
    nextDay(scene);
    prep(10,night===1?19:14);
    while (scene.screen==='play' && clock.phase!=='night') {
      if((clock.phase==='dusk'&&clock.elapsed>8)||world.fires[0].fuel>0) {
        if(clock.phase==='dusk'&&clock.elapsed>8) feedTo(night===1?95:48);
        nourish();
      } else if(p.hunger<52 && p.inventory[1]) tick({eat:true});
      tick();
    }
  }
  return scene;
}
