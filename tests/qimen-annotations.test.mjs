import test from 'node:test';
import assert from 'node:assert/strict';
import {buildQimenPlate,castQimen,makeQimenReport} from '../src/qimen.js';
import {annotateQimenDay} from '../src/qimenAnnotations.js';
import {QIMEN_RULES,QIMEN_CONFLICTS} from '../src/data/qimenRules.js';
import {questionAspects} from '../src/data/qimenProtocols.js';
test('阳一丙寅乙奇临坤二，采用古典三奇入墓；地盘不重复标记',()=>{
 const c=buildQimenPlate({ju:1,dun:'阳',hourGz:'丙寅'});assert.equal(c.cells[2].heaven,'乙');assert(c.cells[2].signals.some(s=>s.ruleId==='TOMB-01'&&s.stem==='乙'));assert(c.signals.filter(s=>s.ruleId==='TOMB-01').every(s=>['乙','丙','丁'].includes(s.stem)));
});
test('星反吟与门反吟各自判断，不把一项成立视为另一项也成立',()=>{
 const c=buildQimenPlate({ju:1,dun:'阳',hourGz:'乙丑'});assert.equal(c.starFanyin,true);assert.equal(c.doorFanyin,false);assert(c.globalSignals.some(s=>s.label==='九星反吟'));assert(!c.globalSignals.some(s=>s.label==='八门反吟'));
});
test('五不遇按真实日时干及阴阳核对，不以时克日所有情况泛判',()=>{
 assert.equal(annotateQimenDay('甲子','庚午').length,1);assert.equal(annotateQimenDay('甲子','辛未').length,0);assert.equal(annotateQimenDay('戊辰','甲寅').length,1);assert.equal(annotateQimenDay('戊辰','乙卯').length,0);
});
test('每个盘面条件都有已登记规则，关键异文与排除口径保留',()=>{
 const ids=new Set(QIMEN_RULES.map(r=>r.id)),c=castQimen('2026-11-13T22:29');for(const s of [...c.signals,...c.globalSignals])assert(ids.has(s.ruleId));assert(QIMEN_CONFLICTS.some(x=>x.id==='C01'));assert(QIMEN_CONFLICTS.some(x=>x.id==='C02'));assert(QIMEN_CONFLICTS.some(x=>x.id==='C03'));
});
test('原问题按数量、时间与结果分别标明，分类事务定义不冒充已核用神',()=>{
 const r=makeQimenReport(castQimen('2026-11-13T22:29'),{asker:'本人',category:'回款',questions:'能否在本月全额到账？\n什么时候到账？',deadline:'2026-11-30',success:'全额实际到账'});assert.deepEqual(r.questions[0].aspects,['时间','数量或完整程度','事项结果']);assert.deepEqual(r.questions[1].aspects,['时间']);assert.match(r.research.protocol.excluded,/到账/);assert.equal(r.profileSnapshot.id,r.profile);assert(r.rulesSnapshot.every(x=>x.decision));
});
test('询问能否给出具体时间属于应期依据，不偷换成事件成败',()=>{
 assert.deepEqual(questionAspects('是否能给出有依据的具体时间？'),['时间']);assert.deepEqual(questionAspects('能否在本月完成？'),['时间','事项结果']);assert.deepEqual(questionAspects('何时能全额到账？'),['时间','数量或完整程度']);
});
