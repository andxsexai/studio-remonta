'use strict';
// Both scenes use CSS pixels and pause outside the viewport.
function surface(canvas,paint) {
  const ctx=canvas.getContext('2d');
  if (!ctx) return ()=>{};
  let width=0,height=0,visible=false,frame=0,last=0;
  function redraw(){
    frame=0;
    const now=performance.now();
    const dt=Math.min(3,(now-last)/(1000/60)) || 1;
    last=now;
    if(visible && width && height && paint(ctx,width,height,dt)) request();
  }
  function request(){if(!frame&&visible)frame=requestAnimationFrame(redraw);}
  new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;
    height=entry.contentRect.height;
    const dpr=Math.min(devicePixelRatio,canvas.id==='molecules'?1.25:2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);request();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request();}).observe(canvas);
  reduced.addEventListener('change',request);
  return request;
}
function constellation(){
  const hero=$('.hero'),background=$('.backdrop');
  let x=0,y=0,tx=0,ty=0,strength=0,active=false,gather=0,focus=false;
  const atoms=Array.from({length:36},(_,i)=>({
    azimuth:i*2.39996,radius:26+Math.sqrt(i/36)*112,depth:Math.sin(i*9.4),seed:Math.random()*6.28
  }));
  const draw=surface($('#molecules'),(ctx,w,h)=>{
    ctx.clearRect(x-215,y-215,430,430);
    if(reduced.matches)return false;
    const time=performance.now()/1000;
    strength+=((active?1:0)-strength)*.09;
    gather+=((focus?1:0)-gather)*.1;
    x+=(tx-x)*.15;y+=(ty-y)*.15;
    if(!active&&strength<.01)return false;
    const vertices=atoms.map(a=>{
      const angle=a.azimuth+time*.27;
      const z=a.depth*Math.cos(time*.5+a.seed);
      const radius=(a.radius+Math.sin(time+a.seed)*14)*(1-.58*gather)*strength*(1+.26*z);
      return [x+radius*Math.cos(angle),y+radius*Math.sin(angle)*.82,1.45+z*.85];
    });
    vertices.forEach(([px,py,r],i)=>{
      for(let j=i+1;j<vertices.length;j++){
        const [qx,qy]=vertices[j],square=(px-qx)**2+(py-qy)**2;
        const limit=67-gather*32;
        if(square>limit*limit)continue;
        const d=Math.sqrt(square);
        ctx.strokeStyle='rgba(255,230,183,'+strength*(1-d/limit)*.42+')';
        ctx.lineWidth=.75;
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(qx,qy);ctx.stroke();
      }
      ctx.fillStyle='rgba(255,235,201,'+strength*.84+')';
      ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
    });
    return true;
  });
  function move(e){
    if(reduced.matches)return;
    const box=hero.getBoundingClientRect();
    const node=e.target.closest('button,a');
    const target=node?.getBoundingClientRect();
    focus=!!node;
    tx=(target?target.left+target.width*.5:e.clientX)-box.left;
    ty=(target?target.top+target.height*.5:e.clientY)-box.top;
    if(!active&&strength<.01){x=tx;y=ty;}
    active=true;
    background.style.setProperty('--dx',(0.5-tx/box.width)*16+'px');
    background.style.setProperty('--dy',(0.5-ty/box.height)*11+'px');
    draw();
  }
  function clear(){active=false;background.removeAttribute('style');draw();}
  hero.addEventListener('pointermove',move);
  hero.addEventListener('pointerdown',move);
  hero.addEventListener('pointerleave',clear);
  hero.addEventListener('pointercancel',clear);
  hero.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')clear();});
  window.addEventListener('blur',clear);
}
function architecture(){
  const canvas=$('#building'),button=$('#explode');
  let angle=-.56,desired=angle,drag=null,opened=false,gap=0,hover=false;
  // Axis-aligned solids, projected from a movable orthographic camera.
  const draw=surface(canvas,(ctx,w,h,dt)=>{
    const distance=opened?1:(hover && !reduced.matches ? .14 : 0);
    const factor=reduced.matches?1:1-Math.pow(.885,dt);
    gap+=(distance-gap)*factor;angle+=(desired-angle)*factor;
    const unit=Math.min(w/17,h/(14+gap*4.3));
    const sin=Math.sin(angle),cos=Math.cos(angle),elevation=.39;
    const project=([x,y,z])=>[w/2+unit*(x*cos-z*sin),h*.52+unit*((z*cos+x*sin)*elevation+(3.2+gap*2.65-y)*.92)];
    ctx.clearRect(0,0,w,h);
    function polygon(points,fill,stroke){
      ctx.beginPath();
      points.map(project).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.closePath();ctx.fillStyle=fill;ctx.fill();
      if(stroke){ctx.lineWidth=.55;ctx.strokeStyle=stroke;ctx.stroke();}
    }
    function facade(a,b,base,top,side,material){
      const at=(t,y)=>[a[0]+(b[0]-a[0])*t,y,a[1]+(b[1]-a[1])*t];
      const patch=(l,r,low,high,c)=>polygon([at(l,low),at(r,low),at(r,high),at(l,high)],c);
      if(material==='wood'){
        patch(0,1,base,top,'#292820');
        const panels=side?5:8;
        for(let i=0;i<panels;i++){
          const left=(i+.035)/panels,right=(i+.965)/panels;
          if(i===0 || i===panels-1 || (!side&&i===2)){
            patch(left,right,base,top,side?'#805337':'#aa7146');
            for(let j=0;j<10;j++)patch(left+j*.091/panels,left+(j*.091+.022)/panels,base,top,'#533a29');
          }else{
            const glass=ctx.createLinearGradient(...project(at(0,top)),...project(at(0,base)));
            glass.addColorStop(0,side?'#344440':'#505f59');glass.addColorStop(1,side?'#967652':'#e8c799');
            patch(left,right,base+.09,top-.1,glass);
            patch(left,left+.14/panels,base+.09,top-.1,'#fff0bd33');
            patch(left,right,base+.27,base+.32,'#26271f99');
          }
        }
        patch(0,1,top-.21,top,'#141e1c60');
      }else patch(0,1,base,top,material[side?1:0]);
    }
    function box(width,depth,base,height,material,dx=0,dz=0){
      const left=dx-width/2,right=dx+width/2,far=dz-depth/2,near=dz+depth/2,top=base+height;
      const z=cos>0?near:far,x=sin>0?right:left;
      facade([left,z],[right,z],base,top,false,material);
      facade([x,far],[x,near],base,top,true,material);
      polygon([[left,top,far],[right,top,far],[right,top,near],[left,top,near]],material==='wood'?'#cbc1ac':material[2],'#faf4dc52');
    }
    const concrete=['#9c9282','#817969','#d7ceba'],metal=['#30342e','#202520','#5e6058'];
    ctx.save();ctx.filter='blur('+Math.round(unit*.47)+'px)';
    polygon([[-6,0,-4],[6,0,-4],[6,0,4],[-6,0,4]],'#36271560');ctx.restore();
    box(11.8,8.5,0,.32,concrete);
    box(11,7.9,.32,.2,concrete);
    box(9.25,6.55,.52,2.63,'wood');
    const second=3.15+gap*2.4;
    const roof=second+2.98+gap*2.3;
    box(10.9,7.9,second,.37,metal);
    box(9.35,6.75,second+.37,2.61,'wood',.18,-.06);
    box(10.8,7.85,roof,.39,metal,.18,-.06);
    box(10.35,7.4,roof+.39,.04,['#82847a','#64675e','#858679'],.18,-.06);
    box(1.12,1.22,roof+.43,.52,concrete,-2.8,-1.35);
    box(1.26,1.35,roof+.95,.1,metal,-2.8,-1.35);
    return Math.abs(gap-distance)>.001||Math.abs(angle-desired)>.001;
  });
  button.onclick=()=>{
    opened=!opened;button.setAttribute('aria-pressed',String(opened));
    button.textContent=opened?'Собрать дом':'Разобрать по этажам';draw();
  };
  let restingAngle=angle;
  canvas.onpointerenter=()=>{hover=fine.matches;restingAngle=desired;draw();};
  canvas.onpointerleave=()=>{hover=false;if(!drag)desired=restingAngle;draw();};
  canvas.onpointerdown=e=>{drag={x:e.clientX,angle:desired};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{
    if(drag)restingAngle=desired=drag.angle-(e.clientX-drag.x)*.012;
    else if(fine.matches&&!reduced.matches)desired=restingAngle+(.5-e.offsetX/canvas.clientWidth)*.58;
    draw();
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();desired+=e.key==='ArrowLeft' ? .35 : -.35;restingAngle=desired;draw();
    }
  };
}
constellation();
architecture();
