# studynote 协作约定

studynote 是面向四门计算机自考课程的公开学习站。维护当前有效的五份手册，历史由 Git 追溯。任务进度放在 Issue，测量和发布证据放在 `artifacts/`，不要为每批工作新增计划、结果或归档文档。

## 按任务查阅

- 规划产品、调整课程范围、设计试点或判断学习效果时，读 [PRD](handbook/PRD.md)。
- 修改导航、构建钩子、搜索或浏览器状态时，先读[架构](handbook/ARCHITECTURE.md)，检查数据依赖和迁移影响。
- 编写或校对笔记、题目、图示、引文及权利记录时，读[内容规范](handbook/CONTENT.md)和[勘误](docs/errata.md)。
- 复现 Issue、修改代码、检查元数据、升级 KaTeX、运行测试或测量性能时，读[开发手册](handbook/DEVELOPMENT.md)。
- 发布、核对 ECS 或 ESA、处理证书和回退时，读[部署手册](handbook/DEPLOYMENT.md)。区分本地构建与线上发布，只有在获得发布授权后才执行远程操作。

## 改动时守住的边界

- 课程知识只取自 `C:\WorkSpace\textbook-library` 的指定教材。先复制到 `local/sources/` 并逐文件核对 SHA-256。讲解、图示和题目独立设计。禁止发布原卷或教材原题。真题只做映射与内部核验，缺少题号和样本依据时写「题型建议」。
- 保留首页、四门课程、复习、关于七项顶层导航。课程入口 → 学习或应试概览 → `chapter-NN.md` 或 `exam/NN.md`。考点页按内容规范保留六个固定 H2 和折叠答案。核对卡片及课程总数，课程首尾翻页与文档头链接均不得跨课。
- 保留题目及选项的永久 ID。题意或正确答案改变时递增单题 `revision`，移除失效的 `legacyRevision`。保留搜索完整正文、固定样本零丢失和 PRD 性能预算。
- `docs/`、`handbook/`、`archive/` 的全部文件及 `README.md`、`LICENSING.md`、`THIRD_PARTY_NOTICES.md`、`NOTICE`、`config/syllabus.json`、`config/quotations.json` 受权利审计。逐项复核后同步 `config/content-rights.json` 的路径、许可、`basis`、`reviewed_on` 与 LF 口径的 `sha256`。私有目录和本地磁盘路径只写成行内代码，链接检查也会匹配代码块。

## 验证

Python 由 uv 按官方 PyPI 锁文件运行，第三方镜像环境变量须先清除或切回官方源。Windows 上处理 HTML、JSON 时用 `local/` 下的临时脚本和 `uv run --locked python -X utf8`，明确 UTF-8 编码，用完清理。需要真题库核验时按开发手册设置 `EXAM_DB` 并说明实际覆盖范围。

提交或发布前在仓库根目录依次运行 `npm run check`、`npm run test:browser`、`npm run test:search`。搜索或阅读性能变更按开发手册串行测量改前与改后。报告实际通过、失败及未执行的验证。
