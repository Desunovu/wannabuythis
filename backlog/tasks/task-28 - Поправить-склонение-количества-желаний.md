---
id: TASK-28
title: Поправить склонение количества
status: Done
assignee: []
created_date: '2026-12-26T10:59:20Z'
updated_date: '2026-12-28T13:50:52Z'
field_updated_at:
  status: '2026-12-28T13:50:52.518Z'
  content: '2026-12-28T13:50:52.518Z'
labels:
  - frontend
dependencies: []
modified_files:
  - frontend/src/i18n/en.ts
  - frontend/src/i18n/ru.ts
  - frontend/src/preferences-context.ts
  - frontend/src/i18n/index.tsx
  - frontend/src/pages/wishlists/WishlistCard.tsx
  - frontend/src/pages/wishlists/WishlistPage.tsx
  - frontend/src/i18n.test.tsx
priority: low
type: bug
ordinal: 28000
workflow_history:
  - at: '2026-12-26T10:59:21Z'
    status: To Do
  - at: '2026-12-28T13:50:52Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
В карточках и на странице списка количество выводится одной формой itemCount: при одном item показывается «1 items» / «1 желаний», при 2–4 — «2 желаний». Сделать формы для EN и RU (1, 2–4, 5+) в i18n/usePreferences и использовать их в WishlistCard и WishlistPage вместо строки «число + itemCount». Подобрать более подходящий перевод для слова item на русский.
<!-- SECTION:DESCRIPTION:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Добавлена плюрализация itemCount через Intl.PluralRules: EN item/items, RU желание/желания/желаний. Используется в WishlistCard и WishlistPage, покрыта тестом.
<!-- SECTION:FINAL_SUMMARY:END -->
