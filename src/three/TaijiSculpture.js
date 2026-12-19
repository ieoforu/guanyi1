import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// A continuous curved surface, with an S-shaped boundary shared by both fish.
// The geometry follows the surface rather than extruding a flat symbol.
export function createTaijiSculpture(renderer) {
  const root = new T.Group(), radius = 1.17;
  const pmrem = new T.PMREMGenerator(renderer), room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, .05);
  room.dispose(); pmrem.dispose();
  const ivory = new T.MeshPhysicalMaterial({color:0xffffff,metalness:0,roughness:.32,clearcoat:.65,clearcoatRoughness:.25,envMap:environment.texture,envMapIntensity:.8,transparent:true});
  const obsidian = new T.MeshPhysicalMaterial({color:0x000000,metalness:0,roughness:.53,specularIntensity:.05,clearcoat:.02,clearcoatRoughness:.4,envMap:environment.texture,envMapIntensity:.02,transparent:true});
  const edge = new T.MeshStandardMaterial({color:0xb99855,metalness:.84,roughness:.25,envMap:environment.texture,transparent:true});
  const positions=[],uv=[],indices=[],rows=100,cols=44;
  for(let j=0;j<=rows;j++){
    const v=j/rows,y=(v*2-1)*radius;
    const outer=-Math.sqrt(Math.max(0,radius*radius-y*y));
    const s=Math.sqrt(Math.max(0,(radius/2)**2-(y+(y<0?radius/2:-radius/2))**2));
    const seam=y<0?s:-s;
    for(let i=0;i<=cols;i++){
      const u=i/cols,x=T.MathUtils.lerp(outer,seam,u),r2=(x*x+y*y)/(radius*radius);
      positions.push(x,y,.085+.245*Math.sqrt(Math.max(0,1-r2)));
      uv.push(u,v);
      if(i<cols&&j<rows){const k=j*(cols+1)+i;indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);}
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  [ivory,obsidian].forEach((material,i)=>{const fish=new T.Mesh(geometry,material);fish.rotation.z=i*Math.PI;root.add(fish);});
  const back=new T.Mesh(new T.SphereGeometry(radius,72,32),obsidian);back.scale.z=.11;back.position.z=.06;root.add(back);
  const rim=new T.Mesh(new T.TorusGeometry(radius,.011,10,180),edge);rim.position.z=.083;root.add(rim);
  [obsidian,ivory].forEach((material,i)=>{
    const eye=new T.Mesh(new T.SphereGeometry(.145,40,24),material);eye.scale.z=.29;eye.position.set(0,(i?1:-1)*radius/2,.306);root.add(eye);
    const setting=new T.Mesh(new T.TorusGeometry(.151,.005,8,64),edge);setting.position.copy(eye.position);setting.position.z-=.005;root.add(setting);
  });
  const halo=new T.Mesh(new T.TorusGeometry(radius+.16,.0025,4,192),new T.MeshBasicMaterial({color:0xb99b64,transparent:true,opacity:.3}));halo.rotation.x=.14;root.add(halo);
  const glint=new T.PointLight(0xffffff,1.4,6,2);glint.position.set(-1.8,1.2,2.8);root.add(glint);
  return {root,update(form,time){[ivory,obsidian,edge].forEach(m=>m.opacity=form);halo.material.opacity=form*.25;glint.intensity=form*1.4;glint.position.x=Math.sin(time*.21)*2.2;},dispose(){environment.dispose();}};
}
