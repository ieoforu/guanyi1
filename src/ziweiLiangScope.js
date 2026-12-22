import {traceLiangProfile} from './ziweiLiangPaths.js';
import {indexLiangFacts} from './ziweiLiangCatalog.js';

// Only the named questions have a sourced role assignment. Topic navigation
// and optional palaces never grant permission to continue a trace.
export const roleQuestions = Object.freeze({
  事业成就:'career-achievement',读书学历:'study',家道背景:'family-background',
  后天财产:'earned-wealth',置产资金:'property',壬年家道示例:'family',
});
export function selectLiangScope(ref, question) {
  if (!Object.hasOwn(roleQuestions,question) || ref.status!=='ready') {
    return {status:'held',reason:ref.reason||'这项问题没有已核体用配置。',rows:[]};
  }
  const result=traceLiangProfile(ref,roleQuestions[question]);
  if(result.status!=='ready') return {...result,rows:[]};
  const {body,uses,bridges=[],optional} = result.profile;
  const rows = indexLiangFacts(ref).flatMap(row=>{
    const {from,to} = row.edge;
    const use = from===body?to:to===body?from:null;
    if(!use) return [];
    const roles = [uses.includes(use)&&'用宫',bridges.includes(use)&&'论禄搭桥',optional.includes(use)&&'可参酌'].filter(Boolean);
    return roles.length?[{...row,roles,direction:from===body?'体出':'入体'}]:[];
  });
  const direct = rows.filter(r=>r.roles.includes('用宫'));
  const met = result.contacts.filter(c=>c.state==='met').map(c=>c.from);
  const distinct = new Set([...direct.map(r=>r.edge.key),...result.ledger.map(r=>r.fact.key)]);
  return {...result,rows,met,distinct:[...distinct],direct,
    summary:(direct.length?'体用有直接飞化。':'所选体用间未见直接飞化。')+
      (result.luStatus!=='ready'?'该配置没有已核论禄搭桥范围。':met.length?'同曜禄路涉及'+met.join('、')+'。':'未见体用起始禄按本项条件相接。')+
      '直接飞化与同曜承接各有成立条件，不能单凭一项确认结果。'};
}
