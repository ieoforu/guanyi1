// A temporary comparison of user statements, independent of all chart inputs.
// No weighting, ranking, inferred verification or persistent storage.
const clean=value=>typeof value==='string'?value.trim():'';
export function createZiweiDecisionOption(id){
 return {id,name:'',benefits:'',costs:'',deadline:'',verification:'',assessments:{}};
}
export function createZiweiDecisionDraft(){
 return {options:[createZiweiDecisionOption('option-1'),createZiweiDecisionOption('option-2')],constraints:[{id:'condition-1',text:''}]};
}
export function reviewZiweiDecisionComparison(draft){
 const boundary='比较仅依据你填写的现实资料与必要条件；标注符合不等于已独立核实。传统盘面另行阅读，不增加选项优势、不补齐未知信息，也不抵消必要条件。不评分、不排序，不代替你选择。';
 const held=reason=>({status:'held',reason,options:[],constraints:[],boundary});
 const options=draft?.options,constraints=draft?.constraints;
 if(!Array.isArray(options)||options.length<2||options.length>4||!Array.isArray(constraints)||constraints.length>6)return held('请保留2至4个选项，必要条件最多6项。');
 const validIds=rows=>rows.every(x=>x&&clean(x.id))&&new Set(rows.map(x=>x.id)).size===rows.length;
 if(!validIds(options)||!validIds(constraints))return held('选项或条件身份不足，请重新整理本次比较。');
 const active=constraints.filter(x=>clean(x.text)).map(x=>({id:x.id,text:clean(x.text)}));
 const rows=options.map((o,index)=>{
  const checks=active.map(c=>{
   const value=o.assessments?.[c.id],basis=clean(value?.basis),declared=value?.recheck?'unknown':value?.status;
   const status=declared==='unmet'?'reported-unmet':declared==='met'?(basis?'reported-met':'basis-missing'):'unknown';
   return {...c,status,basis,recheck:value?.recheck?{condition:clean(value.recheck.condition)}:null};
  });
  const fields=['benefits','costs','deadline','verification'].map(key=>({key,text:clean(o[key])}));
  const status=checks.some(c=>c.status==='reported-unmet')?'condition-unmet':!checks.length?'conditions-missing':checks.some(c=>c.status!=='reported-met')?'conditions-unconfirmed':'conditions-reported-met';
  return {id:o.id,name:clean(o.name)||`选项${index+1}`,named:Boolean(clean(o.name)),status,checks,fields,missingFields:fields.filter(f=>!f.text).map(f=>f.key),provenance:'用户填写，未独立核实'};
 });
 const names=rows.filter(x=>x.named).map(x=>x.name);
 return {status:'ready',constraints:active,options:rows,duplicateNames:names.filter((x,i)=>names.indexOf(x)!==i),boundary};
}
