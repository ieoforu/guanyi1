import * as THREE from 'three';

export const trigrams = [
  { name: '离', nature: '火', direction: '南', bits: [1, 0, 1] },
  { name: '坤', nature: '地', direction: '西南', bits: [0, 0, 0] },
  { name: '兑', nature: '泽', direction: '西', bits: [1, 1, 0] },
  { name: '乾', nature: '天', direction: '西北', bits: [1, 1, 1] },
  { name: '坎', nature: '水', direction: '北', bits: [0, 1, 0] },
  { name: '艮', nature: '山', direction: '东北', bits: [0, 0, 1] },
  { name: '震', nature: '雷', direction: '东', bits: [1, 0, 0] },
  { name: '巽', nature: '风', direction: '东南', bits: [0, 1, 1] },
];
const smooth = (a,b,p) => THREE.MathUtils.smoothstep(p,a,b);
const mix = THREE.MathUtils.lerp;
const vertex = `
attribute vec4 seed;
uniform float uTime, uProgress, uPixel;
varying vec3 vColor;
varying float vAlpha;
const float PI=3.14159265359;
vec3 polar(float r,float a,float z){return vec3(r*cos(a),r*sin(a),z);}
void main(){
 float p=uProgress, t=uTime, a=seed.x*6.2831853, r=sqrt(seed.y);
 vec3 chaos=vec3((seed.x-.5)*24.,(seed.y-.5)*16.,(seed.z-.5)*20.);
 chaos.xy+=vec2(sin(t*.11+seed.w*30.),cos(t*.09+seed.x*20.))*.22;
 vec3 vortex=polar((.3+r*4.8)*(1.-smoothstep(.45,.95,p)*.55),a+r*8.+t*.07,(seed.z-.5)*1.5);
 float side=step(.5,seed.w);
 float swirl=a+t*.1;
 vec3 dual=vec3((side*2.-1.)*2.3,0.,0.)+polar(.15+r*1.35,swirl+r*5.,sin(a*2.+t*.2)*.65);
 float quadrant=floor(seed.w*4.);
 vec3 four=polar(2.45,quadrant*PI*.5+PI*.25,0.)+polar(r*.8,swirl*1.3,sin(a)*.45);
 float octant=floor(seed.w*8.);
 vec3 eight=polar(3.25,octant*PI*.25+PI*.5,0.)+polar(r*.38,swirl,(seed.z-.5)*.4);
 vec3 universe=polar(1.+r*10.,a+r*4.+t*.025,(seed.z-.5)*7.);
 vec3 finalForm=polar(r*3.8,a,(seed.z-.5)*.45);
 vec3 pos=mix(chaos,vortex,smoothstep(.08,.62,p));
 pos=mix(pos,dual,smoothstep(1.,1.8,p));
 pos=mix(pos,four,smoothstep(2.,2.8,p));
 pos=mix(pos,eight,smoothstep(3.,3.7,p));
 pos=mix(pos,universe,smoothstep(4.,4.9,p));
 pos=mix(pos,finalForm,smoothstep(6.,6.9,p));
 vec3 gold=vec3(.82,.57,.26), white=vec3(.86,.9,1.);
 vColor=mix(gold,white,step(.72,seed.w));
 float energy=smoothstep(.15,.7,p)*(1.-smoothstep(3.8,4.6,p));
 vColor=mix(vColor,mix(vec3(.18,.23,.3),white,side),energy*.82);
 if(p>2.&&p<3.7){vColor=mix(vColor,vec3(.2,.55,.52),step(2.5,quadrant)*.5);}
 vAlpha=smoothstep(.012,.18,p)*(.25+seed.z*.65);
 vAlpha*=1.-smoothstep(.62,.95,p)*.78*(1.-smoothstep(1.,1.45,p));
 vec4 mv=modelViewMatrix*vec4(pos,1.);
 gl_PointSize=clamp((.7+seed.z*1.7)*uPixel*12./max(1.,-mv.z),1.,7.);
 gl_Position=projectionMatrix*mv;
}`;
const fragment = `varying vec3 vColor; varying float vAlpha;
void main(){float d=length(gl_PointCoord-.5);float a=exp(-d*d*22.)*(1.-smoothstep(.32,.5,d));gl_FragColor=vec4(vColor,a*vAlpha);}`;
const fluidFragment = `
uniform float uTime,uProgress; varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float n=0.,a=.5;for(int i=0;i<5;i++){n+=a*noise(p);p=p*2.03+17.1;a*=.5;}return n;}
void main(){
 vec2 uv=(vUv-.5)*2.;float r=length(uv),a=atan(uv.y,uv.x);float p=uProgress;
 float n=fbm(vec2(a*2.+r*9.-uTime*.08,r*7.+uTime*.035));
 float wisps=pow(fbm(uv*5.+n*2.+uTime*.018),3.);
 float ring=exp(-pow((r-(.28+.07*sin(a*2.+uTime*.06)))*7.,2.));
 float stream=pow(max(0.,sin(a*2.+r*14.-uTime*.12+n*3.)),5.);
 float visibility=smoothstep(.08,.55,p)*(1.-smoothstep(4.,5.,p)) + smoothstep(6.,6.8,p)*.45;
 float alpha=(wisps*.4+stream*ring*.22)*visibility*(1.-smoothstep(.65,1.,r));
 vec3 color=mix(vec3(.20,.26,.33),vec3(.9,.83,.65),smoothstep(-.4,.6,sin(a*2.+r*4.)));
 gl_FragColor=vec4(color,alpha);
}`;

export function createTaichiScene(canvas, { reduced = false, onFailure = () => {} } = {}) {
 const mobile = matchMedia('(max-width: 760px)').matches;
 const renderer = new THREE.WebGLRenderer({canvas, antialias: !mobile, alpha:false, powerPreference:'high-performance'});
 renderer.setClearColor(0x000000,1);
 renderer.outputColorSpace = THREE.SRGBColorSpace;
 renderer.toneMapping = THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure = 1.25;
 const scene = new THREE.Scene();
 const camera = new THREE.PerspectiveCamera(43,1,.1,80);
 const world = new THREE.Group(); scene.add(world);
 scene.add(new THREE.AmbientLight(0x8093af,1.1));
 const key = new THREE.DirectionalLight(0xffedce,3.4); key.position.set(-3,5,7); scene.add(key);
 const rim = new THREE.PointLight(0xb8d8ff,45,25); rim.position.set(4,1,2); scene.add(rim);
 const uniforms = {uTime:{value:0},uProgress:{value:0},uPixel:{value:1}};
 const count=mobile?5200:15000;
 const seeds=new Float32Array(count*4);
 let rng=431;
 const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 for(let i=0;i<seeds.length;i++)seeds[i]=random();
 const pg=new THREE.BufferGeometry();
 pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3));
 pg.setAttribute('seed',new THREE.BufferAttribute(seeds,4));
 const particles=new THREE.Points(pg,new THREE.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
 particles.frustumCulled=false; world.add(particles);
 const mist=new THREE.Mesh(new THREE.PlaneGeometry(15,15),new THREE.ShaderMaterial({uniforms,vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:fluidFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
 mist.position.z=-.6;world.add(mist);

 const taiji=new THREE.Group();world.add(taiji);
 const shape=new THREE.Shape();
 shape.moveTo(0,1.65);
 shape.absarc(0,0,1.65,Math.PI/2,Math.PI*1.5,false);
 shape.absarc(0,-.825,.825,-Math.PI/2,Math.PI/2,false);
 shape.absarc(0,.825,.825,-Math.PI/2,Math.PI/2,true);
 shape.closePath();
 const fishGeometry=new THREE.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.018,bevelThickness:.018,curveSegments:80});
 const white=new THREE.MeshStandardMaterial({color:0xf4efe1,metalness:.28,roughness:.29,transparent:true});
 const black=new THREE.MeshStandardMaterial({color:0x070b12,metalness:.45,roughness:.3,transparent:true});
 const yang=new THREE.Group(),yin=new THREE.Group();taiji.add(yang,yin);
 yang.add(new THREE.Mesh(fishGeometry,white));
 const dark=new THREE.Mesh(fishGeometry,black);dark.rotation.z=Math.PI;yin.add(dark);
 const eyeGeometry=new THREE.CylinderGeometry(.205,.205,.024,48);
 const eyeDark=new THREE.Mesh(eyeGeometry,black);eyeDark.rotation.x=Math.PI/2;eyeDark.position.set(0,-.825,.202);yang.add(eyeDark);
 const eyeLight=new THREE.Mesh(eyeGeometry,white);eyeLight.rotation.x=Math.PI/2;eyeLight.position.set(0,.825,.202);yin.add(eyeLight);
 const edge=new THREE.Mesh(new THREE.TorusGeometry(1.68,.007,6,160),new THREE.MeshBasicMaterial({color:0xd5b77b,transparent:true}));taiji.add(edge);

 const bagua=new THREE.Group();world.add(bagua);
 const guaObjects=trigrams.map((gua,i)=>{
  const group=new THREE.Group(), angle=-i*Math.PI/4+Math.PI/2;
  group.position.set(Math.cos(angle)*3.25,Math.sin(angle)*3.25,0);
  const material=new THREE.MeshStandardMaterial({color:0xd8bf88,emissive:0x8d622b,emissiveIntensity:.3,metalness:.72,roughness:.3,transparent:true});
  gua.bits.forEach((bit,row)=>{
   const width=bit?.62:.255;
   (bit?[0]:[-.1825,.1825]).forEach(x=>{const line=new THREE.Mesh(new THREE.BoxGeometry(width,.064,.065),material);line.position.set(x,(row-1)*.14,0);group.add(line);});
  });
  bagua.add(group);return {group,material};
 });
 const orbit=new THREE.Mesh(new THREE.TorusGeometry(3.26,.004,4,192),new THREE.MeshBasicMaterial({color:0x846641,transparent:true}));orbit.position.z=-.12;bagua.add(orbit);

 // A real relief landscape: river valley, instanced trees, sun and moon.
 const landscape=new THREE.Group();scene.add(landscape);
 const terrain=new THREE.PlaneGeometry(28,28,mobile?64:110,mobile?64:110);
 const h=(x,z)=>{
  const river=Math.sin(z*.25)*1.9;
  const bank=smooth(.6,4,Math.abs(x-river));
  return (.45+Math.pow(Math.abs(Math.sin(x*.43+z*.2)*Math.cos(z*.29)),1.7)*2.6+Math.sin(x*1.3+z)*.18)*bank;
 };
 const pos=terrain.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getY(i);pos.setXYZ(i,x,h(x,z),z);}
 terrain.computeVertexNormals();
 const groundMaterial=new THREE.MeshStandardMaterial({color:0x1b3935,roughness:.9,metalness:.15,transparent:true,side:THREE.DoubleSide});
 landscape.add(new THREE.Mesh(terrain,groundMaterial));
 const waterMaterial=new THREE.MeshStandardMaterial({color:0x447c87,emissive:0x17383f,metalness:.7,roughness:.2,transparent:true});
 const water=new THREE.Mesh(new THREE.PlaneGeometry(28,28),waterMaterial);water.rotation.x=-Math.PI/2;water.position.y=.14;landscape.add(water);
 const treeMaterial=new THREE.MeshStandardMaterial({color:0x305944,roughness:1,transparent:true});
 const trees=new THREE.InstancedMesh(new THREE.ConeGeometry(.16,.8,5),treeMaterial,mobile?180:550);
 const dummy=new THREE.Object3D();
 for(let i=0;i<trees.count;i++){let x=(random()-.5)*25,z=(random()-.5)*25;const y=h(x,z);dummy.position.set(x,y+.3,z);dummy.scale.setScalar(y<.3?0:.6+random());dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix);}landscape.add(trees);
 landscape.position.set(0,-3,-3);
 const sunMaterial=new THREE.MeshBasicMaterial({color:0xffd5a0,transparent:true});
 const sun=new THREE.Mesh(new THREE.SphereGeometry(.65,32,20),sunMaterial);sun.position.set(-5,4,-9);scene.add(sun);
 const moonMaterial=new THREE.MeshStandardMaterial({color:0xb9cbdc,emissive:0x263247,transparent:true});
 const moon=new THREE.Mesh(new THREE.SphereGeometry(.4,24,16),moonMaterial);moon.position.set(5,2,-6);scene.add(moon);

 let width=1,height=1,pixel=1,slow=0,selected=-1;
 const projection=new THREE.Vector3();
 function resize(){width=canvas.clientWidth;height=canvas.clientHeight;pixel=Math.min(devicePixelRatio,mobile?1.35:1.7);renderer.setPixelRatio(pixel);renderer.setSize(width,height,false);camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();uniforms.uPixel.value=pixel;}
 function draw(p,time,pointer={x:0,y:0},delta=16){
  uniforms.uProgress.value=p;uniforms.uTime.value=reduced?0:time;
  const arise=smooth(.49,.96,p), separate=smooth(1.05,1.83,p);
  const returnToOne=smooth(6.,6.85,p);
  const fishOpacity=arise*(1-smooth(1.3,2.,p)) + returnToOne*.9;
  taiji.visible=fishOpacity>.001;
  white.opacity=black.opacity=Math.min(1,fishOpacity);edge.material.opacity=fishOpacity*.5*(1-separate+returnToOne);
  const split=separate*(1-returnToOne);
  yang.position.x=-split*1.9;yin.position.x=split*1.9;
  yang.rotation.y=-split*.5;yin.rotation.y=split*.5;
  taiji.rotation.set(.14+Math.sin(p)*.08,Math.sin(p*.7)*.15,-.16+smooth(.8,2,p)*.5+returnToOne*.5);
  taiji.scale.setScalar(mix(.6,1,arise)*(1+returnToOne*.3));
  const guaAlpha=smooth(3.05,3.75,p)*(1-smooth(4.1,4.7,p))+returnToOne*.5;
  bagua.visible=guaAlpha>.001;bagua.rotation.z=-smooth(4,4.8,p)*.8+returnToOne*.8;
  guaObjects.forEach(({group,material},i)=>{material.opacity=guaAlpha*(selected<0||selected===i?1:.3);material.emissiveIntensity=selected===i?1.5:.3;group.scale.setScalar(.15+.85*smooth(3+i*.065,3.4+i*.065,p));});
  orbit.material.opacity=guaAlpha*.3;
  const life=smooth(4.6,5.3,p)*(1-smooth(6.,6.65,p));
  landscape.visible=life>.001;landscape.scale.y=Math.max(.001,smooth(4.8,5.6,p));
  groundMaterial.opacity=life;treeMaterial.opacity=life;waterMaterial.opacity=life*.8;
  sunMaterial.opacity=moonMaterial.opacity=smooth(4.2,4.9,p)*(1-returnToOne);
  sun.visible=moon.visible=sunMaterial.opacity>.001;
  const travel=smooth(5,6,p)*(1-returnToOne);
  const distance=(mobile?15.8:12.8)-smooth(0,1,p)*1.3+smooth(3.8,4.8,p)*3.5-travel*5+returnToOne*1;
  camera.position.set(Math.sin(p*.6)*.7+pointer.x*.22, .2+travel*1.4-pointer.y*.15, distance);
  camera.lookAt(pointer.x*.08,travel*-.4,0);
  world.rotation.y=pointer.x*.025;world.rotation.x=pointer.y*.02;
  renderer.render(scene,camera);
  if(delta>32&&!reduced)slow++;else slow=Math.max(0,slow-1);
  if(slow>100&&pixel>1){pixel=1;renderer.setPixelRatio(1);uniforms.uPixel.value=1;slow=0;}
 }
 function labels(){return guaObjects.map(({group},i)=>{group.getWorldPosition(projection);projection.y-=.42;projection.project(camera);return {i,x:(projection.x*.5+.5)*width,y:(-.5*projection.y+.5)*height};});}
 const lost=e=>{e.preventDefault();onFailure('三维画面暂时中断，请重新加载。');};
 canvas.addEventListener('webglcontextlost',lost);
 resize();
 return {draw,resize,labels,select(i){selected=i;},dispose(){canvas.removeEventListener('webglcontextlost',lost);const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();}};
}
