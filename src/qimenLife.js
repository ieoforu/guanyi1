import {lifeTopics, checkpoints} from './data/qimenLife.js';
import {lifeChoices, lifeOutcomes} from './data/qimenLifeChoices.js';

export const evidenceOptions = {
  unknown:'还不确定',
  pending:'尚无进一步答复',
  verbal:'只有口头答复',
  written:'已有书面或系统记录'
};
const evidenceActions = {
  unknown:'先区分已知事实和自己的预期。',
  pending:'目前还没有进一步答复，先查已有渠道，给等待留一个截止点。',
  verbal:'目前只有口头答复，先把理解写成一句话，请对方确认有无遗漏。',
  written:'已有书面或系统记录，先查日期、适用范围和附带条件，标出记录里还没确认的部分。'
};

// Keep the input explicit. Notes are user testimony, never evidence from the plate.
export function lifeCase(topicId, stepId, subject, notes = '', evidence = 'unknown', context = {}) {
  const topic = lifeTopics.find(t => t.id === topicId);
  const step = topic?.steps.find(s => s.id === stepId);
  if (!step) throw new Error('请重新选择事项和进展。');
  if (!Object.hasOwn(evidenceOptions,evidence)) throw new Error('请重新选择目前的答复情况。');
  if (!subject?.trim() || subject.length > 100) throw new Error('请用简短的代称区分这件事。');
  const {condition = 'unknown', originalQuestion = ''} = context;
  if (!['yes','no','unknown'].includes(condition)) throw new Error('请重新选择当前进展的具体情况。');
  if (typeof originalQuestion !== 'string' || originalQuestion.length > 800)
    throw new Error('请将原问题控制在 800 字以内。');
  const fork = lifeChoices[stepId];
  const detail = condition === 'unknown' ? '' : fork.question + fork[condition].label;
  // Preserve the user's question independently of the selected, testable milestone.
  const life = {topicId, stepId, evidence,
    ...(detail ? {condition} : {}),
    ...(originalQuestion.trim() ? {originalQuestion:originalQuestion.trim()} : {})};
  return {
    life, asker:'自己', subject:subject.trim(), purpose:'研习记录',
    category:topic.category, questions:step.question, success:step.success,
    situation:[step.stage, evidenceOptions[evidence], detail, notes.trim()].filter(Boolean).join('。')
  };
}

// These are editorial analogies, not additional classical rules or forecasts.
const relations = {
  same:'两处落在一起。先把自己能完成的动作和还要等别人确认的结果分开，做完前者就停下来核对。',
  peer:'两宫比和。适合先对齐双方的理解，尤其要确认说的“完成”是不是同一件事。',
  receive:'事宫生人宫。可先找已经有的支持，看看哪一项能转成明确的确认，再决定是否追加投入。',
  give:'人宫生事宫。可以从自己的投入入手，先补最关键的一项，也给等待和投入设个上限。',
  constrained:'事宫克人宫。先找外部条件的限制，准备一条不依赖这次答复的退路。',
  manage:'人宫克事宫。适合先划清自己能推动的范围，给出一个具体请求，把决定权留给对方。'
};

const doors = {
  开:['打开入口','找一个能直接确认进展的渠道','message'],
  休:['留出回应时间','留出核对的时间，避免反复催问','message'],
  生:['盘点可用资源','先用已有的材料和支持，看看还缺什么','action'],
  景:['让进展看得见','用一项可查的记录核对先前印象','action'],
  杜:['找出阻隔','把流程拆开，先问清哪一步还没有完成','message'],
  惊:['辨别消息','从直接来源核实，别把转述当成定论','message'],
  伤:['控制损耗','先想清楚继续投入的代价，给自己留出退路','fallback'],
  死:['考虑收尾','先明确什么时候停止原来的做法，准备替代方案','fallback']
};

// Use the star and spirit as questions. Neither changes the result or assigns motives.
const starQuestions = {
  天蓬:'能承受的最大损耗是什么？',天芮:'有没有一个反复出现、还没处理的小问题？',
  天冲:'如果立刻行动，会漏掉哪一步？',天辅:'谁能帮你复核材料或说法？',
  天心:'哪条标准最能帮助你作决定？',天柱:'哪句话最容易让双方理解不同？',
  天任:'你能稳定做到哪一步，哪些已超出自己的责任？',天英:'哪些信息看起来醒目，却还缺少依据？'
};
const spiritQuestions = {
  值符:'哪一方有权作最后确认？',腾蛇:'哪件事只是你担心会发生？',
  太阴:'哪些细节适合先私下核实？',六合:'各方同意的范围相同吗？',
  白虎:'发生争议时，怎样保护自己的安全和权益？',玄武:'哪些转述还需要找原始记录核查？',
  九地:'哪些基础条件还要落实？',九天:'如果事情扩大，现有的时间和资源够用吗？'
};

function position(cell, identity, label) {
  const stem = identity.real === '甲' ? '甲遁' + identity.position : identity.real;
  const hosted = cell.heavenExtra === identity.position ? '（随禽寄干）' : '';
  return label + stem + hosted + '落' + cell.name + '宫，属' + cell.element + '，临' + cell.door + '门。';
}

// The same signal can invite a different check when the user has already
// received a written reply. Keep applicable limits visible, even together.
function priorityCue(chart, hour, relationKey, priority, evidence) {
  const limits = [];
  if (hour.flags.includes('门迫')) limits.push(hour.door+'门克'+hour.name+'宫，称为门迫。先查执行条件。');
  if (hour.voidBranches.length) limits.push(hour.name+'宫的'+hour.voidBranches.join('、')+'支逢时旬空。查清哪一项尚无凭据，不把整件事判作落空。');
  if (limits.length) return ['action', limits.join('')];
  if (evidence === 'written' && priority === 'message')
    return ['action','已有可查记录，先读原文。只需再问记录里没说清的部分。'];
  if (relationKey === 'constrained' && priority !== 'fallback')
    return [priority,'事宫克人宫，可留意外部条件的限制。核对之余留一条不依赖这次答复的退路。'];
  if (chart.doorFuyin)
    return [priority,'八门伏吟，留意是否在重复同一做法。若已经有新凭据，先按新信息调整。'];
  if (chart.doorFanyin)
    return [priority,'八门反吟，试想安排改变时还要确认哪一项。实际条件若没有变化，不必预设反复。'];
  if (priority === 'fallback') return [priority,'先算继续投入的代价。若代价可控且条件已确认，保留原方案也可以。'];
  if (priority === 'message') return [priority,'如果已有直接答复，就按记录核实，不必再问一遍。'];
  return [priority,'资料齐备时，可直接进入下一步，不必为了盘面提示重复准备。'];
}

function interpret(report, relationKey, step) {
  const {chart,selection:s,inputTimeReview} = report;
  const {stepId,condition,evidence} = report.caseInfo.life;
  if (inputTimeReview.issues.length) return {paused:inputTimeReview.summary + ' 暂不解读这个盘，下面仅列现实核对办法。'};
  if (condition === 'no' && ['talk','agree'].includes(stepId))
    return {paused:'尊重双方意愿。这里不借盘面揣测对方，也不建议继续追问。'};
  if (condition === 'yes' && stepId === 'repair')
    return {paused:'先保障人身安全。是否可以继续使用，应由专业人员检查后确认。'};
  const day = chart.cells[s.dayPalaces[0]], hour = chart.cells[s.hourPalaces[0]];
  if (s.dayPalaces.length !== 1 || s.hourPalaces.length !== 1 || !relations[relationKey] || !doors[hour?.door])
    return {paused:'人、事位置未能唯一确定，暂不作象意解读。'};

  const [theme,lens,priority] = doors[hour.door];
  const star = day.star + (day.companion ? '同' + day.companion : '');
  const prompts = [
    '日干宫见' + star + '。' + starQuestions[day.star],
    '时干宫见' + hour.spirit + '。' + spiritQuestions[hour.spirit]
  ];
  const notes = [];
  if (hour.voidBranches.length) notes.push('时干宫的' + hour.voidBranches.join('、') + '支逢时旬空。这只描述对应地支，不能认定整件事落空。核对时留意哪些还只是意向。');
  if (hour.flags.includes('门迫')) notes.push(hour.door + '门克所在宫，称为门迫。即使有推进的途径，也要检查这种做法是否受条件限制。');
  if (chart.doorFuyin) notes.push('八门伏吟，门回本位。重复上次的做法前，先找出这次新增的条件。');
  if (chart.doorFanyin) notes.push('八门反吟，门临对宫。不妨预想安排改变后，哪项承诺需要重新确认。');
  const [first,cue] = priorityCue(chart,hour,relationKey,priority,evidence);
  const bridge = (relationKey === 'same' ? '日干和时干同在' : '时干在') +
    hour.name + '宫，临' + hour.door + '门。借“' + theme + '”提醒自己核对' + step.focus + '。' + cue;
  const subject = relationKey === 'same' ? '日干和时干同临' : '时干临';
  const lensText = subject + hour.door + '门，取“' + theme + '”的象意。' + lens + '。这次可重点核对' + step.focus + '。';
  return {
    day:position(day,s.dayIdentity,'日干'), hour:position(hour,s.hourIdentity,'时干'),
    relation:report.relation, meaning:relations[relationKey],
    theme, lens:lensText, bridge,
    prompts, notes, first, dayPalace:day.number, hourPalace:hour.number
  };
}

export function addLifeReading(report, relationKey) {
  const info = report.caseInfo;
  if (!info.life) return report;
  const {topicId,stepId,evidence} = info.life;
  const expected = lifeCase(topicId,stepId,info.subject,'',evidence,info.life);
  const topic = lifeTopics.find(t => t.id === topicId);
  const step = topic.steps.find(s => s.id === stepId);
  if (['asker','purpose','questions','category','success'].some(key => info[key] !== expected[key]) ||
      info.methodCase || info.questionCriteria || !evidence || !(info.situation === expected.situation || info.situation?.startsWith(expected.situation+'。')))
    throw new Error('生活场景与问题、进展或核对标准不一致，请重新选择。');

  const reading = interpret(report, relationKey, step);
  const boundary = '日干看自己，时干看所问的事。这里借传统象意整理思路，不能据此判断成败、读心或确定日期。';
  const fork = lifeChoices[stepId];
  const selected = info.life.condition || 'unknown';
  const plan = selected === 'unknown' ? step : fork[selected];
  const selfCheck = topicId === 'relation' && selected === 'no';
  const actions = [
    {id:'action',label:'核实进展',text:plan.action},
    {id:'message',label:selfCheck ? '先问自己' : '可以这样问',text:plan.message},
    {id:'fallback',label:'备选方案',text:plan.fallback || step.fallback}
  ];
  const checkpoint = selfCheck
    ? '对方表达的意愿有优先权。现在可以给自己留出时间，先调整自己能决定的安排。'
    : checkpoints[step.id];
  const evidenceNote = selfCheck
    ? '把已经明确的边界和自己的猜测分开。'
    : topicId==='relation' && evidence==='verbal'
      ? '口头表达也有分量。尊重对方已经说出的边界，不要求对方反复证明。'
      : evidenceActions[evidence];
  // Defer to explicit limits before showing alternate paths. Seal the paths,
  // so later changes to the library cannot silently rewrite an old reading.
  const omitAlternatives = selfCheck || (stepId === 'repair' && selected === 'yes');
  const decision = {
    question:fork.question, answer:selected === 'unknown' ? '尚未确认' : plan.label,
    revisit:fork.revisit, review:structuredClone(lifeOutcomes[stepId]),
    alternatives: omitAlternatives ? [] : ['yes','no'].filter(k=>k!==selected)
      .map(k=>({condition:fork[k].label,action:fork[k].action}))
  };
  const life = {checkpoint, evidenceNote, version:'GY-QM-LIFE-1.1', title:topic.title, stage:step.stage, focus:step.focus,
    reading, actions, boundary, decision};
  const q = report.questions[0];
  // Reuse the sealed answer contract for exports and downstream readers.
  q.plainAnswer = {...q.plainAnswer, version:life.version, answer:plan.action+' '+(reading.paused || reading.bridge),
    explanation:reading.paused ? boundary : reading.meaning,
    missing:[boundary], nextSteps:[evidenceNote,...actions.map(a => a.label + '：' + a.text),decision.revisit]};
  q.answer = q.plainAnswer.answer;
  q.missing = '按现实记录核对：' + step.success + '。';
  return {...report,reportVersion:'GY-QM-REPORT-0.3.1',life};
}

export function lifeLines(report) {
  if (!report.life) return [];
  const {title, stage, focus, reading:r, actions, boundary, version} = report.life;
  const c = report.caseInfo,d = report.life.decision;
  return ['## 生活解读 · ' + title,version,c.subject + ' · ' + stage,
    ...(c.life?.originalQuestion ? ['原问题 · '+c.life.originalQuestion] : []),c.questions,
    ...(d ? [d.question+' '+d.answer,...d.alternatives.map(x=>'换一种情况 · '+x.condition+'，'+x.action),d.revisit] : []),
    ...(r.bridge ? [r.bridge] : []),
    '核对重点：' + focus, report.life.checkpoint,report.life.evidenceNote,boundary,
    ...(r.paused ? [r.paused] : [r.day,r.hour,r.relation,r.meaning,r.lens,...r.prompts,...r.notes]),
    ...actions.map(a => (a.id === r.first ? '优先关注 · ' : '') + a.label + '：' + a.text),
    ...(d?.review ? [d.review.question,d.review.labels.join(' / ')] : []),
    '到 ' + c.deadline + ' 回看：' + c.success + '。截止日由你设定，并非应期。',''];
}
