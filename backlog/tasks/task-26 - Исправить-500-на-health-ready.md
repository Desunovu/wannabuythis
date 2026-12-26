---
id: TASK-26
title: Исправить 500 на /health/ready
status: To Do
assignee: []
created_date: '2026-12-26T09:00:31Z'
labels:
  - backend
dependencies: []
priority: high
type: bug
ordinal: 26000
workflow_history:
  - at: '2026-12-26T09:00:32Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Эндпоинт готовности возвращает 500: async-маршрут с @inject пытается await синхронный SQLAlchemy Engine (TypeError: object Engine can't be used in 'await' expression) вместо проверки БД. Сделать маршрут синхронным с @inject_sync (или иначе корректно получить Engine), чтобы он отдавал 200 при доступной БД и 503 при недоступной, и добавить интеграционный тест на /health/ready.
<!-- SECTION:DESCRIPTION:END -->
