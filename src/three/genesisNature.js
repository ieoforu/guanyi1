import {randomSource,surface,aura,circle} from './genesisMotion.js';
import {ease} from './genesisTimeline.js';

// All eight scenes share the same 1000-unit lens. Paint the sky in layers
// with different depths, then use the local clock of the current trigram.
function cloudBank(noise){
  const c=surface(768,384),im=c.createImageData(768,384);
  for(let y=0;y<384;y++)for(let x=0;x<768;x++){
    const k=(y*768+x)*4;
    const u=x*.67+64*noise(x,y*.8),v=y+115*noise(x*.7,y*1.3);
    const d=noise(u,v),s=noise(u+1,v+2);
    const light=Math.max(0,1.2-4.5*Math.abs(d-.51)+(s-d)*8);
    const a=ease(.39,.62,d)*ease(0,100,y)*ease(384,284,y);
    im.data.set([Math.min(255,44+176*light),Math.min(255,41+128*light),Math.min(255,40+79*light),a*255],k);
  }
  c.putImageData(im,0,0);
  return c.canvas;
}

function ridges(noise,seed,dunes){
  const width=1100,height=430,c=surface(width,height);
  const rand=randomSource(seed+742),im=c.createImageData(width,height);
  // Accumulate the height field back to front. Short vertical facets catch
  // the grazing light from the left and the lower valleys fill with mist.
  for(let z=0;z<150;z++){
    const a=z/150;
    let prev=0;
    for(let x=0;x<width;x++){
      const u=(x+seed*131)*.54,v=z*.55+seed*73;
      const broad=Math.abs(noise(u*.64,v)-.48);
      const detail=Math.abs(noise(u*2.7,v*2.3)-.47);
      const crest=dunes?Math.sin(x*.009+seed+z*.021)*29+32*broad:
        420*broad+45*detail+Math.abs(x-550)*.135+50*Math.sin(x*.01+seed);
      const y=Math.floor((dunes?150:211)+a*196-crest);
      const k=Math.min(1,Math.max(0,(prev-y)*.18+.21+rand()*.12))*(1-a);
      const l=Math.floor(28+145*k);
      const stop=Math.min(height,y+Math.max(12,Math.abs(y-prev)+4));
      for(let j=Math.max(0,y);j<stop;j++){
        const offset=(j*width+x)*4;
        im.data[offset]=l;im.data[offset+1]=l*.81;im.data[offset+2]=l*.59;im.data[offset+3]=255;
      }
      prev=y;
    }
  }
  c.putImageData(im,0,0);
  const fade=c.createLinearGradient(0,140,0,320);
  fade.addColorStop(0,'#110e0b00');fade.addColorStop(1,'#0b0908');
  c.fillStyle=fade;c.fillRect(0,120,width,310);
  return c.canvas;
}

function lightning(c,time){
  for(const [start,seed] of [[1.13,29],[1.81,15]]){
    const age=time-start;
    if(age<0||age>.84)continue;
    const rand=randomSource(seed);
    c.save();c.globalAlpha*=Math.exp(-age*3)*ease(0,.06,age);
    aura(c,0,-180,400,'#ffe8be',.5);
    function fork(x,y,dx,dy,depth){
      const line=new Path2D();line.moveTo(x,y);
      for(let i=0;i<40;i++){
        x+=dx/40+(rand()-.5)*dy*.067;
        y+=dy/40*(.44+rand());
        line.lineTo(x,y);
        if(depth&&i<27&&rand()<.09)fork(x,y,(rand()-.5)*230,dy*.35,depth-1);
      }
      for(const [w,color] of [[18,'#eebc7821'],[7,'#ffce8866'],[2,'#fff8df']]){
        c.lineWidth=w*(depth+1)/3;c.strokeStyle=color;c.stroke(line);
      }
    }
    fork(seed===29?45:-125,-335,seed===29?-112:150,537,2);
    c.restore();
  }
}

function water(c,t,sea,noise){
  const rand=randomSource(845);
  const y0=sea?20:62;
  const grd=c.createLinearGradient(0,y0,0,410);
  grd.addColorStop(0,sea?'#3b5262':'#745537');grd.addColorStop(.54,sea?'#07101a':'#130f0d');grd.addColorStop(1,'#060709');
  c.fillStyle=grd;c.fillRect(-600,y0,1200,480);
  // Horizontal spacing, parallax and wave height increase toward the lens.
  for(let j=0;j<96;j++){
    const d=j/96,y=y0+320*d*d,h=sea?4+33*d:1+d*3;
    c.beginPath();c.moveTo(-600,y+50);
    for(let x=-600;x<=600;x+=5){
      const u=x/(.7+d)*.65+27*t;
      const tx=h*(Math.sin(u*.013+j*.43+t*2)*.42+1.55*(noise(u,j*7-11*t)-.5)+Math.cos(u*.053-t*4)*.085);
      c.lineTo(x,y+tx);
    }
    c.lineTo(600,y+60);
    c.fillStyle=sea?'#040f19ac':'#140f0da8';c.fill();
    c.strokeStyle=sea?'#b2daee62':'#dfc08944';c.lineWidth=.45+rand()*1.5;c.stroke();
  }
  for(let i=0;i<1800;i++){
    const d=rand(),x=(rand()+rand()-1)*(45+390*d),y=y0+340*d*d;
    const b=Math.sin(t*4+d*38+x*.09)*.45+.55;
    c.fillStyle=sea?'#cfecfc':'#ffe0a2';c.save();c.globalAlpha*=b*(1-d)*.73;
    c.fillRect(x+8*Math.sin(t*2+d*35),y,2+rand()*d*35,.6+rand()*2);c.restore();
  }
}

function fire(c,t,noise,heat){
  const {width:w,height:h}=heat.canvas;
  const im=heat.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x*2,v=y*1.6+t*142;
    const drift=noise(u,v)-.5;
    const q=noise(u*2+drift*240,v*1.37);
    const distance=Math.abs(x/w-.5+drift*.28);
    const fuel=Math.max(0,(y/h-.22)*1.56-distance*1.95+(q-.52)*2.25+drift*.9);
    const k=(y*w+x)*4;
    im.data[k]=fuel*470;im.data[k+1]=fuel*fuel*218;im.data[k+2]=fuel*fuel*fuel*104;im.data[k+3]=fuel*380;
  }
  heat.putImageData(im,0,0);
  c.drawImage(heat.canvas,-460,-405,920,765);
  const rand=randomSource(928);
  for(let j=0;j<240;j++){
    const u=(rand()+t*(.25+rand()*.3))%1;
    const x=(rand()-.5)*560+Math.sin(u*12+j)*36;
    c.fillStyle='#ffc87d';c.save();c.globalAlpha*=1-u;c.fillRect(x,306-730*u,rand()*3,rand()*9);c.restore();
  }
}

function wind(c,t){
  for(let i=0;i<76;i++){
    c.beginPath();
    for(let k=0;k<=180;k++){
      const u=k/180,a=5.3*u+.007*i+Math.sin(t*1.7)*.4;
      const r=380*(1-u)+i*1.14;
      const x=Math.cos(a)*r+165-u*200,y=Math.sin(a)*r*.6-111+170*u;
      c.lineTo(x,y+14*Math.sin(.06*i+u*9+t*2));
    }
    c.setLineDash([20+i*4,580]);c.lineDashOffset=710*t+i*4;
    c.lineWidth=i%7===0?2.1:.86;c.strokeStyle=i%7===0?'#f9d99d95':'#f7daaa47';c.stroke();
  }
  c.setLineDash([]);
}

export function createNature(noise){
  const sky=cloudBank(noise),heat=surface(216,190);
  const mountains=new Map();
  // A feathered aperture lets the moving landscape blend into the star field.
  const plate=surface(900,720);
  plate.setTransform(.9,0,0,.72,450,360);
  const mask=plate.createRadialGradient(0,0,175,0,0,500);
  mask.addColorStop(0,'#000');mask.addColorStop(.42,'#000d');mask.addColorStop(1,'#0000');
  function ridge(c,seed,y,scale,dunes=false){
    if(!mountains.has(seed))mountains.set(seed,ridges(noise,seed,dunes));
    c.drawImage(mountains.get(seed),-570,y,1140,430*scale);
  }
  function clouds(c,t,y,opacity,flip=1){
    c.save();c.globalAlpha*=opacity;c.scale(flip,1);
    c.drawImage(sky,-735+36*t,y,1370,580);c.restore();
  }
  function paint(c,sign,t){
    const sea=sign===5,sunset=sign===1||sign===7;
    const y=sunset?38:sea?8:sign===6?-145:-58;
    const sun=sign===6?-164:0;
    aura(c,sun,y,650,sea?'#a3c8ee':sign===2?'#e07620':'#fec278',.87,.77);
    const skyOpacity=[.85,.44,.08,.65,.26,.26,.4,.34];
    clouds(c,t,-520-sign*11,skyOpacity[sign],sign%2?-1:1);
    if(sign===0||sunset||sea||sign===6){
      aura(c,sun,y,350,sea?'#d8f3ff':'#ffdf98',.9,.44);
      circle(c,sun,y,sign===0?56:27,sea?'#d8ecff':'#fff1c1');
      aura(c,sun,y,202,'#fff4d7',.5);
    }
    if(sign===0){
      clouds(c,t,-212,.78,-1);clouds(c,t,5,.93);
      aura(c,0,-58,470,'#ffdda2',.9,.10);
    }
    if(sign===1||sea)water(c,t,sea,noise);
    if(sign===2)fire(c,t,noise,heat);
    if(sign===3){
      clouds(c,t,-397,.52);lightning(c,t);
      ridge(c,2,100,.5);
    }
    if(sign===4){clouds(c,t,-210,.24,-1);wind(c,t);}
    if(sign===6){
      ridge(c,5,-182,1.36);clouds(c,t,-165,.31,-1);ridge(c,4,0,1.12);
    }
    if(sign===7){
      for(let j=0;j<4;j++){
        c.save();c.translate((j-2)*t*5,0);ridge(c,8+j,-11+35*j,.48+j*.093,true);c.restore();
      }
      aura(c,0,54,507,'#ffd492',.84,.086);
    }
  }
  return function nature(c,sign,t){
    plate.clearRect(-500,-500,1000,1000);
    plate.save();plate.scale(1,1.39);
    paint(plate,sign,t);
    plate.restore();
    plate.save();plate.globalCompositeOperation='destination-in';
    plate.fillStyle=mask;plate.fillRect(-500,-500,1000,1000);plate.restore();
    c.drawImage(plate.canvas,-500,-360,1000,720);
  };
}
