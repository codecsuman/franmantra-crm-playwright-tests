# AGENTS.md — Agent Rules for FranMantra Playwright Tests

Read these rules before working in this repository. They apply to every agent
and every task in this project.

## 1. What this project is

- Playwright (JavaScript, CommonJS) end-to-end tests for the FranMantra CRM UAT
  site: `https://uat.franmantra.com`.
- Tests are organized by role: `01-SubAccount/`, `02-Agency/`, `03-SuperAdmin/`.
- Only `01-SubAccount/tests` currently has specs. Do not invent Agency or
  SuperAdmin tests unless explicitly asked.
- `MANUAL-TESTING-GUIDE.md` explains the manual equivalent of each test. Keep it
  in sync when tests change.

## 2. Environment and credentials

- Credentials live in `.env` (`FRANMANTRA_EMAIL`, `FRANMANTRA_PASSWORD`,
  optional `FRANMANTRA_URL`). Never hard-code credentials in specs.
- NEVER commit `.env`, tokens, cookies, traces, videos, or reports. They are
  git-ignored; keep it that way.
- Specs must skip gracefully (not crash) when credentials are missing, except
  where the existing pattern already throws a clear setup error.
- Never expose secrets in logs, screenshots, comments, or commit messages.

## 3. Test data rules

- Use only fake/test data.  use real customer data.
- Prefer unique values (e.g. `randomUUID()` or `pw-` / `PW ` prefixes) so tests
  do not collide.
- Do NOT let tests click final destructive buttons: Create/Update/Save/Delete/
  Export/Publish/Post/Send Invite. The suite verifies dialogs and drafts, then
  cancels. Preserve that behavior unless the user explicitly asks otherwise.
- Draft/discard tests must cancel and then confirm the form resets.

## 4. Running and verifying

- List/parse all tests without running: `npx.cmd playwright test --list --project=subaccount`
- Run a module: `npm.cmd run test:<module>` (see `package.json` scripts).
- Run headed: `npm.cmd run test:<module> -- --headed`
- The test suite talks to a live UAT site; it needs credentials and network.
  If you cannot run it, at least run `--list` to prove files parse.
- There is no linter or typecheck script. Do not invent one. `// @ts-check` is
  used per file for editor help only.

## 5. Code conventions

- Match the existing style: 2-space indent, single quotes, semicolons.
- Build URLs from a base const at the top of the file; do not scatter literals.
- Get elements by role/label/placeholder with `{ exact: true }` where the code
  already does. Avoid brittle CSS/XPath selectors.
- Keep the per-test `test.setTimeout(90_000)` and `test.use({ trace: 'off',
  video: 'off', screenshot: 'off' })` patterns for credential safety.
- One `test.describe` per module; `beforeEach` logs in and opens the page.
- Add a header "MANUAL TEST GUIDE" comment block to new spec files, matching the
  existing format:
  ```
  // ---------------------------------------------------------------------------
  // MANUAL TEST GUIDE — <Module>
  // File: <file>   |   Page: <url>
  // Run:  <command>
  //
  // What this test does (repeat these steps by hand in UAT):
  //   1. ...
  // ---------------------------------------------------------------------------
  ```
- Do not add inline comments everywhere. Only the teaching example
  (`dashboard.spec.js`) is fully annotated; other files use the header block.

## 6. Editing rules

- Read a file before editing it. Make minimal, surgical changes.
- Do not reformat or refactor unrelated code.
- Do not rename files, move directories, or change `playwright.config.js`/CI
  without explicit permission.
- Do not modify `package-lock.json` by hand.
- Keep `playwright.config.js` projects (`subaccount`, `agency`, `superadmin`)
  intact.

## 7. Git rules

- Only commit, amend, push, or open PRs when the user explicitly asks.
- Before committing: run `git status`, `git diff`, `git log --oneline -10`.
- Stage only intended files. Never stage `.env` or generated artifacts.
- Write short, clear commit messages that match the repo style.

## 8. When done

- Verify the change (at minimum `playwright test --list`, or the relevant
  `npm.cmd run test:<module>` if credentials are available).
- Report what changed and how to run/verify it. Keep the summary short.
