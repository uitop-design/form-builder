# Form Builder

A drag-and-drop form builder with versioned publishing. Teams build forms from a palette of
field types, publish them as numbered versions, share a public link and then read the answers
as a filterable table, a CSV export or per-field summaries.

## Features

- Builder with a field palette (short text, long text, number, email, select, checkbox, rating,
  date), drag-and-drop from the palette and drag-to-reorder on the canvas (dnd-kit)
- Field settings: label, help text, placeholder, required, select options, number limits,
  rating scale
- Conditional visibility: show a field only when an earlier field equals a value
- Drafts and versions: edits are saved as a draft, every publish creates an immutable version,
  responses always point at the version they answered
- One shared `@form-builder/schema` package: field types, the form definition schema and a Zod
  validator generated from a form definition, used by both the API and the web app
- Public form page with inline validation and conditional fields
- Responses table with version, date range, answer and full-text filters, plus CSV export
- Per-field summary: option counts, rating averages and distribution, number ranges, recent
  text answers
- Seed data: 3 forms, 4 published versions, 150 responses

## Demo screenshot

<img width="1440" alt="Form Builder screenshot" src="docs/screenshot.png" />

## Stack

- npm workspaces monorepo, Biome for lint and format, TypeScript everywhere
- `apps/api`: NestJS 11, Prisma 6, PostgreSQL 17, Zod
- `apps/web`: React 19, Vite 7, Tailwind CSS 4, React Router 7, dnd-kit
- `packages/schema`: shared field definitions and validators (Zod 4)

## Setup

```bash
cp .env.example .env
docker compose up -d
npm install              # also builds packages/schema and generates the Prisma client
npm run db:migrate
npm run db:seed
npm run dev              # API on http://localhost:3000, web on http://localhost:5173
```

Production build: `npm run build`, then `npm run start -w @form-builder/api` and serve
`apps/web/dist` behind the same origin as `/api`.

## Environment

| Variable        | Default                                                              | Description                              |
| --------------- | -------------------------------------------------------------------- | ---------------------------------------- |
| `POSTGRES_PORT` | `5432`                                                               | Host port published by docker compose    |
| `DATABASE_URL`  | `postgresql://forms:forms@localhost:5432/form_builder?schema=public` | Prisma connection string                 |
| `API_PORT`      | `3000`                                                               | NestJS API port                          |
| `WEB_PORT`      | `5173`                                                               | Vite dev server port                     |
| `API_URL`       | `http://localhost:3000`                                              | Where the Vite dev server proxies `/api` |

A single `.env` at the repo root is read by the API, Prisma and Vite.

## Form definitions

A form is a title, a description and an ordered list of fields:

```ts
{
  id: 'email',
  type: 'email',
  label: 'Where can we reach you?',
  required: true,
  condition: { fieldId: 'follow_up', equals: 'true' },
}
```

`formDefinitionSchema` checks unique ids, at least two distinct options for selects,
`min <= max` for numbers and that a condition only points at a field placed above it.
`buildResponseSchema(fields)` turns a definition into a Zod schema for answers:

- empty values are dropped, answers to hidden fields are discarded before validation
- each type gets its own rule (email format, number limits, option membership, ISO date,
  rating within the scale)
- `required` applies only while the field is visible; a required checkbox must be ticked

The public page runs the same validator on every change after the first submit, and the API
runs it again on `POST` before storing the answers.

## Versions

| State                  | Meaning                                               |
| ---------------------- | ----------------------------------------------------- |
| Draft                  | Never published, no public link yet                   |
| Live · vN              | The draft matches the latest published version        |
| vN · unpublished edits | The draft differs from version N, publish creates N+1 |

Publishing an unchanged draft returns `409 no_changes`. The responses table merges columns from
all versions; fields removed in later versions stay as extra columns.

## API

All routes are prefixed with `/api`.

| Method | Path                              | Body / query                                         |
| ------ | --------------------------------- | ---------------------------------------------------- |
| GET    | `/health`                         |                                                      |
| GET    | `/forms`                          |                                                      |
| POST   | `/forms`                          | `{ title, description? }`                            |
| GET    | `/forms/:id`                      |                                                      |
| PUT    | `/forms/:id`                      | `{ title, description, fields[] }` (saves the draft) |
| POST   | `/forms/:id/publish`              |                                                      |
| DELETE | `/forms/:id`                      |                                                      |
| GET    | `/forms/:id/responses`            | `version, from, to, q, field, value, page, pageSize` |
| GET    | `/forms/:id/responses/export.csv` | `version, from, to, q, field, value`                 |
| GET    | `/forms/:id/summary`              | `version, from, to`                                  |
| GET    | `/public/forms/:slug`             | Latest published version                             |
| POST   | `/public/forms/:slug/responses`   | `{ [fieldId]: string \| number \| boolean }`         |

Errors: `400 validation_failed | invalid_form | empty_form`, `404 not_found`,
`409 no_changes`, `422 invalid_response` with a `fields` map of messages per field.

## Project structure

```
apps/
  api/
    prisma/            schema, migrations, seed
    src/
      forms/           drafts, publishing, versions
      responses/       list, filters, CSV export, summary
      public/          public form and submissions
      prisma/ common/ health/
  web/
    src/
      builder/         palette, canvas, field settings, builder state
      form/            field inputs shared by builder preview and public page
      responses/ summary/ pages/ components/ lib/
packages/
  schema/              field types, definition schema, response validator
```
