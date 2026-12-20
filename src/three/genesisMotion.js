export const TAU=2*Math.PI;
export const mix=(a,b,u)=>a+(b-a)*u;
export function randomSource(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function surface(w,h=w){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d');
}
export function circle(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
}
export function aura(c,x,y,r,color='#ffc361',opacity=1,flat=1){
  if(opacity<=0||r<=0)return;
  c.save();c.translate(x,y);c.scale(1,flat);c.globalAlpha*=opacity;
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color);g.addColorStop(.18,color+'75');g.addColorStop(.45,color+'23');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
}

// Precomputed, periodic turbulence. The same seeded field supplies the surface
// normals for the clouds, the moving wave fronts and the advected flame.
export function turbulence(){
  const rand=randomSource(218),n=512,values=new Float32Array(n*n);
  for(let f=4;f<=512;f*=2){
    const lattice=Float32Array.from({length:f*f},rand);
    const weight=.46*Math.pow(4/f,.73);
    for(let y=0;y<n;y++){
      const v=y*f/n,j=Math.floor(v),b=v-j,y0=j*f,y1=((j+1)%f)*f;
      for(let x=0;x<n;x++){
        const u=x*f/n,i=Math.floor(u),a=u-i,next=(i+1)%f;
        values[y*n+x]+=weight*mix(mix(lattice[y0+i],lattice[y0+next],a),mix(lattice[y1+i],lattice[y1+next],a),b);
      }
    }
  }
  return (x,y)=>values[((y&511)<<9)+(x&511)];
}
