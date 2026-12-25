---
id: TASK-19
title: Реализовать outbox для доменных событий
status: To Do
assignee: []
created_date: '2026-12-25T06:39:56Z'
updated_date: '2026-12-25T06:48:23Z'
field_updated_at:
  content: '2026-12-25T06:48:23.708Z'
labels:
  - backend
dependencies: []
priority: low
type: enhancement
ordinal: 19000
workflow_history:
  - at: '2026-12-25T06:39:57Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Реализовать outbox, сейчас `UnitOfWork` (`shared/application/uow.py:28-32`) отдаёт события в in-process `Mediator` после коммита, поэтому при сбое они теряются. Сохранять события в БД в транзакции и доставлять асинхронным воркером с ретраями и идемпотентностью.
<!-- SECTION:DESCRIPTION:END -->
