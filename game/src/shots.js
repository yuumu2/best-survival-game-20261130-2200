import { T, distance } from './config.js';
import { placement } from './building.js';
import { gatherTarget } from './player.js';

const hearth={x:1200,y:765};
const wall={x:1195,y:665};
const home={x:1200,y:806};
const campside={x:1180,y:797};
const storesIndex={tree:0,bush:1,rock:2};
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
    const d=distance(p,campside);
    const a=target?Math.atan2(target.y-p.y,target.x-p.x):-1.57;
    tick({x:d>4?(campside.x-p.x)/d:0,y:d>4?(campside.y-p.y)/d:0,
      swing:target&&distance(target,p)<T.swingReach+15,aim:a});
  }
  if (name==='cover') {
    stock('tree',10);stock('bush',3);stock('rock',3);
    build(1,wall);walk({x:1146,y:805});
    while(scene.screen==='play' && (clock.phase!=='dusk'||clock.elapsed<11.2)) tick();
    tick({select:0});
    scene.mouse={x:hearth.x-scene.cam.x,y:hearth.y-scene.cam.y};
    return scene;
  }
  stock('tree',name==='day'?9:20);
  stock('rock',3);
  build(0,hearth);
  build(1,name==='night'?{x:1140,y:735}:wall);
  if (name==='day') {
    const tree=world.nodes.filter(n=>n.kind==='tree'&&n.stock).sort((a,b)=>distance(a,home)-distance(b,home))[0];
    walk({x:tree.x,y:tree.y+22});
    wait(1.78,{gather:true});
    return scene;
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
      if (low && clock.elapsed>37 && clock.elapsed<59.9) {
        const dissolves=world.floaters.filter(f=>f.text==='DISSOLVED +1').length;
        const off=world.wraiths.some(w=>w.x<scene.cam.x||w.x>scene.cam.x+T.viewW||w.y<scene.cam.y||w.y>scene.cam.y+T.viewH);
        const score=Math.min(2,dissolves)*5+(p.swing>0?3:0)+(off?2:0)+
          (world.wraiths.some(w=>w.chewing)?8:0)+Math.min(1,world.motes.length)*2+clock.elapsed/60;
        if(score>bestScore){bestScore=score;best=structuredClone({...scene,world:{...world,random:null}});}
      }
    }
    if(low) return best||scene;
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
