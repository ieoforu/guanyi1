import {readFile,stat} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {verifyZiweiChunkGraph} from './ziwei-chunk-graph.mjs';
const root=new URL('../dist/',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('.vite/manifest.json',root),'utf8'));
const entry=Object.keys(manifest).find(k=>manifest[k].isEntry);
const qimen='src/components/QimenWorkbench.vue';
function closure(key,set=new Set()){
  if(set.has(key))return set;
  assert(manifest[key],`Missing manifest entry: ${key}`);
  set.add(key);
  for(const child of manifest[key].imports||[])closure(child,set);
  return set;
}
assert(entry,'Missing site entry');
const home=closure(entry);
const {initial:ziweiInitial,deferred}=verifyZiweiChunkGraph(manifest,home);
assert(manifest[qimen]?.isDynamicEntry,'Qimen must remain a dynamic entry');
assert(!home.has(qimen),'Home must not statically load the Qimen workbench');
assert([...home].some(k=>manifest[k].dynamicImports?.includes(qimen)),'Qimen must be reachable from the site');
const extra=new Set([...closure(qimen)].filter(k=>!home.has(k)));
async function sizes(keys){
  let bytes=0,gzip=0,cssBytes=0;const css=new Set();
  for(const k of keys){const m=manifest[k],b=await readFile(new URL(m.file,root));bytes+=b.length;gzip+=gzipSync(b).length;for(const f of m.css||[])css.add(f);}
  for(const f of css)cssBytes+=(await stat(new URL(f,root))).size;
  return {jsBytes:bytes,jsGzipBytes:gzip,cssBytes,files:[...keys].map(k=>manifest[k].file)};
}
// Every manifest resource must exist, including dynamic branches.
for(const m of Object.values(manifest))for(const f of [m.file,...m.css||[],...m.assets||[]])await stat(new URL(f,root));
console.log(JSON.stringify({home:await sizes(home),qimenAdditional:await sizes(extra),ziweiAdditional:await sizes(new Set([...ziweiInitial].filter(k=>!home.has(k)))),ziweiDeferred:await Promise.all(deferred.map(async key=>({entry:key,...await sizes(new Set([...closure(key)].filter(k=>!ziweiInitial.has(k))))})))},null,2));
