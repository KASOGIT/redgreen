---
paths:
  - "<BACKEND_GLOB, for example src/api/**/*.ts>"
  - "<MIGRATIONS_GLOB, for example db/migrations/**>"
---

# Backend conventions (<PROJECT NAME>)

Loads when a backend file is opened. The crew's `backend.md` guide carries the generic rules (test at the boundary, rejection path, migrations); this file holds what is specific to this repo.

## Layout
- Routes and handlers: <WHERE, for example src/api/routes>
- Store access: <REPOSITORY OR ADAPTER, for example src/db/repositories>
- Migrations: <FOLDER AND NAMING, for example db/migrations/NNN_name.sql>

## Testing
- Boundary tests: <HOW, for example supertest against the app with a test database>
- Fakes: <WHERE THE IN-MEMORY FAKES LIVE, or none>

## Learnings
<Corrections that state a backend rule are added here, one line each.>
