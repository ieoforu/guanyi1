// SQ-2011 p.102: Later-Heaven opposite palace numbers sum to ten.
// p.197 and p.202 do not supply a uniform cross-category rule for 2/8.
const opposite={1:9,9:1,8:2,2:8,3:7,7:3,4:6,6:4};
const sourceRefs=[{sectionId:'SQ-PALACE-OPPOSITION',sourceId:'SQ-2011',printedPages:[102,146,190,197,202],pdfPages:[120,164,208,215,220]}];
export function analyzeJobPalaceOpposition(work,self){
 if(!opposite[work.palace]||!opposite[self.palace])throw new Error('宫位对冲只检查已定位的外八宫，不以中五凑合十。');
 const geometric=opposite[work.palace]===self.palace;
 const pending28=geometric&&[2,8].includes(work.palace);
 return {version:'GY-QM-PALACE-OPPOSITION-0.1',geometric,adopted:pending28?null:geometric,
  facts:[`${work.label}在${work.palaceName}宫，${self.label}在${self.palaceName}宫；${geometric?'属后天八卦方位对冲':'不属后天八卦方位对冲'}`,
   ...(pending28?['二八均属土，五行比和与方位对冲分别保留。正文197页调动例按对冲解释，202页卖货另有反吟限制；这些分类口径尚未统一到本人求职，本条采用待核。']:
   [geometric?'方位对冲与五行相克方向是两项事实，不互相覆盖。':'本条仅检查两个角色的现落宫，不把六甲旬支与宫含支的相冲移入此项。'])],
  sourceRefs:structuredClone(sourceRefs),boundary:'这里不判断工作调动、卖货盈亏或应期；方位对冲也不等于本人不得天时地利。'};
}
