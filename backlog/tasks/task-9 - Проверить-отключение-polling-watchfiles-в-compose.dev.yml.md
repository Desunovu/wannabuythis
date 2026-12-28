---
id: TASK-9
title: Проверить отключение polling watchfiles в compose.dev.yml
status: Done
assignee: []
created_date: '2026-12-24T20:19:23Z'
updated_date: '2026-12-28T07:32:40Z'
field_updated_at:
  status: '2026-12-28T07:32:40.544Z'
  labels: '2026-12-24T20:24:18.319Z'
  content: '2026-12-28T07:32:40.544Z'
labels:
  - dev-env
dependencies:
  - TASK-8
modified_files:
  - compose.dev.yml
priority: low
type: spike
ordinal: 9000
workflow_history:
  - at: '2026-12-24T20:19:24Z'
    status: To Do
  - at: '2026-12-28T07:32:39Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T07:32:40Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Задать WATCHFILES_FORCE_POLLING=false и проверить на Docker Desktop/WSL, что reload срабатывает по sync-событиям. Если нет — оставить polling, ограниченный --reload-dir src.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Проверка в Docker Desktop/WSL2: watchfiles._default_force_polling(None) возвращает True из-за kernel microsoft-standard-WSL2; idle CPU backend ~0.9-1.15% с --reload-dir src. С WATCHFILES_FORCE_POLLING=false — False и ~0.11-0.12% CPU. Reload проверен через docker compose watch sync (создание/удаление src/_watch_probe.py): uvicorn перезапускается, sync удаляет файл из контейнера.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Добавлен WATCHFILES_FORCE_POLLING=false в backend environment compose.dev.yml; reload по inotify через Compose watch работает, idle CPU снижен примерно в 8-9 раз.
<!-- SECTION:FINAL_SUMMARY:END -->
