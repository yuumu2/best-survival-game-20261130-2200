export function bindInput(canvas,gesture) {
  const keys=new Set(), pressed=new Set();
  const mouse={x:640,y:360,known:false};
  let click=false;
  const blocked=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space']);
  window.addEventListener('keydown',e=>{
    if (blocked.has(e.code)) e.preventDefault();
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
    gesture();
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{ keys.clear(); pressed.clear(); });
  function locate(e) {
    const rect=canvas.getBoundingClientRect();
    mouse.x=(e.clientX-rect.left)*canvas.width/rect.width;
    mouse.y=(e.clientY-rect.top)*canvas.height/rect.height;
    mouse.known=true;
  }
  canvas.addEventListener('pointermove',locate);
  canvas.addEventListener('pointerdown',e=>{ locate(e); click=true; gesture(); });
  return {
    mouse,
    read(camera,p) {
      const held=(...codes)=>codes.some(code=>keys.has(code));
      const once=(...codes)=>codes.some(code=>pressed.has(code));
      const index=['Digit1','Digit2','Digit3'].findIndex(code=>pressed.has(code));
      const point={x:mouse.x+camera.x,y:mouse.y+camera.y};
      const x=Number(held('KeyD','ArrowRight'))-Number(held('KeyA','ArrowLeft'));
      const y=Number(held('KeyS','ArrowDown'))-Number(held('KeyW','ArrowUp'));
      const action={
        x,y,gather:held('KeyE'),swing:held('Space'),fire:once('KeyF'),feed:held('ShiftLeft','ShiftRight'),
        eat:once('KeyQ'), select:index<0?undefined:index, place:click?point:undefined,
        aim:held('Space') && mouse.known ? Math.atan2(point.y-p.y,point.x-p.x):undefined,
        pause:once('KeyP','Escape'),confirm:once('Enter') || click,
        click, again:once('KeyR'),newSeed:once('KeyN'), title:once('KeyT')
      };
      click=false;
      pressed.clear();
      return action;
    }
  };
}
