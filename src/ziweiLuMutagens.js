import {LU_BODY_MUTAGENS,WANG_ANNOTATED_MUTAGENS,LU_WANG_MUTAGEN_SOURCES} from './data/ziweiLuMutagens.js';
const kinds=['禄','权','科','忌'];
export function reviewLuMutagens(candidate){
 const sources=LU_WANG_MUTAGEN_SOURCES,held=reason=>({status:'held',reason,sources,rows:[]}),chart=candidate?.chart,ps=chart?.palaces,stem=chart?.rawDates?.chineseDate?.yearly?.[0];
 if(!LU_BODY_MUTAGENS[stem])return held('本命采用年干缺失，不从公历年猜填。');
 if(!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.branchIndex)).size!==12||ps.some(p=>!p||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars)))return held('本命宫位或主辅星资料不足。');
 const all=ps.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({star:s,palace:p}))),active=candidate.options?.config?.mutagens;
 if(!active||Object.keys(LU_BODY_MUTAGENS).some(k=>!Array.isArray(active[k])||active[k].length!==4||new Set(active[k]).size!==4))return held('当前采用的完整四化表不足，暂缓比较。');
 const locate=name=>{const hits=all.filter(r=>r.star?.name===name);if(hits.length!==1)throw new Error(name+'的承化原位缺失或重复。');const {star,palace}=hits[0];if(star.branchIndex!==palace.branchIndex||star.branch!==palace.branch)throw new Error(name+'承化星与本命宫位不对应。');return {star:name,palace:palace.name,ganzhi:palace.ganzhi,branch:palace.branch};};
 let rows;
 try{rows=kinds.map((kind,i)=>({kind,body:locate(LU_BODY_MUTAGENS[stem][i]),annotation:locate(WANG_ANNOTATED_MUTAGENS[stem][i]),active:locate(active[stem][i]),different:LU_BODY_MUTAGENS[stem][i]!==WANG_ANNOTATED_MUTAGENS[stem][i]}));}catch(e){return held(e.message);}
 const matches=table=>Object.keys(table).every(k=>table[k].every((s,i)=>active[k][i]===s));
 return {status:'ready',sources,stem,rows,activeMatchesBody:matches(LU_BODY_MUTAGENS),activeMatchesAnnotation:matches(WANG_ANNOTATED_MUTAGENS),
  tableRows:Object.keys(LU_BODY_MUTAGENS).map(stem=>({stem,body:LU_BODY_MUTAGENS[stem],annotation:WANG_ANNOTATED_MUTAGENS[stem]})),
  boundary:'这里核对本命已采用年干下的生年四化承星及完整表的对应关系；不会切换当前口径。宫干与运限继续统一使用所选四化表，但本页表格一致不证明王氏完整安星、飞化解释或事件应期已实现。'};
}
