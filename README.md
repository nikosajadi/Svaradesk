# Svaradesk

Svaradesk is a real-time customer support platform for many businesses at once. Each business gets a chat widget for its website, an operator panel, and a chatbot that can hand the chat over to a human.

This is a work in progress. Right now there is the REST API with operator login, API docs, the chat widget with a simple FAQ bot, and the operator panel. The demo sites come next.

## Tech stack

- TypeScript, npm workspaces
- Server: Node.js, Express, Socket.IO
- Database: PostgreSQL on Neon, Prisma
- Validation and API docs: Zod, OpenAPI, Swagger UI
- Auth: JWT and bcrypt
- Panel and demo sites: Next.js, Tailwind, built as static files
- Widget: React, Vite, Tailwind, Socket.IO client
- Tests: Vitest, Supertest
- Hosting: one free Render service. The server also serves the panel and demo sites.

## Project layout

- `server` - the API, Socket.IO and the FAQ bot
- `shared` - Zod schemas and types used by more than one package
- `panel` - operator panel, served at `/panel`
- `widget` - chat widget: `widget.js` and the chat page shown in an iframe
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

To try the widget, open http://localhost:3000/widget/test.html. It's a plain page with some ugly CSS, to show that the site's styles don't reach the chat. If you change widget code, run `npm run watch -w widget` in a second terminal.

To try the operator panel, open http://localhost:3000/panel/ and log in as one of the demo operators. `npm run dev` builds the panel once at start, so after changing panel code, stop and start it again.

To run the production build:

```bash
npm run build
npm start
```

## Add the widget to a site

```html
<script src="https://your-server/widget.js" data-key="pk_brisvik_demo" async></script>
```

`data-key` is the tenant's public key. The script draws a chat bubble and opens the chat in an iframe. The conversation is kept in the browser, so it continues after a page refresh. If the bot can't answer, the chat waits for a human.

## Operator panel

Operators see the queue of waiting chats live. A chat lands in the queue when the bot can't answer, or when the visitor presses "Talk to a person".

An operator claims a chat, reads the bot history and replies. Both sides see typing and read ticks. If two operators claim the same chat at once, only one gets it. The panel also shows who is online, and it loads what it missed after a lost connection.

## Tests

```bash
npm test
```

The tests start an in-memory Postgres (PGlite), so they don't need a database or a `.env` file.

## Deploy

The repo has a `render.yaml` for one free Render web service. Set `DATABASE_URL` in the Render dashboard. Render creates `JWT_SECRET` by itself and runs the migrations during the build.

## License

MIT
