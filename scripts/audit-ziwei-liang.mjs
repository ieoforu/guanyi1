// Offline inventory only. Source locators and software checks do not certify the books.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {buildFeixingGraph, FEIXING_REFERENCE_TABLE} from '../src/ziweiFeixing.js';
import {validateFeixingReference} from '../src/ziweiFeixingReference.js';
import {FEIXING_CAREER_RULES} from '../src/ziweiFeixingCareer.js';
import {FEIXING_CAREER_LU_RULES} from '../src/ziweiFeixingCareerLu.js';
import {FEIXING_CAREER_KE_JI_RULES} from '../src/ziweiFeixingCareerKeJi.js';
import {FEIXING_HOME_RULES} from '../src/ziweiFeixingHome.js';
import {FEIXING_STUDY_RULES} from '../src/ziweiFeixingStudy.js';
import {FEIXING_MIGRATION_RULES} from '../src/ziweiFeixingMigration.js';
import {FEIXING_ROLE_PROFILES} from '../src/ziweiFeixingProfiles.js';
import {buildProfessionalChart, professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {careerFlightFacts} from '../src/ziweiFeixingCareerFacts.js';
import {buildTopicReading} from '../src/ziweiTopicReading.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const list = (dir, regex) => readdirSync(new URL(dir, root)).filter(name => regex.test(name))
  .sort().map(name => dir + '/' + name);

function matrixRows(name) {
  const rows = [];
  const ids = new Set();
  let width = 0;
  for (const line of read('docs/ziwei-liang/' + name + '.md').split('\n')) {
    if (!line.startsWith('|')) {
      width = 0;
      continue;
    }
    const cells = line.slice(1, -1).split('|').map(cell => cell.trim());
    if (cells[0] === 'ID') {
      width = cells.length;
      continue;
    }
    if (!width || cells[0] === '---') continue;
    assert.equal(cells.length, width, line);
    assert.ok(cells.every(Boolean), line);
    const id = cells[0];
    assert.match(id, /^[A-Z][0-9]{2}$/);
    assert.ok(!ids.has(id), 'duplicate ' + id);
    ids.add(id);
    rows.push(cells);
  }
  assert.ok(rows.length, name);
  return rows;
}

const sources = matrixRows('sources').map(([id, citation, locator, next]) => ({
  id, citation, locator, next, url: citation.match(/\]\((https:\/\/[^)]+)\)/)?.[1] ?? null
}));
const sourceIds = new Set(sources.map(source => source.id));
const byUrl = new Map(sources.filter(s => s.url).map(s => [s.url, s.id]));
const sourcesOnDisk = list('src', /^ziweiFeixing.*\.js$/);
const panels = list('src/components', /^ZiweiFeixing.*\.tsx$/);
const tests = list('tests', /^ziwei-feixing.*\.test\.mjs$/);

function resolvePath(value, isTest) {
  if (value === '—') return null;
  let file = value;
  if (!value.includes('/')) {
    if (isTest) file = 'tests/ziwei-feixing' + (value === 'base' ? '' : '-' + value) + '.test.mjs';
    else file = 'src/ziweiFeixing' + (value === 'Base' ? '' : value) + '.js';
  }
  assert.ok(statSync(new URL(file, root)).isFile(), file);
  return file;
}

const rules = matrixRows('rules').map(([id, title, refs, implementation, requires, limits, code, cases]) => {
  const sourceRefs = refs.split(',');
  for (const ref of sourceRefs) assert.ok(sourceIds.has(ref), id + ' missing source ' + ref);
  assert.ok(['已实现', '部分实现', '未实现', '存在错误'].includes(implementation), id);
  const module = resolvePath(code, false);
  const testFiles = cases.split(',').map(name => resolvePath(name, true)).filter(Boolean);
  if (implementation !== '未实现') assert.ok(module && testFiles.length, id);
  return {id, title, sourceRefs, implementation, requires, limits, module, testFiles};
});
for (const file of sourcesOnDisk) assert.ok(rules.some(rule => rule.module === file), file);
for (const file of tests) assert.ok(rules.some(rule => rule.testFiles.includes(file)), file);
const reportText = read('docs/ziwei-liang/audit.md');
for (const file of panels) {
  const name = file.slice('src/components/ZiweiFeixing'.length, -'.tsx'.length);
  assert.match(reportText, new RegExp('\\b' + name + '\\b'), file);
}
const urls = new Set();
for (const file of [...sourcesOnDisk, 'src/ziweiTalentSynthesis.js']) {
  for (const url of read(file).match(/https?:\/\/[^'"\s)]+/g) ?? []) {
    assert.ok(byUrl.has(url), 'unlisted source ' + url);
    urls.add(url);
  }
}
for (const source of sources) {
  if (/^[WTZS]/.test(source.id) && source.id !== 'Z00') assert.ok(urls.has(source.url), source.id);
}

// Only enumerate exported entries. In particular, do not fill absent migration rows.
const groups = [
  ['C01', FEIXING_CAREER_RULES],
  ['C02', Object.values(FEIXING_HOME_RULES).flat()],
  ['C03', FEIXING_CAREER_LU_RULES],
  ['C04', Object.values(FEIXING_CAREER_KE_JI_RULES).flat()],
  ['C05', Object.values(FEIXING_STUDY_RULES).flat()],
  ['C06', Object.values(FEIXING_MIGRATION_RULES).flat()]
];
const landings = [];
const keys = new Set();
for (const [parent, entries] of groups) {
  const rule = rules.find(r => r.id === parent);
  for (const entry of entries) {
    const {id, from, kind, to, locator, source, relevance} = entry;
    const key = [from, kind, to].join('/');
    assert.ok(id && from && to && locator && ['禄', '权', '科', '忌'].includes(kind), key);
    assert.ok(!keys.has(key), key);
    keys.add(key);
    const sourceId = byUrl.get(source.url);
    assert.ok(rule.sourceRefs.includes(sourceId), id);
    const angle = entry.reading ?? entry.angle ?? null;
    const conflict = entry.issue || entry.reason || null;
    if (entry.status === 'held' || entry.status === 'pending') assert.ok(!angle && conflict, id);
    else assert.ok(angle, id);
    landings.push({id, parent, sourceId, locator, from, kind, to, angle, conflict,
      originalStatus: entry.status ?? null, relevance: relevance ?? null, testFiles: rule.testFiles});
  }
}
assert.equal(new Set(landings.map(row => row.id)).size, landings.length);
const profiles = FEIXING_ROLE_PROFILES.map(({id, body, uses, bridges, optional, source}) => {
  const sourceId = byUrl.get(source.url);
  assert.ok(sourceId && source.locator, id);
  return {id, body, uses, bridges: bridges ?? [], optional, sourceId, locator: source.locator};
});

const sample = (date, time, transformationTable) => buildProfessionalChart({
  date, time, gender: '男', calculationBasis: 'standard-beijing',
  recordBasis: 'standard-beijing', dayBoundary: 'midnight', transformationTable
}).candidates[0];
const candidate = sample('1990-06-15', '12:00', 'software');
const graph = buildFeixingGraph(candidate);
const reference = validateFeixingReference(graph);
assert.equal(reference.status, 'ready');
assert.equal(reference.natal.status, 'ready');
const alternate = buildFeixingGraph(sample('1990-06-15', '12:00', 'transcription'));
assert.deepEqual(alternate.edges, graph.edges);
const query = {date: '2027-07-01', timeIndex: 0};
const periods = professionalPeriods(candidate, query.date, query.timeIndex);
const report = buildTopicReading(candidate, 'career', periods, query);
const layers = analyzeZiweiLayers(candidate, 'career', periods, query);
const result = synthesizeZiweiTopic(report, layers);
const feixing = e => e.id.startsWith('feixing:');
const raw = report.sourceReview.evidence.filter(feixing);
const merged = result.evidence.filter(feixing);
const ids = new Set(result.evidence.map(e => e.id));
assert.equal(ids.size, result.evidence.length);
assert.deepEqual(new Set(raw.map(e => e.id)), new Set(merged.map(e => e.id)));
for (const finding of result.findings) {
  assert.ok(!finding.referenceBindingIssues?.length, finding.id);
  for (const ref of finding.refs) assert.ok(ids.has(ref), ref);
}

// Report the baseline limitations without asserting that future releases must keep them.
function inspectPay(date, time) {
  const board = sample(date, time, 'transcription');
  const paths = buildFeixingGraph(board).edges.filter(e =>
    (e.from === '官禄' && e.to === '财帛') || (e.from === '财帛' && e.to === '官禄'));
  return {date, time, paths: paths.map(e => [e.from, e.star, e.kind, e.to]),
    excerpt: careerFlightFacts(board).split('\n').filter(line => line.includes('报酬'))};
}
const checks = {modules: sourcesOnDisk.length, panels: panels.length, testFiles: tests.length,
  urls: urls.size, rules: rules.length, landings: landings.length, profiles: profiles.length,
  conflicts: landings.filter(item => item.conflict).map(item => item.id),
  stemCount: Object.keys(FEIXING_REFERENCE_TABLE).length, edges: graph.edges.length,
  birth: reference.natal.rows.length, rawReferences: raw.length, mergedReferences: merged.length,
  observations: [inspectPay('1989-06-07', '14:00'), inspectPay('1989-06-19', '08:00')]};
const inventory = {schemaVersion: 1, checks, sources, rules, landings, profiles, modules: sourcesOnDisk, panels, tests};
console.log(JSON.stringify(process.argv.includes('--json') ? inventory : checks, null, 2));
