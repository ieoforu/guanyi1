import test from 'node:test';
import assert from 'node:assert/strict';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {reviewZiweiFindingReferences} from '../src/ziweiFindingReferences.js';
import {createZiweiRoleScope,evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const id='source:wang:career:reference-validation',source={title:'合成可定位出处',url:'https://example.org/reference',sha256:'a'.repeat(64)};
const fixture=()=>({status:'ready',findings:[{id,status:'ready',title:'合成阅读',refs:['sun'],referenceRoles:{sun:['本条原位']},referenceSources:{sun:{...source}}}],evidence:[{id:'sun',text:'太阳原位',source:{...source},roles:['全局原位'],fact:{scope:'natal',star:'太阳',palace:'命宫'}}]});
const compare=(left,right=structuredClone(left))=>compareSynthesizedReadings([{id:'a',result:left},{id:'b',result:right}]).find(r=>r.id===id);

test('相同坏链接或缺标题不再算一致，候选比较与引用复查共同待核，也不将坏链接差异冒充文献差异',()=>{
 for(const change of [{url:'javascript:alert(1)'},{url:'file:///private.pdf'},{url:'ftp://example.org/book'},{url:'http://'},{url:' '},{title:''},{title:null}]){
  const s=fixture(),f=s.findings[0];Object.assign(f.referenceSources.sun,change);let r=compare(s);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);assert.ok(r.values.every(v=>!v.available&&v.sourceChecks.length));assert.equal(reviewZiweiFindingReferences(s,f).referenceStatus,'held');
  f.source={...source,...change};r=compare(s);assert.equal(r.status,'held');assert.deepEqual(r.sourceDifferences,[]);
 }
 const a=fixture(),b=fixture();a.findings[0].source={title:'无效甲',url:'javascript:a'};b.findings[0].source={title:'无效乙',url:'javascript:b'};assert.deepEqual(compare(a,b).sourceDifferences,[]);assert.equal(compare(a,b).hasDifferences,false);
});

test('条目出处失效不撤回其他有效引用的原位差异；失效引用本身不成为已核差异证明',()=>{
 const a=fixture(),b=fixture();a.findings[0].source={title:'坏条文',url:'http://'};b.findings[0].source={title:'坏条文',url:'http://'};b.evidence[0].fact.palace='官禄';let r=compare(a,b);assert.equal(r.status,'held');assert.equal(r.knownDifferences.length,1);assert.equal(r.hasDifferences,true);
 a.findings[0].referenceSources.sun={title:'坏引用',url:'javascript:a'};b.findings[0].referenceSources.sun={title:'坏引用',url:'javascript:b'};r=compare(a,b);assert.deepEqual(r.knownDifferences,[]);assert.equal(r.hasDifferences,false);
});

test('某个引用失效时，仅保留另一项有效且明确对应的原位差异，不吞掉整条已知部分',()=>{
 const a=fixture(),b=fixture();for(const s of [a,b]){const f=s.findings[0];f.refs.push('moon');f.referenceRoles.moon=['本条太阴'];f.referenceSources.moon={...source};s.evidence.push({id:'moon',source:{...source},roles:['本条太阴'],fact:{scope:'natal',star:'太阴',palace:'福德'},text:'太阴原位'});f.referenceSources.sun={...source,title:'',url:'http://'};}
 b.evidence[0].fact.palace='官禄';b.evidence[1].fact.palace='田宅';const r=compare(a,b);assert.equal(r.status,'held');assert.equal(r.knownDifferences.length,1);assert.equal(r.knownDifferences[0].left.evidenceId,'moon');assert.deepEqual(r.values[0].knownDifferenceIds,['moon']);
});

test('空事实、数组、标量及非法本条角色不会因来源完整变为可核对，旧角色字段缺省仍可用注册角色',()=>{
 for(const fact of [null,{},[],[{star:'太阳'}],'太阳',1]){const s=fixture();s.evidence[0].fact=fact;const r=compare(s);assert.equal(r.status,'held');assert.ok(r.values.every(v=>v.referenceChecks.length));assert.equal(reviewZiweiFindingReferences(s,s.findings[0]).referenceStatus,'held');}
 for(const roles of [null,'本条原位',[],[' '],[123]]){const s=fixture();s.findings[0].referenceRoles.sun=roles;const r=compare(s);assert.equal(r.status,'held');assert.deepEqual(r.values[0].evidence[0].roles,Array.isArray(roles)?roles:[]);assert.equal(reviewZiweiFindingReferences(s,s.findings[0]).referenceStatus,'held');}
 for(const map of [null,false,undefined]){const s=fixture();s.findings[0].referenceRoles=map;assert.equal(compare(s).status,'held');}
 const legacy=fixture();delete legacy.findings[0].referenceRoles;assert.equal(compare(legacy).status,'same');
});

test('角色记录器不把字符串拆成多个已核角色，也不以全局用途替代显式空本条角色',()=>{
 const scope=createZiweiRoleScope();scope.record('sun','记录用途');const f=scope.finish({id,refs:['sun'],referenceRoles:{sun:'不是数组'}});assert.deepEqual(f.referenceRoles.sun,[]);
 const s=fixture();delete s.findings[0].referenceRoles;s.evidence[0].roles='不是数组';assert.deepEqual(evidenceForZiweiFinding(s,s.findings[0])[0].roles,[]);assert.equal(compare(s).status,'held');
});

test('必要前提待核保持整项待核，未知前提文字不同不构造已核差异，原位变化仍单独可见',()=>{
 const a=fixture(),b=fixture();for(const s of [a,b])s.findings[0].condition={requirements:[{id:'premise',status:'held',text:'必要前提未核'}]};b.findings[0].condition.requirements[0].text='另一份未核说明';
 let r=compare(a,b);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);assert.ok(r.values.every(v=>v.pending.length===1));
 b.evidence[0].fact.palace='官禄';r=compare(a,b);assert.equal(r.status,'held');assert.equal(r.knownDifferences.length,1);assert.equal(r.outcomeStatus,undefined);
});

test('事实明确待核和事实内附加前提待核不成为整项通过或已核条件差异',()=>{
 for(const key of ['status','state','positionStatus']){const a=fixture(),b=fixture();a.evidence[0].fact[key]='held';b.evidence[0].fact[key]='held';b.evidence[0].fact.palace='官禄';const r=compare(a,b);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);assert.ok(r.values.every(v=>v.referenceChecks.length));}
 const a=fixture(),b=fixture();for(const s of [a,b])s.evidence[0].fact={scope:'finite-condition',status:'ready',requirements:[{id:'exception',status:'held',text:'例外未核'}],knownPosition:s===a?'子':'午'};
 const r=compare(a,b);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);assert.ok(r.values.every(v=>v.pending.length));
});

test('未知条目状态保持待核；完整尚未进入仍比较已知门槛，缺指纹不抹去有效出处下的原位差异',()=>{
 const s=fixture();s.findings[0].status='unknown';assert.equal(compare(s).status,'held');
 const a=fixture(),b=fixture();for(const s of [a,b]){s.findings[0].status='not-started';s.findings[0].condition={secondAge:s===a?12:16};}assert.equal(compare(a,b).status,'different');
 const c=fixture(),d=fixture();delete d.findings[0].referenceSources.sun.sha256;d.evidence[0].fact.palace='官禄';const r=compare(c,d);assert.equal(r.status,'held');assert.equal(r.knownDifferences.length,1);assert.equal(r.hasDifferences,true);
});

test('完整合成记录继续可比较，引用标签与章节不冒充内容变化，检查不修改输入',()=>{
 const a=fixture(),b=fixture();b.findings[0].referenceSources.sun={...source,title:'同文件另一章',pages:[9],locator:'另一章',sha256:'A'.repeat(64)};const before=JSON.stringify({a,b}),r=compare(a,b);assert.equal(r.status,'same');assert.ok(r.values.every(v=>v.available));assert.equal(JSON.stringify({a,b}),before);assert.equal(r.score,undefined);assert.equal(r.probability,undefined);
});
