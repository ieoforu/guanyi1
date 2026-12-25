import {TAU,randomSource,surface,turbulence,circle,aura} from './genesisMotion.js';
import {trigrams} from '../engine.js';

const light='#ffebbb',amber='#ffae40';
const polar=(a,r)=>[r*Math.sin(a),-r*Math.cos(a)];
const branches='子丑寅卯辰巳午未申酉戌亥';
const palace='坎艮震巽离坤兑乾';
const directions='北东南西';
const mansions='角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';

function arc(c,r,color,width=1,start=0,end=TAU){
  c.beginPath();c.arc(0,0,r,start,end);c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
// All glints share the same glow profile. Scale a single sprite instead of
// allocating gradients for every moving star on every frame.
let glint;
function ray(c,x,y,size,strength=1){
  if(!glint){
    const g=surface(168);
    aura(g,84,84,60,'#ff8320',.72);
    aura(g,84,84,31,amber,.95);
    aura(g,84,84,84,light,.9,.075);
    aura(g,84,84,6,light,.92,8);
    circle(g,84,84,5,'#fff8d9');
    glint=g.canvas;
  }
  c.save();c.globalAlpha*=strength;
  c.drawImage(glint,x-size*7,y-size*7,size*14,size*14);
  c.restore();
}

// Cache the sphere's marbled surface. Warp the noise around both poles and
// light the rim, the S-shaped boundary and the edges of the two inlaid eyes.
function sunAndMoon(){
  const n=420,c=surface(n),im=c.createImageData(n,n);
  const noise=turbulence(),rand=randomSource(33);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)*2/n-1,v=(y+.5)*2/n-1,r=Math.hypot(u,v);
    if(r>1)continue;
    const top=v<0,d=Math.hypot(u,v+(top?.5:-.5));
    const bright=d<.116?!top:d<.5?top:u<0;
    const z=Math.sqrt(1-r*r);
    const a=2.8*z+1.22*Math.sin(u*3+v*1.3);
    const p=(Math.cos(a)*u-Math.sin(a)*v)*228;
    const q=(Math.sin(a)*u+Math.cos(a)*v)*228;
    const w=noise(p+60*noise(q,p),q*.64);
    const vein=noise(p+150*w,q+90*w);
    const grain=rand()*.07;
    const seam=Math.min(1-r,Math.abs(d-.5),Math.abs(d-.116));
    const rim=Math.exp(-seam*72)+.38*Math.exp(-seam*12);
    const flare=Math.exp(-Math.abs(vein-.47)*63);
    const shine=.68+.36*z-.31*u+.18*v;
    const value=bright?(.25+vein*.94+w*.22+flare*.44+grain)*shine:
      .018+grain*.45+Math.max(0,vein-.55)*.7+flare*.08;
    const f=value+rim*.91, k=(y*n+x)*4;
    im.data[k]=f*322;im.data[k+1]=f*(bright?178:156)+f**3*33;
    im.data[k+2]=f*52+f**3*51+(!bright?8:0);im.data[k+3]=255;
  }
  c.putImageData(im,0,0);
  c.translate(n/2,n/2);
  aura(c,0,105,83,'#ffaf3f',.8);
  aura(c,0,105,42,'#fffbe1',1);
  circle(c,0,105,10,'#fff8cc');
  return c.canvas;
}

function stars(c,rand){
  for(let i=0;i<11;i++){
    let a=(i+rand()*.22)*TAU/11;
    c.beginPath();
    for(let j=0;j<6;j++){
      const [x,y]=polar(a,278+rand()*125);
      c.lineTo(x,y);
      circlePoint(c,x,y,1+rand()*2.3);
      a+=.06+rand()*.05;
    }
    c.strokeStyle='#eeb66973';c.lineWidth=1;c.stroke();
  }
}
function circlePoint(c,x,y,r){
  // Keep the constellation path open between the star markers.
  c.fillStyle=light;c.fillRect(x-r,y-r,2*r,2*r);
  aura(c,x,y,r*7,amber,.73);
}
function label(c,value,angle,r,size,color){
  c.font='500 '+size+'px "Songti SC","Noto Serif SC","SimSun",serif';
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
  c.fillText(value,...polar(angle,r));
}
function compass(){
  const c=surface(1100),rand=randomSource(940);
  c.translate(550,550);
  const shade=c.createRadialGradient(0,0,100,0,0,500);
  shade.addColorStop(0,'#120906cd');shade.addColorStop(.81,'#0c08079c');shade.addColorStop(1,'#10090552');
  c.fillStyle=shade;c.beginPath();c.arc(0,0,500,0,TAU);c.fill();
  for(let i=0;i<950;i++){
    const [x,y]=polar(rand()*TAU,182+rand()*302);
    c.fillStyle=i%5?'#ffb65566':'#fff3c9ae';
    c.fillRect(x,y,rand()*3,rand()*3);
  }
  stars(c,rand);
  for(const r of [181,189,256,261,307,359,399,408,417,446,453,493,500]){
    arc(c,r,r===261||r===417||r===500?'#e9a452cc':'#cd883c8e',r===261?2:1.2);
  }
  for(let i=0;i<120;i++){
    c.save();c.rotate(i*TAU/120);
    c.fillStyle=i%10?'#bb772c75':'#ffcb7ea8';
    c.fillRect(-.7,-499,1.4,i%10?6:47);
    if(i%5===0)c.fillRect(-.7,-415,1.4,154);
    if(i%30===0){
      c.fillRect(-1.4,-408,2.8,146);
      for(let j=0;j<4;j++){
        c.save();c.translate(0,-262);c.rotate(j*TAU/4);
        c.beginPath();c.ellipse(0,-9,6,12,0,0,TAU);c.strokeStyle='#ffc76e';c.stroke();c.restore();
      }
      ray(c,0,-261,6);
    }
    c.restore();
  }
  [...branches].forEach((b,i)=>label(c,b,i*TAU/12,472,43,light));
  [...directions].forEach((b,i)=>label(c,b,i*TAU/4,371,29,'#ffda96'));
  for(let i=0;i<8;i++){
    c.save();c.rotate(i*TAU/8);c.translate(0,-220);
    const {bits}=trigrams.find(g=>g.name===palace[i]);
    c.fillStyle='#fff5c4';c.shadowColor='#ff8b18';c.shadowBlur=17;
    for(let j=0;j<3;j++){
      const y=15-j*16-3;
      for(let pass=0;pass<2;pass++){
        if(bits[j])c.fillRect(-28,y,56,7);
        else{c.fillRect(-28,y,23,7);c.fillRect(5,y,23,7);}
      }
    }
    c.restore();
  }
  return c.canvas;
}

function mansionRing(){
  const c=surface(1040);
  c.translate(520,520);
  for(const name of mansions){
    c.rotate(TAU/mansions.length);
    c.font='23px serif';c.textAlign='center';c.fillStyle='#ecaa5bca';
    c.fillText(name,0,-424);
    c.fillStyle='#fbaf5f88';c.fillRect(-.6,-449,1.2,5);
    c.fillRect(-.6,-407,1.2,5);
  }
  return c.canvas;
}

// Trails follow the projected ellipse. The far half passes behind the dial.
function orbit(c,t,r,flat,tilt,front){
  c.save();c.rotate(tilt);c.scale(1,flat);
  const from=front?0:Math.PI;
  for(const offset of [-12,0,19])arc(c,r+offset,offset?'#ffbb6845':'#ffb35a9c',offset?1.7:3,from,from+Math.PI);
  for(let i=0;i<4;i++){
    const a=(t*.37+i*TAU/4)%TAU;
    if((a<Math.PI)!==front)continue;
    for(let j=0;j<26;j++){
      const b=a-j*.016;
      c.globalAlpha=(1-j/26)**2;
      arc(c,r,'#ffe19b',7,b-.017,b);
    }
    c.globalAlpha=1;
    const x=r*Math.cos(a),y=r*Math.sin(a);
    c.save();c.translate(x,y);c.scale(1,1/flat);
    ray(c,0,0,10);c.restore();
  }
  c.restore();
}

// Downsample only when the viewport changes. Intermediate half-size copies
// keep fine compass ticks intact on browsers without high-quality filtering.
function fitTexture(source,pixels){
  let image=source;
  const size=Math.max(1,Math.round(pixels));
  while(image.width>size*1.8){
    const half=surface(Math.floor(image.width/2));
    half.drawImage(image,0,0,half.canvas.width,half.canvas.height);
    image=half.canvas;
  }
  const result=surface(size);
  result.imageSmoothingQuality='high';
  result.drawImage(image,0,0,size,size);
  return result.canvas;
}

export function createOpening(canvas, {landing=false}={}){
  const context=canvas.getContext('2d'),face=compass(),ring=mansionRing(),sphere=sunAndMoon();
  const rand=randomSource(101);
  const points=Array.from({length:landing?226:320},()=>[rand(),rand(),rand(),rand()]);
  let width,height,radius,dpr,plate,symbols,orb;
  function resize(){
    if(width===canvas.clientWidth&&height===canvas.clientHeight)return;
    width=canvas.clientWidth;height=canvas.clientHeight;
    dpr=Math.min(2.5,devicePixelRatio,2360/Math.max(1,width,height));
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    radius=landing ? Math.min(width*.319,height*.183) : Math.min(width*.366,height*.222);
    plate=fitTexture(face,radius*dpr*2.2);
    symbols=fitTexture(ring,radius*dpr*2.08);
    orb=fitTexture(sphere,radius*dpr*.712);
  }
  function draw(t){
    const c=context;
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,width,height);
    if(!radius)return;
    for(const [x,y,a,b] of points){
      const k=.5+.5*Math.sin(t*(.43+a*1.87)+b*29);
      const px=x*width,py=y*height*(landing ? .68 : 1);
      if(b>.95)ray(c,px,py,1.2+a*1.6,k);
      else{c.fillStyle='#ffce84';c.globalAlpha=k*.84;c.fillRect(px,py,a*1.55,a*1.55);c.globalAlpha=1;}
    }
    if(!landing){
      // A section of a much larger scale in the upper left corner.
      c.save();c.translate(-width*.024,-height*.052);c.rotate(-t*.026);
      c.globalAlpha=.32;
      const scale=Math.min(height*.288,width*.33);
      c.drawImage(plate,-scale,-scale,scale*2,scale*2);c.restore();
    }

    c.save();c.translate(width/2,height*(landing ? .303 : .394));c.scale(radius/500,radius/500);
    orbit(c,t,642,.273,-.18,false);
    c.drawImage(plate,-550,-550,1100,1100);
    c.save();c.rotate(t*.046);c.drawImage(symbols,-520,-520,1040,1040);c.restore();
    for(let j=0;j<15;j++){
      const a=t*(.065+.013*(j%4))+j*2.4;
      const [x,y]=polar(a,[260,307,359,417,500][j%5]);
      ray(c,x,y,4+4*(1+Math.sin(t*1.32+j))*.5);
    }
    // Only the left and right tips of the orbit cross the near rim.
    c.save();c.beginPath();c.rect(-1000,-1000,2000,2000);c.arc(0,0,440,0,TAU);c.clip('evenodd');
    orbit(c,t,642,.273,-.18,true);c.restore();
    aura(c,0,0,408,'#fe8414',.57+.13*Math.sin(t*1.6));
    c.save();c.rotate(landing ? t*.093-.19 : t*.235-.12);
    arc(c,181,'#ff961444',10);
    c.drawImage(orb,-178,-178,356,356);c.restore();
    arc(c,178,'#ffde89',2.5);
    ray(c,...polar(t*(landing ? .27 : .58)+1.2,178),12);
    c.restore();
    c.save();c.translate(width/2,height*(landing ? .498 : .617));
    const glow=.7+.23*Math.sin(t*1.72);
    aura(c,0,0,radius*.96,'#ffaf43',glow,.048);
    ray(c,0,0,radius*.053,glow);
    c.restore();
    if(landing)return;
    const half=Math.min(width*.49,height*.345);
    c.save();c.translate(width/2,height*.827);c.scale(half/500,half/500);
    c.save();c.scale(1,.214);
    c.beginPath();c.rect(-700,-700,1400,1400);c.rect(-200,-700,400,1400);c.clip('evenodd');
    for(const r of [555,567,579,620,630])arc(c,r,'#bd793650',2);
    for(let i=0;i<132;i++){
      c.rotate(TAU/132);
      c.fillStyle='#eda35170';c.fillRect(0,579,1.7,i%3===0?41:15);
    }
    c.restore();
    for(const front of [false,true])orbit(c,t+2,441,.209,-.024,front);
    c.restore();
  }
  return {resize,draw};
}
