---
title: Linux 101 第四讲：Git 与开源协作
summary: MingxuanGame 演示了 Git 提交与回退、分支合并和远程同步，以及在 Forgejo 上为 grade-checker 提交测试用例和评审 Pull Request 的流程。
date: 2026-11-21
type: 讲座
status: 已结束
series: linux101/26
importance: important
---

## 版本控制与 Git

版本控制系统记录文件的修改历史，便于比较版本、回退改动和合并多人的修改。Linux 内核开发早期通过邮件收发补丁，2002 年开始使用 BitKeeper。2005 年，BitKeeper 收回免费授权，Linus Torvalds 为管理内核代码开发了 Git。

Git 是分布式版本控制系统。编辑、提交、查看历史和合并分支都可以在本地完成。GitHub、GitLab、Forgejo 等平台托管远程仓库，提供代码评审和问题跟踪等功能。

## 本地仓库与提交

在 `linux101-git-learn` 目录初始化仓库，指定初始分支为 `main`：

```bash
mkdir linux101-git-learn
cd linux101-git-learn
git init -b main
```

首次提交前，用 `git config user.name "Your Name"` 和 `git config user.email "you@example.com"` 设置提交者的姓名和邮箱。加上 `--global` 后，配置对当前用户的所有仓库生效。

### 提交成绩判断程序

`pass.c` 读取一个整数。读取失败或成绩超出 0 至 100 的范围时输出 `Invalid`；成绩达到 60 分时输出 `Pass`，否则输出 `Fail`。

![pass.c 的输入检查、及格判断和编译提交步骤](./assets/pass.webp)

```bash
gcc pass.c -o pass
./pass
git status
git add pass.c
git status
git diff --staged
git commit -m "feat: check whether a score passes"
```

- **工作区**：编译后，`git status` 将源码 `pass.c` 和可执行文件 `pass` 都列为未跟踪文件。
- **暂存区**：`git add pass.c` 只暂存执行命令时的源码。此后再修改 `pass.c`，`git diff` 显示尚未暂存的改动，`git diff --staged` 显示准备提交的改动。
- **本地仓库**：`git commit` 将暂存区的快照写入提交历史。可执行文件 `pass` 仍在工作区，未纳入版本控制。

### 单独提交项目说明

在仓库根目录新增 `README.txt`，写明程序用途、输入范围和编译命令，作为第二次提交：

```bash
git status
git add README.txt
git commit -m "docs: describe score check and build steps"
git log --graph --oneline --all
```

`git log` 显示提交号、作者、时间和提交说明。`--oneline` 将每次提交缩为一行，`--graph` 画出提交之间的关系，`--all` 同时显示各分支的历史。

## 提交图与版本回退

Git 的提交历史是一张有向无环图，每个提交指向其父提交。分支名指向某次提交，`HEAD` 通常指向当前分支。图中 `main` 和 `feat` 从 C1 分叉，`main` 上的 C2 修复了问题，`feat` 上的 C3 和 C4 分别增加了两项功能。

![main 指向 C2，feat 指向 C4，两个分支的共同祖先为 C1，HEAD 指向 main](./assets/commit-graph.webp)

对于尚未推送的本地提交，`git reset` 可以将当前分支移回父提交 `HEAD~1`：

| 命令 | 暂存区 | 工作区 |
| --- | --- | --- |
| `git reset --soft HEAD~1` | 保持不变 | 保持不变 |
| `git reset HEAD~1`（默认 `--mixed`） | 重置到父提交 | 保留改动，可重新暂存 |
| `git reset --hard HEAD~1` | 重置到父提交 | 已跟踪文件恢复到父提交，未提交的修改会丢失 |

回退后，`git reflog` 可以查找本地 `HEAD` 的移动记录。找到回退前的提交号后，用 `git switch -c recover <提交号>` 从该提交新建恢复分支。`reflog` 无法恢复从未提交的工作区修改。

对于已经推送到共享分支的提交，`git revert <提交号>` 会新增一次反向提交，抵消指定的改动，保留原有历史。

## 分支开发与合并

用 `git switch -c feat/classify-grades` 新建并切换到成绩分级分支。保留 `pass.c` 的输入检查，将及格判断替换为五档分级：

```c
if (s >= 90) puts("A");
else if (s >= 80) puts("B");
else if (s >= 70) puts("C");
else if (s >= 60) puts("D");
else puts("F");
```

重新编译并测试后，在功能分支上提交修改，再切回 `main` 合并：

```bash
git add pass.c
git commit -m "feat: classify scores into five grades"
git switch main
git merge feat/classify-grades
git log --graph --oneline --all
```

如果 `main` 没有新增提交，Git 默认将 `main` 直接移到功能分支的最新提交，称为**快进合并**。如果两个分支像提交图中那样各有新提交，普通合并会生成一个以两端提交为父提交的合并提交。

两个分支对同一处内容的修改不兼容时，Git 会暂停合并。`git status` 列出冲突文件。文件中，`<<<<<<< HEAD` 到 `=======` 之间是当前分支的内容，`=======` 到 `>>>>>>>` 之间是待合并分支的内容。手动整理代码、删除标记后，用 `git add` 暂存已解决的文件，再用 `git commit` 完成合并。`git merge --abort` 可取消本次合并。

## 在 Forgejo 上同步仓库

在 [Forgejo](https://gitea.osa.moe/) 新建空仓库，复制克隆地址。在本地仓库中将该地址命名为 `origin`，推送 `main` 分支：

```bash
git remote add origin <仓库地址>
git remote -v
git push -u origin main
```

`git remote -v` 列出远程仓库的拉取和推送地址。`-u` 将 `origin/main` 设为本地 `main` 的上游分支，后续在 `main` 上可直接执行 `git push` 和 `git pull`。

在网页端修改 `README.txt` 中的一句话并提交，再从本地查看差异、同步文件：

```bash
git fetch origin
git diff main origin/main -- README.txt
git pull --ff-only
git log --oneline
```

`git fetch` 下载新提交并更新 `origin/main`，不修改本地 `main` 和工作区。`git diff` 显示两个版本的 `README.txt` 有哪些差异。`git pull --ff-only` 只允许快进更新；本地和远程分支已分叉时会停止。

对于已有的远程仓库，`git clone <仓库地址>` 会下载代码和提交历史，默认创建同名目录并配置好 `origin`。

## 为 grade-checker 贡献测试用例

1. 阅读 [grade-checker](https://gitea.osa.moe/MingxuanGame/grade-checker) 的 `README.md`，了解程序的运行方式；查阅 `CONTRIBUTING.md` 中的测试文件格式和提交流程。
2. 在 Forgejo 上将上游仓库 Fork 到个人账号，用 `git clone` 克隆个人副本，再用 `git switch -c` 新建测试分支。
3. 按规定格式写入一组输入和预期输出，运行测试，检查差异，将测试文件提交并推送到个人 Fork。
4. 新建 Pull Request（PR），目标分支（base）选上游仓库的 `main`，来源分支（compare）选个人 Fork 中的测试分支。标题和描述说明新增的测试用例及其覆盖范围。

![从个人 Fork 的分支向上游仓库发起 Pull Request 并跟进评审](./assets/pull-request.webp)

维护者查看改动后，可以提出修改意见或批准合并。贡献者向原分支推送的后续提交会自动加入同一个 PR。评审通过后，维护者可按项目约定创建合并提交、变基合并或将多次提交压缩为一次提交。

### 提交与评审规范

每次提交和每个 PR 只处理一件事。提交说明沿用项目贡献指南或已有历史的格式。Conventional Commits 用类型、可选的作用域和简短描述标明修改内容，常见类型有 `feat`、`fix`、`docs`、`refactor` 和 `test`。

```text
docs(readme): fix install steps
feat(profile): add avatar upload
```

使用 AI 编程工具前，先明确代码结构、设计要求和项目规范。提交前逐项审查 diff，确认每处修改的用途和测试结果，避免把无关改动交给维护者评审。

### 问题反馈与社区讨论

提问前先检索文档、FAQ 和已有讨论。报告 Bug 时列出运行环境、最小复现步骤、已做的尝试、预期结果和实际结果。功能建议和使用体验可在 Issue 或 Discussion 中讨论。其他贡献包括答疑、整理和翻译文档、测试新版本。

## 常用命令与工具

| 命令 | 用途 |
| --- | --- |
| `git show <提交>` | 查看提交说明与改动 |
| `git blame <文件>` | 逐行查看最后修改该行的提交和作者 |
| `git stash`、`git stash pop` | 临时保存、恢复未提交的改动 |
| `git rebase -i <提交>` | 交互式重排、合并或改写提交 |
| `git cherry-pick <提交>` | 将指定提交的改动应用到当前分支 |
| `git tag v1.0` | 给当前提交打版本标签 |
| `git clean -fd` | 删除未跟踪且未被忽略的文件和目录，删除的内容无法通过 Git 恢复 |

VS Code 中，GitLens 显示逐行修改记录，Git Graph 展示分支与合并图，Git History 用于查看文件历史和比较提交。

- 交互教程：[Learn Git Branching](https://learngitbranching.js.org/)、[Introduction to Git](https://github.com/gitcn-org/introduction-to-git)、[Introduction to GitHub](https://github.com/gitcn-org/introduction-to-github)
- 命令参考：[《Pro Git》中文版](https://git-scm.com/book/zh/v2)、[Git 官方文档](https://git-scm.com/docs)、[Git 速查表](https://git-scm.com/cheat-sheet)
