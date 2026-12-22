import {FEIXING_CAREER_RULES} from './ziweiFeixingCareer.js';
import {FEIXING_CAREER_LU_RULES} from './ziweiFeixingCareerLu.js';
import {FEIXING_CAREER_KE_JI_RULES} from './ziweiFeixingCareerKeJi.js';
import {FEIXING_HOME_RULES} from './ziweiFeixingHome.js';
import {FEIXING_STUDY_RULES} from './ziweiFeixingStudy.js';
import {FEIXING_MIGRATION_RULES} from './ziweiFeixingMigration.js';

// Index existing sections only. The count has no relationship to the book title.
export const teachingSections = Object.freeze([
  FEIXING_CAREER_RULES, FEIXING_CAREER_LU_RULES,
  ...[FEIXING_CAREER_KE_JI_RULES,FEIXING_HOME_RULES,FEIXING_STUDY_RULES,FEIXING_MIGRATION_RULES].flatMap(Object.values),
].flat().map(rule=>Object.freeze({
  id:rule.id, from:rule.from, kind:rule.kind, to:rule.to,
  source:rule.source, locator:rule.locator, relevance:rule.relevance,
  caveat:rule.issue||rule.reason||rule.additional||'',
  text:rule.reading??rule.angle??null, status:rule.status??'reviewed',
})));
const group = new Map([
  ['命三方',['命宫','财帛','官禄']],['福德三方',['福德','夫妻','迁移']],
  ['田宅三方',['田宅','兄弟','疾厄']],['交友三方',['交友','父母','子女']],
].flatMap(([name,list])=>list.map(p=>[p,name])));

export function indexLiangFacts(reference) {
  if (reference.status !== 'ready') return [];
  return reference.facts.map(edge=>{
    const {from,to,kind,self} = edge;
    const section = teachingSections.find(s=>s.from===from&&s.kind===kind&&s.to===to);
    const reverse = self?[]:reference.facts.filter(e=>e.from===to&&e.to===from).map(e=>e.key);
    const type = from==='生年'?'生年':self?'自化':reverse.length?'双向':'单向';
    const verified = section?.status==='reviewed' && section.source?.url && section.locator && section.text;
    return {edge,type,reverse,fromGroup:group.get(from),toGroup:group.get(to),section,
      bookStatus:'待核', status:verified?'课件':section?'冲突':'仅位置',
      reading:verified?section.text:null};
  });
}
