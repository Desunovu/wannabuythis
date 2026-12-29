---
id: TASK-42
title: Ограничить повторную отправку письма активации по пользователю
status: To Do
assignee: []
created_date: '2026-12-29T14:50:04Z'
labels:
  - backend
dependencies: []
priority: medium
type: enhancement
ordinal: 42000
workflow_history:
  - at: '2026-12-29T14:50:05Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Эндпоинт /auth/resend-activation сейчас ограничен только 3/minute по IP, поэтому с разных адресов можно повторно спамить письма одному пользователю. Добавить cooldown по нормализованному username в Redis (ключ с TTL, например не чаще раза в несколько минут) и при срабатывании cooldown сохранять нейтральный 200-ответ без отправки письма, чтобы не раскрывать существование и статус аккаунта; исключения или ошибки валидации не менять. Проверить тестами, что повторный resend в окне cooldown не вызывает notificator, после истечения TTL письмо снова отправляется, а ошибочные и активные пользователи по-прежнему получают нейтральный ответ.
<!-- SECTION:DESCRIPTION:END -->
