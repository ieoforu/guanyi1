import { careerFlightFacts } from './ziweiFeixingCareerFacts.js';
import { reviewZiweiCandidateMutagens } from './ziweiCandidateMutagens.js';
import { readPatternFrame } from './ziweiPatternReading.js';
import { starLabel, roomLabel, combinationNotes, transformationNotes, patternNotes } from './ziweiPrivateEvidence.js';
import { palaceTitle, periodReading } from './ziweiPlainReading.js';
import { reviewZiweiBoardLayer } from './ziweiBoardLayer.js';

const scopes = { palace: '本命单宫', natal: '本命格局', decadal: '大限', yearly: '流年' };
const examples = { general: '一般职场', independent: '自营与接单', personal: '生活与退休' };
// The branch, not its changing palace name, determines whether a reference is allowed.
function mainPlacement(p, byBranch) {
  if (p.majorStars.length) return '实坐 ' + p.majorStars.map(starLabel).join('、') + '，不借星';
  const opposite = byBranch.get((p.branchIndex + 6) % 12);
  return '无主星，仅借看对宫' + opposite.branch + '的' + opposite.majorStars.map(starLabel).join('、');
}

// Name both ends in the same layer. A bare natal label can otherwise be
// mistaken for the current year when the model follows an opposite branch.
function oppositeRoles(p, byBranch, layers) {
  const opposite = byBranch.get((p.branchIndex + 6) % 12);
  const roles = layers.map(l => l.label + palaceTitle(l.palaceNames[opposite.index])).reverse();
  return '对宫' + opposite.branch + '为' + [...roles, '本命' + palaceTitle(opposite.name)].join('／');
}

function natalRow(p, byBranch) {
  const side = (offset) => byBranch.get((p.branchIndex + offset) % 12);
  const fields = [
    roomLabel(p) + (p.isBody ? '〔身宫〕' : ''),
    mainPlacement(p, byBranch),
    p.supportStars.length && '辅星 ' + p.supportStars.map(starLabel).join('、'),
    p.adjectiveStars?.length && '杂曜 ' + p.adjectiveStars.map(starLabel).join('、'),
    '三合 ' + roomLabel(side(4)) + '、' + roomLabel(side(8)),
    '对宫 ' + roomLabel(side(6)),
  ];
  return fields.filter(Boolean).join(' · ');
}

// Explicit whitelist. Never serialize the candidate, location, profile or birth form.
export function chartSummary(candidate, query, tab, date, work = 'general', selected) {
  const natal = reviewZiweiCandidateMutagens(candidate);
  if (!Object.hasOwn(scopes, tab) || natal.status !== 'ready') return null;
  const { chart } = candidate;
  const byBranch = new Map(chart.palaces.map((p) => [p.branchIndex, p]));
  const focus = tab === 'palace' ? byBranch.get(selected?.branchIndex) : chart.palaces.find((p) => p.name === '命宫');
  if (!focus) return null;
  const frame = readPatternFrame(chart, focus.branchIndex);
  if (frame.status !== 'ready') return null;

  const layers = [];
  if (tab === 'decadal' || tab === 'yearly') {
    const periods = query?.periods;
    const age = periods?.age?.nominalAge;
    if (!Number.isInteger(age) || age < 18 || !Object.hasOwn(examples, work)) return null;
    for (const scope of tab === 'yearly' ? ['decadal', 'yearly'] : ['decadal']) {
      const layer = reviewZiweiBoardLayer(scope, periods);
      const period = periods[scope];
      if (layer.status !== 'ready' || layer.label === '童限') return null;
      if (reviewZiweiCandidateMutagens(candidate, period).status !== 'ready') return null;
      const reading = periodReading(candidate, periods, scope, work);
      if (!reading?.decade || reading.patternFrame.status !== 'ready' || reading.events.length !== 4) return null;
      layers.push({ ...layer, reading, visitors: period.stars });
    }
  }

  let title = tab === 'palace' ? '本命 · ' + palaceTitle(focus.name) : '本命格局';
  const context = [];
  if (layers.length) {
    const decade = layers[0].reading;
    title = '大限 · ' + decade.decade.years;
    context.push(title + ' · ' + decade.name);
    if (tab === 'yearly') {
      title = date.slice(0, 4) + ' 年流年 · ' + layers[1].reading.name;
      // A different day in the same annual chart must not invalidate a paid cache entry.
      context.push('公历查询年 ' + date.slice(0, 4) + ' · 所选流年 ' + layers[1].reading.name);
    }
    context.push('举例偏好（不代表实际职业） ' + examples[work]);
  } else {
    context.push('解读中心 ' + roomLabel(focus));
  }

  // The first line selects a fixed server-side guide. The focus is part of the
  // saved facts and cache key even when the user writes their own question.
  const lines = [
    '十二宫 · ' + scopes[tab],
    ...context,
    '【本命盘面】',
    ...(chart.brightnessTable === 'extended'
      ? ['本命亮度采用观易补表。“闲”指闲地。辅煞和杂曜的亮度只作参考，不能单独判吉凶或成格。']
      : []),
    ...chart.palaces.map((p) => natalRow(p, byBranch)),
  ];
  if (layers.length) {
    lines.push('【同一地支的宫位与运限星曜】');
    for (const p of chart.palaces) {
      const roles = layers.map((l) => l.label + palaceTitle(l.palaceNames[p.index])).reverse();
      const moving = layers.flatMap((l) => {
        const names = l.visitors?.[p.index]?.map(starLabel) || [];
        return names.length ? [l.label + '星 ' + names.join('、')] : [];
      });
      lines.push([p.branch, ...roles, '本命' + palaceTitle(p.name), mainPlacement(p, byBranch), oppositeRoles(p, byBranch, layers), ...moving].join(' · '));
    }
  }
  const { changes, notes: timing } = transformationNotes(chart.palaces, layers, natal.rows);
  lines.push('【四化按原星归位】', ...changes);

  const notes = [
    ...combinationNotes(chart, focus),
    ...patternNotes('本命' + palaceTitle(focus.name), frame),
    ...timing,
  ];
  for (const { label, reading } of layers) {
    notes.push(...patternNotes(label, reading.patternFrame));
    for (const story of reading.stories) notes.push(label + '参考情景 · ' + story.summary);
  }
  if (notes.length) lines.push('【本地规则参考，非盘面事实或实际经历】', ...notes);
  const base = lines.join('\n');
  const career = careerFlightFacts(candidate);
  const facts = career ? base + '\n' + career : base;
  // Keep supplementary material from displacing the submitted chart.
  return { title, facts: new TextEncoder().encode(facts).length <= 18000 ? facts : base };
}
