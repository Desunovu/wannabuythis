---
id: TASK-6
title: Добавить backend/.dockerignore
status: To Do
assignee: []
created_date: '2026-12-24T20:19:19Z'
updated_date: '2026-12-24T20:34:38Z'
field_updated_at:
  labels: '2026-12-24T20:24:16.553Z'
  content: '2026-12-24T20:34:38.572Z'
labels:
  - dev-env
dependencies: []
priority: high
type: chore
ordinal: 6000
workflow_history:
  - at: '2026-12-24T20:19:20Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
COPY . /app копирует хостовый Windows venv (Lib/, Scripts/) и кэши: /app/.venv ~744 MB, образ backend ~1.18 GB. Исключить в backend/.dockerignore .venv, __pycache__, .pytest_cache, .ruff_cache, *.pyc и тесты.
<!-- SECTION:DESCRIPTION:END -->
