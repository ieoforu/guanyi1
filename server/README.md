# 观易私人工作台

公开排盘仍然可以只部署前端。后端和网页同源，只有管理员和持有效邀请码的成员可以注册通行密钥。普通访问者拿到分享链接后可以读到分享者选定的文字。

## 本地启动

使用 Node.js 24、Go 1.26.12 或更高版本、C 编译器以及启用 CGO 的 Linux 环境。SQLite 驱动通过 CGO 编译。请在受信任的终端初始化，仅在该机器使用测试账号。

```sh
# 仓库根目录
npm ci
npm run dev -- --port 5173 --strictPort
```

另一个终端运行以下命令。仅首次运行 init-admin。输出为一次性邀请，不能发到聊天、提交到仓库或写进 CI 日志。

```sh
cd server
go build -tags=nomsgpack -o guanyi .
./guanyi init-admin
./guanyi
```

访问 http://localhost:5173/ ，主机名必须是 localhost。直接访问站点的 `/#/desk` 打开工作台，也可以长按左上角观易两秒，或用键盘聚焦后按空格。工作台打开后地址回到 `/#/ziwei`，请勿把邀请码放进链接。选择「首次使用」，粘贴邀请码并跟随系统提示。以后可直接使用通行密钥。登录后从工作台进入「成员管理」，生成给朋友的专属邀请码。把站点的 `/invite.html` 和一次性邀请码分开发给朋友，邀请页直接显示输入框，刷新后仍可输入。停用将注销该成员的全部会话、移除通行密钥并撤销分享，保留既有档案。停用不可从页面撤销。

首次邀请码有效期 15 分钟。每个账号当前支持一个通行密钥，可使用系统的跨设备同步。管理员错过激活期限或丢失设备时，在同一数据目录用 `./guanyi reset-key admin` 重新签发。为成员恢复时用数据库里对应的用户 ID 代替 admin，先线下确认身份。重置将立即注销账号已有会话并替换旧凭证，保留档案和未到期的分享。无需开放公开恢复接口。

## 付费服务

默认关闭。可将本目录的 .env.example 复制为 .env 并设权限 0600，或通过运行环境注入。密钥仅交给后端，禁止使用 VITE_ 前缀。生产和开发分别配置密钥，云开发环境不会自动同步到私人服务器。

开启前核对 [DeepSeek 价格](https://api-docs.deepseek.com/quick_start/pricing) 和模型能力。默认模型为 `deepseek-flash`，显式设置 `DEEPSEEK_MODEL` 可覆盖默认值。启用时将 GUANYI_AI 设为 on，填写 DEEPSEEK_API_KEY、INPUT_MICRO_CNY、OUTPUT_MICRO_CNY。单价取每百万 token 的人民币金额向上取整，输入按未命中缓存计，最小值 1。模型需支持 Chat Completions 流式输出、usage 及关闭思考模式。重启服务后生效。

- 以北京时间零点划分每日预算，全站每日 2 元，数据库累计 20 元。每个账号每分钟可提交 5 次，同时只处理一份请求。只运行一个服务实例。每轮最多输出 3200 tokens，每份档案至多 10 轮。
- 请求前以输入字节数加余量和最大输出量预扣，收到完整 usage 后按配置单价结算。中断、用量缺失等情况保留预扣，管理员可查 charges 表中 settled 为 0 的记录并对照账单。无自动重试。预算为本应用估计，无法限制其他客户端或保证供应商价格不变。请同步设置供应商侧余额提醒。
- 命盘、问题、模型和提示词均相同的首次请求在同一账号内复用档案。追问始终收费。档案名称可以在生成后修改，不发给模型。清除本机历史不会删除服务端档案。删除服务端档案会让分享失效，保留无正文的额度记录。
- 公开排盘不上传出生表单。请求 AI 时发送页面预览的命盘摘要、问题及本次对话。命盘本身也可能具有识别性。AI 仅依据客户端整理的资料生成文字，未独立重算或核验每一句判断。分享默认取最新一条回答，可编辑。任何持链接者在七天内均可阅读，撤销无法收回已复制的内容。

## 解盘资料与提示词

前端 `src/ziweiPrivateFacts.js` 生成预览和请求共用的摘要。首行区分本命单宫、本命格局、大限或流年。单宫摘要保留选中宫位和地支，所以在不同宫位输入相同问题会分别生成档案。每份摘要上限 18,000 字节。档案改名不改变解读中心。

本命部分列出身宫、星曜、三合和对宫，空宫借看的星仍留在原宫。星曜组合、格局制约和跨层四化的判断边界见[本地规则与样盘复测](../docs/ziwei-local-inference.md)。运限按地支对齐各层宫名，四化按原星归并。流年摘要保留公历查询年、流年干支和所在大限。具体查询日不进入摘要，同一年内切换日期且盘面不变时可复用缓存。举例偏好仅用于选择情景。格局和情景另列为本地规则参考，不能当作用户经历。

服务端 `guide.go` 只按摘要首行选用预设提示词。追问使用档案初次保存的摘要。老档案缺少解读中心时，提示模型先澄清问题。更新摘要或提示词后，首次请求可能无法复用旧缓存，已保存档案仍可查看。

首答优先解释两三条关键依据，追问聚焦新增信息如何影响判断。亮度放在星名后的括号内，四化单独标注时间层。提示词要求模型在回答前核对星位和情景对应关系。篇幅与核对要求由模型执行，服务端仍只发送一次生成请求，不会自动复判或重试。

## 生产配置示例

在服务器创建无登录权限的 guanyi 服务账户。将二进制放到 /opt/guanyi/guanyi，按照 guanyi.service 配置 systemd。/etc/guanyi/api.env 仅限服务管理者读取，设置 GUANYI_ORIGIN=https://guanyi.selena.ink 和 GUANYI_DB=/var/lib/guanyi/guanyi.db。先启动服务创建数据目录，随后在服务账户下从该目录运行同一二进制的 init-admin 子命令。保持数据库和密钥位于静态站点目录和发布包之外。定期使用 SQLite 在线备份并加密保存，限制磁盘和备份的访问权限。SQLite 本身未做应用层加密。

将下列片段合并到原有 Caddy 站点。保留原站点其他配置。API 需要在静态兜底规则之前分流，不能去掉 /api 前缀。

```caddyfile
handle /api/* {
    reverse_proxy 127.0.0.1:8787 {
        header_up X-Real-IP {remote_host}
        flush_interval -1
    }
}
handle {
    root * /srv/guanyi/current/dist
    file_server
}
```

仅信任本机反向代理覆盖的客户端地址。如启用访问日志，避免记录请求体、Cookie 和 X-Guanyi-Share。验证 /api/health 可访问、匿名 /api/me 返回 401、静态首页可用。生产使用 HTTPS 和独立的 __Host- Cookie。通行密钥绑定域名，本地凭证无法登录线上。

## 自动检查

在仓库根目录运行 `node --test tests/ziwei-private-facts.test.mjs` 和 `node scripts/ziwei-reading-audit.mjs`，检查 36 张样盘的宫位区分、360 个流年的四化完整性及摘要大小。以下 Go 测试用模拟响应核对模型请求、缓存与追问。离线检查无法评估真实模型的解读质量。

```sh
cd server
go test -tags=nomsgpack ./...
go vet -tags=nomsgpack ./...
```

端到端测试需要 Python Playwright 和 Chromium。停止本机 8787 端口上的开发 API，在仓库根目录执行 npm run build，然后启动 `npm run preview -- --port 5173 --strictPort`。在 server 目录执行以下命令，按需设置 CHROMIUM 可执行文件路径。测试独立创建临时 SQLite 文件、模拟模型响应和虚拟验证器，不调用真实模型。

```sh
GUANYI_BROWSER_TEST=1 go test -tags=nomsgpack -run TestBrowser -count=1 -v
```
