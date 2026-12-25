import {readFile,stat} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {verifyZiweiChunkGraph} from './ziwei-chunk-graph.mjs';
const root=new URL('../dist/',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('.vite/manifest.json',root),'utf8'));
const byFile=new Map(Object.entries(manifest).map(([key,m])=>[m.file,key]));
const qimen='src/components/QimenWorkbench.tsx';
function closure(key,set=new Set()){
  if(set.has(key))return set;
  assert(manifest[key],`Missing manifest entry: ${key}`);
  set.add(key);
  for(const child of manifest[key].imports||[])closure(child,set);
  return set;
}
// StyleX consolidates the atomic rules from lazy routes into an entry CSS file.
// Check the actual HTML links, since a CSS asset can exist but never be loaded.
const atomicClasses = new Set();
for (const {file} of Object.values(manifest)) {
  if (!file.endsWith('.js')) continue;
  const code = await readFile(new URL(file, root), 'utf8');
  for (const name of code.match(/\bgyx[a-z0-9]+\b/g) || []) atomicClasses.add(name);
}
assert(atomicClasses.size, 'StyleX did not compile any classes');

// Vite can share the complete entry module across both HTML documents.
async function pageModules(file){
  const $=load(await readFile(new URL(file,root),'utf8'));
  // In dev the plugin may insert its CSS before the first JS module executes.
  // Register the base layer in the document before any linked stylesheets.
  const firstStyle = $('head style, head link[rel="stylesheet"]').first();
  assert.match(firstStyle.text(), /@layer\s+base\s*;/, `Declare the base layer first in ${file}`);
  const applied = new Set();
  for (const link of $('link[rel="stylesheet"][href]').toArray()) {
    const href = $(link).attr('href').replace(/^\//, '');
    if (!href.startsWith('assets/')) continue;
    const css = await readFile(new URL(href, root), 'utf8');
    for (const [, name] of css.matchAll(/\.(gyx[a-z0-9]+)\b/g)) applied.add(name);
  }
  const missing = [...atomicClasses].filter(name => !applied.has(name));
  assert.deepEqual(missing, [], `Missing StyleX rules in ${file}: ${missing.slice(0, 5).join(', ')}`);
  const modules=new Set();
  for(const script of $('script[type="module"][src]').toArray()){
    const src=$(script).attr('src').replace(/^\//,'');
    const key=byFile.get(src);
    assert(key,`Missing manifest resource for ${file}: ${src}`);
    closure(key,modules);
  }
  assert(modules.size,`Missing site entry in ${file}`);
  return modules;
}
const home=await pageModules('index.html');
assert.deepEqual(await pageModules('invite.html'),home,'Invite page should load the same application');
const {initial:ziweiInitial,deferred}=verifyZiweiChunkGraph(manifest,home);
const topic=Object.keys(manifest).filter(k=>manifest[k].isDynamicEntry&&manifest[k].name==='ZiweiLiangReading');
assert.equal(topic.length,1);
assert(manifest[deferred[0]].dynamicImports.includes(topic[0]));
assert(!closure(deferred[0]).has(topic[0])&&!ziweiInitial.has(topic[0])&&!home.has(topic[0]));
deferred.push(topic[0]);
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
console.log(JSON.stringify({stylexClasses:atomicClasses.size,home:await sizes(home),qimenAdditional:await sizes(extra),ziweiAdditional:await sizes(new Set([...ziweiInitial].filter(k=>!home.has(k)))),ziweiDeferred:await Promise.all(deferred.map(async key=>({entry:key,...await sizes(new Set([...closure(key)].filter(k=>!ziweiInitial.has(k))))})))},null,2));
