import { T, clamp } from './config.js';
import { count } from './world.js';
export const emptyStores = () => [0,0,0,0];
export const affords = (inventory,cost) => cost.every((v,i) => inventory[i]>=v);
export function spend(inventory,cost) {
  if (!affords(inventory,cost)) return false;
  cost.forEach((v,i) => inventory[i]-=v);
  return true;
}
export function eat(world,player) {
  const index = player.inventory[3] ? 3 : 1;
  if (!player.inventory[index]) return;
  player.inventory[index]--;
  player.hunger=clamp(player.hunger+(index===3?T.roastFood:T.rawFood),0,T.hunger);
  count(world,'eaten');
  world.events.push('munch');
}
