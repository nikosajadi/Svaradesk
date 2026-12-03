# Svaradesk

Svaradesk is a real-time customer support platform for many businesses at once. Each business gets a chat widget for its website, an operator panel, and a chatbot that can hand the chat over to a human.

This is a work in progress. Right now there is the REST API with operator login, API docs, the chat widget, the operator panel, a bot that answers from each business's FAQ, a stats page for admins, and two demo sites. The bot can use an AI service, but no service is picked yet, so it runs on a simple keyword matcher.

## Tech stack

- TypeScript, npm workspaces
- Server: Node.js, Express, Socket.IO
- Database: PostgreSQL on Neon, Prisma
- Validation and API docs: Zod, OpenAPI, Swagger UI
- Auth: JWT and bcrypt
- Panel and demo sites: Next.js, Tailwind, built as static files
- Widget: React, Vite, Tailwind, Socket.IO client
- Tests: Vitest, Supertest, Playwright
- Lint and CI: ESLint, GitHub Actions
- Hosting: one free Render service. The server also serves the panel and demo sites.

## Project layout

- `server` - the API, Socket.IO and the bot
- `shared` - Zod schemas and types used by more than one package
- `panel` - operator panel, served at `/panel`
- `widget` - chat widget: `widget.js` and the chat page shown in an iframe
- `demo-sites` - two demo sites, served at `/demo/brisvik` and `/demo/liyan`
- `e2e` - the Playwright test and the server it runs against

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

The AI settings are optional. See [The bot](#the-bot).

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

The demo sites are at http://localhost:3000/demo/brisvik/ (a clothing store) and http://localhost:3000/demo/liyan/ (a café). Each one has the widget with its own key. Like the panel, they are built once when `npm run dev` starts.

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

## Demo sites

Both sites are small Next.js apps, exported as static files. The only thing each one adds for the chat is the script tag above, with its own `data-key`. The server serves any folder `demo-sites/<name>/out` at `/demo/<name>`, so a new demo site needs no server change.

Both businesses are made up.

## Stats

Admins see a stats page in the panel, at `/panel/stats/`. It uses `GET /api/stats?days=30` and shows three numbers for the chosen period:

- conversations where the visitor wrote something
- the share the bot solved alone, meaning the chat never went to a person
- the average time from joining the queue to the first operator reply

Chats move one way only: `bot`, `waiting`, `assigned`, `closed`. The rule is in `server/src/lib/status.ts`.

## The bot

The bot answers only from the business's FAQ. When it can't, it hands the chat to a person.

Some topics always go to a person, before any bot sees them. Complaints, payment problems and refunds count for every business. A business can add its own topics too, like food allergies at the café. Those are stored in the database (`HandoffRule`), so a new business needs data, not code. The shared rules are in `server/src/bot/handoff-rules.ts`.

The bot can use an AI service. It sends the service a system prompt with the FAQ and the last few messages, nothing else, and expects JSON back: `{ "answer": "...", "handoff": true }`. If there is no key, the service fails, takes longer than `AI_TIMEOUT_MS` or sends back bad JSON, the keyword bot answers instead.

The AI service lives in `server/src/bot/ai/provider.ts`. Only a `mock` provider exists for now, a fake one for testing. To try it, set this in `.env`:

```bash
AI_PROVIDER=mock
AI_API_KEY=anything
```

To add a real service, write it in its own file with the `LlmProvider` shape and add a case for it in `createProvider`.

A visitor can send `VISITOR_MESSAGES_PER_MINUTE` messages per minute (10 by default). The server never logs chat text.

## Tests

```bash
npm test
```

The tests start an in-memory Postgres (PGlite), so they don't need a database or a `.env` file. One test also checks that no business name or key is written into server code.

There is also one end-to-end test with Playwright. A visitor asks the bot on the Brisvik demo site, asks for a person, and an operator claims the chat and replies. It runs the server on an in-memory Postgres too. Build first:

```bash
npm run build
npm run test:e2e
```

Locally it uses Microsoft Edge, so no browser download is needed. To run it with Chromium instead, run `npx playwright install chromium` and set `CI=1`.

Lint:

```bash
npm run lint
```

GitHub Actions runs lint, the tests and the end-to-end test on every push and pull request (`.github/workflows/ci.yml`).

## Deploy

The repo has a `render.yaml` for one free Render web service. Set `DATABASE_URL` in the Render dashboard. Render creates `JWT_SECRET` by itself and runs the migrations during the build. The demo data isn't added by the build, so run `npm run db:seed` once against the real database after a deploy that changes it. To use an AI service, also set `AI_PROVIDER` and `AI_API_KEY` there.

## License

MIT
