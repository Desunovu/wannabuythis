---
id: TASK-8
title: Ограничить uvicorn --reload директорией src
status: Done
assignee: []
created_date: '2026-12-24T20:19:22Z'
updated_date: '2026-12-27T13:43:15Z'
field_updated_at:
  status: '2026-12-27T13:43:15.894Z'
  labels: '2026-12-24T20:24:17.726Z'
  content: '2026-12-27T13:43:15.894Z'
labels:
  - dev-env
dependencies: []
modified_files:
  - backend/Dockerfile
priority: high
type: bug
ordinal: 8000
workflow_history:
  - at: '2026-12-24T20:19:23Z'
    status: To Do
  - at: '2026-12-27T13:41:29Z'
    from: To Do
    status: In Progress
  - at: '2026-12-27T13:43:15Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
На WSL/Docker Desktop watchfiles уходит в polling: обходит 33 322 файла (32 840 в .venv) каждые ~300 мс, создавая 0.55-0.7 ядра idle CPU. В development CMD добавить --reload-dir src вместо обхода /app.
<!-- SECTION:DESCRIPTION:END -->
