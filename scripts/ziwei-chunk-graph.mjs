import assert from 'node:assert/strict';

export function verifyZiweiChunkGraph(manifest,home){
 const closure=(key,set=new Set())=>{if(set.has(key))return set;assert(manifest[key],`Missing manifest entry: ${key}`);set.add(key);for(const child of manifest[key].imports||[])closure(child,set);return set;};
 // A routed component may also become a shared Rollup chunk. It must still
 // have exactly one dynamic identity reachable from the site's home graph.
 const entry=name=>{
   const src='src/components/'+name+'.vue';
   const keys=Object.keys(manifest).filter(k=>k===src||manifest[k].src===src||manifest[k].name===name&&manifest[k].isDynamicEntry);
   assert.equal(keys.length,1,'Expected one dynamic entry for '+name);
   assert(manifest[keys[0]].isDynamicEntry&&!home.has(keys[0]),name+' must stay lazy');
   return keys[0];
 };
 const ziwei=entry('ZiweiWorkbench');
 assert([...home].some(k=>manifest[k]?.dynamicImports?.includes(ziwei)),'Ziwei must be reachable from the site');
 const initial=closure(ziwei),deferred=[entry('ZiweiPlainReading')];
 for(const key of deferred){assert(manifest[key]?.isDynamicEntry,`${key} must remain a dynamic entry`);assert(!initial.has(key),`${key} must not load with the initial chart`);assert([...initial].some(k=>manifest[k]?.dynamicImports?.includes(key)),`${key} must remain reachable from the chart`);}
 for(const key of Object.keys(manifest)){
   assert(!/\/Ziwei(TopicContent|ComparisonContent|FeixingReview|Verification|Professional)\.vue$/.test(key), 'Study-only panel in public build: '+key);
 }
 return {ziwei,initial,deferred};
}
