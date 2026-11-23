# studynote 项目维护手册

本目录存放 `studynote` 的工程约定、内容贡献政策、标准作业程序（SOP）、部署与 SEO 维护手册，以及各阶段产品定义（PDR）、开发计划（PDP）与评估整改记录。

面向读者的公开站点页面位于 `docs/`；面向历史版本公开整理的归档位于 [archive/README.md](../archive/README.md)；根目录提供 [README.md](../README.md)、[CONTRIBUTING.md](../CONTRIBUTING.md)、[AGENTS.md](../AGENTS.md)、[LICENSING.md](../LICENSING.md) 与 [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)。

## 1. 核心规范与日常维护

| 文档 | 适用场景与核心内容 |
| --- | --- |
| [项目标准作业程序（SOP）](project-sop.md) | 日常接单与复现、内容修订校对、性能测量与真人验收、ECS/ESA 发布核验与回退流程 |
| [开发与内容约定](development.md) | 源文件目录与 MkDocs 钩子、Python `uv` 锁定环境、前端与交互实验模块、课程新增步骤及全套 `npm run check` 检查入口 |
| [内容贡献规则](content-policy.md) | 唯一教材取源（`C:\WorkSpace\textbook-library` 快照校验）、原创讲解与独立出题边界、引文与图像规范、三层站点结构及权利通知处理 |
| [构建与部署](deployment.md) | `浏览器 → ESA 基础版 → HTTPS → ECS Nginx → 静态文件` 生产链路、Workbench 与 ESA CLI 发布、DNS 回源校验、Certbot 续期、缓存与安全头策略 |
| [搜索与 AI 引用维护](seo.md) | Sitemap 与页面元数据门禁、JSON-LD 结构化数据、实验室性能复测及 GEO 引用抽样记录规则 |
| [历史清理记录](history-cleanup.md) | 仓库历史重写边界、旧 PR 引用与外部缓存处理说明 |
| [KaTeX 维护](vendor/katex.md) | 本地 `0.16.11` 发行文件保留、构建期公式预渲染与升级核验说明 |

## 2. 专项 Issue 复核与整改 SOP

| 文档 | 适用场景与核心内容 |
| --- | --- |
| [Issue 复核、整改与关单 SOP](issue-remediation-sop.md) | 开放 Issue 建立基线（区分源码、本地构建与线上 release）、拆解最小可验收子项、分级修复、专项验证与 GitHub 关单模板 |
| [剩余 12 项 Issue 整改 SOP](remaining-issues-sop.md) | 首轮上线后剩余功能（#56/#46/#45）、内容（#60/#61/#58/#44）、运维与性能（#57/#49）及综合清单（#50/#62/#25）的分批执行与交接标准 |

## 3. 产品定义与阶段计划（`plans/`）

### 3.1 当前基线（PDR / PDP 与 Issue 整改收口）

- [产品定义（PDR）v1.0](plans/2026-11-18-pdr.md)：四门自考课程范围、初学者与复习者双路径、本期非目标、2026-11-18 确认的九项产品决策及阅读/搜索性能验收门槛。
- [产品开发计划（PDP）](plans/2026-11-18-pdp.md)：工作窗口、移动阅读固定样本（LCP ≤ 2.5 s）与全文搜索性能预算（gzip 索引传输 ≤ 450,000 B、桌面冷开 ≤ 1,500 ms / 首查 ≤ 500 ms、移动冷开 ≤ 4,000 ms / 首查 ≤ 2,200 ms）。
- [首轮执行记录（2026-11-18）](plans/2026-11-18-pdp-results.md)：移动阅读与搜索基线测量、搜索性能档位调整依据、初始化候选实验及 `20261118T110559Z-22b8b414a91a` 发布收口记录。
- [首轮 Issue 整改结果（2026-11-21）](plans/2026-11-21-issue-remediation-results.md)：首批搜索、题号锚点、课程终页翻页与计网/多媒体算例修订，随后随 `94024b6` 上线并关闭 6 张旧单（#24、#26、#51、#59、#63、#64）。
- [剩余 Issue 整改与发布结果（2026-11-22）](plans/2026-11-22-remaining-issues-results.md)：剩余 12 项议题的分批实施、独立算式复算、#57 源站日志调查、65 项子台账核对，以及 `20261122T093524Z-c10963e7afcf` 上线核验与 #45、#56、#60 关单收口。

### 3.2 历史评估与专项方案归档

- **全站评估与整改（2026-11-17）**：
  - [全站评估方案](plans/2026-11-17-site-evaluation.md)
  - [全站评估结果](plans/2026-11-17-site-evaluation-results.md)
  - [全站整改记录](plans/2026-11-17-site-remediation-results.md)
- **内容评估、搜索完整性与发布审计（2026-11-16）**：
  - [四课内容质量评估方案](plans/2026-11-16-content-evaluation.md)
  - [四课内容质量评估结果](plans/2026-11-16-content-evaluation-results.md)
  - [搜索完整性整改方案](plans/2026-11-16-search-completeness.md)
  - [部署配置与线上审计](plans/2026-11-16-deployment-audit.md)
  - [发布计划](plans/2026-11-16-release-plan.md)
- **早期课程扩充与体验整改（2026-11-04 ～ 2026-11-06）**：
  - [多媒体九章笔记补充计划](plans/2026-11-06-multimedia-notes.md)
  - [P1/P2 体验与内容整改计划](plans/2026-11-06-p1-p2-remediation.md)
  - [SEO 与 GEO 优化计划](plans/2026-11-04-seo-geo.md) · [执行结果](plans/2026-11-04-seo-geo-results.md)（基线数据：[baseline.json](plans/2026-11-04-seo-geo-baseline.json)、[results.json](plans/2026-11-04-seo-geo-results.json)）

## 4. 编写与更新手册文档的约束

1. **权利台账同步**：`handbook/` 下所有文件均在 `tools/checks/rights.py` 审计范围内（许可为 `Apache-2.0`，`source_kind` 为 `original-software-and-documentation`）。新增或修改任何文档后，必须更新 [config/content-rights.json](../config/content-rights.json) 中的 LF SHA-256、`reviewed_on` 与 `basis`。
2. **相对链接可解析**：`tools/checks/structure.py` 会检查 `handbook/` 内所有 Markdown 相对链接的目标文件是否存在于仓库内。凡指向被忽略目录（`local/`、`artifacts/`、`dist/`）或外部磁盘路径的内容，一律使用反引号代码格式（如 `` `artifacts/releases/...` ``），不要写成 Markdown 链接。
3. **不夹带受版权保护的原题或扫描件**：公开手册与计划仅记录方法、统计计数、独立算例与验证结论，教材快照与原卷核对明细只存放在被 Git 忽略的 `local/` 目录。
