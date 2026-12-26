> **Zotero PaperFlow 17.0.9** · 设置页采用 BridgeFlow 横向标签，进入「存储维护」即可查看备份位置、策略和记录。[使用说明](docs/releases/v17.0.9.md)

# Zotero PaperFlow


**Zotero Flow Series · 投稿审稿**

*让研究的每一步衔接起来。 / Connect each step of research.*

管理手稿、投稿轮次与审稿回复。

[简体中文](README.md) · [English](README.en.md)

[![当前版本](https://img.shields.io/badge/version-17.0.9-245ac7?style=flat-square)](https://github.com/groele/Zotero-PaperFlow/releases/tag/v17.0.9) · [下载 XPI](https://github.com/groele/Zotero-PaperFlow/releases/download/v17.0.9/zotero-paperflow-17.0.9.xpi) · [问题反馈](https://github.com/groele/Zotero-PaperFlow/issues)

[产品定位](#overview) · [安装与更新](#installation) · [快速开始](#quick-start) · [核心功能](#features) · [设置与使用](#settings) · [数据、同步与外部服务](#data) · [兼容性与验证范围](#compatibility) · [常见问题](#troubleshooting) · [开发与详细文档](#development) · [系列产品](#series) · [项目来源与许可](#license)

<a id="overview"></a>

## 产品定位

面向需要跟踪论文处理过程的研究者，将手稿阶段、投稿历史、审稿意见、回复与关键日期连接到 Zotero 文献库。

本插件可以独立安装，按需与系列其他插件组合使用。

<a id="installation"></a>

## 安装与更新

1. 下载 [zotero-paperflow-16.4.6.xpi](https://github.com/groele/Zotero-PaperFlow/releases/download/v16.4.6/zotero-paperflow-16.4.6.xpi)（插件版本 **16.4.6**），不要安装 Source code ZIP。
2. 在 Zotero 打开 **工具 → 插件／附加组件**，从齿轮菜单选择 **从文件安装插件**。
3. 选择 XPI，完成安装；按提示重启 Zotero。

后续可在插件管理器中检查更新。自动检查／安装取决于 Zotero 与该插件的更新设置和兼容范围。升级或迁移前备份重要数据。

更新清单: [update.json](https://github.com/groele/Zotero-PaperFlow/blob/main/update.json) · 插件 ID: `zotero-paperflow@groele.org`.

更新清单同时保留旧 `researchflow@groele.org` 入口。

<a id="quick-start"></a>

## 快速开始

1. 打开工作台，新建手稿并关联需要的 Zotero 条目。
2. 记录投稿轮次、日期与处理状态，再逐条整理审稿意见和回复。
3. 更新看板并导出 JSON 备份；需要多设备使用时再配置同步。

<a id="features"></a>

## 核心功能

| 特色能力 | 能解决什么问题 | 实际边界 |
|---|---|---|
| 手稿看板与研究时间线 | 用阶段、状态和关键日期串联手稿、研究任务与进展，集中查看一篇论文从准备到发表的轨迹。 | 不替代 Zotero 的文献管理、PDF 阅读或文字处理软件中的引文功能。 |
| 投稿轮次的可追溯记录 | 为每次投稿保存目标期刊、日期、状态、决定与历史轮次，避免用零散笔记追踪流程。 | 记录由用户维护；插件不自动从期刊投稿系统抓取或验证外部状态。 |
| 审稿意见与回复工作台 | 将审稿意见、回复草稿、处理进度和相关 Zotero 文献放在同一工作流中，支持逐项推进。 | 回复文本是研究者的工作材料，不能替代对期刊决定或科学论证的人工审查。 |
| 并发保存与冲突恢复 | 本地优先保存，并在并发写入产生冲突时保留原草稿和独立备份，支持逐字段比较、预览与恢复。 | 恢复需要用户选择字段并确认；不会静默覆盖另一份草稿。 |
| 可携带备份与可选同步 | 导出/导入数据库备份，按需配置 WebDAV 或 GitHub 同步，并说明多设备冲突的处理边界。 | 远端同步是可选功能，凭据与服务可用性由用户和服务提供方管理。 |
| 分享图与本地保存 | 生成投稿/研究进度分享图，支持预览、复制与由用户选择位置的 PNG 保存。 | 图片仅呈现当前记录；不自动发布到社交平台或替代原始数据备份。 |

<a id="settings"></a>

## 设置与使用

冲突恢复入口：**Zotero 设置 → Zotero PaperFlow → 数据与同步 → 比较并恢复冲突草稿**。逐字段选择后先预览，再确认恢复；原草稿与独立恢复前备份保留。

在 **Zotero → 设置 → Zotero PaperFlow** 中查看插件偏好页。

Zotero 偏好页配置窗口和数据维护；工作台中的业务设置按实际模块使用。XPI 安装不要求 Node.js 或 Python。

<a id="data"></a>

## 数据、同步与外部服务

- 主数据库位于 Zotero 数据目录中的 researchflow-data.json；导出 JSON 用于备份和恢复。
- 在 **设置 → Zotero PaperFlow → 数据存储与备份** 设置本机快照。Windows 默认使用 `D:\Zotero Flow\PaperFlow`，每 24 小时检查变化，保留 11 份自动快照。切换目录不移动旧文件。备份为明文。校验后才可恢复，确认替换前请保存打开的手稿。设置、凭据、冲突草稿和 Zotero 文库不进入快照。
- Zotero 子笔记与插件数据库是不同的数据副本，不能仅凭子笔记同步认定整个工作台已同步。
- WebDAV 或 GitHub 同步需用户配置；连接前确认敏感审稿材料与凭据的保存和上传范围。

<a id="compatibility"></a>

## 兼容性与验证范围

| 项目 | 范围 |
|---|---|
| 当前插件版本 | 16.4.6 |
| 清单声明的 Zotero 范围 | `10.0` 至 `12.*`（面向 Zotero 10+ 现代 Web Components 架构） |
| 当前说明 | 严格 TypeScript 检查、16 项架构守卫、194 项单测及打包与标签自检全部通过；本版在 Windows Zotero 11.0 独立临时配置中通过备份面板及恢复流程的 14 项检查，并独立校验 3 份快照。未在 Zotero 10 或 12 进行实机验证。 |

插件版本与 Zotero 版本分别管理。清单允许安装，不代表所有版本、操作系统和外部服务均已验证。本版已完成自动化与 Chromium 页面验证；Zotero 主配置安装及原生视觉验收尚未完成。

<a id="troubleshooting"></a>

## 常见问题

迁移设备时优先核对导出的数据库和同步配置；导入替换前保留旧备份。投稿状态由用户维护，不能将记录界面理解为期刊系统的实时状态接口。

反馈时提供插件与 Zotero 版本、系统、操作步骤、预期／实际结果和脱敏错误。

<a id="development"></a>

## 开发与详细文档

普通安装无需开发环境。以下为仓库已有开发入口，涉及原生测试时使用独立配置。

```powershell
node --test tests/*.test.js
python scripts/test-release-package.py
python tools/build-xpi.py --update-feeds
python tools/build-xpi.py --verify-only
```

- [版本说明 / Release notes](docs/releases/v13.0.0.md)
- [产品简介 / Product profile](docs/brand/PRODUCT.md)
- [品牌规范 / Brand guide](docs/brand/BRAND.md)
- [README 模板 / README template](docs/brand/README-TEMPLATE.md)
- [后续提升清单 / Improvement priorities](docs/brand/IMPROVEMENTS.md)
- [原详细指南 · README.md](docs/reference/README.md)

原详细指南保留功能细节、快捷键、历史验证与完整致谢；其中版本和测试结果属于各自记录时间。

<a id="series"></a>

## 系列产品

| 产品 | 定位 |
|---|---|
| [Zotero RefFlow](https://github.com/groele/Zotero-RefFlow) | 文献发现 · 检索参考文献、被引文献与相关研究。 |
| [Zotero MetaFlow](https://github.com/groele/Zotero-MetaFlow) | 元数据整理 · 校验、规范并补全文献元数据。 |
| [Zotero ViewFlow](https://github.com/groele/Zotero-ViewFlow) | 阅读预览 · 在 Zotero 侧栏预览并复制格式化引文。 |
| [Zotero MindFlow](https://github.com/groele/Zotero-MindFlow) | 知识组织 · 将文献、批注与思路组织为可编辑导图。 |
| [Zotero TaskFlow](https://github.com/groele/Zotero-TaskFlow) | 任务推进 · 将文献研读转化为可追踪的任务与计划。 |
| [Zotero CiteFlow](https://github.com/groele/Zotero-CiteFlow) | 写作引用 · 追踪 Word 文档引用，并连接 Zotero 文献操作。 |
| [Zotero PaperFlow](https://github.com/groele/Zotero-PaperFlow) | 投稿审稿 · 管理手稿、投稿轮次与审稿回复。 |

各插件分别安装和更新；同属一个系列不意味着共享数据库或已自动联通所有流程。

<a id="license"></a>

## 项目来源与许可

**原创开发与版权声明：** Zotero PaperFlow 由项目权利人独立开发。项目权利人声明对自主创作的源代码、设计和文档拥有完整著作权；该声明不包括 Zotero、第三方库、外部数据、商标及其他第三方资产。详见 [COPYRIGHT.md](COPYRIGHT.md)。

**许可证：** 项目权利人选择以 [AGPL-3.0-or-later](LICENSE) 授权 PaperFlow 的原创代码，与 `package.json` 声明一致。著作权归属与许可证授权是不同概念；项目采用 AGPL 不意味着放弃著作权。开发依赖与第三方素材见 [THIRD_PARTY.md](THIRD_PARTY.md)。

本系列独立维护，并非 Zotero 官方产品。Zotero 及第三方名称、商标与材料归各自权利人所有。

[Release/tag policy](docs/release-tag-policy.md)


**致谢 / Acknowledgements：** 详细的上游作者、第三方项目贡献及版权归属请参见 [ACKNOWLEDGEMENTS.md](ACKNOWLEDGEMENTS.md)。致谢不代替原许可证、版权行或发布包应包含的通知。
