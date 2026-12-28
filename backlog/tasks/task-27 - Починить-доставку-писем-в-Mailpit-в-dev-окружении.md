---
id: TASK-27
title: Починить доставку писем в Mailpit в dev-окружении
status: Done
assignee: []
created_date: '2026-12-26T09:00:32Z'
updated_date: '2026-12-28T10:06:58Z'
field_updated_at:
  status: '2026-12-28T10:06:58.585Z'
  content: '2026-12-28T10:06:58.586Z'
labels:
  - dev-env
dependencies: []
modified_files:
  - compose.dev.yml
  - README.md
priority: high
type: bug
ordinal: 27000
workflow_history:
  - at: '2026-12-26T09:00:33Z'
    status: To Do
  - at: '2026-12-28T10:06:58Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
В compose.dev.yml SMTP_HOST и SMTP_PORT переопределены на Mailpit, но SMTP_SENDER берётся из .env и остаётся заглушкой <your_email>; Mailpit отвечает 553 invalid address, регистрация возвращает 200, а код активации не приходит. Задать в compose.dev.yml валидный dev-отправитель (например, noreply@example.com) и описать Mailpit (localhost:8025) и локальные SMTP-настройки в README, чтобы активацию можно было проверять в dev.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Проверено: docker compose -f compose.yml -f compose.dev.yml config даёт корректные SMTP_* для backend.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
В compose.dev.yml dev-отправитель зафиксирован как noreply@example.com, а SMTP-аутентификация и TLS отключены; README описывает Mailpit и локальные SMTP-настройки.
<!-- SECTION:FINAL_SUMMARY:END -->
