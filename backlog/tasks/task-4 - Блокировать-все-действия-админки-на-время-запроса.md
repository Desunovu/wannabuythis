---
id: TASK-4
title: Блокировать все действия админки на время запроса
status: To Do
assignee: []
created_date: '2026-12-24T20:19:17Z'
updated_date: '2026-12-24T20:34:38Z'
field_updated_at:
  labels: '2026-12-24T20:24:15.381Z'
  content: '2026-12-24T20:34:38.006Z'
labels:
  - frontend
dependencies: []
priority: medium
type: bug
ordinal: 4000
workflow_history:
  - at: '2026-12-24T20:19:18Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Сейчас per-row busyUser блокирует только строку текущего пользователя: параллельные операции в AdminPage не запрещены, а чужой finally сбрасывает busy-состояние. Заменить на общую блокировку действий админки на время запроса.
<!-- SECTION:DESCRIPTION:END -->
