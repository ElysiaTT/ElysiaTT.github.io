# FluentLab 单词补全专项词库

本站的词汇练习来自公开词表和站内模拟材料，不代表 ETS 官方题库或考试命中率。词书之间共享相同拼写的进度。不同词形分别保留。基础词库有 3,827 个不同拼写，另有 22 个短词词形，共 3,849 个不同拼写。

## 短词辨析

「单词本 → 选择词书 → 短词辨析」收录 140 个常用短词和 485 句本站原创语境。保留首字母，两个字母的词只补一格（24 词），三个字母的词补两格（116 词）。选择 be / by 或 and / are 可集中练一对词，也可选同一词头的整组词。按 Enter 提交，再按 Enter 继续。无上下文时同一词头可有多种补法，每句按预设目标词判分。

同一轮会轮换例句，同一个词多次答对只推进一次复习进度。例句轮换位置留在本机。与原词库重合的 118 个词沿用已有记录。原有「填空原题词」保留 163 词，点缺字样式可回到相应的原句填空。

## 个人单词本

「我的单词本」沿用已收藏的单词。点击星标可以收词，取消星标只移出个人单词本。选中练习或模考复盘中的英文单词也可收词。词库外的单词需要自己填写释义，可附例句或笔记。收词支持 2 至 40 个英文字母，不区分大小写。

卡片与单词补全专项共用复习记录、错词与移除状态。启用同步后，收藏、个人词条、学习进度和已移除记录随学习备份一起同步。每日目标、当前词书和学习方式保留在当前设备；未完成的卡片组保留在当前浏览器标签页。

## 联想图、听音与拼写

图片联想模式为基础词库的 3,827 个词提供预设画面。原有 541 张图卡沿用之前的图形与联想句。其余 3,286 张图卡用 1 至 3 个图形表达具体事物、动作或抽象关系，配有关键词或联想句。每张图侧重一个记忆线索，多义词的其他含义以词条和上下文为准。

点「换个联想」可用中文或英文搜索图形。先点上方的已选图将其撤下，再选新图，改好提示语后保存。自选图和提示优先显示，只有主动选择恢复默认才会清除。自行添加的词库外单词仍可手动配图。

图形来自 [Twemoji](https://github.com/jdecked/twemoji)，© Twitter, Inc. and other contributors，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 提供。本站从 [@twemoji/svg 15.0.0](https://www.npmjs.com/package/@twemoji/svg/v/15.0.0) 选取优化的 SVG 图形，调整显示大小、排列并搭配中文联想句。图形保存在站内，选图和练词不会向第三方图片服务发送单词。

听音辨词使用设备的英文朗读功能。按 P 重播，也可以点击慢速播放。拼写闯关按每 5 个单词一关计分，最后一关可少于 5 词。输入完整单词后按回车提交，拼错可以重试。

## 每日打卡

在任意卡片模式或单词补全专项中作答即打卡，整篇补全练习收录的错词也会计入。每天按设备本地日期和不同拼写计数。日历可按月查看，每日详情包含已移除的历史词条。旧版只保存每个词的最近一次记录，无法重建已被覆盖的日期。启用同步后，日历按日期合并去重，个人配图及联想句按每个词最后一次修改保存。

## 词表与语境

- [New General Service List 1.2](https://www.newgeneralservicelist.com/new-general-service-list) 和 [New Academic Word List 1.2](https://www.newgeneralservicelist.com/new-academic-word-list)，Charles Browne、Brent Culligan、Joseph Phillips。使用两份基本统计 CSV 的词条和排序，统一大小写，剔除无法同时保留词首和挖空的 a、I，得到通用词 2,807 个、学术词 957 个。
- [本站材料](SOURCES.md) 的 24 篇补全练习贡献 163 个不重复答案词形。保留题中原来的挖空位置，复原同句其他答案。另从站内阅读和听力材料中截取语境，配合 FluentLab 原创例句、短语和中文释义。Fluova 部分 © 2026 [Fluova contributors](https://github.com/emrecpn/fluova/tree/693d42add036d5e6903e3089c99d948a0c832503/content)，[许可说明](https://github.com/emrecpn/fluova/blob/693d42add036d5e6903e3089c99d948a0c832503/content/LICENSE.md)。
- [Tatoeba 英语 CC0 数据集](https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences_CC0.tsv.bz2) 提供部分语境。保留原句编号，按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 提供。英文语音由设备朗读。
- 将目标词替换为填空标记，附中文提示和练习信息。词表与改编语料按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 共享。[完整许可](https://creativecommons.org/licenses/by-sa/4.0/legalcode)
- words.js 中的 rows 依次记录单词、释义、音标、语境、来源、可选的保留字母数。来源为整数时对应 Tatoeba ID，phrase 与 own 为原创内容，其余为站内题目标识。释义仅列部分常用义，可能随语境变化。

## 词典

音标和部分释义参考 [ECDICT](https://github.com/skywind3000/ECDICT)，精简字段、调整标点和部分词义，原始数据采用 MIT 许可。

MIT License

Copyright (c) 2025 Linwei

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## @twemoji/svg

MIT License

Copyright (c) 2023 Samuel Kopp

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
