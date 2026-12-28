---
id: TASK-7
title: Уменьшить образ backend за счёт Dockerfile
status: Done
assignee: []
created_date: '2026-12-24T20:19:21Z'
updated_date: '2026-12-28T07:32:40Z'
field_updated_at:
  status: '2026-12-28T07:32:40.544Z'
  labels: '2026-12-24T20:24:17.142Z'
  content: '2026-12-28T07:32:40.544Z'
labels:
  - dev-env
dependencies: []
priority: medium
type: chore
ordinal: 7000
workflow_history:
  - at: '2026-12-24T20:19:22Z'
    status: To Do
  - at: '2026-12-28T07:32:39Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T07:32:40Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Копировать в образ только src, alembic, alembic.ini, pyproject.toml и uv.lock либо оставить COPY . при корректном .dockerignore. Цель — образ 0.45-0.55 GB вместо 1.18 GB.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Проверка: docker compose build backend; docker images — 350 MB; prod .venv 122 MB, tests 224 KB; импорт fastapi/sqlalchemy/alembic успешен.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Проверено после TASK-6: production-образ backend весит 350 MB вместо 1.18 GB, цель 0.45-0.55 GB достигнута. Правки Dockerfile не требуются.
<!-- SECTION:FINAL_SUMMARY:END -->
