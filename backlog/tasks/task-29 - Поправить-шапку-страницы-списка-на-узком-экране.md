---
id: TASK-29
title: Поправить шапку страницы списка на узком экране
status: Done
assignee: []
created_date: '2026-12-26T10:59:25Z'
updated_date: '2026-12-28T13:49:38Z'
field_updated_at:
  status: '2026-12-28T13:49:38.419Z'
labels:
  - frontend
dependencies: []
priority: low
type: bug
ordinal: 29000
workflow_history:
  - at: '2026-12-26T10:59:26Z'
    status: To Do
  - at: '2026-12-28T13:49:38Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
На 360–390 px в /wishlists/:uuid две кнопки действий стоят в одной строке с заголовком: заголовок, eyebrow и кнопка «Добавить желание» переносятся на две строки, шапка выглядит сжатой. На узких экранах переносить действия под заголовок или складывать PageTitle в колонку; затронуты components/ui.tsx, WishlistPage и адаптивные стили .page-title в styles.css.
<!-- SECTION:DESCRIPTION:END -->
