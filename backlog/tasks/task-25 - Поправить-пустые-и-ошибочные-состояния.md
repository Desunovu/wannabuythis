---
id: TASK-25
title: Поправить пустые и ошибочные состояния
status: Done
assignee: []
created_date: '2026-12-26T09:00:30Z'
updated_date: '2026-12-28T13:44:26Z'
field_updated_at:
  status: '2026-12-28T13:34:03.091Z'
  content: '2026-12-28T13:44:26.044Z'
labels:
  - frontend
dependencies: []
modified_files:
  - frontend/src/App.test.tsx
  - frontend/src/api/client.test.ts
  - frontend/src/api/client.ts
  - frontend/src/app/AppRoutes.tsx
  - frontend/src/app/Protected.tsx
  - frontend/src/app/SessionProvider.tsx
  - frontend/src/app/session-context.ts
  - frontend/src/components/ui.tsx
  - frontend/src/i18n/en.ts
  - frontend/src/i18n/ru.ts
  - frontend/src/pages/wishlists/Dashboard.tsx
  - frontend/src/pages/wishlists/PublicWishlists.tsx
  - frontend/src/pages/wishlists/WishlistPage.tsx
priority: medium
type: bug
ordinal: 25000
workflow_history:
  - at: '2026-12-26T09:00:30Z'
    status: To Do
  - at: '2026-12-28T13:34:03Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Найдено при ручной проверке. В EmptyState кнопка всегда подписана «Новый список», поэтому на странице списка она открывает добавление желания с неверной подписью, а в архиве открывает создание списка, но после создания пользователь остаётся в архиве; публичная страница предлагает гостю «добавить». Для ошибок: 429 и 502–504 не имеют понятных сообщений (в EN показывается Request failed (429)), при ошибке загрузки /wishlists/:uuid нет кнопки «Повторить», а при сетевой ошибке на старте SessionProvider молча показывает гостевой экран вместо ошибки или повтора. Исправить подписи и действия пустых состояний, добавить локализованные сообщения для 429/5xx и retry/обработку сетевой ошибки на старте. На дашборде welcome-strip показывает «Списков на этой странице: 0» или старый счётчик во время загрузки и при ошибке — скрывать или пересчитывать блок по фактическому состоянию.
<!-- SECTION:DESCRIPTION:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Пустые состояния получили отдельные тексты и корректные действия: владельцу — добавление желания, гостю — без кнопки, создание из архива переводит в активные списки. Для 429 и 502–504 добавлены локализованные сообщения, ошибка загрузки /wishlists/:uuid показывает retry, сбой восстановления сессии на старте показывает экран ошибки с повтором только на / и защищённых страницах, а /auth и публичные маршруты остаются доступны; после входа стартовая ошибка сбрасывается. Welcome-strip на дашборде скрыт во время загрузки и при ошибке.
<!-- SECTION:FINAL_SUMMARY:END -->
