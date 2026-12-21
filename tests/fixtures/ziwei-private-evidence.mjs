// Synthetic profiles from the local reading audit. No network access or visitor data.
import { birthDefaults } from '../../src/ziweiHistory.js';
import { buildProfessionalChart, professionalPeriods } from '../../src/ziweiProfessionalChart.js';
import { chartSummary } from '../../src/ziweiPrivateFacts.js';

export const scenarios = [
  ['1977-02-02', '10:00', '女', '命宫', '我常常先答应帮忙，后来又想划清界限。命宫的两颗主星怎样一起看？三方四正有哪些支持和限制？'],
  ['1979-06-12', '02:00', '女', '命宫', '命宫没有主星，借来的两颗星能和本宫辅星一起算同宫吗？这对理解我的表达方式有什么影响？'],
  ['1975-10-19', '18:00', '女', '本命', '我想在团队里推动一次改组。命宫的两颗主星、两侧的帮助和三合的变化倾向，哪些能互相支持，哪些要打折？'],
  ['1985-01-21', '14:00', '男', '财帛', '跨城接项目，机会增加就意味着能留下更多钱吗？财帛宫本宫和两侧要怎么合起来看？'],
  ['1986-11-23', '04:00', '男', 2027, '天同在这张盘上三层都发生变化，分别落在哪个宫？我该如何理解今年多出来的责任？'],
  ['1998-05-08', '16:00', '男', 2028, '贪狼和太阴今年看起来又回到了最初的状态。分别把这两颗星的三层变化串起来看，中间那一步还有影响吗？'],
  ['1983-09-11', '22:00', '男', 2025, '今年寅宫的天机和太阴要一起看吗？做一个需要长期投入的新项目时，怎样分辨机会和负担？'],
];

export function sample([date, time, gender, target, question]) {
  const form = { ...birthDefaults(), date, time, gender, longitude: 116.4074, province: 110000, city: 110101 };
  const candidate = buildProfessionalChart(form).candidates[0];
  const selected = candidate.chart.palaces.find(p => p.name === target);
  const tab = typeof target === 'number' ? 'yearly' : target === '本命' ? 'natal' : 'palace';
  const day = tab === 'yearly' ? target + '-07-01' : '';
  const query = day ? { periods: professionalPeriods(candidate, day) } : {};
  return { ...chartSummary(candidate, query, tab, day, 'general', selected), question };
}
