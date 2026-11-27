# Antigravity 简体中文工具包

为 macOS 上的 **Antigravity 桌面版**和 **Antigravity IDE** 补全简体中文界面。桌面版在原作者补丁上补充菜单、设置、托盘和智能体面板的译文。IDE 另行处理编辑器语言资源、设置选项和内嵌智能体界面。两款应用分别构建，可以只安装其中一款。

| 应用 | 已验证版本 | 可在界面中核对的内容 |
| --- | --- | --- |
| Antigravity 桌面版 | 2.35.2，macOS Apple Silicon | 在「设置 → 常规」查看「后续消息的发送方式」，可选「等当前轮次结束后发送」或「中断当前轮次，立即发送」。模型选择器会显示「Gemini 4 Neon 高」。 |
| Antigravity IDE | 2.7.0，macOS Apple Silicon | 打开编辑器设置，可见「常用设置」「文本编辑器」等分类。工作台菜单、智能体侧栏和部分下拉选项也有对应译文。 |

当前 IDE 补丁版本为 `2026-11-27.2`。仓库保存补丁源码、词库和验证工具。构建时需自行准备对应版本的应用。桌面基础补丁来自 [MIMICTE/Antigravity-zh-CN](https://github.com/MIMICTE/Antigravity-zh-CN)。

## 社区词库与本机用量

此次合并对照了 [Antigravity Context Viewer 的固定版本](https://github.com/elviscjn-cjn/antigravity-context-viewer/tree/c057717d1fc2cbe15ae0ce59287877d054eed4c2)。该版本的简中资源含 6,358 条固定映射，其中包含已覆盖的词条、特定版本的标签和上下文相关译法。本包采用了 114 条此前未命中的界面词条，覆盖计划审批、工作区权限、配额、终端和侧边栏。桌面菜单、IDE 工作台、聊天正文保护和应用更新继续由本包处理。例如 `Approve Plan` 显示为「批准计划」，`Quota Remaining` 显示为「剩余配额」。

双击仓库里的 [查看最近用量.command](查看最近用量.command)，可在终端看到最近有 Token 记录的 8 个对话。每一行显示该对话最近一次有计数的请求，包括时间、来源、模型、新增输入、缓存读取与输出。要看更多对话，可在仓库根目录运行 `./查看最近用量.command --limit 20`。脚本每次从本机桌面版与 CLI 的 `.system_generated/logs/transcript.jsonl` 读取快照，缺少计数的字段显示「未记录」。这个入口只展示本地请求记录。账户剩余额度、实时上下文占比和完整用量看板属于上游项目的功能。

上游的持久化安装器也会修改桌面应用，整套叠装可能影响本包的更新和签名校验。本包合并了词条，并按上游记录的日志格式实现用量查看。译文最初来自 [Antigravity-Chinese-Localization](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization)，相关授权见 [社区词库 MIT 许可证](licenses/Antigravity-Chinese-Localization.txt)和 [Context Viewer MIT 许可证](licenses/Antigravity-Context-Viewer.txt)。

## 获取工具包

使用能访问此私人仓库的 GitHub 账号，在终端执行以下命令。后续命令均从仓库根目录运行。

```sh
gh repo clone leoangelos064/antigravity-zh-cn-toolkit
cd antigravity-zh-cn-toolkit
npm ci --prefix audit
```

构建使用 Python 3、Node.js、npm 和 macOS 自带的 `codesign`。本机验证使用 Node.js 24.21.0。IDE 构建脚本用 macOS 的 `cp -cR` 创建应用副本，请在支持文件克隆的 APFS 磁盘上构建。

## 构建与安装

### Antigravity 桌面版

从 2.35.0 起，已安装的桌面汉化版可以在 Antigravity 菜单中点「检查更新」。发现新版本后，点「准备更新」。工具会从 Google 下载 Apple Silicon 官方包，核验应用标识、开发者签名、架构和版本，构建并测试汉化。看到「新版已通过检查」后，保存工作并点「重启并更新」。从 2.35.2 起，下载和汉化测试完成后才会提示重启。若中途退出应用，再次选择准备更新时可复用已完整下载的官方包。

首次从旧版升级时，也可以挂载 Google 官方 DMG，把下面的示例位置换成磁盘映像中的应用路径。从仓库根目录运行：

```sh
python3 supplement/update_desktop.py --official-app "/Volumes/Antigravity/Antigravity.app"
```

这个命令会在签名和汉化测试全部通过后替换「应用程序」中的桌面版并重新启动，请先保存工作。同版本重新安装可加 `--reapply`。应用菜单会使用构建时记录的本机工具包和 Python、Node.js 路径；如移动了工具包或移除了运行环境，可用此命令从新位置重新安装。更新记录在 `~/Library/Logs/Antigravity/zh-update.log`。

### Antigravity IDE

先将对应版本的 IDE 安装在「应用程序」，并在 IDE 的扩展面板安装 Microsoft 的 **Chinese (Simplified) Language Pack**。运行「Configure Display Language」命令，选择简体中文（`zh-cn`）并按提示重启。构建脚本会从当前用户的 `~/.antigravity-ide/extensions/` 查找语言包。

准备与已安装 IDE **构建编号相同**的未汉化应用。若「应用程序」中正是干净原版，可以直接执行：

```sh
AGY_IDE_BASELINE="/Applications/Antigravity IDE.app" python3 ide/build.py
```

若已安装汉化版，把上面引号内的路径改为同版本原版副本的路径。输出为 `ide/staged/Antigravity IDE.app`。脚本会重建工作台语言资源、更新应用已有的文件校验清单，并验证本地签名。

### 手工构建的 IDE 如何安装

1. 运行下节的 IDE 测试。构建脚本也会检查脚本语法和生成应用的签名。
2. 保存工作并完全退出要替换的应用。在 Finder 中将上面的 `staged` 目录内的应用拖入「应用程序」，选择「替换」。若需回退，可从保留的原版副本或对应版本的官方安装包恢复。
3. 从「应用程序」重新打开，在本文开头表格列出的位置核对译文。

## 验证命令

**桌面版**的第一项测试核对 3,535 条固定译文、动态模型名称和菜单操作。第二项读取本机内置 Swarm 看板的页面，检查按钮、提示以及用户正文的处理；需先在本机运行过带此内置插件的桌面版。第三项检查补丁只作用于指定的插件脚本。第四项模拟官方服务提供新版本，检查菜单是否调用汉化更新工具。

```sh
node supplement/test.cjs
node audit/test-dom.cjs
node audit/test-plugin.cjs
node supplement/test-managed.cjs
```

**IDE** 的三项测试分别检查 16,558 条工作台语言资源和智能体面板的加载、设置名称及枚举值的显示、智能体按钮及提示文字。要复查已经安装的版本，把变量改为 `/Applications/Antigravity IDE.app`。

```sh
export AGY_TEST_APP="$PWD/ide/staged/Antigravity IDE.app"
node ide/test.cjs
node ide/test-settings.cjs
node ide/test-agent-review.cjs
```

## 应用更新后怎么处理

同一应用版本需要重装汉化时，可以从对应基础版本重新构建。升级到新的应用版本后，先记录新版本号和 IDE 构建编号，再用新版原件核对语言资源和界面结构。现有脚本会检查特定代码片段、词条数量或文件校验值。遇到不匹配时，应先适配脚本并重新测试，再替换正在使用的应用。旧版生成的整个应用会把软件本身也换回旧版。

| 遇到的情况 | 处理方法 |
| --- | --- |
| 构建提示已有 staged 应用 | 把前一次生成的同名应用移出对应的 `staged` 目录，再构建。 |
| IDE 构建一开始出现 `StopIteration` | 确认简体中文语言包装在 Antigravity IDE 中，其扩展目录里应有 `translations/main.i18n.json`。 |
| IDE 提示「安装似乎损坏」或应用无法打开 | 恢复同版本原版，核对构建编号后重新生成。使用完整的构建产物替换应用，确保资源文件、校验清单和签名来自同一次构建。 |
| 单个界面仍有英文或译文不通顺 | 记录应用名称、版本、页面路径和英文原文。若为按钮或下拉项，请注明是按钮文字、悬停提示还是选项，便于定位。 |

## 对话计划与中文摘要

对话里的计划进度、展开和收起按钮、技能筛选、插件权限、收件箱状态和项目导航由共享词库翻译。项目名称、文件路径和命令按原文显示。

希望智能体也用中文撰写新的计划、进度和思考摘要时，可将[中文摘要规则](rules/chinese-thought-summaries.md)放入 `~/.gemini/config/rules/`。在「自定义 → 已安装 → 技能与规则」中可查看。历史对话中模型已生成的自由文本仍可能显示原语言。

## 维护译文

| 要修改的内容 | 从哪里入手 |
| --- | --- |
| 桌面版与 IDE 共用的固定词条和动态文案 | [固定词库](supplement/phrases.json)、[模板规则](supplement/template-rules.json)、[动态文案](supplement/dynamic.js) |
| 桌面原生菜单、托盘和更新弹窗 | [桌面构建脚本](supplement/build.py)、[原生界面译文](supplement/native_zh.py) |
| IDE 设置标题、选项和智能体提示 | [设置名称](ide/settings-reviewed.tsv)、[选项值](ide/settings-enums-reviewed.tsv)、[智能体词条](ide/agent-reviewed.tsv) |
| IDE 工作台语言资源和构建校验 | [IDE 构建脚本](ide/build.py)、[手工补译](ide/manual.tsv) |
| 界面行为和插件测试 | [桌面测试](audit/)、[IDE 测试入口](ide/test.cjs) |

修改共享词库后，先运行桌面构建以重新生成 `supplement/injection.js`，再构建需要同步译文的 IDE。编辑固定词条时请保留格式占位符、快捷键和产品名。翻译针对界面控件，测试会单独检查聊天正文、代码和文件名。
