---
title: "第三章：告警治理与值班实践"
description: "从告警分级、抑制和路由开始，建立不打扰但可靠的值班机制。"
book: observability-from-metrics-to-alerts
slug: alerting-practice
order: 3
section: "第二部分 · 实践与治理"
sectionSlug: operations-and-practice
sectionOrder: 2
draft: false
---

告警不是监控系统的通知功能，而是一个需要被持续维护的决策系统。每条告警都应该说明：发生了什么、影响是什么、谁需要处理、下一步做什么。

## 一条可执行告警的四个字段

建议至少包含以下信息：

1. **现象**：哪个服务、哪个指标超过了什么阈值；
2. **影响**：用户可感知的影响，或潜在的业务风险；
3. **动作**：值班同学应该先检查什么；
4. **归属**：由哪个团队负责，升级路径是什么。

示例：

```yaml title="alerts/checkout-latency.yaml" line-numbers {5-8}
alert: CheckoutLatencyHigh
expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 0.5
for: 10m
labels:
  severity: page
  team: checkout
annotations:
  summary: "结算接口 P95 延迟持续超过 500ms"
  runbook: "https://wiki.example.com/runbooks/checkout-latency"
```

## 分级而不是全量通知

- **Page**：现在就需要有人处理，例如错误预算快速消耗；
- **Ticket**：需要跟进，但不要求打断当前值班；
- **Record**：只用于趋势分析，不发送即时通知。

同一故障可能先触发 Page，恢复后再生成一条 Record。不要让同一个问题同时推送到多个群组，也不要用提高阈值来掩盖噪声。

## 维护告警的三个动作

- 每次值班复盘都检查误报、漏报和无人认领的告警；
- 服务发布、扩容和依赖变更后重新验证告警；
- 为关键告警绑定一份简短 Runbook，写清楚前两步检查什么。

## 本章小结

告警质量可以用行动结果衡量：收到告警后，值班同学是否能快速判断影响并开始处理。下一章会通过一次模拟故障，把指标、日志、链路和告警串成完整排障流程。
