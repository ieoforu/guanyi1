// Translate saved checks only. No fresh chart lookup or precedence algorithm.
const roleTitle=id=>({self:'本人主要观察位置',natal:'出生年观察位置',work:'工作及单位观察位置'})[id];
export function jobDecisionPlain(reasoning,assessment){
 const i=reasoning?.synthesis?.integration;
 if(!i||!assessment||!Array.isArray(assessment.gates)||!Array.isArray(i.conditions)||!Array.isArray(i.locationCautions)||!Array.isArray(i.globalConditions))return null;
 const items=[];
 const add=(id,title,explanation,facts=[])=>items.push({id,title,explanation,facts:structuredClone(facts)});
 if(i.status==='paths-differ')add('paths-differ','同一人的两种观察方式没有得到相同支持','本人主要方式与出生年方式的支持组成不一致。两者都指向同一位求职者，不能挑有利的一种，也不能把两种结果平均。');
 for(const g of i.conditions){
  if(!Array.isArray(g.rules)||g.rules.some(r=>!['exception-qualified','retained-context'].includes(r.status)))return null;
  const retained=g.rules.filter(r=>r.status==='retained-context'),qualified=g.rules.filter(r=>r.status==='exception-qualified');
  const roles=[...new Set((g.roleIds||[]).map(roleTitle).filter(Boolean))].join('、')||'相关观察位置';
  add('condition:'+g.id,roles+'另有传统条件需要合并判断',retained.length?(qualified.length?'同一位置有适用例外的条文，也有仍须保留的其他条文。这个例外只限定它所指的那一条，不能把整组条件一起解除，也不能直接判断录用。':'这个位置记录了支持路径以外的传统限制。当前没有核定支持条件能否覆盖它，因此暂不把完整支持写成录用结论；限制存在也不能单独证明会落选。'):'这组条件已经按明确例外区分，不单独当作普通制约。例外只缩小原条文的适用范围，不增加一项成功保证。',
   [...(g.facts||[]),...g.rules.flatMap(r=>[r.name+'：'+(r.status==='exception-qualified'?'已按限定例外区分':'仍须保留核对'),...(r.exceptions||[])])]);
 }
 for(const c of i.locationCautions){
  add('caution:'+c.roleId,(roleTitle(c.roleId)||'相关位置')+'仍有位置限制','这条观察路径保存了支持条件以外的位置限制。它与上方条文可能指向同一事实，不相加、不计票；适用关系未核清前，不能只保留有利条件。',c.facts||[]);
 }
 for(const [n,g]of i.globalConditions.entries())add('global:'+n,'另有影响整局的传统条件','这项全盘条件尚未与本题支持路径完成合成。它不会因为局部支持完整就自动失效，也不能仅据它断言录用失败。',[g.name,...(g.facts||[]),...(g.note?[g.note]:[])]);
 if(assessment.gates.some(g=>g.id==='RELEVANT-LOCATION-PENDING')){
  const scope=assessment.locationScope;
  if(scope?.version==='GY-QM-JOB-LOCATION-SCOPE-0.1'){
   for(const g of scope.groups||[]){
    if(!g.facts?.length&&!g.missing?.length)continue;
    const roles=g.roles.map(r=>roleTitle(r.id)||r.label).join('、');
    if(g.facts?.length)add('position:'+g.palace,roles+'有尚待综合的位置标记','本版记录到了相关位置标记，但还没有核定它会延迟、改变还是不影响本次结果。因此保留支持条件，同时暂不发出录用倾向；也没有算出标记何时解除。',g.facts.map(f=>f.label));
    if(g.missing?.length)add('missing:'+g.palace,roles+'的核对资料不完整','缺少核对资料与已经确认存在限制是两回事。这里暂缓判断是因为资料不足，不能将缺失项记成没有限制，也不等于求职失败。',g.missing);
   }
  }else add('location-unsaved','位置条件仍待核定','原判定提示相关位置需要综合，但没有保存可逐项说明的位置快照；这里不借当前规则补算旧字段。');
 }
 if(!items.length)return null;
 return {version:'GY-QM-JOB-DECISION-PLAIN-0.1',title:'支持之外，还卡在哪里',items,outcome:null,
  boundary:'以下说明来自本题已经保存的条件和判定门槛，可能引用同一位置事实，不能按条数计票。没有提供新的优先级、概率、成败或发生日期。'};
}
