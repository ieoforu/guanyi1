import assert from 'node:assert/strict';

export function verifyZiweiChunkGraph(manifest,home){
 const closure=(key,set=new Set())=>{if(set.has(key))return set;assert(manifest[key],`Missing manifest entry: ${key}`);set.add(key);for(const child of manifest[key].imports||[])closure(child,set);return set;};
 // A routed component may also become a shared Rollup chunk. It must still
 // have exactly one dynamic identity reachable from the site's home graph.
 const entries=Object.entries(manifest).filter(([key,m])=>key==='src/components/ZiweiWorkbench.vue'||m.src==='src/components/ZiweiWorkbench.vue'||m.isDynamicEntry&&m.name==='ZiweiWorkbench');
 assert.equal(entries.length,1,'Expected one Ziwei workbench dynamic entry');
 const ziwei=entries[0][0];assert(manifest[ziwei].isDynamicEntry,'Ziwei must remain a dynamic entry');assert(!home.has(ziwei),'Home must not statically load the Ziwei workbench');
 assert([...home].some(k=>manifest[k]?.dynamicImports?.includes(ziwei)),'Ziwei must be reachable from the site');
 const initial=closure(ziwei),deferred=['ZiweiPlainReading'].map(name=>'src/components/'+name+'.vue');
 for(const key of deferred){assert(manifest[key]?.isDynamicEntry,`${key} must remain a dynamic entry`);assert(!initial.has(key),`${key} must not load with the initial chart`);assert([...initial].some(k=>manifest[k]?.dynamicImports?.includes(key)),`${key} must remain reachable from the chart`);}
 for(const key of Object.keys(manifest)){
   assert(!/\/Ziwei(TopicContent|ComparisonContent|FeixingReview|Verification|Professional)\.vue$/.test(key), 'Study-only panel in public build: '+key);
 }
 return {ziwei,initial,deferred};
}
