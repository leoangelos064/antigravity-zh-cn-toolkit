# Antigravity 简体中文工具包

为 macOS 上的 **Antigravity 桌面版**和 **Antigravity IDE** 补全简体中文界面。桌面版在原作者补丁上补充菜单、设置、托盘和智能体面板的译文。IDE 另行处理编辑器语言资源、设置选项和内嵌智能体界面。两款应用分别构建，可以只安装其中一款。

| 应用 | 已验证版本 | 可在界面中核对的内容 |
| --- | --- | --- |
| Antigravity 桌面版 | 2.33.0，macOS Apple Silicon | 在「设置 → 常规」查看「后续消息的发送方式」，可选「等当前轮次结束后发送」或「中断当前轮次，立即发送」。模型选择器会显示「Gemini 4 Neon 高」。 |
| Antigravity IDE | 2.7.0，macOS Apple Silicon | 打开编辑器设置，可见「常用设置」「文本编辑器」等分类。工作台菜单、智能体侧栏和部分下拉选项也有对应译文。 |

当前 IDE 补丁版本为 `2026-11-21.1`。仓库保存补丁源码、词库和验证工具。构建时需自行准备对应版本的应用。桌面基础补丁来自 [MIMICTE/Antigravity-zh-CN](https://github.com/MIMICTE/Antigravity-zh-CN)。

## 获取工具包

使用能访问此私人仓库的 GitHub 账号，在终端执行以下命令。后续命令均从仓库根目录运行。

```sh
gh repo clone leoangelos064/antigravity-zh-cn-toolkit
cd antigravity-zh-cn-toolkit
npm ci --prefix audit
```

构建使用 Python 3、Node.js、npm 和 macOS 自带的 `codesign`。本机验证使用 Node.js 24.21.0。构建脚本用 macOS 的 `cp -cR` 创建应用副本，请在支持文件克隆的 APFS 磁盘上构建。

## 构建与安装

### Antigravity 桌面版

1. 准备 **2.33.0、只应用过原作者基础补丁**的 `Antigravity.app`。如果手里是干净原版，先保留原版副本，保存工作并退出两款应用，再运行 `python3 Antigravity-Patcher.py`。这个上游脚本会关闭匹配 Antigravity 的进程，直接修改「应用程序」中的桌面版，并尝试重新打开它。已有基础补丁时可跳过这一步。
2. 用下面的命令生成完整汉化版。示例采用上一步的默认应用位置。如果把基础补丁版放在别处，请改成其实际路径。

```sh
AGY_DESKTOP_BASELINE="/Applications/Antigravity.app" python3 supplement/build.py
```

构建后得到 `supplement/staged/Antigravity.app`。已经装过本仓库补充汉化的应用不能再次作为基础补丁输入。

### Antigravity IDE

先将对应版本的 IDE 安装在「应用程序」，并在 IDE 的扩展面板安装 Microsoft 的 **Chinese (Simplified) Language Pack**。运行「Configure Display Language」命令，选择简体中文（`zh-cn`）并按提示重启。构建脚本会从当前用户的 `~/.antigravity-ide/extensions/` 查找语言包。

准备与已安装 IDE **构建编号相同**的未汉化应用。若「应用程序」中正是干净原版，可以直接执行：

```sh
AGY_IDE_BASELINE="/Applications/Antigravity IDE.app" python3 ide/build.py
```

若已安装汉化版，把上面引号内的路径改为同版本原版副本的路径。输出为 `ide/staged/Antigravity IDE.app`。脚本会重建工作台语言资源、更新应用已有的文件校验清单，并验证本地签名。

### 验证后替换应用

1. 运行下节中对应应用的测试。构建脚本也会检查脚本语法和生成应用的签名。
2. 保存工作并完全退出要替换的应用。在 Finder 中将上面的 `staged` 目录内的应用拖入「应用程序」，选择「替换」。若需回退，可从保留的原版副本或对应版本的官方安装包恢复。
3. 从「应用程序」重新打开，在本文开头表格列出的位置核对译文。桌面版和 IDE 各有独立的输出，安装其中一个只会更新对应的应用。

## 验证命令

**桌面版**的第一项测试核对 3,231 条固定译文、动态模型名称和菜单操作。第二项读取本机内置 Swarm 看板的页面，检查按钮、提示以及用户正文的处理；需先在本机运行过带此内置插件的桌面版。第三项检查补丁只作用于指定的插件脚本。

```sh
node supplement/test.cjs
node audit/test-dom.cjs
AGY_TEST_DESKTOP="$PWD/supplement/staged/Antigravity.app" node audit/test-plugin.cjs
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

## 维护译文

| 要修改的内容 | 从哪里入手 |
| --- | --- |
| 桌面版与 IDE 共用的固定词条和动态文案 | [固定词库](supplement/phrases.json)、[模板规则](supplement/template-rules.json)、[动态文案](supplement/dynamic.js) |
| 桌面原生菜单、托盘和更新弹窗 | [桌面构建脚本](supplement/build.py)、[原生界面译文](supplement/native_zh.py) |
| IDE 设置标题、选项和智能体提示 | [设置名称](ide/settings-reviewed.tsv)、[选项值](ide/settings-enums-reviewed.tsv)、[智能体词条](ide/agent-reviewed.tsv) |
| IDE 工作台语言资源和构建校验 | [IDE 构建脚本](ide/build.py)、[手工补译](ide/manual.tsv) |
| 界面行为和插件测试 | [桌面测试](audit/)、[IDE 测试入口](ide/test.cjs) |

修改共享词库后，先运行桌面构建以重新生成 `supplement/injection.js`，再构建需要同步译文的 IDE。编辑固定词条时请保留格式占位符、快捷键和产品名。翻译针对界面控件，测试会单独检查聊天正文、代码和文件名。
