// KW-2004 employment section contains different event scopes and plate policies.
import assert from 'node:assert/strict';
import {castQimen,buildQimenPlate} from '../src/qimen.js';
const brief=c=>({pillars:[c.yearGz,c.monthGz,c.dayGz,c.hourGz].filter(Boolean),dun:c.dun,ju:c.ju,chief:structuredClone(c.chief)});
const transfer=castQimen('1996-05-14T16:00');
assert.deepEqual([transfer.yearGz,transfer.monthGz,transfer.dayGz,transfer.hourGz],['丙子','癸巳','辛亥','丙申']);
assert.equal(transfer.ju,4);
const specified=buildQimenPlate({ju:5,dun:'阳',hourGz:'丙申'});
assert.equal(specified.chief.star,'天任');assert.equal(specified.chief.starTarget,3);assert.equal(specified.chief.door,'生');assert.equal(specified.chief.doorTarget,1);
const appointment=castQimen('1998-02-12T18:00');
assert.deepEqual([appointment.yearGz,appointment.monthGz,appointment.dayGz,appointment.hourGz],['戊寅','甲寅','庚寅','乙酉']);
assert.equal(appointment.ju,2);assert.equal(appointment.chief.starTarget,1);assert.equal(appointment.chief.doorNumeric,5);assert.equal(appointment.chief.doorTarget,2);
const membership=castQimen('1997-12-18T19:00');
assert.deepEqual([membership.yearGz,membership.monthGz,membership.dayGz,membership.hourGz],['丁丑','壬子','甲午','甲戌']);
assert.equal(membership.dun,'阴');assert.equal(membership.ju,4);
const membershipSpecified=buildQimenPlate({ju:1,dun:'阳',hourGz:'甲戌'});
assert.equal(membershipSpecified.chief.star,'天芮');assert.equal(membershipSpecified.chief.starTarget,2);
const result={schema:'GY-QM-KW-EMPLOYMENT-SCOPE-1',sourceId:'KW-2004',section:{printedPages:[237,238,239,240,241,242],pdfPages:[271,272,273,274,275,276]},
 examples:[
  {id:'KW-EMPLOYMENT-01',event:'代问配偶工作调动',sourceDate:'1996-05-14 16点多',printedPages:[237,238],pdfPages:[271,272],
   datePrecision:'16:00仅代表同一申时，不冒充原问分钟。',datePlate:brief(transfer),sourceSpecifiedPlate:brief(specified),
   sourcePolicy:'书中明说当时采用置闰法定阳五；当前固定拆补日期盘为阳四。',
   adoption:'不同定局政策分别保留，不把指定盘对应记为日期定局一致；配偶关系用神不移用于本人求职。'},
  {id:'KW-EMPLOYMENT-02',event:'判断领导任命对象及公布',sourceDate:'1998年正月十六18点',convertedDate:'1998-02-12T18:00',printedPages:[238,239,240],pdfPages:[272,273,274],
   datePlate:brief(appointment),adoption:'四柱、阳二及符使落宫关键字段对应；选择人选、方位与任命公布并非本人取得指定岗位的同一问题，不补入当前顺利路径。'},
  {id:'KW-EMPLOYMENT-03',event:'入党问事及另述出行灾祸',sourceDate:'1997-12-18 19:00',printedPages:[240,241,242],pdfPages:[274,275,276],
   datePlate:brief(membership),sourceSpecifiedPlate:brief(membershipSpecified),
   inconsistencies:['页241四柱写甲午日甲戌时，后文却称日干辛、时干己。','页241使用阳一，当前固定日期盘仍属冬至前阴四。','阳一指定盘可以对应书载天芮值符、死门值使落坤二，但不能解释日干辛与时干己的文本差异。'],
   adoption:'不猜改日期、日时干或局数以吻合已知结果；不扩充入党或事故预测，公开的事故日期推述不登记成预先给出的日期。'}
 ],
 checkedScope:'只核以上四柱、日期定局及符使关键字段。未宣称全盘、置闰算法或现实结果独立核验。',
 conclusion:'本节三例均不能直接作为本人文职求职新判式的验证；案例标题所属大类不等于相同事件、对象、定局政策与预测目标。',
 outcomeKnown:true,independentlyVerified:false,accuracy:null,validatedHit:null};
process.stdout.write(JSON.stringify(result,null,2)+'\n');
