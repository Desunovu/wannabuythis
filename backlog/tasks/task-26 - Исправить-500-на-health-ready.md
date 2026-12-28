---
id: TASK-26
title: Исправить 500 на /health/ready
status: Done
assignee: []
created_date: '2026-12-26T09:00:31Z'
updated_date: '2026-12-28T08:29:28Z'
field_updated_at:
  status: '2026-12-28T08:29:28.528Z'
  content: '2026-12-28T08:29:28.529Z'
labels:
  - backend
dependencies: []
modified_files:
  - backend/src/infrastructure/entrypoints/fastapi/health_router.py
  - backend/tests/integration/test_health.py
priority: high
type: bug
ordinal: 26000
workflow_history:
  - at: '2026-12-26T09:00:32Z'
    status: To Do
  - at: '2026-12-28T08:29:28Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Эндпоинт готовности возвращает 500: async-маршрут с @inject пытается await синхронный SQLAlchemy Engine (TypeError: object Engine can't be used in 'await' expression) вместо проверки БД. Сделать маршрут синхронным с @inject_sync (или иначе корректно получить Engine), чтобы он отдавал 200 при доступной БД и 503 при недоступной, и добавить интеграционный тест на /health/ready.
<!-- SECTION:DESCRIPTION:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Переведён /health/ready на синхронный маршрут с @inject_sync, обработка ошибок сужена до SQLAlchemyError. Добавлен интеграционный тест test_health.py на /health/live и /health/ready (200/503). Проверки: pytest tests/integration/test_health.py — 3 passed, ruff и basedpyright — без ошибок.
<!-- SECTION:FINAL_SUMMARY:END -->
