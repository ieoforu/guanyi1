import {reviewFeixingJiContinuation} from './ziweiFeixingJiContinuation.js';
import {reviewFeixingProfileLu} from './ziweiFeixingProfileLu.js';
import {analyzeFeixingRoles} from './ziweiFeixingRoles.js';
import {resolveFeixingRoleProfile} from './ziweiFeixingProfiles.js';

// Trace each school exercise under its own conditions. A shared transport is
// displayed once in the ledger and can never become an extra original donor.
export function traceLiangProfile(ref, profileId) {
  const held = reason=>({status:'held',reason,paths:[],ledger:[],contacts:[]});
  if (ref.status!=='ready') return held(ref.reason);
  const selection = resolveFeixingRoleProfile(ref.graph,profileId);
  if (selection.status!=='ready') return held(selection.reason);
  const roles = analyzeFeixingRoles(ref.graph,selection.bodyIndex,selection.useIndices);
  const ji = reviewFeixingJiContinuation(ref.graph,roles);
  if (ji.status!=='ready') return held(ji.reason);
  const lu = reviewFeixingProfileLu(ref.graph,profileId);
  const byId = new Map(ref.facts.map(e=>[e.id,e]));
  const ledger = new Map();
  function use(edge,role,path) {
    const fact = byId.get(edge.id);
    const row = ledger.get(fact.key) || {fact,roles:new Set(),paths:new Set()};
    row.roles.add(role);
    row.paths.add(path);
    ledger.set(fact.key,row);
    return fact;
  }
  function path(trace,kind) {
    const id = trace.initial.id;
    const start = use(trace.initial,'起点',id);
    const steps = trace.steps.map(s=>{
      const transport = s.edge||s.transport;
      const active = kind==='禄'||s.transported;
      return {
        transport:use(transport,active?'传递或出口':'停止条件',id),active,
        donors:s.donors.map(d=>use(d.edge,d.reused?'已引用':'承接来源',id)),
        powers:(s.powers||[]).map(e=>use(e,'同曜权参照',id)),
        outside:(s.outsideLu||s.outside||[]).map(e=>e.id),
        differentStars:(s.excludedLu||[]).map(e=>e.id),reason:s.text||'',
      };
    });
    return {id,start,steps,stop:trace.stop,reason:trace.reason,
      origins:[...new Set(trace.origins.map(e=>byId.get(e.id).key))]};
  }
  const paths = [...lu.paths.map(p=>path(p.trace,'禄')),...ji.paths.map(p=>path(p,'忌'))];
  return {status:'ready',profile:selection.profile,paths,contacts:lu.contacts,
    luStatus:lu.status,luReason:lu.reason,source:ji.sources,
    ledger:[...ledger.values()].map(r=>({fact:r.fact,roles:[...r.roles],paths:[...r.paths]}))};
}
