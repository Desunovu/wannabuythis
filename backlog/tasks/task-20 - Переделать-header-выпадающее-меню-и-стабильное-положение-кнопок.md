---
id: TASK-20
title: 'Переделать header: меню и положение кнопок'
status: To Do
assignee: []
created_date: '2026-12-26T09:00:07Z'
labels:
  - frontend
dependencies: []
priority: medium
type: enhancement
ordinal: 20000
workflow_history:
  - at: '2026-12-26T09:00:08Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
В шапке в одну строку стоят переключатель языка, тема, ссылки админа, профиля, выхода и входа, поэтому она перегружена; при смене темы кнопки слегка смещаются, потому что в retro меняются высота topbar, отступы и шрифт. Убрать язык, тему, аккаунт (профиль, админ, выход) и вход в выпадающее меню, оставив в шапке бренд и основное действие; обеспечить одинаковое положение элементов в modern и retro, а также на узком экране. Затронуты Shell.tsx и стили topbar в styles.css.
<!-- SECTION:DESCRIPTION:END -->
