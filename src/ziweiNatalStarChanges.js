// Describe differences between two already checked, independent star lists.
// A missing list is unknown, never an empty list or evidence of an absent star.
const fields=['type','brightness','mutagen'];
const names={type:'清单类别',brightness:'庙旺标记',mutagen:'生年四化标记'};
const text=s=>s.name+(s.brightness?'〔'+s.brightness+'〕':'')+(s.mutagen?'生年化'+s.mutagen:'');
export function buildZiweiNatalStarChanges(values){
 const held=()=>({status:'held',rows:[]});
 if(!Array.isArray(values)||values.length!==2||Array.from(values).some(v=>v?.available!==true||typeof v.candidateId!=='string'||!v.candidateId.trim()||!Array.isArray(v.fact?.value))||values[0].candidateId===values[1].candidateId)return held();
 const maps=[];
 for(const v of values){
  const rows=v.fact.value;
  if(Array.from(rows).some(s=>!s||typeof s.name!=='string'||!s.name.trim()||fields.some(k=>typeof s[k]!=='string')||!['','禄','权','科','忌'].includes(s.mutagen))||new Set(rows.map(s=>s.name)).size!==rows.length)return held();
  maps.push(new Map(rows.map(s=>[s.name,s])));
 }
 const rows=[];
 for(const name of [...new Set(maps.flatMap(m=>[...m.keys()]))].sort((a,b)=>a.localeCompare(b,'zh-CN'))){
  const stars=maps.map(m=>m.get(name)),changedFields=stars.every(Boolean)?fields.filter(k=>stars[0][k]!==stars[1][k]):[];
  if(stars.every(Boolean)&&!changedFields.length)continue;
  rows.push({name,kind:!stars[0]?'right-only':!stars[1]?'left-only':'markers',changedFields:changedFields.map(key=>({key,name:names[key]})),
   values:stars.map((s,i)=>({candidateId:values[i].candidateId,present:!!s,text:s?text(s):'本侧已核清单未列此星',markers:s?Object.fromEntries(fields.map(k=>[k,s[k]])):null}))});
 }
 return {status:'ready',rows};
}
