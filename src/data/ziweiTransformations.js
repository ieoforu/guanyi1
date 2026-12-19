import {ZIWEI_MAJOR_SOURCE} from './ziweiMajor.js';
export const ZIWEI_TRANSFORMATION_VERSION='GY-ZW-TRANSFORM-REVIEW-0.1.0';
export const ZIWEI_TRANSFORMATION_KINDS=[
  {name:'禄',label:'化禄',meaning:'增加与投入'},
  {name:'权',label:'化权',meaning:'掌握与责任'},
  {name:'科',label:'化科',meaning:'呈现与名声'},
  {name:'忌',label:'化忌',meaning:'关注与牵挂'},
];
// Only this identified reproduction, not a claim about all Zhongzhou authors.
const freezeRows=table=>Object.freeze(Object.fromEntries(Object.entries(table).map(([stem,stars])=>[stem,Object.freeze(stars)])));
export const ZIWEI_REPRODUCTION_TRANSFORMATIONS=freezeRows({
  甲:['廉贞','破军','武曲','太阳'],乙:['天机','天梁','紫微','太阴'],
  丙:['天同','天机','文昌','廉贞'],丁:['太阴','天同','天机','巨门'],
  戊:['贪狼','太阴','太阳','天机'],己:['武曲','贪狼','天梁','文曲'],
  庚:['太阳','武曲','天府','天同'],辛:['巨门','太阳','文曲','文昌'],
  壬:['天梁','紫微','天府','武曲'],癸:['破军','巨门','太阴','贪狼'],
});
export const ZIWEI_SOFTWARE_TRANSFORMATIONS=freezeRows(Object.fromEntries(Object.entries(ZIWEI_REPRODUCTION_TRANSFORMATIONS).map(([stem,stars])=>[stem,stars.map((name,i)=>i===2?({戊:'右弼',庚:'太阴',壬:'左辅'}[stem]||name):name)])));
export const ZIWEI_TRANSFORMATION_SOURCES={
  reproduction:{...ZIWEI_MAJOR_SOURCE,locator:'PDF物理第49页〈安四化星诀〉；页面已视觉核对，印刷出版版次仍未核定。'},
  software:{id:'IZTRO-2.6.5-DEFAULT-MUTAGEN',title:'iztro 2.6.5 默认四化表',url:'https://registry.npmjs.org/iztro/2.6.5',locator:'固定包 lib/data/heavenlyStems.js；配置 mutagens={}，未使用自定义覆盖。',kind:'software-reference',bibliographyVerified:false},
};
