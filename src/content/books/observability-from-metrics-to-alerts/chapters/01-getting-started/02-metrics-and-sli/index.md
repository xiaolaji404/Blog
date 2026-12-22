---
title: "第二章：指标设计与服务目标"
description: "用四个黄金信号建立最小指标集，并把技术指标连接到用户体验。"
book: observability-from-metrics-to-alerts
slug: metrics-and-sli
order: 2
section: "第一部分 · 认知与起步"
sectionSlug: getting-started
sectionOrder: 1
draft: false
---

上一章回答了“要观察什么”。这一章进一步回答“应该记录哪些数字”。指标不是越多越好，好的指标应该能帮助我们判断服务是否健康，以及用户是否正在受到影响。

## 四个黄金信号

对大多数在线服务，可以先从四个信号开始：

- **延迟（Latency）**：请求完成需要多久；
- **流量（Traffic）**：系统正在处理多少请求；
- **错误（Errors）**：请求失败的数量或比例；
- **饱和度（Saturation）**：资源距离上限还有多远。

它们分别描述用户感受到的速度、系统承担的压力、结果是否正确，以及系统是否接近极限。

## 指标必须带着问题来

不要先打开监控平台再决定看什么。可以先写出问题，再为每个问题选择指标：

| 问题             | 指标例子                        | 维度                  |
| ---------------- | ------------------------------- | --------------------- |
| 用户是否变慢     | `http_request_duration_seconds` | route、method、status |
| 流量是否突增     | `http_requests_total`           | route、method         |
| 请求是否失败     | `http_requests_total`           | route、status         |
| 服务是否快到极限 | `process_cpu_usage`、队列长度   | instance、queue       |

标签要能帮助切分问题，但不要把用户 ID、订单 ID 这类高基数值直接放进指标标签，否则指标数量会失控。

## 从指标到服务目标

服务目标（SLO）应该表达用户在意的结果，而不是机器内部的状态。例如：

```yaml title="checkout-slo.yaml" line-numbers
service: checkout-api
slos:
  - name: availability
    target: 99.9%
    window: 30d
  - name: latency
    target: 99%
    threshold: 500ms
    window: 30d
```

有了目标，错误预算才有意义：当系统消耗预算时，团队需要优先稳定性；当预算充足时，才更适合推进高风险变更。

## 本章小结

指标设计的终点不是一面漂亮的大屏，而是让团队能在同一组数字上做出一致判断。下一章会把这些判断转成告警，并区分“需要马上处理”和“值得事后分析”的信号。
