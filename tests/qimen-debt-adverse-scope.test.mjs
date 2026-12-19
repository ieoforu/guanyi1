import test from 'node:test';
import assert from 'node:assert/strict';
import {debtAdverseScope} from '../src/qimenDebtAdverseScope.js';
test('借贷同宫角色共用依据，悖格例外不能取消其他名称或未核数据',()=>{
 const g={pairId:'pair',names:['悖格'],exceptions:['本宫生门属于三吉门，原书明确此时悖格不可一概论凶。'],sourceRefs:[]};
 const s={roles:[{id:'creditor',palace:1},{id:'collector',palace:1}],adverse:{palaces:[{number:1,groups:[g]}]}};
 let a=debtAdverseScope(s);assert.equal(a.groups.length,1);assert.deepEqual(a.groups[0].roleIds,['creditor','collector']);assert.equal(a.hasUnresolved,false);
 g.names.push('飞干格');assert.equal(debtAdverseScope(s).hasUnresolved,true);
 g.names=['悖格'];g.exceptions=[];assert.equal(debtAdverseScope(s).hasUnresolved,true);
 assert.equal(debtAdverseScope({roles:[]}).hasUnresolved,true);
});
