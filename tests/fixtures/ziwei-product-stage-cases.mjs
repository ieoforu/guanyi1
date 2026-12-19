export const productStageCases=[
 {id:'marry',topic:'marriage',subject:'婚姻',q:['能订婚吗','能完成婚姻登记吗'],c:['正式订婚','完成婚姻登记'],keys:['engagement','registration']},
 {id:'salary-payment',topic:'money',subject:'薪酬',q:['能收到工资发放通知吗','工资能全额实际到账吗'],c:['收到工资发放通知','工资全额实际到账'],keys:['notice','received']},
 {id:'family-communication',topic:'family',subject:'家庭沟通',q:['能和父母恢复联系吗','能完成家庭沟通吗'],c:['与父母恢复联系','完成家庭沟通'],keys:['contact','discussion']},
 {id:'family-care',topic:'family',subject:'家庭照护',q:['能确认家庭照护分工吗','能开始实际家庭照护吗'],c:['确认家庭照护分工','内开始实际家庭照护'],keys:['plan','start']},
 {id:'family-support',topic:'family',subject:'家庭资助',q:['父母资助能确认资助安排吗','父母资助款能全额实际到账吗'],c:['确认父母资助安排','父母资助款全额实际到账'],keys:['agreement','received']},
 {id:'business-start',topic:'business',subject:'经营启动',q:['能注册公司吗','能开业吗'],c:['完成注册公司','实际开业'],keys:['registration','opening']},
 {id:'partnership',topic:'business',subject:'合伙',q:['能签署合伙协议吗','合伙出资款能全额实际到账吗'],c:['签署合伙协议','合伙出资款全额实际到账'],keys:['agreement','capital']},
 {id:'business-performance',topic:'business',subject:'经营收支',q:['经营收入能确认吗','经营净利润能确认吗'],c:['确认经营收入','确认经营净利润'],keys:['revenue','net-profit']},
 {id:'business-exit',topic:'business',subject:'经营退出',q:['能签署退股协议吗','退股款能全额实际到账吗'],c:['签署退股协议','退股款全额实际到账'],keys:['agreement','funds-returned']}
];
export const phaseText=(parts,months=[3,5])=>parts.map((s,i)=>`2027年${months[i]}月${s}`).join('，');
