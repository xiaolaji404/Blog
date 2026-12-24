---
title: 训练任务与调度
summary: 理解分布式训练的资源需求，并通过 KAI 与 Volcano 学习队列、公平共享和成组调度。
stage: GPU 与 AI 基础设施
stageOrder: 1
order: 5
status: planned
topic: AI 工作负载调度
parent: gpu
dateKind: recorded
start: "2026-12-25"
next: 先理解 PyTorch DDP 的运行与通信需求，再分别验证 KAI 和 Volcano 的最小调度案例。
---

计划把学习范围从在线推理扩展到训练任务。先认识训练的执行和通信过程，再研究多个团队、多个作业如何共享 GPU 集群。

### 训练基础与运行框架

从前向计算、损失计算、反向传播和优化器更新理解训练循环；以 PyTorch DDP 为起点认识数据并行、进程与梯度同步。之后按实验需要继续了解 FSDP、DeepSpeed，以及 NCCL 通信、Checkpoint 保存和失败恢复。

在 Kubernetes 上，继续梳理训练控制器、调度器与训练框架的职责：控制器管理作业生命周期，调度器决定资源分配和放置，训练框架负责计算与通信。

### 集群调度需要回答的问题

- **成组调度**：多个 Worker 如何在满足最小资源需求后启动，避免只启动部分任务却无法开始有效训练。
- **队列与配额**：如何表达团队的资源保障、使用上限与借用规则，观察空闲资源和竞争场景下的分配结果。
- **优先级与抢占**：高优先级作业到来时，哪些任务可以被中断，如何配合 Checkpoint 减少重算损失。
- **放置与拓扑**：比较装箱与分散策略，考虑 GPU 碎片、同节点通信和跨节点网络对作业运行的影响。

### KAI 与 Volcano 的学习重点

| 项目          | 优先研究的机制                                             | 计划验证的场景                                                     |
| ------------- | ---------------------------------------------------------- | ------------------------------------------------------------------ |
| KAI Scheduler | 层级队列、公平共享、PodGroup、成组调度与拓扑感知           | 两个队列竞争资源，多 Worker 作业等待资源，以及资源回收后的重新分配 |
| Volcano       | Job、Queue、PodGroup，以及 Action 与 Plugin 组成的调度流程 | Gang 调度、队列资源分配、优先级，以及抢占与回收行为                |

两套调度器先在独立实验环境中分别学习，记录各自的版本、资源定义与配置。之后再评估与 GPU 共享方案组合时的资源模型和兼容条件。

### 调度实验与预期产出

准备一组小任务和一个多 Worker 任务，制造资源充足、资源不足与队列竞争三类场景，对照作业状态、调度事件、等待时长和 GPU 利用率。预期沉淀训练任务运行说明、调度策略对照表和故障复盘记录。

资料入口：[PyTorch DDP](https://docs.pytorch.org/docs/stable/generated/torch.nn.parallel.DistributedDataParallel.html)、[KAI Scheduler](https://github.com/kai-scheduler/KAI-Scheduler)、[Volcano 调度器概览](https://volcano.sh/docs/scheduler/overview/)。
