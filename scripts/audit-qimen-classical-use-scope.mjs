// Record a manual image reading against an identified PDF. Hash checks prove
// file identity only; they do not automate paleography or outcome validation.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import witnesses from '../src/data/qimenWitnesses.json' with {type:'json'};
const pdfPath=process.argv[2];
if(!pdfPath)throw new Error('请传入本地遁甲演义卷三PDF路径；公版扫描原件不随脚本重复打包。');
const hash=crypto.createHash('sha256').update(fs.readFileSync(pdfPath)).digest('hex');
const source=witnesses.sources.find(s=>s.id==='SK-SSID-3');
assert.equal(hash,source.sha256);
const result={schema:'GY-QM-CLASSICAL-USE-SCOPE-1',source:{id:source.id,sha256:hash,title:source.title,pdfPages:[5,6,7,8,9],edition:source.edition},
 evidenceType:'人工目视指定PDF页；脚本仅复核所用PDF摘要及整理结论，不声称自动校勘。',
 observations:[
  {pdfPages:[5,6],object:'天蓬、天芮等星的用事描述',finding:'按作战、安抚、求学、出行、修造等具体活动分述，并有季节及其他符号配合要求。',adoption:'星名不能单独代替所问事件的成败结论。'},
  {pdfPages:[7,8],object:'天辅、天禽、天心的条目',finding:'条文并列不同用途，并将季节、主客及其他条件附在相应用途中。',adoption:'某一活动的宜忌或例外，不自动转给现代招聘录用问题。'},
  {pdfPages:[9],object:'天柱、天任的条目',finding:'同一星的条目包含不同活动的宜忌；天任段涉及求官，同时另列移徙、筑室的限制。',adoption:'求官用事提示不是当前本人求职负向前提的完整计算定义。'}
 ],
 unresolved:['这批书影没有为主本190页的“本人不得天时地利”提供可直接替换的完整现代求职判式。','未完成底本及影印刊记鉴定，不能宣称该扫描是所有传本的唯一标准。','本次只核指定页，未宣称古籍全文没有其他相关条文。'],
 decision:'保留为用途范围的旁证，不改变主本体系、九星旺衰采用表、求职成败规则或现有旬空及格局门槛。',
 ruleAdopted:false,forecastAdded:false,accuracy:null};
process.stdout.write(JSON.stringify(result,null,2)+'\n');
