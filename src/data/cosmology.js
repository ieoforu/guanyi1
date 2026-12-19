// Display order follows 說卦: 震、巽、離、坤、兌、乾、坎、艮.
// South is at the top, as explicitly labelled in the diagram.
export const elements=[
 {name:'木',color:'#66d6a3',dim:'#0e4033',image:'枝叶舒展',verb:'木生火',control:'木克土'},
 {name:'火',color:'#ff8769',dim:'#60281f',image:'焰光升腾',verb:'火生土',control:'火克金'},
 {name:'土',color:'#e5bc67',dim:'#54451e',image:'大地承载',verb:'土生金',control:'土克水'},
 {name:'金',color:'#e0e8f4',dim:'#384456',image:'金石凝光',verb:'金生水',control:'金克木'},
 {name:'水',color:'#70b4ff',dim:'#15375d',image:'流水归藏',verb:'水生木',control:'水克火'}
];
export const generation=[[0,1],[1,2],[2,3],[3,4],[4,0]];
export const restraint=[[0,2],[2,4],[4,1],[1,3],[3,0]];
export const laterHeaven=[
 {name:'震',symbol:'☳',bits:[1,0,0],direction:'东',image:'雷',element:'木',color:'#63d79c',phrase:'帝出乎震'},
 {name:'巽',symbol:'☴',bits:[0,1,1],direction:'东南',image:'风',element:'木',color:'#8ac8a2',phrase:'齐乎巽'},
 {name:'离',symbol:'☲',bits:[1,0,1],direction:'南',image:'火',element:'火',color:'#ff856e',phrase:'相见乎离'},
 {name:'坤',symbol:'☷',bits:[0,0,0],direction:'西南',image:'地',element:'土',color:'#e6b75f',phrase:'致役乎坤'},
 {name:'兑',symbol:'☱',bits:[1,1,0],direction:'西',image:'泽',element:'金',color:'#e4dfc9',phrase:'说言乎兑'},
 {name:'乾',symbol:'☰',bits:[1,1,1],direction:'西北',image:'天',element:'金',color:'#ccdcf3',phrase:'战乎乾'},
 {name:'坎',symbol:'☵',bits:[0,1,0],direction:'北',image:'水',element:'水',color:'#71adf3',phrase:'劳乎坎'},
 {name:'艮',symbol:'☶',bits:[0,0,1],direction:'东北',image:'山',element:'土',color:'#c89b68',phrase:'成言乎艮'}
];
export const cosmologySources={bagua:'https://zh.wikisource.org/wiki/易傳/說卦',elements:'https://zh.wikisource.org/wiki/五行大義/2'};
