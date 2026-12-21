import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {compareZiweiCandidates, compareZiweiCandidatesAsync} from '../src/ziweiDynamics.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {compareZiweiTimeBases} from '../src/ziweiTimeBasisComparison.js';

// Reuse the historical inputs, but keep separate, complete default-table snapshots.
const fixture = name => JSON.parse(readFileSync(new URL('./fixtures/ziwei-'+name+'.json',import.meta.url)));
const expected = fixture('extended-1.220.0');
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fast = {yieldControl:()=>Promise.resolve()};

for (const [kind,file] of [['candidate','candidate-comparison'],['synthesis','synthesis-comparison']]) {
  const {syntheticBase,records} = fixture(file+'-1.217.1');
  assert.equal(records.length, expected[kind].length);
  for (const [i,{spec}] of records.entries()) {
    test('默认补表完整对照 '+kind+' '+(i+1), async () => {
      const packet = buildProfessionalChart({...syntheticBase,...spec.extra});
      assert.equal(packet.candidates[0].chart.brightnessTable,'extended');
      if (spec.missingDecades) delete packet.candidates[1].decades;
      const args = [packet,spec.topic,spec.date,spec.hour];
      if (kind === 'candidate') {
        const options = {includeShortPeriods:spec.short};
        const result = await compareZiweiCandidatesAsync(...args,{...fast,...options});
        assert.equal(result.status,'ready');
        assert.equal(hash(result.comparison),expected[kind][i]);
        assert.equal(hash(compareZiweiCandidates(...args,options)),expected[kind][i]);
      } else {
        packet.candidates.forEach((c,j)=>c.comparisonLabel='合成候选'+(j+1));
        assert.equal(hash(await compareZiweiSynthesis(...args,fast)),expected[kind][i]);
      }
    });
  }
}
for (const {name,input,candidates} of fixture('time-bases-1.158')) {
  test('默认补表时间基准完整对照 '+name, async () => {
    const result = await compareZiweiTimeBases(input,fast);
    assert.equal(result.packet.candidates.length,candidates);
    assert.equal(hash(result),expected.time[name]);
  });
}
