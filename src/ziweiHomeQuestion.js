// Observable phases organize the user's question; none predicts an outcome.
export const ZIWEI_HOME_EVENT=Object.freeze({id:'home',label:'房产阶段',test:/买房|卖房|购房|交房|入住|房贷|住房贷款|房屋贷款|住房按揭|按揭买房|购房合同|房屋买卖合同|房屋合同|(?:房屋|房产|不动产)(?:的)?(?:买卖)?(?:能否|是否|能不能|会不会|能|会|可以|能够)?(?:完成|办理)?签约|房产证|不动产证|房屋所有权证|(?<!知识)产权(?:登记|证)|(?:房屋|房产|不动产|土地).{0,4}(?:登记|过户)/,required:'明确签约、房贷审批、实际放款、产权登记、权证领取、交付或入住。',separate:'贷款获批与实际放款、登记与领取权证、交付与入住分别看。',criterionExample:'例如：2027年3月房贷审批通过，2027年5月房贷实际放款；产权登记、交房和入住另写各自标准。'});
const stages=[['contract','房屋签约',/签约|购房合同|房屋合同|房屋买卖合同/],['loan-approval','贷款审批',/(?:房贷|贷款|按揭).{0,12}(?:审批|批复|批准|获批|批下来)|(?:审批|批复|批准).{0,6}(?:贷款|房贷)/],['loan-disbursement','实际放款',/放款|(?:贷款|房贷).{0,6}(?:发放|到账)|发放贷款/],['registration','产权登记',/(?<!知识)产权登记|不动产登记|房屋登记|房产登记|所有权登记|过户/],['certificate','权证领取',/房产证|不动产证|房屋所有权证|(?<!知识)产权证/],['handover','交付',/交付|交房/],['residence','入住',/入住|搬入/]];
export function homeStageRows(text=''){
 const rows=stages.filter(([, ,test])=>test.test(text)).map(([key,label])=>({key,label}));
 if(/贷款|房贷|按揭/.test(text)&&!rows.some(row=>row.key.startsWith('loan-')))rows.push({key:'loan',label:'贷款（环节未细分）'});
 return rows;
}
