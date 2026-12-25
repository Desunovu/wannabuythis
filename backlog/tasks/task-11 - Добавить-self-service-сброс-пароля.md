---
id: TASK-11
title: Добавить self-service сброс пароля
status: To Do
assignee: []
created_date: '2026-12-24T21:38:11Z'
updated_date: '2026-12-25T06:48:13Z'
field_updated_at:
  content: '2026-12-25T06:48:13.288Z'
labels:
  - backend
dependencies: []
priority: low
type: feature
ordinal: 11000
workflow_history:
  - at: '2026-12-24T21:38:12Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Добавить self-service восстановление пароля по одноразовому коду из email, потому что сейчас пароль можно сменить только со старым (`PATCH /users/me/password`) или через администратора. Использовать `PasswordManager.assert_password_valid` (zxcvbn >= 3) и проверить истечение и одноразовость кода.
<!-- SECTION:DESCRIPTION:END -->
