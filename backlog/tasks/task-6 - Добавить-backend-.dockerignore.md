---
id: TASK-6
title: Добавить backend/.dockerignore
status: Done
assignee: []
created_date: '2026-12-24T20:19:19Z'
updated_date: '2026-12-27T17:10:15Z'
field_updated_at:
  status: '2026-12-27T13:43:14.844Z'
  labels: '2026-12-24T20:24:16.553Z'
  content: '2026-12-27T17:10:15.152Z'
labels:
  - dev-env
dependencies: []
modified_files:
  - backend/.dockerignore
priority: high
type: chore
ordinal: 6000
workflow_history:
  - at: '2026-12-24T20:19:20Z'
    status: To Do
  - at: '2026-12-27T13:41:29Z'
    from: To Do
    status: In Progress
  - at: '2026-12-27T13:43:14Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
COPY . /app копирует хостовый Windows venv (Lib/, Scripts/) и кэши: /app/.venv ~744 MB, образ backend ~1.18 GB. Исключить в backend/.dockerignore .venv, кэши, *.pyc и локальные секреты (.env*, *.pem, *.key, .ssh/, .aws/), сохранив tests/ в образе.
<!-- SECTION:DESCRIPTION:END -->
