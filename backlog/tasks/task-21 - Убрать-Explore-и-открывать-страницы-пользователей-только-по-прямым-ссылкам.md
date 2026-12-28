---
id: TASK-21
title: Убрать Explore
status: Done
assignee: []
created_date: '2026-12-26T09:00:17Z'
updated_date: '2026-12-28T14:00:10Z'
field_updated_at:
  status: '2026-12-28T14:00:10.419Z'
  content: '2026-12-28T14:00:10.419Z'
labels:
  - frontend
dependencies: []
priority: medium
type: enhancement
ordinal: 21000
workflow_history:
  - at: '2026-12-26T09:00:18Z'
    status: To Do
  - at: '2026-12-28T14:00:10Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Раздел Explore не нужен. Удалить страницу /explore, маршрут /explore/:username и ссылки на него из Landing, AuthPage, Dashboard и PublicWishlists вместе с i18n-ключами и тестами; оставить /users/:username и /wishlists/:uuid доступными только по прямой ссылке или из карточек.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Удалены ExplorePage, маршруты /explore и /explore/:username, ссылки на /explore и i18n-ключи explore/searchUser/search; тесты переведены на /users/:username.
<!-- SECTION:NOTES:END -->
