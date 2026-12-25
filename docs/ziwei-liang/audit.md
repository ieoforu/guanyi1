# 观易梁氏飞星 V1 功能审计

**结论**　现有代码已经具备本命宫干图、有限体用串联及运限位置复核能力。最需要先补的是盘面来源和解释范围。教学四化表可独立复算，但星位、局数、出生口径及部分查询前提仍共享现有候选。V2 需要显式适配层。对外能用的飞星 AI 范围限于职责和薪酬两类问题。

## 基线及检查范围

对 `ieoforu/guanyi1` 执行 `git fetch origin main`，起始工作区干净。`HEAD` 与 `origin/main` 同为 `79a695c63bfbda6387b8e906798134291bdaef68`。专业排盘常量 `GY-ZW-1.220.0`，引擎 `iztro@2.6.5`，工作分支 `work`。专项 V1 单独计版。相关历史按时间先后如下。

| 提交 | 对审计的意义 |
| --- | --- |
| `902c7e5` | `GY-ZW-1.217.0` 发布，存有转禄、体用、运限等研习逻辑 |
| `d2e078c` | 私人工作台、WebAuthn、限额和解盘接口 |
| `9b60425` | 星曜组合、格局制约、三层四化 |
| `603b3b4`、`dc2ef38` | 杂曜与辅煞亮度显示、表格对照 |
| `e6f5222` | 盘面引用、四化分层与解盘输出检查 |
| `79a695c` | 本命宫干参考接入职责和薪酬问答 |

[规则矩阵](rules.md)逐项关联全部 `src/ziweiFeixing*.js` 34 个模块与 `tests/ziwei-feixing*.test.mjs` 28 个测试文件。下文补齐 18 个 `ZiweiFeixing*.tsx`、非同名前后端入口、文献与集成测试。`node scripts/audit-ziwei-liang.mjs --json` 可从仓库根导出文件全名、六套体用、118 条具名落宫规则和定位。脚本离线执行，不读取档案或 API 密钥。

## 从排盘到解释

| 环节 | 实际处理 | 需保留的边界 |
| --- | --- | --- |
| 用户输入 | [ziweiHistory.js](../../src/ziweiHistory.js) 默认真太阳时、换日比较、`zhongzhou`、软件四化表。专业入口可以选 `default` | 软件算法选项不代表作者体系认证 |
| 本命 | [ziweiProfessionalChart.js](../../src/ziweiProfessionalChart.js) 处理候选与星表，[ziweiEngine.js](../../src/ziweiEngine.js) 建本命及查询实例。本命以 `yearDivide` 对齐相关年界 | 太阳时校正、夏令时、闰月、时辰、局数、安星位置和候选分歧都来自上游。直接换四化表不能解决安星差异 |
| 飞化 | [ziweiFeixing.js](../../src/ziweiFeixing.js) 从各宫实坐主辅星查找 15 颗承化星，逐宫按 Z01 查表。生年以本命年干另算 | 图校验 48 条宫干边和独立 4 条生年边。`frame.year` 与 `reference.natal` 单独看状态，图可查不代表生年可用 |
| 引用 | [ziweiReadingSources.js](../../src/ziweiReadingSources.js) 先在各自产出中绑定引用，[ziweiTopicSynthesis.js](../../src/ziweiTopicSynthesis.js) 用 ID 归并，[ziweiEvidenceRoles.js](../../src/ziweiEvidenceRoles.js) 保留每条判断的角色 | 同一来源缺引用时，另一来源有同名 ID 也不能替补。汇总表用首个同 ID 事实，跨盘复用前还需校验身份与内容 |
| 研习 | [ziweiTopicReading.js](../../src/ziweiTopicReading.js) 汇总专题、短限、年限、动盘、两段关系和同曜禄忌。[ziweiMethodViews.js](../../src/ziweiMethodViews.js) 保留王氏、张氏视图和观易整理标签 | 张氏展示组还含网站所载梁氏引文。不同字段分别记录内容作者与载体 |
| 取舍 | `ziweiTransformationScopes` 比较同一天干三表，`ziweiFlowMethodReview` 比较短限公式，`ziweiMethodChoices` 保留冲突，`crossMethodStatus` 为 `held` | 同干对照与动盘所踏宫干是两个问题。当前未授权跨体系应期裁决 |

**隔离实验**　男，1990-06-15 12:00，北京标准时输入和计算，午夜换日。只把 `software` 改为 `transcription`，48 条飞化边深比较相同，当前表差异记录变化。另改 `algorithm` 为 `default`，本例落支变化 0 条。该对照只说明本例结果。源码仍依赖由算法生成的候选。`ziweiWangLectureTerms.js`、`ziweiWangLectureHour.js` 也调用 `reviewFeixingFrame` 核通用宫序。未来不能把梁氏专有判法直接塞进这个共享校验器。

| 化科天干 | Z01 与现有软件表 | 现有转录表与指定王氏补注表 |
| --- | --- | --- |
| 戊 | 右弼 | 太阳 |
| 庚 | 太阴 | 天府 |
| 壬 | 左辅 | 天府 |

两组在上述三格以外的 37 个格子相同。同干可能出现在两宫，按宫列出的差异行数可以大于差异格数。具体数据源见[文献清单](sources.md)。

## 体用、合流与重复检查

六项配置出自 [Profiles](../../src/ziweiFeixingProfiles.js)，各自保留配置 ID。同一组体用有三种不同用途，鉴别条件首先是问题和出处。

| 题目与 ID | 体 | 主用 | 论禄搭桥或另参 | 来源 |
| --- | --- | --- | --- | --- |
| 事业成就 `career-achievement` | 兄弟 | 命、福、迁 | 疾、夫、兄、父、友、官、财、子、田 | Z05 |
| 学历 `study` | 父母 | 命、福、迁 | 疾、友、官、田 | Z05 |
| 壬年家道示例 `family` | 田宅 | 命、福、迁 | 仅复核指定例 | Z02 |
| 家道背景 `family-background` | 田宅 | 命、福、迁 | 疾、夫、兄、父 | Z05 |
| 后天财产 `earned-wealth` | 田宅 | 命、福、迁 | 疾、夫、兄、父、财、官、友 | Z05 |
| 置产资金 `property` | 田宅 | 兄、财 | 可参命、疾、福、迁、父，未列作搭桥 | W01 |

1. **图可达与路径成立。** `traceFeixingJi` 能展示完整几何路径。`reviewFeixingJiContinuation` 允许初转，再转检查范围内新的来忌。`reviewFeixingConditionalContact` 把停止后的联系放进 `unadoptedMatches`。`SourceTransfer` 则从图上已纳入的到达记录复核共同运输。两类结果并存时须保留采用状态。
2. **同宫与同曜。** 同宫追忌允许不同星。追禄与直接禄忌交会须同支同星。后者还要求不同来源宫。壬年网页例的文曲忌与巨门忌同到夫妻，可以同宫承接，不能据此判为同曜。例中夫妻太阴忌、子女太阳忌作运输。只有全部指定条件齐备才复现七步，不能将第 4 步外推成通用回溯。
3. **物理边与来源。** 宫干边用 `地支索引:化别`，生年用 `birth:化别`。体、用、命忌多重身份只增角色。自化忌为出口，共路检查到达前缀，派生四式中第二、四式共用一个事实。事业成就的兄弟既是体又在搭桥表中，`ProfileLu` 以集合合并。
4. **实测去重。** 上述 1990-06-15 样盘查 2027-07-01 子时的事业主题。来源汇总前有 197 次 `feixing:` 引用记录，含路径、位置与元数据，唯一 ID 为 124。综合后仍是这 124 项，未见丢失 ID、悬空引用或绑定冲突。此检查只证明该样本的身份归并，不能证明任意跨盘同名事实都等价。
5. **时间分层。** 限年投影沿用本命边，另记动态宫名。流年按查询年界与有效日期重排年宫，另列软件年干对照。调换样盘软件年四化顺序，年宫仍 `ready`、软件对照变 `held`。查询闰月短限暂停。`ziweiDynamics`、`ziweiJointCalendar` 与 `LayerComparison` 保留年、月、大限和跨层候选差异。尚未得到用不同层同名宫推断事件的依据。

## 前端可达性

下面省略组件名的 `ZiweiFeixing` 前缀与 `.tsx` 后缀。18 个组件均为研习路径。`ziweiPanelLoaders.js` 为 `flight` 指向 `Review`。`ZiweiTopicContent.tsx` 在置产、事业、学业、家庭、收入主题传入对应配置。

| 组件 | 入口和实际职责 |
| --- | --- |
| Review、Chain、LuJiMeeting、ProfileLu | 直接飞化与图上忌路径，两段四式，同曜交会，限域论禄 |
| Roles、ContactKinds、OppositeSides | 手选或预设体用、五组接触检查、两侧实际入边及共同前缀 |
| Confluence、SourceTransfer、BacktrackExample | 原始身份去重、同宫承接后的运输、壬年七步例 |
| JiContinuation、ConditionalContact | 分起点推进与停止、已采用和未采用的位置 |
| Childhood、Decade、Year、DynamicBody | `ZiweiTiming.tsx` 下的少小限、大限、年度和动盘取舍 |
| Timing、YearComparison | 月日时公式，年和跨层的候选对比 |

另有 `ZiweiCareerSourceReading`、`ZiweiCareerLuReading`、`ZiweiRomanceSourceReading`、`ZiweiTalentSourceReading`、`ZiweiPartnershipSourceReading` 的专题展示。`ZiweiComparisonContent`、`ZiweiExplanationReview` 和 `ziweiSynthesisSensitivity` 处理口径、出处或候选分歧。公开构建的 [分包检查](../../scripts/ziwei-chunk-graph.mjs) 排除独立研习入口。`ZiweiWorkbench → ZiweiReader → ZiweiPlainReading → PrivateDesk` 走摘要路径。研习组件做了源码与既有测试审查，未逐个手动点击。

## 专题现状对照

现有 [14 个软件主题](../../src/ziweiTopicCatalog.js)与规划的 12 个生活专题粒度不同。以下按规划归类。通用项目含两段关系、同曜交会与相应运限位置，不能算专题条件已经齐全。

| 规划专题 | 现有专属逻辑 | 仍缺 |
| --- | --- | --- |
| 性格与能力 | `self` 三体两用分查 | 三体合读与职业能力的转换条件 |
| 事业与职业 | `career` 官禄四化、体用、搭桥与续转 | 多条件优先级、反例、争议条目 |
| 财富与收入 | `money` 后天财产、财务方向 | 工资与资产区分、回款和性格前提 |
| 婚姻与感情 | `romance/marriage` 命与夫妻禄分起点 | 双人独立证据、承诺与时间条件 |
| 学业与考试 | `study` 父母禄科、学历体用 | 资格、备考和录取结果分开 |
| 房产与居住 | `home` 田宅禄科、置产资金体用 | 产权、居住、贷款、交割分别成立的条件 |
| 家庭与六亲 | `family` 家道背景 | 亲属转换与照护边界 |
| 合作与人际 | `relationship/dispute` 只有通用飞星条件 | 独立角色和反向条件 |
| 迁移与出国 | `move` 迁移禄忌各 11 个落点 | 自化、附加星类、旅行与定居区分 |
| 健康象义 | `health` 通用结构 | 仅限文化取象，排除诊断、寿命和医疗建议 |
| 创业与经营 | `business` 少数人合伙的三项位置与范围 | 禄串连、忌反条件、独营与合伙分支 |
| 兴趣与精神需求 | 才华及福德可作研究入口 | 独立选宫、组合及生活阶段适配 |

`review` 用于排盘复查。`ziweiCareer/Family/Home/Migration/Money/Romance/Study/TalentSynthesis` 和 `ziweiFeixingPartnership` 是专题装配入口，`ziweiSynthesisFilters`、`ziweiEventArgument` 和 `ziweiQuestionPeriodReading` 属于后续筛选与论证。原始位置、课件角度、产品整理和现实结果需要分别判断。

## AI 到底收到什么

| 步骤 | 实际载荷和控制点 |
| --- | --- |
| 生成预览 | [chartSummary](../../src/ziweiPrivateFacts.js) 先写本命、选中宫位或所选运限、软件四化和本地规则，再尝试追加 [careerFlightFacts](../../src/ziweiFeixingCareerFacts.js)。合并超过 18,000 字节回退到基础摘要。无有效图则不追加 |
| 前端 | [PrivateDesk](../../src/components/PrivateDesk.tsx) 检测标题后显示两个预填按钮。空白首问使用通用问题，通常不触发飞星选材 |
| 选择 | [careerContext](../../server/career.go) 从档案剥离两类附录。职责选官禄权，薪酬按禄权科忌取官禄到财帛首条，缺时取反向首条。同边合并。无边、争议和表差另列。附录上限 2,000 字节，选中行合计最多 195 字符，异常则整组省略 |
| 模型请求 | [analyze](../../server/readings.go) 将基础摘要放入首条用户消息，当前选材只附到末条。十二支引用索引不全则停用。追问复用档案，旧回答的飞星前缀从请求副本剥离，正文历史仍在。初问缓存键含指引、模型、完整摘要和问题 |
| 输出 | [guide.go](../../server/guide.go) 配合固定飞星指引。两表分歧时由程序列位置，模型限现实核实点。[evidence.go](../../server/evidence.go) 过滤部分冲突句，第一段有效正文才带前缀。首问 450 字符、追问 230 字符，含引用。空回答不保存 |

**模型没有收到**完整飞化图、教学表全部生年边、六套体用、搭桥、追权追禄、条件续忌、合流回溯、少小限、梁氏年限投影或研习专题全量释义。基础摘要中的三层四化沿用软件所选表。传入的“课件释义”是代码整理的短句。模型没有正文可供自行补全其他判法。

## 运行记录

基线平台 Node 24.22.3、Go 1.26.12、Linux，`server` 的 Go 命令在该目录运行。仅使用合成输入和模拟提供方。此次无付费模型调用。

| 检查 | 本轮实际结果 |
| --- | --- |
| `node --test --test-concurrency=4 tests/*.test.mjs` | 389 个文件，共 2,192 项通过，失败、跳过、取消均为 0。逐名核对其中 28 份飞星专项文件的 189 项测试均在通过日志中 |
| `go test -tags=nomsgpack -count=1 -v ./...`、`go vet -tags=nomsgpack ./...` | 14 项通过，默认跳过浏览器 1 项。vet 退出 0 |
| `npm run build`、`npm run verify:chunks` | 生产构建及分包检查通过 |
| `npm run preview -- --port 5173 --strictPort` 配合 `GUANYI_BROWSER_TEST=1 CHROMIUM=/usr/bin/chromium go test -tags=nomsgpack -run '^TestBrowser$' -count=1 -v` | 补跑浏览器通过。临时数据库、虚拟通行密钥、模拟回答，含预填、追问、分享、停用 |
| `node scripts/ziwei-reading-audit.mjs` | 36 张样盘、432 个单宫、360 个流年，摘要最大 11,959 字节 |
| `node scripts/audit-ziwei-liang.mjs` | 27 个源网址均能关联清单，两项冲突保持空释义，样盘图、引用与输出检查已执行 |
| 额外离线交叉抽查 | 56 份摘要 × 4 种提问通过选材断言。加入开放式问法与人为错配后复现 E02、E04。具体输入与观察见[缺口清单](gaps.md) |

28 个专项文件以外，重点核对了各专题 `*-synthesis`、`reading-source-merge`、`evidence-roles`、`method-views`、`method-choices`、`transformation-scopes`、`flow-method-review`、`joint-calendar`、`period-source-identity`、`private-facts` 及服务端 `career_test.go`、`evidence_test.go`、`guide_test.go`。测试覆盖软件行为。原书逐例重演、独立盲测和三模式预测比较均未执行。
