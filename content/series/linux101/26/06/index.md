---
title: Linux 101 第六讲：初识 DevOps 与云原生
summary: cclvi256 主讲 Rust 服务的构建与部署，演示了用 systemd 自动重启进程、用 Docker 持久化日志，以及用 Kubernetes 扩容、补齐副本和回滚版本。
date: 2026-12-13
type: 讲座
status: 已结束
series: linux101/26
importance: important
---

## 构建

Rust 服务 `lecture6-demo` 监听 `6767` 端口。`GET /ping` 返回 `pong`，`POST /echo` 原样返回请求正文，`GET /logs` 读取日志。每次启动时，服务都会新建一个日志文件 `/data/logs/<start_timestamp>.log`。

`GET /healthz` 用于检查服务状态。正常时返回 HTTP 200；调用 `/infect` 后，进程仍在运行，但健康检查返回 503。调用 `/cure` 可恢复到 200。无论服务是否健康，调用 `/kill` 都会让进程以退出码 67 结束。

![服务在健康、不健康和退出三种状态之间的转换](./assets/health.webp)

```bash
cargo run              # 构建并运行开发版本
cargo test             # 构建并运行测试
cargo build --release  # 生成优化后的可执行文件，不运行
```

### 构建依赖与持续集成

编译器版本、CPU 架构、C 运行库、优化选项和依赖版本都会影响构建产物。以下命令编译并运行 `hello.c`，输出 OpenSSL 版本：

```bash
cc hello.c -lcrypto -o hello
./hello
```

编译时需要头文件 `openssl/crypto.h`，链接时需要链接器能通过 `-lcrypto` 找到库，动态链接的程序运行时还需要相应的共享库。只安装运行时库，可能在编译时报 `openssl/crypto.h: No such file or directory`，或在链接时报 `cannot find -lcrypto`。

GitHub Actions 在每次推送代码或提交拉取请求时启动新的 Ubuntu 环境，安装开发包 `libssl-dev`，再构建并运行示例：

```yaml
name: build
on: [push, pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: sudo apt-get update
      - run: sudo apt-get install -y libssl-dev
      - run: make -C build-demo/openssl-version
      - run: ./build-demo/openssl-version/hello
```

### 运行时依赖与动态加载器

静态链接（`gcc -static hello.c`）将所需的库代码放入可执行文件，文件通常更大，更新库后需要重新链接。动态链接（`gcc hello.c`）则在 ELF 文件中记录加载器路径和所需的共享库，启动时由加载器装入这些库。

同一个动态链接 musl 的 x86-64 程序在 Alpine 上可以运行，复制到只装有 glibc 的系统上却报 `cannot execute: required file not found`，退出码为 127。

![动态链接 musl 的程序在 Alpine 上正常运行，在缺少 musl 加载器的系统上启动失败](./assets/loader.webp)

```bash
file hello-linux-musl-x86_64
uname -m
readelf -l hello-linux-musl-x86_64
```

`file` 显示程序的架构和链接方式，`uname -m` 显示目标机器的架构。两者都是 x86-64，但 `readelf -l` 的 `Requesting program interpreter` 一行指定了 `/lib/ld-musl-x86_64.so.1`。目标系统只有 glibc 的加载器 `ld-linux-x86-64.so.2`，内核找不到程序指定的加载器。可在目标环境中重新构建，或改用静态链接。

## 部署

### SSH 断开与终端会话

SSH 断开后，前台作业通常会收到 `SIGHUP`，默认动作是终止进程。`./app &` 只把作业放到后台；`disown %1` 将编号为 1 的作业移出当前 shell 的作业表；`nohup ./app &` 则让程序启动时忽略 `SIGHUP`。

使用 tmux 保留终端和输出历史：

1. 运行 `tmux new -s deploy` 创建会话，在其中启动 `./app`。
2. 按 `Ctrl+b`，再按 `d`，断开客户端。tmux 服务端继续维护会话中的窗口、窗格和进程。
3. 重新登录后用 `tmux ls` 列出会话，执行 `tmux attach -t deploy` 接回终端。客户端默认通过 Unix 套接字 `/tmp/tmux-<uid>/default` 连接原来的服务端。

Screen 对应的操作是 `screen -S deploy`、`Ctrl+a` 后按 `d`、`screen -ls` 和 `screen -r deploy`。

### systemd 管理服务

用户级服务单元 `~/.config/systemd/user/demo.service` 指定工作目录、启动命令、重启策略和自动启动目标：

```ini
[Unit]
Description=Linux 101 demo service
StartLimitIntervalSec=30s
StartLimitBurst=5

[Service]
Type=simple
WorkingDirectory=%h/docs/lecture-6/demo-service
ExecStart=%h/docs/lecture-6/demo-service/target/release/lecture6-demo
Restart=on-failure
RestartSec=1s

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user enable --now demo.service
systemctl --user status demo.service
```

修改单元文件后用 `daemon-reload` 重新加载配置。`start` 立即启动服务，`enable` 登记自动启动，`enable --now` 同时执行两项操作。`disable` 取消自动启动，不停止当前进程。用户管理器若需在开机时启动、登出后继续运行，可用 `loginctl enable-linger "$USER"` 启用，再用 `loginctl show-user "$USER" -p Linger` 查看状态。

- 调用 `/kill` 后，进程以 67 退出。systemd 等待 1 秒后重新启动服务，进程 PID 随之改变。启动频率限制为 30 秒内最多 5 次。
- 调用 `/infect` 后，`/healthz` 返回 503，但进程没有退出，`Restart=on-failure` 不会触发。
- 进程正常退出或通过 `systemctl --user stop demo.service` 停止时，systemd 不会自动重启它。

### 网络访问

应用只供同机反向代理访问时，可监听 `127.0.0.1:8080`，由反向代理处理 HTTPS 和鉴权。监听 `0.0.0.0` 则会接受来自所有本机 IPv4 接口的连接。防火墙或云安全组限制允许访问的来源、协议和端口，AppArmor、SELinux 等可进一步限制进程对文件的访问。

## 容器

### 镜像与分阶段构建

镜像包含程序、用户态依赖和启动信息。容器是镜像的运行实例。虚拟机各自运行独立的操作系统内核，Linux 容器共享宿主机内核，通过命名空间隔离进程等资源，用 cgroup 限制资源用量。

同一镜像启动的 `demo-a` 和 `demo-b` 共享只读层，各有独立的进程和可写层。OverlayFS 将上下层合并为容器可见的文件系统。写入上层的同名文件会覆盖下层内容，删除下层文件则会在上层留下隐藏该文件的标记。

![OverlayFS 将镜像只读层和容器可写层合并为容器内可见的文件系统](./assets/overlayfs.webp)

`Containerfile.debian` 分两阶段构建 `lecture6-demo`：

1. 在 `rust:1-trixie` 中先复制 `Cargo.toml` 和 `Cargo.lock`，用 `cargo fetch` 拉取依赖，再复制源码并执行 `cargo build --release`。只改源码时可复用依赖缓存。
2. 运行阶段使用 `debian:trixie-slim`，用 `COPY --from=build` 只复制可执行文件，保留兼容的 glibc 和加载器，不带入 Rust 工具链。`USER 10001:10001` 指定非 root 身份，`EXPOSE 6767` 声明端口，`CMD ["lecture6-demo"]` 指定启动命令。

### 端口映射与日志持久化

```bash
docker build -f Containerfile.debian -t lecture6-demo:0.1.0 .
docker volume create demo-data
docker run -d --name demo \
  -p 127.0.0.1:8080:6767 \
  -v demo-data:/data \
  lecture6-demo:0.1.0
curl -fsS http://127.0.0.1:8080/healthz
```

`-p` 将宿主机的 `127.0.0.1:8080` 转发到容器的 `6767` 端口。服务正常时，`curl` 输出 `healthy`。

`-v demo-data:/data` 把 Docker 管理的命名卷挂到 `/data`，日志写入卷内的 `logs/` 目录。删除容器会删除它的可写层，但不会删除命名卷。重建容器并挂回同一个卷后，之前的日志仍可读取。绑定挂载 `-v /srv/demo:/data` 则直接使用宿主机的 `/srv/demo` 目录。

### Docker Compose 与 Podman Quadlet

Docker CLI 通过 Unix 套接字向常驻的 `dockerd` 发送请求。单机部署后端和数据库等多个服务时，Compose 将镜像、端口和挂载集中写入 `compose.yaml`。同一项目默认网络中的容器可通过服务名互访。

```yaml
services:
  demo:
    build:
      context: .
      dockerfile: Containerfile.debian
    image: lecture6-demo:0.1.0
    ports:
      - "6767:6767"
```

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f demo
docker compose down
```

`down` 停止并删除项目容器和项目网络，默认保留镜像和命名卷。

Podman 可运行相同的 OCI 镜像，无需常驻的容器管理守护进程。用户级 Quadlet 配置保存在 `~/.config/containers/systemd/` 目录中。示例文件 `demo.container` 声明了镜像、端口和重启策略：

```ini
[Container]
Image=localhost/lecture6-demo:0.1.0
PublishPort=6767:6767

[Service]
Restart=on-failure

[Install]
WantedBy=default.target
```

执行 `systemctl --user daemon-reload` 后，Quadlet 生成 `demo.service`，再用 `systemctl --user start demo.service` 启动容器。

## 云原生

云平台统一调度 CPU、内存、存储和网络资源。应用以多个实例协同运行，平台按负载增减实例，在部分实例失效时补充副本。Kubernetes 负责调度工作负载，通过 containerd 或 CRI-O 运行容器。CI/CD 流程交付镜像和部署清单，Ingress 或 Gateway API 配置流量入口，Prometheus 和 OpenTelemetry 等工具采集指标和调用链数据。

以下命令管理 Kubernetes 中的 `web` Deployment：

1. **扩容**：执行 `kubectl scale deploy/web --replicas=6`，将期望副本数从 2 调到 6。`kubectl get pods` 显示 6 个 Pod 均为 `1/1 Running`。
2. **故障恢复**：执行 `kubectl delete pod web-7f8` 删除一个 Pod。原 Pod 进入 `Terminating`，控制器创建 `web-91bd` 补足副本。`kubectl get events` 中出现 `SuccessfulCreate` 事件。
3. **滚动更新与回滚**：执行 `kubectl set image deploy/web web=web:v2` 更新镜像，用 `kubectl rollout status deploy/web` 查看发布进度。`kubectl rollout undo deploy/web` 将部署回滚到上一版本。
