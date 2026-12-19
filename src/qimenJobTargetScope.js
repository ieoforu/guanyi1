// Finite scope recognition for the explicitly selected self/civil method.
// Context mentioning relatives or colleagues is not itself a target change.
const party='(?:(?:我(?:的)?)?(?:丈夫|妻子|老公|老婆|儿子|女儿|父亲|母亲|爸爸|妈妈|朋友|同学|同事|弟弟|妹妹|哥哥|姐姐|侄子|侄女|外甥女|外甥|客户|学生|家人)|他们|她们|他|她)';
const gap='(?:(?!我|本人|自己|帮我|替我|为我|给我|让我|推荐我|介绍我)[^，,；;。！？?\n]){0,16}';
const acquisition='(?:得到|取得|获得|拿到|求得|找到|应聘|求职|被录用|被聘用|获聘|入职)';
const thirdSubject=new RegExp(party+gap+acquisition+'[^，,；;。！？?\n]{0,14}(?:工作|岗位|职位)|'+party+gap+'(?:被录用|被聘用|获聘)');
const thirdObject=new RegExp('(?:录用|聘用|录取)(?:了|的是|的会是)?'+party);
const plural=/(?:我们(?:俩|两人|两个)?)(?!公司|单位|企业)(?:(?!录用我)[^，,；;。！？?\n]){0,12}(?:取得|获得|得到|被录用|求职)/;
export function analyseJobTargetScope(question='',success=''){
 const issues=[];
 for(const [source,text]of [['question',question],['success-criterion',success]]){
  const add=(id,detail,plain)=>issues.push({id,source,detail,plain});
  if(thirdSubject.test(text)||thirdObject.test(text)||plural.test(text)||/代问|替(?:他|她|别人|人)问/.test(text))add('JOB-OTHER-PERSON','本题或成功标准明确涉及他人或多人求职；当前方法只登记本人文职求职，不将本人日干或年命路径移作他人。','当前选择的是本人求职。替家人、朋友或多人问工作，需要另行核定谁是求职者、用什么位置观察；不能把你的条件当成他们的条件。');
  if(/武职|军职|军官岗位|军官职位|参军|入伍/.test(text))add('JOB-NONCIVIL-SCOPE','本题涉及武职或参军入伍，不在本人文职工作及开门取用的已核范围内。','文职求职与武职、参军入伍需要分别判断。当前选择的文职方法不能代答，也不会自动改用另一套符号。');
  if(/晋升|升职|晋级|评职称|职称评定|职称晋升/.test(text))add('JOB-PROMOTION-SCOPE','晋升、职称与取得所问工作是不同事项，当前未登记对应完整方法。','拿到一份工作，与升职或评上职称是不同结果。当前总体求职条件不能回答晋升或职称结果。');
  if(/调动|调任|调岗|转岗|借调|调入|调往|调去/.test(text))add('JOB-TRANSFER-SCOPE','工作调动或岗位调整与取得所问工作的总体路径不同。','单位调动、转岗或借调需要另外判断；当前不能用取得工作的总体条件代答调动是否成功。');
  if(/面试|书面|通知|背调|入职|签约|合同|offer|转正|续约/i.test(text))add('JOB-STAGE-SCOPE','本题或成功标准涉及具体招聘或任职环节，总体取得工作的路径不能代答。','取得工作的总体机会，与面试通过、正式通知、签合同、完成背调、实际入职、转正或续约是不同结果，当前尚未核定所问环节的完整方法。');
 }
 return {version:'GY-QM-JOB-TARGET-SCOPE-0.1',issues,boundary:'仅识别已列明的对象与事项表达，不声称完成所有多主体、否定或复杂语境的理解；不从关键词自动选用另一套方法。'};
}
