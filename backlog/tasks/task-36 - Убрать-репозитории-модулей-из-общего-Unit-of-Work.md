---
id: TASK-36
title: Убрать репозитории модулей из общего Unit of Work
status: To Do
assignee: []
created_date: '2026-12-26T16:22:39Z'
updated_date: '2026-12-27T08:06:51Z'
field_updated_at:
  content: '2026-12-27T08:06:51.079Z'
labels:
  - backend
dependencies: []
priority: low
type: enhancement
ordinal: 36000
workflow_history:
  - at: '2026-12-26T16:22:40Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Общий Unit of Work перечисляет UserRepository и WishlistRepository, поэтому shared-контракт растёт вместе с бизнес-модулями. Убрать из него список конкретных репозиториев, сохранив одну транзакцию и общий сбор событий. Возможные направления: передавать use case только нужные репозитории или подключать их через модульно-независимый механизм composition root. Проверка: добавление нового репозитория агрегата не требует менять shared/application/uow.py.
<!-- SECTION:DESCRIPTION:END -->
