import {reviewWangCareerTanLang} from './ziweiWangCareer.js';
import {WANG_LECTURE_HOUR_SOURCE} from './ziweiWangLectureHour.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';

export const WANG_CAREER_LECTURE_SOURCE=Object.freeze({
 id:'WANG-LECTURE-CAREER-SCRIBD-761380840',
 title:'《中州派紫微斗数初级讲义》网页转录 · 官禄贪狼',
 url:WANG_LECTURE_HOUR_SOURCE.url,
 locator:'转录标页193—194〈事业宫〉第9项贪狼，空劫同度及地劫、大耗附加段；标页未与印本对应',
 identity:'本节已核网页转录的贪狼段落上下文；页面题名署王亭之，含后加推广文字，印本版次及书影仍未核。与《安星法及推断实例》第158页节引分别保留，不以网页转录解除另一文件的省略项待核。',
 review:Object.freeze({transcription:true,sectionContext:true,facsimile:false,edition:false}),
});
const pack=p=>({name:p.name,ganzhi:p.ganzhi,branch:p.branch,branchIndex:p.branchIndex});
const boundary='本项只按这份转录核对官禄贪狼、地空、地劫的原位同宫条件，以及同段的地劫与大耗附加条件；不把三合、对宫或借星参照改成原位同度。转录把前一组合联系到工业性质，并另列附加波折，二者不能互相抵消；这里只保留有限传统性质，不决定从业选择、经营成败、财务结果或发生年月。整段其他分支、完整作者体系及版本对应没有因此完成。';

export function reviewWangCareerLectureNative(candidate){
 const source=WANG_CAREER_LECTURE_SOURCE,held=reason=>({status:'held',reason,source,boundary,rows:[],clauses:[],requirements:[{id:'wang-lecture-career-frame',status:'held',text:reason}],sourceRuleComplete:false});
 // Borrow only validation of the current natal frame and original seating.
 // None of the other file's named-star list or incomplete rules is an input.
 let frame;try{frame=reviewWangCareerTanLang(candidate);}catch{return held('本命宫位或星曜资料不足。');}
 if(frame.status==='held')return held(frame.reason);
 const ps=candidate.chart.palaces,anchor=frame.anchor,complete=ps.every(p=>['majorStars','supportStars','adjectiveStars'].every(k=>Array.isArray(p[k])&&p[k].every(s=>s&&typeof s.name==='string'&&s.name.trim())));
 const locate=name=>{
  const hits=ps.flatMap(p=>[...p.majorStars,...p.supportStars,...(Array.isArray(p.adjectiveStars)?p.adjectiveStars:[])].filter(s=>s?.name===name).map(()=>p));
  return hits.length===1?{name,status:'ready',origin:pack(hits[0]),samePalace:hits[0].branchIndex===anchor.branchIndex}:{name,status:'held',origin:null,samePalace:null,reason:hits.length?'同名原位重复，不任选一条。':'原位资料缺失，不当作未同度。'};
 };
 const rows=[locate('贪狼')],clauses=[],requirements=[];
 if(frame.applies){
  rows.push(locate('地空'),locate('地劫'));
  const ready=complete&&rows.every(r=>r.status==='ready'),matched=ready?rows.every(r=>r.samePalace):null;
  clauses.push({id:'empty-pair',title:'贪狼与空劫的原位同度条件',status:ready?'ready':'held',matched,requiredStars:['贪狼','地空','地劫'],scope:'same-natal-career-palace',text:!ready?'所需原位或完整清单待核，不判同度前提是否齐备。':matched?'贪狼、地空、地劫原位同在官禄；可单独阅读转录中的工业性质联系，仍不确定现实职业。':'三曜原位未同在官禄，不套用这条同度联系；其他事业条件继续分别核对。'});
  if(ready&&matched){const d=locate('大耗');rows.push(d);clauses.push({id:'loss-adjunct',title:'地劫、大耗的同段附加条件',status:d.status,matched:d.status==='ready'?d.samePalace:null,requiredStars:['地劫','大耗'],dependsOn:'empty-pair',text:d.status!=='ready'?'大耗唯一原位待核，不省略这一附加检查。':d.samePalace?'地劫与大耗亦原位同在官禄；转录另列的波折性质同时保留，前条性质不解除此项。':'已核大耗原位不在官禄，本次未满足这条附加同度条件；不据此概括事业没有波折。'});}
  else clauses.push({id:'loss-adjunct',title:'地劫、大耗的同段附加条件',status:ready?'not-applied':'held',matched:null,dependsOn:'empty-pair',text:ready?'前条空劫同度入口未满足，本项不单独套用。':'前条空劫同度入口仍待核，本项不先行合判。'});
  if(!complete)requirements.push({id:'wang-lecture-career-inventory',status:'held',text:'部分已排主辅杂曜清单缺失或无效，不能凭现有记录断言所需原位唯一或未同度。'});
 }
 for(const r of rows.filter(r=>r.status==='held'))requirements.push({id:'wang-lecture-career-star:'+r.name,status:'held',text:r.name+'的唯一原位待核。'});
 return {status:requirements.length?'partial':'ready',applies:frame.applies,anchor,rows,clauses,requirements,sourceRuleComplete:false,source,boundary};
}

export function buildWangCareerLectureSynthesis(candidate){
 const r=reviewWangCareerLectureNative(candidate),source=r.source,roles=createZiweiRoleScope(),evidence=[],refs=[];
 const add=(id,text,fact,role)=>{evidence.push({id,text,fact,source,roles:[role]});refs.push(id);roles.record(id,role);};
 for(const row of r.rows.filter(r=>r.status==='ready')){const text=`${row.name}原在${row.origin.name}（${row.origin.ganzhi}）${row.samePalace?'，与当前官禄原位同宫':'，原位不在当前官禄'}。`;add('wang:career-lecture:star:'+row.name,text,{scope:'wang-career-lecture-native-position',status:'ready',name:row.name,origin:row.origin,anchor:r.anchor,samePalace:row.samePalace},'讲义转录同度条文的当前本命原位');}
 for(const c of r.clauses)add('wang:career-lecture:clause:'+c.id,c.text,{scope:'wang-career-lecture-native-clause',anchor:r.anchor,...c},'讲义转录本条的同度前提与附加条件');
 const text=r.status==='held'?r.reason:r.applies?r.clauses.map(c=>c.text).join(' '):'贪狼当前原位不坐官禄，本项转录同度条文不套入；不是对事业主题的否定。';
 add('wang:career-lecture:scope',text,{scope:'wang-career-lecture-scope',status:r.status==='ready'?'ready':'held',applies:r.applies??null,sourceRuleComplete:false,requirements:r.requirements},'讲义转录同度条文的采用范围');
 return {findings:[roles.finish({id:'source:wang:career:lecture-native',title:'讲义转录：官禄空劫同度与附加条件',status:r.status==='ready'?'ready':'held',source,text,refs,checks:r.clauses.map(c=>({id:c.id,text:c.title+'：'+c.text})),coverageKind:'topic-specific',condition:{applies:r.applies??null,anchor:r.anchor||null,sourceRuleComplete:false,clauses:r.clauses,requirements:r.requirements},qualification:boundary})],evidence};
}
