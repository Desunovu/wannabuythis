---
id: TASK-33
title: Переносить длинные названия желаний
status: Done
assignee: []
created_date: '2026-12-26T16:05:56Z'
updated_date: '2026-12-28T12:58:25Z'
field_updated_at:
  status: '2026-12-28T12:58:25.520Z'
  content: '2026-12-28T12:58:25.521Z'
labels:
  - frontend
dependencies: []
modified_files:
  - frontend/src/styles.css
priority: medium
type: bug
ordinal: 33000
workflow_history:
  - at: '2026-12-26T16:05:57Z'
    status: To Do
  - at: '2026-12-28T12:58:25Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Название желания принимает до 255 символов, но на узком экране длинный непрерывный текст может расширить строку. Разрешить перенос длинных слов и проверить ряд на ширине 320–390 px.
<!-- SECTION:DESCRIPTION:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
В .item-main добавлен min-width: 0, названию пункта (.item-main strong) разрешён перенос через overflow-wrap: anywhere. Длинные непрерывные названия переносятся, остальные колонки ряда не выдавливаются.
<!-- SECTION:FINAL_SUMMARY:END -->
