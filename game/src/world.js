import { T, clamp, distance } from './config.js';
import { seeded } from './random.js';
export const places = [
  {x:1200,y:846,name:'THE OLD HEARTH'},
  {x:625,y:1115,name:'BERRY THICKET'},
  {x:1665,y:465,name:'THE SPLIT ROCK'}
];
export function clearing(seed) {
  const random = seeded(seed);
  const nodes = [];
  const add = (kind,x,y) => nodes.push({kind,x,y,stock:2,shape:random()});
  add('tree',1010,675);
  add('tree',930,735);
  add('tree',1078,600);
  add('tree',1265,619);
  add('bush',1125,728);
  add('bush',950,834);
  add('rock',1300,741);
  add('rock',1350,680);
  for (const [kind,count] of Object.entries(T.counts)) {
    while (nodes.filter(node => node.kind === kind).length < count) {
      const x = 185+random()*2030, y = 168+random()*1264;
      if (distance({x,y},places[0]) < 196 || nodes.some(n => distance(n,{x,y}) < 52)) continue;
      add(kind,x,y);
    }
  }
  const scatter = (count) => Array.from({length:count},() => ({
    x:random()*T.width,y:random()*T.height,a:random(),b:random()
  }));
  return {
    seed,random,nodes,grass:scatter(950),patches:scatter(90),trees:scatter(310),
    motes:[],floaters:[],fires:[],walls:[],wraiths:[],events:[],reports:[],
    feats:new Set(), goals:{fire:false,roast:false,gather:false},
    stats:trace(),total:trace(),time:0,spawnIn:0,spawnCount:0
  };
}
export function trace() {
  return {gathered:0,burned:0,eaten:0,dissolved:0,damage:0,uptime:0};
}
export function count(world,key,amount=1) {
  world.stats[key]+=amount;
  world.total[key]+=amount;
}
export function regrow(world) {
  for (const n of world.nodes) if (n.stock < 2 && world.random() < .84) n.stock++;
}
export function floater(world,text,x,y,color) {
  world.floaters.push({text,x,y,color,age:0});
}
export function advanceWorld(world,dt) {
  world.time+=dt;
  for (const item of world.floaters) item.age+=dt;
  world.floaters=world.floaters.filter(item => item.age < 1.65);
}
export function moveInside(entity) {
  entity.x=clamp(entity.x,120,T.width-120);
  entity.y=clamp(entity.y,110,T.height-110);
}
