---
id: TASK-38
title: Развести команды сценариев и инварианты домена по своим слоям
status: To Do
assignee: []
created_date: '2026-12-26T16:22:42Z'
labels:
  - backend
dependencies: []
priority: medium
type: enhancement
ordinal: 38000
workflow_history:
  - at: '2026-12-26T16:22:43Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
DTO команд медиатора лежат в modules/*/domain/commands.py, а Wishlist.name и User.email остаются строками с частью ограничений только в Pydantic-схемах. Перенести команды use case в application, добавить доменные типы для email и имени списка и применять правила при любом входе, чтобы домен не зависел от HTTP-валидации.
<!-- SECTION:DESCRIPTION:END -->
