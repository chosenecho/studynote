# AGENTS.md

本项目是 **studynote**（四门自考计算机课程的原创章节笔记、应试考点与交互实验静态站，基于 MkDocs Material 9.7.7 构建，通过阿里云 ESA + ECS Nginx 发布至 `https://studynote.chosenecho.top/`）。

## 核心不变量（改动时必须守住）

- **唯一教材取源与原创边界**：课程知识仅取自独立资料库 `C:\WorkSpace\textbook-library`（按 `<课程代码>_<课程名>/教材/` 组织，题库位于 `_归档与记录/题库总库与核验/题库.sqlite3`）。取源须先复制到被忽略的 `local/sources/` 并校验 SHA-256。所有讲解、图示与练习题必须独立设计；真题仅用于 `config/exam-map.json` 映射统计与内部核验，严禁上线真题原卷或教材原题。无具体真题题号与有效样本范围支撑的考查频率表述一律写为「题型建议」（由 `npm run check:claims` 门禁校验）。
- **固定三层站点结构与双导航对齐**：
  - 顶层导航固定 7 项（首页 + 4 门课程 + 复习 + 关于）。课程内固定三层：`courses/<slug>/index.md`（课程导航）→ `learn/index.md` / `exam/index.md`（分区概览）→ `chapter-NN.md`（学习页）与 `exam/NN.md`（应试考点页）。
  - 考点页文件名必须为两位数字 `exam/NN.md`（禁止带 `chapter-` 前缀），且必须严格保留 6 个固定 H2 区块（`必背名词`、`必背清单`、`必背数字与公式`、`易混对照`、`简答答题模板`、`默写自测`）及折叠块 `??? note "对照答案"`。
  - `learn/index.md` 卡片上的「`N` 道练习」与 `exam/index.md` 卡片上的「必背 `M` 条 · 默写 `K` 题」必须与正文实际题数、条目数严格一致（由 `npm run check:notes` 与 `npm run check:counts` 校验）。
- **课程内翻页边界隔离**：`tools/mkdocs/content.py` 对每门课程首尾页面的 `previous`/`next` 与 `<head>` `rel=prev/next` 做对称裁剪——课程概览不向前跨入其他课程，课程最末应试页不向后跨入其他课程或 `reference/`。
- **内容权利台账硬门禁（`config/content-rights.json`）**：`docs/`、`handbook/`、`archive/` 下的全部文件，以及根目录 `README.md`、`LICENSING.md`、`THIRD_PARTY_NOTICES.md`、`NOTICE`、`config/syllabus.json`、`config/quotations.json` 均受 `tools/checks/rights.py` 审计。新增或修改上述任一文件后，必须复核来源与许可（原创学习内容用 `CC-BY-4.0`，代码、配置与工程文档用 `Apache-2.0`），并按 LF 换行口径更新 `config/content-rights.json` 中的 `sha256`、`reviewed_on` 和 `basis`。
- **受管文档相对链接边界**：`tools/checks/structure.py` 会扫描 `docs/`、`handbook/`、`README.md`、`LICENSING.md`、`THIRD_PARTY_NOTICES.md` 中的所有相对 Markdown 链接（正则直接匹配方括号加圆括号语法，不跳过反引号代码块）。指向被 Git 忽略的 `local/`、`artifacts/`、`dist/` 或外部本地磁盘路径时，必须写成纯路径行内代码（如 `` `artifacts/eval/...` ``），不得使用 Markdown 链接语法。
- **随堂自测永久 ID 与存储兼容**：`docs/assets/javascripts/labs/quiz-bank.mjs` 中题目与选项的 ID 是永久标识，不可按数组下标重排生成。仅润色文案或增补干扰项时保留原 ID；改变题意或正确答案时必须递增单题 `revision` 并移除失效的 `legacyRevision`。
- **全文搜索召回与性能预算**：`tools/mkdocs/search_trim.py` 保留完整正文（`check:search` 28 词 513 词页对零丢失）。`docs/assets/javascripts/search.mjs` 采用完整短语匹配与已确认同义词并集、220 字符数学清洗摘要、15 秒索引加载与 4 秒查询超时分离，并对普通索引请求使用 `cache: 'no-cache'` 触发 HTTP 重验证。改动搜索或前端资源后须满足 2026-11-18 既定 gzip 传输与冷开/首查时延预算。

## 平台与环境注意项

- **uv 锁文件与官方 PyPI 源**：`uv.lock` 针对官方 `https://pypi.org/simple` 解析（国内镜像缺失部分锁定版本）。若本机环境变量 `UV_DEFAULT_INDEX` 或 `UV_INDEX_URL` 指向第三方镜像，运行 `uv run --locked` 或 `npm run uv:sync` 前须先设为 `https://pypi.org/simple` 或清除该变量。
- **真题映射完整核验（`EXAM_DB`）**：默认 `npm run check:exams` 在未设置 `EXAM_DB` 时仅校验映射语法与考纲落点；完整核对题库试卷与题号时需设置 `$env:EXAM_DB = 'C:\WorkSpace\textbook-library\_归档与记录\题库总库与核验\题库.sqlite3'`（13511 暂无 SQLite 题库，按映射文件统计）。
- **Windows PowerShell UTF-8 与引号转义**：`Invoke-WebRequest -UseBasicParsing` 读取中文 HTML 会发生编码错乱，且 PowerShell 内联 `python -c "..."` 易吞引号导致正则或选择器失真；读取或校验 HTML/JSON 内容时统一写临时脚本到 `local/` 并用 `uv run --locked python -X utf8` 按 `encoding='utf-8'` 读写，完成后清理 `local/` 临时文件。

## 校验流程

提交或发布前在仓库根目录依次运行：

```powershell
npm run check
npm run test:browser
npm run test:search
```

改动搜索或阅读性能相关代码时，在同一环境串行执行改前/改后测量：

```powershell
npm run measure:performance -- dist artifacts/eval/reading.json /courses/operating-systems/chapter-02/ /courses/computer-organization/chapter-05/ /reference/glossary/
SEARCH_RUNS=3 SEARCH_ENCODING=gzip npm run measure:search -- dist artifacts/eval/search-gzip.json
```

## 按需查阅的参考文档

- 查看 `handbook/` 全量文档分类索引时，阅读 [handbook/README.md](handbook/README.md)。
- 了解日常接单复现、内容校对、性能测量与上线回退标准流程时，阅读 [handbook/project-sop.md](handbook/project-sop.md)。
- 修改构建钩子（`tools/mkdocs/`）、前端模块（`reader.mjs`、`search.mjs`、`labs/`）、检查器（`tools/checks/`）或新增课程章节时，阅读 [handbook/development.md](handbook/development.md)。
- 编写或校对课程正文、考点页、自编练习、引文登记与 `config/content-rights.json` 权利记录时，阅读 [handbook/content-policy.md](handbook/content-policy.md) 与 [docs/errata.md](docs/errata.md)。
- 执行 ECS 发布、Nginx 配置核对、ESA 缓存/安全头规则同步、证书续期或故障回退时，阅读 [handbook/deployment.md](handbook/deployment.md) 与 [.dsh/skills/studynote-deploy-release/SKILL.md](.dsh/skills/studynote-deploy-release/SKILL.md)。
- 调整页面元数据、JSON-LD 结构化数据、Sitemap 或执行 GEO 引用复测时，阅读 [handbook/seo.md](handbook/seo.md)。
- 查看产品范围、非目标、性能预算门槛与阶段排程时，阅读 [handbook/plans/2026-11-18-pdr.md](handbook/plans/2026-11-18-pdr.md)、[handbook/plans/2026-11-18-pdp.md](handbook/plans/2026-11-18-pdp.md) 与 [handbook/plans/2026-11-18-pdp-results.md](handbook/plans/2026-11-18-pdp-results.md)。
- 复核、修复或关闭 GitHub Issue 时，阅读 [handbook/issue-remediation-sop.md](handbook/issue-remediation-sop.md)、[handbook/remaining-issues-sop.md](handbook/remaining-issues-sop.md) 及最新整改结果 [handbook/plans/2026-11-22-remaining-issues-results.md](handbook/plans/2026-11-22-remaining-issues-results.md)。
