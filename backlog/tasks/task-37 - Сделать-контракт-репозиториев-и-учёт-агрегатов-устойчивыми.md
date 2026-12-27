---
id: TASK-37
title: Сделать контракт репозиториев и учёт агрегатов устойчивыми
status: To Do
assignee: []
created_date: '2026-12-26T16:22:41Z'
labels:
  - backend
dependencies: []
priority: medium
type: bug
ordinal: 37000
workflow_history:
  - at: '2026-12-26T16:22:42Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
BaseRepository.get() объявлен как T | None, хотя SQLAlchemy- и fake-реализации возвращают агрегат либо выбрасывают NotFound; при этом mutable агрегаты с unsafe_hash=True хранятся в seen set. Разделить обязательный get и необязательный поиск, учитывать агрегаты по стабильной идентичности и проверить, что UoW собирает каждое событие ровно один раз.
<!-- SECTION:DESCRIPTION:END -->
