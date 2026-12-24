---
id: TASK-1
title: Задокументировать ограничения API и актуализировать Planned Features
status: To Do
assignee: []
created_date: '2026-12-24T20:19:14Z'
updated_date: '2026-12-24T20:34:43Z'
field_updated_at:
  labels: '2026-12-24T20:24:13.595Z'
  content: '2026-12-24T20:34:43.404Z'
labels:
  - docs
dependencies: []
priority: low
type: docs
ordinal: 1000
workflow_history:
  - at: '2026-12-24T20:19:15Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Добавить в README раздел ограничений контракта и привести Planned Features в соответствие с кодом. Отразить: нет self-service сброса пароля, редактирования пунктов, удаления списков (только архив), совместного редактирования и поиска пользователей; лимиты по умолчанию (имена списков/пунктов 255, username 3..29, пароль >=8 и zxcvbn >=3, количество 1..1000, единицы piece/meter/kg., приоритет 1..3, код 8 цифр, до 100 пунктов); пагинацию без total; в OpenAPI нет 401/403/404/409/429 и rate limits; superuser нельзя деактивировать; health вне UI. Убрать из Planned Features реализованные Private Wishlists, пометить Single-User Mode как нереализованный; Marketplace, Gift Reservation и outbox не реализованы.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 В README добавлен раздел ограничений контракта
- [ ] #2 Planned Features приведены в соответствие с кодом
- [ ] #3 Указанные факты и лимиты отражены в README без расхождений с кодом
<!-- AC:END -->
