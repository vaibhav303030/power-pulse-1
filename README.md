# Page Pulse

A full-stack tool that audits any URL and reports on it: HTTP status,
response time, page title, meta description, H1 count, images missing
`alt` text, and an approximate word count.

**Stack:** Express (backend, routes/controllers/models) + React (JavaScript), built with Vite (frontend).

Built for the Digital Heroes Co SDE training task ("Task A — Build Page Pulse" and "Task B — Prove it and explain it").

## Setup

Requires Node.js 18+ (uses native `fetch`).

```bash
git clone <this-repo-url>
cd page-pulse
npm run build   # installs backend + frontend deps, builds the React app
npm start        # starts the Express server on http://localhost:3001
```

Open **http://localhost:3001** — the Express server serves both the API and
the built React app on one port.

For active development with hot-reload instead, see [Running locally](#running-locally) below.

## API Contract

### `POST /api/audit`

**Request body**
```json
{ "url": "https://example.com" }
```
`url` accepts a full `http://`/`https://` URL, or a bare domain like
`"example.com"` (a missing scheme is assumed to be `https`).

**Success response** — `200 OK`
```json
{
  "url": "https://example.com/",
  "httpStatus": 200,
  "responseTimeMs": 219,
  "pageTitle": "Example Domain",
  "metaDescription": "A short description, or null if the page has none.",
  "h1Count": 1,
  "imageCount": 3,
  "imagesMissingAlt": 1,
  "approximateWordCount": 412
}
```
A `"warning"` string field is added (report is still `200`) if the target
page itself responded with a non-2xx status (e.g. a 404 page) — it's still
parsed and reported on, just flagged.

**Error responses** — always `{ "error": "<CODE>", "message": "<human-readable>" }`

| Status | `error` code | Meaning |
|---|---|---|
| `400` | `INVALID_URL` | The `url` field is missing or not a valid http(s) URL |
| `415` | `NON_HTML_RESPONSE` | The target responded, but with a non-HTML content-type (JSON, image, PDF, etc.) |
| `502` | `NETWORK_ERROR` | DNS failure, connection refused, or other network-level error reaching the target |
| `504` | `TIMEOUT` | The target didn't respond within 8 seconds |
| `413` | `TOO_LARGE` | The target's response body exceeded the 5MB cap |
| `500` | `INTERNAL_ERROR` / `PARSE_FAILED` | An unexpected server-side failure |

### `GET /api/health`

Returns `{ "ok": true }` — used by deploy platforms to check the service is alive.

## How it works

### Backend — `backend/` (Express, layered: routes → controllers → models/services)

```
backend/
├── server.js                          # Entry point: starts the HTTP server
├── package.json
├── tests/
│   ├── unit/
│   │   ├── urlValidator.test.js         # Tests services/urlValidator.service.js in isolation
│   │   └── AuditReport.test.js          # Tests the HTML-parsing logic in models/AuditReport.js
│   └── integration/
│       └── audit.controller.test.js     # Full request/response cycle via supertest, fetch mocked
└── src/
    ├── app.js                          # Express app: middleware, static frontend serving, route mounting
    ├── routes/
    │   └── audit.routes.js               # Maps HTTP method + path → controller function. No logic here.
    ├── controllers/
    │   └── audit.controller.js           # Orchestrates a request: validate → fetch → build report → respond.
    │                                       Translates errors from the layers below into the right HTTP status.
    ├── models/
    │   └── AuditReport.js                # Domain object for a report. AuditReport.fromHtml(html, meta)
    │                                       owns the rules for turning raw HTML into the report shape
    │                                       (title, meta description, H1 count, alt-text audit, word count).
    ├── services/
    │   ├── urlValidator.service.js       # Validates/normalizes a raw string into a URL object.
    │   └── pageFetcher.service.js        # Fetches a URL with an 8s timeout and a 5MB body cap.
    └── middleware/
        └── errorHandler.js               # Final safety net — catches anything unexpected so the
                                            server itself can never crash from one bad request.
```

Request flow for `POST /api/audit`:
`routes/audit.routes.js` → `controllers/audit.controller.js` → (`services/urlValidator.service.js`,
`services/pageFetcher.service.js`) → `models/AuditReport.js` → JSON response.

- `POST /api/audit` — accepts `{ "url": "..." }`, fetches the page server-side
  (avoids the CORS issues the browser would hit fetching arbitrary third-party
  sites directly), and returns a JSON report.
- `GET /api/health` — simple health check for deploy platforms.
- In production, `app.js` also serves the built React app from `frontend/dist`,
  so the whole thing is one deployable service on one port.

### Frontend — `frontend/` (React + Vite, plain JavaScript)
```
frontend/src/
├── App.jsx                    # Top-level state: calls /api/audit, tracks loading/error/report
├── components/
│   ├── PulseHeader.jsx/.css     # Signature animated "vitals" line — idles, speeds up while
│   │                             scanning, then settles into a green/amber/red spike for the result
│   ├── AuditForm.jsx            # URL input + submit button
│   └── ReportCard.jsx            # Renders the metrics grid, title, and meta description
├── index.css                   # Design tokens (colors, fonts) + global resets
└── App.css                     # Component-level layout and styling
```

The dev server (`npm run dev` inside `frontend/`) proxies any `/api/*` request
to the Express backend on port 3001 (see `frontend/vite.config.js`), so the
React code just calls `fetch('/api/audit')` — no hardcoded ports or CORS
config needed in either dev or production.

## Error handling (task requirement `c`)

The backend never crashes on bad input. It returns clean JSON errors for:
- **Invalid URL** → `400 INVALID_URL`
- **Request timeout** (8s cap) → `504 TIMEOUT`
- **Non-HTML response** (e.g. a JSON API, image, or PDF) → `415 NON_HTML_RESPONSE`
- **Network/DNS failure** (site doesn't exist, connection refused) → `502 NETWORK_ERROR`
- **Oversized response** (>5MB body) → `413 TOO_LARGE`
- **Non-2xx pages** (404s, 500s) are still parsed and returned (with a `warning`
  field) since they're often real, auditable HTML pages — rather than treated
  as hard failures.
- `middleware/errorHandler.js` catches anything unexpected so the server
  itself can never crash from a single bad request.

The React app mirrors this: every response is checked for the error shape
before rendering, and network failures (`fetch` throwing) are caught and shown
as a plain-language error banner instead of a blank screen or crash.

## Testing

```bash
cd backend
npm test
```

20 tests across 3 files:

- **`tests/unit/urlValidator.test.js`** (8 tests) — the URL-normalization
  logic in isolation: valid http/https URLs, the "no scheme → assume https"
  behavior, and rejection of empty input, non-string input, malformed
  strings, and non-http(s) schemes like `ftp://`.
- **`tests/unit/AuditReport.test.js`** (6 tests) — the HTML-parsing logic:
  the happy path (title/description/H1/alt-text/word-count extraction from
  a well-formed page), an `og:description` fallback, multiple-H1 counting,
  and two failure cases (empty HTML, and malformed/unclosed HTML) that both
  must parse without throwing.
- **`tests/integration/audit.controller.test.js`** (6 tests) — the full
  `POST /api/audit` request cycle through the real Express app, with
  `global.fetch` mocked so no real network calls happen: a happy-path 200,
  an invalid URL (400, and confirms `fetch` was never even called), a
  non-HTML response (415), a network failure (502), and a non-2xx target
  page still being parsed and returned with a warning instead of erroring out.

While writing these tests, two real bugs surfaced and got fixed as a direct
result (see [Design Decision 3](#3-forgiving-url-parsing-vs-strict-rejection)
below) — which is the main reason this task is worth doing even for a small
tool like this one.

## Design decisions

### 1. Layered backend (routes → controllers → models/services) instead of one file
The original version of this backend was a single `server.js` with
everything — routing, fetch logic, HTML parsing, and error handling — inline.
It worked, but it wasn't testable in isolation: to test the parsing logic
you'd have had to also mock Express request/response objects. Splitting it
into `models/AuditReport.js` (pure parsing logic, no I/O) and
`services/pageFetcher.service.js` (pure I/O, no parsing) meant the unit tests
for parsing logic could call `AuditReport.fromHtml()` directly with a plain
string — no mocking needed at all. The trade-off is more files and more
indirection for what is still a fairly small app; for a bigger team or a
longer-lived project that trade-off is clearly worth it, for a single
3-4 hour task it's a bit more structure than the problem strictly needs, but
it made Task B's testing requirement much cleaner to satisfy.

### 2. Streaming + size-capping the response body instead of a plain `.text()`
An early version just did `await response.text()`. That's simpler, but it
means a malicious or just enormous page (some sites serve multi-hundred-MB
responses, intentionally or not) gets fully buffered into memory before any
size check happens. `readBodyCapped()` reads the response in chunks via the
stream reader and aborts as soon as the running total passes 5MB, so a huge
response gets cut off early instead of exhausting server memory. The
trade-off is more code for a case that's fairly rare in practice — most
real pages are well under 5MB — but it's a cheap safeguard against a
denial-of-service-shaped input, and the task explicitly asked for the tool
to "never crash."

### 3. Forgiving URL parsing vs. strict rejection
The validator accepts a bare domain like `example.com` and assumes `https`,
rather than requiring the user to type the full scheme every time — a small
UX nicety. But being *too* forgiving is a real bug, not just a style choice:
the very first version of this logic only checked whether the input already
started with `http://` or `https://`; anything else (including
`ftp://example.com` or `javascript:alert(1)`) fell through and got
`https://` awkwardly glued onto the front of it, producing a technically
"valid" but nonsensical URL instead of being rejected. Writing the failure-case
test for "rejects non-http(s) protocols" for this task caught that bug — the
fix now explicitly detects *any* scheme prefix first, and only auto-prepends
`https://` when there's no scheme at all. This is a good example of a test
proving something false: I assumed the old logic was correct until the test
disagreed.

## Self-critique — what I'd change with another day

If I had another day on this, the first thing I'd revisit is the
**"non-2xx pages still return 200 with a warning"** behavior in the
controller. It's currently a special-cased `if (!response.ok)` block that
duplicates most of the success-path logic (fetch the body, build the report,
respond) instead of sharing one code path. It works and is tested, but the
duplication is a bit of a code smell — I'd refactor `audit.controller.js` so
there's a single "fetch body → build report" path, and the *only* thing that
differs between a 200 and a 404 is whether a `warning` field gets attached
before the response is sent. That would also make it easier to extend later
(e.g. flagging slow-but-successful pages the same way, instead of only
flagging non-2xx status).

## Running locally

**Option A — one command, production-style** (build React once, Express serves it):
```bash
npm run build
npm start
```
Open http://localhost:3001

**Option B — two terminals, hot-reload while developing:**
```bash
# terminal 1
cd backend
npm install
npm run dev        # auto-restarts on file changes (node --watch)

# terminal 2
cd frontend
npm install
npm run dev
```
Open the Vite URL it prints (usually http://localhost:5173) — it proxies API
calls to the Express server on :3001 automatically.

## Deploying (free tier)

Because the Express server serves the built React app, this deploys as a
single Node web service — no separate static-site + API setup needed:

- **Render** — Web Service → Build command: `npm run build`, Start command: `npm start`
- **Railway** — same build/start commands, auto-detected from the root `package.json`
- **Fly.io / Cyclic** — same idea

Push this repo to GitHub, connect it on your platform of choice, set those
two commands, and deploy.

## Project structure

```
page-pulse/
├── package.json            # Root orchestrator: build/start delegate into backend/ and frontend/
├── README.md
├── backend/
│   ├── package.json          # Express, cors, cheerio, jest, supertest
│   ├── server.js
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   └── src/
│       ├── app.js
│       ├── routes/
│       ├── controllers/
│       ├── models/
│       ├── services/
│       └── middleware/
└── frontend/
    ├── package.json          # React deps
    ├── vite.config.js         # Dev proxy (/api → :3001) + build config
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── App.css
        └── components/
            ├── PulseHeader.jsx / .css
            ├── AuditForm.jsx
            └── ReportCard.jsx
```
