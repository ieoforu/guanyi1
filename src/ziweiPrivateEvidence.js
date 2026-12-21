// Read-only editorial context. The chart, not the interpretation, owns every placement.
import { expression } from './data/ziweiStarConditions.js';
import { transition, mixedThemes } from './data/ziweiEventReadings.js';
import { pairedReading } from './ziweiReadingLens.js';
import { combinedConditions, trineConditions } from './ziweiStarSynthesis.js';
import { palaceTitle } from './ziweiPlainReading.js';

export const starLabel = (s) => s.name + (s.brightness ? '（' + s.brightness + '）' : '');
export const roomLabel = (p) => palaceTitle(p.name) + '（' + p.branch + '）';

export function combinationNotes(chart, focus) {
  const lines = [];
  const opposite = chart.palaces.find((p) => p.branchIndex === (focus.branchIndex + 6) % 12);
  const borrowed = !focus.majorStars.length;
  const source = borrowed ? opposite : focus;
  const stars = source.majorStars;
  const origin = '本命' + roomLabel(source);
  if (borrowed) {
    lines.push('本命' + roomLabel(focus) + '无主星。仅借看对宫' + origin + '，不可与本宫辅星拼成同宫组合。');
  }
  const pair = pairedReading(stars);
  if (pair) lines.push(origin + '实坐 ' + stars.map(starLabel).join('、') + '。' + pair);
  for (const s of stars) {
    const meaning = expression(s);
    if (meaning) lines.push(origin + ' ' + starLabel(s) + '，' + meaning + '。');
  }
  // Never call co-location rules on an empty palace filled with its opposite's stars.
  for (const p of [focus, opposite]) {
    for (const text of combinedConditions(p)) lines.push('本命' + roomLabel(p) + '同宫参考 · ' + text);
  }
  const trine = trineConditions(chart, focus);
  if (trine) lines.push('本命' + roomLabel(focus) + '三方四正 · ' + trine);
  return lines;
}

export function patternNotes(label, frame) {
  const lines = [];
  for (const m of frame.matches) {
    const limits = m.limits.length ? '制约为' + m.limits.join('。') + '。' : '';
    lines.push(label + ' · ' + m.title + '（' + m.status + '） ' + m.scope + '。' +
      m.facts.join('，') + '。' + limits + m.application + m.counter);
  }
  if (frame.linked) {
    lines.push(label + ' · 禄存天马同宫与羊陀夹宫同时出现。把变动的可得资源和推进阻力放在同一件事看，不重复计作吉凶。');
  }
  // Report only a narrowly missed multi-star configuration, not every absent pattern.
  for (const m of frame.unmet) {
    if (m.facts.length >= 3 && m.missing.length === 1) {
      lines.push(label + ' · ' + m.title + '未成。要求' + m.scope + '，' + m.missing[0] + '。');
    }
  }
  return lines;
}

function simultaneous(label, role, branch, events) {
  if (events.length < 2 || !events.some(e => e.kind === '忌')) return '';
  return '异星同层 · ' + label + palaceTitle(role) + '（' + branch + '） ' +
    events.map(e => e.star + '化' + e.kind).join('与') + '并见，不分先后。' + mixedThemes[role];
}

export function transformationNotes(palaces, layers, natalEvents) {
  const notes = [];
  const changes = [];
  for (const p of palaces) {
    const roles = ['本命' + palaceTitle(p.name), ...layers.map(l => l.label + palaceTitle(l.palaceNames[p.index]))];
    const placement = roles.join('／');
    for (const star of [...p.majorStars, ...p.supportStars]) {
      const chain = star.mutagen ? [{ layer: '生年', kind: star.mutagen }] : [];
      for (const { label, reading } of layers) {
        const event = reading.events.find((e) => e.branch === p.branch && e.star === star.name);
        if (event) chain.push({ layer: label, kind: event.kind });
      }
      if (!chain.length) continue;
      const name = star.name + '（' + p.branch + '）';
      changes.push(name + ' ' + chain.map(c => c.layer + '化' + c.kind).join(' → ') + ' · ' + placement);
      if (chain.length < 2) continue;
      const links = chain.slice(1).map((next, i) => {
        const prior = chain[i];
        return prior.layer + prior.kind + '到' + next.layer + next.kind + '，' + transition[prior.kind + next.kind];
      });
      notes.push('同星跨层 · ' + name + ' ' + links.join('。') + '。');
    }
    // A same-layer conjunction is simultaneous, never another step in a star's chain.
    const natal = simultaneous('本命', p.name, p.branch, natalEvents.filter(e => e.branch === p.branch));
    if (natal) notes.push(natal);
    for (const { label, reading, palaceNames } of layers) {
      const sameRoom = reading.events.filter(e => e.branch === p.branch);
      const text = simultaneous(label, palaceNames[p.index], p.branch, sameRoom);
      if (text) notes.push(text);
    }
  }
  return { changes, notes };
}
