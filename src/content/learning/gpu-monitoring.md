---
title: GPU 监控与排障
summary: 连接 GPU 设备指标、容器归属与业务表现，建立巡检、看板和告警的实践路径。
stage: GPU 与 AI 基础设施
stageOrder: 1
order: 3
status: planned
topic: GPU 可观测性
parent: gpu
dateKind: recorded
start: "2026-12-25"
next: 用 DCGM Exporter、Prometheus 和 Grafana 搭建最小监控链路。
---

在 GPU 基础和 HAMi 学习之后，计划补齐 GPU 可观测性。目标是能够回答：设备是否健康、资源由谁使用、任务为什么变慢，以及哪些信号值得触发告警。

### GPU 监控学习重点

- **指标采集**：了解 DCGM 与 DCGM Exporter，学习将设备指标接入 Prometheus，并使用 Grafana 展示节点与 GPU 状态。
- **设备健康**：关注温度、功耗、降频、ECC 和 Xid 等信号，结合设备型号与文档解释指标含义，验证目标环境能够采集哪些字段。
- **资源使用**：观察计算利用率、显存使用和数据传输，结合负载变化分析资源空闲、显存紧张与数据供给不足的可能原因。
- **工作负载归属**：研究 GPU UUID 与节点、Namespace、Pod 的关联；共享场景单独验证指标的统计粒度，避免把整卡指标直接当作单个任务的用量。
- **业务关联**：把设备指标与推理延迟、请求排队和训练吞吐放在同一时间窗口分析，逐步建立排查依据。

### 监控实验与预期产出

先记录空闲和负载运行时的基线，再通过实验观察显存压力、采集异常和任务退出。为每条告警写清触发条件、持续时间、影响范围与排查入口。

预期沉淀 GPU 巡检清单、基础看板和告警处理手册。后续考虑把设备与资产信息关联到 [Kumano](#learning-note-kumano)，由 [CatProbe](#learning-note-catprobe) 从外部验证推理服务是否可用。

资料入口：[DCGM Exporter 安装与配置](https://docs.nvidia.com/datacenter/dcgm/latest/installation/install-dcgm-exporter.html)。
