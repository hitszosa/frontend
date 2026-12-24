---
title: Linux 101 第三讲：Linux 命令行与包管理
summary: Doruche 讲解了终端与 Shell、文件路径和环境变量，演示了用管道和脚本统计日志、用 APT 安装软件及配置 Ubuntu 的 OSA 镜像源。
date: 2026-10-31
type: 讲座
status: 已结束
series: linux101/26
importance: important
---

## 终端与 Shell

图形界面适合浏览、选择和打开文件。批量处理几千份日志时，命令行可以把筛选、计数等操作组合起来，保存为脚本重复执行。

终端模拟器负责接收按键、显示字符。Bash、Zsh 等 Shell 负责解释命令、启动程序。同一个终端里也能运行 Python 交互式解释器或 `htop` 这样的全屏文字界面程序。

```text
$ python3 -q
>>> 1 + 1
2
>>> exit()
```

Shell 启动 `python3` 后，Python 在 `>>>` 提示符下读取输入、求值并显示结果。执行 `exit()` 后回到 Shell。

### 命令、参数与退出状态

`ls -l /home` 中，`ls` 是命令名，`-l` 指定长格式，`/home` 是要列出的目录。选项和操作对象都是参数。

- `echo "Hello world"` 和 `echo Hello world` 输出相同。前者用引号把含空格的文本作为一个参数传给 `echo`，后者传入两个参数。
- `ls -- -notes.txt` 中，单独的 `--` 表示选项结束。`ls` 把后面的 `-notes.txt` 当作文件名。仅加引号不能改变 `ls` 对开头横线的解释。
- `ls --help` 显示简要帮助，`man ls` 打开手册，`tldr ls` 列出常用示例。

`Ctrl+C` 请求中断前台程序，`Ctrl+D` 在空行处表示输入结束。`echo $?` 显示上一条命令的退出状态，通常 `0` 表示成功。Shell 根据退出状态决定是否执行 `&&` 或 `||` 后的命令：

```bash
mkdir backup && cp README.md backup/
test -f README.md || echo "找不到文件"
```

第一行仅在创建目录成功后复制文件。第二行仅在 `README.md` 不是普通文件或不存在时输出提示。

## 工作目录与文件系统

绝对路径 `/home/alice/projects/README.md` 从根目录 `/` 开始。相对路径 `README.md` 从进程的当前工作目录（CWD）开始。`pwd` 显示当前目录，`cd` 改变当前 Shell 的工作目录。

两个 Shell 起初都在 `/home/alice/projects`。其中一个执行 `cd backup` 后，两个 Shell 再分别执行 `cat README.md`，读到的就是原件和备份。

![两个 Shell 在 projects 和 projects/backup 下分别读取各自目录中的 README.md](./assets/working-directories.webp)

在 `backup` 目录中，`./README.md` 指向当前目录的备份，`../README.md` 指向父目录的原件。Shell 通常把 `~` 展开为用户主目录。`ls -a` 会列出 `.bashrc`、`.config/` 等名称以点开头的文件和目录。默认隐藏不影响访问权限。

Linux 将不同的文件系统挂载到同一棵目录树上。第二块硬盘上的文件系统挂载到 `/mnt/data` 后，盘里的 `photos` 目录就能通过 `/mnt/data/photos/` 访问。

挂载到 `/proc` 的是伪文件系统 procfs。执行 `cat /proc/uptime` 时，内核按当前状态提供数据。第一项是系统启动以来的秒数，间隔两秒读取，数值从 `1064413.94` 增至 `1064415.94`。

## 环境变量与命令查找

程序启动时除了接收命令行参数，还会收到一组环境变量。`HOME` 指定用户主目录，`LANG` 指定默认语言和地区，`PATH` 列出查找外部命令的目录。

```bash
COURSE=linux101
echo "$COURSE"
printenv COURSE
export COURSE
printenv COURSE
```

新建 Shell 变量 `COURSE` 后，Shell 能展开 `$COURSE`，所以 `echo` 输出 `linux101`。第一次启动的 `printenv` 在自己的环境中找不到 `COURSE`，没有输出。执行 `export COURSE` 后，再启动的 `printenv` 才输出 `linux101`。已经运行的进程不会同步更新。

查找名称中不含 `/` 的外部命令时，Shell 按 `PATH` 中的目录顺序搜索。例如 `PATH` 为 `/usr/local/bin:/usr/bin:/bin` 时，若第一个目录没有 `ls`，而第二个目录有，就执行 `/usr/bin/ls`。直接写 `/usr/bin/ls -l /home` 则不经过 `PATH` 查找。

## 标准流、重定向与管道

进程通过标准输入（`0`）读取数据，通过标准输出（`1`）写结果，通过标准错误（`2`）写诊断信息。日志文件 `app.log` 包含四行记录：

```text
INFO ready
ERROR timeout
INFO done
ERROR denied
```

```bash
grep ERROR < app.log > matched.txt 2> diag.txt
```

`<` 把 `app.log` 接到标准输入。`grep` 筛出的 `ERROR timeout` 和 `ERROR denied` 由 `>` 写入 `matched.txt`，诊断信息由 `2>` 写入 `diag.txt`。两种输出重定向都会清空文件原有内容，追加写入分别用 `>>` 和 `2>>`。

管道 `|` 把前一个程序的标准输出接到后一个程序的标准输入。`cat` 读取日志，`grep` 筛选含 `ERROR` 的行，`wc -l` 统计行数，结果为 `2`。`grep` 也能直接读取文件，省去 `cat`：

```bash
cat app.log | grep ERROR | wc -l
grep ERROR app.log | wc -l
```

![grep 从四行日志中筛出两行含 ERROR 的记录，wc 统计行数](./assets/log-pipeline.webp)

`cat app.log missing.log | wc -l` 的结果是 `4`。`missing.log` 不存在，`cat` 将诊断信息写到标准错误，仍由终端显示。普通管道只把 `app.log` 的四行内容传给 `wc`。

### 保存为 Shell 脚本

`count-errors.sh` 的内容如下：

```bash
#!/bin/bash
grep ERROR app.log | wc -l
```

在脚本和日志所在目录执行 `bash count-errors.sh`，由 Bash 读取脚本。另一种方式是给文件所有者增加执行权限，再直接运行：

```bash
chmod u+x count-errors.sh
./count-errors.sh
```

直接执行时，Linux 根据首行的 `#!` 指定的路径启动 `/bin/bash`。脚本中的相对路径 `app.log` 仍从进程的工作目录解析。

## 软件包与依赖

`demo-app` 的可执行文件在 `/usr/bin/`，资源在 `/usr/share/demo-app/`，配置在 `/etc/`，文档在 `/usr/share/doc/demo-app/`。软件包将这些文件一起分发。包管理器记录包名、版本、文件清单和依赖关系，用于安装、升级和卸载。

程序 A 和 D 共用同一个库 B 时，如果都要求 `B >= 2`，安装 B 2.0 就能满足依赖。如果 A 要求 `B >= 2`，D 要求 `B < 2`，则没有一个版本能同时满足这两个要求。

### APT 的索引与安装状态

Debian 和 Ubuntu 使用 APT 管理软件包。仓库发布 `demo-app` 2.0 时，本机索引和已安装版本仍可能都是 1.0。`sudo apt update` 刷新本地索引，已安装的程序仍是 1.0。`sudo apt upgrade` 根据索引、本机安装状态和依赖关系确定并执行升级方案。

![刷新索引后，仓库与本地索引中的 demo-app 为 2.0，已安装版本仍为 1.0](./assets/apt-index.webp)

查找、安装并运行 `cowsay`：

```bash
sudo apt update
apt search cowsay
apt show cowsay
sudo apt install cowsay
cowsay 'Hello, Linux!'
```

`apt search` 查找软件包，`apt show` 显示版本、架构和依赖等信息。`cowsay` 依赖 `perl` 和 `libtext-charwidth-perl`。如果依赖已满足，安装计划只新增 `cowsay`。确认计划后，APT 下载并校验软件包，安装文件并更新本机记录。卸载命令为 `sudo apt remove cowsay`。

### 配置 Ubuntu 镜像源

镜像站从上游同步软件包和仓库信息。更换镜像源会改变下载地址，下载速度取决于网络和站点状态，镜像与上游之间也可能存在同步延迟。

1. 在 `/etc/os-release` 中确认 Ubuntu 版本和发行版代号。
2. 在 [HITSZ OSA 开源软件镜像站](https://mirrors.osa.moe/) 查看 Ubuntu 仓库的同步状态、最近同步时间和对应版本的使用帮助。
3. 备份原有源配置，按版本修改 `/etc/apt/sources.list` 或 `/etc/apt/sources.list.d/ubuntu.sources` 中的仓库地址，保留发行版代号和签名校验设置。
4. 刷新本地索引，安装 `build-essential`，查看下载地址和速度。

```bash
sudo apt update
sudo apt install build-essential
```

### 预编译程序与多版本共存

预编译程序需要匹配 CPU 架构和操作系统。`ripgrep-14.1.1-x86_64-unknown-linux-musl.tar.gz` 中，`x86_64` 表示 CPU 架构，`linux` 表示目标系统，`musl` 表示目标 C 库环境。同一版本的 `x86_64-apple-darwin` 包面向 macOS。

Python 3.11 和 3.13 分别安装在 `/opt/python-3.11/` 和 `/opt/python-3.13/` 时，可以用完整路径指定解释器，也可以调整查找顺序：

```bash
export PATH=/opt/python-3.13/bin:$PATH
```

此后通过 `PATH` 查找 `python3` 时优先选用 3.13，3.11 仍保留在原目录。项目依赖可以分别用 Python 的 uv、Rust 的 Cargo 管理。`rustup` 可按项目选择 Rust 工具链，Nix 可为不同项目保留不同的软件版本和依赖组合。
