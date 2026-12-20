import {smooth, evolvingPosition, polarityPosition, journeyRadius, hexagramPose, sparkState} from './genesisMotion.js';

// The 2D renderer uses the same clock and paths on devices without WebGL.
export function createInkScene(canvas, hexagrams) {
  const ctx=canvas.getContext('2d');
  const tau=Math.PI*2, gold='#dfbf86';
  let selected=-1, hits=[], width, height, dpr, unit;
  function resize(){
    dpr=Math.min(2,window.devicePixelRatio);
    width=canvas.clientWidth;height=canvas.clientHeight;
    canvas.width=Math.round(width*dpr);
    canvas.height=Math.round(height*dpr);
  }
  function circle(x,y,r,color,stroke=false){
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    if(stroke){ctx.strokeStyle=color;ctx.stroke();}
    else{ctx.fillStyle=color;ctx.fill();}
  }
  function glow(x,y,r,alpha,cold=false){
    const c=cold?'186,217,238':'255,209,130';
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    for(const [t,a] of [[0,1],[.12,.82],[.36,.2],[1,0]]) g.addColorStop(t,'rgba('+c+','+a*alpha+')');
    circle(x,y,r,g);
  }
  function drawGlyph(bits,x,y,rot,scale){
    if(scale<.001)return;
    const six=bits.length===6,w=six?.26:.56,h=six?.028:.065,gap=six?.067:.157;
    ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(scale,scale);
    ctx.fillStyle=gold;
    bits.forEach((b,i)=>{
      const y=(i-(bits.length-1)/2)*gap-h/2;
      if(b)ctx.fillRect(-w/2,y,w,h);
      else for(const left of [-w/2,w*.08])ctx.fillRect(left,y,w*.42,h);
    });
    ctx.restore();
  }
  function taiji(alpha,angle){
    if(alpha<.001)return;
    ctx.save();ctx.globalAlpha=alpha;ctx.rotate(angle);ctx.scale(1.17*alpha,1.17*alpha);
    const dark='#15171b',light='#e2dcd1';
    circle(0,0,1,dark);
    ctx.beginPath();ctx.arc(0,0,1,-Math.PI/2,Math.PI/2);
    ctx.arc(0,.5,.5,Math.PI/2,-Math.PI/2);
    ctx.arc(0,-.5,.5,Math.PI/2,-Math.PI/2,true);
    ctx.fillStyle=light;ctx.fill();
    circle(0,.5,.145,light);circle(0,-.5,.145,dark);
    circle(0,0,1,gold,true);circle(0,0,1.13,'#b89d694a',true);
    ctx.restore();
  }
  function draw(p,t){
    unit=Math.min(width,height)/(journeyRadius(p)*2);
    hits=[];
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.translate(width/2,height/2);ctx.scale(unit,-unit);
    ctx.lineWidth=.86/unit;
    ctx.globalAlpha=smooth(.115,.23,p)*(1-smooth(.95,1,p));
    for(let i=0;i<170;i++){
      const a=i*2.4+t*.02, r=1.8+(i%37)*.129;
      circle(r*Math.cos(a),r*Math.sin(a),.7/unit,i%2?'#f5e2bd69':'#adbac355');
    }
    ctx.globalAlpha=1;
    const spark=sparkState(p);
    glow(spark.x,spark.y,spark.size*.65,spark.opacity);
    const dots=smooth(.215,.235,p)*(1-smooth(.405,.446,p));
    if(dots) for(let i=0;i<2;i++){
      for(let j=32;j>=0;j--){
        const [x,y]=polarityPosition(i,Math.max(.22,p-j*.001),t-j*.027,width<500);
        glow(x,y,j?.072:.37,dots*(j?1-j/32:1),i===1);
      }
    }
    taiji(smooth(.413,.452,p)*(1-smooth(.956,.993,p)),smooth(.452,.52,p)*tau*2+smooth(.52,.79,p)*tau*1.3+t*.075);
    for(const count of [4,8]){
      if(count===4?p<.52||p>.675:p<.65||p>.812)continue;
      for(let i=0;i<count;i++){
        const pose=evolvingPosition(i,count,p,t);
        const bits=count===4?[[1,1],[0,1],[0,0],[1,0]][i]:[1-(i>>2),1-((i>>1)&1),1-(i&1)];
        drawGlyph(bits,...pose.position.slice(0,2),pose.rotation,pose.scale);
      }
    }
    if(p<.78)return;
    const spin=(-p*.8+t*.016)*smooth(.81,.86,p);
    for(const r of [4.25,4.95,5.05])circle(0,0,r*smooth(.78,.855,p)*(1-smooth(.89,.925,p)),'#c29d5b99',true);
    hexagrams.forEach((h,i)=>{
      const pose=hexagramPose(i,p,t),s=1/(1-pose.depth);
      const x=(pose.x*Math.cos(spin)-pose.y*Math.sin(spin))*s;
      const y=(pose.x*Math.sin(spin)+pose.y*Math.cos(spin))*s;
      drawGlyph(h.bits,x,y,pose.rotation+spin,pose.scale*s*(selected===i?1.25:1));
      if(p>=.8 && p<.89)hits.push([width/2+unit*x,height/2-unit*y]);
    });
  }
  function pick(x,y){
    const box=canvas.getBoundingClientRect();
    let found=-1,distance=Math.max(12,unit*.3);
    hits.forEach(([a,b],i)=>{
      const d=Math.hypot(x-box.left-a,y-box.top-b);
      if(d<distance){found=i;distance=d;}
    });
    return found;
  }
  return {draw,resize,pick,labels:()=>[],select(i){selected=i;},dispose(){hits=[];}};
}
