import {TAU,surface,turbulence,randomSource,mix,circle,aura} from './genesisMotion.js';
import {ease,stations} from './genesisTimeline.js';
import {createNature} from './genesisNature.js';

const gold='#f7cc82',cold='#c4e3ff',white='#fff1cf';
const polar=(angle,r)=>[r*Math.sin(angle),-r*Math.cos(angle)];
const wrap=x=>x-Math.floor(x);
function ring(c,r,color,width=1,from=0,to=TAU){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,from,to);c.stroke();
}
function light(c,x,y,r,color){
  aura(c,x,y,r*8,color,.45);
  aura(c,x,y,r*3,color,.88);
  circle(c,x,y,r*.69,white);
}
function glyph(c,bits,width,gap,stroke,color){
  // I Ching bit zero is the bottom line, including on a rotated outer glyph.
  c.fillStyle=color;
  for(let j=0;j<bits.length;j++){
    const y=((bits.length-1)/2-j)*gap-stroke/2;
    if(bits[j])c.fillRect(-width/2,y,width,stroke);
    else{
      c.fillRect(-width/2,y,width*.414,stroke);
      c.fillRect(width*.086,y,width*.414,stroke);
    }
  }
}

// Bake brushed-gold and black lacquer lighting on a shallow curved surface.
function medallion(noise){
  const r=310,c=surface(2*r),im=c.createImageData(2*r,2*r),rand=randomSource(600);
  for(let y=0;y<2*r;y++)for(let x=0;x<2*r;x++){
    const u=x/r-1,v=y/r-1,r2=u*u+v*v;
    if(r2>1)continue;
    const z=Math.sqrt(1-r2),half=v<0?1:-1;
    const d=Math.hypot(u,v+half*.5);
    const metal=(d<.117?v>0:d<.5?v<0:u<0);
    const n=noise(x*1.32,y*1.32)-.52;
    const spec=Math.max(0,z*.77-u*.34-v*.54);
    const rim=Math.pow(1-z,3)+.36*Math.exp(-Math.abs(d-.117)*165);
    const sheen=spec**7+Math.max(0,-.68*u+.67*v)**8;
    const texture=rand()*.11+n*.55;
    const value=metal?115+130*sheen+texture*210+rim*125:6+34*sheen+texture*30+rim*95;
    const k=(y*2*r+x)*4;
    im.data[k]=value*1.15;im.data[k+1]=value*.94;im.data[k+2]=value*(metal?.60:.82);im.data[k+3]=255;
  }
  c.putImageData(im,0,0);
  return c.canvas;
}

function horizon(c,t){
  const start=t<4.85;
  const opacity=start?1-ease(3.95,4.85,t):ease(64.4,66,t);
  if(!opacity)return;
  c.save();c.globalAlpha*=opacity;
  const y=112;
  const pulse=start?ease(1,1.6,t)*(1-ease(3.4,4.6,t)):ease(64,66,t)*(1-ease(66,67.96,t));
  const width=start?209*ease(1.38,3.45,t):209*(1-ease(66,67.65,t));
  const beamY=start?mix(y,0,ease(1.5,3.55,t)):mix(0,y,ease(66.1,67.55,t));
  const drop=start?ease(0,1.35,t):0;
  const pointY=mix(-376,y,drop);
  c.translate(0,y);
  aura(c,0,-2,620,'#bd873e',.25+pulse*.54,.15);
  const edge=c.createLinearGradient(-540,0,540,0);
  for(const [p,s] of [[0,'#51361a00'],[.32,'#bc884c58'],[.5,'#ffdf9c'],[.68,'#bc884c58'],[1,'#51361a00']])edge.addColorStop(p,s);
  for(let i=0;i<8;i++){
    c.beginPath();c.moveTo(-551,124+i*4);c.quadraticCurveTo(0,-124+i*2,551,124+i*4);
    c.strokeStyle=edge;c.lineWidth=i?.38:1.65;c.stroke();
  }
  c.translate(0,-y);
  aura(c,0,y,225,'#f9c57b',.18+pulse*.42,.31);
  if(start&&t<1.57){
    const tail=c.createLinearGradient(0,pointY-325,0,pointY);
    tail.addColorStop(0,'#ffc46200');tail.addColorStop(1,white);
    c.save();c.globalAlpha*=ease(0,.28,t)*(1-ease(1.32,1.57,t));
    c.fillStyle=tail;c.fillRect(-1.8,pointY-325,3.6,325);
    aura(c,0,pointY-97,38,gold,.42,6);light(c,0,pointY,9,gold);c.restore();
  }
  if(width>0){
    aura(c,0,beamY,width*1.82,gold,.57,.1);
    c.shadowColor='#ffbb55';c.shadowBlur=11;
    c.fillStyle=white;c.fillRect(-width,beamY-2,width*2,4);
    c.shadowBlur=0;
  }
  if(pulse>0)light(c,0,beamY,pulse*13,gold);
  c.restore();
}

// Closed-form paths let a seek or a dropped frame reproduce the exact tails.
function orbit(t,i){
  const split=ease(10,13.2,t),out=ease(4,4.77,t);
  const r=out*(193+Math.sin((t-4)*1.24)*34-102*ease(8,9.92,t))+split*187;
  const a=(i%2)*Math.PI+TAU*2.15*ease(4,10,t)+split*(TAU*.85+(i>=2?Math.PI*.5:0));
  return polar(a,r);
}
function orbs(c,t,dust){
  const alpha=ease(3.86,4.25,t)*(1-ease(14.15,15.1,t));
  if(!alpha)return;
  for(let i=0;i<(t>10?4:2);i++){
    const hue=i%2?cold:gold;
    c.save();c.globalAlpha*=alpha*(i>=2?ease(10,10.54,t):1);
    const [x,y]=orbit(t,i);
    for(let n=0;n<18;n++){
      c.beginPath();
      for(let j=0;j<42;j++){
        const u=j/42;
        const [px,py]=orbit(Math.max(4,t-u*.91),i);
        c.lineTo(px+u*32*Math.sin(2*n+u*3),py+u*32*Math.cos(1.2*n+u*3));
      }
      c.strokeStyle=hue+'24';c.lineWidth=n?1:3;c.stroke();
    }
    for(let j=0;j<360;j++){
      const [a,b,k]=dust[j],u=wrap(a+t*.55);
      const [px,py]=orbit(Math.max(4,t-u*.83),i);
      c.fillStyle=hue+(u<.25?'be':u<.63?'74':'40');
      c.fillRect(px+u*85*(b-.5),py+u*85*(k-.5),1+b*2,1+b*2);
    }
    light(c,x,y,20-7*ease(10,13,t),hue);
    c.restore();
  }
}
function four(c,t){
  c.save();c.globalAlpha*=ease(11.2,12.85,t)*(1-ease(14.12,15.2,t));
  for(const [i,bits] of [[1,0],[0,0],[0,1],[1,1]].entries()){
    c.rotate(Math.PI/2);c.beginPath();c.moveTo(0,-273);c.quadraticCurveTo(0,0,273,0);
    c.lineWidth=1.3;c.strokeStyle='#ffe3af78';c.stroke();
    c.save();c.translate(0,-350);c.rotate(-(i+1)*Math.PI/2);glyph(c,bits,62,18,7,white);c.restore();
  }
  c.restore();
}

function drawSign(c,sign,i){
  const [x,y]=polar(stations[i]*TAU/8,244);
  c.save();c.translate(x,y);
  glyph(c,sign.bits,86,20,9,white);
  c.restore();
  const [lx,ly]=polar(stations[i]*TAU/8,332);
  c.font='38px "Songti SC","Noto Serif SC",serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=gold;
  c.fillText(sign.name,lx,ly);
}
function inner(c,t,disc,trigrams,count){
  c.save();c.rotate(t*.19);c.drawImage(disc,-157,-157,314,314);c.restore();
  ring(c,158,'#f7d392',1.6);ring(c,169,'#e7bf763b',1.4);
  if(t<14)return;
  c.save();c.globalAlpha*=ease(14,15.52,t);
  for(const r of [188,299,375])ring(c,r,'#cfab6f70',1.2);
  for(let j=0;j<8;j++){
    c.save();c.rotate((j+.5)*Math.PI/4);c.fillStyle='#cfab6f4a';c.fillRect(0,-375,1.25,187);c.restore();
  }
  for(let j=0;j<count;j++)drawSign(c,trigrams[j],j);
  c.restore();
}

function manifest(c,s,trigrams,nature){
  const {phase:t,sign:i}=s;
  const envelope=ease(.42,1.13,t)*(1-ease(2.29,3.23,t));
  const land=ease(2.78,3.65,t),arrive=ease(.22,1.14,t);
  const [x,y]=polar(stations[i]*TAU/8,244);
  if(envelope>0){
    c.save();c.globalAlpha*=envelope;
    const zoom=1.28-.38*land-.095*t;
    c.scale(zoom,zoom);nature(c,i,t);c.restore();
  }
  if(t<3.65){
    const dx=x*land,dy=y*land,scales=.06+1.94*arrive-land;
    c.save();c.translate(dx,dy);
    const spin=(1-arrive)*1.67;
    c.rotate(spin);
    const show=ease(0,.2,t);
    c.globalAlpha*=show;
    if(t<1.18){
      for(let j=0;j<13;j++)ring(c,25+j*12*arrive,'#fcb5576b',1,spin+j*.34,spin+j*.34+1.66);
    }
    const fade=1-ease(.87,1.42,t);
    if(fade>0)light(c,0,0,fade*15,gold);
    c.scale(scales,scales);c.globalAlpha*=.9-.83*envelope+.1*land;
    c.shadowColor='#ffca65';c.shadowBlur=14;
    glyph(c,trigrams[i].bits,86,20,9,white);c.restore();
  }
  if(t>3.24)aura(c,x,y,123,gold,.6*Math.sin((t-3.24)/.76*Math.PI));
}

function disintegration(disc,trigrams){
  // Sample the actual last full inner wheel, including the strokes of the
  // trigrams. Every escaping mote starts on a visible part of the material.
  const c=surface(800),rand=randomSource(343);
  c.translate(400,400);inner(c,55,disc,trigrams,8);
  const pixels=c.getImageData(0,0,800,800).data,motes=[];
  for(let i=0;i<46000;i++){
    const x=rand()*800|0,y=rand()*800|0,k=(y*800+x)*4;
    if(pixels[k+3]>30&&pixels[k]>28)motes.push([x-400,y-400,rand(),rand(),rand(),pixels[k]]);
  }
  return motes;
}
function scatter(c,motes,u){
  c.save();
  const opacity=c.globalAlpha*ease(0,.13,u)*(1-ease(.4,1,u));
  for(const [x,y,a,b,d,color] of motes){
    const v=u*(.25+b),angle=v*(.72+a),size=(1+d*3)*(1-u*.8);
    const k=(1-u*.48)/(1-(b-.5)*u*.6);
    c.globalAlpha=opacity*(.38+.62*a);
    c.fillStyle=color>150?white:'#da9c48';
    c.fillRect((x*Math.cos(angle)-y*Math.sin(angle))*k+(a-.5)*340*v,
      (x*Math.sin(angle)+y*Math.cos(angle))*k-(d-.5)*300*v,size,size);
  }
  c.restore();
}

function outer(c,s,hexagrams,selected){
  const {count,t,sweep,fold}=s;
  const scale=1-fold*.52,angle=TAU*sweep;
  c.save();c.scale(scale,scale*(1-fold));
  c.globalAlpha*=ease(46.4,47.5,t)*(1-ease(.84,1,fold));
  for(const r of [393,405,475,487])ring(c,r,'#dfa95994',r===475?2.3:1);
  for(let i=0;i<128;i++){
    c.rotate(TAU/128);c.fillStyle=i%2?'#e9c48870':'#f8db9dba';
    c.fillRect(-.75,-487,1.5,i%2?5:10);
  }
  const head=sweep*64,patrol=t>=59&&t<64;
  for(let j=0;j<count;j++){
    const lit=patrol?wrap((head-j)/64)*64:999;
    const hot=lit<5||j===selected;
    c.save();c.rotate(j*TAU/64);c.translate(0,-440);
    if(hot)aura(c,0,0,64,gold,j===selected?.72:.66*(1-lit/5));
    c.globalAlpha*=ease(47+j/8.5,47.17+j/8.5,t);
    glyph(c,hexagrams[j].bits,hot?34:29,8.3,hot?4.8:4,hot?'#fff9d9':'#ecc17c');
    c.restore();
  }
  if(patrol){
    for(let k=0;k<52;k++){
      const a=angle-Math.PI/2-k*.022;
      ring(c,474,'#ffe6a9'+(255-k*4).toString(16),4-k*.06,a-.023,a);
    }
    light(c,...polar(angle,474),13,gold);
  }
  if(count&&count<64)light(c,...polar((count-1)*TAU/64,440),8,gold);
  c.restore();
}

export function createInkScene(canvas,hexagrams,trigrams){
  const c=canvas.getContext('2d'),noise=turbulence(),rand=randomSource(861);
  const disc=medallion(noise),nature=createNature(noise),motes=disintegration(disc,trigrams);
  const dust=Array.from({length:1100},()=>[rand(),rand(),rand()]);
  let width,height,scale,selected=-1,last;
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    const dpr=Math.min(devicePixelRatio,2,1800/Math.max(1,width,height));
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    scale=Math.min(width,height)/1070;
    c.setTransform(dpr*scale,0,0,dpr*scale,canvas.width/2,canvas.height/2);
  }
  function draw(s){
    const {t,sign,phase,arrived,disperse}=s;
    if(!scale)return;
    last=s;
    c.clearRect(-width/scale,-height/scale,width*2/scale,height*2/scale);
    c.save();
    const show=ease(0,3.3,t)*(1-ease(65,68,t));
    for(const [a,b,k] of dust){
      const r=24+Math.sqrt(a)*727,theta=b*TAU+t*(.018+k*.015);
      c.globalAlpha=show*(.4+.33*Math.sin(k*40+t*1.3));c.fillStyle=k>.3?gold:cold;
      c.fillRect(Math.cos(theta)*r,Math.sin(theta)*r,k*2.9,k*2.9);
    }
    c.restore();
    aura(c,0,0,530,'#89532a',show*.24);
    horizon(c,t);
    if(t<15.2){orbs(c,t,dust);if(t>=11)four(c,t);}
    if(t>=8&&t<58.9){
      const focus=sign<0?0:ease(.06,.73,phase)*(1-ease(2.62,3.55,phase));
      const z=(.32+1.21*ease(8.2,9.92,t)-.53*ease(10.1,13.73,t))*(1-.35*focus);
      c.save();c.scale(z,z);
      c.globalAlpha=ease(8.2,9.9,t)*(1-ease(.01,.46,disperse))*(1-.98*focus);
      inner(c,t,disc,trigrams,arrived);c.restore();
      if(sign>=0)manifest(c,s,trigrams,nature);
      if(disperse>0)scatter(c,motes,disperse);
    }
    if(t>46.4&&t<66.25)outer(c,s,hexagrams,selected);
  }
  function pick(x,y){
    if(!last||last.count===0||last.fold>0)return -1;
    const box=canvas.getBoundingClientRect(),dx=x-box.left-width/2,dy=y-box.top-height/2;
    if(Math.abs(Math.hypot(dx,dy)/scale-440)>42)return -1;
    const index=Math.round(wrap(Math.atan2(dx,-dy)/TAU)*64)%64;
    return index<last.count?index:-1;
  }
  resize();
  return {resize,draw,pick,select(i){selected=i;}};
}
