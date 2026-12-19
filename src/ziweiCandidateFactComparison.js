// Compare known software facts without allowing an unavailable candidate to
// erase a difference, or to turn a partial comparison into agreement.
function snapshot(value,seen=new Set()){
 if(value===null||typeof value==='string'||typeof value==='boolean')return value;
 if(typeof value==='number'&&Number.isFinite(value))return value;
 if(!value||typeof value!=='object'||seen.has(value)||(!Array.isArray(value)&&Object.getPrototypeOf(value)!==Object.prototype))throw new Error('unknown fact');
 if(['status','state','positionStatus'].some(k=>value[k]==='held'))throw new Error('pending fact');
 seen.add(value);
 try{return Array.isArray(value)?Array.from(value,v=>snapshot(v,seen)):Object.fromEntries(Object.keys(value).sort().map(k=>[k,snapshot(value[k],seen)]));}finally{seen.delete(value);}
}
export function reviewZiweiCandidateFacts(values=[]){
 const identityValid=Array.isArray(values)&&values.length>=2&&values.every(v=>typeof v?.candidateId==='string'&&v.candidateId.trim())&&new Set(values.map(v=>v.candidateId)).size===values.length;
 const known=(Array.isArray(values)?values:[]).map(v=>{
  if(v?.available!==true||!v.fact||typeof v.fact!=='object'||!Array.isArray(v.fact)&&!Object.keys(v.fact).length)return null;
  try{return {candidateId:v.candidateId,signature:JSON.stringify(snapshot(v.fact))};}catch{return null;}
 });
 const differencePairs=[];
 if(identityValid)for(let a=0;a<known.length;a++)for(let b=a+1;b<known.length;b++)if(known[a]&&known[b]&&known[a].signature!==known[b].signature)differencePairs.push({leftId:known[a].candidateId,rightId:known[b].candidateId});
 const hasDifferences=differencePairs.length>0,complete=identityValid&&known.every(Boolean);
 return {status:complete?(hasDifferences?'different':'same'):'held',hasDifferences,differencePairs};
}
