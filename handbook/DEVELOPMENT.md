# 开发与验证

环境、构建、回归和问题复现由本手册维护。系统各部分的职责见[架构](ARCHITECTURE.md)，改课程内容先读[内容规范](CONTENT.md)。

## 运行环境

使用 Python 3.12、uv、Node.js 22+ 和 npm。在仓库根目录执行以下 PowerShell 命令。若已设置第三方 PyPI 镜像，先把本会话索引切到与 `uv.lock` 一致的官方源。

```powershell
$env:UV_DEFAULT_INDEX = 'https://pypi.org/simple'
$env:UV_INDEX_URL = $env:UV_DEFAULT_INDEX
npm run uv:sync
npm ci
npx playwright install chromium
npm run dev
```

预览地址为 `http://127.0.0.1:8000/`。仅生成静态产物用 `npm run build`。需要代理时可用 [uv.ps1](../tools/dev/uv.ps1) 的 `-Proxy` 参数，避免把本机端口写入配置。Python 依赖只改 [pyproject.toml](../pyproject.toml)，再执行 `npm run uv:lock` 并核对锁文件。构建与检查使用 `uv run --locked`。

## 修改前先复现

记录页面、章号或题号、设备、浏览器、操作、预期和实际结果。分别标明 `git status --short`、`git rev-parse HEAD`、本地构建来源和公网 `/__release.json`。一个 Issue 有多个现象时分别写出能重现和判定修复的最小任务。优先修正误导答题、数据丢失和阻断访问的问题。

## 按改动选择检查

| 改动 | 同步项 | 快速验证 |
| --- | --- | --- |
| 章节、考点、题目 | 保留标题、小节锚点、练习题号和互链。复核大纲、分章卡片、课程数字、速查、勘误和权利台账 | `check:notes`、`check:revisions`、`check:content`、`check:rights` |
| 课程结构 | 核对 [courses.json](../config/courses.json)、[导航](../mkdocs.yml)、[首页](../docs/index.md)、课程进度配置、学习与应试入口、连续章号和检查器 | `check:structure`、`check:notes`、`test:browser` |
| 自测与进度 | 题目和选项的 ID 永久保留，不按下标生成。润色或补干扰项保留原身份，改变题意或正确答案时递增单题 `revision` 并移除失效的 `legacyRevision`。验证旧记录、损坏数据、拒绝存储和错题重练 | `test:unit`、`test:browser` |
| 搜索、阅读样式与脚本 | 核对短语和同义词、键盘焦点、输入法回车、摘要、超时恢复、跨页返回、窄屏和打印 | `build`、`check:search`、`test:search` 及下方性能对比 |
| 公式、元数据、许可、模板 | 核对无脚本正文、许可下载、站点地图、结构化数据及预览链接 | `build`、`check:links`、`check:seo`、`test:browser` |

表中命令均以 `npm run` 启动。`check:content` 包含大纲、计数、算术和应试措辞检查。计数检查覆盖分章卡片，课程入口手写的总量仍需核对。源码链接检查会匹配代码块内的 Markdown 链接，忽略目录和外部磁盘位置写成行内代码。

`npm run check:exams` 默认检查映射结构和考纲落点。完整核验试卷和题号时，在本地会话设置 `$env:EXAM_DB = 'C:\WorkSpace\textbook-library\_归档与记录\题库总库与核验\题库.sqlite3'` 后再运行。13511 暂无对应 SQLite 题库，按映射文件统计，报告时注明范围。

## 提交与发布前

在同一工作树按顺序执行，前一项失败时先定位原因。命令定义以 [package.json](../package.json) 为准。

```powershell
npm run check
npm run test:browser
npm run test:search
```

`check` 从权利、结构、内容、真题映射和单元测试开始，严格构建后检查无障碍、布局、搜索召回、链接和 SEO。两组浏览器回归复用 `dist/`，分别验证交互流程和搜索面板。默认产物与证据留在忽略目录。自动回归通过后，按 [PRD](PRD.md) 单独记录学习任务与读屏结果。

涉及线上故障时按[部署手册](DEPLOYMENT.md)核对发布版本并重放复现步骤。关单说明修复提交、验证范围、结果、线上状态和未解决项。本地修复与公网恢复分开判断。

## 测量阅读与搜索

在同一主机、浏览器和网络条件下，先测原版，再测候选版。每个版本先构建再串行执行下列命令。将 `$sample` 改为不同名字，测量过程中不要重建 `dist/`。

```powershell
$sample = 'before'
npm run build
npm run measure:performance -- dist "artifacts/eval/reading-$sample.json" /courses/operating-systems/chapter-02/ /courses/computer-organization/chapter-05/ /reference/glossary/
$env:SEARCH_RUNS = '3'
$env:SEARCH_ENCODING = 'gzip'
npm run measure:search -- dist "artifacts/eval/search-$sample.json"
npm run test:search
```

保留各设备三轮冷上下文原始值和中位数，按 [PRD](PRD.md) 的预算逐项判定。阅读超限时看 LCP 元素、资源瀑布和长任务。搜索超限时区分传输、解析、Worker 初始化与首次查询，检查实际编码、各项取值和 `verdict`。线上样本另记发布编号和缓存条件。

## 低频维护

- **KaTeX** 从官方发行包整体更新 `docs/assets/vendor/katex/` 中所需脚本、样式和字体，保留许可，核对 `katex.min.js` 中版本和[第三方声明](../THIRD_PARTY_NOTICES.md)。不手改压缩文件。构建时预渲染公式，升级后检查字体、同源策略、严格构建与无脚本阅读。
- **页面收录** 课程和章节元数据由钩子生成，其他页面在 front matter 提供准确摘要。新增页面类型核对可见父级、面包屑和 canonical。首页输出 `WebSite`，其他正常页面输出 `BreadcrumbList`，模板用 `tojson` 序列化。站点地图省略 `lastmod`，避免把构建日期当作修订日期。
- **搜索与 AI 引用复测** 将索引收录、点击和带链接引用分开记录。复测问题沿用周转时间、不安全状态与死锁、缺页次数、分页地址转换、直接映射 Cache 和补码溢出六项。固定完整问法、平台、语言、地区和联网设置，保留日期、回答、引用 URL、准确性和失败样本。注明分子与分母，缺少数据时记为缺测。
