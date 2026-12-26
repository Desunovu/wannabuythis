---
id: TASK-23
title: Перенести архивацию и публичность в страницу вишлиста и явно показывать статус
status: To Do
assignee: []
created_date: '2026-12-26T09:00:19Z'
labels:
  - frontend
dependencies: []
priority: medium
type: enhancement
ordinal: 23000
workflow_history:
  - at: '2026-12-26T09:00:20Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
На карточке списка кнопки архивации и смены приватности перегружают карточку и дублируют действия, а статус (публичный/приватный, архивный) почти не виден на карточке и не показан на странице архивного списка. Убрать обе кнопки с WishlistCard и оставить действия владельцу только на /wishlists/:uuid; на карточке и странице списка показывать заметные бейджи Public/Private и Archived, включая архивный список в шапке detail. Проверить, что гость по-прежнему не видит приватные и архивные списки.
<!-- SECTION:DESCRIPTION:END -->
