export const T = {
  width:2400, height:1600, viewW:1280, viewH:720, step:1/60, maxFrame:.25,
  day:75, dusk:12, night:60, nights:3, speed:224, gather:.9, reach:53,
  health:100, hunger:100, hungerTime:160, nightHunger:1.35, starvation:2,
  bite:12, immunity:.8, knockback:44, dawnHeal:10, rawFood:22, roastFood:45,
  radius:230, fuel:12, rainBurn:2, initialFuel:24, roastTime:2, fires:2,
  wallHp:40, wallWidth:100, wallDepth:20, repair:15, torchTime:45, torchRadius:110,
  spawn:4, cap:6, burnTime:2.5, moteFuel:4, swingTime:.36, swingReach:95,
  wraithSpeed:99, bruteSpeed:70, wraithHp:3, bruteHp:8, chew:11,
  counts:{tree:46,bush:16,rock:14}
};
export const stores = ['kindling','emberberry','stone','roasted berry'];
export const builds = [
  {name:'Campfire',cost:[5,0,3,0],recipe:'5 wood · 3 stone'},
  {name:'Palisade',cost:[3,0,0,0],recipe:'3 wood'},
  {name:'Torch',cost:[2,0,1,0],recipe:'2 wood · 1 stone'}
];
export const C = {
  ink:'#1a1822', deep:'#252231', bark:'#312327', barkLight:'#54373a',
  amber:'#ffb35e', gold:'#ffe3a0', ember:'#ff7548', cream:'#fff0ce',
  muted:'#c3a78d', moss:'#536948', paleMoss:'#839061', grass:'#667748',
  grassDark:'#394e3a', grassLight:'#8a8c56', pine:'#263e35', pineLight:'#3a5841',
  berry:'#f07169', berryDark:'#9d404d', rock:'#82827c', rockDark:'#535662',
  gloam:'#21172d', purple:'#715572', fog:'#a99bb8', red:'#ff6869', white:'#fff9e4'
};
export const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
