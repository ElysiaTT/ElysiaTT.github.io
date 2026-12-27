# FluentLab 的 AI 批改

网页可以独立刷题。AI 批改需要同一台电脑上的本机助手运行。助手仅在 127.0.0.1 的 18768 端口监听。手机上的网页不会连接电脑上的助手。

## 已配置的 Windows 电脑

1. 双击项目里的 `toefl/Start-FluentLab.cmd`，保持启动窗口开启。助手打开的 GitHub Pages 标签页可以使用批改功能。
2. 如浏览器询问本地网络访问权限，允许该站点连接本机。右上角 AI 批改按钮亮绿点表示助手已读取密钥，不能证明每个云模型都有可用额度。点“检查本机连接”不会调用模型。
3. 在口语题录音后，点击“转写录音”。校对转写，再点击“分析口语”。也可以手动输入英文。复述的逐词对照在浏览器完成，口语反馈仅根据文字，不能诊断发音或语调。
4. 在邮件或讨论题中输入英文，点击“批改作文”。原文继续保留，可以修改后重新批改。反馈供自查，不提供官方成绩。
5. 关闭启动窗口或按 Ctrl+C 停止助手。重新启动后，请用新打开的页面配对。

浏览器无法从 GitHub Pages 连接时，可在同一台电脑打开 [本地版](http://127.0.0.1:18768/toefl/)。本地版与站点的练习进度各自保存。

## 数据和费用

- 离线模式使用本机 Vosk 识别单声道英文。手动输入和逐词匹配也不调用百炼。
- 切换到 Paraformer 并点击“转写录音”后，助手才会将当前录音发送给北京地域的 `paraformer-realtime-v2`。按录音分帧转写，识别结果可以修改。
- 点击“分析口语”或“批改作文”会把本题题目和回答文字发送给同地域的 `qwen-plus`。两项云服务都可能消耗额度或产生费用。停止等待无法撤销已经发出的请求。
- 如遇 `AllocationQuota.FreeTierOnly`，说明此模型的免费额度已耗尽且已开启用完即停。可以继续用离线转写。是否开启付费调用由账户持有人在[百炼控制台](https://bailian.console.aliyun.com/)决定。参见[免费额度及用完即停规则](https://help.aliyun.com/zh/model-studio/new-free-quota)。
- 助手不保存录音、转写或批改历史。离开本题前可复制修改稿。作文和做题进度按原有方式保存在浏览器中。网页配对信息仅对本次助手进程有效，密钥留在本机。

## 在另一台电脑配置

安装 Python 3.11 或更新版本和 aiohttp 3.x。下载仓库后，在 Windows 账户的用户环境变量里设置 `DASHSCOPE_API_KEY`，填写[百炼北京地域的 API Key](https://help.aliyun.com/zh/model-studio/get-api-key)。可选变量 `DASHSCOPE_WORKSPACE_ID` 用于同地域的业务空间专属域名。不要将密钥填入网页、启动脚本或提交到 Git。

若需要离线模式，安装 Python 包 `vosk`，从 [Vosk 英语模型列表](https://alphacephei.com/vosk/models)下载 `vosk-model-small-en-us-0.15`（Apache 2.0）。在仓库的同级目录创建 `fluentlab-tools`，将同名模型文件夹解压进去。启动脚本优先选择此目录下 `ai-env` 虚拟环境的 Python。缺少模型时仍可使用云转写和手动输入。

[Paraformer 接口文档](https://help.aliyun.com/zh/model-studio/websocket-for-paraformer-real-time-service) · [千问兼容接口文档](https://help.aliyun.com/zh/model-studio/compatibility-of-openai-with-dashscope)

## 专项训练

长难句的分层讲解直接在页面显示。可选的「AI 进一步讲解」会将原句和选中的意群发给百炼 Qwen Plus，可能计费。更新后如果本机助手已在运行，请重新启动以加载新任务与静态资源。跟读可先手动记录口述或使用离线转写。跟读匹配只核对文字，发音和停顿可通过「示范 → 我的录音」自行对照。专项录音在切换题目后释放，专项本组进度和文字暂存在当前标签页，已提交的每题最新结果可随学习记录备份和同步。
