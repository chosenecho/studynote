# 贡献指南（Contributing）

欢迎参与 `studynote` 的纠错、内容校对、交互实验改进与工程维护。为保证四门自考计算机课程笔记的准确性、版权合规与无障碍阅读体验，提交 Issue 或 Pull Request 前请阅读本指南。

---

## 1. 贡献方式

- **反馈内容与勘误问题**：发现术语、公式、算式步骤、单位、大纲归属或原书疑点问题时，请在 [GitHub Issues](https://github.com/chosenecho/studynote/issues/new) 提交，附上页面 URL、章节/题号、当前表述、建议改法及教材依据（课程代码、版次、章节位置）。计算题请附输入条件、单位与复算步骤。
- **报告交互与无障碍缺陷**：发现搜索召回/排序、移动端排版、键盘焦点、深浅主题对比度或实验组件异常时，请注明设备/视口尺寸、浏览器版本、复现步骤、预期行为与实际结果。
- **提交代码与内容 PR**：修复已知 Issue、补充独立自编算例或改进工具链与测试。

---

## 2. 内容与版权红线

所有内容贡献必须严格遵守 [内容贡献规则](handbook/content-policy.md) 与 [许可与版权](LICENSING.md)：

1. **唯一教材取源与快照核验**
   - 四门课程（`02323` 操作系统概论、`02318` 计算机组成原理、`02141` 计算机网络技术、`13511` 多媒体技术及应用）的知识仅取自校验过的成书快照。
   - 不使用网络文章、第三方辅导书、未经核实的旧笔记或模型记忆直接填补课程知识；遇到原书存在印刷/OCR 疑点时，在 [版本与勘误](docs/errata.md) 记录原书表述与本站采用的口径。
2. **原创讲解与独立出题**
   - 章节正文、概念图（`figures/*.svg`）、章节练习与随堂自测（`docs/assets/javascripts/labs/quiz-bank.mjs`）必须独立设计情境、参数、结构与解析。
   - **严禁收录或改编有辨识度的教材原题、课后习题或历年真题原卷**（仅替换数字、改名或逐句改写不构成独立作品）。真题仅用于 `config/exam-map.json` 考纲映射统计与内部核验。
3. **应试措辞与计算规范**
   - 考点页（`docs/courses/<slug>/exam/NN.md`）中的题型标签统一使用「题型建议」指导练法；无具体真题题号与有效样本范围支撑时，不使用“高频”“必考”“常考”等频率断言（由 `npm run check:claims` 自动检查）。
   - 计算题与算例必须写明位宽、单位（区分 `bit`/`B`、`KB`/`KiB`、传输速率十进制与存储容量二进制口径）、编号起点及算法简化条件，并由 `npm run check:arithmetic` 或单元测试独立验证。
4. **双许可与内容权利登记**
   - 原创学习文字与自绘 SVG 插图采用 **CC BY 4.0**；站点代码、构建钩子、测试、配置与交互题库采用 **Apache-2.0**。
   - 新增或修改 `docs/`、`handbook/`、`archive/` 下的任何文件，或根目录 `README.md`、`LICENSING.md`、`THIRD_PARTY_NOTICES.md`、`NOTICE`、`config/syllabus.json`、`config/quotations.json` 后，必须在 [config/content-rights.json](config/content-rights.json) 中按 LF 换行口径更新对应文件的 `sha256`、`reviewed_on`（ISO 日期）与核验说明 `basis`，否则 `npm run check:rights` 会阻断构建与发布。

---

## 3. 本地开发环境

### 3.1 环境要求

- **Python 3.12**（由 `.python-version` 固定），使用 `uv` 管理依赖（清单在 `pyproject.toml`，锁文件在 `uv.lock`）
- **Node.js 22+** 与 `npm`
- **Playwright Chromium**（用于无障碍、布局、搜索与交互回归测试）

### 3.2 安装与启动

```powershell
# 1. 若本机设置了非官方 PyPI 镜像环境变量，先切回官方源以匹配 uv.lock
$env:UV_DEFAULT_INDEX = "https://pypi.org/simple"

# 2. 同步 Python 与 Node 依赖
npm run uv:sync
npm ci
npx playwright install chromium

# 3. 启动本地开发预览（http://127.0.0.1:8000/）
npm run dev
```

若本机需要通过代理访问官方 PyPI，可显式调用 [tools/dev/uv.ps1](tools/dev/uv.ps1)：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/dev/uv.ps1 -Proxy http://127.0.0.1:10808 sync --locked
```

---

## 4. 目录与结构约定

- **三层站点层级**：课程导航（`docs/courses/<slug>/index.md`）→ 学习导航（`learn/index.md`）/ 应试导航（`exam/index.md`）→ 章节学习页（`chapter-NN.md`）/ 章节考点页（`exam/NN.md`）。
- **考点页固定结构**：`exam/NN.md` 文件名不得带 `chapter-` 前缀，且必须且仅能包含 6 个固定二级标题：`## 必背名词`、`## 必背清单`、`## 必背数字与公式`、`## 易混对照`、`## 简答答题模板`、`## 默写自测`（含折叠块 `??? note "对照答案"`）。
- **入口计数同步**：修改章节练习题数、必背清单条数或默写自测题数后，必须同步更新对应课程 `learn/index.md` 与 `exam/index.md` 卡片上的数字。
- **受管文档链接约束**：`docs/`、`handbook/`、`README.md`、`LICENSING.md`、`THIRD_PARTY_NOTICES.md` 中的相对 Markdown 链接均由 `tools/checks/structure.py` 校验存在性。提及被 Git 忽略的 `local/`、`artifacts/`、`dist/` 路径时，请使用反引号行内代码（如 `` `artifacts/eval/...` ``），不要写成 Markdown 链接。

详细开发细节见 [开发与内容约定](handbook/development.md) 与 [项目 SOP](handbook/project-sop.md)。

---

## 5. 提交前验证清单

提交 PR 前，请在仓库根目录运行以下验证命令并确保全部通过：

```powershell
# 全量门禁：权利台账 → 目录与链接结构 → 笔记与考点结构 → 技术回归 → 大纲/计数/算术/措辞 → 真题映射 → 单元测试 → 严格构建 → 无障碍 → 布局 → 搜索召回 → 产物链接 → SEO
npm run check

# 浏览器交互回归（实验组件、历史 Issue 回归、导航矩阵）
npm run test:browser

# 搜索面板与产物索引一致性及 25 词召回验证
npm run test:search
```

若改动涉及搜索索引、前端脚本或阅读样式，请按 [项目 SOP](handbook/project-sop.md) 串行执行改前/改后性能测量（`npm run measure:performance` 与 `npm run measure:search`），确认未突破 [PDR](handbook/plans/2026-11-18-pdr.md) 既定预算。

---

## 6. Commit 与 PR 规范

- Commit Message 建议采用清晰的前缀，例如：
  - `fix: 修正计网第 2 章停等 ARQ 利用率适用条件说明`
  - `feat: 补充操作系统生产者消费者伪代码与术语表条目`
  - `docs: 更新项目手册索引与发布核验记录`
  - `test: 增加跨页锚点与历史前进后退回归矩阵`
- PR 描述请写明：
  1. 解决的 Issue 编号或问题背景；
  2. 修改的页面/模块范围与教材依据（如涉及课程内容）；
  3. 本地执行的验证命令与结果摘要。
