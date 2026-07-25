# Loom Demo Script

A tight script to record in one take. Total target: ~4-5 minutes.
Screen-record your terminal + browser side by side, or switch between them.

---

## Part 1 — Show it working live (~2 min)

1. Have the deployed link (or `npm run build && npm start` locally) already open.
2. Say: *"This is Page Pulse — you give it any URL, and it audits the page:
   HTTP status, load time, title, meta description, H1 count, images missing
   alt text, and word count."*
3. Type in a real URL (e.g. `github.com`) and hit Audit.
4. Point at 2-3 specific numbers on screen and say what they mean, e.g.:
   *"H1 count is 4 here — that's flagged amber because a page should
   really only have one main heading."*
5. Now demo a failure case live — type an obviously broken URL like
   `asdkjaksjd.invalid` and hit Audit.
   Say: *"And here's the error handling — invalid or unreachable URLs
   don't crash the app, they return a clean error message."*

## Part 2 — Walk through the code (~2 min)

1. Open `backend/src/controllers/audit.controller.js`.
   Say: *"The controller is the traffic cop — it validates the URL, calls
   the fetch service, and on success hands the HTML to the AuditReport
   model to build the report."*
2. Open `backend/src/models/AuditReport.js`, scroll to `fromHtml()`.
   Say: *"This is the actual parsing logic — it's a pure function, no
   network calls, which is why it was easy to unit test directly."*
3. Open `backend/tests/unit/AuditReport.test.js`.
   Say: *"These are the tests for that parsing logic — happy path plus
   two failure cases: empty HTML and malformed HTML, both need to not throw."*
4. Run `npm test` in the terminal and let it finish, showing all passing.
   Say: *"Writing these actually caught a real bug — my URL validator was
   letting `ftp://` URLs slip through by accident. It's in the README under
   Design Decision 3."*

## Part 3 — Self-critique: one thing you'd change (~1 min)

Say something close to this (matches the README's self-critique section,
so keep it consistent):

> "If I had another day, I'd refactor the controller's error-page handling.
> Right now, when the target page returns a 404 or 500, there's a separate
> `if (!response.ok)` branch that duplicates most of the success-path logic —
> fetch the body, build the report, respond. It works and it's tested, but
> it's not DRY. I'd merge it into one code path where the only difference
> between a 200 and a 404 is whether a `warning` field gets attached before
> the response goes out."

Then open `backend/src/controllers/audit.controller.js` and point at the
`if (!response.ok)` block while you say it, so the reviewer can see exactly
which lines you mean.

---

## Recording checklist
- [ ] Live audit of a real URL
- [ ] Live audit of a broken/invalid URL (shows error handling)
- [ ] `audit.controller.js` shown briefly
- [ ] `AuditReport.js` `fromHtml()` shown briefly
- [ ] `npm test` run on camera, all green
- [ ] One specific code change named, with the file open on screen
