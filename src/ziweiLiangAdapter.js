import {buildProfessionalChart, normalizeProfessionalChart} from './ziweiProfessionalChart.js';
import {calculateZiweiNatal} from './ziweiCalculationScope.js';
import {reviewZiweiCandidateMutagens} from './ziweiCandidateMutagens.js';
import {buildFeixingGraph} from './ziweiFeixing.js';
import {validateFeixingReference} from './ziweiFeixingReference.js';
import {ZIWEI_REPRODUCTION_TRANSFORMATIONS, ZIWEI_SOFTWARE_TRANSFORMATIONS} from './data/ziweiTransformations.js';

export const LIANG_REFERENCE = Object.freeze({
  version:'GY-FX-2', table:'Z01-1', placement:'iztro 2.6.5', status:'reference',
  boundary:'安星、历法与时间校正沿用当前候选。另按张世贤教学表计算，原著安法待核。',
});
const tables = {软件表:ZIWEI_SOFTWARE_TRANSFORMATIONS, 转录表:ZIWEI_REPRODUCTION_TRANSFORMATIONS};
const held = reason => ({status:'held',reason,profile:LIANG_REFERENCE,facts:[]});

function matchTable(actual) {
  return Object.keys(tables).find(label => Object.entries(tables[label]).every(([stem,stars]) =>
    Array.isArray(actual?.[stem]) && actual[stem].length === 4 && stars.every((s,i) => actual[stem][i] === s)));
}

function samePlacement(p, original) {
  return original && ['branchIndex','branch','name','isBody','heavenlyStem'].every(k => p[k] === original[k]) &&
    ['majorStars','supportStars'].every(group => p[group].length === original[group].length &&
      original[group].every((star,i) => ['name','scope','type','branch','branchIndex','palace','mutagen']
        .every(k => star[k] === p[group][i]?.[k])));
}

// This result includes local identifiers. Only the explicit facts whitelist may cross the network.
export function adaptLiangCandidate(candidate) {
  if (!candidate?.id || !Array.isArray(candidate.chart?.palaces) ||
      Array.from(candidate.chart.palaces).some(p=>!p)) return held('待选择完整候选。');
  const {options,chart,time} = candidate;
  const config = options?.config;
  const table = matchTable(config?.mutagens);
  if (!table) return held('四化表缺项或版本不明。');
  const natal = reviewZiweiCandidateMutagens(candidate);
  if (natal.status !== 'ready') return held(natal.reason);
  let original;
  try {
    original = normalizeProfessionalChart(calculateZiweiNatal(options), 'iztro');
  } catch {
    return held('无法按所选口径复算本命。');
  }
  if (original.fiveElementsClass !== chart.fiveElementsClass || original.life !== chart.life ||
      original.body !== chart.body || original.rawDates.chineseDate.yearly[0] !== chart.rawDates.chineseDate.yearly[0] ||
      chart.palaces.some(p => !samePlacement(p, original.palaces.find(q=>q.index===p.index)))) {
    return held('命身、局数、宫干或星曜原位与复算不符，暂停引用。');
  }
  const graph = buildFeixingGraph(candidate);
  const ref = validateFeixingReference(graph);
  if (ref.status !== 'ready') return held(ref.reason);
  if (ref.natal.status !== 'ready') return held(ref.natal.reason);
  const {algorithm,dayDivide,yearDivide,horoscopeDivide,ageDivide} = config;
  const basis = {algorithm,dayDivide,yearDivide,horoscopeDivide,ageDivide,fixLeap:options.fixLeap,
    gender:options.gender,calculation:time?.calculationBasis,offset:time?.recordOffsetMinutes,
    record:[candidate.recordRangeStart,candidate.recordRangeEnd],instant:time?.instant,adopted:time?.calculationTime};
  const profile = LIANG_REFERENCE;
  const key = JSON.stringify([candidate.id,basis,table,profile.version,profile.table]);
  const facts = [...ref.edges,...ref.natal.rows].map(edge => {
    const layer = edge.fromBranchIndex === null ? '生年' : '本命宫干';
    return {...edge,layer,source:'Z01',key:[key,layer,edge.id].join('/')};
  });
  return {status:'ready',key,profile,basis,table,graph,facts,yearStem:graph.yearStem,
    decisions:[
      {state:'借用',value:basis,source:profile.placement,reason:profile.boundary},
      {state:'教学表',value:profile.table,source:graph.sources[0],reason:'生年和本命宫干分开计算。'},
      {state:'待核',value:null,source:'L01 / L02',reason:'原著正文及命例尚未校勘。'},
    ]};
}

export function buildLiangReference(input) {
  const packet = buildProfessionalChart(input);
  const candidates = packet.candidates.map(adaptLiangCandidate);
  return {profile:LIANG_REFERENCE,status:packet.status,reason:packet.reason,candidates,
    issues:candidates.filter(c=>c.status==='held').map(c=>c.reason)};
}
