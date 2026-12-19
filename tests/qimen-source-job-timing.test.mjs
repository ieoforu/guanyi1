import test from 'node:test';
import assert from 'node:assert/strict';
import {auditSourceJobTiming} from '../scripts/research/qimen-source-job-timing.mjs';

test('原例的辰巳候选日、午日签约与8月分配保留不同单位及事件环节',()=>{
 const r=auditSourceJobTiming();
 assert.deepEqual(r.observations.map(o=>[o.solar,o.dayGz,o.agreementSigned]),[['1996-02-25','壬辰',false],['1996-02-26','癸巳',false],['1996-02-27','甲午',true]]);
 assert.equal(r.originalTiming.unit,'day');assert.equal(r.rawAgreementDateComparison.dayBranchMatches,false);
 assert.equal(r.rawAgreementDateComparison.hourBranchInDayCandidateSet,true);assert.equal(r.rawAgreementDateComparison.unitSubstitutionPermitted,false);
 assert.equal(r.laterAssignment.month,8);assert.equal(r.laterAssignment.day,null);
 assert.equal(r.validatedHit,null);assert.equal(r.accuracy,null);assert.equal(r.adoptedAsTimingRule,false);
});

test('本月历法歧义不按结果选择，问时农历腊月与结果正月分别保留',()=>{
 const r=auditSourceJobTiming();assert.deepEqual(r.question.lunar,{year:1995,month:12,day:21});
 assert.deepEqual(r.calendarHypotheses.map(h=>h.recordedCandidateDaysInside),[[true,true],[false,false]]);
 assert(r.calendarHypotheses.every(h=>h.adopted===false));assert.equal(r.originalTiming.selectedCalendar,null);assert.equal(r.originalTiming.computedWindow,null);
 assert(r.source.outcomeKnown);assert.equal(r.source.independentlyVerified,false);
});
