import * as THREE from 'three';

// An artistic enclosure, not a reconstruction of the astronomical Ziwei enclosure.
export function createZiweiSky(host,{onProgress=(_value)=>{}}={}){
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,host.clientWidth<600?1.5:2));
  renderer.setClearColor(0x000000,0);host.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(37,1,.1,40);
  camera.position.set(0,.3,8.5);
  const universe=new THREE.Group(),sphere=new THREE.Group();scene.add(universe);universe.add(sphere);
  let seed=248;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const uniforms={time:{value:0},opacity:{value:1}};
  function points(positions,colors,sizes,phases){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setAttribute('size',new THREE.Float32BufferAttribute(sizes,1));
    geo.setAttribute('phase',new THREE.Float32BufferAttribute(phases,1));
    const mat=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      vertexShader:`attribute float size;attribute float phase;attribute vec3 color;varying vec3 tint;varying float glow;uniform float time;void main(){tint=color;glow=.55+.45*sin(phase+time*.7);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(64.,size*90./-p.z);}`,
      fragmentShader:`varying vec3 tint;varying float glow;uniform float opacity;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=exp(-d*d*8.)+exp(-d*d*70.);gl_FragColor=vec4(tint,a*glow*opacity);}`});
    return new THREE.Points(geo,mat);
  }
  const pos=[],col=[],size=[],phase=[];
  for(let i=0;i<(host.clientWidth<600?950:1800);i++){
    const a=random()*Math.PI*2,r=.65+Math.pow(random(),.4)*2.5;
    pos.push(Math.cos(a)*r,Math.sin(a)*r*.63+(random()-.5)*.18,(random()-.5)*1.7);
    const c=new THREE.Color(i%5===0?'#e6c48b':i%3===0?'#a08acb':'#8580ad');col.push(c.r,c.g,c.b);
    size.push(.12+random()*.21);phase.push(random()*Math.PI*2);
  }
  const dust=points(pos,col,size,phase);sphere.add(dust);
  const rings=[];
  function line(vertices,color,opacity,parent=sphere){
    const obj=new THREE.Line(new THREE.BufferGeometry().setFromPoints(vertices),new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
    parent.add(obj);return obj;
  }
  for(let j=0;j<5;j++){
    const r=1.5+j*.25,vertices=[];
    for(let k=0;k<=256;k++){const a=k/256*Math.PI*2;vertices.push(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,0));}
    const ring=line(vertices,j%2?'#8b70a6':'#d9b779',j%2?.17:.3);
    ring.rotation.set(.75+j*.31,.22+j*.26,j*.7);rings.push(ring);
  }
  const walls=new THREE.Group();sphere.add(walls);
  for(const side of [-1,1]){
    const vertices=[],p=[],c=[],s=[],ph=[];
    for(let i=0;i<9;i++){
      const a=-1.15+i*.29,y=Math.sin(a)*1.9,x=side*(1.03+Math.cos(a)*.43),z=Math.cos(a*1.8)*.35;
      const v=new THREE.Vector3(x,y,z);vertices.push(v);p.push(x,y,z);c.push(1,.81,.49);s.push(i===4?1.7:.85);ph.push(i*.8);
    }
    line(vertices,'#dcc399',.45,walls);walls.add(points(p,c,s,ph));
  }
  const constellation=[[-.48,.76,.22],[-.19,.43,.36],[.2,.35,.1],[.04,-.08,.25],[.38,-.32,.34],[.26,-.77,.15],[.59,-1.04,.3]];
  line(constellation.map(p=>new THREE.Vector3(...p)),'#f0d4a2',.72,walls);
  walls.add(points(constellation.flat(),constellation.flatMap(()=>[1,.86,.64]),constellation.map((_,i)=>i===2?2.4:1.15),constellation.map((_,i)=>i)));
  const core=points([0,0,.45],[1,.85,.63],[7.5],[1]);sphere.add(core);
  const haloVertices=[];
  for(let i=0;i<=120;i++){let a=i/120*Math.PI*2;haloVertices.push(new THREE.Vector3(Math.cos(a)*.12,Math.sin(a)*.12,.46));}
  line(haloVertices,'#e6c98f',.55);
  let raf=0,last=0,elapsed=0,playing=true,visible=true,dead=false;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(time){
    const cycle=(time%24)/24,entry=Math.min(1,time/5);
    uniforms.time.value=time;uniforms.opacity.value=.55+.45*entry;
    universe.rotation.z=-.22+Math.sin(time*.09)*.09;
    sphere.rotation.y=Math.sin(time*.11)*.22;sphere.rotation.x=-.12+Math.cos(time*.08)*.12;
    dust.rotation.z=time*.025;
    rings.forEach((r,i)=>{r.rotation.z=time*(i%2?-.045:.035)+i*.7;});
    const scale=.88+.12*entry;sphere.scale.setScalar(scale);
    camera.position.z=8.1+.25*Math.cos(time*.12);camera.lookAt(0,0,0);
    renderer.render(scene,camera);onProgress(cycle);
  }
  function frame(now){raf=0;if(dead||!playing||!visible||document.hidden||media.matches)return;
    if(last)elapsed+=Math.min((now-last)/1000,.05);last=now;draw(elapsed);raf=requestAnimationFrame(frame);
  }
  function sync(){cancelAnimationFrame(raf);raf=0;last=0;if(!dead&&playing&&visible&&!document.hidden&&!media.matches)raf=requestAnimationFrame(frame);else draw(media.matches?8:elapsed);}
  function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();draw(media.matches?8:elapsed);}
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();});observer.observe(host);
  const ro=new ResizeObserver(resize);ro.observe(host);document.addEventListener('visibilitychange',sync);media.addEventListener('change',sync);
  resize();sync();
  return {setPlaying(value){playing=value;sync();},replay(){elapsed=0;playing=true;sync();},dispose(){
    dead=true;cancelAnimationFrame(raf);observer.disconnect();ro.disconnect();document.removeEventListener('visibilitychange',sync);media.removeEventListener('change',sync);
    scene.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});renderer.dispose();renderer.domElement.remove();
  }};
}
