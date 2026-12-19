// Source-method scope, not an automatic choice based on a favourable symbol.
export function buildTimingMethodScope(methodCase=''){
 const sourceRefs=[{id:'KW-TIMING-CLASSIFICATION',sourceId:'KW-2004',printedPages:[98,99,100,101,102],pdfPages:[132,133,134,135,136]},
  {id:'SQ-TIMING',sourceId:'SQ-2011',printedPages:[147,148],pdfPages:[165,166]}];
 return {version:'GY-QM-TIMING-METHOD-SCOPE-0.1',title:'先分清采用哪类时间方法',methodCase,selectedClass:null,selectedMethod:null,computedDate:null,
  summary:'两书的应期论述不能压成一条通用顺序。先确认本题事件、成败前提和时间单位，再决定采用哪类方法；本栏尚未替本题选定。',
  classes:[
   {id:'success',title:'已具备完整成功判断的事项',prerequisite:'须先有与本题目标对应的完整成功判断，不能因一项有利符号或一条试验倾向就假定事情必然发生。',approach:'再核本题所用对象及快慢单位，分别审查当令、需生需克、旬空填冲、冲库、刑冲取合等方法的适用条件。',adopted:false},
   {id:'failure',title:'已具备完整失败判断的事项',prerequisite:'须先完成独立的不利判断；顺利路径未齐、暂未发生或尚不能判断，都不能当作失败已经成立。',approach:'失败类另有受制、休囚墓绝等时间条件；部分名称与成功类重叠，也不能因此把同一候选直接解释成成功日期。',adopted:false},
   {id:'capture-search-block',title:'破获、找寻或阻止类事项',prerequisite:'先明确是在找回、截获或阻止哪件事；本版求职、借贷追讨与合伙方法不因出现“追”或“找”字而自动进入本类。',approach:'原书在这一类另论庚格及其采用前提；不将该类方法无条件转用于取得工作、实际回款或经营收益。',adopted:false}
  ],
  comparison:'主本转述段的值符、六仪、星门顺序，只作为该段方法内部的前序检查。《开悟之门》另按事项成败及破获找寻性质分类；本版没有把它们拼成遇到不合意候选就换方法的流程。',
  editionNote:'《开悟之门》此处引用的《神》书180—181页属于其所用版本，不是当前SQ-2011正文页码；当前转述段另核为147—148页，未据印次先后认定全部规则已经统一修订。',
  sourceRefs,boundary:'这里只登记已核两书的方法范围与待选前提，不新增日期、概率或最终成败，不解除现有门槛。完整分类算法、例外及不同方法之间的采用条件仍待核。'};
}
export function timingMethodScopeLines(scope){
 if(!scope)return [];
 return [scope.title,scope.version,scope.summary,...scope.classes.flatMap(c=>[c.title,c.prerequisite,c.approach]),scope.comparison,scope.editionNote,
  ...scope.sourceRefs.map(r=>`[${r.id} ${r.sourceId} 正文${r.printedPages.join('、')}页 / PDF${r.pdfPages.join('、')}页]`),scope.boundary];
}
