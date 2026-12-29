---
id: TASK-23
title: Перенести архивацию и публичность в страницу вишлиста и явно показывать статус
status: Done
assignee: []
created_date: '2026-12-26T09:00:19Z'
updated_date: '2026-12-29T06:31:22Z'
field_updated_at:
  status: '2026-12-29T06:31:22.710Z'
  content: '2026-12-29T06:31:22.710Z'
labels:
  - frontend
dependencies: []
modified_files:
  - frontend/src/pages/wishlists/WishlistCard.tsx
  - frontend/src/pages/wishlists/WishlistPage.tsx
  - frontend/src/pages/wishlists/Dashboard.tsx
  - frontend/src/pages/wishlists/PublicWishlists.tsx
  - frontend/src/styles.css
  - frontend/src/App.test.tsx
priority: medium
type: enhancement
ordinal: 23000
workflow_history:
  - at: '2026-12-26T09:00:20Z'
    status: To Do
  - at: '2026-12-29T06:31:22Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
На карточке списка кнопки архивации и смены приватности перегружают карточку и дублируют действия, а статус (публичный/приватный, архивный) почти не виден на карточке и не показан на странице архивного списка. Убрать обе кнопки с WishlistCard и оставить действия владельцу только на /wishlists/:uuid; на карточке и странице списка показывать заметные бейджи Public/Private и Archived, включая архивный список в шапке detail. Проверить, что гость по-прежнему не видит приватные и архивные списки.
<!-- SECTION:DESCRIPTION:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Кнопки архивации и приватности убраны с карточки; на карточке и в шапке detail показываются бейджи Public/Private и Archived; действия владельца перенесены на /wishlists/:uuid; тесты обновлены.
<!-- SECTION:FINAL_SUMMARY:END -->
