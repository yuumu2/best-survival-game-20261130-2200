import { T, clamp } from './config.js';
export const makeClock = () => ({phase:'day',elapsed:0,night:1});
export const phaseDuration = clock => T[clock.phase] || T.night;
export const emberRain = clock => clock.phase === 'night' && clock.night === 2;
export function setPhase(clock,phase) {
  clock.phase=phase;
  clock.elapsed=0;
}
export function tickClock(clock,dt) {
  if (clock.phase === 'dawn') return;
  clock.elapsed+=dt;
  if (clock.elapsed + 1e-8 < phaseDuration(clock)) return;
  setPhase(clock,{day:'dusk',dusk:'night',night:'dawn'}[clock.phase]);
  return clock.phase;
}
export function lightLevel(clock) {
  const progress = clamp(clock.elapsed/phaseDuration(clock),0,1);
  if (clock.phase === 'day') return 1-.12*progress;
  if (clock.phase === 'dusk') return .88-.69*progress;
  if (clock.phase === 'dawn') return .93;
  return .19-.05*Math.sin(Math.PI*progress)+.06*progress;
}
export function countdown(clock) {
  const seconds=Math.max(0,Math.ceil(phaseDuration(clock)-clock.elapsed-1e-7));
  return `${{day:'DUSK IN',dusk:'NIGHT IN',night:'DAWN IN'}[clock.phase] || 'DAWN'} ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
}
