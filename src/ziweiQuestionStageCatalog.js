// Existing product vocabulary only; no traditional rules or event outcomes.
export const ZIWEI_PRODUCT_STAGE_SUBJECTS=Object.freeze({marry:'婚姻','salary-payment':'薪酬','family-communication':'家庭沟通','family-care':'家庭照护','family-support':'家庭资助','business-start':'经营启动',partnership:'合伙','business-performance':'经营收支','business-exit':'经营退出'});
export const ziweiQuestionStageSubject=id=>({exam:'学业',move:'迁移',home:'房产',...ZIWEI_PRODUCT_STAGE_SUBJECTS}[id]||'本事件');
