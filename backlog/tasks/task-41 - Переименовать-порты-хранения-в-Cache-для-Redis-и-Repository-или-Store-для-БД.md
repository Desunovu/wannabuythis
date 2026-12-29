---
id: TASK-41
title: Переименовать порты хранения в Cache для Redis и Repository или Store для БД
status: To Do
assignee: []
created_date: '2026-12-29T14:43:10Z'
labels:
  - backend
dependencies: []
priority: low
type: enhancement
ordinal: 41000
workflow_history:
  - at: '2026-12-29T14:43:11Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
ActivationTokenStorage и EmailChangeCodeStorage соседствуют с RefreshTokenStore, хотя все три — порты хранения; из имён не видно разницы между TTL-ключами в Redis и персистентными записями RefreshToken в PostgreSQL. Переименовать Redis-порты, адаптеры и фейки в *Cache (ActivationTokenCache, EmailChangeCodeCache и соответствующие Redis/Fake-классы), а RefreshTokenStore и SQLAlchemyRefreshTokenStore оставить в стиле Store либо переименовать в *Repository; обновить импорты, DI, тесты и docs/architecture.md. Проверить, что pytest и ruff проходят и старых имён *Storage в коде не осталось.
<!-- SECTION:DESCRIPTION:END -->
