const TAU=Math.PI*2;
const clamp=v=>Math.max(0,Math.min(1,v));
export const smooth=(a,b,p)=>{const x=clamp((p-a)/(b-a));return x*x*(3-2*x);};
const mix=(a,b,v)=>a+(b-a)*v;

export function polarityPosition(index,p,time=0,mobile=false){
  const u=smooth(.22,.405,p),a=u*TAU*4.3+index*Math.PI+time*.09;
  const radius=Math.sin(u*Math.PI)*(mobile?2.15:3.35),merge=smooth(.38,.432,p);
  return [mix(Math.cos(a)*radius,0,merge),mix(Math.sin(a)*radius*.76,index?.58:-.58,merge),Math.sin(a*.61)*radius*.28*(1-merge)];
}

function fourPosition(index,p,time){
  const u=clamp((p-.52)/.138),a=Math.PI/2-index*TAU/4;
  const expand=smooth(0,.22,u),attract=smooth(.37,.56,u),spin=smooth(.46,1,u)*TAU*1.35;
  const wander=1-smooth(.55,.92,u),r=2.45*(1-attract*.25)+Math.sin(u*13+index*2.3)*.48*wander;
  const angle=a+spin+Math.sin(u*11+index*1.7)*.35*wander+time*.035;
  const free=[Math.cos(angle)*r,Math.sin(angle)*r*.86,Math.sin(u*15+index)*.72*wander];
  return {position:free.map((v,k)=>mix(k===2?.12:Math[k===0?'cos':'sin'](a)*.55,v,expand)),rotation:angle};
}
// Each pair of children starts at its parent's position, then separates in orbit.
export function evolvingPosition(index,count,p,time=0){
  if(count===4){const state=fourPosition(index,p,time);return {...state,scale:smooth(.52,.539,p)*(1-smooth(.65,.675,p))};}
  const u=smooth(.65,.735,p),parent=fourPosition(Math.floor(index/2),.658,time);
  const a=Math.PI/2-index*TAU/8+smooth(.65,.795,p)*TAU*1.15+time*.035;
  const r=3.15+Math.sin(p*67+index)*.18;
  const target=[Math.cos(a)*r,Math.sin(a)*r*.87,Math.sin(p*53+index)*.25];
  return {position:target.map((v,k)=>mix(parent.position[k],v,u)),rotation:mix(parent.rotation,a,u),scale:smooth(.65,.675,p)*(1-smooth(.78,.812,p))};
}
export function hexagramBirth(index,time=0){return evolvingPosition(Math.floor(index/8),8,.785,time);}

// Frame the complete orbit inside the shorter canvas dimension.
export function journeyRadius(p){
  return 4.1 - 1.65*smooth(.35,.45,p) + 1.85*smooth(.50,.69,p) + 1.5*smooth(.755,.85,p) - 1.7*smooth(.973,1,p);
}

export function sparkState(p){
  const phase=smooth(.115,.22,p);
  const wave=phase===1?0:Math.sin(phase*Math.PI);
  return {
    x:wave*.45*Math.sin(phase*TAU),
    y:wave*1.25*(1-phase),
    size:.83+wave*.45,
    opacity:1-smooth(.212,.232,p)+smooth(.979,.998,p),
  };
}

export function hexagramPose(i,p,time){
  const angle=Math.PI/2-i*TAU/64;
  const emerge=smooth(.78+(i%8)*.001,.855,p);
  const fly=smooth(.89+(i%8)*.002,.966,p);
  const gather=smooth(.965+(i%5)*.001,.999,p);
  const turn=angle+Math.sin(emerge*Math.PI)*((i%8)-3.5)*.07;
  const birth=hexagramBirth(i,time);
  // Fan outward in eight groups, then wind each glyph back into the centre.
  const orbit=angle+.25*Math.sin(i*2.4)*fly+.82*fly+gather*TAU*.55;
  const radius=(3.1+1.75*Math.sin(i*1.73))*(1-gather);
  const x=mix(birth.position[0],Math.cos(turn)*4.6,emerge);
  const y=mix(birth.position[1],Math.sin(turn)*4.6,emerge);
  return {
    x:mix(x,Math.cos(orbit)*radius,fly),y:mix(y,Math.sin(orbit)*radius,fly),
    depth:fly*(.13+(i%4)*.05)*(1-gather),
    z:birth.position[2]*(1-emerge),
    rotation:mix(birth.rotation,orbit-Math.PI/2,emerge),
    scale:emerge*(1+fly*.46)*(1-gather),fly,
  };
}
