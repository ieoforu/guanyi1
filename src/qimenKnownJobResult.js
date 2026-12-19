// Finite expressions of an observed acquisition/decision. Application,
// contact and interview invitations are not evidence of an acquisition.
const gap='(?:(?!未|没|不|无法|能否|是否|可否|将|会|可能|准备)[^，,。；;！？?\\n]){0,12}';
const acquisition=new RegExp('(?:已经|已)(?:获得|获|得到|取得|拿到)'+gap+'(?:录用|offer|工作|岗位)(?!资料|介绍|信息|描述|机会|申请)','i');
const notification=new RegExp('(?:已经|已)(?:收到|收到了|接到|接到了)'+gap+'(?:录用通知|录用函|offer)','i');
const signed=new RegExp('(?:已经|已)(?:签订|签署|签下|签了|签)'+gap+'(?:劳动合同|聘用合同|就业协议|合同)','i');
const direct=/(?:已经|已)(?:被)?(?:正式|确定)?录用|(?:已经|已)(?:明确|确认)?(?:被|遭)?(?:落选|拒绝|不予录用)|已明确(?:未录用|未能取得)|明确(?:通知|回复|告知)(?:我|本人|我们)?(?:不予录用|未录用|不录用)|(?:录用|offer|工作|岗位)[^，,。；;！？?\n]{0,8}(?:已(?:经)?确定|已拿到|已得到)/i;
export function hasKnownJobResult(text){return acquisition.test(text)||notification.test(text)||signed.test(text)||direct.test(text);}
