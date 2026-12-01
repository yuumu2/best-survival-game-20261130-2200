import { T,C,builds,stores,clamp,distance } from './config.js';
import { countdown,lightLevel,phaseDuration,emberRain } from './clock.js';
import { fireRadius,nearbyFire,placement } from './building.js';
import { affords } from './inventory.js';
import { gatherTarget } from './player.js';
import { places } from './world.js';
import { treeline, wraithIntent } from './wraiths.js';

const W=T.viewW,H=T.viewH,TAU=Math.PI*2;
const rgba=(hex,a)=>hex+Math.round(clamp(a,0,1)*255).toString(16).padStart(2,'0');
const hash=n=>{const k=Math.sin(n*127.1+311.7)*43758.5453;return k-Math.floor(k);};
const air={
  dusk:['#bd5942','#84445a','#30253e'],
  night:['#101e41','#192d4d','#101728'],
  dawn:['#ffe1a7','#f5bc82','#c09b72'],
  mist:'#9ab7d5', stars:'#dceaff', halo:'#b18dd5',
  outline:'#151b23', wraith:'#100e1b'
};
const vigilCounts=`${T.nights} NIGHTS · ${stores.length} STORES · ${builds.length} BUILDS · 2 GLOAM KINDS`;
export const endButtons=[
  {x:329,y:562,w:202,h:46,label:'↵  AGAIN'},
  {x:539,y:562,w:202,h:46,label:'N  NEW HOLLOW'},
  {x:749,y:562,w:202,h:46,label:'T  TITLE'}
];
export function renderer(canvas) {
  const g=canvas.getContext('2d'), shade=document.createElement('canvas');
  shade.width=W; shade.height=H;
  const s=shade.getContext('2d');
  function poly(points,color,outline,width=2.5) {
    g.fillStyle=color; g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.closePath();g.fill();
    if (outline) line([...points,points[0]],outline,width);
  }
  function line(points,color,width=1) {
    g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  }
  function oval(x,y,rx,ry,color) {
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill();
  }
  function arc(x,y,r,start,end,color,width) {
    g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.beginPath();g.arc(x,y,r,start,end);g.stroke();
  }
  function text(value,x,y,size=13,color=C.cream,align='left',face='system-ui',weight=700) {
    g.font=`${weight} ${size}px ${face}`;g.fillStyle=color;g.textAlign=align;
    g.textBaseline='alphabetic';g.fillText(value,x,y);
  }
  function serif(value,x,y,size,color=C.cream,align='left') {
    text(value,x,y,size,color,align,'Georgia',700);
  }
  function glow(x,y,r,color,strength=1) {
    const grad=g.createRadialGradient(x,y,1,x,y,r);
    grad.addColorStop(0,rgba(color,strength));grad.addColorStop(1,rgba(color,0));
    oval(x,y,r,r,grad);
  }
  function panel(x,y,w,h,alpha=.95) {
    poly([[x+8,y],[x+w-8,y],[x+w,y+8],[x+w,y+h-8],[x+w-8,y+h],[x+8,y+h],[x,y+h-8],[x,y+8]],rgba(C.bark,alpha));
    line([[x+8,y+.5],[x+w-8,y+.5],[x+w-.5,y+8],[x+w-.5,y+h-8],[x+w-8,y+h-.5],[x+8,y+h-.5],[x+.5,y+h-8],[x+.5,y+8],[x+8,y+.5]],rgba(C.muted,.44));
    line([[x+9,y+4],[x+w-9,y+4]],rgba(C.cream,.09));
  }
  function rule(x,y,w) { line([[x,y],[x+w,y]],rgba(C.muted,.31)); }
  function diamond(x,y,r,color) {poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],color);}
  function icon(index,x,y,scale=1) {
    g.save();g.translate(x,y);g.scale(scale,scale);
    if (index===0) {
      line([[-8,6],[8,-7]],C.muted,6);line([[-9,-3],[7,7]],C.amber,5);
      line([[-4,-1],[2,3]],C.barkLight,1);
    } else if (index===2) {
      poly([[-10,4],[-6,-6],[4,-9],[10,-2],[9,6],[-3,9]],C.rock);
      poly([[-10,4],[2,3],[10,-2],[9,6],[-3,9]],C.rockDark);
    } else if (index===1 || index===3) {
      oval(-4,2,6,7,index===1?C.berryDark:C.ember);oval(5,1,6,7,index===1?C.berry:C.amber);
      line([[0,-4],[3,-10],[8,-11]],C.paleMoss,2);oval(6,-2,2,1,C.cream);
    } else if (index===4) {
      poly([[0,9],[-10,0],[-9,-6],[-4,-9],[0,-5],[4,-9],[9,-6],[10,0]],C.berry);
    } else {
      poly([[-7,8],[-9,-2],[-3,-8],[5,-9],[9,-5],[9,4],[5,8]],C.amber);
      line([[-5,4],[3,4],[6,-1]],C.barkLight,2);
    }
    g.restore();
  }
  function pine(x,y,scale,shape,stock=2,back=false) {
    g.save();g.translate(x,y);g.scale(scale,scale);
    oval(17,10,49,21,rgba(C.ink,.17));oval(1,4,33,10,rgba(C.ink,.2));
    if (!stock) {
      poly([[-14,4],[-9,-20],[10,-21],[14,4],[3,13]],C.barkLight);
      oval(0,-20,10,5,C.muted);oval(0,-20,6,3,C.barkLight);
      g.restore();return;
    }
    poly([[-8,8],[-5,-73],[8,-79],[11,7],[0,13]],C.barkLight);
    line([[0,-42],[0,4]],C.muted,2);
    const bend=(shape-.5)*20;
    for (let tier=0;tier<4;tier++) {
      const base=-20-tier*24, span=49-tier*9;
      poly([[bend,base-69],[-span*.68,base-27],[-span,base-5],[-span*.42,base-8],[-span*.34,base+2],
        [0,base-3],[span*.45,base+7],[span*.52,base-3],[span,base+3],[span*.66,base-18]],back?C.pine:C.grassDark,rgba(air.outline,.72),2.1);
      poly([[bend,base-64],[-span*.64,base-25],[-span*.89,base-7],[-span*.2,base-21],[0,base-12],[bend+8,base-37]],C.pineLight);
      poly([[bend,base-69],[span*.66,base-18],[span,base+3],[span*.52,base-3],
        [span*.45,base+7],[0,base-3],[span*.16,base-31]],rgba(C.ink,.28));
      line([[-span*.62,base-17],[-span*.3,base-23],[-span*.15,base-32]],rgba(C.paleMoss,.52),2);
    }
    g.restore();
  }
  function bush(n) {
    oval(n.x,n.y+6,33,13,rgba(C.ink,.25));
    for (let i=0;i<9;i++) {
      const a=i*2.4,x=n.x+Math.cos(a)*(12+i*1.4),y=n.y-8+Math.sin(a)*(9+i);
      if (n.stock) {
        oval(x,y,13,9,i%2?C.moss:C.grassDark);
        line([[x-9,y-1],[x-2,y-6],[x+5,y-5]],rgba(C.paleMoss,.62),2);
        if (i<n.stock*4) {oval(x+3,y,4,3,C.berryDark);oval(x+2,y-1,2,2,C.berry);}
      } else line([[n.x,n.y+6],[x,y-5],[x-6,y-8]],C.barkLight,2);
    }
  }
  function rock(n) {
    const {x,y}=n;
    oval(x+4,y+3,38,16,rgba(C.ink,.2));
    poly([[x-35,y-1],[x-25,y-26],[x-3,y-36],[x+23,y-29],[x+33,y-10],[x+24,y+9],[x-12,y+14]],C.rockDark);
    poly([[x-34,y-1],[x-25,y-25],[x-3,y-36],[x+23,y-29],[x+31,y-11],[x+6,y-4],[x-13,y-7]],C.rock);
    poly([[x-25,y-24],[x-3,y-35],[x+13,y-29],[x-1,y-22],[x-18,y-18]],C.muted);
    line([[x-35,y+8],[x-29,y+3],[x-19,y+8],[x-14,y+12]],C.paleMoss,3);
    if (!n.stock) line([[x-7,y-34],[x-3,y-25],[x-12,y-12],[x+1,y-3],[x-3,y+11]],C.ink,3);
  }
  const signWidth=place=>place.name.length*7.6+27;
  function signFits(place,cam) {
    const {x,y}=place, w=signWidth(place);
    const sx=x-cam.x, sy=y-cam.y;
    const zoom=cam.zoom||1;
    return (sx-w/2)*zoom>=8 && (sx+w/2)*zoom<=W-8 &&
      (sy-13)*zoom>=8 && (sy+29)*zoom<=H-8;
  }
  function sign(place) {
    const {x,y,name}=place, w=signWidth(place);
    line([[x-w/2+12,y],[x-w/2+12,y+25],[x-w/2+18,y+26]],C.bark,5);
    line([[x+w/2-12,y],[x+w/2-12,y+25]],C.bark,5);
    poly([[x-w/2,y-13],[x+w/2-5,y-13],[x+w/2,y-6],[x+w/2-3,y+10],[x-w/2+3,y+12]],C.bark);
    line([[x-w/2+4,y-10],[x+w/2-6,y-10]],C.muted);
    text(name,x,y+4,12,C.gold,'center');
  }
  function campfire(f,time) {
    const {x,y}=f;
    oval(x,y+4,43,24,rgba(C.ink,.36));
    oval(x,y,30,17,C.bark);
    for (let i=0;i<12;i++) {
      const a=i*TAU/12;
      const sx=x+Math.cos(a)*28,sy=y+Math.sin(a)*15,r=6+i%3;
      poly([[sx-r,sy+2],[sx-r+2,sy-4],[sx+1,sy-6],[sx+r,sy-2],
        [sx+r-1,sy+4],[sx,sy+6]],i%2?C.rock:C.rockDark);
      line([[sx-r+3,sy-3],[sx+1,sy-5],[sx+r-2,sy-2]],rgba(f.fuel?C.amber:C.muted,.78),1.5);
    }
    line([[x-15,y+5],[x+14,y-6]],C.muted,5);
    line([[x-11,y-9],[x+12,y+5]],C.barkLight,6);
    if (!f.fuel) return;
    const wave=Math.sin(time*11);
    glow(x,y-12,48,C.ember,.36);
    for (let i=0;i<9;i++) {
      const a=i*TAU/9;
      oval(x+Math.cos(a)*18,y+Math.sin(a)*9,2.4,1.4,i%3?C.ember:C.gold);
    }
    poly([[x-17,y],[x-20,y-13],[x-10,y-30],[x-4,y-19],[x+wave*6,y-46],[x+12,y-25],[x+19,y-16],[x+15,y]],C.ember);
    poly([[x-10,y],[x-11,y-12],[x-4,y-20],[x+1,y-13],[x+6+wave*3,y-31],[x+12,y-11],[x+9,y]],C.amber);
    poly([[x-4,y],[x-5,y-8],[x+1,y-14],[x+6,y-7],[x+4,y]],C.gold);
    line([[x-1,y-3],[x+2,y-10],[x+1+wave*2,y-15]],C.white,2.4);
  }
  function wall(w) {
    const {x,y}=w;
    oval(x,y+9,58,17,rgba(C.ink,.28));
    for (let i=0;i<9;i++) {
      const dx=x-49+i*11,dy=y+(i%2)*3;
      poly([[dx,dy+11],[dx,dy-18],[dx+5,dy-30-i%3*3],[dx+10,dy-20],[dx+10,dy+9]],i%2?C.barkLight:C.bark,air.outline,1.7);
      line([[dx+2,dy+5],[dx+2,dy-16],[dx+5,dy-25]],C.muted,1.4);
      line([[dx+1,dy-19],[dx+5,dy-29-i%3*3],[dx+9,dy-20]],rgba(C.gold,.87),2);
    }
    line([[x-49,y-7],[x+49,y-7]],C.bark,4);
    if (w.hp<T.wallHp) {
      line([[x+12,y-21],[x+8,y-12],[x+16,y-4],[x+10,y+5]],C.ink,2);
      for (let i=0;i<5;i++) oval(x-16+i*8,y-43,2.5,2.5,i*8<w.hp?C.amber:C.bark);
    }
  }
  function wren(p,time,night=false) {
    const {x,y}=p,walk=Math.sin(time*14)*4*Math.min(1,Math.hypot(p.vx,p.vy));
    g.save();g.translate(x,y);
    oval(1,4,23,12,rgba(C.ink,.43));
    oval(0,6,13,1,rgba(C.ink,.82));
    if (p.immune>0 && Math.floor(p.immune*18)%2) g.globalAlpha=.66;
    line([[-8,-4],[-10,4+walk]],C.bark,7);line([[7,-4],[8,4-walk]],C.bark,7);
    poly([[-11,-30],[9,-31],[16,-14],[21,-4],[3,-7],[-5,-2],[-19,-8]],p.immune>0?C.red:C.berryDark,air.outline,3);
    poly([[-10,-26],[-14,-11],[-5,-5],[2,-20],[13,-10],[10,-30]],C.ember);
    poly([[-15,-28],[-13,-42],[-3,-49],[9,-46],[17,-36],[13,-23],[-6,-21]],C.amber,air.outline,3);
    poly([[-7,-32],[-3,-41],[7,-41],[13,-34],[10,-25],[0,-24]],C.bark);
    poly([[1,-34],[10,-34],[10,-27],[5,-25],[1,-27]],C.muted);
    oval(8,-32,1.4,1.4,C.ink);
    line([[-12,-38],[-6,-45],[1,-46]],C.gold,2);
    if (night) {
      line([[-16,-32],[-15,-42],[-4,-50],[9,-47]],rgba(C.gold,.84),2.3);
      line([[-17,-10],[-14,-22]],rgba(C.amber,.72),2.3);
    }
    const a=p.swing>0?p.swingAngle:p.angle;
    const bx=Math.cos(a)*24,by=Math.sin(a)*17-18;
    line([[7,-15],[bx,by]],C.bark,5);
    glow(bx,by,26,C.ember,.65);diamond(bx,by,6,C.cream);
    if (p.torch>0) {
      const flicker=Math.sin(time*15)*3;
      line([[-10,-15],[-29,-22]],C.berryDark,5);
      line([[-24,-11],[-31,-41]],C.bark,5);
      line([[-25,-12],[-31,-39]],C.muted,1.5);
      glow(-31,-44,23,C.ember,.49);
      poly([[-36,-36],[-42,-44],[-33+flicker,-62],[-24,-45],[-22,-39],[-28,-35]],C.ember,air.outline,2);
      poly([[-34,-36],[-36,-41],[-30+flicker*.5,-54],[-26,-42],[-28,-37]],C.gold);
    }
    g.restore();
  }
  function swingTrail(p) {
    if (p.swing<=0) return;
    const phase=1-p.swing/T.swingTime, a=p.swingAngle;
    arc(p.x,p.y-10,53,a-1.1+phase*.85,a+.45+phase,C.ember,9);
    arc(p.x,p.y-10,55,a-.92+phase*.85,a+.43+phase,C.gold,3);
  }
  function wraith(w,time,silhouette=false,near=false) {
    const {x,y}=w,sc=w.brute?1.77:1;
    g.save();g.translate(x,y);g.scale(sc,sc);
    const wave=Math.sin(time*4+(w.index||0))*5;
    oval(0,0,29,12,rgba(C.gloam,.43));
    oval(0,3,17,1,rgba(C.ink,.76));
    glow(0,-34,55,air.halo,silhouette?.49:near?.59:.38);
    if (silhouette) g.globalAlpha=.93;
    if (w.heat>0) glow(0,-26,48,C.ember,.16+w.heat*.15);
    poly([[-11,-60],[-1,-69],[13,-63],[17,-48],[29+wave,-20],[25,3],[15,-10],[6,4],
      [-2,-8],[-15,3],[-13,-13],[-27,0],[-23,-24],[-12,-46]],w.flash?C.purple:air.wraith,air.outline,2.7);
    poly([[-9,-58],[-4,-65],[-19,-26],[-15,-15],[-10,-26],[-3,-50]],rgba(C.purple,.72));
    line([[-18,-17],[-13,-42],[-9,-59],[-1,-67],[11,-62]],rgba(air.halo,near?.92:.73),near?3.8:3.2);
    line([[15,-42],[19,-29],[20+wave,-14]],rgba(air.halo,.32),2.1);
    if (w.brute) {
      line([[-8,-58],[-20,-74],[-19,-91],[-26,-95]],C.gloam,5);
      line([[9,-58],[23,-75],[22,-91],[30,-98]],C.gloam,5);
      line([[-20,-80],[-30,-82],[-34,-89]],C.gloam,4);
      line([[24,-79],[34,-83],[34,-91]],C.gloam,4);
    }
    glow(2,-50,24,C.ember,.38);oval(-4,-50,3.6,2.4,C.gold);oval(7,-50,3.6,2.4,C.amber);
    if (w.heat>0) for(let i=0;i<5;i++) diamond(Math.sin(time*5+i)*22,-12-i*10,1.7,C.gold);
    g.restore();
  }
  function terrain(world,cam) {
    const visible=(o,pad=110)=>o.x>cam.x-pad&&o.x<cam.x+W+pad&&o.y>cam.y-pad&&o.y<cam.y+H+pad;
    g.fillStyle=C.grass;g.fillRect(cam.x,cam.y,W,H);
    for (const p of world.patches) if (visible(p,250)) {
      const grad=g.createRadialGradient(p.x,p.y,4,p.x,p.y,90+p.a*130);
      grad.addColorStop(0,rgba(p.b>.42?C.grassLight:C.grassDark,.49));grad.addColorStop(1,'#00000000');
      oval(p.x,p.y,90+p.a*130,63+p.a*55,grad);
      if (p.b>.65) {
        const x=p.x+p.a*36,y=p.y-17;
        line([[x-43,y+7],[x-15,y+2],[x+9,y],[x+30,y+3]],rgba(C.grassLight,.31),2);
        line([[x-21,y+13],[x-1,y+10],[x+23,y+10],[x+38,y+12]],rgba(C.grassLight,.24),1.5);
      }
    }
    const hearth=places[0];
    oval(hearth.x,hearth.y,244,163,rgba(C.muted,.13));
    oval(hearth.x,hearth.y,123,85,rgba(C.muted,.18));
    for (let i=0;i<42;i++) {
      const a=i*TAU/42,r=100+hash(i)*43;
      oval(hearth.x+Math.cos(a)*r,hearth.y+Math.sin(a)*r*.68,2+hash(i+9)*5,2,rgba(C.barkLight,.32));
    }
    for (const p of world.grass) if (visible(p) && distance(p,hearth)>96) {
      const a=4+p.a*13;
      line([[p.x-5,p.y+3],[p.x-7,p.y-a*.44],[p.x-1,p.y+1],[p.x,p.y-a],[p.x+3,p.y]],rgba(p.b>.55?C.paleMoss:C.grassDark,.72),1.5);
      if(p.a>.93) oval(p.x,p.y-a,2,2,C.gold);
    }
    const border=world.trees.filter(o=>visible(o,180)&&(o.x<175||o.x>T.width-175||o.y<216||o.y>T.height-145||(o.y>410&&o.y<515&&o.a>.47)));
    return [visible,border];
  }
  function lights(world,p,clock,cam,nearest) {
    const zoom=cam.zoom||1;
    const dark=1-lightLevel(clock);
    const {phase}=clock;
    const sources=world.fires.filter(f=>f.fuel>0).map(f=>({...f,r:fireRadius(f),warmth:1}));
    if (p.torch>0) sources.push({x:p.x-31,y:p.y-25,r:T.torchRadius,warmth:.7});
    s.clearRect(0,0,W,H);
    const ambient=s.createLinearGradient(0,0,0,H);
    const colors=air[phase] || air.night;
    const weight=phase==='dawn'?[.66,.30,.09]:phase==='dusk'?
      [.71,.56,.82].map(a=>a*dark):[.90,.79,.94].map(a=>a*dark);
    ambient.addColorStop(0,rgba(colors[0],weight[0]));
    ambient.addColorStop(.53,rgba(colors[1],weight[1]));
    ambient.addColorStop(1,rgba(colors[2],weight[2]));
    s.fillStyle=ambient;s.fillRect(0,0,W,H);
    if (phase==='night') for (const x of [0,W]) {
      const y=H*.73,radius=W*.20;
      const mist=s.createRadialGradient(x,y,1,x,y,radius);
      mist.addColorStop(0,rgba(air.mist,.12));
      mist.addColorStop(.48,rgba(air.mist,.055));
      mist.addColorStop(1,rgba(air.mist,0));
      s.fillStyle=mist;s.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
    s.globalCompositeOperation='destination-out';
    if (phase==='night' && zoom>1 && nearest) {
      const patch=world.patches.find(p=>distance(p,nearest)<105 && p.b>.42);
      if (patch) {
        const x=(nearest.x+(patch.x-nearest.x)*.22-cam.x)*zoom;
        const y=(patch.y-38-cam.y)*zoom;
        const radius=72*zoom;
        const clearing=s.createRadialGradient(x,y,1,x,y,radius);
        clearing.addColorStop(0,'#ffffffde');
        clearing.addColorStop(.45,'#ffffffa8');
        clearing.addColorStop(1,'#ffffff00');
        s.fillStyle=clearing;s.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
    }
    for (const l of sources) {
      const x=(l.x-cam.x)*zoom,y=(l.y-cam.y)*zoom;
      const radius=l.r*.93;
      const light=s.createRadialGradient(x,y,1,x,y,radius);
      light.addColorStop(0,'#ffffff');
      light.addColorStop(.40,'#ffffffb9');
      light.addColorStop(.76,'#ffffff62');
      light.addColorStop(1,'#ffffff00');
      s.fillStyle=light;s.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
    s.globalCompositeOperation='source-over';
    g.drawImage(shade,0,0);
    g.globalCompositeOperation='screen';
    for (const l of sources) {
      const x=(l.x-cam.x)*zoom,y=(l.y-cam.y)*zoom;
      const strength=l.warmth*(.12+.37*dark);
      const radius=l.r*.82;
      const warm=g.createRadialGradient(x,y,1,x,y,radius);
      warm.addColorStop(0,rgba(C.gold,strength));
      warm.addColorStop(.32,rgba(C.amber,strength*.69));
      warm.addColorStop(.68,rgba(C.ember,strength*.30));
      warm.addColorStop(1,rgba(C.ember,0));
      oval(x,y,radius,radius,warm);
    }
    g.globalCompositeOperation='source-over';
  }
  function nightStars(seed) {
    const field=(seed%65521)*31;
    for (let i=0;i<62;i++) {
      const x=hash(field+i*2)*W, y=hash(field+i*2+1)*H*.28;
      const size=.55+hash(field+i+229)*1.15;
      const color=rgba(air.stars,(1-y/(H*.34))*(.18+size*.19));
      if (i%13===0) diamond(x,y,size+1,color);
      else oval(x,y,size,size,color);
    }
  }
  function vignette() {
    const edge=g.createRadialGradient(W/2,H/2,H*.49,W/2,H/2,Math.hypot(W,H)/2);
    edge.addColorStop(0,rgba(C.ink,0));
    edge.addColorStop(.62,rgba(C.ink,.025));
    edge.addColorStop(1,rgba('#0c0d18',.13));
    g.fillStyle=edge;g.fillRect(0,0,W,H);
  }
  function particles(world,p,clock,cam) {
    const time=world.time;
    for (const f of world.fires) if (f.fuel>0) {
      const offset=hash(f.x*17+f.y*41+(world.seed%65521))*127;
      for (let i=0;i<33;i++) {
        const key=offset+i, spread=hash(key+4)-.5;
        const age=(time*(.24+hash(key)*.32)+hash(key+25))%1;
        const x=f.x+spread*(24+age*116)+Math.sin(age*7+key)*age*16;
        const y=f.y-22-age*(105+hash(key+54)*72);
        const fade=(1-age)**1.45*Math.min(1,age*15);
        const size=.65+hash(key+9)*1.55;
        if (i%5===0) glow(x,y,size*4,C.ember,fade*.45);
        oval(x,y,size,size,rgba(i%4?C.amber:C.gold,fade));
      }
    }
    if (clock.phase==='night' || clock.phase==='dusk') for(let i=0;i<45;i++) {
      const x=cam.x+hash(i+82)*W+Math.sin(time*.7+i)*18;
      const y=cam.y+hash(i+131)*H+Math.cos(time+i)*10;
      const a=.12+.56*Math.max(0,Math.sin(time*1.6+i));
      oval(x,y,1.5,1.5,rgba(C.gold,a));
    }
    if (emberRain(clock)) for(let i=0;i<135;i++) {
      const x=cam.x+(hash(i+31)*W+time*(25+hash(i)*55))%W;
      const y=cam.y+(hash(i+89)*H+time*(40+hash(i)*70))%H;
      line([[x-6,y-7],[x,y]],rgba(i%2?C.ember:C.amber,.55),1.25);
    }
    for (const m of world.motes) {
      glow(m.x,m.y-9,18,C.amber,.7);
      diamond(m.x,m.y-9,4,C.gold);
    }
  }
  function ghost(scene) {
    const {world,p,cam,mouse}=scene;
    if (p.selected<0 || !mouse) return;
    const point={x:mouse.x+cam.x,y:mouse.y+cam.y};
    const color=placement(world,p,p.selected,point)?C.gold:C.red;
    g.save();g.globalAlpha=.54;
    if (p.selected===0) campfire({...point,fuel:0},world.time);
    if (p.selected===1) wall({...point,hp:T.wallHp});
    if (p.selected===2) glow(p.x,p.y,T.torchRadius,C.amber,.5);
    g.setLineDash([5,5]);arc(point.x,point.y,p.selected===0?43:29,0,TAU,color,2);g.setLineDash([]);
    g.restore();
  }
  function drawWorld(scene,showLabels) {
    const {world,p,clock,cam}=scene;
    const zoom=cam.zoom||1;
    const night=clock.phase==='night';
    const nearest=world.wraiths.reduce((a,b)=>!a || distance(p,b)<distance(p,a)?b:a,null);
    const visibleSigns=showLabels?places.filter(place=>signFits(place,cam)):[];
    g.save();g.scale(zoom,zoom);g.translate(-cam.x,-cam.y);
    const [visible,border]=terrain(world,cam);
    swingTrail(p);
    for (const mote of world.motes) if (mote.age<.75) {
      g.save();g.globalAlpha=(1-mote.age/.75)*.73;
      wraith({...mote.echo,heat:2},world.time);g.restore();
    }
    const items=[
      ...border.map(o=>({y:o.y,draw:()=>pine(o.x,o.y,.75+o.a*.79,o.b,2,true)})),
      ...world.nodes.filter(o=>visible(o,175)).map(n=>({y:n.y,draw:()=> {
        if (n.kind==='tree') pine(n.x,n.y,.84+n.shape*.38,n.shape,n.stock);
        if (n.kind==='bush') bush(n);
        if (n.kind==='rock') rock(n);
      }})),
      ...visibleSigns.map(o=>({y:o.y+20,draw:()=>sign(o)})),
      ...world.fires.map(f=>({y:f.y,draw:()=>campfire(f,world.time)})),
      ...world.walls.map(o=>({y:o.y,draw:()=>wall(o)})),
      {y:p.y,draw:()=>wren(p,world.time,night)}
    ];
    if (clock.phase==='dusk') for (let i=0;i<3;i++) {
      const pos=treeline(world,p,i);
      const appear=clock.elapsed/phaseDuration(clock);
      const approach=([.42,.69,.47][i])+.14*appear;
      const o={x:pos.x+(1200-pos.x)*approach,y:pos.y+(800-pos.y)*approach,index:i};
      items.push({y:o.y,draw:()=>wraith(o,world.time,true)});
    }
    items.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
    g.restore();
    lights(world,p,clock,cam,nearest);
    if (clock.phase==='night') nightStars(world.seed);
    g.save();g.scale(zoom,zoom);g.translate(-cam.x,-cam.y);
    particles(world,p,clock,cam);
    if (clock.phase==='dusk' || p.swing>0 || p.immune>0) wren(p,world.time,night);
    for (const w of world.wraiths) wraith(w,world.time,false,night&&w===nearest);
    ghost(scene);
    if (p.target && p.progress) {
      arc(p.target.x,p.target.y-10,28,0,TAU,rgba(C.bark,.75),6);
      arc(p.target.x,p.target.y-10,28,-Math.PI/2,-Math.PI/2+TAU*p.progress/T.gather,C.gold,3);
    }
    const margin=8;
    for (const f of showLabels?world.floaters:[]) {
      g.font='700 23px system-ui';
      const width=Math.ceil(g.measureText(f.text).width)+20;
      const x=clamp(f.x-cam.x,margin/zoom+width/2,(W-margin)/zoom-width/2)+cam.x;
      const top=cam.y+margin/zoom+28, bottom=cam.y+(H-margin)/zoom-8;
      let y=clamp(f.y-f.age*24,top,bottom);
      for (const place of visibleSigns) {
        if (Math.abs(x-place.x)>=(width+signWidth(place))/2 || y+8<=place.y-13 || y-28>=place.y+12) continue;
        const below=place.y+44;
        y=below<=bottom ? below : place.y-25;
      }
      g.globalAlpha=clamp((1.65-f.age)*2,0,1);
      panel(x-width/2,y-28,width,36,.94);text(f.text,x,y,23,f.color,'center');
      g.globalAlpha=1;
    }
    g.restore();
  }
  function vital(x,y,label,value,color,index,flash) {
    icon(index,x+9,y-5,.82);
    text(label,x+28,y,18,C.cream);text(Math.max(0,Math.ceil(value)),x+205,y,25,flash?C.red:color,'right');
    g.fillStyle=rgba(C.ink,.83);g.fillRect(x+28,y+7,177,6);
    g.fillStyle=flash?C.red:color;g.fillRect(x+28,y+7,177*clamp(value/100,0,1),6);
  }
  function dial(clock) {
    panel(506,18,268,86);
    const x=548,y=60;
    arc(x,y,23,0,TAU,rgba(C.muted,.35),2);
    arc(x,y,23,-Math.PI/2,-Math.PI/2+TAU*clamp(clock.elapsed/phaseDuration(clock),.02,1),C.amber,3);
    if (clock.phase==='night') {oval(x,y,11,11,C.gold);oval(x+5,y-4,10,10,C.bark);}
    else {
      oval(x,y,7,7,C.amber);
      for(let i=0;i<8;i++) line([[x+Math.cos(i*TAU/8)*10,y+Math.sin(i*TAU/8)*10],[x+Math.cos(i*TAU/8)*14,y+Math.sin(i*TAU/8)*14]],C.amber,1.2);
    }
    text(`${clock.phase.toUpperCase()} ${clock.night} / ${T.nights}`,586,53,25,C.gold);
    text(countdown(clock),586,82,24,C.cream);
  }
  function prompt(scene) {
    const {world,p}=scene;
    const node=gatherTarget(world,p),fire=nearbyFire(world,p);
    if (p.selected>=0) return `Click — place ${builds[p.selected].name.toLowerCase()}`;
    if (fire && fire.roasting>0) return 'Roasting an emberberry…  ·  F — add kindling';
    if (fire && fire.fuel>0) return p.inventory[1]?'F — roast  ·  Shift+F — feed':'F — feed the campfire';
    if (fire) return 'F — light with kindling';
    if (node) return node.kind?`Hold E — gather ${{tree:'kindling',bush:'emberberries',rock:'stone'}[node.kind]}`:'Hold E — repair palisade';
    return 'E  Gather     F  Tend     Q  Eat     SPACE  Swing';
  }
  function arrows(scene) {
    if (scene.clock.phase!=='night') return;
    const {world,cam}=scene;
    for (const w of world.wraiths) {
      const zoom=cam.zoom||1;
      const x=(w.x-cam.x)*zoom,y=(w.y-cam.y)*zoom;
      if (x>=0&&x<=W&&y>=0&&y<=H) continue;
      const dx=x-W/2,dy=y-H/2,scale=Math.min(615/Math.abs(dx),330/Math.abs(dy));
      const px=W/2+dx*scale;
      const py=clamp(H/2+dy*scale,px<250||px>1010?176:30,606);
      g.save();g.translate(px,py);g.rotate(Math.atan2(dy,dx));
      poly([[-9,-8],[7,0],[-9,8],[-5,0]],C.red);g.restore();
    }
  }
  function threatLabels(scene) {
    const {world,p,clock,cam}=scene;
    if (clock.phase!=='night') return;
    for (const w of world.wraiths) {
      const zoom=cam.zoom||1;
      const anchor=(w.x-cam.x)*zoom, y=(w.y-cam.y-(w.brute?188:85))*zoom;
      const x=y<194 && anchor>869 && anchor<W-35?anchor-105:anchor;
      if (x<81 || x>W-81 || y<35 || y>578 ||
          (y<116 && x>425 && x<855) || (y<139 && x<333) || (y<194 && x>869)) continue;
      const intent=wraithIntent(world,p,w);
      panel(x-76,y-27,152,38,.99);
      text(intent,x,y+1,33,intent==='DART'?C.amber:C.cream,'center');
      line([[x,y+12],[x===anchor?x:anchor-23,y+19]],C.amber,2);
    }
  }
  function hud(scene) {
    const {world,p,clock}=scene;
    panel(20,18,233,105);
    vital(32,49,'HEALTH',p.health,C.berry,4,p.immune>0);
    vital(32,91,'HUNGER',p.hunger,p.hunger<25?C.ember:C.amber,5,p.hunger<25&&Math.sin(world.time*9)<0);
    dial(clock);
    panel(950,18,310,170);
    text('WARDEN’S TASKS',969,45,20,C.amber);rule(969,54,270);
    const tasks=[['Gather stores',world.goals.gather],['Light a campfire',world.goals.fire],['Roast a berry',world.goals.roast],['Survive the night',world.reports.length>0]];
    tasks.forEach(([label,done],i)=>{
      const y=78+i*29;
      g.strokeStyle=done?C.amber:C.muted;g.strokeRect(970,y-14,15,15);
      if (done) line([[972,y-6],[976,y-2],[983,y-12]],C.gold,2.4);
      text(label,993,y,26,done?C.gold:C.cream);
    });
    if(clock.phase==='dusk' || emberRain(clock)) {
      panel(400,115,480,66,.92);
      serif(emberRain(clock)?'EMBER RAIN':'THE GLOAM STIRS',640,143,27,C.gold,'center');
      text(emberRain(clock)?'The fire burns twice as fast':'Light the fire, or trust the dark?',640,169,18,C.cream,'center');
    }
    if (clock.phase==='dusk') {
      panel(158,532,964,55,.98);
      text(vigilCounts,640,568,32,C.gold,'center');
    }
    text('WARDEN’S STORES',22,620,17,C.cream);
    stores.forEach((label,i)=>{
      const x=20+i*99;
      panel(x,631,94,67);
      icon(i,x+20,657,1.17);
      const dusk=clock.phase==='dusk';
      text(String(p.inventory[i]).padStart(2,'0'),x+(dusk?88:82),667,dusk?41:34,C.cream,'right','system-ui',dusk?800:700);
      text(['KINDLING','BERRY','STONE','ROASTED'][i],x+47,691,dusk?17:16,C.cream,'center');
    });
    text('BUILD',774,605,17,C.cream);
    builds.forEach((b,i)=>{
      const x=772+i*164, active=p.selected===i, can=affords(p.inventory,b.cost);
      panel(x,615,160,83,can?.97:.94);
      if(active) line([[x+8,618],[x+152,618]],C.amber,3);
      diamond(x+16,641,10,can?C.amber:C.muted);text(i+1,x+16,646,14,C.bark,'center');
      text(b.name,x+31,648,22,can?C.cream:C.muted);
      rule(x+12,656,136);
      let costX=x+14;
      b.cost.forEach((amount,store)=>{
        if (!amount) return;
        text(amount,costX,685,25,can?C.gold:C.cream);
        icon(store,costX+33,677,1);
        costX+=57;
      });
      if(i===2&&p.torch>0) text(Math.ceil(p.torch)+'s',x+150,691,12,C.gold,'right');
    });
    if (clock.phase==='dusk' && nearbyFire(world,p)?.fuel>0) {
      const [wood,,stone]=builds[0].cost;
      panel(418,624,347,74,.98);
      text('CAMPFIRE LIT · GLOAM AT BAY',591.5,644,17,C.amber,'center');
      text(`${wood} KINDLING + ${stone} STONE`,591.5,669,21,C.cream,'center');
      text(prompt(scene),591.5,689,13,C.muted,'center');
    } else {
      panel(418,651,347,47,.94);text(prompt(scene),591.5,681,14,C.cream,'center');
    }
    arrows(scene);
  }
  function title(scene) {
    const {world}=scene;
    const sky=g.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,C.deep);sky.addColorStop(.55,C.purple);sky.addColorStop(1,C.bark);
    g.fillStyle=sky;g.fillRect(0,0,W,H);
    glow(954,205,292,C.ember,.64);
    oval(956,205,94,94,C.amber);oval(982,181,88,88,C.purple);
    for (let i=0;i<3;i++) {
      const pts=Array.from({length:16},(_,j)=>[j*95,345+i*74-Math.sin(j*.69+i)*53-hash(j+7*i)*72]);
      poly([...pts,[W,H],[0,H]],[C.purple,C.rockDark,C.grassDark][i]);
    }
    for(let i=0;i<46;i++){
      const x=hash(i+1)*1390-50,y=380+hash(i+82)*289;
      if(x>700 || i%4===0) pine(x,y,.75+hash(i+6)*1.9,hash(i+23),2,true);
    }
    poly([[635,635],[778,520],[902,487],[1061,509],[1280,587],[1280,720],[590,720]],C.grassDark);
    g.globalCompositeOperation='screen';glow(1001,544,205,C.ember,.32);g.globalCompositeOperation='source-over';
    campfire({x:1005,y:544,fuel:20},world.time);
    g.save();g.translate(890,557);g.scale(1.44,1.44);
    wren({x:0,y:0,angle:0,vx:0,vy:0,swing:0,immune:0},world.time);g.restore();
    for(let i=0;i<78;i++){
      const x=700+hash(i+4)*560,y=280+hash(i+37)*416;
      diamond(x,y,.8+hash(i)*2,rgba(C.amber,.17+hash(i+2)*.66));
    }
    const wash=g.createLinearGradient(0,0,815,0);
    wash.addColorStop(0,rgba(C.ink,.98));wash.addColorStop(.67,rgba(C.ink,.87));wash.addColorStop(1,rgba(C.ink,0));
    g.fillStyle=wash;g.fillRect(0,0,815,H);
    line([[53,52],[663,52]],rgba(C.amber,.47));diamond(53,52,4,C.amber);
    text('THE FIRE-WARDEN’S VIGIL',55,84,13,C.amber);
    serif('Emberfall',49,183,102);
    serif('Hollow',49,274,102,C.gold);
    text(`${vigilCounts} — keep the light`,56,322,14,C.gold);
    rule(56,343,590);
    const controls=[
      ['WASD / ARROWS','Move Wren'],['HOLD E','Gather or repair'],['SPACE','Swing emberbrand'],
      ['1 / 2 / 3','Choose a build'],['MOUSE + CLICK','Aim and place'],['F / SHIFT+F','Light, roast or feed'],
      ['Q','Eat a berry'],['P / ESC','Pause'],['ENTER / CLICK','Confirm or restart']
    ];
    controls.forEach(([key,label],i)=>{
      const x=55+(i%3)*201,y=376+Math.floor(i/3)*53;
      text(key,x,y,11,C.amber);text(label,x,y+19,13,C.cream);
    });
    panel(55,551,249,56);text('ENTER  —  BEGIN',180,585,16,C.gold,'center');
    text(`HOLLOW SEED ${world.seed}`,56,665,11,C.muted);
  }
  function report(scene) {
    const {world,p,screen}=scene;
    const last=world.reports.at(-1);
    const won=world.reports.length===T.nights;
    const lost=screen==='end'&&!won;
    const ending=won||lost;
    g.fillStyle=rgba(C.ink,.61);g.fillRect(0,0,W,H);
    panel(106,46,1068,608,.98);
    text(lost?'WARDEN’S RECORD':`DAWN REPORT   /   NIGHT ${String(last.night).padStart(2,'0')}`,640,81,22,C.amber,'center');
    if (won) {
      serif('THE HOLLOW WAKES',640,114,26,C.cream,'center');
      serif(`${T.nights} NIGHTS KEPT`,640,185,76,C.gold,'center');
    } else {
      serif(lost?'THE LIGHT WENT OUT':'THE FIRE HELD',640,171,53,C.cream,'center');
    }
    rule(132,201,1016);
    if(last) {
      diamond(208,287,67,C.barkLight);diamond(208,287,59,C.deep);
      serif(last.grade,208,316,83,C.gold,'center');
      const columns=[['gathered','GATHERED'],['burned','BURNED'],['eaten','EATEN'],['dissolved','DISSOLVED']];
      columns.forEach(([key,label],i)=>text(label,477+i*186,239,30,C.gold,'center'));
      const rows=ending?world.reports:[last];
      rows.forEach((record,i)=>{
        const y=278+i*35;
        if (i%2===0) {
          g.fillStyle=rgba(C.barkLight,.44);
          g.fillRect(280,y-28,863,34);
        }
        text(`NIGHT ${record.night}`,294,y,25,C.cream);
        columns.forEach(([key],j)=>text(record[key],477+j*186,y,35,won?rgba(C.cream,.89):C.cream,'center'));
      });
      if(!ending) text(`Fire uptime ${Math.round(last.uptime/T.night*100)}%   ·   Damage taken ${Math.round(last.damage)}`,454,323,16,C.muted);
    }
    rule(132,363,1016);
    text('FEATS',152,393,17,C.muted);
    const feats=[...world.feats];
    feats.forEach((feat,i)=>{
      const x=235+i%5*175,y=373+Math.floor(i/5)*27;
      panel(x,y,163,27,.86);text(feat,x+81.5,y+18,15,C.muted,'center');
    });
    if (!feats.length) text('No feats earned',235,393,15,C.muted);
    rule(132,430,1016);
    if (ending) {
      const totals=[[world.reports.length,'NIGHTS KEPT'],[world.total.dissolved,'GLOAM DISSOLVED'],[p.inventory.reduce((a,b)=>a+b,0),'STORES LEFT']];
      totals.forEach(([n,label],i)=>{
        const x=320+i*320;
        serif(n,x,502,won?83:76,C.gold,'center');text(label,x,535,24,C.cream,'center');
      });
      for (const b of endButtons) {
        panel(b.x,b.y,b.w,b.h);text(b.label,b.x+b.w/2,b.y+30,17,C.gold,'center');
      }
    } else {
      text('NEXT VIGIL',332,460,11,C.amber);
      serif(last.night===1?'Ember Rain':'The Antlered Gloam',331,492,26);
      text(last.night===1?'Sparks sweep the clearing. Fire consumes kindling twice as fast.':'A slower, antlered brute can tear through a palisade.',332,520,13,C.muted);
      panel(329,562,622,46);text('ENTER  —  CONTINUE',640,591,14,C.gold,'center');
    }
  }
  return scene=>{
    if (scene.screen==='title') {title(scene);return;}
    const reportOpen=scene.screen==='dawn' || scene.screen==='end';
    drawWorld(scene,!reportOpen);
    vignette();
    if (reportOpen) {report(scene);return;}
    threatLabels(scene);
    hud(scene);
    if (scene.screen==='paused') {
      g.fillStyle=rgba(C.ink,.62);g.fillRect(0,0,W,H);
      panel(435,246,410,207);
      serif('Vigil paused',640,330,45,C.cream,'center');
      text('P / ESC / ENTER  —  RESUME',640,391,14,C.gold,'center');
    }
  };
}
