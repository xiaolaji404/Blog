---
title: GPU 运维基础
summary: 从硬件、驱动和容器运行环境出发，逐步建立 GPU 资源管理与故障排查能力。
stage: GPU 与 AI 基础设施
stageOrder: 1
order: 1
status: in-progress
topic: GPU 运维
focus: 从 GPU 基础走向 HAMi 虚拟化
note: 12 月 21 日开始学习 GPU，12 月 23 日在此基础上继续研究 HAMi；接下来学习监控、推理和训练调度。
start: "2026-12-21"
next: 梳理 GPU 软件栈与 Kubernetes 资源分配链路，继续推进 HAMi 学习。
---

从 12 月 21 日开始系统学习 GPU 相关内容。希望从运维视角理解一块 GPU 如何被发现、交给容器使用、分配给任务，以及出现问题时该从哪一层排查。

### 需要打牢的基础

- **硬件与资源**：认识 GPU 型号、显存容量与带宽、计算单元，以及 PCIe、NUMA 和 NVLink 拓扑。区分显存占用、计算利用率与业务吞吐，理解它们分别能说明什么。
- **驱动与 CUDA**：厘清宿主机驱动、CUDA Runtime、CUDA Toolkit 和框架依赖的关系，学习依据兼容性文档选择镜像与驱动版本。
- **容器运行环境**：理解 NVIDIA Container Toolkit 如何让容器访问 GPU，逐层验证宿主机、容器和应用框架是否能够识别设备。
- **Kubernetes 接入**：梳理 Device Plugin、扩展资源、GPU Feature Discovery 与 GPU Operator 的职责，理解 GPU 从节点设备到 Pod 可申请资源的过程。
- **日常巡检**：学习使用 `nvidia-smi`、`nvidia-smi topo -m`、系统日志和 Kubernetes 事件，检查设备、进程、温度、功耗与资源分配状态。
- **故障与维护**：建立显存不足、Xid 错误、ECC 错误、设备丢失、驱动不匹配和 Pod 调度失败的排查思路；记录升级前检查、节点维护与回滚步骤。

### 后续学习顺序

1. [HAMi GPU 虚拟化](#learning-note-hami)：先理解共享、显存限制和调度链路。
2. [GPU 监控与排障](#learning-note-gpu-monitoring)：建立设备、容器和业务之间的观测关系。
3. [模型推理与服务化](#learning-note-model-inference)：理解模型如何加载、执行并对外提供服务。
4. [训练任务与调度](#learning-note-training-scheduling)：继续学习分布式训练、资源队列，以及 KAI 和 Volcano。

### 计划沉淀的记录

整理一份 GPU 环境清单，包含硬件型号、驱动、CUDA、容器运行时与框架版本；为每次实验保留环境、操作、现象和结论，逐步形成自己的巡检与排障手册。

资料入口：[NVIDIA GPU Operator](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/)。
