import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';
import {resolveZiweiLayerPalaceNavigation as resolve} from '../src/ziweiLayerPalaceNavigation.js';import {resolveZiweiLayerPalaceReturn as back,buildZiweiLayerPalaceContext as context,resolveZiweiTopicPalaceNavigation} from '../src/ziweiTopicPalaceNavigation.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},query={date:'2027-06-15',timeIndex:0};
const make=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
function request(c,periods,q=query,topic='career',key='yearly',name='官禄'){
 const l=analyzeZiweiLayers(c,topic,periods,q).scopes.find(l=>l.key===key),p=l?.themePalaces.find(p=>p.layerName===name),palace=c.chart.palaces.find(palace=>palace.branch===p?.branch);
 assert.ok(palace);return {navigationKind:'layer-palace',candidate:c,topicId:topic,...q,layerKey:key,layerPalace:name,branchIndex:palace.branchIndex,palaceName:p.natalName,ganzhi:p.ganzhi};
}
test('十四主题的大限流年流月逐项进入真实本命原位，不放宽原有本命主题宫位入口',()=>{
 const c=make(),p=professionalPeriods(c,query.date),before=JSON.stringify(c);let count=0;
 for(const t of PROFESSIONAL_TOPICS){const a=analyzeZiweiLayers(c,t.id,p,query);for(const l of a.scopes.filter(l=>l.status==='ready'&&l.themePalaces?.length))for(const entry of l.themePalaces){const req=request(c,p,query,t.id,l.key,entry.layerName),target=resolve(c,t.id,req,p,query);assert.equal(target.status,'ready');assert.equal(target.palaceName,entry.natalName);assert.equal(target.request.layerPalace,entry.layerName);assert.equal(target.request.layerGanzhi,l.ganzhi);assert.equal(target.returnKey,l.key+':'+entry.layerName);assert.ok(Object.isFrozen(target.request));assert.equal(back(c,t.id,target.request,query,p).status,'ready');if(!t.palaces.includes(entry.natalName))assert.equal(resolveZiweiTopicPalaceNavigation(c,t.id,{candidate:c,topicId:t.id,branchIndex:req.branchIndex}).status,'held');count++;}}
 assert.ok(count>=140);assert.equal(JSON.stringify(c),before);
});
test('导航采用重核层次的干支与采用日，不信任入口附带的伪文字，缺层与坏层独立暂停',()=>{
 const c=make(),p=professionalPeriods(c,query.date),req=request(c,p),r=resolve(c,'career',{...req,layerGanzhi:'伪干支',effectiveDate:'2000-01-01'},p,query);assert.equal(r.status,'ready');assert.notEqual(r.request.layerGanzhi,'伪干支');assert.equal(r.request.effectiveDate,query.date);
 const missing=structuredClone(p);delete missing.monthly;assert.equal(resolve(c,'career',request(c,p,query,'career','decadal'),missing,query).status,'ready');assert.equal(resolve(c,'career',request(c,p,query,'career','monthly'),missing,query).status,'held');
 const bad=structuredClone(p);bad.yearly.mutagen=['紫微'];assert.equal(resolve(c,'career',req,bad,query).status,'held');assert.equal(resolve(c,'career',request(c,p,query,'career','monthly'),bad,query).status,'ready');
});
test('错候选、主题、日期、时辰、层次或落宫不跳转，普通宫位入口不能伪装为层次入口',()=>{
 const c=make(),p=professionalPeriods(c,query.date),r=request(c,p);
 for(const delta of [{candidate:{...c}},{topicId:'study'},{date:'2027-06-16'},{timeIndex:1},{layerKey:'origin'},{layerKey:'daily'},{layerPalace:'田宅'},{branchIndex:(r.branchIndex+1)%12},{ganzhi:'甲子'},{palaceName:'迁移'},{navigationKind:'natal'}])assert.equal(resolve(c,'career',{...r,...delta},p,query).status,'held');
 assert.equal(resolve(c,'career',null,p,query).status,'held');const accepted=resolve(c,'career',r,p,query);assert.equal(back(c,'career',{...accepted.request},query,p),null);assert.equal(back(c,'career',accepted.request,null,p),null);assert.equal(context(c,'career',null,query,p),null);
});
test('返回拒绝采用设置、查询层次、宫位框架的同对象改动，修复后仍可按原事实核对',()=>{
 const c=make(),p=professionalPeriods(c,query.date),r=resolve(c,'career',request(c,p),p,query).request,old=p.yearly.mutagen[0];p.yearly.mutagen[0]='紫微';assert.equal(back(c,'career',r,query,p),null);p.yearly.mutagen[0]=old;assert.ok(back(c,'career',r,query,p));
 c.options.config.horoscopeDivide='exact';assert.equal(back(c,'career',r,query,p),null);c.options.config.horoscopeDivide='normal';const palace=c.chart.palaces.find(x=>x.branchIndex===r.branchIndex),g=palace.ganzhi;palace.ganzhi='甲子';assert.equal(back(c,'career',r,query,p),null);palace.ganzhi=g;assert.ok(back(c,'career',r,query,p));
 const v=context(c,'career',{request:r},query,p);assert.equal(v.layerPalace,'官禄');assert.equal(v.palaceName,'兄弟');assert.equal(v.ganzhi,'丁亥');assert.equal(v.hour,'早子时');
});
test('晚子换日分别采用当前候选的日期，童限及陈旧层次没有导航入口',()=>{
 for(const dayBoundary of ['midnight','zi-start']){const c=make({dayBoundary}),q={date:'2027-06-15',timeIndex:12},p=professionalPeriods(c,q.date,q.timeIndex),r=resolve(c,'career',request(c,p,q),p,q);assert.equal(r.status,'ready');assert.equal(r.request.effectiveDate,dayBoundary==='zi-start'?'2027-06-16':'2027-06-15');assert.equal(context(c,'career',r,q,p).hour,'晚子时');}
 const c=make(),p=professionalPeriods(c,query.date),r=request(c,p),young=professionalPeriods(c,'1991-06-15');assert.equal(resolve(c,'career',{...r,date:'1991-06-15',layerKey:'decadal'},young,{date:'1991-06-15',timeIndex:0}).status,'held');assert.equal(resolve(c,'career',r,professionalPeriods(c,'2028-06-15'),query).status,'held');
});
