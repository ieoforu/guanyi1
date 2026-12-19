import test from 'node:test';import assert from 'node:assert/strict';import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';import {resolveZiweiLayerStarNavigation as resolve} from '../src/ziweiLayerStarNavigation.js';import {resolveZiweiLayerStarReturn as back,buildZiweiLayerStarContext as context} from '../src/ziweiLayerStarIdentity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},q={date:'2027-06-15',timeIndex:0};const make=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
function req(c,p,key='yearly',kind='科',query=q,topicId='career'){const row=analyzeZiweiLayers(c,topicId,p,query).scopes.find(l=>l.key===key)?.rows.find(r=>r.kind===kind),palace=c.chart.palaces.find(p=>p.branchIndex===row?.branchIndex);assert.ok(palace);return {navigationKind:'layer-star',candidate:c,topicId,...query,layerKey:key,kind,star:row.star,branchIndex:row.branchIndex,palaceName:palace.name,ganzhi:palace.ganzhi};}
test('十四主题沿当前四化星物理原位进入，独立保留层次、类别、采用表与生年标记',()=>{
 const c=make(),p=professionalPeriods(c,q.date),before=JSON.stringify(c);let count=0;
 for(const topic of PROFESSIONAL_TOPICS)for(const key of ['origin','decadal','yearly','monthly']){const r=req(c,p,key,'科',q,topic.id),target=resolve(c,topic.id,{...r,tableLabel:'伪表',layerGanzhi:'伪干支',category:'伪类别'},p,q);assert.equal(target.status,'ready');const v=context(c,topic.id,target,q,p);assert.equal(v.star,r.star);assert.equal(v.kind,'科');assert.equal(v.palaceName,r.palaceName);assert.ok(['major','support'].includes(v.category));assert.notEqual(v.tableLabel,'伪表');assert.notEqual(v.layerGanzhi,'伪干支');assert.equal(v.tableRow[2],r.star);assert.ok(Object.isFrozen(target.request.tableRow));assert.equal(back(c,topic.id,target.request,q,p).returnKey,key+':科');count++;}
 assert.equal(count,56);assert.equal(JSON.stringify(c),before);
 const natal=resolve(c,'career',req(c,p,'origin'),p,q),annual=resolve(c,'career',req(c,p),p,q);assert.equal(context(c,'career',natal,q,p).natalMutagen,'科');assert.equal(context(c,'career',annual,q,p).star,'天机');assert.equal(context(c,'career',annual,q,p).natalStatus,'unlisted');
});
test('全部四化种类可定位，选用另一表时保留天府科与实际表行，不假称默认表',()=>{
 const c=make({transformationTable:'transcription'}),p=professionalPeriods(c,q.date);
 for(const key of ['origin','decadal','yearly','monthly'])for(const kind of ['禄','权','科','忌'])assert.equal(resolve(c,'career',req(c,p,key,kind),p,q).status,'ready');
 const target=resolve(c,'career',req(c,p,'origin'),p,q),v=context(c,'career',target,q,p);assert.equal(v.star,'天府');assert.match(v.tableLabel,/王氏补注采用表/);assert.deepEqual(v.tableRow,['太阳','武曲','天府','天同']);assert.equal(v.natalMutagen,'科');
});
test('缺层、坏承化表与重复或错位原星暂停，仍保留其他已核层次',()=>{
 const c=make(),p=professionalPeriods(c,q.date),annual=req(c,p),natal=req(c,p,'origin');const missing=structuredClone(p);delete missing.yearly;assert.equal(resolve(c,'career',annual,missing,q).status,'held');assert.equal(resolve(c,'career',natal,missing,q).status,'ready');
 const bad=structuredClone(p);bad.yearly.mutagen=['天机'];assert.equal(resolve(c,'career',annual,bad,q).status,'held');const palace=c.chart.palaces.find(p=>p.branchIndex===annual.branchIndex),star=palace.majorStars.find(s=>s.name===annual.star);palace.majorStars.push({...star});assert.equal(resolve(c,'career',annual,p,q).status,'held');palace.majorStars.pop();star.branchIndex=-1;assert.equal(resolve(c,'career',annual,p,q).status,'held');
});
test('旧候选、查询、层次、星名及落点不能导航，返回也拒绝复制请求与配置改动',()=>{
 const c=make(),p=professionalPeriods(c,q.date),r=req(c,p);
 for(const delta of [{candidate:{...c}},{topicId:'study'},{date:'2028-06-15'},{timeIndex:12},{layerKey:'daily'},{kind:'假化'},{star:'紫微'},{palaceName:'父母'},{ganzhi:'甲子'},{branchIndex:(r.branchIndex+1)%12}])assert.equal(resolve(c,'career',{...r,...delta},p,q).status,'held');
 const target=resolve(c,'career',r,p,q);assert.equal(back(c,'career',{...target.request},q,p),null);assert.equal(back(c,'career',target.request,{...q,date:'2028-06-15'},p),null);c.options.config.mutagens.丁[2]='紫微';assert.equal(back(c,'career',target.request,q,p),null);
});
test('晚子采用日只推进一次，尚未进入大限不提供四化入口，本命不靠查询补造',()=>{
 for(const dayBoundary of ['midnight','zi-start']){const c=make({dayBoundary}),query={date:q.date,timeIndex:12},p=professionalPeriods(c,q.date,12),r=resolve(c,'career',req(c,p,'monthly','科',query),p,query);assert.equal(r.status,'ready');assert.equal(context(c,'career',r,query,p).effectiveDate,dayBoundary==='zi-start'?'2027-06-16':'2027-06-15');}
 const c=make(),p=professionalPeriods(c,q.date),r=req(c,p,'origin'),empty={date:'',timeIndex:0};assert.equal(resolve(c,'career',{...r,...empty},null,empty).status,'ready');const young=professionalPeriods(c,'1991-06-15');assert.equal(resolve(c,'career',{...r,date:'1991-06-15',layerKey:'decadal'},young,{date:'1991-06-15',timeIndex:0}).status,'held');
});
test('已接受入口后清单出现空记录或非数组时，返回与上下文安全待核，不在界面抛错',()=>{
 for(const damage of [p=>p.majorStars.push(null),p=>p.supportStars=null,p=>p.majorStars={}]){const c=make(),p=professionalPeriods(c,q.date),target=resolve(c,'career',req(c,p),p,q);assert.equal(target.status,'ready');damage(c.chart.palaces[0]);assert.equal(back(c,'career',target.request,q,p),null);assert.equal(context(c,'career',target,q,p),null);}
});
