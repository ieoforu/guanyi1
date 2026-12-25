import test from 'node:test';import assert from 'node:assert/strict';import {verifyZiweiChunkGraph as verify} from '../scripts/ziwei-chunk-graph.mjs';
const panels=['ZiweiPlainReading'].map(n=>'src/components/'+n+'.tsx');
function graph(shared=false){const id=shared?'_ZiweiWorkbench-hash.js':'src/components/ZiweiWorkbench.tsx',manifest={home:{imports:['solid'],dynamicImports:[id]},solid:{},[id]:{name:'ZiweiWorkbench',isDynamicEntry:true,imports:['core','solid'],dynamicImports:panels},core:{},...Object.fromEntries(panels.map(k=>[k,{isDynamicEntry:true,imports:['core']}]))};return {manifest,id,home:new Set(['home','solid'])};}
test('源码入口与共享动态入口都保持可达且不提前载入阅读面板',()=>{for(const shared of [false,true]){const {manifest,id,home}=graph(shared),r=verify(manifest,home);assert.equal(r.ziwei,id);assert.deepEqual(r.deferred,panels);assert.deepEqual([...r.initial].sort(),[id,'core','solid'].sort());}});
test('入口缺失、重复、非动态、被首页静态带入或不可达均拒绝',()=>{for(const edit of [g=>delete g.manifest[g.id],g=>g.manifest.extra={name:'ZiweiWorkbench',isDynamicEntry:true},g=>g.manifest[g.id].isDynamicEntry=false,g=>g.home.add(g.id),g=>g.manifest.home.dynamicImports=[]]){const g=graph();edit(g);assert.throws(()=>verify(g.manifest,g.home));}});
test('阅读面板被任意间接静态依赖拉入、缺失或失去动态入口时拒绝',()=>{for(const edit of [g=>g.manifest.core.imports=[panels[0]],g=>delete g.manifest[panels[0]],g=>g.manifest[panels[0]].isDynamicEntry=false,g=>g.manifest[g.id].dynamicImports=panels.slice(1)]){const g=graph(true);edit(g);assert.throws(()=>verify(g.manifest,g.home));}});
test('旧版研究与前瞻检验入口不进入公开版',()=>{
 const {manifest,home}=graph();
 manifest['src/components/ZiweiVerification.tsx']={isDynamicEntry:true,imports:[]};
 assert.throws(()=>verify(manifest,home),/Study-only panel/);
});
