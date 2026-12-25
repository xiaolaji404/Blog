---
slug: docker-pull-443-bug
author: "星陨"
pubDatetime: 2026-12-25T00:00:00+08:00
title: "为什么 Docker 能 pull，却在 build 时坚持访问 443？"
tags:
  - "Docker"
  - "BuildKit"
  - "容器"
description: "从 Docker pull 与 build 的不同请求路径出发，分析 insecure-registries、BuildKit 的 HTTP 回退机制，以及旧版本访问内部 HTTP 镜像仓库时的排查与处理方案。"
---

最近遇到一个很折腾人的问题。

内部的镜像仓库只提供 HTTP 服务，只开放 80 端口。`/etc/docker/daemon.json` 里已经配置了 `insecure-registries`，`docker info` 也能看到这项配置。直接执行 `docker pull`，镜像可以正常下载。

可一旦把同一个镜像写进 Dockerfile，执行 `docker build`，请求就跑到 443 端口去了：

```text
failed to resolve source metadata ...
Head "https://registry.example.com/v2/...":
dial tcp 10.0.0.10:443: connect: connection refused
```

把构建器换成传统模式，问题又消失了：

```bash
DOCKER_BUILDKIT=0 docker build .
```

表面上看，这很像是 BuildKit 没读取 Docker 的 insecure 配置。但把 Docker 26.1.4、内嵌 BuildKit v0.13.2 的代码完整走一遍之后，会发现事情没有这么简单：

**配置其实传进去了，真正出问题的是 BuildKit 对 HTTP 仓库的回退方式。**

这篇文章就沿着一次基础镜像拉取，把这件事讲清楚。

## 先弄清楚：build 和 pull 并不是同一条代码路径

假设 Dockerfile 第一行是：

```dockerfile
FROM registry.example.com/base/debian:latest
```

直接执行：

```bash
docker pull registry.example.com/base/debian:latest
```

这次请求由 Docker Engine 的传统镜像分发代码处理。

而执行：

```bash
docker build .
```

在 Docker 26 中，默认会进入 BuildKit。BuildKit 需要先把 `FROM` 后面的镜像解析成 manifest 和配置，再决定后续构建步骤。这次 Registry 请求走的是 BuildKit 的 Resolver。

两条路径可以简单画成：

```text
docker pull
    └─ dockerd
       └─ distribution / registry
          └─ HTTPS Endpoint → HTTP Endpoint

docker build
    └─ dockerd 内嵌 BuildKit
       └─ BuildKit Resolver
          └─ HTTPS 请求 → 满足特定条件后才回退 HTTP
```

它们最终都在访问镜像仓库，但对“HTTPS 失败后怎么办”的回答并不一样。

## insecure 配置到底有没有传给 BuildKit？

先回答最容易产生的疑问：有，传了。

Docker Engine 26.1.4 启动内嵌 BuildKit 时，在 `cmd/dockerd/daemon.go` 中构造参数：

```go
bk, err := buildkit.New(ctx, buildkit.Opt{
    // ...
    RegistryHosts: d.RegistryHosts,
    // ...
})
```

这里传入的不是一个静态字符串，而是 `d.RegistryHosts` 这个回调。以后 BuildKit 需要访问某个 Registry 时，会通过它向 dockerd 查询配置。

源码位置：

- [cmd/dockerd/daemon.go#L421-L430](https://github.com/moby/moby/blob/v26.1.4/cmd/dockerd/daemon.go#L421-L430)
- [builder/builder-next/controller.go#L277-L285](https://github.com/moby/moby/blob/v26.1.4/builder/builder-next/controller.go#L277-L285)

`d.RegistryHosts` 里又做了什么呢？在 `daemon/daemon.go` 中，dockerd 遍历自己的 Registry 配置。如果发现某个仓库被标记为 insecure，就同时设置两个属性：

```go
for k, v := range conf {
    c := m[k]
    if !v.Secure {
        t := true
        c.PlainHTTP = &t
        c.Insecure = &t
    }
    m[k] = c
}
```

对应关系是：

| Docker 配置转换后的属性 | 含义                |
| ----------------------- | ------------------- |
| `PlainHTTP = true`      | 允许明文 HTTP       |
| `Insecure = true`       | 不严格验证 TLS 证书 |

源码位置：

- [daemon/daemon.go#L204-L243](https://github.com/moby/moby/blob/v26.1.4/daemon/daemon.go#L204-L243)

所以，在本文这套“Docker Engine 26.1.4 + 默认 docker 驱动”的环境里，不能说是 insecure 配置丢失了。

不过，这里有一个很重要的例外：如果使用的是 `docker-container`、`remote` 或独立部署的 `buildkitd`，它们有自己的配置体系，不能只改宿主机的 `daemon.json`。排查时一定要先用下面的命令确认实际后端：

```bash
docker buildx ls
docker buildx inspect --bootstrap
```

## 一个容易踩中的坑：`host` 和 `host:80` 不是同一个键

配置传进去，不代表任意写法都能匹配上。

dockerd 会把 `insecure-registries` 里的条目原样放进 `IndexConfigs`：

```go
indexConfigs[r] = &registry.IndexInfo{
    Name:     r,
    Mirrors:  make([]string, 0),
    Secure:   false,
    Official: false,
}
```

BuildKit 后续再按镜像引用中的 host 查询：

```go
c, ok := m[host]
```

源码位置：

- [registry/config.go#L194-L227](https://github.com/moby/moby/blob/v26.1.4/registry/config.go#L194-L227)
- [BuildKit v0.13.2 resolver.go#L118-L125](https://github.com/moby/buildkit/blob/v0.13.2/util/resolver/resolver.go#L118-L125)

这意味着下面几个名字在配置匹配时并不等价：

```text
registry.example.com
registry.example.com:80
10.0.0.10
10.0.0.10:80
```

例如，只配置：

```json
{
  "insecure-registries": ["registry.example.com:80"]
}
```

但 Dockerfile 写的是：

```dockerfile
FROM registry.example.com/base/debian:latest
```

这里查询的是 `registry.example.com`，不是 `registry.example.com:80`。

因此，实际配置时最好让三个地方使用完全一致的地址：Dockerfile 的 `FROM`、实际执行的 `docker pull`，以及 `insecure-registries`。

## 关键误区：允许 HTTP，不等于直接使用 HTTP

即便 insecure 配置已经正确匹配，BuildKit 也不会立刻把请求改成 HTTP。

在 BuildKit v0.13.2 的 `NewRegistryConfig` 中，Registry Host 是这样创建的：

```go
h := docker.RegistryHost{
    Scheme:       "https",
    Client:       newDefaultClient(),
    Host:         host,
    Path:         "/v2",
    Capabilities: docker.HostCapabilityPush |
                  docker.HostCapabilityPull |
                  docker.HostCapabilityResolve,
}
```

注意第一行：`Scheme` 被明确设置成了 `https`。

接下来，`fillInsecureOpts` 判断配置。如果 `Insecure=true` 且 `PlainHTTP=true`，它不会直接把 `Scheme` 改成 `http`，而是给 HTTP Client 包一层 `httpFallback`：

```go
var transport http.RoundTripper = httpsTransport
if isHTTP {
    transport = &httpFallback{super: transport}
}
```

也就是说，这段代码表达的是：

> 先试 HTTPS；遇到我认为可以回退的错误，再换 HTTP。

而不是：

> 这是一个 HTTP 仓库，请直接访问 HTTP。

源码位置：

- [resolver.go#L25-L65](https://github.com/moby/buildkit/blob/v0.13.2/util/resolver/resolver.go#L25-L65)
- [resolver.go#L140-L155](https://github.com/moby/buildkit/blob/v0.13.2/util/resolver/resolver.go#L140-L155)

这正好解释了为什么错误日志里总是出现 `https://`。它不是配置完全没生效，而是 BuildKit 本来就把 HTTPS 放在了第一顺位。

## 443 是怎么来的？

这一步反而不是 Docker 自己写死的，而是 HTTP URL 和 TCP 连接的默认规则。

镜像引用里没有端口：

```text
registry.example.com/base/debian:latest
```

BuildKit 先构造出：

```text
https://registry.example.com/v2/base/debian/manifests/latest
```

containerd Resolver 最后用这个地址创建请求：

```go
u := r.host.Scheme + "://" + r.host.Host + r.path
req, err := http.NewRequestWithContext(ctx, r.method, u, nil)
```

源码位置：

- [containerd Resolver：resolver.go#L535-L548](https://github.com/moby/moby/blob/v26.1.4/vendor/github.com/containerd/containerd/remotes/docker/resolver.go#L535-L548)

由于 Scheme 是 `https`，URL 中又没有显式端口，网络层自然连接 443。

所以完整过程是：

```text
FROM 中没有写端口
        ↓
BuildKit 默认生成 HTTPS Host
        ↓
HTTPS URL 没有显式端口
        ↓
连接 TCP 443
```

## BuildKit v0.13.2 为什么没有在 443 失败后改用 80？

现在到了整件事最核心的代码。

v0.13.2 的 `httpFallback.RoundTrip` 大致逻辑如下：

```go
func (f *httpFallback) RoundTrip(r *http.Request) (*http.Response, error) {
    if f.host != r.URL.Host {
        resp, err := f.super.RoundTrip(r)

        var tlsErr tls.RecordHeaderError
        if errors.As(err, &tlsErr) &&
            string(tlsErr.RecordHeader[:]) == "HTTP/" {
            f.host = r.URL.Host
        } else {
            return resp, err
        }
    }

    plainHTTPUrl := *r.URL
    plainHTTPUrl.Scheme = "http"

    plainHTTPRequest := *r
    plainHTTPRequest.URL = &plainHTTPUrl

    return f.super.RoundTrip(&plainHTTPRequest)
}
```

它表达的限制非常具体：

1. 先发起 HTTPS 请求。
2. 如果返回的错误是 `tls.RecordHeaderError`，并且服务器返回的内容以 `HTTP/` 开头，就认为“对方其实在说 HTTP”。
3. 只有满足这个条件，才把 Scheme 改成 `http` 重试。
4. 其他错误直接返回。

源码位置：

- [Docker 26.1.4 内嵌 BuildKit：resolver.go#L216-L234](https://github.com/moby/moby/blob/v26.1.4/vendor/github.com/moby/buildkit/util/resolver/resolver.go#L216-L234)

这套判断在一种情况下工作得很好：80 端口有 HTTP 服务，BuildKit 错把 HTTPS 请求发到 80，服务器返回一段 HTTP 响应，客户端由此识别出协议不匹配。

但本文场景中，80 才是服务端口，443 根本没有开放。于是 HTTPS 请求得到的是：

```text
connection refused
```

这不是 `tls.RecordHeaderError`，代码自然直接返回，不再尝试 HTTP。

| 第一次 HTTPS 请求的结果             | v0.13.2 是否回退 HTTP |
| ----------------------------------- | --------------------- |
| 对端返回 HTTP，TLS 层识别到 `HTTP/` | 会                    |
| `connection refused`                | 不会                  |
| 网络超时                            | 不会                  |
| `no route to host`                  | 不会                  |

所以，不是 BuildKit 不知道这个仓库允许 HTTP，而是它没有把“443 连接被拒绝”当成应该尝试 HTTP 的信号。

## 那为什么 `docker pull` 就能成功？

传统拉取路径的设计更直接。

在 `registry/service_v2.go` 中，dockerd 先创建 HTTPS Endpoint：

```go
endpoints = []APIEndpoint{
    {
        URL: &url.URL{
            Scheme: "https",
            Host:   hostname,
        },
        // ...
    },
}
```

如果这个仓库被标记为 insecure，再追加一个 HTTP Endpoint：

```go
if tlsConfig.InsecureSkipVerify {
    endpoints = append(endpoints, APIEndpoint{
        URL: &url.URL{
            Scheme: "http",
            Host:   hostname,
        },
        // ...
    })
}
```

也就是说，传统路径手里一开始就有两个候选地址：

```text
https://registry.example.com
http://registry.example.com
```

拉取代码随后遍历这些 Endpoint。HTTPS 失败后，会继续尝试下一个：

```go
for _, endpoint := range endpoints {
    if err := f(ctx, *repoInfo, endpoint); err != nil {
        // ...
        if fallback {
            lastErr = err
            continue
        }
        // ...
    }
    return repoInfo, nil
}
```

源码位置：

- [registry/service_v2.go#L47-L79](https://github.com/moby/moby/blob/v26.1.4/registry/service_v2.go#L47-L79)
- [distribution/pull.go#L90-L145](https://github.com/moby/moby/blob/v26.1.4/distribution/pull.go#L90-L145)

所以它会经历：

```text
HTTPS/443 连接失败
        ↓
继续尝试 HTTP/80
        ↓
镜像拉取成功
```

这就是“pull 可以、build 不行”的直接原因。

## 官方后来修了什么？

这个问题在 2024 年 5 月得到过一次重要修复。

BuildKit PR [#4975：Fix http fallback](https://github.com/moby/buildkit/pull/4975) 于 **2024-05-31** 合并，实际修复提交是 [`887e1f23`](https://github.com/moby/buildkit/commit/887e1f23dd27c0a07faa95d509761b314f626002)。

它同步了 containerd 的一组回退改进，其中最关键的是新增了端口错误判断：

```go
func isPortError(err error, host string) bool {
    if errors.Is(err, syscall.ECONNREFUSED) || os.IsTimeout(err) {
        if _, port, _ := net.SplitHostPort(host); port != "" {
            // 显式指定端口时，不因协议切换而改变端口
            return false
        }
        return true
    }
    return false
}
```

`RoundTrip` 的判断也随之变成：

```go
resp, err := f.super.RoundTrip(r)
if !isTLSError(err) && !isPortError(err, r.URL.Host) {
    return resp, err
}
```

修复后，未显式指定端口时：

| HTTPS 失败类型                  | 是否回退 HTTP |
| ------------------------------- | ------------- |
| `connection refused`            | 会            |
| 网络超时                        | 会            |
| TLS handshake timeout           | 会            |
| 对端返回 HTTP 导致 TLS 解析失败 | 会            |
| `no route to host`              | 仍然不会      |

这次修复还处理了一个容易忽略的问题：请求体不能简单复用。HTTPS 请求失败后，如果原请求带有 Body，回退时要通过 `GetBody` 重新获取一份，否则推送等操作可能拿到已经读过的请求流。

相关的 containerd 改动在 PR [#10286：Allow fallback across default ports](https://github.com/containerd/containerd/pull/10286)，于 **2024-06-11** 合并。

### 哪些版本包含修复？

BuildKit 的修复首次随 **v0.14.0** 发布。

Docker CE 则要从 **27.0.1** 开始。它内嵌的是 BuildKit v0.14.1，是首个包含该修复的 Docker 正式版本。Docker CE 没有正式的 27.0.0 标签。

| Docker CE      | 内嵌 BuildKit | 是否包含 PR #4975 |
| -------------- | ------------: | ----------------- |
| 25.0.x         |       v0.12.x | 否                |
| 26.0.x         |       v0.13.x | 否                |
| 26.1.4、26.1.5 |       v0.13.2 | 否                |
| **27.0.1**     |   **v0.14.1** | **是**            |
| 27.1.0         |       v0.15.0 | 是                |
| 27.3.1         |       v0.16.0 | 是                |

版本依据：

- [Docker 26.1.4 vendor.mod](https://github.com/moby/moby/blob/v26.1.4/vendor.mod)
- [Docker 27.0.1 vendor.mod](https://github.com/moby/moby/blob/v27.0.1/vendor.mod)
- [BuildKit v0.14.0 Release](https://github.com/moby/buildkit/releases/tag/v0.14.0)

这里还要特别注意：Buildx 的版本不是 BuildKit 的版本。

本文环境中的 Buildx 是 v0.14.1，但实际构建后端仍是 BuildKit v0.13.2。Buildx 负责客户端和 builder 管理，真正访问 Registry 的是 BuildKit。判断修复是否可用，要看：

```bash
docker buildx inspect --bootstrap
```

输出中的 `BuildKit version`，而不是只看 `docker buildx version`。

## 为什么新版中仍然有人遇到同样的问题？

Buildx Issue [#2968](https://github.com/docker/buildx/issues/2968) 就是一个很典型的后续案例。

报告者使用的是：

- Docker CE 27.3.1
- BuildKit v0.16.0
- Buildx v0.17.1

这个版本已经包含 PR #4975，但错误是：

```text
dial tcp 10.0.0.1:443: connect: no route to host
```

`no route to host` 通常对应 `EHOSTUNREACH`，不是 `ECONNREFUSED`，也不一定被 `os.IsTimeout` 识别。因此它仍然绕不过 `isPortError` 的判断。

可以把修复边界理解为：

```text
PR #4975 解决了：
443 明确拒绝连接、请求超时 → 可以尝试 HTTP

PR #4975 没解决：
防火墙或网络返回主机不可达 → 仍然直接失败
```

所以这不是“修复完全没生效”，而是修复只覆盖了部分网络错误。Issue #2968 直到今天仍值得单独关注。

## 老版本怎么处理最稳妥？

### 方案一：显式写上 80 端口

对只开放 HTTP/80 的仓库，建议先统一使用 `host:80`：

```json
{
  "insecure-registries": ["registry.example.com:80"]
}
```

```dockerfile
FROM registry.example.com:80/base/debian:latest
```

修改配置后重启并验证：

```bash
sudo systemctl restart docker
docker info | sed -n '/Insecure Registries:/,/Live Restore/p'
docker pull registry.example.com:80/base/debian:latest
docker build --pull --no-cache --progress=plain .
```

这样做有两个作用：

- insecure 配置和镜像引用能精确匹配。
- BuildKit 不会先访问默认 443，而是把第一次 HTTPS 请求也发到 80。

虽然第一次请求仍然是 HTTPS，但 80 上的 HTTP 服务通常会返回 HTTP 内容，旧版 BuildKit 因而能识别 TLS 协议错误并回退。

### 方案二：独立 BuildKit 只配置 `http = true`

如果使用的是 `docker-container` 或独立 `buildkitd`，可以给它单独提供 `buildkitd.toml`：

```toml
[registry."registry.example.com:80"]
  http = true
```

这里建议**只写 `http = true`，不要同时写 `insecure = true`**。

前面已经看过两项同时开启时的代码：BuildKit 会走 HTTPS 优先的 `httpFallback`。而只开启 `http`、不开启 `insecure` 时，`fillInsecureOpts` 会直接执行：

```go
h2 := h
h2.Scheme = "http"
return &h2, nil
```

这才是真正的 HTTP-only，不会先白费一次 HTTPS 请求。

BuildKit Issue [#4458](https://github.com/moby/buildkit/issues/4458) 中，维护者也给出了相同建议。

创建 builder 的示例：

```bash
docker buildx create \
  --name local-http \
  --driver docker-container \
  --config /etc/buildkit/buildkitd.toml \
  --use

docker buildx inspect --bootstrap
docker buildx build --builder local-http --load .
```

不要把这份 TOML 放到宿主机后，就默认内嵌 BuildKit 一定会读取；它是给独立 BuildKit 后端使用的。

### 方案三：临时退回传统构建器

如果当前任务就是恢复构建，Docker 26.1.4 仍可临时执行：

```bash
DOCKER_BUILDKIT=0 docker build .
```

传统构建器会走前面提到的 HTTPS、HTTP Endpoint 回退路径，因此往往可以直接恢复。

但它已经弃用，只适合作为临时措施。BuildKit 的缓存挂载、Secret Mount、多平台构建等能力，传统构建器无法完整替代。

另外，下面这种写法不会把 Buildx 变成传统构建器：

```bash
DOCKER_BUILDKIT=0 docker buildx build .
```

要禁用 BuildKit，应对 `docker build` 使用这个变量。

## 最后再梳理一遍

这个问题之所以难排查，是因为几个事实叠在了一起：

1. `docker pull` 和 `docker build` 使用不同的 Registry 请求路径。
2. 默认 `docker` 驱动会把 insecure 配置传给内嵌 BuildKit，所以不是简单的“没读配置”。
3. `host` 和 `host:80` 是不同配置键，写法不一致会造成额外问题。
4. `insecure` 的语义不是“直接 HTTP”，BuildKit 仍然优先生成 HTTPS Host。
5. HTTPS URL 未写端口时自然访问 443。
6. BuildKit v0.13.2 只在很窄的 TLS 错误下回退 HTTP，连接拒绝和超时不会触发。
7. 传统 `docker pull` 会遍历 HTTPS、HTTP 两个 Endpoint，所以它能成功。
8. PR #4975 从 BuildKit v0.14.0 起补齐了连接拒绝和超时回退，Docker CE 27.0.1 开始包含。
9. `no route to host` 仍未被这套回退逻辑覆盖，因此新版也可能出现相似现象。

一句话概括：

**问题不在 Docker 有没有把 insecure 配置交给 BuildKit，而在 BuildKit 拿到配置后仍然 HTTPS 优先，并且旧版本没有把常见的网络失败纳入 HTTP 回退。**

理解了这一点，再回头看“能 pull、不能 build”，就不会再觉得它莫名其妙了。

## 参考资料

### 问题案例

- [docker/buildx#2226：Buildx doesn't respect insecure registries](https://github.com/docker/buildx/issues/2226)
- [docker/buildx#2712：docker build does not respect insecure-registries](https://github.com/docker/buildx/issues/2712)
- [docker/buildx#2968：Buildx doesn't respect insecure registry configuration](https://github.com/docker/buildx/issues/2968)
- [moby/buildkit#4458：buildkitd not respecting buildkitd.toml](https://github.com/moby/buildkit/issues/4458)

### 修复记录

- [moby/buildkit#4975：Fix http fallback](https://github.com/moby/buildkit/pull/4975)
- [BuildKit 修复提交 887e1f23](https://github.com/moby/buildkit/commit/887e1f23dd27c0a07faa95d509761b314f626002)
- [BuildKit 合并提交 46f5ff24](https://github.com/moby/buildkit/commit/46f5ff24fd822c0ac0a49e2482ad0967e3b68ab7)
- [containerd/containerd#10286：Allow fallback across default ports](https://github.com/containerd/containerd/pull/10286)

### 关键源码

- [dockerd 向内嵌 BuildKit 传递 RegistryHosts](https://github.com/moby/moby/blob/v26.1.4/cmd/dockerd/daemon.go#L421-L430)
- [dockerd 生成 PlainHTTP 与 Insecure 配置](https://github.com/moby/moby/blob/v26.1.4/daemon/daemon.go#L204-L243)
- [传统 pull 创建 HTTPS 与 HTTP Endpoint](https://github.com/moby/moby/blob/v26.1.4/registry/service_v2.go#L47-L79)
- [传统 pull 遍历 Endpoint 并回退](https://github.com/moby/moby/blob/v26.1.4/distribution/pull.go#L90-L145)
- [Docker 26.1.4 内嵌 BuildKit 的旧回退实现](https://github.com/moby/moby/blob/v26.1.4/vendor/github.com/moby/buildkit/util/resolver/resolver.go#L216-L234)
- [BuildKit 当前回退实现](https://github.com/moby/buildkit/blob/master/util/resolver/resolver.go)
