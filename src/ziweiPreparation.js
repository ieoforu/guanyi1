import {ZIWEI_VERSION,ZIWEI_TOPICS,ZIWEI_TASKS,ZIWEI_METHODS} from './data/ziwei.js';

export const ZIWEI_DRAFT_KEY='guanyi.ziwei.preparation.v1';
const trim=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
export const emptyZiweiDraft=()=>({topic:'career',task:'event',questions:'',period:'',criterion:'',context:''});
export function normalizeZiweiDraft(value){
  const v=value&&typeof value==='object'?value:{};
  return {topic:ZIWEI_TOPICS.some(x=>x.id===v.topic)?v.topic:'career',task:ZIWEI_TASKS.some(x=>x.id===v.task)?v.task:'event',questions:trim(v.questions,1600),period:trim(v.period,120),criterion:trim(v.criterion,400),context:trim(v.context,2000)};
}
export function prepareZiweiQuestion(value){
  if(typeof value?.questions==='string'&&value.questions.trim().length>1600)throw new Error('问题超过1600字，请精简后再整理；不会截掉后面的题目。');
  const draft=normalizeZiweiDraft(value);
  const questions=draft.questions.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if(!questions.length)throw new Error('请先写下至少一个问题。');
  if(questions.length>8)throw new Error('一次最多整理八个问题，请每行写一个。');
  const missing=[];
  if(['event','timing'].includes(draft.task)){
    if(!draft.period)missing.push('观察时间范围');
    if(!draft.criterion)missing.push('怎样才算实际发生');
  }
  if(draft.task==='decision'&&!draft.context)missing.push('待比较的实际选项与约束');
  if(draft.task==='review'&&!draft.context)missing.push('原输入、原结论或需要复查的差异');
  const cautions=[];
  if(['health','finance','dispute'].includes(draft.topic))cautions.push('医学、投资和法律决定需要现实资料及相应专业依据，传统解释单独呈现。');
  if(draft.task==='timing')cautions.push('你要求的时间粒度会被保留；能否判断到年或月，要等待对应规则核验。');
  return {
    kind:'guanyi.ziwei.question-preparation',version:ZIWEI_VERSION,status:'preparation-only',
    draft,topic:ZIWEI_TOPICS.find(x=>x.id===draft.topic).label,task:ZIWEI_TASKS.find(x=>x.id===draft.task).label,
    questions:questions.map((question,index)=>({index:index+1,question})),missing,cautions,
    methods:ZIWEI_METHODS.map(x=>({id:x.id,name:x.name,status:'待资料与规则审核',conclusion:null})),
    boundary:'这是问题准备单，尚未排盘或生成命理判断。两套体系分别建设，预测效果尚未检验。',
  };
}
export function loadZiweiDraft(storage){
  try{
    const raw=storage.getItem(ZIWEI_DRAFT_KEY);
    if(!raw)return {draft:emptyZiweiDraft(),state:'empty'};
    const packet=JSON.parse(raw);
    const compatible=packet?.schemaVersion===1||(packet?.schemaVersion===undefined&&packet?.version==='GY-ZW-PREP-0.1.0');
    if(packet?.kind!=='guanyi.ziwei.draft'||!compatible)throw new Error('不兼容的草稿');
    return {draft:normalizeZiweiDraft(packet.draft),state:'restored'};
  }catch{return {draft:emptyZiweiDraft(),state:'unavailable'};}
}
export function saveZiweiDraft(storage,value){
  const draft=normalizeZiweiDraft(value);
  try{storage.setItem(ZIWEI_DRAFT_KEY,JSON.stringify({kind:'guanyi.ziwei.draft',schemaVersion:1,version:ZIWEI_VERSION,draft}));return {ok:true};}
  catch{return {ok:false,message:'浏览器未能保存。内容仍在当前页面，请导出准备单备份。'};}
}
