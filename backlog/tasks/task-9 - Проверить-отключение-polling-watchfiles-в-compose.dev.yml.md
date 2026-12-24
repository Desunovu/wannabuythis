---
id: TASK-9
title: Проверить отключение polling watchfiles в compose.dev.yml
status: To Do
assignee: []
created_date: '2026-12-24T20:19:23Z'
updated_date: '2026-12-24T20:27:15Z'
field_updated_at:
  labels: '2026-12-24T20:24:18.319Z'
  content: '2026-12-24T20:27:15.571Z'
labels:
  - dev-env
dependencies:
  - TASK-8
priority: low
type: spike
ordinal: 9000
workflow_history:
  - at: '2026-12-24T20:19:24Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Задать WATCHFILES_FORCE_POLLING=false и проверить на Docker Desktop/WSL, что reload срабатывает по sync-событиям. Если нет — оставить polling, ограниченный --reload-dir src.
<!-- SECTION:DESCRIPTION:END -->
