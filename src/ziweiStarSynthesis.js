import {expression} from './data/ziweiStarConditions.js';
import {examples} from './data/ziweiPlainStars.js';
import {supportScenes} from './data/ziweiReadingScenes.js';

// A change modifies how a trait is expressed. It does not cancel its grade.
const difficult={
  禄:'有人回应会让你愿意继续投入，也要给后续兑现留出余地',
  权:'责任可能先到，能支配的时间和资源却未必跟上',
  科:'把准备过程留成别人看得懂的记录，更容易让费力的部分被认可',
  忌:'越在意结果越容易反复用力，需要先找出卡住的具体条件',
};
const fluent={
  禄:'熟练的做法可能带来更多邀约，值得分清哪些能长期维持',
  权:'别人容易把决定交给你，最好同时说清谁负责后续执行',
  科:'拿手的部分容易被看见，留下过程也能让别人照着做',
  忌:'正因为做得顺手，才可能一次次接下同类麻烦，越做越难抽身',
};
const strong=s=>['庙','旺'].includes(s.brightness);
const weak=s=>['不','陷'].includes(s.brightness);

export function starInRoom(star,name){
  const {name:key,mutagen:kind}=star;
  const scene=examples[name][key]||supportScenes[key]?.[name];
  if(name==='官禄'&&key==='太阴'){
    if(strong(star))return '别人还在讨论方向，你可能已经看出两份预算的数字对不上。把差异整理出来很有用，也容易让最后核对全落到你身上。';
    if(weak(star))return '需求反复变、又要随时回应消息时，核对细节可能格外耗神。'+
      (kind==='科'?'把修改理由整理成可复查的报告，原本看不见的准备工作也有机会得到认可。':'留一段不被打断的时间，比来回切换更能发挥细心的长处。');
  }
  if(name==='财帛'&&key==='武曲'){
    if(strong(star))return '谈收入时，你容易先把成本、收款日和实际结余分开算。对你来说，能按时收回并留下多少钱，比账面总额更有意义。';
    if(weak(star))return '即使已经把预算列得很清楚，到账时间和付款期限也可能难以配合。先看哪笔钱能动用，才能决定能接多少责任。';
  }
  const qualifier=kind&&(strong(star)?fluent:weak(star)?difficult:null)?.[kind];
  return scene+'。'+(qualifier?'再看化'+kind+'，'+qualifier+'。':'');
}

export function describeConditions(stars,borrowed=false){
  const text=stars.filter(s=>expression(s)).map(s=>s.name+(s.brightness==='不'?'不得地':'（'+s.brightness+'）')+'，'+expression(s)+'。').join('');
  return text&&borrowed?'借看对宫的表现，'+text:text;
}

// These require genuine co-location. A borrowed major cannot form a local pair.
export function combinedConditions(p){
  const names=new Set([...p.majorStars,...p.supportStars].map(s=>s.name));
  const has=(...keys)=>keys.every(k=>names.has(k));
  const lines=[];
  if(p.name==='财帛'&&has('武曲','禄存')){
    lines.push('武曲会算投入和结果，禄存重视保留余量。两者在财帛宫相遇，适合把稳定到账的部分先存下来，再决定浮动收入怎么用。'+
      (has('地劫')?'同宫还有地劫，维修、退款或垫付可能吃掉原有结余。即使收入增加，也要看这些钱最后有没有留下。':''));
  }
  if(has('天机','陀罗'))lines.push('天机不断想替代方案，陀罗让同一关反复出现。'+(p.name==='夫妻'?'两个人可能每次都认真谈过，下一次遇到新条件却又从头商量。先约定哪些事情已经说定。':'多比较一次只有在能改变决定时才值得，先约定什么时候结束讨论。'));
  if(has('天梁','文昌'))lines.push('天梁擅长把关，文昌能把经验整理成步骤。写下一份大家都能照做的清单，比每次都由你亲自解围更能减轻负担。');
  if(has('文曲','擎羊'))lines.push('文曲会照顾语气，擎羊遇到分歧又想直说。'+(p.name==='财帛'?'最容易卡在一开始不好意思谈价格，到结算时才发现两边理解不同。':'尽早把不同意见说具体，比积到最后突然说重话更有效。'));
  if(has('贪狼','火星')||has('贪狼','铃星'))lines.push('贪狼喜欢开拓新机会，'+(has('火星')?'火星让人想立刻把握时机':'铃星容易让积攒很久的想法突然付诸行动')+'。最初的热度能帮助起步，能不能持续还得看后续时间和资源。');
  if(has('太阴','地空'))lines.push('太阴越仔细设想细节，地空带来的预期落差越值得留心。最好先确认有哪些条件已经落实，再花时间做细致准备。');
  if(has('七杀','擎羊'))lines.push('七杀决断快，擎羊又会把分歧直接挑明。时间紧时能打破僵局，但旁人可能还不知道你的理由，重要决定最好先交代保留了哪些退路。');
  return lines;
}

export function trineConditions(chart,anchor){
  const rooms=chart.palaces.filter(p=>[0,4,6,8].includes((p.branchIndex-anchor.branchIndex+12)%12));
  const stars=rooms.flatMap(p=>[...p.majorStars,...p.supportStars]);
  const has=name=>stars.some(s=>s.name===name);
  const lines=[];
  if(anchor.majorStars.some(s=>s.name==='紫微')){
    if(has('左辅')&&has('右弼'))lines.push('紫微想把整体安排好，三方四正又见左辅、右弼，有机会把准备和收尾分给不同的人。能否真正放手，取决于对方有没有决定自己那部分的权限。');
    else if(!has('左辅')&&!has('右弼'))lines.push('紫微坐守，三方四正未见左辅、右弼。遇到需要你牵头的事，要把能定方向和有人落实分开看。其他人愿意出主意，也不一定能接手日常执行。');
  }
  if(has('禄存')&&has('天马')&&(has('地劫')||has('地空'))){
    lines.push('禄存和天马带来一边走动一边积累的可能，'+(has('地劫')?'地劫提醒你把往返、维护和补救的成本一起扣掉':'地空提醒你先分清口头机会和已经落实的资源')+'。走动变多，并不一定留下更多。');
  }
  return lines.join('');
}
