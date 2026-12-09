# Svaradesk

A live chat support platform that many businesses can share: a chat widget for any website, a bot that handles what it can, and a panel where the team takes over in real time.

![CI](https://github.com/nikosajadi/Svaradesk/actions/workflows/ci.yml/badge.svg)

## Demo

Try it live: **https://svaradesk.onrender.com**

It runs on a free plan, so the first visit after a quiet period can take about a minute to wake up. You can also run it locally in a few minutes, see [Run locally](#run-locally), and open:

http://localhost:3000/

The start page plays a short sample chat and shows three steps to try it, with sample questions you can copy and the demo logins. From there one click takes you to the clothing store, the café or the operator panel. Both sites also have a "Staff login" link in the footer. The API docs are at http://localhost:3000/api/docs.

Both businesses are made up.

### Demo accounts

| Business   | Role  | Email                  | Password       |
| ---------- | ----- | ---------------------- | -------------- |
| Brisvik    | admin | elsa@brisvik.example   | Elsa@Brisvik   |
| Brisvik    | agent | oskar@brisvik.example  | Oskar@Brisvik  |
| Kafé Liyan | admin | maja@kafeliyan.example | Maja@KafeLiyan |
| Kafé Liyan | agent | liam@kafeliyan.example | Liam@KafeLiyan |

These are demo accounts, so the passwords are public on purpose. Admins also see the stats page. Each account only ever sees its own business.

### Try it

1. Open the Brisvik shop and click the chat bubble.
2. Ask "Can I return a jacket?". The bot answers and adds a link to the return policy.
3. Click "Talk to a person".
4. In another browser window, log in to the panel as Elsa and claim the chat.
5. Reply. The visitor sees it right away, with typing and read ticks.

At the café, ask "Are you open on weekends?" or "How do I become a member?". Ask about allergies and the chat always goes to a person, never to the bot.

_Demo GIF coming soon._
<!-- Record about 20 seconds of the steps above and save it as docs/demo.gif -->

## How it fits together

One Node.js server does everything: the REST API, Socket.IO, and the static files for the widget, the panel and the demo sites. That keeps it on one free Render service.

```mermaid
flowchart LR
  subgraph Browser
    Site["Business website<br/>(demo site)"]
    Widget["Chat widget<br/>(iframe)"]
    Panel["Operator panel"]
  end

  subgraph Server["Node.js server (Express + Socket.IO)"]
    REST["REST API<br/>/api"]
    Visitor["/visitor namespace"]
    Agent["/agent namespace"]
    Bot["Handoff rules + bot"]
    Static["Static files<br/>widget, panel, demo sites"]
  end

  DB[("PostgreSQL<br/>(Neon)")]
  AI["AI service<br/>(optional)"]

  Site -- "widget.js" --> Widget
  Widget -- "messages" --> Visitor
  Widget -- "history" --> REST
  Panel -- "queue, claim, replies" --> Agent
  Panel -- "login, stats" --> REST
  Visitor --> Bot
  Bot -. "FAQ + last messages" .-> AI
  REST --> DB
  Visitor --> DB
  Agent --> DB
  Static -. "serves" .-> Site
  Static -. "serves" .-> Panel
```

A business adds the chat with one tag:

```html
<script src="https://your-server/widget.js" data-key="pk_brisvik_demo" async></script>
```

The bubble lives in a closed shadow root and the chat in an iframe, so the site's CSS can't break it.

## Tech stack

- TypeScript everywhere, npm workspaces
- Server: Node.js, Express 5, Socket.IO
- Database: PostgreSQL on Neon, Prisma
- Validation and API docs: Zod, OpenAPI, Swagger UI
- Auth: JWT and bcrypt
- Panel and demo sites: Next.js (static export), Tailwind
- Widget: React, Vite, Tailwind
- Tests: Vitest, Supertest, Playwright, PGlite (in-memory Postgres)
- Lint and CI: ESLint, GitHub Actions
- Hosting: Render free plan

## Real-time handoff

1. The visitor's message goes over Socket.IO and is saved.
2. Handoff rules run first. Complaints, payment problems and refunds always go to a person, and each business can add its own topics, like food allergies at the café.
3. Otherwise the bot answers from the business's own list of topics, and can add a link to the right page. It can use an AI service, and falls back to the keyword list if the AI is missing, slow or returns bad data.
4. If the bot can't help, or the visitor clicks "Talk to a person", the chat moves to the queue. Every operator of that business sees it at once.
5. An operator claims it. The claim is one atomic database update (`WHERE status = 'waiting'`), so when two operators click at the same moment, exactly one wins.
6. From then on messages, typing and read ticks go both ways live. After a lost connection, both sides load what they missed over REST.

A chat only moves forward: `bot`, `waiting`, `assigned`, `closed`. The rule is in one place, `server/src/lib/status.ts`.

## How the bot picks an answer

Each business has a list of topics. Each topic has keywords, a reply, and maybe a link or a "send to a person" flag.

- Words are matched whole, so "this" doesn't count as "hi".
- The topic with the most matching words wins. On a tie, the one higher in the list wins.
- Case and accents don't matter, so Swedish works too ("Är ni öppna på lördag?").
- If nothing matches, the bot lists what it can help with and points to "Talk to a person".

A café booking for 8 or more always goes to a person.

Some topics do more than send a fixed reply. At Brisvik the bot looks up orders itself: ask "Where is my order?" and it asks for the number, then tells you if order 142 is packed, on its way or delivered (demo orders are 100 to 200). An unknown number, or something like "My jacket arrived damaged", goes to a person.

## Tenant isolation

Every business is a tenant in the same database and the same server.

- Operators: the `tenantId` comes from the signed JWT, never from the request. Every query filters on it.
- Sockets: the server decides which rooms a socket joins. The client never filters other tenants' data.
- Visitors: the widget only has the tenant's public key. The visitor gets a token for their own conversation and nothing else.
- New tenants are data, not code. A test fails if a tenant's name or key shows up in server code.

There are tests that try to read, list, change and claim another tenant's data. They all get a 404 or are refused.

## Privacy

Written with GDPR in mind:

- Minimal data to the AI. The AI service only gets a system prompt with the business's FAQ and the last six messages of that chat. No visitor id, no other chats, nothing about the operators.
- Old chats are deleted. Conversations and their messages are removed 60 days after they started (`CONVERSATION_RETENTION_DAYS`). The check runs when the server starts and once a day.
- No message text in logs. Errors are logged by name, code and stack only, because an error message can quote what the visitor wrote.
- Visitors don't need an account. The widget keeps the chat in its own browser storage, separate from the website.
- Sensitive topics like allergies, complaints and payments always go to a person, never to the bot.

## API docs

Swagger UI is at `/api/docs`, built from the same Zod schemas the routes use. Live chat events go over Socket.IO and are not in Swagger.

## Run locally

You need Node.js 24 and a PostgreSQL database. A free Neon database works.

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

- `DATABASE_URL` - your Postgres connection string
- `JWT_SECRET` - a long random string

Everything else in `.env.example` is optional.

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

Then open the links in [Demo](#demo). `npm run dev` builds the widget, panel and demo sites once at start, then watches the server code.

### Reset the demo

```bash
npm run demo:reset
```

This deletes all chats of the two demo businesses and puts back their names, colors, FAQ, handoff rules and operator passwords. Other tenants are not touched. It uses the database in `.env`.

## Tests

```bash
npm test
```

Over a hundred Vitest tests for the API, the sockets, the bot, the status rules and tenant isolation. They run on an in-memory Postgres, so they need no database and no `.env`.

One Playwright test runs the whole flow in a real browser: visitor asks, bot answers, visitor asks for a person, operator claims and replies, visitor sees the reply.

```bash
npm run build
npm run test:e2e
```

Locally it uses Microsoft Edge. In CI it uses Chromium.

```bash
npm run lint
```

GitHub Actions runs lint, the tests and the end-to-end test on every push and pull request.

## Project layout

- `server` - API, Socket.IO, bot, Prisma schema
- `shared` - Zod schemas and types used by server, panel and widget
- `widget` - `widget.js` and the chat page in the iframe
- `panel` - operator panel, served at `/panel`
- `demo-sites` - the start page and the two demo sites, served at `/` and `/demo/<name>`
- `e2e` - the Playwright test

## Deploy

`render.yaml` sets up one free Render web service. Set `DATABASE_URL` in the Render dashboard. Render creates `JWT_SECRET` and runs the migrations during the build. Run `npm run db:seed` once against the real database to add the demo data. To use an AI service, also set `AI_PROVIDER` and `AI_API_KEY` there.

## License

MIT

The Plus Jakarta Sans font is under the SIL Open Font License 1.1, see `panel/public/fonts/OFL.txt`.
