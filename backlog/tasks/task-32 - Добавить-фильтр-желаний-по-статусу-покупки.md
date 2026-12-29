---
id: TASK-32
title: Добавить фильтр желаний по статусу покупки
status: Done
assignee: []
created_date: '2026-12-26T16:05:13Z'
updated_date: '2026-12-29T07:44:35Z'
field_updated_at:
  status: '2026-12-29T07:44:35.855Z'
  content: '2026-12-29T07:44:35.855Z'
labels:
  - frontend
dependencies: []
modified_files:
  - frontend/src/App.test.tsx
  - frontend/src/i18n/en.ts
  - frontend/src/i18n/ru.ts
  - frontend/src/pages/wishlists/WishlistPage.tsx
priority: medium
type: enhancement
ordinal: 32000
workflow_history:
  - at: '2026-12-26T16:05:14Z'
    status: To Do
  - at: '2026-12-29T07:44:35Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
После покупки отмеченные желания остаются вперемешку с актуальными. Добавить на странице списка локализованный фильтр «Все / Не куплено / Куплено», чтобы быстро видеть оставшиеся желания. Возможно стоит выводить купленные вещи отдельным списком?
<!-- SECTION:DESCRIPTION:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Добавлен локализованный фильтр желаний по статусу покупки (All / Unpurchased / Purchased) на странице списка; тесты обновлены.
<!-- SECTION:FINAL_SUMMARY:END -->
