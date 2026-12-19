import * as T from 'three';
import { createTaijiSculpture } from './TaijiSculpture';
import { polarityPosition, evolvingPosition, hexagramBirth } from './genesisMotion';
const TAU=Math.PI*2, smooth=(a,b,p)=>T.MathUtils.smoothstep(p,a,b),mix=T.MathUtils.lerp;
const vertex=`attribute vec4 seed;uniform float uTime,uProgress,uPixel;varying float vAlpha;varying vec3 vColor;
void main(){float p=uProgress,t=uTime,a=seed.x*6.2831853,r=sqrt(seed.y);vec3 pos=vec3((seed.x-.5)*25.,(seed.y-.5)*16.,(seed.z-.5)*16.);
pos.xy+=vec2(sin(t*.08+seed.w*20.),cos(t*.06+seed.x*15.))*.3;
vec3 orbit=vec3(cos(a+t*.018)*(3.+r*3.),sin(a+t*.018)*(3.+r*3.),(seed.z-.5)*2.);
pos=mix(pos,orbit,smoothstep(.47,.78,p));pos.z+=smoothstep(.88,1.,p)*seed.w*14.;
vAlpha=smoothstep(.11,.23,p)*(.08+seed.z*.34)*(1.-smoothstep(.90,1.,p)*.6);vColor=mix(vec3(.25,.32,.37),vec3(.74,.55,.28),seed.w);
vec4 mv=modelViewMatrix*vec4(pos,1.);gl_PointSize=clamp((.4+seed.z*1.3)*uPixel*12./max(1.,-mv.z),.6,4.);gl_Position=projectionMatrix*mv;}`;
const fragment=`varying float vAlpha;varying vec3 vColor;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vColor,exp(-d*d*24.)*(1.-smoothstep(.3,.5,d))*vAlpha);}`;
const mistFragment=`uniform float uTime,uProgress;varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float n=0.,a=.5;for(int i=0;i<5;i++){n+=noise(p)*a;p=p*2.03+11.7;a*=.5;}return n;}
void main(){vec2 uv=(vUv-.5)*2.;float t=uTime*.018;float n=fbm(uv*2.7+vec2(t,-t));float w=fbm(uv*4.+n*2.-t);float strands=pow(max(0.,1.-abs(w-.52)*5.),3.);vec3 c=mix(vec3(.055,.09,.12),vec3(.32,.23,.12),smoothstep(.35,.75,n));float alpha=(1.-smoothstep(.2,1.,length(uv)))*strands*.65*smoothstep(.10,.22,uProgress);gl_FragColor=vec4(c,alpha);}`;

export function createGenesisScene(canvas,hexagrams,reduced=false){
 let mobile=matchMedia('(max-width:760px)').matches;
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'});renderer.setClearColor(0x030405);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,90),world=new T.Group();scene.add(world);
 scene.add(new T.AmbientLight(0xc4bda8,1.2),new T.HemisphereLight(0xffe3af,0x14202a,1.25));
 const key=new T.DirectionalLight(0xffffff,4);key.position.set(-3,4,6);scene.add(key);const rim=new T.DirectionalLight(0xc1ced6,2.5);rim.position.set(4,-2,4);scene.add(rim);
 const gold=new T.MeshStandardMaterial({color:0xd3b477,metalness:.62,roughness:.27}),ink=new T.MeshStandardMaterial({color:0x20282e,metalness:.5,roughness:.24});
 const uniforms={uTime:{value:0},uProgress:{value:0},uPixel:{value:1}};let seed=431;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const count=mobile?1700:4200,seeds=new Float32Array(count*4);for(let i=0;i<seeds.length;i++)seeds[i]=rand();const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));pg.setAttribute('seed',new T.BufferAttribute(seeds,4));
 const particles=new T.Points(pg,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));particles.frustumCulled=false;world.add(particles);
 const mist=new T.Mesh(new T.PlaneGeometry(26,21),new T.ShaderMaterial({uniforms,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:mistFragment,transparent:true,depthWrite:false}));mist.position.z=-5;world.add(mist);
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;const ctx=glowCanvas.getContext('2d');const gradient=ctx.createRadialGradient(64,64,0,64,64,64);gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.08,'rgba(255,255,255,.95)');gradient.addColorStop(.25,'rgba(255,255,255,.25)');gradient.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);const glowTexture=new T.CanvasTexture(glowCanvas);
 function glow(color){return new T.Sprite(new T.SpriteMaterial({map:glowTexture,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));}
 const spark=glow(0xffdc8d);spark.scale.setScalar(.65);world.add(spark);
 const dots=[glow(0xffd589),glow(0xafc6d6)];dots.forEach(o=>{o.scale.setScalar(.55);world.add(o);});
 function dotPath(i,p,t){return new T.Vector3(...polarityPosition(i,p,reduced?0:t,mobile));}
 const traces=dots.map((_,i)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(100*3),3));const material=new T.PointsMaterial({color:i?0xaac1cf:0xd4ab66,size:.024,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending});const points=new T.Points(g,material);points.frustumCulled=false;world.add(points);return points;});
 const sculpture=createTaijiSculpture(renderer),taiji=sculpture.root;world.add(taiji);
 function glyph(bits,width=.65,height=.06,gap=.15){const g=new T.Group();bits.forEach((bit,row)=>{(bit?[0]:[-width*.29,width*.29]).forEach(x=>{const m=new T.Mesh(new T.BoxGeometry(bit?width:width*.42,height,.07),gold);m.position.set(x,(row-(bits.length-1)/2)*gap,0);g.add(m);});});return g;}
 const four=new T.Group();world.add(four);const fourObjects=[[1,1],[0,1],[0,0],[1,0]].map(b=>{const g=glyph(b,.52,.065,.16);four.add(g);return g;});
 const bagua=new T.Group();world.add(bagua);const eightObjects=[[1,1,1],[1,1,0],[1,0,1],[1,0,0],[0,1,1],[0,1,0],[0,0,1],[0,0,0]].map(b=>{const g=glyph(b,.58,.065,.15);bagua.add(g);return g;});
 const plate=new T.Group(),rimGroup=new T.Group();world.add(plate);plate.add(rimGroup);
 const guas=hexagrams.map((h,i)=>{const g=glyph(h.bits,.23,.025,.06);plate.add(g);return g;});
 [4.25,4.95,5.05].forEach(r=>rimGroup.add(new T.Mesh(new T.TorusGeometry(r,.0035,4,256),new T.MeshBasicMaterial({color:0x9e7d43,transparent:true}))));
 for(let i=0;i<128;i++){const a=i*TAU/128;const m=new T.Mesh(new T.BoxGeometry(.005,.05,.015),gold);m.position.set(Math.cos(a)*5.0,Math.sin(a)*5.0,0);m.rotation.z=a-Math.PI/2;rimGroup.add(m);}
 function orbitObjects(objects,p,t){objects.forEach((o,i)=>{const state=evolvingPosition(i,objects.length,p,t);o.position.set(...state.position);o.rotation.set(Math.sin(p*20+i)*.3,Math.cos(p*17+i)*.22,state.rotation);o.scale.setScalar(Math.max(.001,state.scale));});}
 const ray=new T.Raycaster(),mouse=new T.Vector2(),projected=new T.Vector3();let width=1,height=1,pNow=0,selected=-1,pixel=1,slow=0;
 function resize(){mobile=matchMedia('(max-width:760px)').matches;width=canvas.clientWidth;height=canvas.clientHeight;pixel=Math.min(devicePixelRatio,mobile?1.25:1.65);renderer.setPixelRatio(pixel);renderer.setSize(width,height,false);camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();uniforms.uPixel.value=pixel;}
 function draw(p,time,pointer={x:0,y:0},delta=16){
  pNow=p;const t=reduced?0:time;uniforms.uTime.value=t;uniforms.uProgress.value=p;
  const descent=smooth(.115,.215,p);spark.visible=p>.105&&p<.227;spark.position.set(.12*Math.sin(descent*Math.PI),mix(5.8,-.15,descent*descent),0);spark.material.opacity=smooth(.105,.12,p)*(1-smooth(.213,.227,p));spark.scale.setScalar(.55+Math.sin(descent*Math.PI)*.2);
  const dotOpacity=smooth(.215,.235,p)*(1-smooth(.405,.446,p));dots.forEach((o,i)=>{o.visible=dotOpacity>.001;o.position.copy(dotPath(i,p,t));o.material.opacity=dotOpacity;});
  traces.forEach((trace,i)=>{trace.visible=dotOpacity>.001;trace.material.opacity=dotOpacity*.45;const attr=trace.geometry.attributes.position;for(let j=0;j<100;j++){const f=j/100,q=dotPath(i,Math.max(.22,p-f*.035),t-f*.9);attr.setXYZ(j,q.x+Math.sin(j*4.1)*f*.025,q.y+Math.cos(j*7.3)*f*.025,q.z);}attr.needsUpdate=true;});
  const form=smooth(.413,.452,p),coreSpin=smooth(.452,.52,p)*TAU*2;
  taiji.visible=form>.001;sculpture.update(form,t);taiji.scale.setScalar(.35+.65*form);
  const unrest=smooth(.52,.65,p)*(1-smooth(.78,.86,p));
  taiji.rotation.set(.17+Math.sin(p*71)*.15*unrest,.12*Math.sin(p*42)*unrest,coreSpin+smooth(.52,.79,p)*TAU*1.3+t*.075);
  four.visible=p>.52&&p<.675;bagua.visible=p>.65&&p<.812;
  orbitObjects(fourObjects,p,t);orbitObjects(eightObjects,p,t);
  const pull=smooth(.53,.83,p),distance=mobile?mix(14.0,Math.max(19,14.6/Math.min(1,camera.aspect)),pull):mix(13.5,18.5,pull);
  const diskGrow=smooth(.78,.855,p),diskSpin=smooth(.81,.86,p);plate.visible=diskGrow>.001;plate.rotation.set(.08*diskSpin,Math.sin(t*.025)*.04*diskSpin,(-p*.8+t*.016)*diskSpin);rimGroup.visible=p<.905;rimGroup.scale.setScalar(Math.max(.001,diskGrow));
  const scatter=smooth(.89,1,p);guas.forEach((o,i)=>{const a=Math.PI/2-i*TAU/64,fly=smooth(.89+(i%8)*.002,.996,p),emerge=smooth(.78+(i%8)*.001,.855,p),birth=hexagramBirth(i,t),radius=4.6;const twist=Math.sin(emerge*Math.PI)*((i%8)-3.5)*.07;const x=mix(birth.position[0],Math.cos(a+twist)*radius,emerge),y=mix(birth.position[1],Math.sin(a+twist)*radius,emerge);o.position.set(mix(x,Math.sin(i*2.39996)*(mobile?5:9),fly),mix(y,Math.cos(i*1.733)*6,fly),mix(birth.position[2],0,emerge)+fly*(distance-1.8+(i%4)*.3));o.rotation.set(fly*Math.sin(i)*.5,fly*Math.cos(i)*.4,mix(birth.rotation,a-Math.PI/2,emerge)+fly*.7);o.scale.setScalar(Math.max(.001,emerge)*(1+fly*.8)*(i===selected?1.18:1));});
  camera.position.set(pointer.x*.12,-pointer.y*.08,distance);camera.lookAt(0,0,0);
  world.position.set(mobile?0:1.45*smooth(.18,.35,p)*(1-scatter),mobile?-mix(.65,2.65,pull):0,0);world.rotation.y=pointer.x*.018;world.rotation.x=pointer.y*.015;
  renderer.render(scene,camera);slow=delta>38?slow+1:Math.max(0,slow-1);if(slow>80&&pixel>1){pixel=1;renderer.setPixelRatio(1);uniforms.uPixel.value=1;slow=0;}
 }
 function pick(x,y){if(pNow<.80||pNow>.89)return -1;const rect=canvas.getBoundingClientRect();mouse.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);ray.setFromCamera(mouse,camera);const hits=ray.intersectObjects(guas,true);if(!hits.length)return -1;let o=hits[0].object;while(o.parent!==plate&&o.parent)o=o.parent;return guas.indexOf(o);}
 function labels(){if(pNow<.90||pNow>.982)return [];return guas.flatMap((o,i)=>{if(i%8!==0)return [];o.getWorldPosition(projected);projected.project(camera);const x=(projected.x*.5+.5)*width,y=(-projected.y*.5+.5)*height;return projected.z<1&&x>30&&x<width-50&&y>100&&y<height-80?[{i,name:hexagrams[i].name,x,y}]:[];});}
 const lost=e=>{e.preventDefault();canvas.dispatchEvent(new CustomEvent('genesis-failure'));};canvas.addEventListener('webglcontextlost',lost);resize();
 return {draw,resize,pick,labels,select(i){selected=i;},dispose(){canvas.removeEventListener('webglcontextlost',lost);const geos=new Set(),mats=new Set();scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());glowTexture.dispose();sculpture.dispose();renderer.dispose();}};
}
