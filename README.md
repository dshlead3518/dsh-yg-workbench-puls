# 橙长台 · OrangeDesk（dsh-yg-workbench-puls）

个人成长工作台插件，进入 DeepSeek Harness（DSH）即可使用。

## 功能（v2.0.1）
- 五资本打分：时间 / 注意力 / 健康 / 信用 / 工作（打分弹窗，可提前打勾）
- 每日打卡（同日去重）；30 天计划任务可提前打勾
- 项目管理（立项 / 今日产出 / 交付物 / 推进状态）
- 每日记录、作品归档
- 三个列表页（记录 / 项目 / 作品）统一为：表单在上、已创建条目在下，最新在最上、最旧在最下
- AI 工具接口：workbench 工具（summary / raw / write / checkin / log / work / project），Bot 与 AI 可直接读写你的成长数据
- 数据只增不减：所有写入走并集，绝不覆盖或删除已有条目

## 数据保存
所有数据保存在本地：~/.dsh/workbench-plus/data.json（JSON 文件，随插件卸载而保留，卸载插件即停）。

## 安装（整段复制给 agent 即可执行）

**给 agent 的执行提示词（复制下面引用块整段发给任意 agent）：**

> 在本机安装 DSH 插件 dsh-yg-workbench-puls，desktop 和 web 两个 profile 都要装。
> 1. 用 DSH 自带 CLI，可执行文件 "%LOCALAPPDATA%\Programs\DeepSeek Harness\DeepSeek Harness.exe"，用 --expose-internals 指向 "%LOCALAPPDATA%\Programs\DeepSeek Harness\resources\app\dsh\node_modules\@deepseek-ai\dsh-desktop-host\lib\cli.js"。
> 2. 执行 plugin add，命令必须带 -w（否则报 ERR_PNPM_ADDING_TO_ROOT）。desktop 与 web 各执行一次同一条命令。
> 3. 验证：DSH 右下角出现 52x52 橙色按钮，点开 420x680 面板即安装成功。
> 4. 数据保存在 ~/.dsh/workbench-plus/data.json，卸载插件数据保留。

**一键复制（CMD / PowerShell 直接跑）：**

```
"%LOCALAPPDATA%\Programs\DeepSeek Harness\DeepSeek Harness.exe" --expose-internals "%LOCALAPPDATA%\Programs\DeepSeek Harness\resources\app\dsh\node_modules\@deepseek-ai\dsh-desktop-host\lib\cli.js" plugin add dsh-yg-workbench-puls -w
```

web profile 再执行一次上面同一条命令（或运行仓库内 install.bat），即完成两个 profile 安装。

## 卸载
plugin remove 后按钮即消失，本地数据文件保留。

## 说明
- 不联网，不上传任何数据
- 浮窗按钮位于 DSH 界面右下角（52x52 橙色），点击打开 420x680 面板

## 记录规则（AI 与人工都遵守）
1. 只记录 YG 或助手亲手创造、且有潜力的项目；只记录确实在赚钱的生意。
2. 永远先做完再记录，不提前记。记录要简洁，任一 agent 能照着复现。
3. 唯一两个可提前打勾的例外：30 天记录、五资本打卡。
4. 所有写入只在原有数据基础上「并集只增不减」，绝不删除或覆盖已有条目；写入统一走 workbench-safe-write.js 安全入口。
5. 展示顺序：表单在上、已创建条目在下，最新在最上、最旧在最下（项目 / 作品 / 记录三页一致）。