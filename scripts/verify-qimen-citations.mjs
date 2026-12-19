// Check structured page references against registered editions. This verifies
// numbering and identity only, not that a quoted rule supports its application.
import {MODERN_STUDY,MODERN_BOOK_EXAMPLE_AUDIT} from '../src/data/qimenModernStudy.js';
import {castQimen} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import fixtures from '../tests/fixtures/qimen/external-0.2.1.json' with {type:'json'};
const offsets={'SQ-2011':18,'KW-2004':34};
const editions=new Map(MODERN_STUDY.sources.map(s=>[s.id,s]));
const sections=new Map(MODERN_STUDY.sections.map(s=>[s.id,s.sourceId]));
const result={schema:'GY-QM-CITATION-NUMBERING-1',studies:0,referenceOccurrences:0,uniqueReferences:0,issues:[]};
const seen=new Set(),issues=new Map();
function walk(value,path){
 if(!value||typeof value!=='object')return;
 if(!Array.isArray(value)){
  const printed=value.printedPages??(value.printedPage!==undefined?[value.printedPage]:null);
  const pdf=value.pdfPages??(value.pdfPage!==undefined?[value.pdfPage]:null);
  if(printed&&pdf){
   result.referenceOccurrences++;
   const token=value.sourceId||value.sectionId||value.id;
   const source=editions.has(token)?token:sections.get(token)||(String(value.id).startsWith('SQ2011-')?'SQ-2011':String(value.id).startsWith('KW2004-')?'KW-2004':null);
   const signature=JSON.stringify([token,source,printed,pdf]);
   if(!seen.has(signature)){
    seen.add(signature);
    let reason;
    if(!source)reason='来源编号未对应到已登记版本';
    else if(!Array.isArray(printed)||!Array.isArray(pdf)||printed.length!==pdf.length||!printed.length)reason='正文与PDF页数组不匹配';
    else if(printed.some((p,i)=>!Number.isInteger(p)||p<1||pdf[i]!==p+offsets[source]||pdf[i]>editions.get(source).pdfPages))reason='页号不在版本范围或页偏移不一致';
    if(reason)issues.set(signature,{path,token,source,printed,pdf,reason});
   }
  }
 }
 for(const [key,item]of Object.entries(value))walk(item,path+'.'+key);
}
walk(MODERN_STUDY,'reference');walk(MODERN_BOOK_EXAMPLE_AUDIT,'bookExamples');
for(const f of fixtures.fixtures){
 const chart=castQimen(f.input);
 for(const [category,methodCase]of [['回款','debt-collection'],['求职','civil-job-self'],['合作','joint-business']]){
  const study=buildModernStudy(chart,{category,methodCase,deadline:'2027-12-31',...(methodCase==='civil-job-self'?{natalGz:'甲寅'}:{})});
  walk(study,f.input+':'+methodCase);result.studies++;
 }
}
result.uniqueReferences=seen.size;result.issues=[...issues.values()];
result.boundary='仅覆盖已登记现代版本的结构化正文/PDF成对页码，包含1080日期盘三类取用及甲寅年命。自由文本中的页码、遗漏PDF页字段、原书语义及解释正确性不在本项证明范围内。';
process.stdout.write(JSON.stringify(result,null,2)+'\n');
if(result.issues.length)process.exitCode=1;
