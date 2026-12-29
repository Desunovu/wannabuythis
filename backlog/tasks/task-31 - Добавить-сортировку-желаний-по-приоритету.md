---
id: TASK-31
title: Добавить сортировку желаний по приоритету
status: Done
assignee: []
created_date: '2026-12-26T16:05:11Z'
updated_date: '2026-12-29T09:45:00Z'
field_updated_at:
  status: '2026-12-29T09:45:00.194Z'
  labels: '2026-12-29T09:45:00.194Z'
  content: '2026-12-29T09:45:00.194Z'
labels:
  - frontend
dependencies: []
modified_files:
  - frontend/src/pages/wishlists/WishlistPage.tsx
  - frontend/src/i18n/en.ts
  - frontend/src/i18n/ru.ts
  - frontend/src/styles.css
  - frontend/src/App.test.tsx
priority: low
type: enhancement
ordinal: 31000
workflow_history:
  - at: '2026-12-26T16:05:12Z'
    status: To Do
  - at: '2026-12-29T09:45:00Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Приоритет у желания сохраняется и отображается, но список остаётся в исходном порядке; важные пункты теряются среди остальных. Добавить переключение сортировки: по приоритету, по дате.
<!-- SECTION:DESCRIPTION:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Добавлена клиентская сортировка желаний: по приоритету (по умолчанию, высокий → низкий) и по дате (исходный порядок), с тайбрейкером по uuid. Сортировка работает вместе с фильтром статуса покупки и сбрасывается при смене вишлиста.
<!-- SECTION:FINAL_SUMMARY:END -->
