import { natalReading, periodReading } from './ziweiPlainReading.js';

// Explicit whitelist. Never serialize the candidate, location, profile or birth form.
export function chartSummary(candidate, query, tab, date, work, selected) {
  const chart = candidate.chart;
  const label = (s) =>
    s.name + (s.brightness ? '（' + s.brightness + '）' : '') + (s.mutagen ? '化' + s.mutagen : '');
  const lines = chart.palaces.map(
    (p) =>
      p.name +
      (p.name.endsWith('宫') ? '' : '宫') +
      '·' +
      p.branch +
      '　' +
      (p.majorStars.map(label).join('、') || '无主星') +
      '　' +
      p.supportStars.map(label).join('、'),
  );
  const n = natalReading(chart);
  let title =
    tab === 'palace' && selected
      ? '本命 · ' + selected.name + (selected.name.endsWith('宫') ? '' : '宫')
      : '本命格局';
  lines.push(
    '本命参考',
    n.portrait,
    n.together,
    n.path,
    ...n.patterns.map((m) => m.title + '，' + m.facts + '。' + m.condition),
  );
  if (['yearly', 'decadal'].includes(tab)) {
    const r = query?.periods && periodReading(candidate, query.periods, tab, work);
    if (!r || r.early) return null;
    title = tab === 'yearly' ? date.slice(0, 4) + ' 年流年 · ' + r.name : '大限 · ' + r.decade.years;
    lines.push(
      title,
      r.headline,
      r.source,
      r.example,
      ...r.events.map((e) => e.star + '化' + e.kind + '，' + e.placement + '。' + e.reason),
      ...r.stories.map((s) => s.summary),
    );
  }
  return { title, facts: '十二宫\n' + lines.filter(Boolean).join('\n') };
}
