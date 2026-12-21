import {expression} from './data/ziweiStarConditions.js';
import {starInRoom,describeConditions,combinedConditions,trineConditions} from './ziweiStarSynthesis.js';
import {domains,supportScenes,combinations,patternStories,turningPoints,changeScenes,axes} from './data/ziweiReadingScenes.js';
import {readPatternFrame} from './ziweiPatternReading.js';
import {periodStories} from './ziweiPeriodStories.js';
import {major,support,examples,brightness,changes} from './data/ziweiPlainStars.js';
import {buildZiweiDecadeYearNavigation} from './ziweiDecadeYearNavigation.js';
import {periodTransformations} from './ziweiProfessionalChart.js';
import {reviewZiweiBoardLayer} from './ziweiBoardLayer.js';

// Each event is a possibility for an actual change landing in this natal palace.
const themes={
  命宫:['自己做选择','找到想学的新本事','独立负责一件重要的事','过去的成果被更多人看见','在两个方向间犹豫，迟迟不敢定下来','先试一个月，再决定要不要长期投入'],
  兄弟:['同辈互助与分工','同辈介绍机会或帮忙补位','和兄弟姐妹分担一件家事','一起完成的事得到认可','亲友间借钱或分工说不清','熟人之间也把归还时间、各自责任说清楚'],
  夫妻:['亲密关系与磨合','遇到聊得来的人，或和伴侣有更多相处时间','两个人商量同住、分工或共同开支','有机会把双方的期待正式谈清楚','忙碌时忽略了彼此感受，旧分歧又被提起','约一次不被打断的聊天，先听对方的打算'],
  子女:['陪伴晚辈与培养作品','带的学生或手头的作品有了新进展','需要花时间带新人或照顾晚辈','教学成果或自己的作品得到展示','担心进度，替对方做了本该由他尝试的事','分清哪些事需要陪伴，哪些可以让对方自己试'],
  财帛:['收入与开支','接到一笔新订单或有机会谈报酬','开始负责一笔预算，或重新谈分配','凭过往成绩争取更合理的报价','回款比计划晚，或几笔开销赶在一起','把固定开销和还没到手的钱分开算'],
  疾厄:['体力与生活节奏','找到合适的运动方式或腾出休息时间','忙起来需要重新安排作息','坚持一段时间的生活习惯开始见效','忙到挤掉睡眠，休息后还觉得累','先给休息留出固定时间，持续不适请及时就医'],
  迁移:['换环境与向外发展','外地邀约、出差或跨团队合作增加','可能要独自对接外部伙伴','在陌生场合展示专长，得到新邀约','行程临时改变，搬动或通勤成本超出预期','出发前确认时间、总费用和备选安排'],
  交友:['人脉与合作','朋友牵线，接触到新团队','被推到牵头协调的位置','合作成果得到同行认可','口头答应的支持没能及时到位','合作前写下谁负责、何时交付'],
  官禄:['工作与发展方向','接到新项目，或有机会接触新岗位','任务范围扩大，开始带人或独立做决定','有机会展示作品、参加评审或争取认可','职责一再变动，交付时间却没有变','接任务前先确认优先级和验收标准'],
  田宅:['居住与家庭安排','找到更合适的住所，或改善家里的空间','开始负责搬家、装修或家中事务','有机会整理好租约或居住手续','维修、搬动或同住分工比预想中费心','动工或签约前，先核对费用和责任'],
  福德:['内心满足与休息','重新捡起喜欢的爱好','想主动调整生活节奏，减少无效应酬','长期的兴趣能有机会与人分享','事情过后还反复想着细节，难以放松','把明天要做的事写下来，给今天留个结束时间'],
  父母:['长辈与日常照应','得到长辈或前辈的指点','需要参与家里的重要决定','得到师长认可或推荐','长辈的期待和自己的安排起了冲突','先问真正需要什么，再说自己能帮到哪一步'],
};
// When looking back at school years, use the activities available at that age.
const school={
  命宫:['兴趣与自主选择','找到特别想学的本事','开始自己安排课余时间','擅长的事有机会展示给大家','在多种兴趣之间拿不准主意','先试一段时间，再决定要不要坚持'],
  兄弟:['同伴互助','同学帮忙补上没听懂的内容','要和同伴一起分配任务','和伙伴一起完成的作品得到表扬','一起做事时觉得分工不公平','先说好各做哪部分，再一起检查'],
  夫妻:['亲近的人与相处方式','遇到愿意听你说话的好朋友','需要主动协调两个人的时间','说出心里话后，彼此更了解','在意对方的看法，误会又不敢问','把自己的感受说出来，也听听对方的想法'],
  子女:['创作与表达','找到喜欢的创作方式','需要独立完成一件作品','有机会参加表演或展示作品','嫌作品不够好，改了又改','先把小作品做完，再挑一点改进'],
  财帛:['零用钱与取舍','有机会自己安排一笔零用钱','需要为想买的东西慢慢攒钱','一次有计划的花费得到家人认可','零用钱提前用完，临时需要时不够','把想买的东西列出来，先挑最需要的'],
  疾厄:['作息与体力','找到了喜欢的户外活动','需要自己提醒自己早点休息','规律作息后白天更有精神','作业和活动挤在一起，影响休息','和家人一起调整作息，身体不舒服及时告诉大人'],
  迁移:['新环境与适应','有机会参加校外活动','需要独立适应新的班级或小组','在新环境中展示特长','面对新老师或同学有点紧张','从认识一位新同伴开始'],
  交友:['同学与小组合作','遇到兴趣相同的伙伴','在小组里担任组织者','一起完成的任务得到认可','担心被落下，勉强自己答应别人','不喜欢的活动也可以礼貌拒绝'],
  官禄:['学业与练习','遇到适合自己的学习方法','需要自己制定复习计划','有机会参加比赛或分享学习成果','作业多了，容易不知从哪里开始','把任务分成几小段，先做最明确的一步'],
  田宅:['家庭与学习环境','有了更适合自己的学习角落','开始分担日常家务','自己整理好书桌和学习用品','家里作息变化，学习时容易被打断','和家人约好一段安静的时间'],
  福德:['兴趣与休息','有更多时间做喜欢的事','要在学习与玩耍之间分配时间','爱好有了可以展示的成果','明明已经休息了，心里还想着作业','睡前放下作业，把没做完的事记下来'],
  父母:['家人与师长','有机会得到老师的单独指导','需要主动和家人商量学习安排','自己的进步被老师注意到','家人对成绩的期待让人有压力','找个轻松的时候，说说自己最需要哪种帮助'],
};

const longView={
  命宫:'这十年，值得花心思的是弄清自己想过什么样的日子。遇到换方向的机会，先问自己愿不愿意长期投入。',
  兄弟:'这十年，同辈间的互相照应会越来越重要。谁能一起扛事、哪些忙需要量力而行，往往要在几次合作之后才看得清。',
  夫妻:'这十年，你可能重新考虑和谁一起生活、怎样分担责任。关系要走远，钱和时间怎么用，都值得开诚布公地谈。',
  子女:'这十年的成就感，可能来自带大一个孩子、教会一个人，或把一件作品从头做到尾。给成长留点时间。',
  财帛:'这十年，值得留意哪种本事可以持续带来收入。每次有新的赚钱机会，先把花费、时间和真正能留下的钱算清楚。',
  疾厄:'这十年要把精力当成有限的资源。你可能会重新安排工作强度和家庭分工，给自己留出稳定的休息时间。',
  迁移:'这十年，一些新机会可能出现在熟悉的圈子之外。换城市或换跑道前，先用短期合作试一试自己是否适应。',
  交友:'这十年，和谁共事会影响你愿意接什么样的机会。值得长期来往的伙伴，往往能在有分歧时把话说清楚。',
  官禄:'这十年，值得想清楚希望靠哪一门本事立足。每次工作内容变化时，看看自己能否多独立完成一件重要的事。',
  田宅:'这十年，住在哪里、和谁同住、如何分担家事，可能牵动其他选择。做长期计划时，给家人的变化留点空间。',
  福德:'这十年，你可能越来越在意忙完以后还剩多少自己的时间。值得长期保留的爱好，是做完之后还能让你恢复精力的事。',
  父母:'这十年，和长辈的相处方式可能慢慢变化。既可以听取他们的经验，也要讲明白哪些决定希望自己做。',
};
const youngView={
  命宫:'遇到兴趣班、选课或参加活动的机会，可以多说说自己真正喜欢什么。',
  兄弟:'和兄弟姐妹、同学一起做事时，会慢慢学到怎样分工，也学会在需要时开口求助。',
  夫妻:'和亲近的人相处时，可能越来越在意自己有没有被理解。',
  子女:'画画、写作、动手做小东西，都能帮你发现自己真正愿意花时间的事。',
  财帛:'从自己的零用钱或日常用品开始，练习在喜欢和需要之间做选择。',
  疾厄:'学习和活动多起来时，留意白天有没有精神，晚上能不能好好休息。',
  迁移:'遇到换班、换学校或第一次去陌生地方的机会，可能需要一点时间安顿下来。',
  交友:'一起学习、玩耍或参加活动时，会更清楚自己喜欢和怎样的人做朋友。',
  官禄:'这段时间，适合试试不同的学习方法，找出哪种练习真的能帮助你进步。',
  田宅:'家里的作息、学习空间和分工，可能比平时更影响你的心情。',
  福德:'学习之外，什么活动能让你真正放松，值得自己试一试。',
  父母:'遇到选课、升学或兴趣上的选择，你和家人、老师可能各有想法。',
};

const earning={
  紫微:'负责的事情多了，记得把管理和协调的时间也算进报酬。',
  天机:'靠想法挣钱时，要约好修改次数，免得花的时间超过预算。',
  太阳:'帮忙与收费服务最好事先说清，避免长期做无偿的额外工作。',
  武曲:'判断一份工作划不划算，把稳定到手的钱和浮动奖金分开看。',
  天同:'每月先留好固定支出，再为喜欢的体验安排一笔钱。',
  廉贞:'收入怎么结算，最好在开工前写清楚。',
  天府:'给生活费和应急钱各留一个位置，收入变化时更容易安排。',
  太阴:'小额收入也值得记录，定期看看哪些付出能带来持续回报。',
  贪狼:'把兴趣变成副业之前，先算清材料、时间和获客成本。',
  巨门:'谈报酬时，逐项讲清报价里包含哪些服务。',
  天相:'一起做项目，先谈好各自的工作量和分成。',
  天梁:'预留一笔家庭支出，帮人时也照顾好自己的日常。',
  七杀:'接下时间紧的任务前，把额外工时和报酬一起谈清。',
  破军:'转行或换项目前，先算清收入中断时的生活开销。',
};
const direction={
  紫微:'你可能从自己拿主意，慢慢走到帮一群人定方向。以后要学的，是把决定权也分给值得信任的人。',
  天机:'你可能换过几次方法甚至方向，最后真正留下的是解决问题的本事。每做成一件事，都值得记下哪一步最管用。',
  太阳:'你容易从主动帮忙的人，走到带人一起做事的位置。能长久做下去的前提，是把自己的时间也算进去。',
  武曲:'你的底气多半来自一件件做成的小事。经验越多，越能从亲手执行走向管理时间、钱和人手。',
  天同:'你看重的是日子过得舒心。慢慢学会说出不愿意做的事，才更能把精力留给真正喜欢的人和事。',
  廉贞:'你会花时间摸清自己的底线，也可能因为坚持原则而换环境。找到认可同一套规则的伙伴，日子会轻松很多。',
  天府:'你倾向先把日子安顿好，再慢慢扩大能照顾的范围。随着经验积累，别人也更愿意把重要的事托付给你。',
  太阴:'你的优势常在长期打磨后才被看见。把平时默默做好的细节变成作品，让别人知道你能做到什么。',
  贪狼:'你可能从很多不同的兴趣起步。时间久了，真正有用的是把这些经历和认识的人串起来，选一个方向深入做。',
  巨门:'你可能从爱问为什么的人，慢慢变成能把复杂问题解释清楚的人。说出判断之前，先弄清听的人需要什么。',
  天相:'你很会照顾各方的需要。随着承担的事情变多，学会为自己争取资源，和帮人协调一样重要。',
  天梁:'你容易从亲自解决麻烦，走到把经验教给后来人的位置。教会别人怎么做，也会给自己腾出时间。',
  七杀:'你可能在几次独立处理难事后找到信心。遇到更大的选择，先看能承担什么代价，再发挥你的决断力。',
  破军:'你的人生可能有几次明显的方向调整。每次重新出发，记得带上已经练熟的本事，也留出适应期。',
};

// Practical follow-up for an opening, a responsibility or recognition.
// For 化忌 the last column of the event row addresses the specific difficulty.
const followUps={
  命宫:['挑一件有兴趣的事，先约一次体验','把能自己决定的部分和需要支持的部分列出来','准备一个能说明自己进步的例子'],
  兄弟:['具体告诉对方你在找什么样的机会','按各自能抽出的时间分工','记得说清楚每个人的贡献'],
  夫妻:['留一点两个人都方便的时间，看看相处是否自在','把一周的时间和家务放在一起商量','把谈妥的安排试行一段时间，再听听彼此的感受'],
  子女:['把这次进步记下来，看看哪里做对了','先示范一遍，再让对方独立完成','挑一件有代表性的作品，讲讲它是怎么完成的'],
  财帛:['先弄清到手的金额、时间和需要承担的成本','把每个人可以决定的额度写清楚','把完成过的项目和对应成果列出来'],
  疾厄:['从一个能长期坚持的小习惯开始','在日历上提前留出睡觉和运动的时间','回想哪项改变让自己更舒服，把它保留下来'],
  迁移:['先了解具体安排，再决定要不要去','把联系人和双方能决定的事情列清楚','准备一段简短的自我介绍和一个实际案例'],
  交友:['请介绍人帮忙说清彼此想解决什么问题','第一次碰面就商量好各自负责什么','把共同成果整理好，也注明伙伴的贡献'],
  官禄:['聊清楚新岗位平时具体做什么','把工作量、决定权和能得到的支持一起谈','提前整理一份代表作，讲清自己解决了什么问题'],
  田宅:['在不同时间去看看采光、噪声和通勤','先把最要紧的事情和能用的预算列出来','把合同、票据和到期日期放在一起'],
  福德:['给喜欢的事留一段固定时间','先腾出一个不用赶场的晚上','找个合适的小圈子，试着分享一次'],
  父母:['带着一个具体问题去请教，听听对方的经历','先听各方的需要，再分头确认能做的事','把想尝试的方向告诉愿意支持你的人'],
};
const schoolTips={
  禄:'可以先试一次，看看自己喜不喜欢',
  权:'先挑一件能独立做完的小事，再慢慢增加难度',
  科:'想想这次哪一步做得好，下次还可以继续用',
};

const changeIndex={禄:1,权:2,科:3,忌:4};
export const palaceTitle=name=>name==='命宫'?name:name+'宫';
const lookup=(chart,name)=>chart.palaces.find(p=>p.name===name);
const opposite=(chart,p)=>chart.palaces.find(x=>x.branchIndex===(p.branchIndex+6)%12);
function focus(chart,p){
  const owner=p.majorStars.length?p:opposite(chart,p);
  const stars=owner.majorStars;
  const names=stars.map(s=>s.name).join('、');
  const borrowed=owner!==p;
  const source=borrowed?'参考对宫'+palaceTitle(owner.name)+'的'+names:names;
  const lines=stars.map(s=>examples[p.name][s.name]);
  return {stars,borrowed,source,lines,headline:themes[p.name][0]};
}

const all=p=>[...p.majorStars,...p.supportStars];
const category={major:'主星',soft:'辅星',tough:'煞星',lucun:'助星',tianma:'助星'};
const describeMain=s=>s.name+(s.brightness?'（'+s.brightness+'）':'');
const note=s=>describeMain(s)+(s.mutagen?'化'+s.mutagen:'');
const pair=stars=>combinations[stars.map(s=>s.name).sort().join('')]||'';
const ease=s=>['庙','旺'].includes(s.brightness);
const strain=s=>['陷','不'].includes(s.brightness);
function explainStar(star,p,isMajor){
  const {name,mutagen,brightness:level}=star;
  const [trait,help,weak,tip]=isMajor?major[name]:support[name];
  const light=expression(star)||brightness[level];
  const tipLine=isMajor?'要留心，'+weak+'。'+tip+'。':help;
  const advice=name==='太阴'&&p.name==='官禄'?(ease(star)?'把复核标准教给同事，避免每次都由你独自收尾。':'把需要专注的核对和临时沟通分到不同的时间段。'):tipLine;
  return {name,trait,level,mutagen,category:category[star.type],everyday:starInRoom(star,p.name),
    light:light?'亮度「'+level+'」'+(level==='不'?'指不得地，':'')+light+'。':'',
    tip:advice,
    change:mutagen?'生年化'+mutagen+'落在'+name+'。'+(changeScenes[name+mutagen]||changes[mutagen]):''};
}

function blend(p,stars,borrowed){
  const lines=combinedConditions(p);
  if(pair(stars))lines.push((borrowed?'对宫这两颗星的配合可以这样理解。':'')+pair(stars));
  const easy=stars.find(ease),hard=stars.find(strain);
  if(easy&&hard)lines.push(note(easy)+'的“'+major[easy.name][0]+'”通常先表现出来。'+note(hard)+'的“'+major[hard.name][0]+'”更需要合适的条件，'+major[hard.name][3]+'。');
  const aids=p.supportStars.filter(s=>s.type!=='tough'),costs=p.supportStars.filter(s=>s.type==='tough');
  if(!easy||!hard){
    const emphasis=stars.find(s=>s.mutagen)||stars.find(strain)||stars.find(ease)||stars[0];
    if(emphasis&&expression(emphasis)){
      const condition=describeConditions([emphasis],borrowed);
      const action=costs.length?'遇到阻力时，'+major[emphasis.name][3]+'。':aids.length?'有了配合，更能发挥“'+major[emphasis.name][0]+'”的长处。':'';
      lines.push(condition+action);
    }
  }
  if(aids.length||costs.length){
    const front=borrowed?'回到本宫，':'当你倾向于'+stars.map(s=>major[s.name][0]).join('、')+'时，';
    const supportLine=aids.length?'可以借助'+aids.map(s=>s.name).join('、')+'这方面的条件。'+
      aids.map(s=>supportScenes[s.name][p.name]).join('，同时也可能有这样的情况，')+'。':'';
    const costLine=costs.length?(aids.length?'但即使有人帮忙或有资源可用，':'')+'也要留意'+costs.map(s=>s.name).join('、')+'带来的难处。'+
      costs.map(s=>supportScenes[s.name][p.name]).join('，还可能出现另一种情况，')+'。'+domains[p.name][1]:'';
    lines.push(front+supportLine+costLine);
  }else if(!lines.length)lines.push('这种做法的好处是'+major[stars[0].name][1]+'。如果每次都这样处理，也'+major[stars[0].name][2]+'。');
  return lines;
}

function link(chart,p){
  const f=focus(chart,p);
  const source=[f.borrowed?'空宫，'+f.source:p.majorStars.map(note).join('、'),...p.supportStars.map(note)].join(' · ');
  const extras=p.supportStars.map(s=>'再看'+s.name+'，'+supportScenes[s.name][p.name]+'。');
  return {name:p.name,branch:p.branchIndex,source,line:f.lines.join('。')+'。'+extras.join('')};
}

function describePatterns(frame){
  return (frame.matches||[]).map(m=>{
    const limits=m.limits.map(x=>x.split('，')[0]);
    const caution=m.limits.map(x=>x.replace('，查','，要考虑')).join('。');
    const condition=frame.linked&&m.id==='luma'?'同时又有羊陀夹宫。即使出现异地机会，也可能一边催你答复，一边手续还没确认。':
      limits.length?caution+'。'+m.counter:m.counter;
    return {id:m.id,title:m.title,status:m.status,facts:m.facts.join('，'),story:patternStories[m.id],limits,condition};
  });
}

// Use the same geometry for all frames. Project the current four changes
// onto a copy so natal mutations never count as decade or year changes.
function periodPatternFrame(chart,p,layer,events){
  const changes=new Map(events.map(e=>[e.star,e.kind]));
  const project=s=>({...s,mutagen:changes.get(s.name)||''});
  const palaces=chart.palaces.map(room=>({
    ...room,name:layer.label+palaceTitle(layer.palaceNames[room.index]),
    majorStars:room.majorStars.map(project),supportStars:room.supportStars.map(project),
  }));
  return readPatternFrame({palaces},p.branchIndex);
}

export function palaceReading(chart,p){
  const f=focus(chart,p);
  const stars=all(p).map(s=>explainStar(s,p,s.type==='major'));
  const lead=(f.borrowed?'本宫没有主星，'+(stars.length?'先看本宫的'+stars.map(s=>s.name).join('、')+'，再':'可以')+f.source+'。对宫的亮度和四化仍留在原位。':
    p.majorStars.map(note).join('、')+(f.stars.length===2?'同坐':'坐')+palaceTitle(p.name)+'。')+(p.isBody?'身宫也在这里，这个领域尤其能看出你把精力花在哪里。':'');
  const [meaning]=domains[p.name];
  const reference=f.borrowed?f.stars.map((s,i)=>note(s)+'在对宫。用它来理解'+palaceTitle(p.name)+'，'+f.lines[i]+'。'):[];
  const patterns=describePatterns(readPatternFrame(chart,p.branchIndex));
  return {...f,stars,lead,meaning,reference,axis:axes[p.name]+trineConditions(chart,p),blend:blend(p,f.stars,f.borrowed),patterns,related:[4,8,6].map(offset=>{
    const side=chart.palaces.find(q=>q.branchIndex===(p.branchIndex+offset)%12);
    return {...link(chart,side),role:offset===6?'对宫':'三合'};
  })};
}

export function natalReading(chart){
  const read=name=>focus(chart,lookup(chart,name));
  const me=read('命宫'),job=read('官禄'),money=read('财帛'),outside=read('迁移');
  const body=chart.palaces.find(p=>p.isBody);
  const traits=me.stars.map(s=>major[s.name]);
  const links=['命宫','官禄','财帛','迁移'].map(name=>link(chart,lookup(chart,name)));
  const approaches=f=>f.stars.map(s=>major[s.name][0]).join('、');
  const shifts=chart.palaces.flatMap(p=>all(p).filter(s=>s.mutagen).map(s=>({
    name:p.name,star:s.name,kind:s.mutagen,line:(examples[p.name][s.name]||supportScenes[s.name][p.name])+'。'+(changeScenes[s.name+s.mutagen]||changes[s.mutagen]),
  })));
  const aids=[],costs=[];
  for(const {name} of links){
    for(const s of lookup(chart,name).supportStars){
      (s.type==='tough'?costs:aids).push(palaceTitle(name)+'的'+s.name+'，'+supportScenes[s.name][name]+'。');
    }
  }
  return {
    title:traits.map(t=>t[0]).join('，也懂得'),
    portrait:(me.borrowed?'命宫没有主星，以下性格线索借迁移宫来读，在新环境里可能更明显。':'')+(pair(me.stars)||direction[me.stars[0].name])+describeConditions(me.stars,me.borrowed),
    strength:traits.map(t=>t[1]).join('，也')+'。'+me.lines.join('。')+'。',
    watch:traits.map(t=>t[2]+'。'+t[3]+'。').join(''),
    path:describeConditions(job.stars,job.borrowed)+'工作里可以尝试'+job.stars.map(s=>major[s.name][4]).join('，或')+'。'+money.stars.map(s=>earning[s.name]).join('')+combinedConditions(lookup(chart,'财帛')).join(''),
    together:trineConditions(chart,lookup(chart,'命宫'))+'你习惯'+approaches(me)+'。把它带到工作里，靠的是'+approaches(job)+'，谈到报酬时还要'+approaches(money)+'。'+
      (outside.borrowed||me.borrowed?'命宫和迁移宫共用一组主星作参考，内外差别更值得从各自的辅星和现实环境来看。':'到了新环境，别人先看到的可能是你会'+approaches(outside)+'的一面。'),
    resources:aids.join(''),friction:costs.join(''),
    life:'在亲密关系里，'+read('夫妻').lines.join('。')+'。'+describeConditions(read('夫妻').stars,read('夫妻').borrowed)+'留给自己独处时，'+read('福德').lines.join('。')+'。',
    body:body?'身宫同在'+palaceTitle(body.name)+'，平常怎么想，可以和你在“'+themes[body.name][0]+'”上实际怎么做对照。'+domains[body.name][1]:'',
    links,shifts,patterns:palaceReading(chart,lookup(chart,'命宫')).patterns,
  };
}

export function decadeChoices(candidate){
  return candidate.decades.map(d=>{
    const p=candidate.chart.palaces.find(p=>p.index===d.index);
    const context=d.ageRange[0]<18?school:themes;
    return {index:d.index,ages:d.ageRange.join('–')+' 岁',years:d.yearRange.join('–'),start:d.yearRange[0],palace:p.name,theme:context[p.name][0]};
  });
}

export function periodReading(candidate,periods,scope,work='general'){
  if(!['decadal','yearly'].includes(scope))return null;
  const layer=reviewZiweiBoardLayer(scope,periods);
  if(layer.status!=='ready'||layer.label==='童限')return null;
  const {chart}=candidate;
  const p=chart.palaces.find(item=>item.index===layer.index);
  const f=focus(chart,p);
  const age=periods.age.nominalAge;
  const decade=periods.decadal?.name==='大限'?decadeChoices(candidate).find(d=>d.index===periods.decadal.index):null;
  const early=age<18;
  const context=early?school:themes;
  if(decade)decade.theme=context[decade.palace][0];
  const events=periodTransformations(candidate,periods[scope]).filter(e=>context[e.palace]).map(e=>{
    const theme=context[e.palace];
    const index=changeIndex[e.kind];
    const tip=e.kind==='忌'?theme[5]:early?schoolTips[e.kind]:followUps[e.palace][index-1];
    return {...e,field:theme[0],line:theme[index],tip};
  });
  const theme=context[p.name];
  const example=early?youngView[p.name]:scope==='decadal'?longView[p.name]:f.lines.join('。')+'。';
  const pivot=early?'':(scope==='decadal'?f.lines.join('。')+'。':'')+
    p.supportStars.map(s=>'本命'+palaceTitle(p.name)+'有'+s.name+'，'+supportScenes[s.name][p.name]+'。').join('');
  const turning=scope==='decadal'&&!early?turningPoints[p.name]:'';
  const emphasis=events.find(e=>e.palace===p.name);
  const patternFrame=periodPatternFrame(chart,p,layer,events);
  const patterns=describePatterns(patternFrame);
  const stories=periodStories(candidate,periods,scope,layer,events,context,early,work);
  const [main,next]=stories.stories;
  const summary=main?{title:main.title,line:main.summary,second:next?next.title+' · '+next.summary:'',topics:[main.topic,...(next?[next.topic]:[])]}:
    {title:theme[0],line:example,second:'',topics:[]};
  const axis=early?'':axes[p.name];
  return {...stories,patterns,patternFrame,summary,decade,early,pivot,turning,axis,headline:theme[0],source:palaceTitle(p.name)+' · '+(f.borrowed?f.source:p.majorStars.map(describeMain).join('、')),
    example,tip:emphasis||(!early&&scope==='decadal')?'':theme[5]+'。',
    name:periods[scope].heavenlyStem+periods[scope].earthlyBranch,age};
}

// A civil January can belong to the previous lunar year. Prefer a midyear
// sample when both candidates represent the same 流年 in the same decade.
export function decadeTimeline(candidate,date,hour,periods,work='general'){
  const navigation=buildZiweiDecadeYearNavigation(candidate,date,hour,periods,{includePeriods:true});
  if(navigation.status!=='ready')return [];
  const years=new Map();
  for(const {periods:q,...entry} of navigation.entries){
    const reading=periodReading(candidate,q,'yearly',work);
    if(!reading||reading.decade?.index!==entry.index)continue;
    if(years.has(reading.name)&&!entry.usedJuly)continue;
    const {title:headline,line,second,topics}=reading.summary;
    years.set(reading.name,{...entry,name:reading.name,headline,line,second,topics});
  }
  return [...years.values()];
}
