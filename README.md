# 橙长台 · OrangeDesk（dsh-yg-workbench-puls）

个人成长工作台插件，进入 DeepSeek Harness（DSH）即可使用。

## 功能
- 五资本打分：时间 / 注意力 / 健康 / 信用 / 工作
- 每日打卡（同日去重）
- 项目管理（立项 / 今日产出 / 交付物 / 目标）
- 每日记录、作品归档
- 30 天计划与每日计划笔记
- AI 工具接口：workbench 工具（summary / raw / write / checkin / log / work / project），Bot 与 AI 可直接读写你的成长数据

## 数据保存
所有数据保存在本地：~/.dsh/workbench-plus/data.json（JSON 文件，随插件卸载而保留，卸载插件即停）。

## 安装
dsh plugin add dsh-yg-workbench-puls（desktop 与 web 两个 profile 均需安装），或运行仓库内 install.bat。

## 卸载
plugin remove 后按钮即消失，本地数据文件保留。

## 说明
- 不联网，不上传任何数据
- 浮窗按钮位于 DSH 界面右下角（52x52 橙色），点击打开 420x680 面板