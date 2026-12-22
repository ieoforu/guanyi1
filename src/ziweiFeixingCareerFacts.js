import {buildFeixingGraph} from './ziweiFeixing.js';
import {validateFeixingReference} from './ziweiFeixingReference.js';
import {FEIXING_CAREER_RULES} from './ziweiFeixingCareer.js';

export const careerFactsHeading = '【梁氏飞星参考 · 张世贤教学表 v1 · 本命宫干】';

const palaceLabel = name => name === '命宫' ? name : name + '宫';
const connection = e => (e.from === '官禄' && e.to === '财帛') || (e.from === '财帛' && e.to === '官禄');

function describe(edge) {
  return palaceLabel(edge.from) + '（' + edge.fromBranch + '）' + edge.stem + '干 → ' +
    edge.star + '化' + edge.kind + ' → ' + palaceLabel(edge.to) + '（' + edge.toBranch + '）' +
    (edge.self ? '，本宫自化' : '');
}

// The two question types are product choices. The underlying table and all
// destinations come from the reviewed reference graph for this candidate.
export function careerFlightFacts(candidate) {
  const graph = buildFeixingGraph(candidate);
  const reference = validateFeixingReference(graph);
  if (reference.status !== 'ready') return '';
  const edges = reference.edges;
  const power = edges.find(e => e.from === '官禄' && e.kind === '权');
  const rule = FEIXING_CAREER_RULES.find(r => r.to === power.to);
  const lines = [careerFactsHeading];
  const rows = new Map();
  function add(topic, edge) {
    const row = rows.get(edge.id) || {topics: [], text: describe(edge)};
    row.topics.push(topic);
    rows.set(edge.id, row);
  }
  add('职责', power);
  // Prefer a direct outgoing relation to pay. If absent, look for the
  // reverse direction. Never turn an indirect path into a direct one.
  const pay = edges.find(e => connection(e) && e.from === '官禄') || edges.find(connection);
  if (pay) add('报酬', pay);
  for (const {topics,text} of rows.values()) lines.push(topics.join('+') + '｜' + text);
  if (!pay) lines.push('报酬｜此盘官禄与财帛之间未见直接宫干飞化。');
  if (rule.status === 'held') {
    lines.push('职责｜课件对该落宫的文字有分歧，只引用位置。');
  } else {
    lines.push('职责｜课件释义：' + rule.reading);
  }
  if (edges.filter(connection).length > 1) lines.push('报酬｜官禄与财帛另有直接飞化，本轮仅列一条。');

  // A changed table can create a connection as well as remove one.
  for (const diff of graph.differences.filter(d => ['官禄','财帛'].includes(d.palace))) {
    const original = edges.find(e => e.from === diff.palace && e.kind === diff.kind);
    const target = candidate.chart.palaces.find(p => [...p.majorStars,...p.supportStars].some(s => s.name === diff.current));
    if (!target) continue;
    const inReference = connection(original);
    const inChart = connection({...original,to:target.name});
    if (inReference || inChart) {
      const comparison = inReference === inChart ? '两表均直接连通官财' :
        inReference ? '仅教学表此项直接连通官财' : '仅当前排盘表此项直接连通官财';
      lines.push('报酬｜' + palaceLabel(diff.palace) + diff.stem + '干化' + diff.kind + '对照：教学表取' +
        diff.reference + '在' + palaceLabel(original.to) + '（' + original.toBranch + '），当前排盘表取' +
        diff.current + '在' + palaceLabel(target.name) + '（' + target.branch + '）。' + comparison + '。');
    }
  }
  return lines.join('\n');
}
