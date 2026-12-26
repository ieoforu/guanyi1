import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen} from '../src/qimen.js';
import {reviewQimenInputTime} from '../src/qimenInputTimeReview.js';

// Input clocks are Beijing wall time. Use UTC arithmetic on both values to
// avoid the machine's own DST changes. The anchor is the start of a 甲子日
// and 甲子时 under the 23:00 day boundary. This independently checks the
// resulting cycles, but the term timestamps come from the same calendar.
const full=process.env.GUANYI_QIMEN_FULL_TERMS==='1';
const first=full?1901:2026,last=full?2099:2026;
const anchor=Date.parse('2000-01-06T23:00:00Z');
const at=clock=>Date.parse(clock+'Z');
const cycle=n=>'甲乙丙丁戊己庚辛壬癸'[(n%10+10)%10]+'子丑寅卯辰巳午未申酉戌亥'[(n%12+12)%12];

function read(clock) {
  const chart=castQimen(clock);
  const doubleHours=Math.floor((at(clock)-anchor)/7200000);
  assert.equal(chart.dayGz,cycle(Math.floor(doubleHours/12)),clock);
  assert.equal(chart.hourGz,cycle(doubleHours),clock);
  return chart;
}

test(`北京时间 ${first}—${last} 交节前一秒、当秒和整分钟输入，独立核对日时干支递推`,()=>{
  let chart=read(first+'-01-01T00:00:00');
  let terms=0,exactMinute=0,lateZi=0;
  const expectedTerms=24*(last-first+1);
  while(+chart.nextTermAt.slice(0,4)<=last){
    const clock=chart.nextTermAt.replace(' ','T');
    const previous=read(new Date(at(clock)-1000).toISOString().slice(0,19));
    const exact=read(clock);
    const minute=read(clock.slice(0,16));
    assert.equal(previous.term,chart.term,clock);
    assert.equal(exact.term,chart.nextTerm,clock);
    assert.equal(exact.termAt,chart.nextTermAt,clock);
    assert.equal(reviewQimenInputTime(exact).issues.length,0);
    const onMinute=clock.endsWith(':00');
    assert.equal(reviewQimenInputTime(minute).issues.length,onMinute?0:1,clock);
    if(onMinute)exactMinute++;
    if(clock.slice(11,13)==='23')lateZi++;
    chart=exact;
    assert.ok(++terms<=expectedTerms);
  }
  assert.equal(terms,expectedTerms);
  if(full) {
    assert.equal(exactMinute,88);
    assert.equal(lateZi,194);
  }
});
