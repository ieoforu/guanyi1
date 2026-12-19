import {validateFeixingReference} from './ziweiFeixingReference.js';
import {traceFeixingLu} from './ziweiFeixingLu.js';
export const FEIXING_ROMANCE_SOURCES=Object.freeze([
 {title:'张世贤 · 04-1命宫化禄入12宫',url:'https://www.transtar-csft-liang.url.tw/hot_132986.html',locator:'命宫化禄入夫妻小节；单项解释不等同综合结论'},
 {title:'张世贤 · 12-1夫妻化禄入12宫',url:'https://www.transtar-csft-liang.url.tw/hot_165521.html',locator:'夫妻宫禄的十二个落点及自化小节'},
]);
const angles={命宫:'关系支持与自身感受',兄弟:'关系与同辈、资源安排',夫妻:'关系投入的持续与凝聚',子女:'关系与陪伴、教养或协作',财帛:'关系中的日常资源与对待',疾厄:'日常相处与行动空间',迁移:'关系表达与外部往来',交友:'关系与朋友圈的互动',官禄:'关系与工作支持',田宅:'关系与家庭生活',福德:'关系与内在感受',父母:'关系表达与长辈互动'};
export function readFeixingRomance(graph,from='命宫'){
 const ref=validateFeixingReference(graph),base={sources:FEIXING_ROMANCE_SOURCES};
 if(ref.status!=='ready')return {...base,status:'held',reason:ref.reason};
 if(!['命宫','夫妻'].includes(from))return {...base,status:'held',reason:'本节只核对命宫或夫妻宫作为化出宫的关系。'};
 const edge=ref.edges.find(e=>e.from===from&&e.kind==='禄'),life=ref.edges.find(e=>e.from==='命宫'&&e.kind==='禄');
 const born=ref.natal.rows.find(e=>e.kind==='禄');
 return {...base,status:'ready',edge,from,angle:from==='夫妻'?angles[edge.to]:life.to==='夫妻'?'自身对亲密关系的关注与投入':null,
  lifeCondition:{matches:life.to==='夫妻',edge:life,source:FEIXING_ROMANCE_SOURCES[0]},
  birth:{status:ref.natal.status,edge:born,matches:Boolean(born&&born.to==='夫妻'),reason:ref.natal.reason},
  conditionSource:FEIXING_ROMANCE_SOURCES[from==='命宫'?0:1],trace:traceFeixingLu(graph,from),basis:graph.basis,
  boundary:'本节是单人本命盘中的关系阅读角度。夫妻宫的飞化不等于另一人的真实命盘，不据此确认对方想法、关系是否成立或何时结婚。'};
}
