# 文献覆盖清单与校勘规范

**审计基线为 `79a695c`。此次能逐条复查的是仓库里的来源标注、表项、算法和测试。两本核心书的印本逐条校勘尚未开始。** 本次检索了仓库、可用资料目录和关联云盘中的作者名与书名。未取得三书的版权页、完整目录、正文或勘误。当前环境的网络许可不含教学站和书目站，以下外链按基线登记，未在线复核。代码的 `reviewed` 表示项目原有审读记录。

## 先按版本建档

| ID | 资料 | 能确认的范围 | 下一份应取得的证据 |
| --- | --- | --- | --- |
| L01 | 梁若瑜《飞星紫微斗数：十二宫六七二象》 | 任务指定核心书，书名暂据任务。版本、ISBN、章序、页码待核 | 版权页、目录、总则与宫星四化原文，逐条建立正文索引后才有覆盖分母 |
| L02 | 梁若瑜《飞星紫微斗数：道藏飞秘的逻辑与功法》 | 任务指定核心书。网页序文 W01 单列 | 版次、正文技法、例外、原图及按步推演的命例，核对序文与正文的范围 |
| Z00 | 张世贤《飞星紫微斗数：独门心法》 | 辅助教学书，书目及印本待核 | 核作者、版次、页码和教学顺序，建网页与印本对照 |
| L03 | 梁若瑜《草根性飞星紫微斗数：专论四化》 | 仓库已有 `ZW-LIANG-2018`，瑞成二版，2018 年 8 月，ISBN 978-957-785-859-7 | 只作候选书目，单独查版权页、正文和异版关系。[登记位置](../../src/data/ziweiResearch.js) · [馆目线索](https://isbn.ncl.edu.tw/FCKEDITOR_UploadFiles/1536203592.pdf) |
| G01 | 观易产品规则 | 选题、筛选、路径去重、缺资料处理、输出预算、现代情境 | 记代码版本与测试，取象单列，作者条文不能用产品文案补足 |
| O01 | 其他传承资料 | 预留类别，本版无可据以采用的新条目 | 先核署名、传承关系、原始出处和版本 |

核对顺序为梁氏原著、梁氏署名文章、张氏教学、其他传承、观易现代取象。顺序用于安排核查。冲突时并列保留版本、定位、适用条件与各自计算结果，由人工记录取舍。无裁决就暂停争议释义。只有书名、目录或二手摘要的条目只进研究清单。

## 代码实际引用的文献

下列 27 个不同网址包括 25 个教学站页面和 2 个软件资料页。每行给出检索定位。同页可以对应多项条文，按定位细分引用，不按链接出现次数重复计证。W01 是网页所载署名序文，W02 和 W03 是网站归于梁氏心得栏的材料，T 组是网页引文，Z 组是张氏教学。T 组的 P 编号只标识网页转录标记，印本页码一律留空。

| ID | 网址与来源 | 定位和采用范围 |
| --- | --- | --- |
| W01 | [所载梁若瑜署名《道藏飞秘》序](https://www.transtar-csft-liang.url.tw/product_cg215560.html) | 第三节多宫位串联释象的置产段，署戊子初夏。仅取必要及可参酌宫位 |
| W02 | [斗数一得第四篇](https://www.transtar-csft-liang.url.tw/hot_118554.html) | 正文第四节乙，再度转忌的直接来忌条件，排除页头第一篇摘要 |
| W03 | [斗数一得第五篇](https://www.transtar-csft-liang.url.tw/hot_118555.html) | 正文五迁移与父母，甲禄、乙忌各十一项。迁移自化待核 |
| T01 | [P42 流年踏酉](https://www.transtar-csft-liang.url.tw/hot_165380.html) | 乙酉年取本命酉宫干的例子，仅核年度定位 |
| T02 | [P64 少小限](https://www.transtar-csft-liang.url.tw/hot_189809.html) | 问题一，第二限前借夫妻原位、父母观察起点 |
| T03 | [P113 流年取干](https://www.transtar-csft-liang.url.tw/hot_223981.html) | 97 年踏子取壬，所踏宫干与年度天干分列 |
| T04 | [P130 正月与初一](https://www.transtar-csft-liang.url.tw/hot_239585.html) | 本命寅宫宫名、流年同名宫起正月，流月下一宫起初一 |
| T05 | [P133 动盘与本命](https://www.transtar-csft-liang.url.tw/hot_243371.html) | 后半问答，我他宫、财兄田方向、交友忌生年禄但书 |
| Z01 | [独门心法班 02 名词解释](https://www.transtar-csft-liang.url.tw/hot_117577.html) | 天干四化口诀，名词解释 3–7、28–32，天地人三盘 2、5–7，分条引用 |
| Z02 | [转忌与追忌示例](https://www.transtar-csft-liang.url.tw/hot_195757.html) | 纲要四、七、八与技巧，壬年例第 1–7 步，尤其第 4 步回溯。排除页头甲年摘要 |
| Z03 | [凶化串连逻辑纲要](https://www.transtar-csft-liang.url.tw/hot_234680.html) | 正文 2017-05-29 第三至八项及技巧，定位四式、入体、对宫与出口 |
| Z04 | [第 5–6 节](https://www.transtar-csft-liang.url.tw/hot_118673.html) | 禄转忌、同曜追禄、追权与停转，范围外来源单列 |
| Z05 | [独门心法 10 论命要领](https://www.transtar-csft-liang.url.tw/hot_119161.html) | 格局示例 1、2、3、5 及根器才华、性格相关段，区分主用与论禄搭桥 |
| Z06 | [11-1 事业禄](https://www.transtar-csft-liang.url.tw/hot_162461.html) | 事业禄十二落宫、自化及生年禄坐事业 |
| Z07 | [11-2 事业权](https://www.transtar-csft-liang.url.tw/hot_125101.html) | 十二小节、生年权、权不得单独转忌。田宅条标题与导语不一致 |
| Z08 | [11-3 事业科](https://www.transtar-csft-liang.url.tw/hot_124300.html) | 落宫、自化、生年科与科单独转忌限制 |
| Z09 | [11-4 事业忌](https://www.transtar-csft-liang.url.tw/hot_163604.html) | 落宫、自化与生年忌坐事业。限直接联系 |
| Z10 | [08-1 田宅禄](https://www.transtar-csft-liang.url.tw/hot_149963.html) | 十二落宫。交友项后半源宫混写 |
| Z11 | [08-3 田宅科](https://www.transtar-csft-liang.url.tw/hot_119122.html) | 落宫、自化与家庭、财产、居住，科不能独转 |
| Z12 | [14-1 父母禄](https://www.transtar-csft-liang.url.tw/hot_170112.html) | 落宫、自化及学习教育段。排除页头命科摘要 |
| Z13 | [14-3 父母科](https://www.transtar-csft-liang.url.tw/hot_170156.html) | 各落宫及生年科坐父母，科不能独转 |
| Z14 | [04-1 命宫禄](https://www.transtar-csft-liang.url.tw/hot_132986.html) | 仅取命禄入夫妻小节 |
| Z15 | [12-1 夫妻禄](https://www.transtar-csft-liang.url.tw/hot_165521.html) | 夫妻化禄十二落宫及自化 |
| Z16 | [生年忌坐十二宫](https://www.transtar-csft-liang.url.tw/hot_132706-cn.html) | 第三堂第四单元子女坐生年忌段，少数人共同经营的限定 |
| Z17 | [子女化权](https://www.transtar-csft-liang.url.tw/hot_171780.html) | 第十五堂第二单元生年权坐子女 6、8 和子女权入命 1、3、5。串连附加条件待核 |
| S01 | [软件本命框架](https://docs.iztro.com/learn/setup) | 定寅首诀、定十二宫诀，核借用框架自洽 |
| S02 | [软件运限](https://docs.iztro.com/learn/horoscope) | iztro 2.6.5 的年龄、童限、大限、查询参数，作为软件对照 |

软件四化表、转录表和王氏补注另见 [ziweiTransformations.js](../../src/data/ziweiTransformations.js) 与 [ziweiLuMutagens.js](../../src/data/ziweiLuMutagens.js)。页面由谁托管、谁署名、哪本书哪一版是三个字段。现有 `zhang-reference` 将若干网页来源归到同一展示组，迁移时要保留上述区别。

## 统一记录规范 v1

[规则矩阵](rules.md)给出现状。下表约定后续入库的最小字段，同一规则不同版次各有一条修订记录。缺失值写 `null` 并给理由，不能用 0 页、空字符串或“未见”代替未检查。

| 记录 | 必填内容与约束 |
| --- | --- |
| 文献 `source` | `sourceId, kind, title, author, host, edition, isbn, url, chapter, section, printedPages, filePages, webLocator, verification, reviewedBy, reviewedAt`。页段用首末页，正文与书目分别核。可定位网页用标题、段落与版本日期。记录证据摘要及可用校验值，正文不进仓库 |
| 规则 `rule` | `ruleId, revision, method, sourceRefs[], layer, topic, roles, match, requires[], excludes[], limits[], exceptions[], stop[], outputs[], conflicts[], implementation[], review, release`。`sourceRefs` 必带 ID、具体定位和作用。每项例外写触发、优先级与改变的输出。适用层、来源宫、宫干、承化星、四化、落宫明确，未知条件不当作满足 |
| 计算 `fact` | `candidateId, profileVersion, tableVersion, originLayer, queryKey, originId, edgeId, from, stem, star, kind, to, branch, role, prefix[], carrierIds[], state, reason`。宫位用本命地支加当层宫名。生年独立，动盘映射引用原始边。传递、来源、出口、共路和派生读法分角色 |
| 冲突 `conflict` | `id, alternatives[], scope, evidence[], decision, rationale, reviewer, supersedes`。每个备选保留独立出处。未裁决时保存位置和备选，冻结争议释义。不能按票数选择 |
| 命例 `case` | `caseId, kind, sourceRefs[], input, profileVersion, expectedSteps[], excludedSteps[], expectedStop, expectedState, testFile, testName, runCommit, result`。原书例、网页例、合成盘、独立盲例分开。缺原图输入只能做条件复核。每步写前序、来源、准入、出口与排除理由 |
| 验收 | 来源状态分未研究、书目、网页定位、已核正文、冲突。工程进度分未实现、部分实现、已实现、存在错误。测试分未执行、通过、失败和跳过。发布分研究、仅位置、暂缓、获准。测试通过不能自动提升文献或发布状态 |

**填写示例**。`ZHANG-CAREER-POWER-田宅@79a695c` 归于教学参考，定位 Z07 的事业权入田宅小节，印本页码未知。条件是图完整、本命官禄宫干化权、承化星原位落田宅。输入另记星名与地支。标题和编号指田宅，导语指财帛，冲突 C01 未裁决。只输出路径和争议说明，禁用解释、续飞和应期。合成例 `V1-0502` 见[审计报告](audit.md)，相关用例 `tests/ziwei-feixing-career-facts.test.mjs` 的“保留方向、重合、缺少直接路径和课件暂缓条件”。基线已实现停用分支，文献状态仍为冲突。
