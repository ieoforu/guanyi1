import test from 'node:test';
import assert from 'node:assert/strict';
import {buildZiweiMethodSourceInventory,buildZiweiMethodViews} from '../src/ziweiMethodViews.js';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2027-06-15',q={date,timeIndex:0};
const finding=(id,source,refs=[])=>({id,status:'ready',title:id,source,refs}),src=(extra={})=>({title:'指定文件',url:'https://example.com/reference.pdf',sha256:'a'.repeat(64),...extra});

test('实际事业总览同时列重排本、讲义转录与所用软件依据，不再只称一个旧文件',()=>{
 const c=buildProfessionalChart(input).candidates[0],p=professionalPeriods(c,date),s=synthesizeZiweiTopic(buildTopicReading(c,'career',p,q),analyzeZiweiLayers(c,'career',p,q)),m=s.methods.find(m=>m.id==='wang-reference');assert.match(m.identity,/按条目分别核对/);assert.ok(!m.identity.startsWith('《安星法及推断实例》'));assert.equal(m.sourceIdentityStatus,'listed');assert.ok(m.sources.some(s=>s.url.includes('安星法及推断实例')));assert.ok(m.sources.some(s=>s.url.includes('761380840')));assert.ok(m.sources.some(s=>s.url.includes('docs.iztro.com')));const lecture=m.sources.find(s=>s.url.includes('761380840'));assert.equal(lecture.identityStatus,'link-only');assert.match(lecture.identityNote,/不由链接或标题确认内容版本/);assert.ok(lecture.citations.some(c=>c.locator.includes('129—130')));assert.ok(lecture.citations.some(c=>c.locator.includes('63—64')));assert.ok(lecture.findingIds.includes('source:wang:career:fire-bell'));assert.ok(m.sources.filter(s=>s.roles.includes('finding')).every(s=>s.findingIds.length));
});

test('同一已登记内容的章节标签合列，但保留各标题页码与适用身份，输入不改',()=>{
 const fs=[finding('source:wang:a',src({title:'甲章',pages:[3,4],identity:'只核甲章'})),finding('source:wang:b',src({title:'乙章',pages:[9],locator:'乙章段落',sha256:'A'.repeat(64)}),['e'])],es=[{id:'e',source:src({title:'另一引用标签',pages:[10]})}],before=JSON.stringify({fs,es}),r=buildZiweiMethodSourceInventory(fs,es);assert.equal(r.status,'listed');assert.equal(r.sources.length,1);assert.equal(r.sources[0].sha256,'a'.repeat(64));assert.equal(r.sources[0].identityStatus,'declared');assert.deepEqual(r.sources[0].titles,['甲章','乙章','另一引用标签']);assert.equal(r.sources[0].citations.length,3);assert.deepEqual(r.sources[0].roles,['finding','evidence']);assert.equal(JSON.stringify({fs,es}),before);assert.match(r.note,/不增加事件可信度/);
});

test('同链接已知 SHA 或版本不同分别列，不合并为同一版，也不按条目数量表决',()=>{
 const fs=[finding('source:wang:a',src()),finding('source:wang:b',src({sha256:'b'.repeat(64)})),finding('source:wang:c',src({version:'edition-1'})),finding('source:wang:d',src({version:'edition-2'}))],r=buildZiweiMethodSourceInventory(fs);assert.equal(r.sources.length,4);assert.equal(new Set(r.sources.map(s=>s.id)).size,4);assert.ok(r.sources.filter(s=>!s.version).every(s=>s.identityStatus==='held'));assert.ok(r.sources.filter(s=>s.version).every(s=>s.identityStatus==='declared'));assert.equal(r.status,'held');assert.equal(r.score,undefined);assert.equal(r.probability,undefined);
});

test('同链接一条有内容标识而另一条缺失时，缺失项单独待核，不被借成已知版本',()=>{
 const r=buildZiweiMethodSourceInventory([finding('source:wang:a',src()),finding('source:wang:b',{title:'缺哈希标签',url:src().url})]);assert.equal(r.sources.length,2);const missing=r.sources.find(s=>!s.sha256);assert.equal(missing.identityStatus,'held');assert.ok(missing.issues.some(s=>s.includes('SHA-256')));assert.equal(r.status,'held');
});

test('仅引用本视图实际使用的出处，未引用依据和另一方法不混入清单',()=>{
 const fs=[finding('source:wang:a',src(),['a']),finding('source:career:lu',{title:'课件',url:'https://example.org/course'},['b'])],es=[{id:'a',source:{title:'计算依据',url:'https://example.net/calculation'}},{id:'b',source:{title:'网页表',url:'https://example.org/table'}},{id:'unused',source:{title:'未用',url:'https://example.net/unused'}}],r=buildZiweiMethodViews(fs,es);assert.deepEqual(r[0].sources.map(s=>s.url),[src().url,'https://example.net/calculation']);assert.deepEqual(r[1].sources.map(s=>s.url),['https://example.org/course','https://example.org/table']);assert.ok(!JSON.stringify(r).includes('/unused'));
});

test('缺依据、重复依据标识和无出处分别暂停，不能任选一个来源或生成空清单已核',()=>{
 const f=finding('source:wang:a',src(),['missing']),r=buildZiweiMethodViews([f],[])[0];assert.equal(r.status,'partial');assert.equal(r.sourceIdentityStatus,'held');assert.equal(r.missingSources[0].referenceId,'missing');assert.match(r.summary,/部分引用或内容标识/);
 const duplicate=buildZiweiMethodSourceInventory([finding('source:wang:b',null,['same'])],[{id:'same',source:src()},{id:'same',source:src({sha256:'b'.repeat(64)})}]);assert.equal(duplicate.status,'held');assert.equal(duplicate.sources.length,2);assert.match(duplicate.missing[0].reason,/不能任选/);assert.equal(buildZiweiMethodSourceInventory([finding('source:wang:c',null)]).status,'held');assert.equal(buildZiweiMethodSourceInventory().status,'empty');
});

test('缺链接、非网页协议、无标题和格式错误的内容标识不产生可用链接或虚假版本确认',()=>{
 const r=buildZiweiMethodSourceInventory([finding('source:wang:a',src({url:''})),finding('source:wang:b',src({url:'javascript:alert(1)'})),finding('source:wang:c',src({title:'',url:'https://example.org/no-title'})),finding('source:wang:d',src({sha256:'bad',version:''}))]);assert.equal(r.status,'held');assert.ok(r.sources.every(s=>s.identityStatus==='held'));assert.ok(r.sources.filter(s=>!s.url||s.url.startsWith('javascript:')).every(s=>s.safeUrl===null));assert.ok(r.sources.some(s=>s.issues.some(s=>s.includes('标题缺失'))));assert.ok(r.sources.some(s=>s.issues.some(s=>s.includes('格式无效'))));
});

test('同段出处保留逐条阅读用途、条目与依据身份及依据标识，不把相同标题误合为同一阅读',()=>{
 const s=src({pages:[3],locator:'同一段'}),fs=[finding('source:wang:a',s,['e','e']),{...finding('source:wang:b',s,['e']),status:'held'}];
 fs[0].title=fs[1].title='相同标题';
 const es=[{id:'e',source:s}],before=JSON.stringify({fs,es}),r=buildZiweiMethodSourceInventory(fs,es),c=r.sources[0].citations[0];
 assert.equal(r.sources.length,1);assert.equal(r.sources[0].citations.length,1);assert.equal(c.uses.length,4);
 for(const id of ['source:wang:a','source:wang:b']){const uses=c.uses.filter(u=>u.findingId===id);assert.deepEqual(uses.map(u=>u.via),['finding','evidence']);assert.deepEqual(uses.map(u=>u.referenceId),[null,'e']);assert.ok(uses.every(u=>u.status===(id.endsWith(':a')?'ready':'held')));}
 assert.equal(JSON.stringify({fs,es}),before);
});

test('章节定位的用途单独保留，不把同文件另一段的阅读用途搬过来；重复依据也不冒充确定来源',()=>{
 const a=src({pages:[3]}),b=src({pages:[9]}),fs=[finding('source:wang:a',a,['e']),finding('source:wang:b',b)],r=buildZiweiMethodSourceInventory(fs,[{id:'e',source:b},{id:'e',source:a}]);
 assert.equal(r.status,'held');assert.equal(r.sources.length,1);assert.equal(r.sources[0].citations.length,2);
 const chapter=r.sources[0].citations.find(c=>c.pages[0]===3);assert.ok(chapter.uses.every(u=>u.findingId==='source:wang:a'));
 assert.ok(chapter.uses.some(u=>u.via==='finding'&&!u.ambiguous));assert.ok(chapter.uses.some(u=>u.via==='evidence'&&u.ambiguous));
 assert.ok(r.sources[0].citations.find(c=>c.pages[0]===9).uses.some(u=>u.findingId==='source:wang:b'&&!u.ambiguous));
 assert.equal(r.missing[0].title,'source:wang:a');
});

test('事业切到照护再切回，出处用途只指当前视图；通用定位已齐不等于健康专属规则已核',()=>{
 const c=buildProfessionalChart(input).candidates[0],p=professionalPeriods(c,date),read=id=>synthesizeZiweiTopic(buildTopicReading(c,id,p,q),analyzeZiweiLayers(c,id,p,q));
 const career=read('career'),before=JSON.stringify(career.methods),health=read('health'),again=read('career');
 for(const m of health.methods){assert.equal(m.status,'shared-only');assert.equal(m.onlyCommon,true);assert.match(m.summary,/专属组合取舍与事件规则待核/);for(const s of m.sources)for(const citation of s.citations)for(const use of citation.uses){assert.ok(m.findingIds.includes(use.findingId));assert.ok(!use.findingId.includes('career'));assert.equal(use.title,health.findings.find(f=>f.id===use.findingId).title);}}
 assert.ok(!health.methods[0].sources.some(s=>s.url.includes('761380840')));assert.equal(JSON.stringify(career.methods),before);assert.deepEqual(again.methods,career.methods);
});
