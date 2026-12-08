# franmantra-crm-playwright-tests

Playwright tests for FranMantra CRM UAT.

## Setup

Install Node.js 24 or newer, then install the project dependencies and Chromium.

```powershell
npm.cmd ci
npx.cmd playwright install chromium
```

Create a local `.env` file in the project root with your UAT test credentials.

```dotenv
FRANMANTRA_EMAIL=your-test-email
FRANMANTRA_PASSWORD=your-test-password
```

Keep credentials in the local environment file or environment variables. Git excludes environment files, authentication state, browser recordings, and generated reports.

For SuperAdmin login tests, set `FRANMANTRA_SUPERADMIN_EMAIL` and
`FRANMANTRA_SUPERADMIN_PASSWORD` with the SuperAdmin UAT test account.
For Agency login and SubAccount invitation tests, set `FRANMANTRA_AGENCY_EMAIL`
and `FRANMANTRA_AGENCY_PASSWORD` with the Agency UAT test account.

## Run tests

SubAccount tests are in `01-SubAccount/tests`. Agency and SuperAdmin projects use `02-Agency/tests` and `03-SuperAdmin/tests`.

```powershell
npm.cmd run test:sub
npm.cmd run test:sub-login
npm.cmd run test:agency-login
npm.cmd run test:admin-login
npm.cmd run test:settings-domain -- --headed
npm.cmd run report
```

See `package.json` for the other module commands. Run against a UAT workspace intended for testing. Review each test before execution because some workflows may create or modify test data.

## GitHub Actions

Configure repository Actions secrets named `FRANMANTRA_EMAIL` and `FRANMANTRA_PASSWORD` for authenticated tests. The workflow runs the SubAccount project.

The profile cancellation test currently records a UAT issue where Cancel keeps an unsaved name visible until refresh.
