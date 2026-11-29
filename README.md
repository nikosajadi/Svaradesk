# Svaradesk

Svaradesk is a real-time customer support platform for many businesses at once. Each business gets a chat widget for its website, an operator panel, and a chatbot that can hand the chat over to a human.

This is a work in progress. Right now there is the REST API with operator login, the database models and API docs. The panel, widget and live chat come next.

## Tech stack

- TypeScript, npm workspaces
- Server: Node.js, Express, Socket.IO
- Database: PostgreSQL on Neon, Prisma
- Validation and API docs: Zod, OpenAPI, Swagger UI
- Auth: JWT and bcrypt
- Panel and demo sites: Next.js, Tailwind, built as static files
- Widget: React, Vite
- Tests: Vitest, Supertest
- Hosting: one free Render service. The server also serves the panel and demo sites.

## Project layout

- `server` - the API
- `shared` - Zod schemas and types used by more than one package
- `panel` - operator panel (not started)
- `widget` - chat widget (not started)
- `demo-sites` - two demo shops, Brisvik and Kafé Liyan (not started)

## Run locally

You need Node.js 24 and a PostgreSQL database. A free Neon database works fine.

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

- `DATABASE_URL` - your Postgres connection string
- `JWT_SECRET` - a long random string
- `SEED_PASSWORD` - password for the demo operators, at least 8 characters

Then create the tables, add the demo data and start the server:

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000/api/docs to try the API. Log in with one of the demo operators below and paste the token into "Authorize".

| Tenant     | Role  | Email                  |
| ---------- | ----- | ---------------------- |
| Brisvik    | admin | elsa@brisvik.example   |
| Brisvik    | agent | oskar@brisvik.example  |
| Kafé Liyan | admin | maja@kafeliyan.example |
| Kafé Liyan | agent | liam@kafeliyan.example |

All of them use the password from `SEED_PASSWORD`.

To run the production build:

```bash
npm run build
npm start
```

## Tests

```bash
npm test
```

The tests start an in-memory Postgres (PGlite), so they don't need a database or a `.env` file.

## Deploy

The repo has a `render.yaml` for one free Render web service. Set `DATABASE_URL` in the Render dashboard. Render creates `JWT_SECRET` by itself and runs the migrations during the build.

## License

MIT
