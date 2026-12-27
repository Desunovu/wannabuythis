---
id: TASK-40
title: Перенести HTTP-зависимости и Redis-адаптеры к модулям-владельцам
status: To Do
assignee: []
created_date: '2026-12-26T16:22:45Z'
labels:
  - backend
dependencies: []
priority: medium
type: enhancement
ordinal: 40000
workflow_history:
  - at: '2026-12-26T16:22:46Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Роутеры users и wishlists импортируют auth/ownership dependencies и limiter из root infrastructure, общий dependencies.py знает оба модуля, а user-specific Redis-адаптеры лежат вне users slice. Разнести модульные inbound/outbound адаптеры по владельцам портов, оставить в infrastructure только композицию и общие механизмы, закрепить допустимое направление импортов архитектурной проверкой.
<!-- SECTION:DESCRIPTION:END -->
