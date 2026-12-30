---
id: TASK-20
title: 'Переделать header: меню и положение кнопок'
status: Done
assignee: []
created_date: '2026-12-26T09:00:07Z'
updated_date: '2026-12-30T08:06:30Z'
field_updated_at:
  status: '2026-12-30T08:06:12.934Z'
  content: '2026-12-30T08:06:30.330Z'
labels:
  - frontend
dependencies: []
priority: medium
type: enhancement
ordinal: 20000
workflow_history:
  - at: '2026-12-26T09:00:08Z'
    status: To Do
  - at: '2026-12-30T08:06:12Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Выпадающее меню в шапке: язык, тема, аккаунт и вход перенесены в меню (Shell.tsx, тесты в App.test.tsx). Retro-геометрия шапки приведена к базовой: .topbar и .menu-trigger больше не меняют высоту, отступы и рамку, .app-shell не переопределяет max-width, retro-вид сохранён через inset-тени; положение элементов совпадает в modern и retro, мобильное --topbar-height: 69px работает в обеих темах.
<!-- SECTION:DESCRIPTION:END -->
