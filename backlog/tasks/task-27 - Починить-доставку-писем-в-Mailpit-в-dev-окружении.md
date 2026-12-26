---
id: TASK-27
title: Починить доставку писем в Mailpit в dev-окружении
status: To Do
assignee: []
created_date: '2026-12-26T09:00:32Z'
labels:
  - dev-env
dependencies: []
priority: high
type: bug
ordinal: 27000
workflow_history:
  - at: '2026-12-26T09:00:33Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
В compose.dev.yml SMTP_HOST и SMTP_PORT переопределены на Mailpit, но SMTP_SENDER берётся из .env и остаётся заглушкой <your_email>; Mailpit отвечает 553 invalid address, регистрация возвращает 200, а код активации не приходит. Задать в compose.dev.yml валидный dev-отправитель (например, noreply@example.com) и описать Mailpit (localhost:8025) и локальные SMTP-настройки в README, чтобы активацию можно было проверять в dev.
<!-- SECTION:DESCRIPTION:END -->
