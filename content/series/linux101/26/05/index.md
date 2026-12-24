---
title: Linux 101 第五讲：OS/CompArch 初步
summary: 寅默（YinMo19）讲解了进程创建、AArch64 指令与流水线、系统调用和线程调度，演示了信号处理与 systemd 服务管理。
date: 2026-11-29
type: 讲座
status: 已结束
series: linux101/26
importance: important
---

## 程序与进程

`hello.c` 向标准输出写入一行文本，随后返回 `0`：

```c
#include <stdio.h>

int main(void) {
    printf("Hello, world!\n");
    return 0;
}
```

```sh
gcc -O2 hello.c -o hello
./hello
```

磁盘上的 `hello` 是 ELF 可执行文件，包含文件头、机器指令（`.text`）和初始数据（`.data`）等。进程是程序的一次运行实例，有自己的进程号（PID）、虚拟地址空间、寄存器状态和打开的文件。同一份 `hello` 可以同时在多个进程中运行。

Bash 在前台执行 `./hello` 的过程：

1. Bash 调用 `fork()` 创建子进程。
2. 子进程调用 `execve()`，用 `hello` 替换原来的进程映像，PID 不变。
3. 对于动态链接的 `hello`，内核和动态链接器 `ld.so` 完成装载，C 运行时的启动代码调用 `main()`。
4. Bash 等待子进程结束，取得退出状态后继续接收命令。

进程的虚拟地址空间分为代码、数据、堆、共享库映射和栈等区域。内存管理单元（MMU）按页表把虚拟地址转换为物理地址。`cat /proc/self/maps` 显示 `cat` 进程自身的内存映射，包括 `/usr/bin/cat`、`[heap]`、`libc.so.6` 和 `[stack]`。启用地址空间布局随机化（ASLR）后，多次运行时共享库、栈等区域的起始地址可能不同。

## AArch64 指令与寄存器

指令集架构（ISA）规定了处理器能执行的指令，调用约定规定了函数之间传递参数和返回值的方式。函数 `int add(int a, int b) { return a + b; }` 在 AArch64 下可优化为以下指令：

```asm
add w0, w0, w1
ret
```

按 AAPCS64 调用约定，两个 `int` 参数分别放在 `w0` 和 `w1`，相加后的结果写回 `w0`。`w0` 至 `w30` 对应通用寄存器 `x0` 至 `x30` 的低 32 位。`SP` 指向栈顶，`PC` 记录指令地址，`NZCV` 保存运算结果的负、零、进位和溢出标志。

在 Linux AArch64 上用 GCC 15 的 `-O2` 选项编译后，`objdump -d hello` 显示 `main` 中的调用指令为 `bl puts@plt`。原来的 `printf` 没有格式转换，字符串以换行结尾，返回值也未使用，编译器将其替换为自带换行的 `puts`。

AArch64 指令固定为 4 字节，顺序执行时 `PC` 每次增加 4。地址 `0x400590` 处的 `bl` 把返回地址 `0x400594` 存入 `x30`，再跳转到目标地址。`ret` 默认按 `x30` 中的地址返回。

## 流水线与缓存

经典五级流水线把指令执行分为取指（IF）、译码（ID）、执行（EX）、访存（MEM）和写回（WB）。

![五条指令在五级流水线中的执行时序](./assets/pipeline.webp)

第 5 个周期，`stp` 写回、`adrp` 访存、`add` 执行、`mov` 译码、`bl` 取指。每条指令仍需 5 个周期，但在没有停顿的情况下，流水线填满后每周期完成一条指令，5 条指令共用 9 个周期。

条件分支的结果尚未确定时，等待结果会使流水线出现空泡。处理器可以预测分支方向并提前取指，预测错误时丢弃错误路径上的工作。编译器也可以用条件选择指令替代部分分支。

4 GHz 处理器的一个时钟周期为 0.25 纳秒，一次约 100 纳秒的主存访问相当于 400 个周期。L1、L2 和部分芯片上的 L3 或系统级缓存（SLC）逐级增加容量，访问延迟也逐级上升。Apple M4 Pro 的每个性能核有 128 KB 的 L1 数据缓存，5 个性能核共享 16 MB 的 L2 缓存，缓存行大小为 128 字节。

## 从标准输出到系统调用

`strace -e write ./hello` 跟踪到的系统调用为：

```text
write(1, "Hello, world!\n", 14) = 14
```

文件描述符 `1` 表示标准输出。字符串连同换行共 14 字节，返回值 `14` 表示实际写入了 14 字节。标准输出连接到伪终端（PTY）时，libc 将缓冲区中的字节交给 `write`，内核的伪终端驱动接收数据，终端模拟器或 `sshd` 从另一端读出数据。

![libc 通过 write 向伪终端写入数据，终端或 sshd 从另一端读取](./assets/write.webp)

在 Linux AArch64 上，直接发起这次系统调用的指令为：

```asm
mov x0, #1      // 文件描述符
adr x1, msg     // 缓冲区地址
mov x2, #14     // 字节数
mov x8, #64     // write 的系统调用号
svc #0
```

`svc #0` 触发同步异常，CPU 从用户态（EL0）进入内核态（EL1）。内核保存用户态寄存器，按 `x8` 中的调用号查表，使用 `x0` 至 `x5` 传递的参数执行系统调用。返回值放在 `x0` 中，`eret` 使程序回到用户态继续执行。

内核通过虚拟文件系统（VFS）、终端子系统（TTY）等把请求交给相应的驱动。驱动可通过内存映射 I/O（MMIO）读写设备寄存器；设备可通过直接内存访问（DMA）传输数据，通过中断通知 CPU。

## 线程调度与进程状态

同一进程内的线程共享代码、数据和堆，各自有栈和寄存器状态。Linux 把每个线程作为一个调度单位（task），`ps -T -p PID` 列出指定进程的线程。

单个核心交替执行多个任务，称为并发；多个核心同时执行不同任务，称为并行。例如，多个线程分别下载小说的不同章节时，一个线程等待网络响应，另一个线程可以处理已收到的内容。

系统调用引起的**模式切换**只改变 CPU 的特权级，返回用户态时仍可继续执行原线程。若任务 A 等待 I/O 或时间片用完，调度器选中任务 B，内核就要保存 A 的执行现场、恢复 B 的现场，这称为**上下文切换**。跨进程切换还可能需要切换地址空间，降低缓存和地址转换后备缓冲器（TLB）的命中率。

![进程在就绪、运行、睡眠、暂停和僵尸状态之间的转换](./assets/states.webp)

`ps -o pid,stat,cmd` 输出中，`STAT` 的首字符表示进程状态：

| 状态 | 含义 |
| --- | --- |
| `R` | 正在运行，或已就绪、等待调度 |
| `S` | 可中断睡眠，等待事件或信号 |
| `D` | 不可中断睡眠，通常在等待 I/O |
| `T` | 已暂停，收到 `SIGCONT` 后可继续执行 |
| `Z` | 已退出，父进程尚未通过 `wait()` 或 `waitpid()` 回收退出状态 |

## 信号处理与退出

在终端的默认设置下，按下 `Ctrl+C` 后，终端模拟器写入字符 `0x03`，内核的 TTY 行规程向前台进程组发送 `SIGINT`。Linux 信号由内核递送给进程，区别于设备向 CPU 发出的硬件中断和执行 `svc` 引起的同步异常。

`hello-signal` 用 `sigaction()` 注册 `SIGINT` 和 `SIGTERM` 的处理函数：

```c
static volatile sig_atomic_t got = 0;

static void on_signal(int sig) {
    got = sig;
}
```

```c
struct sigaction sa = {0};
sa.sa_handler = on_signal;
sigemptyset(&sa.sa_mask);
sigaction(SIGINT, &sa, NULL);
sigaction(SIGTERM, &sa, NULL);
```

内核在用户栈上保存被打断的执行现场，返回用户态后由原线程执行信号处理函数。处理函数返回时，`rt_sigreturn` 恢复原来的现场。`printf` 不具备异步信号安全性，因此处理函数只记录信号编号，主循环检测到 `got` 非零后再打印 `bye`、清理资源并返回 `0`。

| 命令 | `hello-signal` 的行为 |
| --- | --- |
| `kill -STOP PID` | 暂停，状态变为 `T`。`SIGSTOP` 不可捕获 |
| `kill -CONT PID` | 恢复执行 |
| `kill -TERM PID` 或 `kill PID` | 处理函数记录信号，主循环清理后正常退出 |
| `kill -KILL PID` 或 `kill -9 PID` | 强制终止，不执行处理函数。处于不可中断睡眠的任务可能要等到醒来才退出 |

`main` 正常返回时，C 运行库刷新标准 I/O 缓冲区，再通过系统调用退出。内核释放进程占用的内存、关闭文件描述符，保留退出状态并通知父进程。父进程通过 `waitpid()` 取得子进程的退出状态。

## systemd 服务管理

在使用 systemd 的 Linux 系统上，内核启动的第一个用户态进程是 PID 为 1 的 systemd。它通过服务单元管理后台进程。macOS 使用 `launchd` 和 `plist` 配置文件管理常驻进程。

`/etc/systemd/system/hello.service` 将常驻程序 `hello-signal` 配置为系统服务：

```ini
[Unit]
Description=Linux 101 hello demo

[Service]
ExecStart=/usr/local/bin/hello-signal
Restart=on-failure
RestartSec=2
DynamicUser=yes

[Install]
WantedBy=multi-user.target
```

`ExecStart` 指定可执行文件，`DynamicUser=yes` 为服务动态分配非 root 用户。`systemctl start` 立即启动服务，`enable` 将服务加入 `multi-user.target` 的启动依赖，`enable --now` 同时执行两项操作。

```sh
sudo systemctl start hello
systemctl status hello
journalctl -u hello -f
```

`systemctl status` 显示服务状态和主进程 PID，`journalctl -u hello -f` 持续显示新日志。`Restart=on-failure` 和 `RestartSec=2` 指定服务失败后等待 2 秒重启：

- 程序正常返回 `0`，或收到 `SIGTERM` 后清理并返回 `0`，不重启。
- 程序返回 `3` 或被 `SIGKILL` 终止，systemd 启动新进程。演示中，原进程 PID 为 `751`，重启后变为 `764`。
- `sudo systemctl stop hello` 主动停止服务，不触发自动重启。`sudo systemctl restart hello` 主动重启服务，`sudo systemctl disable hello` 取消开机自启。

## DNS-01 域名验证与证书签发

内网服务使用域名申请证书时，DNS-01 验证不要求证书颁发机构（CA）直接访问内网主机。申请方在域名下添加指定的 TXT 记录，CA 查询该记录以验证域名控制权。演示中，添加记录后约 20 秒，DNS 记录生效，验证通过后 CA 签发证书。
