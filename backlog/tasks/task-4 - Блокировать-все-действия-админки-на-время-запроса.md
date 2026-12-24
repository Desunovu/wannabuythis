---
id: TASK-4
title: Блокировать все действия админки на время запроса
status: Done
assignee: []
created_date: '2026-12-24T20:19:17Z'
updated_date: '2026-12-24T20:47:55Z'
field_updated_at:
  status: '2026-12-24T20:46:15.266Z'
  labels: '2026-12-24T20:24:15.381Z'
  content: '2026-12-24T20:47:55.955Z'
labels:
  - frontend
dependencies: []
priority: medium
type: bug
ordinal: 4000
workflow_history:
  - at: '2026-12-24T20:19:18Z'
    status: To Do
  - at: '2026-12-24T20:46:15Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Сейчас per-row busyUser блокирует только строку текущего пользователя: параллельные операции в AdminPage не запрещены, а чужой finally сбрасывает busy-состояние. Заменить на общую блокировку действий админки на время запроса.
<!-- SECTION:DESCRIPTION:END -->
