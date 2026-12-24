---
id: TASK-7
title: Уменьшить образ backend за счёт Dockerfile
status: To Do
assignee: []
created_date: '2026-12-24T20:19:21Z'
updated_date: '2026-12-24T20:27:14Z'
field_updated_at:
  labels: '2026-12-24T20:24:17.142Z'
  content: '2026-12-24T20:27:14.402Z'
labels:
  - dev-env
dependencies: []
priority: medium
type: chore
ordinal: 7000
workflow_history:
  - at: '2026-12-24T20:19:22Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Копировать в образ только src, alembic, alembic.ini, pyproject.toml и uv.lock либо оставить COPY . при корректном .dockerignore. Цель — образ 0.45-0.55 GB вместо 1.18 GB.
<!-- SECTION:DESCRIPTION:END -->
