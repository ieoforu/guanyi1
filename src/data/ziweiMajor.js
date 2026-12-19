export const ZIWEI_MAJOR_VERSION='GY-ZW-MAJOR-0.1.0';
export const ZIWEI_MAJOR_PROFILE='wang-network-copy-research-v1';
export const ZIWEI_HEAVENLY_STEMS=Object.freeze(['甲','乙','丙','丁','戊','己','庚','辛','壬','癸']);
export const ZIWEI_MAJOR_SOURCE={
  id:'ZW-WANG-NET-A9A559B3',title:'《安星法及推断实例》网络重排本',
  identity:'文件封面及扉页标注王亭之著、复旦大学出版社；未见完整版权页，具体版次与重排者尚未核定。',
  locator:'PDF第35—45页：宫干、五行局、紫微掌诀、天府及十四正曜。此文件未提供可核对的印刷页码。',
  url:'https://vr-d.com/pdf-file/紫微斗数/安星法及推断实例_王亭之.pdf',
  sha256:'a9a559b395f2074acdadf141ed451329708b898a0b7f0b287259ef0cdcc5ea8d',
  evidenceKind:'unverified-reproduction',bibliographyVerified:false,transcriptionReviewed:true,facsimileReviewed:false,
  status:'指定重排页已逐页核对 · 出版版本未核',
  boundary:'用于有限基础算法研究；不等于中州全套排盘及解释已经核定，更不将其算法认定为梁氏飞星规则。原文件不随网页分发。',
};
export const ZIWEI_MAJOR_RULES=[
  {id:'ZW-MAJOR-STEMS',title:'按生年干定宫干',pages:[35],explanation:'从寅宫起相应天干，沿地支顺排十二宫；子丑在这轮排列的末端，不能直接按地支数组下标减两位。'},
  {id:'ZW-MAJOR-BUREAU',title:'由命宫干支纳音定五行局',pages:[36,37],explanation:'取命宫的干支纳音五行，换为水二、木三、金四、土五、火六局。纳音名称采用现有固定版本历法库，五行局对照另按重排表核查。'},
  {id:'ZW-MAJOR-ZIWEI',title:'按出生日与局数定位紫微',pages:[39,40,41,42,43],explanation:'生日除局数，保留商和余数；余数为零时寅宫起商数，余数非零时从已核对的余数落宫继续顺移商数。'},
  {id:'ZW-MAJOR-TIANFU',title:'沿寅申轴定天府',pages:[43,44],explanation:'紫微与天府沿寅申轴对应。寅申同位，子辰互换等；这不是固定沿地支加六位的对宫。'},
  {id:'ZW-MAJOR-GROUPS',title:'分两系安十四主星',pages:[44,45],explanation:'紫微系逆行，天府系顺行；按各自间隔排列六颗与八颗主星。只输出位置，不附加庙旺、四化或断语。'},
].map(rule=>({...rule,version:ZIWEI_MAJOR_VERSION,method:ZIWEI_MAJOR_PROFILE,sourceId:ZIWEI_MAJOR_SOURCE.id,status:'research-only',formalEligible:false}));
// Remainder locations read from PDF pages 39–42, in 子=0 coordinates.
export const ZIWEI_REMAINDER_BRANCHES=Object.freeze({
  2:Object.freeze([2,1]),3:Object.freeze([2,4,1]),4:Object.freeze([2,11,4,1]),
  5:Object.freeze([2,6,11,4,1]),6:Object.freeze([2,9,6,11,4,1]),
});
export const ZIWEI_MAJOR_GROUPS=Object.freeze([
  {id:'ziwei',anchor:'紫微',direction:-1,stars:[['紫微',0],['天机',1],['太阳',3],['武曲',4],['天同',5],['廉贞',8]]},
  {id:'tianfu',anchor:'天府',direction:1,stars:[['天府',0],['太阴',1],['贪狼',2],['巨门',3],['天相',4],['天梁',5],['七杀',6],['破军',10]]},
]);
export const ZIWEI_COLLATION_NOTES=[
  {sourceId:'ZW-QUANSHU-850734',locator:'卷二〈六十花甲子纳音歌〉',issue:'转录出现「甲戊乙亥」及「戊戌已亥」等疑字。甲戊不是一个天干地支组合，已也不是地支。',handling:'保存疑点；本轮不把该转录段直接解析成纳音表。'},
  {sourceId:ZIWEI_MAJOR_SOURCE.id,locator:'PDF第2—5页及文件整体',issue:'可核对标注的书名、作者及部分重排正文，完整版权页缺失。',handling:'固定文件SHA-256和PDF物理页码，研究使用，不标为出版版次已核。'},
  {sourceId:'IZTRO-2.6.5',locator:'lib/star/location.js 的算法注释',issue:'示例文字出现「18÷8=3」，与同段火六局及实际代码不一致。',handling:'仅将可执行计算作软件对照；不复制注释作为规则或书证。'},
];
