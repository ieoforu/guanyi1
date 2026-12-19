import {LU_WANG_GROUND_SOURCE} from '../ziweiLuGround.js';
export const LU_BODY_MUTAGENS=Object.freeze(Object.fromEntries(Object.entries({
 甲:['廉贞','破军','武曲','太阳'],乙:['天机','天梁','紫微','太阴'],丙:['天同','天机','文昌','廉贞'],丁:['太阴','天同','天机','巨门'],戊:['贪狼','太阴','右弼','天机'],
 己:['武曲','贪狼','天梁','文曲'],庚:['太阳','武曲','太阴','天同'],辛:['巨门','太阳','文曲','文昌'],壬:['天梁','紫微','左辅','武曲'],癸:['破军','巨门','太阴','贪狼'],
}).map(([k,v])=>[k,Object.freeze(v)])));
// The annotation identifies the disputed 戊/庚/壬 rows and its chosen 科 stars.
// Keep the rest of the body table, explicitly recording this derivation.
export const WANG_ANNOTATED_MUTAGENS=Object.freeze(Object.fromEntries(Object.entries(LU_BODY_MUTAGENS).map(([stem,row])=>[stem,Object.freeze(row.map((s,i)=>i===2?({戊:'太阳',庚:'天府',壬:'天府'}[stem]||s):s))])));
export const LU_WANG_MUTAGEN_SOURCES=Object.freeze({
 body:{...LU_WANG_GROUND_SOURCE,id:LU_WANG_GROUND_SOURCE.id+'-MUTAGEN-BODY',title:'陆氏正文四化表',locator:'PDF第48—49页，印刷79—81页〈安化禄化权化科化忌四化星〉',distinction:'正文完整列十干四化与口诀，本项独立转录40项。'},
 annotation:{...LU_WANG_GROUND_SOURCE,id:LU_WANG_GROUND_SOURCE.id+'-MUTAGEN-NOTE',title:'王氏补注采用的四化表',locator:'PDF第50页，印刷83页王氏补注',distinction:'补注明确讨论戊、庚、壬三干争议，并说明仍据师说：太阳／天府／天府化科；其余项沿本节正文保留。旁列闽派、北派说法不混入所采用表。'},
});
