import * as T from 'three';
const TAU = Math.PI * 2;
const s = (a,b,p) => T.MathUtils.smoothstep(p,a,b);
const lerp = T.MathUtils.lerp;
const particleVertex = `
attribute vec4 seed; uniform float uTime,uProgress,uPixel; varying float vAlpha; varying vec3 vColor;
void main(){
 float p=uProgress,t=uTime,a=seed.x*6.2831853,r=sqrt(seed.y);
 vec3 chaos=vec3((seed.x-.5)*23.,(seed.y-.5)*15.,(seed.z-.5)*12.);
 chaos.xy+=vec2(sin(t*.12+seed.w*20.),cos(t*.09+seed.x*20.))*.3;
 float swirl=a+r*6.+t*.04;
 vec3 vortex=vec3(cos(swirl)*r*4.,sin(swirl)*r*3.,(seed.z-.5)*3.);
 vec3 pos=mix(chaos,vortex,smoothstep(.10,.27,p));
 float side=step(.5,seed.w), angle=p*30.+side*3.14159265;
 vec3 fish=vec3(cos(angle)*1.8,sin(angle)*1.15,sin(angle)*.6)+vec3(cos(a)*r*.6,sin(a)*r*.4,(seed.z-.5)*.3);
 pos=mix(pos,fish,smoothstep(.29,.36,p)*(1.-smoothstep(.47,.57,p)));
 float q=floor(seed.w*4.);vec3 four=vec3(cos(q*1.5708+.7854)*2.2,sin(q*1.5708+.7854)*2.2,0.)+vec3(cos(a),sin(a),0.)*r*.4;
 pos=mix(pos,four,smoothstep(.55,.61,p));
 vec3 orbit=vec3(cos(a+t*.025)*(3.4+r*1.7),sin(a+t*.025)*(3.4+r*1.7),(seed.z-.5)*.5);
 pos=mix(pos,orbit,smoothstep(.64,.84,p));
 vAlpha=(.12+seed.z*.65)*(1.-smoothstep(.37,.52,p)*.65);
 vColor=mix(vec3(.39,.29,.15),vec3(.88,.72,.43),seed.w);
 vec4 mv=modelViewMatrix*vec4(pos,1.);gl_PointSize=clamp((.5+seed.z*1.6)*uPixel*13./max(1.,-mv.z),.65,4.);gl_Position=projectionMatrix*mv;
}`;
const particleFragment=`varying float vAlpha;varying vec3 vColor;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vColor,exp(-d*d*25.)*(1.-smoothstep(.3,.5,d))*vAlpha);}`;
const mistFragment=`
uniform float uTime,uProgress;varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float n=0.,a=.5;for(int i=0;i<5;i++){n+=noise(p)*a;p=p*2.03+11.7;a*=.5;}return n;}
void main(){vec2 uv=(vUv-.5)*2.;float t=uTime*.035,r=length(uv);float n=fbm(uv*3.+vec2(t,-t));float w=fbm(uv*4.+n*2.-t);float edge=1.-smoothstep(.2,1.,r);float tendril=pow(max(0.,1.-abs(w-.52)*5.),3.);vec3 c=mix(vec3(.08,.09,.10),vec3(.39,.29,.16),smoothstep(.4,.75,n));gl_FragColor=vec4(c,edge*tendril*(.4+.4*smoothstep(.08,.2,uProgress))*(1.-smoothstep(.6,.85,uProgress)));}`;

export function createGenesisScene(canvas, hexagrams, reduced = false) {
 let mobile = matchMedia('(max-width:760px)').matches;
 const renderer = new T.WebGLRenderer({canvas,alpha:false,antialias:!mobile,powerPreference:'high-performance'});
 renderer.setClearColor(0x050505); renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,70),world=new T.Group();scene.add(world);
 scene.add(new T.AmbientLight(0xc0b6a1,1.3));
 const light=new T.DirectionalLight(0xffe4b0,4);light.position.set(-3,5,6);scene.add(light);
 const rim=new T.DirectionalLight(0xadb8c6,2);rim.position.set(4,-1,3);scene.add(rim);
 scene.add(new T.HemisphereLight(0xffe8c5,0x151617,1.0));
 const gold=new T.MeshStandardMaterial({color:0xe0bf82,metalness:.58,roughness:.26,transparent:true});
 const black=new T.MeshStandardMaterial({color:0x1b1e21,metalness:.42,roughness:.28,transparent:true});
 const uniforms={uTime:{value:0},uProgress:{value:0},uPixel:{value:1}};
 let seed=9741;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const count=mobile?1800:5400, seeds=new Float32Array(count*4);for(let i=0;i<seeds.length;i++)seeds[i]=random();
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));geo.setAttribute('seed',new T.BufferAttribute(seeds,4));
 const points=new T.Points(geo,new T.ShaderMaterial({uniforms,vertexShader:particleVertex,fragmentShader:particleFragment,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));points.frustumCulled=false;world.add(points);
 const mist=new T.Mesh(new T.PlaneGeometry(20,16),new T.ShaderMaterial({uniforms,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:mistFragment,transparent:true,depthWrite:false}));mist.position.z=-3;world.add(mist);
 const halo=new T.Group();world.add(halo);
 const ringMaterial=new T.MeshStandardMaterial({color:0xab8851,metalness:.9,roughness:.3,transparent:true});
 [2.27,2.32,2.65].forEach((r,i)=>{const m=new T.Mesh(new T.TorusGeometry(r,i===0?.018:.003,8,240),ringMaterial);m.rotation.set(.15+i*.05,-.18,0);halo.add(m);});
 const taiji=new T.Group();world.add(taiji);
 const shape=new T.Shape();const R=1.45;
 shape.moveTo(0,R);shape.absarc(0,0,R,Math.PI/2,Math.PI*1.5,false);shape.absarc(0,-R/2,R/2,-Math.PI/2,Math.PI/2,false);shape.absarc(0,R/2,R/2,-Math.PI/2,Math.PI/2,true);shape.closePath();
 const fishGeo=new T.ExtrudeGeometry(shape,{depth:.19,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.025,bevelThickness:.035,curveSegments:64});
 const fish=[new T.Group(),new T.Group()];taiji.add(...fish);
 fish.forEach((g,i)=>{const body=new T.Mesh(fishGeo,i?black:gold);body.rotation.z=i*Math.PI;g.add(body);const eye=new T.Mesh(new T.SphereGeometry(.16,24,12),i?gold:black);eye.scale.z=.25;eye.position.set(0,(i?1:-1)*R/2,.235);g.add(eye);});
 const tails=fish.map((g,i)=>{const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(100*3),3));const material=new T.PointsMaterial({color:i?0x9eaaa6:0xdabc82,size:.023,transparent:true,depthWrite:false,blending:T.AdditiveBlending});const tail=new T.Points(geometry,material);tail.frustumCulled=false;g.add(tail);return tail;});
 const rainMat=new T.MeshBasicMaterial({color:0xe6c88e,transparent:true});
 const rain=new T.InstancedMesh(new T.SphereGeometry(.026,6,6),rainMat,30);world.add(rain);const dummy=new T.Object3D();
 const ripples=Array.from({length:6},()=>{const m=new T.Mesh(new T.TorusGeometry(1,.007,4,96),new T.MeshBasicMaterial({color:0xa98a54,transparent:true,depthWrite:false}));m.rotation.x=1.1;world.add(m);return m;});
 function glyph(bits,w=.7,h=.07,gap=.14){const group=new T.Group();bits.forEach((bit,row)=>{const pieces=bit?[0]:[-w*.29,w*.29];pieces.forEach(x=>{const mesh=new T.Mesh(new T.BoxGeometry(bit?w:w*.42,h,.065),gold);mesh.position.set(x,(row-(bits.length-1)/2)*gap,0);group.add(mesh);});});return group;}
 const four=new T.Group();world.add(four);[[1,1],[0,1],[0,0],[1,0]].forEach((b,i)=>{const g=glyph(b);g.position.set(Math.cos(i*TAU/4+Math.PI/4)*2.2,Math.sin(i*TAU/4+Math.PI/4)*2.2,0);four.add(g);});
 const trigramBits=[[1,1,1],[1,1,0],[1,0,1],[1,0,0],[0,1,1],[0,1,0],[0,0,1],[0,0,0]];
 const bagua=new T.Group();world.add(bagua);trigramBits.forEach((bits,i)=>{const g=glyph(bits,.72,.065,.16);const a=Math.PI/2-i*TAU/8;g.position.set(Math.cos(a)*2.4,Math.sin(a)*2.4,0);g.rotation.z=a-Math.PI/2;bagua.add(g);});
 const plate=new T.Group();world.add(plate);const guas=hexagrams.map((h,i)=>{const g=glyph(h.bits,.24,.024,.063);const a=Math.PI/2-i*TAU/64;g.position.set(Math.cos(a)*3.85,Math.sin(a)*3.85,0);g.rotation.z=a-Math.PI/2;plate.add(g);return g;});
 [3.48,4.23,4.33].forEach(r=>{const m=new T.Mesh(new T.TorusGeometry(r,.0035,4,256),new T.MeshBasicMaterial({color:0x9d7d47}));plate.add(m);});
 const tickGeo=new T.BoxGeometry(.006,.045,.02);for(let i=0;i<128;i++){const a=i*TAU/128;const m=new T.Mesh(tickGeo,ringMaterial);m.position.set(Math.sin(a)*4.28,Math.cos(a)*4.28,0);m.rotation.z=-a;plate.add(m);}
 const ray=new T.Raycaster(),mouse=new T.Vector2(),projected=new T.Vector3();let pNow=0,selected=-1,pixel=1,slow=0;
 function resize(){mobile=matchMedia('(max-width:760px)').matches;const w=canvas.clientWidth,h=canvas.clientHeight;pixel=Math.min(devicePixelRatio,mobile?1.3:1.65);renderer.setPixelRatio(pixel);renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();uniforms.uPixel.value=pixel;}
 function draw(p,t,pointer={x:0,y:0},delta=16){
  pNow=p;uniforms.uTime.value=reduced?0:t;uniforms.uProgress.value=p;
  const focus=s(.07,.20,p),chase=s(.31,.40,p)*(1-s(.46,.55,p)),merge=s(.46,.55,p);
  const hero=1-s(.10,.20,p),heroFish=1-s(.06,.12,p),fishAlpha=s(.27,.34,p)*(1-s(.55,.62,p));
  gold.opacity=black.opacity=1;taiji.visible=fishAlpha>.001||heroFish>.001;
  taiji.scale.setScalar(heroFish*.85+fishAlpha*(.78+merge*.22));
  taiji.position.set(lerp(mobile?0:2.65,0,focus),mobile?-.8:0,0);
  taiji.rotation.set(lerp(.2,0,merge),lerp(-.28,0,merge),hero*.25+merge*.9);
  const angle=p*34;
  fish.forEach((g,i)=>{const a=angle+i*Math.PI+(reduced?0:Math.sin(t*.7)*.07*chase);g.position.set(Math.cos(a)*1.8*chase,Math.sin(a)*1.35*chase,Math.sin(a)*.65*chase);g.rotation.set(Math.sin(a)*.3*chase,Math.cos(a)*.3*chase,chase*(a+Math.PI*.5));});
  tails.forEach((tail,i)=>{tail.visible=chase>.01;tail.material.opacity=chase*.55;const attr=tail.geometry.attributes.position;for(let j=0;j<100;j++){const f=j/100,sign=i?-1:1;attr.setXYZ(j,Math.sin(f*8-t*2)*.23*f+(j%3-1)*f*.04,sign*(R+f*1.15),Math.cos(f*8-t)*f*.1);}attr.needsUpdate=true;});
  halo.position.copy(taiji.position);halo.rotation.set(.15+focus*.4,-.25+pointer.x*.05,t*.012);ringMaterial.opacity=hero*.72+fishAlpha*.32;
  halo.scale.setScalar(1+focus*.25);
  const rainAlpha=s(.16,.21,p)*(1-s(.30,.36,p));rain.visible=rainAlpha>.001;rainMat.opacity=rainAlpha;
  const rainCount=1+Math.floor(s(.20,.29,p)*29);
  for(let i=0;i<30;i++){const f=i===0?T.MathUtils.clamp((p-.17)/.12,0,1):(p*7+i*.137)%1;dummy.position.set(i===0?0:Math.sin(i*42.1)*2.3,5-f*7,(Math.cos(i*12.1))*.8);const size=i<rainCount?(i===0?1.7:1):0;dummy.scale.set(size,(2.5+f*3)*size,size);dummy.updateMatrix();rain.setMatrixAt(i,dummy.matrix);}rain.instanceMatrix.needsUpdate=true;
  ripples.forEach((m,i)=>{const f=(p*6+i/6)%1;m.position.set(Math.sin(i*3)*1.2,-1.9,0);m.scale.setScalar(.05+f*2.6);m.material.opacity=rainAlpha*(1-f)*.45;m.visible=rain.visible;});
  four.visible=p>.54&&p<.68;four.scale.setScalar(.4+.6*s(.54,.60,p));four.rotation.z=s(.60,.68,p)*.3;
  bagua.visible=p>.63;bagua.scale.setScalar((.3+.7*s(.63,.72,p))*(1-s(.85,1,p)*.45));bagua.rotation.z=-s(.67,.9,p)*.45+t*.018;
  plate.visible=p>.78;const grow=s(.78,.94,p);plate.scale.setScalar(.2+grow*.8);plate.rotation.set((1-grow)*.5+.12,Math.sin(t*.035)*.05,-s(.79,1,p)*.3+t*.009);
  guas.forEach((g,i)=>{g.position.z=i===selected?.18:0;g.scale.setScalar(i===selected?1.2:1);});
  const pull=s(.69,.98,p),distance=mobile?lerp(15.7,Math.max(18.2,12.8/Math.min(1,camera.aspect)),pull):12.8+pull*2.5;camera.position.set(pointer.x*.15,-pointer.y*.10,distance);camera.lookAt(0,mobile?-.25:0,0);
  world.position.set(mobile?0:(1-hero)*1.1,mobile?-.35-pull*2.1:0,0);world.rotation.y=pointer.x*.025;world.rotation.x=pointer.y*.018;renderer.render(scene,camera);
  slow=delta>38?slow+1:Math.max(0,slow-1);if(slow>80&&pixel>1){pixel=1;renderer.setPixelRatio(1);uniforms.uPixel.value=1;slow=0;}
 }
 function pick(x,y){if(pNow<.9)return -1;const rect=canvas.getBoundingClientRect();mouse.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);ray.setFromCamera(mouse,camera);const hits=ray.intersectObjects(guas,true);if(!hits.length)return -1;let o=hits[0].object;while(o.parent!==plate&&o.parent)o=o.parent;return guas.indexOf(o);}
 const lost=e=>{e.preventDefault();canvas.dispatchEvent(new CustomEvent('genesis-failure'));};canvas.addEventListener('webglcontextlost',lost);
 resize();return {draw,resize,pick,select(i){selected=i;},dispose(){canvas.removeEventListener('webglcontextlost',lost);const geos=new Set(),mats=new Set();scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());renderer.dispose();}};
}
