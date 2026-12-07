---
title: Linux 101 · 2026 秋
summary: 最新一期 Linux 101 带着全新内容回归！六大主题，从自由软件、Linux 发行版到 AI 工具与开源协作，零基础也能参加，更有免费 Token 等配套教学资源。
start: 2026-10-11
status: 进行中
tags: [Linux, 开源, 实践]
pinned: true
cover: ./assets/poster.svg
coverAlt: Linux 101 2026 秋季系列讲座海报
hideCover: true
---

**震惊瘫坐，宛如见到原子弹爆炸？！** 最新一期 Linux 101 带着最潮最酷的全新内容回归了！

无论你是开源社区的大手子，还是“啥也不会”的小资历，都欢迎一起探索自由软件、Linux 发行版、AI 工具与开源协作等六大主题。从装好环境到命令行实操，再到用工具参与真实项目，大家一起动手把东西跑起来。

<div style="max-width: 600px; margin-inline: auto;">

![Linux 101 2026 秋季系列讲座海报](./assets/poster.svg)

</div>

## 报名与参与

**[填写报名问卷加入课程 →](https://wj.qq.com/s2/28152478/mmqs/)**

课程期间提供 **免费 Token**、练习环境等配套教学资源，**领取资源须先填写上方在线问卷**。

> 注：本页面标注的起始日期为报名开放日期（10 月 11 日）。

### 课程进度

- **第一讲：自由软件、开源与 Linux**（10 月 17 日 · T3201 · 主讲：寅默，已结束）：[查看课程回顾、现场小记与录播 →](/series/linux101/26/01/)
- **第二讲：从图灵到 Agent——AI、开源与 Linux**（10 月 24 日 · T3402 · 主讲：Fun10165，已结束）：[查看课程笔记与实操回顾 →](/series/linux101/26/02/)
- **后续场次**：具体时间与教室请留意本页更新及群内通知。

扫码加入 **2026 Linux101 QQ 群（群号：1129024688）**，获取课程通知并参与交流：

<div style="width: 50%; margin-inline: auto;">

![2026 Linux101 QQ 群二维码，群号 1129024688](./assets/qq-group.jpg)

</div>

没能来到现场的同学也可以通过腾讯会议线上参与：

<div style="width: 50%; margin-inline: auto;">

![Linux101 腾讯会议](./assets/meeting.jpg)

</div>

## 六讲课程大纲

### 第一讲：自由软件、开源与 Linux 入门

先搭起对 Linux 的整体认知，讲清楚自由软件、开源与 Linux 的来龙去脉。

- 自由软件与开源：GNU 计划、自由软件运动、开源运动与许可证基本概念。
- Linux 历史：Unix、GNU、Linux Kernel 与 GNU/Linux 生态。
- 系统基本概念：硬件、内核、操作系统、用户空间、Shell、Terminal、桌面环境与应用程序。
- Linux 生态：发行版、软件包、包管理器、桌面环境与服务器；比较 WSL、虚拟机与物理机。
- **实践**：通过 SSH 登录真实的 Linux 主机，浏览目录、切换路径，并在练习目录中尝试创建和删除文件。

### 第二讲：从图灵到 Agent——AI、开源与 Linux

梳理 AI 的发展脉络与生成式模型，分清模型、Agent 和开源工具之间的关系，并亲手用 Agent 跑通一次实际任务。

- AI 的演变：图灵测试、感知机、CNN、Transformer 与 AGI；Diffusion、Next Token Prediction 与 AIGC。
- Scaling Law、训练与推理成本，以及 API Key、Token 和账单。
- 从 Chat 到 Agent：模型、工具、执行环境与 Harness 如何配合。
- AI 时代的开源社区：闭源模型、开放权重与完全开源模型、训推框架、Agent、CVE 与安全风险。
- Linux 与开源工具如何成为 Agent 的常用环境，以及人类如何与 Agent 协作、纠错并判断能力边界。
- **实践**：使用 DeepSeek Harness 生成期末模拟卷，对比简短提示词与补充课程背景、往年题后的输出差异，练习拆解目标、纠错与核查。

### 第三讲：Linux 使用与生态实践

开始日常上手使用，通过高频命令和环境配置练出操作 Linux 的手感。

- 命令行基础：Terminal、Shell、bash / zsh，以及 `pwd`、`ls`、`cd`、`mkdir`、`cp`、`mv`、`rm`、`cat` 等常用命令。
- 文件系统：目录结构、绝对路径、相对路径，以及 `/home`、`/etc`、`/usr`。
- Shell 思维：管道、重定向与小工具组合。
- 软件管理：软件包、依赖、软件源与 apt，了解不同发行版的生态差异。
- Linux 个性化：Shell 配置、终端美化、编辑器与桌面环境体验。
- **实践**：完成基础操作任务，更换软件源、安装常用软件并配置个人终端环境。

### 第四讲：Git、开源协作与社区参与

学会用 Git 管理代码，了解开源项目的协作流程与参与方式。

- 版本控制与 Git 基础：repository、commit、branch、merge、remote。
- 协作流程：clone、pull、push 与 Pull Request。
- 阅读开源项目：README、LICENSE、CONTRIBUTING 与 Issue。
- 开源贡献方式：代码、文档、翻译、测试与 Bug 提交。
- 技术交流：如何写 Issue、如何向社区有效提问。
- **实践**：创建 Git 仓库、完成 commit，并尝试通过 Pull Request 参与开源项目文档或示例修改。

### 第五讲：Linux 系统基础与服务器世界

不仅会用命令行，还进一步搞懂用户权限、进程、服务与网络背后的运行机制。

- 用户与权限：用户、用户组、`sudo` 与文件权限。
- 进程管理：程序、进程、后台运行与 PID。
- 系统服务：`systemd`、服务启动与日志查看。
- 网络基础：IP、端口、DNS 与 SSH。
- 服务器生态：结合协会的服务器、镜像站与监控系统，介绍云服务器、虚拟机与远程运维。
- **实践**：SSH 登录服务器，查看进程与服务状态并排查日志。

### 第六讲：容器、部署与现代 Linux 生态

把前面的 Linux 基础串到现代部署流程里，看看代码怎么一步步变成线上服务。

- 环境隔离：虚拟机与容器的区别。
- Docker 基础：Image、Container 与 Registry。
- 软件部署流程：代码 → 依赖 → 环境 → 服务 → 日志。
- 开源软件运行：阅读 README、配置环境与启动服务。
- 现代基础设施：结合镜像站、Docker 加速与服务器部署案例，介绍 Docker、CI/CD、Kubernetes 与可观测性。
- **实践**：运行 Docker 容器，修改配置、启动服务并查看日志，完整体验一次轻量部署流程。
