import test from 'node:test';
import assert from 'node:assert/strict';
import {birthDefaults} from '../src/ziweiHistory.js';
import {buildLiangReference} from '../src/ziweiLiangAdapter.js';
import {traceLiangProfile} from '../src/ziweiLiangPaths.js';
import {FEIXING_ROLE_PROFILES} from '../src/ziweiFeixingProfiles.js';

test('六组体用隔离，禄路运输不增忌来源，无搭桥出处不补造禄路',()=>{
  for(const date of ['1989-06-07','1990-05-08','1990-06-15']){
    const [ref]=buildLiangReference({...birthDefaults(),date,time:'12:00',gender:'男',longitude:116.4074,province:110000,city:110101}).candidates;
    for (const profile of FEIXING_ROLE_PROFILES) {
      const r=traceLiangProfile(ref,profile.id);
      assert.equal(r.status,'ready',r.reason);
      assert.equal(new Set(r.ledger.map(e=>e.fact.key)).size,r.ledger.length);
      assert.equal(r.luStatus==='ready',!!profile.bridges);
      for(const p of r.paths){
        assert.ok(p.reason && p.stop);
        assert.equal(new Set(p.origins).size,p.origins.length);
        if(p.start.kind==='禄'){
          assert.ok(p.origins.every(key=>ref.facts.find(e=>e.key===key)?.kind==='禄'));
          for(const s of p.steps){
            assert.ok(s.donors.every(e=>e.star===s.transport.star && e.to===s.transport.to));
            assert.ok(!s.powers.length || s.donors.length);
          }
        }
      }
    }
    assert.equal(traceLiangProfile(ref,'career').status,'held');
  }
});
