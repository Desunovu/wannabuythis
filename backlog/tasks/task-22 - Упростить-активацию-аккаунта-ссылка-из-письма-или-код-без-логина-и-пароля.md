---
id: TASK-22
title: 'Упростить активацию аккаунта: ссылка из письма или код без логина и пароля'
status: To Do
assignee: []
created_date: '2026-12-26T09:00:18Z'
labels:
  - backend
  - frontend
dependencies: []
priority: medium
type: enhancement
ordinal: 22000
workflow_history:
  - at: '2026-12-26T09:00:19Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Сейчас /activate требует имя пользователя, пароль и 8-значный код, повторная отправка снова просит логин и пароль; если после активации пароль неверный, аккаунт уже активирован, код израсходован, а пользователь видит ошибку. Переделать сценарий: ссылка в письме с одноразовым токеном или на страницу с вводом только кода без логина и пароля (с автовходом), «Отправить код ещё раз» сделать маленькой ссылкой/кнопкой у формы. Нужны изменения backend (auth_router, команды, схемы, письмо), frontend (ActivationPage, AuthPage), OpenAPI-спеки и тестов.
<!-- SECTION:DESCRIPTION:END -->
