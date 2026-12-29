# studynote

[在线学习](https://studynote.chosenecho.top/) · [学习指南](docs/guide.md) · [版本与勘误](docs/errata.md) · [反馈问题](https://github.com/chosenecho/studynote/issues)

studynote 为计算机自考考生提供免费的章节讲解、应试考点、原创练习与交互实验。先按报考地公告核对教材和大纲。初学时从学习导航读讲解、做练习，复习时从应试导航闭卷自测，再回查不熟悉的小节。无需登录，学习进度和错题仅保存在当前浏览器。

| 课程 | 学习 | 复习 |
| --- | --- | --- |
| [02323 操作系统概论](docs/courses/operating-systems/index.md) | [讲解与练习](docs/courses/operating-systems/learn/index.md) | [考点与默写](docs/courses/operating-systems/exam/index.md) |
| [02318 计算机组成原理](docs/courses/computer-organization/index.md) | [讲解与练习](docs/courses/computer-organization/learn/index.md) | [考点与默写](docs/courses/computer-organization/exam/index.md) |
| [02141 计算机网络技术](docs/courses/computer-networks/index.md) | [讲解与练习](docs/courses/computer-networks/learn/index.md) | [考点与默写](docs/courses/computer-networks/exam/index.md) |
| [13511 多媒体技术与应用](docs/courses/multimedia-technology/index.md) | [讲解与练习](docs/courses/multimedia-technology/learn/index.md) | [考点与默写](docs/courses/multimedia-technology/exam/index.md) |

[随堂自测](docs/labs/quiz.md) · [交互实验](docs/labs/index.md) · [易错点](docs/reference/pitfalls.md) · [术语表](docs/reference/glossary.md)

## 本地预览

安装 Python 3.12、uv 和 Node.js 22+。在仓库根目录执行以下命令，然后打开 `http://127.0.0.1:8000/`。使用第三方 PyPI 镜像时先按[开发手册](handbook/DEVELOPMENT.md)设置官方源。

```sh
npm run uv:sync
npm ci
npm run dev
```

## 维护手册

| 我要做什么 | 从这里开始 |
| --- | --- |
| 确定优先级、规划多媒体试点、验证复习体验 | [产品需求与三阶段规划](handbook/PRD.md) |
| 理解课程数据、静态构建和浏览器记录 | [系统架构](handbook/ARCHITECTURE.md) |
| 选取教材、编写笔记、出题或核对版权 | [内容编写与校对](handbook/CONTENT.md) |
| 复现问题、开发、检查或测量性能 | [开发与验证](handbook/DEVELOPMENT.md) |
| 发布、核对缓存、续期证书或回退 | [部署与运维](handbook/DEPLOYMENT.md) |

## 参与和许可

欢迎[参与共建](CONTRIBUTING.md)或联系 chosenecho@163.com。自动化协作请先读 [Agent 约定](AGENTS.md)。代码采用 Apache-2.0，已核验的原创学习文字和图示采用 CC BY 4.0。具体范围见[许可与版权](LICENSING.md)和[第三方资源说明](THIRD_PARTY_NOTICES.md)。
