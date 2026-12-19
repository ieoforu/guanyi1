import {ziweiSourceIdentity} from './ziweiSourceIdentity.js';

// Observations belong to these exact downloaded bytes and their registered URL.
// They establish neither a print edition nor the correctness of any reading rule.
const documents=[
 {url:'https://vr-d.com/pdf-file/紫微斗数/安星法及推断实例_王亭之.pdf',sha256:'a9a559b395f2074acdadf141ed451329708b898a0b7f0b287259ef0cdcc5ea8d',filePages:168,
  observations:[
   {label:'题名与署名',value:'《安星法及推断实例》，王亭之著',locator:'PDF 文件第1、2页：封面、扉页',boundary:'仅记录文件内标注。'},
   {label:'出版机构标注',value:'复旦大学出版社',locator:'PDF 文件第2页：扉页',boundary:'扉页标注不能独立确认具体印本版次或 ISBN。'}
  ],pending:['完整版权页及其与本文件的对应关系','具体版次、印次与 ISBN','网络重排者及重排日期']},
 {url:'https://vr-d.com/pdf-file/紫微斗数/紫微斗数讲义_安星法_王亭之.pdf',sha256:'585d1210c17ad5036e2a49ba5677fe5e0c8fffcbc057bc107bc7edf015938809',filePages:99,
  observations:[
   {label:'题名与卷次',value:'《紫微斗數講義》①安星法',locator:'PDF 文件第1页：封面',boundary:'本次引用这份安星法文件，不表示其他卷已经核对。'},
   {label:'编著与补注署名',value:'陸斌兆編著，王亭之補註',locator:'PDF 文件第1页：封面',boundary:'陆氏正文与王氏补注仍按各段分别使用。'},
   {label:'序文署时',value:'八六年夏',locator:'PDF 文件第4页：序文末尾',boundary:'这是序文署时，不能作为本文件对应印本的出版日期。'},
   {label:'印刷页码示例',value:'178、179',locator:'PDF 文件第98页：图表下方',boundary:'一张文件页可含两张印刷页；此处不建立全书页码换算。'}
  ],pending:['完整版权页及其与本文件的对应关系','出版机构、具体版次、印次与 ISBN','封面丛书标记的准确释读及出版机构对应']}
];
for(const document of documents){for(const row of document.observations)Object.freeze(row);Object.freeze(document.observations);Object.freeze(document.pending);Object.freeze(document);}Object.freeze(documents);
const boundary='文件内标注不确认印本版次，也不改变章节、排盘规则或事件判法的核定状态。';
export function reviewZiweiSourceDocumentObservations(source){
 const {id,invalid}=ziweiSourceIdentity(source),document=documents.find(row=>row.url===id.url);
 if(!document)return null;
 const base={editionStatus:'unverified',bibliographyVerified:false,boundary};
 if(!id.sha256||invalid.includes('sha256')||id.sha256!==document.sha256)return {...base,status:'held',reason:!id.sha256?'当前引用缺少有效的文件 SHA-256，不能套用已检查文件的标注。':'当前引用的文件 SHA-256 与已检查文件不同，需重新检查对应文件。',observations:[],pending:[]};
 return {...base,status:'matched-file',reason:'当前引用与已检查文件的链接、SHA-256 对应；印本身份仍待核。',filePages:document.filePages,observations:document.observations,pending:document.pending};
}
