import test from 'node:test';
import assert from 'node:assert/strict';
import {createZiweiRoleScope,evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {buildZiweiMethodSourceInventory} from '../src/ziweiMethodViews.js';
import {reviewZiweiFindingReferences} from '../src/ziweiFindingReferences.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
const a={title:'原位观察文献',url:'https://example.org/book.pdf',sha256:'a'.repeat(64)},b={title:'当前软件位置',url:'https://example.net/calculation'},fact={scope:'natal',star:'太阴',palace:'命宫'},e={id:'physical-fact',text:'共享原位',fact,roles:['全局用途'],source:a};
function fixture(){const scope=createZiweiRoleScope();scope.record(e.id,'文献中的用途',a);const first=scope.finish({id:'source:wang:career:a',status:'ready',title:'文献阅读',refs:[e.id]});scope.record(e.id,'软件位置用途',b);const second=scope.finish({id:'source:wang:career:b',status:'ready',title:'软件位置对照',refs:[e.id]});return {status:'ready',findings:[first,second],evidence:[e]};}

test('同一原位按本条绑定不同出处，来源与角色都不被全局最先登记的文献覆盖',()=>{
 const s=fixture(),before=JSON.stringify(s),[first,second]=s.findings;assert.deepEqual(evidenceForZiweiFinding(s,first)[0].source,a);assert.deepEqual(evidenceForZiweiFinding(s,second)[0].source,b);assert.deepEqual(evidenceForZiweiFinding(s,second)[0].roles,['软件位置用途']);assert.equal(s.evidence[0].source,a);assert.equal(JSON.stringify(s),before);
 const r=buildZiweiMethodSourceInventory([second],s.evidence);assert.deepEqual(r.sources.map(s=>s.url),[b.url]);assert.equal(r.sources[0].citations[0].uses[0].referenceId,e.id);assert.equal(reviewZiweiFindingReferences(s,second).referenceStatus,'ready');
});

test('作用域结束后不将上条来源带入下一条；旧代码未声明绑定时仍沿原注册出处',()=>{
 const scope=createZiweiRoleScope();scope.record(e.id,'本条',b);const first=scope.finish({id:'source:wang:career:a',status:'ready',refs:[e.id]});scope.record(e.id,'下一条');const next=scope.finish({id:'source:wang:career:b',status:'ready',refs:[e.id]});assert.deepEqual(first.referenceSources[e.id],b);assert.equal(next.referenceSources,undefined);assert.deepEqual(evidenceForZiweiFinding({evidence:[e]},next)[0].source,a);
});

test('本条明确缺出处或格式错误时保持待核，不借共享原位的完整来源补齐',()=>{
 for(const source of [null,{...b,sha256:'broken'}]){const s=fixture(),f=s.findings[1];f.referenceSources[e.id]=source;const r=reviewZiweiFindingReferences(s,f);assert.equal(r.referenceStatus,'held');assert.ok(r.sourceChecks.length);assert.equal(reviewZiweiFindingReferences(s,s.findings[0]).referenceStatus,'ready');assert.equal(buildZiweiMethodSourceInventory([f],s.evidence).status,'held');}
});

test('两份候选只有本条绑定的资料身份不同时仍显示差异，物理原位和全局来源不必变化',()=>{
 const left=fixture(),right=structuredClone(left),id=left.findings[1].id;right.findings[1].referenceSources[e.id]={...b,version:'another-version'};left.findings[1].referenceSources[e.id]={...b,version:'first-version'};const r=compareSynthesizedReadings([{id:'a',result:left},{id:'b',result:right}]).find(r=>r.id===id);assert.equal(r.status,'different');assert.equal(r.hasDifferences,true);assert.deepEqual(left.evidence[0].source,right.evidence[0].source);
});

test('引用身份本身缺失或重复不能靠本条来源绑定任选一份物理事实',()=>{
 const s=fixture(),f=s.findings[1];assert.equal(buildZiweiMethodSourceInventory([f],[]).status,'held');const duplicate=buildZiweiMethodSourceInventory([f],[e,{...e,source:b}]);assert.equal(duplicate.status,'held');assert.match(duplicate.missing[0].reason,/不能任选/);
});
