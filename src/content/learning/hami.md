---
title: HAMi GPU 虚拟化
summary: 理解 HAMi 的设备共享、显存管理与调度机制，探索一张 GPU 承载多个工作负载的方式。
stage: GPU 与 AI 基础设施
stageOrder: 1
order: 2
status: in-progress
topic: GPU 虚拟化
parent: gpu
focus: GPU 共享、显存限制与 Pod 调度链路
note: 12 月 23 日开始学习 HAMi，当前围绕架构、资源声明和隔离边界展开。
start: "2026-12-23"
next: 准备两个共享 GPU 的工作负载，对照资源申请、实际占用与调度事件记录实验。
---

在 GPU 基础学习之上，从 12 月 23 日开始研究 HAMi。关注的核心问题是：当多个任务使用同一张 GPU 时，如何表达资源需求、选择设备，并验证资源限制是否符合预期。

### 当前学习重点

- **架构与请求链路**：沿着 Pod 提交、Webhook、HAMi Scheduler、Device Plugin 和 HAMi-Core，梳理各组件的职责与协作过程。
- **资源声明**：阅读目标版本的配置示例，理解设备数量、显存和计算份额如何申请，以及节点和设备如何被选择。
- **资源隔离**：区分资源申请值、容器可见值与设备实际占用；针对具体 GPU、应用和版本验证限制效果及适用范围。
- **共享方式对比**：比较整卡分配、时间切片、MPS、MIG 与 HAMi 的使用条件、隔离能力和运维成本。MIG 需要受支持的硬件；时间切片本身不提供显存和故障隔离。
- **调度与排障**：检查资源不足、设备选择不匹配、组件异常和任务退出后的资源回收，建立从 Pod 事件到节点日志的排查路径。

### 下一轮实验目标

1. 保存 GPU 型号、驱动、Kubernetes 与 HAMi 版本，先验证一个最小 GPU 工作负载。
2. 让两个工作负载申请同一张 GPU 的部分资源，对比申请值、容器内观测值与宿主机实际使用情况。
3. 分别验证显存超额申请、运行时显存不足和任务退出，记录调度结果、错误信息与资源回收表现。

预期产出是一份可复现的共享实验记录，以及一张按硬件要求、显存隔离、故障隔离和适用负载比较不同方案的表格。

资料入口：[HAMi 官方文档](https://project-hami.io/docs)、[NVIDIA 时间切片说明](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/gpu-sharing.html)、[NVIDIA MIG 配置](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/gpu-operator-mig.html)。
