// The installation is built from a pair of closed spatial splines. The rails
// pass in front of each other in projection but keep their individual depths.
type Vec = [number, number, number];
const edge: Vec[] = [
  [451, 505, 215],
  [683, 491, 204],
  [914, 430, 208],
  [1136, 356, 144],
  [1319, 373, 92],
  [1393, 452, 57],
  [1357, 543, 16],
  [1239, 564, -35],
  [1070, 544, -73],
  [942, 605, -128],
  [824, 708, -157],
  [698, 784, -73],
  [502, 753, 121],
  [337, 676, 245],
  [270, 587, 276],
  [333, 531, 249],
];
const back: Vec[] = [
  [454, 506, -196],
  [683, 407, -178],
  [920, 217, -107],
  [1131, 115, -28],
  [1307, 136, -69],
  [1392, 246, -142],
  [1395, 417, -202],
  [1323, 566, -242],
  [1173, 629, -266],
  [1002, 744, -283],
  [858, 818, -293],
  [671, 871, -189],
  [440, 950, -34],
  [239, 924, -36],
  [148, 777, -69],
  [232, 568, -140],
];
// The shadow side is folded under the first loop. Its end sections meet
// well underneath the outer rails and stay occluded as the surface flexes.
const inside: Vec[] = [
  [235, 770, -310],
  [263, 605, -298],
  [436, 527, -305],
  [647, 339, -311],
  [828, 237, -328],
  [1054, 199, -339],
  [1178, 215, -337],
  [1286, 298, -274],
  [1332, 456, -314],
  [1117, 619, -348],
];
const lining: Vec[] = [
  [339, 827, -322],
  [476, 815, -323],
  [557, 693, -345],
  [690, 509, -384],
  [841, 370, -419],
  [1096, 318, -403],
  [1167, 355, -405],
  [1125, 473, -411],
  [1067, 533, -389],
  [1077, 610, -377],
];
function spline(rail: Vec[], u: number): Vec {
  const n = rail.length,
    i = Math.floor(u),
    f = u - i;
  const closed = rail === edge || rail === back;
  const [a, b, c, d] = [-1, 0, 1, 2].map(
    (k) => rail[closed ? (i + k + n) % n : Math.max(0, Math.min(n - 1, i + k))],
  );
  return b.map(
    (v, j) =>
      v +
      0.5 *
        f *
        (c[j] -
          a[j] +
          f *
            (2 * a[j] -
              5 * v +
              4 * c[j] -
              d[j] +
              f * (3 * (v - c[j]) + d[j] - a[j]))),
  ) as Vec;
}
function randomSource() {
  let state = 43344;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const prelude = `#version 300 es
precision highp float;
uniform float time;
uniform vec2 pointer;
uniform vec2 viewport;
uniform float intro;
uniform float light;
uniform float dust;

// Preserve a calm text region above the sculpture when narrow.
float portrait(){return 1.-smoothstep(.8,1.17,viewport.x/viewport.y);}
float scale(){return min(viewport.x/mix(1510.,1340.,portrait()),viewport.y/mix(982.,1740.,portrait()));}
vec2 origin(){return viewport*vec2(.5,mix(.5,.594,portrait()));}
vec3 project(vec3 p){
  vec2 local=p.xy-vec2(768.,523.);
  float t=time*.45;
  local+=(pointer*vec2(34.,23.)+vec2(15.*sin(t),13.*cos(t*.85)))*p.z/240.;
  local*=1.+p.z*.00013;
  local.y*=mix(1.,1.16,portrait());
  vec2 q=(origin()+scale()*local)/viewport;
  return vec3((q*2.-1.)*vec2(1.,-1.),-p.z/720.);
}
`;
const grain = `
uniform sampler2D noiseMap;
float n(vec2 p){return texture(noiseMap,p*(1./256.)).r;}
float fbm(vec2 p){
 return n(p)*.45+n(p*2.32)*.27+n(p*5.36)*.18+n(p*11.06)*.10;
}
float bell(float x){return exp(-x*x);}
float gaussian(vec2 x){return exp(-dot(x,x));}
`;

const skyVertex =
  prelude +
  `
out vec2 pixel;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 pixel=(p*viewport-origin())/scale()+vec2(768.,537.);
 gl_Position=vec4(p*vec2(2.,-2.)+vec2(-1.,1.),.997,1.);
}
`;
const skyPixel =
  prelude +
  grain +
  `
in vec2 pixel;
out vec4 color;
void main(){
 vec2 p=pixel;
 vec2 g=(p-vec2(768.,537.))*vec2(.001,.0015);
 vec2 q=(p+vec2(time*4.3,-time*2.4))*.004;
 q=mat2(.75,.67,-.67,.75)*q;
 float cloud=fbm(q+vec2(fbm(q*1.4),fbm(q*1.43+34.))*.91);
 vec3 sky=vec3(.032,.027,.05)+vec3(.043,.026,.076)*cloud*gaussian(g);
 sky+=vec3(.084,.067,.141)*smoothstep(.49,.90,cloud)*(.24+.59*bell(g.y-g.x*.6));
 vec2 v=(p-vec2(981.+16.*sin(time*.47),540.+21.*sin(time*.36)));
 float flare=gaussian(v/vec2(252.,155.))*.17+gaussian(v/vec2(112.,34.))*.38
   +gaussian(v/vec2(84.,4.))*.94+gaussian(v/vec2(33.,10.))*.87;
 sky+=vec3(1.,.74,.58)*(flare+.036*gaussian(v/vec2(533.,242.)))*intro;
 sky+=vec3(.18,.125,.144)*gaussian((p-vec2(424.,535.))/vec2(162.,42.))*intro;
 float shade=1.-.50*gaussian((p-vec2(241.,222.))/vec2(381.,181.));
 sky*=shade*(1.-.23*smoothstep(.66,1.3,length(g)));
 color=vec4(sky+(n(gl_FragCoord.xy)-.5)*.01,1.);
}
`;
const meshVertex =
  prelude +
  `
layout(location=0) in vec3 a;
layout(location=1) in vec3 b;
layout(location=2) in vec3 da;
layout(location=3) in vec3 db;
layout(location=4) in vec2 uv;
out vec3 normal;
out vec2 tex;
out vec3 world;
void main(){
 float u=uv.x, v=uv.y;
 float t=u*.39269908;
 float wave=sin(time*.62+t*3.);
 float surge=cos(time*.52-t*2.);
 vec3 bend=vec3(-11.*surge,18.*wave+12.*surge,56.+21.*surge);
 float bulge=v*(1.-v)*4.;
 vec3 p=mix(a,b,v)+bulge*bend;
 p+=vec3(12.*wave+10.*sin(t+time*.35),20.*surge+8.*sin(5.*t+time*.72),17.*wave);
 p+=vec3(14.,26.,-22.)*(.5-v)*sin(3.*t-time*.82);
 vec3 tangent=mix(da,db,v);
 vec3 across=b-a+(1.-2.*v)*4.*bend;
 normal=normalize(cross(tangent,across));
 tex=uv;
 world=p;
 gl_Position=vec4(project(p),1.);
}
`;
const meshPixel =
  prelude +
  grain +
  `
in vec3 normal;
in vec3 world;
in vec2 tex;
out vec4 color;
void main(){
 float u=tex.x, v=tex.y;
 float t=time;
 vec3 N=normalize(normal);
 vec2 p=vec2(u*.865-t*.108,v*1.6);
 float form=fbm(p*3.1+52.);
 float y=v+.092*cos(u*2.37-t*.31)+.116*(form-.5);
 float haze=fbm(vec2(p.x*2.65,y*8.21));
 float bands=fbm(vec2(p.x*5.,y*30.));
 float threads=n(vec2(p.x*24.,y*246.));
 float fleck=n(vec2(p.x*149.,v*251.));
 float ground=abs(N.z);
 float frost=pow(max(.0,1.-ground),3.);
 float fresnel=abs(dot(N,normalize(vec3(-.38,.52,.84))));
 float graininess=(bands*.6+threads*.24+fleck*.16);
 float stripe=pow(1.48*graininess,3.)*(.19+.81*haze);
 float band=bell((y-.7+.3*cos(u*.9+t*.56))/.154);
 float clear=pow(max(0.,form),4.);
 float silver=pow(fresnel,22.)*.34;
 float top=gaussian((tex-vec2(2.41+.15*sin(t*.69),1.))/vec2(.36,.22));
 float left=gaussian((tex-vec2(15.39+.22*sin(t*.58),.067))/vec2(.75,.235));
 float lower=gaussian((tex-vec2(12.08+.21*sin(t*.41),.138))/vec2(.61,.186));
 float right=gaussian((tex-vec2(5.10+.14*sin(t*.43),.041))/vec2(.39,.23));
 float waist=gaussian((tex-vec2(2.12+.34*cos(t*.51),.027))/vec2(.63,.21));
 float fold=gaussian((tex-vec2(17.01+.1*sin(t),.98))/vec2(.245,.084));
 float lit=top*1.25+left+lower*.115+right+waist*.68+fold*1.26;
 float ember=bell((y-.45-.316*sin(u*1.40-time*.45))/.057)
  *(.22+.78*bell((u-3.1)/1.3)+.75*bell((u-13.31)/1.3));
 float deep=clamp(.55+world.z*.00105,.23,.91);
 vec3 glass=vec3(.022,.016,.033)+vec3(.043,.032,.075)*haze;
 glass+=vec3(.13,.10,.185)*(frost*.35+silver);
 glass+=vec3(.25,.154,.36)*stripe*(band+.36)*.55;
 glass+=vec3(.22,.158,.304)*clear*.83;
 glass+=vec3(.11,.077,.125)*graininess*graininess*graininess*.67;
 glass*=.42+.82*deep;
 glass*=.54+.44*bell((haze-.7)/.22);
 glass+=vec3(.126,.047,.034)*stripe*bell((u-17.01)/.82);
 glass+=vec3(.97,.19,.08)*ember*stripe*.59;
 glass+=mix(vec3(.91,.76,.86),vec3(1.,.887,.808),v)*lit*(.18+.74*stripe+.43*graininess);
 glass+=vec3(.887,.76,.87)*pow(fleck,11.)*(.042+lit*.47);
 float d=min(v,1.-v);
 float distance=d/max(fwidth(v),.00002);
 float rim=bell(distance/1.25)+.23*exp(-distance*.19)+.095*exp(-distance*.037);
 vec3 shine=mix(vec3(1.,.832,.757),vec3(.76,.735,1.),smoothstep(0.,1.,v));
 float sheen=(.13+.76*max(.0,sin(u*1.68+t*.39))+.97*lit);
 sheen*=mix(.35,1.21,deep);
 sheen+=bell((u-12.92)/1.54)*(1.-v)*.82;
 sheen+=bell((u-2.24)/.72)*.42;
 // The material varies around the loop but the reflective edge continues through its waist.
 float seam=u>16.?1.:smoothstep(0.,.64,min(u,16.-u));
 float streak=bell(v/.18);
 glass=mix(vec3(.081,.067,.098)+vec3(.52,.41,.41)*streak,glass,seam);
 sheen=mix(.68,sheen,seam);
 vec3 surface=glass*light+shine*rim*sheen*intro;
 color=vec4(surface+(1.-light)*vec3(.041,.031,.069),1.);
}
`;

const streamVertex =
  prelude +
  `
layout(location=0) in vec4 seed;
layout(location=1) in vec4 spread;
out vec3 radiance;
void main(){
 float group=floor(seed.w*4.);
 float vel=.022+.025*spread.y;
 float f=fract(seed.x+time*vel);
 float t=f*6.2831853;
 float wobble=sin(2.*t+time*.52);
 vec2 offset=vec2(seed.y,seed.z);
 vec3 p;
 vec3 c;
 float alpha=1.;
 if(group<.5){
   // Rose-gold vapour swept from the lower left to the distant plane.
   p=vec3(-135.+1820.*f,735.+177.*sin(t-.42)+56.*cos(t*2.34)+22.*wobble,120.+170.*cos(t));
   c=mix(vec3(.89,.228,.117),vec3(1.,.83,.65),smoothstep(.24,.56,f));
   offset*=12.+65.*pow(abs(sin(t*2.)),3.);
   alpha=.69;
 }else if(group<1.5){
   p=vec3(379.+1140.*f,29.+331.*sin(t*.42-.31)+34.*cos(t*1.72)+20.*wobble,207.+41.*sin(t*1.47));
   c=mix(vec3(.94,.34,.178),vec3(1.,.75,.67),.5+.5*wobble);
   offset*=18.+49.*(1.+cos(t*2.+.1));
 }else if(group<2.5){
   p=vec3(146.+1550.*f,775.+105.*sin(t*1.42-.59)+20.*wobble,110.+116.*sin(t*1.65));
   c=mix(vec3(.87,.244,.12),vec3(.47,.31,.81),smoothstep(.24,.93,f));
   offset*=15.+47.*(.5+.5*cos(t*1.9+time*.24));
 alpha=.72;
 }else{
   p=vec3(734.+763.*cos(t),510.+464.*sin(t),-140.);
   c=vec3(.61,.476,.57);
   offset*=232.;
   alpha=.16;
 }
 p.xy+=offset*(.24+spread.w*spread.w*1.88);
 p.z+=spread.w*38.;
 float b=pow(spread.z,4.);
 float size=(1.24+5.14*b+max(0.,cos(t)) * 2.4*b)*scale();
 float shine=.66+.34*sin(time*2.4+spread.x*73.);
 alpha*=shine*(.64+b)*dust*smoothstep(0.,.13,f)*(1.-smoothstep(.92,1.,f));
 alpha*=1.-.985*exp(-dot((p.xy-vec2(229.,258.))/vec2(290.,200.),(p.xy-vec2(229.,258.))/vec2(290.,200.)));
 radiance=c*alpha*1.23;
 gl_PointSize=max(1.6,size);
 gl_Position=vec4(project(p),1.);
}
`;
const streamPixel =
  prelude +
  `
in vec3 radiance;
out vec4 color;
void main(){
 vec2 q=gl_PointCoord*2.-1.;
 float d=dot(q,q);
 color=vec4(radiance*(exp(-9.*d)+.12*exp(-2.6*d)),1.);
}
`;
function graphics(gl: WebGL2RenderingContext) {
  const dispose: Array<() => void> = [];
  function pipeline(vs: string, fs: string) {
    const p = gl.createProgram()!;
    dispose.push(() => gl.deleteProgram(p));
    for (const [kind, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const info = gl.getShaderInfoLog(s);
        gl.deleteShader(s);
        throw new Error(info || "shader compilation");
      }
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(p) || "shader linking");
    const va = gl.createVertexArray();
    dispose.push(() => gl.deleteVertexArray(va));
    gl.bindVertexArray(va);
    const loc = (name: string) => gl.getUniformLocation(p, name);
    const time = loc("time"),
      viewport = loc("viewport"),
      intro = loc("intro"),
      light = loc("light"),
      dust = loc("dust"),
      pointer = loc("pointer");
    return (t: number, x: number, y: number) => {
      gl.useProgram(p);
      gl.bindVertexArray(va);
      gl.uniform1f(time, t);
      gl.uniform2f(viewport, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(pointer, x, y);
      gl.uniform1f(intro, 0.4 + 0.6 * ramp(0, 1.4, t));
      gl.uniform1f(light, 0.32 + 0.68 * ramp(0.44, 2.8, t));
      gl.uniform1f(dust, 0.22 + 0.8 * ramp(1.2, 4.6, t));
    };
  }
  function buffer(values: Float32Array | Uint16Array, attrs: number[]) {
    const target = attrs.length ? gl.ARRAY_BUFFER : gl.ELEMENT_ARRAY_BUFFER;
    const b = gl.createBuffer();
    dispose.push(() => gl.deleteBuffer(b));
    gl.bindBuffer(target, b);
    gl.bufferData(target, values, gl.STATIC_DRAW);
    const stride = attrs.reduce((s, n) => s + n, 0) * 4;
    let start = 0;
    attrs.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, start);
      start += size * 4;
    });
  }
  function prepare() {
    const random = randomSource();
    const texture = gl.createTexture();
    dispose.push(() => gl.deleteTexture(texture));
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R8,
      256,
      256,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
      Uint8Array.from({ length: 65536 }, () => Math.floor(random() * 256)),
    );
    const sky = pipeline(skyVertex, skyPixel);
    const mesh = pipeline(meshVertex, meshPixel);
    const steps = 336,
      width = 22;
    const stations = new Float32Array((steps + 1) * (width + 1) * 14 * 2);
    const indices = new Uint16Array(steps * width * 6 * 2);
    const tangent = (rail: Vec[], u: number) => {
      const a = spline(rail, u - 0.006),
        b = spline(rail, u + 0.006);
      return b.map((v, i) => v - a[i]);
    };
    function surface(edge: Vec[], back: Vec[], layer: number) {
      for (let i = 0; i <= steps; i++) {
        const u = ((layer ? edge.length - 1 : edge.length) * i) / steps;
        const pair = [
          ...spline(edge, u),
          ...spline(back, u),
          ...tangent(edge, u),
          ...tangent(back, u),
        ];
        for (let j = 0; j <= width; j++) {
          const a = (i + layer * (steps + 1)) * (width + 1) + j,
            b = a + width + 1;
          stations.set([...pair, layer ? 16 + u * 0.57 : u, j / width], a * 14);
          if (i < steps && j < width)
            indices.set(
              [a, b, b + 1, b + 1, a + 1, a],
              ((i + layer * steps) * width + j) * 6,
            );
        }
      }
    }
    surface(edge, back, 0);
    surface(inside, lining, 1);
    buffer(stations, [3, 3, 3, 3, 2]);
    buffer(indices, []);
    const stream = pipeline(streamVertex, streamPixel);
    const count = 15120;
    const seeds = new Float32Array(count * 8);
    for (let i = 0; i < count; i++) {
      const normal = () => random() + random() + random() - 1.5;
      seeds.set(
        [
          random(),
          normal(),
          normal(),
          random(),
          random(),
          random(),
          random(),
          random(),
        ],
        i * 8,
      );
    }
    buffer(seeds, [4, 4]);
    return (t: number, x: number, y: number) => {
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight;
      gl.viewport(0, 0, w, h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      sky(t, x, y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      mesh(t, x, y);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      stream(t, x, y);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    };
  }
  const release = () =>
    dispose
      .splice(0)
      .reverse()
      .forEach((fn) => fn());
  try {
    return { draw: prepare(), dispose: release };
  } catch (e) {
    release();
    throw e;
  }
}

function ramp(a: number, b: number, t: number) {
  const p = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return p * p * (3 - 2 * p);
}
// Canvas fallback: bake the noisy mineral inclusions once, then project the
// same spatial rails each frame. Highlights and particle streams keep moving.
function paper(canvas: HTMLCanvasElement) {
  const surface = canvas.getContext("2d", { alpha: false })!;
  const ctx = surface;
  const random = randomSource();
  const stone = document.createElement("canvas");
  stone.width = 754;
  stone.height = 460;
  const material = stone.getContext("2d")!;
  const image = material.createImageData(stone.width, stone.height);
  const field = Float32Array.from({ length: 16384 }, random);
  const noise = (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = i & 127,
      b = (i + 1) & 127,
      m = (j & 127) * 128,
      n = ((j + 1) & 127) * 128;
    const dx = x - i,
      dy = y - j;
    return (
      ((1 - dx) * field[m + a] + dx * field[m + b]) * (1 - dy) +
      ((1 - dx) * field[n + a] + dx * field[n + b]) * dy
    );
  };
  let k = 0;
  for (let j = 0; j < stone.height; j++)
    for (let i = 0; i < stone.width; i++) {
      const x = i / stone.width,
        y = j / stone.height;
      const folded =
        y +
        0.29 * x +
        0.12 * Math.cos(x * 6 + y * 3) +
        0.052 * noise(x * 9, y * 18);
      const f = noise(6 * x, 17 * folded),
        g = noise(12 * x, 54 * folded),
        fine = noise(75 * x, 450 * folded);
      const grit = random();
      const v = f * 0.33 + g * 0.29 + fine * 0.22 + grit * 0.16;
      const red =
        Math.exp(-900 * (folded - 0.37 - 0.18 * Math.sin(x * 6 - 0.6)) ** 2) +
        Math.exp(-1800 * (folded - 1.01 + 0.12 * Math.sin(x * 7)) ** 2);
      const grit2 = grit * grit,
        grit4 = grit2 * grit2;
      const shade =
        7 +
        172 * v * v * v * v +
        11 * grit4 * grit4 * grit2 * grit +
        16 * f * f;
      image.data[k++] = shade + red * 176 * v * v;
      image.data[k++] = shade * 0.77 + red * 27 * v * v;
      image.data[k++] = shade * 1.32 + 5;
      image.data[k++] = 255;
    }
  material.putImageData(image, 0, 0);
  function glow(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    rotation = 0,
    ctx = surface,
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(w, h);
    const g = ctx.createRadialGradient(0, 0, 0.01, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const haze = document.createElement("canvas");
  haze.width = 725;
  haze.height = 698;
  const bg = haze.getContext("2d")!;
  bg.scale(haze.width / 2264, haze.height / 2180);
  bg.translate(366, 552);
  glow(1212, 494, 573, 637, "#2c214d54", 0.3, bg);
  glow(341, 561, 343, 104, "#8c5a6641", -0.49, bg);
  glow(1043, 194, 232, 117, "#84659924", -0.53, bg);
  glow(1097, 646, 451, 152, "#52355144", 0.18, bg);
  glow(327, 644, 623, 143, "#51265036", -0.39, bg);
  glow(965, 532, 356, 194, "#b9786b43", 0, bg);
  glow(966, 528, 223, 46, "#f0b6877d", 0, bg);
  glow(966, 528, 163, 15, "#ffe9c470", 0, bg);
  glow(966, 528, 104, 9, "#ffe9c4ea", 0, bg);
  glow(976, 527, 52, 4, "#ffffffef", 0, bg);
  function rail(points: Vec[], count: number, secondary = false) {
    return Array.from({ length: count + 1 }, (_, i) => {
      const u = ((secondary ? points.length - 1 : points.length) * i) / count;
      const [x, y, z] = spline(points, u);
      return {
        x,
        y,
        z,
        t: ((secondary ? 16 + u * 0.57 : u) * Math.PI) / 8,
        px: x,
        py: y,
      };
    });
  }
  const mainA = rail(edge, 184),
    mainB = rail(back, 184),
    underA = rail(inside, 104, true),
    underB = rail(lining, 104, true);
  const fieldStars = Array.from({ length: 2904 }, () => ({
    speed: 0.017 + 0.027 * random(),
    phase: random(),
    z: random(),
    spread: random() + random() + random() - 1.5,
    lum: random(),
    size: 0.94 + 2.22 * random() ** 5,
  }));
  return (time: number, x: number, y: number) => {
    const w = canvas.width,
      h = canvas.height,
      portrait = 1 - ramp(0.8, 1.17, w / h);
    const s = Math.min(w / (1510 - portrait * 152), h / (982 + portrait * 758));
    const light = 0.48 + 0.52 * ramp(0.34, 2.42, time),
      dust = 0.31 + 0.69 * ramp(1, 4.53, time);
    ctx.fillStyle = "#0a0810";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w * 0.5, h * (0.5 + 0.094 * portrait));
    ctx.scale(s, s * (1 + 0.16 * portrait));
    ctx.translate(-768, -523);
    ctx.globalAlpha = light;
    ctx.drawImage(haze, -366, -552, 2264, 2180);
    function sheet(a: typeof mainA, b: typeof mainA, under: boolean) {
      for (const track of [a, b]) {
        const sign = track === a ? 1 : -1;
        for (const p of track) {
          const f = 0.5 * sign * Math.sin(p.t * 3 - time * 0.82);
          p.px =
            p.x +
            12 * Math.sin(time * 0.62 + p.t * 3) +
            10 * Math.sin(p.t + time * 0.35) +
            14 * f +
            x * p.z * 0.126;
          p.py =
            p.y +
            20 * Math.cos(time * 0.52 - p.t * 2) +
            8 * Math.sin(5 * p.t + time * 0.72) +
            26 * f +
            y * p.z * 0.083;
        }
      }
      const contour = new Path2D();
      for (const p of a) contour.lineTo(p.px, p.py);
      for (let i = b.length - 1; i >= 0; i--) contour.lineTo(b[i].px, b[i].py);
      contour.closePath();
      ctx.save();
      ctx.clip(contour);
      ctx.fillStyle = "#0d0a13";
      ctx.fillRect(0, 0, 1536, 1024);
      ctx.globalAlpha = light * (under ? 0.37 : 0.64);
      ctx.drawImage(
        stone,
        -54 + 36 * Math.sin(time * 0.25),
        -73 + 39 * Math.sin(time * 0.34),
        1640,
        1140,
      );
      ctx.globalAlpha = light;
      ctx.globalCompositeOperation = "lighter";
      // Polished highlights move with the tangent of each deformed rail.
      function gleam(
        track: typeof mainA,
        u: number,
        width: number,
        radius: number,
        color: string,
      ) {
        const i = Math.floor((track.length - 1) * u);
        const p = track[i],
          q = track[i + 1];
        const angle = Math.atan2(q.py - p.py, q.px - p.px);
        glow(p.px, p.py, width, radius, color, angle);
        glow(p.px, p.py, width * 0.86, radius * 0.18, "#fff7de86", angle);
      }
      if (under) {
        gleam(b, 0.205 + 0.015 * Math.sin(time * 0.61), 155, 58, "#ffeae2ce");
        glow(1053, 370, 291, 96, "#6e428e37", -0.52);
        glow(395, 593, 230, 63, "#df654834", -0.68);
      } else {
        const m = Math.sin(time * 0.51);
        gleam(b, 0.149 + 0.014 * m, 196, 68, "#fff5fac9");
        gleam(a, 0.131 + 0.023 * m, 214, 91, "#dfacc2ad");
        gleam(a, 0.965 + 0.018 * m, 142, 46, "#ffefea79");
        gleam(a, 0.834 + 0.011 * m, 218, 29, "#ffe7d936");
        glow(625, 766 + 22 * m, 224, 70, "#a878ab56", 0.29);
        gleam(a, 0.312 + 0.008 * m, 106, 36, "#fddde8a2");
        glow(995, 688, 245, 75, "#9a77cf46", -0.58);
        glow(413, 845, 218, 66, "#d653392a", 0.38);
      }
      // Broken veins are laid across the rails, independently of the stone
      // pattern. The fine lines fade in and out of the moving reflections.
      for (let j = 0; j < 9; j++) {
        const r = j % 3 === 0;
        const base = (j % 3) * 0.006 + 0.22 * (1 + Math.floor(j / 3));
        ctx.beginPath();
        for (let i = 0; i < a.length; i++) {
          const u = (i * 6.283185) / (a.length - 1);
          const v =
            base +
            0.144 * Math.sin(4 * u - time * 0.44 + base) +
            0.025 * Math.cos(9 * u + time * 0.36 + 0.34 * j);
          ctx.lineTo(
            a[i].px + (b[i].px - a[i].px) * v,
            a[i].py + (b[i].py - a[i].py) * v,
          );
        }
        ctx.lineWidth = r ? 1.2 : 0.65;
        ctx.strokeStyle = r ? "#dd7a4913" : "#e1c5f510";
        ctx.stroke();
      }
      ctx.restore();
      ctx.lineWidth = 1.65;
      for (const [index, track] of [a, b].entries()) {
        const glint = ctx.createLinearGradient(78, 384, 1463, 519);
        for (let j = 0; j < 16; j++) {
          const white =
            0.71 + 0.44 * Math.sin(j * 1.16 + time * 0.53 + index * 2);
          glint.addColorStop(
            j / 15,
            "rgba(254,226,215," + Math.max(0.03, white) + ")",
          );
        }
        ctx.globalAlpha = light * (under ? 0.42 : index ? 0.51 : 1);
        ctx.strokeStyle = glint;
        ctx.beginPath();
        for (const p of track) ctx.lineTo(p.px, p.py);
        ctx.stroke();
      }
      ctx.globalAlpha = light;
    }
    sheet(underA, underB, true);
    sheet(mainA, mainB, false);
    ctx.globalCompositeOperation = "lighter";
    // Blend only as much dust as can be resolved at this pixel budget.
    const particles = Math.min(
      fieldStars.length,
      Math.max(1250, Math.round((w * h) / 450)),
    );
    for (let group = 0; group < 3; group++) {
      const top = group === 0;
      const wing = group === 1;
      const tint = top ? "#f0b9a8" : wing ? "#f5e5d7" : "#aa81c7";
      ctx.fillStyle = tint;
      for (let i = group; i < particles; i += 3) {
        const p = fieldStars[i],
          f = (p.phase + time * p.speed) % 1,
          t = f * 6.2831853;
        const x = top
          ? 355 + 1140 * f
          : wing
            ? -135 + 1820 * f
            : 146 + 1550 * f;
        const y = top
          ? 29 + 331 * Math.sin(t * 0.42 - 0.31) + 34 * Math.cos(t * 1.72)
          : wing
            ? 735 + 177 * Math.sin(t - 0.42) + 56 * Math.cos(t * 2.34)
            : 775 + 105 * Math.sin(t * 1.42 - 0.59);
        const wave = Math.sin(2 * t + time * 0.52);
        const dy = p.spread * (21 + 124 * wave * wave) * (0.18 + 0.91 * p.z);
        const pulse = 0.62 + 0.38 * Math.sin(time * 2.4 + p.lum * 73);
        ctx.globalAlpha = Math.min(
          1,
          pulse * 1.17 * dust * Math.min(1, 8 * f, 8 * (1 - f)),
        );
        if (!top) ctx.fillStyle = f < 0.45 ? "#e06140" : tint;
        const size = p.size * (1 + 0.36 * portrait);
        ctx.fillRect(x, y + dy + 21 * wave, size, size);
      }
    }
    ctx.restore();
  };
}
export function createRibbon(canvas: HTMLCanvasElement) {
  // Keep a cheap compositor at the boundary. An existing canvas cannot be
  // rebound from WebGL to 2D after a driver failure or sustained slow frames.
  const target = canvas.getContext("2d", { alpha: false });
  if (!target) throw new Error("Canvas unavailable");
  const output = target;
  const layer = document.createElement("canvas");
  const gl = layer.getContext("webgl2", {
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
    failIfMajorPerformanceCaveat: true,
  });
  let view: ReturnType<typeof graphics> | undefined;
  let backup: ReturnType<typeof paper> | undefined;
  let last = 0,
    x = 0,
    y = 0,
    targetX = 0,
    targetY = 0;
  let previous = 0,
    samples = 0,
    slow = 0,
    stalls = 0,
    ended = false,
    released = false;

  function prepare() {
    if (!gl || ended || released) return;
    try {
      view = graphics(gl);
    } catch {
      view = undefined;
    }
  }
  function release() {
    if (released) return;
    released = true;
    layer.removeEventListener("webglcontextlost", lost);
    layer.removeEventListener("webglcontextrestored", restored);
    view?.dispose();
    view = undefined;
    if (gl && !gl.isContextLost())
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    layer.width = layer.height = 0;
  }
  function move(e: PointerEvent) {
    if (e.pointerType !== "mouse") return;
    targetX = e.clientX / window.innerWidth - 0.5;
    targetY = e.clientY / window.innerHeight - 0.5;
  }
  function paint() {
    if (ended) return;
    if (!view) {
      backup ??= paper(canvas);
      backup(last, x, y);
      return;
    }
    if (layer.width !== canvas.width || layer.height !== canvas.height) {
      layer.width = canvas.width;
      layer.height = canvas.height;
    }
    view.draw(last, x, y);
    output.drawImage(layer, 0, 0);
  }
  function draw(seconds: number, still: boolean) {
    last = still ? 6 : seconds;
    x = still ? 0 : x + (targetX - x) * 0.06;
    y = still ? 0 : y + (targetY - y) * 0.06;
    const now = performance.now(),
      dt = now - previous;
    previous = now;
    if (still || dt > 1800) {
      samples = slow = stalls = 0;
    }
    // Ignore isolated page-load stalls and skipped frames during navigation.
    else if (view && dt > 10) {
      stalls = dt > 145 ? stalls + 1 : 0;
      if (stalls >= 5) release();
      if (dt > 75) slow++;
      if (++samples === 20) {
        if (slow >= 16) release();
        samples = slow = 0;
      }
    }
    paint();
  }
  function lost(e: Event) {
    e.preventDefault();
    view = undefined;
    paint();
  }
  function restored() {
    prepare();
    paint();
  }
  // Some browsers advertise software rasterisation even with the caveat
  // flag. Avoid its costly full-screen shader passes, without UA sniffing.
  const renderer = gl?.getExtension("WEBGL_debug_renderer_info");
  const software =
    gl &&
    renderer &&
    /swiftshader|llvmpipe|softpipe|swrast/i.test(
      gl.getParameter(renderer.UNMASKED_RENDERER_WEBGL),
    );
  if (software) release();
  else if (gl) {
    prepare();
    layer.addEventListener("webglcontextlost", lost);
    layer.addEventListener("webglcontextrestored", restored);
  }
  window.addEventListener("pointermove", move, { passive: true });
  return {
    draw,
    dispose() {
      ended = true;
      window.removeEventListener("pointermove", move);
      release();
      backup = undefined;
    },
  };
}
