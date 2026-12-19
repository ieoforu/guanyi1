export const ZIWEI_BASE_VERSION = 'GY-ZW-BASE-0.1.0';
export const ZIWEI_SOURCE_DATE = '2026-11-28';
export const WANG_BOOK_CATALOGUE=Object.freeze({
  title:'对外经济贸易大学图书馆馆藏书目',
  url:'https://opac.uibe.edu.cn/opac/book/11dbca628c08905d8afe628aee4ae9eb',
  author:'王亭之',publisher:'复旦大学出版社',date:'2013-06',pages:143,isbn:'9787309096651',
  bibliographyVerified:true,reproductionMatched:false,
  boundary:'馆藏记录确认同名出版物；当前168页网络重排文件与143页印本的版次及逐页对应尚未核定。',
});
export const ZIWEI_RESEARCH_SOURCES = [
  {
    id:'ZW-QUANSHU-850734', title:'《紫微斗数全书》卷二',
    identity:'维基文库固定转录版本 oldid=850734；底本刊年、版次尚未核定。',
    locator:'〈安身命例〉、〈安十二宫例〉',
    url:'https://zh.wikisource.org/w/index.php?oldid=850734&title=紫微斗數全書/全覽',
    evidenceKind:'primary-transcription',bibliographyVerified:false,transcriptionReviewed:true,facsimileReviewed:false,
    status:'转录已核对 · 书影与底本待核',
    boundary:'只供命身十二宫的研究试算，尚未认定为中州或飞星的正式采用规则。',
  },
  {
    id:'ZW-WANG-CATALOGUE-2013',title:'《安星法及推断实例》2013年出版书目',
    identity:'王亭之著，上海：复旦大学出版社，2013年6月，143页；ISBN 978-7-309-09665-1。',
    locator:'对外经济贸易大学图书馆馆藏记录，索书号 B992.3/W26。',
    url:WANG_BOOK_CATALOGUE.url,
    evidenceKind:'official-bibliography',bibliographyVerified:true,transcriptionReviewed:false,facsimileReviewed:false,
    status:'书目已核对 · 网络重排本与印本对应未核',
    boundary:WANG_BOOK_CATALOGUE.boundary,
  },
  {
    id:'ZW-LU-WANG-1986',title:'《紫微斗数讲义》三册',
    identity:'陆斌兆编著，王亭之补注；香港博益，1986。册名为《安星法》及《星曜性质》上、下。',
    locator:'香港公共图书馆「查良镛（金庸）文库」藏书目录中的三册记录。',
    url:'https://www.hkpl.gov.hk/tc/common/attachments/extension-activities/about%20us/Louis%20Cha%20%28Jin%20Yong%29%20Collection.pdf',
    evidenceKind:'official-bibliography',bibliographyVerified:true,transcriptionReviewed:false,facsimileReviewed:false,
    status:'书目已核对 · 正文待审读',
    boundary:'中州候选资料；目录记录不等于规则正文。陆氏正文与王氏补注将分别建条，具体排盘口径尚未冻结。',
  },
  {
    id:'ZW-LIANG-2018',title:'《草根性飞星紫微斗数：专论四化》',
    identity:'梁若瑜著；瑞成，二版，2018年8月书目记录；ISBN 978-957-785-859-7。',
    locator:'国家图书馆国际标准书号中心《新书书目》2018年8月。',
    url:'https://isbn.ncl.edu.tw/FCKEDITOR_UploadFiles/1536203592.pdf',
    evidenceKind:'official-bibliography',bibliographyVerified:true,transcriptionReviewed:false,facsimileReviewed:false,
    status:'官方书目已找到 · 版权页与正文待核',
    boundary:'梁若瑜体系的候选资料；ISBN书目不能证明具体规则。其他作者的同名「飞星紫微斗数」不合并使用。',
  },
];

const shared={method:'classical-research',scope:'base-palaces',sourceId:'ZW-QUANSHU-850734',status:'research-only',
  version:ZIWEI_BASE_VERSION,review:{transcription:true,facsimile:false,conditions:false,exceptions:false,methodCompatibility:false},
  nature:'calculation',requiredFacts:['lunarMonthConfirmed','regularMonth','hourBranchConfirmed'],
  exceptions:['闰月处理尚未核定；不产生唯一结果。','时辰不确定时逐个保留候选，不按候选数量换算概率。'],
  conflicts:'现代体系的采用方式、闰月与换日口径需独立核定，不从本转录推定。',
  interpretationBoundary:'只确定宫位，不推出性格、吉凶或具体事件。',
};
export const ZIWEI_BASE_RULES = [
  {...shared,id:'ZW-BASE-LIFE',title:'安命宫',locator:'卷二〈安身命例〉',
    original:'大抵人命俱從寅上起正月，順數至本生月止，又自人生月起子時逆至本生時安命，順至本生時安身。',
    explanation:'从寅宫把正月数作第一位，顺数至农历生月；把该宫数作子时，逆数至出生时辰，安命宫。',
    definitions:'地支顺序为子丑寅卯辰巳午未申酉戌亥；起点计作第一位，子时不额外移动。',
  },
  {...shared,id:'ZW-BASE-BODY',title:'安身宫',locator:'卷二〈安身命例〉',
    original:'假如正月生子時就在寅宮安身命，丑時逆轉丑安命，順去卯安身，寅時逆轉子安命，順至辰安身。',
    explanation:'仍从农历生月所在宫起子时，顺数至出生时辰，安身宫；身宫叠加在十二宫之一，不增加第十三宫。',
    definitions:'命宫与身宫共用同一个生月起点，二者按时辰移动的方向相反。',
  },
  {...shared,id:'ZW-BASE-TWELVE',title:'安十二宫',locator:'卷二〈安十二宫例〉',
    original:'安十二宮例 男女俱從逆轉切忌莫順去。一 命宮、二兄弟、三妻妾、四子女、五財帛、六疾厄、七遷移、八奴僕、九官祿、十田宅、十一福德、十二父母。',
    explanation:'命宫确定后，按地支逆序依次安其余十一宫。界面以「夫妻」对应旧称「妻妾」，以「交友」对应旧称「奴仆」。',
    definitions:'十二宫从命宫数起；图上方位固定，宫名随命宫位置移动，不随界面顺序硬排。',
  },
];

export const ZIWEI_QUESTION_EXAMPLES = [
  {id:'career',label:'填入事业示例',draft:{topic:'career',task:'event',questions:'2027年能否在目前的公司正式晋升？',period:'2027年1月1日至12月31日',criterion:'收到明确改变本人正式职级的书面通知；仅加薪、代理任职或平级调岗不算。',context:'教学用虚构提问，用于演示问题定义；没有实际命盘或结果。'}},
  {id:'romance',label:'填入感情示例',draft:{topic:'romance',task:'event',questions:'2027年能否开始一段双方确认的恋爱关系？',period:'2027年1月1日至12月31日',criterion:'双方明确确认恋爱关系；认识新人、单方好感或仅恢复联系不算。',context:'教学用虚构提问，用于演示问题定义；没有实际命盘或结果。'}},
];
