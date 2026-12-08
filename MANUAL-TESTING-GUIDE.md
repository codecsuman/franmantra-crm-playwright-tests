# Manual Testing Guide — FranMantra CRM (UAT)

This file explains how to test FranMantra by hand (manually) and how that
relates to the Playwright tests in this project. Use it as a checklist when you
test the UAT site yourself.

- **Test site:** https://uat.franmantra.com
- **Login page:** https://uat.franmantra.com/login
- **Roles covered here:** Sub Account (`01-SubAccount`), Agency (`02-Agency`),
  and SuperAdmin (`03-SuperAdmin`)
- **Rule:** Only use fake / test data. Never use real customer data.

---

## 1. One-time setup

1. Install Node.js 24 or newer.
2. Install dependencies and the Chromium browser:

   ```powershell
   npm.cmd ci
   npx.cmd playwright install chromium
   ```

3. Create a file named `.env` in the project root with your UAT login:

   ```dotenv
   FRANMANTRA_URL=https://uat.franmantra.com
   FRANMANTRA_EMAIL=your-test-email
   FRANMANTRA_PASSWORD=your-test-password
   ```

   Some older spec files use the URL `https://uat.franmantra.com` directly, so
   only `FRANMANTRA_EMAIL` and `FRANMANTRA_PASSWORD` are strictly required.

   For the registered SuperAdmin checks, add the SuperAdmin UAT account under
   `FRANMANTRA_SUPERADMIN_EMAIL` and `FRANMANTRA_SUPERADMIN_PASSWORD`.
   For the registered Agency checks, use `FRANMANTRA_AGENCY_EMAIL` and
   `FRANMANTRA_AGENCY_PASSWORD`.

Do not commit `.env`. It is already ignored by Git.

---

## 2. How to run the tests

Run everything (all Sub Account specs):

```powershell
npm.cmd run test:sub
```

Run one module only (examples):

```powershell
npm.cmd run test:dashboard
npm.cmd run test:accounts
npm.cmd run test:pipeline
npm.cmd run test:settings-staff
npm.cmd run test:sub-login
npm.cmd run test:agency-login
npm.cmd run test:admin-login
```

Run a single file that has no shortcut script (login, example):

```powershell
npx.cmd playwright test 01-SubAccount/tests/login.spec.js --project=subaccount --workers=1
```

Run with the browser visible so you can watch what happens:

```powershell
npm.cmd run test:dashboard -- --headed
```

Run only tests whose title matches some text:

```powershell
npx.cmd playwright test --project=subaccount --grep "refresh"
```

Open the HTML report after a run:

```powershell
npm.cmd run report
```

---

## 3. How to read the results

- The HTML report shows each test as **passed** (green), **failed** (red), or
  **skipped** (yellow/grey).
- A **skipped** test usually means required data was missing (for example no
  second page of records, or no social posts to inspect).
- A **failed** test shows the expected vs actual result and a screenshot/trace
  when available. Compare that step with the manual steps below.
- Tests run in a fresh browser each time. Every test logs in again first.

---

## 4. What each test file checks (manual checklist)

Each section below lists the spec file, the UAT page, and what to click and
check by hand. The automated test does exactly these steps.

### SubAccount — Login — `01-SubAccount/tests/login.spec.js`

- **Page:** `/login`
- **Command:** `npm.cmd run test:sub-login -- --headed`
- **Manual checks:**
  1. Open the login page. See "Welcome to Franmantra", the email box, and the
     **Proceed**, **Login with Google**, and **Login with Microsoft Account**
     buttons. Password box is hidden until you proceed.
  2. Click **Proceed** with no email. "Email is required" appears; you stay on
     `/login`.
  3. Type a badly formatted email and click **Proceed**. "Enter a valid email
     address" appears.
  4. Check the "Click here" link goes to `/forgot-password`.
  5. With a real test account: enter email, proceed, the password box appears
     with **Sign in** and **Sign in with OTP**. Submit empty password and see
     "Password is required". Then sign in correctly and confirm you land on the
     home dashboard. Refresh and confirm you stay signed in.
  6. Follow the shared recovery, provider, and OTP checks below.

### Dashboard — `dashboard.spec.js`

- **Page:** `/` (home)
- **Command:** `npm.cmd run test:dashboard -- --headed`
- **Manual checks:**
  1. After login you see the organisation heading and your email in the Account
     menu, plus the organization switcher.
  2. The navigation has Dashboard, Accounts, Contacts, Workflow, Pipeline,
     Tasks, Calendar, Reports, each linking to the right page.
  3. KPI region shows Total leads, Winning deals, Open sales value, Win rate.
     Three insight sections: "What is happening?", "Where is the problem?",
     "Why is it happening?". Charts: "New Opportunity Status" and
     "Opportunity Source Report".
  4. In "What is happening?" switch between Donut and Bar Chart tabs.
  5. Open the date-range button, pick Yesterday, then **Cancel** — the old range
     must stay. Repeat and click **Update** — the range must change.
  6. Click **Manage cards**: dialog opens, Save changes is disabled, Close hides
     it.
  7. Click Contacts and then Dashboard in the nav — you go back and forth.
  8. Refresh the page — dashboard stays and you remain signed in.

### Accounts — `accounts.spec.js`

- **Page:** `/accounts`
- **Command:** `npm.cmd run test:accounts -- --headed`
- **Manual checks:**
  1. Accounts tab is selected. Columns: Business Name, Email, Created By,
     Created At, Status, Actions. Toolbar has Search, Add, Export, Rows per page.
  2. Search for an existing business name — only matching rows remain.
  3. Search a random unknown text — "No records found"; clear — the list returns.
  4. Click **Add**: Create Account dialog; Add Account is disabled until a
     business name is typed; email is optional. Cancel closes it.
  5. In Add Account, type an invalid email — "Invalid email format" and the
     submit button is disabled. A valid email clears the error.
  6. Fill the form, then Cancel — reopening shows empty fields (draft is
     discarded).
  7. Row menu → View: Account details with Account Information, Contact
     Information, Account Workspace; Close returns.
  8. Row menu → Edit: Business Name is locked ("Business Name cannot be edited"),
     email can change, Update Account enables only after a change. Cancel keeps
     the old email.
  9. Pagination: Next goes to page 2, First goes back to page 1 (skips if there
     is only one page).
  10. Refresh — Accounts stays open and you remain signed in.

### SubAccount — Contacts — `01-SubAccount/tests/contacts.spec.js`

- **Pages:** `/contacts` and `/contacts/import`
- **Command:** `npm.cmd run test:contacts -- --headed`
- **Manual checks:**
  1. Open Contacts. Confirm All Contacts is selected and check the columns,
     search, Filters, Sort, Add Contact, Export, View, and Rows per page.
  2. Search for an unmatched name. Confirm “No records found” and that the
     next page button is disabled. Clear the search.
  3. Open Filters. Add a blank filter, check Apply filters is disabled, and
     remove the blank filter to return to “No filters applied.”
  4. Open Sort, confirm Ascending is available, and search the fields for
     Last Name. Clear the search and close the dialog.
  5. Open View Bulk Action and Trash. Check their distinct columns, then
     return to All Contacts.
  6. Open Add Contact and check the identity guidance, lookup fields, and
     messaging switches. Enter a fake name and email, close, and reopen
     to confirm all draft fields are blank.
  7. Open the arrow beside Add Contact and choose Import Contacts. Check the
     import history. In Upload, verify Next requires a type and Opportunity
     is disabled.
  8. Select Contact, advance to step 2, and select a CSV containing one fake
     contact. Check that the preview shows one row and zero duplicates.
     Close and confirm no import history entry was added. Reopening in the
     same page keeps the draft in UAT. Refresh and reopen to confirm the
     wizard starts at step 1 and no CSV is selected at step 2.

### Workflow — `workflow.spec.js`

- **Page:** `/workflow`
- **Command:** `npm.cmd run test:workflow -- --headed`
- **Manual checks:**
  1. Tabs: All Workflows, Workflow Settings, Trash. All Workflows selected.
     Columns: Name, Status, Description, Created At, Updated At. Toolbar:
     Search, Add, Export, View, Rows per page.
  2. Search an existing name — matching rows only. Search junk — "No records
     found"; clear — list returns.
  3. View → switch List/Card, then switch back to List.
  4. Add → menu has From Scratch and Using Template.
  5. Add → From Scratch: Create Workflow form (name, description, Create).
     Fill a draft, Close, reopen — fields are empty.
  6. Add → Using Template: Workflow Templates dialog with search, filter,
     Use template; Close.
  7. Row menu → View: read-only Workflow details (Configuration & State,
     Workflow Behavior, Workflow Structure, Execution Logs, Open Editor).
  8. Row menu → Edit Workflow: current name is shown; change it then Close;
     reopen — original name is back.
  9. Row menu → Duplicate Workflow: name pre-filled as "Copy - <name>".
  10. Row menu → Delete: dialog asks you to type DELETE before Move to Trash
      enables; Cancel does nothing.
  11. Workflow Settings tab shows Pause Workflow, Add Dates, Save.
  12. Trash tab has its own columns (Name, Description, Deleted At, Actions).
  13. Row menu → Edit Stages: opens the workflow editor at
      `/workflow/editor/...`. Click Back to workflows → confirm "Leave without
      saving?" → Leave Without Saving.
  14. Refresh — Workflow stays.

### Pipeline — `pipeline.spec.js`

- **Page:** `/pipeline`
- **Command:** `npm.cmd run test:pipeline -- --headed`
- **Manual checks:**
  1. Opportunity tab selected. Pipeline selector, Search opportunities,
     Filters, Sort, Opportunity Smart Lists ("All Opportunities" pressed).
  2. Open the pipeline selector — list of pipelines; Escape closes it.
  3. Filters dialog: "No filters applied" → Add your first filter → Filters
     builder with "Combine filters with:", Select field, Apply Filter disabled.
  4. Sort dialog: fields Opportunity name, Opportunity value, Probability,
     Close date, Status, Created date, Updated date; Ascending/Descending.
  5. Click the **Pipeline** tab → pipeline list. Columns Name, Description,
     Published, Created At, Updated At. Toolbar Search, Add, Export, View,
     Rows per page.
  6. Search an existing pipeline name; search junk → "No records found"; clear.
  7. View → switch List/Card, then restore List.
  8. Add → menu From Scratch / Using Template.
  9. Add → From Scratch: Create Pipeline (name, description, Flow Direction,
     Publish Status switch, color options, Create). Add stage → "Stage name is
     required". Cancel and reopen — fields empty.
  10. Add → Using Template: Pipeline Templates library with search, filter,
      Use template; Close.
  11. Row menu → View: read-only Pipeline Settings Details (Configuration &
      Status, Access & Privacy, Edit Pipeline).
  12. Row menu → Edit: current name shown; change then Cancel; reopen shows
      original.
  13. Trash tab columns: Name, Description, Deleted At, Last Updated, Actions.
  14. Refresh — Pipeline stays.

### Tasks — `tasks.spec.js`

- **Page:** `/tasks`
- **Command:** `npm.cmd run test:tasks -- --headed`
- **Manual checks:**
  1. Tabs Tasks / Trash; Tasks selected. Columns: Title, Description, Contacts,
     Assigned to, Due date, Priority, Recurring, Status. Toolbar Search,
     Add Tasks, Export, View, Rows per page.
  2. Search an existing title; search junk → "No records found"; clear.
  3. View → switch List/Card, restore List.
  4. Add Tasks → Create Task dialog: title, description, note, contacts picker,
     Assigned to, Priority, Pick a date, recurring checkbox, Create Task. Fill a
     draft, Cancel, reopen — empty.
  5. Row menu → View: read-only Task Overview (Assigned To, Contacts, Created
     By, Schedule, Edit Task).
  6. Row menu → Edit: current title shown; edit then Cancel; reopen shows
     original.
  7. Row menu → Delete: type DELETE before Move to Trash enables; Cancel keeps
     the task.
  8. Trash tab columns: Title, Description, Deleted At, Actions.
  9. Refresh — Tasks stays.

### Calendar — `calendar.spec.js`

- **Page:** `/calendar`
- **Command:** `npm.cmd run test:calendar -- --headed`
- **Manual checks:**
  1. Month view selected. Tabs Day/Week/Month view. Month dropdown, This Month,
     Add event, Calendar options, grid with weekday headers. Sidebar tabs Users,
     Calendars, Activity.
  2. Switch Day → Week → Month views.
  3. Contextual button changes: Today (day), This Week (week), This Month
     (month). Clicking returns to current period.
  4. Sidebar: Users shows "Team members"; Calendars and Activity switch.
  5. Search people (e.g. "suman") shows matches; clear restores the list.
  6. Add event → Add Event dialog: title, description, Calendar, Contact,
     Status (Unconfirmed), Timezone, location radios (calendar default / custom),
     Meeting location, Contact preview ("No contact selected"), Add Event,
     Cancel.
  7. Fill a draft, Cancel, reopen — empty.
  8. Toggle location between default and custom.
  9. Status selector offers Confirmed and Unconfirmed.
  10. Refresh — Calendar stays.

### Reports — `reports.spec.js`

- **Page:** `/reports`
- **Command:** `npm.cmd run test:reports -- --headed`
- **Manual checks:**
  1. All Reports tab selected; Trash tab present. Columns: Title, Range,
     Frequency, Created by, Pages, Actions. Toolbar Search, Add, Export, View,
     Rows per page. Shows "Page 1 of N" and "N rows selected".
  2. Search an existing title; search junk → "No records found"; clear.
  3. Add → menu From Scratch / Using Template.
  4. Add → From Scratch: New Report form (name, Create Report disabled until a
     name is typed). Fill draft, Cancel, reopen — empty.
  5. Row menu → View/Edit/Delete menu items.
  6. Export → "Select Fields to Export" dialog (Select all fields, Current Page
     selected / All Records, Export CSV, Export Excel). Close without
     downloading.
  7. Pagination Next / First (skips if only one page).
  8. Refresh — Reports stays.

### Social — `social.spec.js`

- **Page:** `/social`
- **Command:** `npm.cmd run test:social -- --headed`
- **Manual checks:**
  1. Tabs: All Platforms, Linkedin, Facebook, Instagram, Shared Posts,
     Mapping, Dashboard. All Platforms selected. Post columns include Post
     Content, Platform, Account / Page, Status, Scheduled At, Timezone, Local
     Scheduled Time, Posted At, Deleted At, Actions.
  2. View → switch List/Card, restore List.
  3. Filter dialog: platform checkboxes (Instagram, Facebook, LinkedIn), account
     filter, Clear all, Apply. Escape closes without applying.
  4. Row actions menu: View, Edit, Publish, Delete (skips if no posts).
  5. Create Post dialog: content box, Timezone, media, platforms, Add Photos or
     Videos, Select Platforms, Post Preview, Selected Accounts (0), Save Draft,
     Post Now (0). Fill a draft, Cancel, reopen — empty.
  6. Select Platforms menu: Facebook, Instagram, Instagram Business, LinkedIn.
  7. Linkedin / Facebook / Instagram tabs show their own filters and columns.
  8. Shared Posts tab columns: Content, Media Count, Shared By, Shared Status,
     Shared On, Actions.
  9. Mapping tab: Page selector, Form selector, Create Mapping.
  10. Dashboard tab: "Social Overview", Followers by platform, Top accounts,
      Account comparison, total platforms, total followers.
  11. Refresh — Social stays.

### Settings — Business — `settings-business.spec.js`

- **Page:** `/setting?tab=business`
- **Command:** `npm.cmd run test:settings-business -- --headed`
- **Manual checks:**
  1. Tabs: Business Details, Business Appearance, Navigation Settings, Phone
     Numbers, Territory Settings. Business Details shows the profile form
     (name, email, phone, address, dropdowns Country/State/City/Timezone/etc.,
     Web Key, Link Shortener/Manager switches, brand domain section).
  2. Switch each tab; URL updates (sub-tab=appearance / navbar / phone-number /
     territory) and the panel changes.
  3. Business Appearance: logo upload/remove buttons (light/dark), favicon,
     page title, 6 color radios with one selected, Save disabled until change.
  4. Navigation Settings: docs link, Reset, Setup & Order, module drag handles,
     move up/down buttons (first up disabled, last down disabled).
  5. Phone Numbers: its own table, empty state, Rows per page 20.
  6. Territory Settings: "Territory routing" switch off by default, Save
     disabled, "Territory routing is turned off".
  7. Connect Brand Domain → Custom Domain dialog; Continue; Close without change.
  8. Refresh — settings stay and business name is unchanged.

### Settings — Roles — `settings-roles.spec.js`

- **Page:** `/setting?tab=roles`
- **Command:** `npm.cmd run test:settings-roles -- --headed`
- **Manual checks:**
  1. Heading Roles, Add button, table columns Name, Type, Created on,
     Updated on, Actions. Toolbar Search roles, Add, Export, View, Rows per
     page. "Total" and "0 of N rows selected".
  2. Search an existing role; search junk → "No records found"; clear restores.
  3. View menu: List/Card, column checkboxes, Search fields.
  4. Row menu: View/Edit/Delete; the last (default) role's menu is disabled.
  5. Row menu → View: read-only Roles dialog (Role Information, Permission
     Management, module buttons).
  6. Row menu → Edit: Update Role with current values; change name then Close;
     original still in the table.
  7. Add → Create Role: name, Access Type (Sub Account), permission checkboxes
     (one per module), draft discarded on Close.
  8. Export → Select Fields to Export dialog; Close without downloading.
  9. Refresh — Roles stays.

### Settings — Staff — `settings-staff.spec.js`

- **Page:** `/setting?tab=users`
- **Command:** `npm.cmd run test:settings-staff -- --headed`
- **Manual checks:**
  1. All Staff tab selected. Columns: Staff Name, Email, Contact, Company,
     Timezone, Status. Each row has a status switch (first is checked). Toolbar
     Search, Add, Export, View, Rows per page.
  2. Search a staff name; search junk → "No records found"; clear restores.
  3. View menu: List/Card, column checkboxes (some unchecked like Address,
     Image, Last Login), Search fields.
  4. Row menu: View enabled; Edit, Assigned Contacts, Assigned Tasks disabled
     (aria-disabled); Delete enabled.
  5. Row menu → View: Staff Details (Personal Information, Address Information,
     Role & Access, Business Information, Permissions, Activity; Permission
     Overview expandable; Edit User; Last Login, Member Since).
  6. Add → Staff Invitation form: recipient name, email, Scope (All), Role
     (Select a user role), Send Invite. Fill a draft, Cancel, reopen — empty.
  7. Invitations tab: its own columns (Recipient Name, Email, Invitation Status,
     Created At, Expired At), no Add button.
  8. Invitation row menu → View: read-only Invitation dialog; Edit disabled.
  9. Export → Select Fields to Export dialog; Close without downloading.
  10. View → Edit User → opens `/account/create?...edit=...`; Close returns to
      All Staff.
  11. Refresh — Staff stays.

### Settings — Profile — `settings-profile.spec.js`

- **Page:** `/setting?tab=profile`
- **Command:** `npm.cmd run test:settings-profile -- --headed`
- **Manual checks:**
  1. Profile tab selected. Read-only fields: firstName, lastName, email,
     contact, street, street2, zip. Edit Profile button; "Use on all outgoing
     messages" checkbox disabled.
  2. Edit Profile: name/contact/address editable, login email stays disabled,
     Save and Password buttons appear. Cancel returns to read-only.
  3. Change first name then Cancel — saved name is restored immediately and
     still correct after refresh.
  4. Account Security tab: Sign-in accounts, Two-factor authentication, and the
     two official guide links.
  5. Availability tab: Weekly Available Hours with 7 day checkboxes, Task
     Notification Settings switch, Save changes.
  6. Connections tab: Calendars / Video Conferencing sub-tabs switch.

### Settings — Calendar — `settings-calendar.spec.js`

- **Page:** `/setting?tab=calendar`
- **Command:** `npm.cmd run test:settings-calendar -- --headed`
- **Manual checks:**
  1. Heading Calendar, Create Calendar enabled. Table columns: Name, Duration,
     Color, Description, Status, Created At, Actions. Search, Export, Rows per
     page.
  2. Create Calendar → type chooser: Personal Booking, Round Robin, Event
     Booking. Close.
  3. Open each type: name (eg. call with john), custom URL (eg. call-john), 7
     day checkboxes, Members field per type. Cancel.
  4. Personal Booking with empty fields → Create shows required errors (Calendar
     name, Member, Custom URL, At least one day).
  5. Fill a booking draft, Cancel, reopen — empty.
  6. Refresh — Calendar settings stay.

### Settings — Domain — `settings-domain.spec.js`

- **Page:** `/setting?tab=domain`
- **Command:** `npm.cmd run test:settings-domain -- --headed`
- **Manual checks:**
  1. Heading Domains. Columns: Root Domain, Hosts, Domain Type, Target Website,
     Provisioning, Verified At, Actions. Search, Connect a Domain, Export, Rows
     per page.
  2. Search junk domain → "No records found" with Next disabled; clear.
  3. Connect a Domain → Custom Domain dialog. Website Domain needs a target
     website (Continue disabled until chosen). Brand Domain hides the target
     website and enables Continue.
  4. Brand Domain + Continue → "Enter Host" step with `example.com` field and
     Request Domain; Back returns to Choose Domain Type.
  5. Close an unsaved host and reopen — the wizard starts again at domain
     selection with an empty host.
  6. Refresh — Domains stays.

### Settings — Mail Parser — `settings-mail-parser.spec.js`

- **Page:** `/setting?tab=parser`
- **Command:** `npm.cmd run test:settings-mail-parser -- --headed`
- **Manual checks:**
  1. Heading Mail Parser. Columns: Name, Identifier, Priority, Source, Status,
     Created At, Actions. Search, Create Parser, Export, Rows per page.
  2. Search junk → "No records found" with Next disabled; clear.
  3. Create Parser → builder at `/parser/builder` ("Create New Parser"): name,
     identifier, priority, Published switch, Parser Notifications switch,
     Parsed Fields. Back to Mail Parser returns to the list.
  4. Create Parse with empty name/identifier → "Parser name is required" and
     "Identifier is required".
  5. Switch "Enter a custom source" / "Choose from Sources".
  6. Edit sample email content, Save Content, reopen Edit — content is kept.
     Cancel restores the previous content.
  7. Refresh — Mail Parser stays.

### Settings — AI Agents — `settings-ai-agents.spec.js`

- **Page:** `/setting?tab=ai-agents`
- **Command:** `npm.cmd run test:settings-ai-agents -- --headed`
- **Manual checks:**
  1. Tabs Conversation AI, Voice AI Agent, Knowledge Base. Each has its own list
     columns, Search, a create button (Create Conversation AI / Create a Voice
     Agent / Create Knowledge Base), Export, Rows per page.
  2. Search junk in each tab → "No records found"; Next disabled; clear.
  3. Create Conversation AI → Conversation Agent Configuration (Bot Settings
     active; Bot Goals / Bot Training disabled until a name is entered).
     Enter a name, Cancel returns to the list without saving.
  4. Voice AI Agent → Create a Voice Agent: tabs Behavior, Voice, Knowledge,
     Routing & Handoff, Business Hours, Post-call, Analytics; Agent Identity;
     LLM Model. Enter a name, Cancel.
  5. Knowledge Base → Create Knowledge Base dialog; fill name, Close; reopen —
     empty.
  6. Refresh — AI settings stay.

### Settings — Connections — `settings-connections.spec.js`

- **Page:** `/setting?tab=services`
- **Command:** `npm.cmd run test:settings-connections -- --headed`
- **Manual checks:**
  1. Heading App Connections. Business / Personal switch changes the helper
     text. "Need reauthorization" shown. New Connection enabled.
  2. Business providers: Twilio, Custom Smtp, Facebook, Instagram, Mailgun,
     WhatsApp. Personal providers: Gmail (Two Way sync), Google Calendar, Google
     Tasks, Outlook Calendar, Google Meet, Outlook Email.
  3. New Connection → Twilio: account SID, auth token, required Connection Name
     (error until typed), Save Connection disabled.
  4. Custom Smtp: name, server, username, email, password, port 587, Save
     disabled; Back returns to the provider chooser.
  5. Close an unsaved connection and reopen — name is empty.
  6. Refresh — App Connections stays.

### Settings — Billing — `settings-billing.spec.js`

- **Page:** `/setting?tab=billing`
- **Command:** `npm.cmd run test:settings-billing -- --headed`
- **Manual checks:**
  1. Open Billing and confirm Overview shows Payment Sources and New Card.
  2. Open New Card, close the dialog, and confirm Payment Sources is visible.
  3. Open Transactions and check Product, Type, Category, Amount, Units,
     Description, Created At, and Actions. Check Search, All Types,
     All Categories, Export, and View.
  4. Search for an unmatched transaction and confirm “No records found.”
     Clear the search.
  5. Select Credit in the type filter, switch back to All Types, and return
     to Overview.

### Settings — Pipeline — `settings-pipeline.spec.js`

- **Page:** `/setting?tab=pipeline`
- **Command:** `npm.cmd run test:settings-pipeline -- --headed`
- **Manual checks:**
  1. Open Settings > Pipeline. Check Name, Description, Published,
     Created At, Updated At, and Actions, plus Search, Add, Export, and View.
  2. Search for an unmatched pipeline and confirm “No records found.”
     Clear the search.
  3. Open Add > Using Template. Check the template search field and close
     the library.
  4. Open Add > From Scratch, enter a draft name, and cancel. Reopen
     From Scratch and confirm the name is empty.

### Settings — Template — `settings-template.spec.js`

- **Page:** `/setting?tab=template`
- **Command:** `npm.cmd run test:settings-template -- --headed`
- **Manual checks:**
  1. Open Settings > Template. Check Name, Type, Status, Created At,
     Updated At, and Actions, plus Search, Add, Export, and View.
  2. Search for an unmatched template and confirm “No records found.”
     Clear the search.
  3. Open Add, check for Email and Sms, and dismiss the menu.
  4. Open Add > Sms, enter a draft name and content, and cancel. Reopen
     the form and check both fields. UAT currently retains the canceled draft
     on reopen. Refresh and reopen the form to confirm both fields are empty.

### Settings — Sources — `settings-sources.spec.js`

- **Page:** `/setting?tab=sources`
- **Command:** `npm.cmd run test:settings-sources -- --headed`
- **Manual checks:**
  1. Open Settings > Sources. Check Name, Status, Created At, Updated At,
     and Actions, plus Search sources, Add, View, and Rows per page.
  2. Search for an unmatched source. Confirm “No records found” and that
     the next page button is disabled. Clear the search.
  3. Open View. Check the visibility checkboxes and reorder controls for
     Status, Created At, and Updated At, then dismiss the controls.
  4. Open Add. Confirm the form's Add button starts disabled and becomes
     enabled after entering a name. Cancel and reopen to confirm the name
     is empty and the button is disabled again.

### Settings — Tags — `settings-tags.spec.js`

- **Page:** `/setting?tab=tags`
- **Command:** `npm.cmd run test:settings-tags -- --headed`
- **Manual checks:**
  1. Check Name, Color, Description, Created At, Updated At, and Actions.
     Check Search, Add, Export, View, and Rows per page.
  2. Search for an unmatched tag. Confirm “No records found” and that the
     next page button is disabled. Clear the search.
  3. Open Add and check the Color control. Enter a draft name and description,
     cancel, and reopen the form to confirm both fields are empty.

### Settings — Schedule — `settings-schedule.spec.js`

- **Page:** `/setting?tab=schedule`
- **Command:** `npm.cmd run test:settings-schedule -- --headed`
- **Manual checks:**
  1. Confirm Emails opens first and SMS, WhatsApp, and Social Posts are
     available. Switch to Social Posts and return to Emails.
  2. Check Subject, Recipient, Status, Scheduled At, and Actions in Emails.
  3. In SMS, check Message, Sender Phone Number, Receiver Phone Number,
     Status, Scheduled At, and Actions.
  4. In WhatsApp, check Message, WhatsApp Number, Receiver Phone Number,
     Status, Scheduled For, and Actions. Check Search, View, and Rows per page
     in each of the three messaging tabs.
  5. Search Emails for an unmatched record. Check the empty state and disabled
     next page button, then clear the search.

### Settings — Lead Scoring — `settings-lead-scoring.spec.js`

- **Page:** `/setting?tab=leadScoring`
- **Command:** `npm.cmd run test:settings-lead-scoring -- --headed`
- **Manual checks:**
  1. Check the Enable lead scoring switch, Reset, the disabled Save button,
     and the category weights in How scoring works.
  2. Expand a default rule. Check that Points and Cap are editable, then
     collapse the rule and confirm both fields close.
  3. Find Add Rule under Custom Rules and check that Inactivity Penalties
     has an editable numeric input.

### Settings — Landing Page Builder — `settings-landing-page-builder.spec.js`

- **Page:** `/setting?tab=landingPageBuilder`
- **Command:** `npm.cmd run test:settings-landing-page-builder -- --headed`
- **Manual checks:**
  1. In Landing Page Builder and Form Builder, check Name, Description,
     Created At, Updated At, Actions, Search, Add, Export, and View.
  2. Search Landing Page Builder for an unmatched page. Check the empty state
     and disabled next page button, then clear the search.
  3. In Form Submissions, check Total Forms, Total Submissions,
     Avg Submissions/Form, and Your Forms search. Return to Landing Page Builder.

### Settings — Link Manager — `settings-link-manager.spec.js`

- **Page:** `/setting?tab=linkmanager`
- **Command:** `npm.cmd run test:settings-link-manager -- --headed`
- **Manual checks:**
  1. Check Link Reference, Short Link, Original URL, Clicks, Created At, and
     Actions, plus Search, Add, Export, and View.
  2. Search for an unmatched link. Check “No Links found” and the disabled next page
     button, then clear the search.
  3. Open Add. Confirm Generate Short Link stays disabled until a URL and a
     reference are entered, and disables again if the URL is cleared. Refill
     the URL, close the dialog, and reopen to confirm both fields are empty.

### Settings — Update — `settings-update.spec.js`

- **Page:** `/setting?tab=updateApplication`
- **Command:** `npm.cmd run test:settings-update -- --headed`
- **Manual checks:**
  1. Check that Changelog shows release entries, All, Major, Minor, Patch,
     Bug Fixes, and Search updates.
  2. Select Major and confirm patch releases disappear. Return to All and
     confirm they reappear.
  3. Search for an unmatched release. Confirm “No Changelog Entries” and
     clear the search to restore the releases.
  4. Collapse the latest release and reopen it to confirm its details return.

### SuperAdmin — Login — `03-SuperAdmin/tests/login.spec.js`

- **Page:** `/login`
- **Command:** `npm.cmd run test:admin-login -- --headed`
- **Manual checks:**
  1. Check the email field, Proceed, the password recovery link, and the
     Google and Microsoft sign-in buttons.
  2. Try an empty email and an invalid email format. Check their validation
     messages and confirm the password field remains hidden.
  3. Proceed with the SuperAdmin test email. Confirm the password field is
     masked, Sign in with OTP is available, and an empty password shows a
     validation message.
  4. Sign in with the SuperAdmin test account. Confirm Agencies is visible
     and the account panel shows Super Admin. Refresh and repeat both checks.
  5. Follow the shared recovery, provider, and OTP checks below.

### SuperAdmin — Agencies — `03-SuperAdmin/tests/agencies.spec.js`

- **Page:** `/business`
- **Command:** `npm.cmd run test:admin-agencies -- --headed`
- **Manual checks:**
  1. Sign in as SuperAdmin and open Agencies > Agencies. Check Name,
     Address, Timezone, Created, Updated, Status, and Actions, plus Search,
     Add, Export, View, and Rows per page.
  2. Search for an unmatched agency. Confirm “No records found” and that
     the next page button is disabled. Clear the search.
  3. Open View. Check List, Card, the column controls, and the field search.
     Dismiss the menu.
  4. Open Invitation and check Recipient Name, Email, Invitation Status,
     Created At, Expired At, search, and pagination. Return to Agencies.

### SuperAdmin — Reporting — `03-SuperAdmin/tests/reporting.spec.js`

- **Page:** `/reporting`
- **Command:** `npm.cmd run test:admin-reporting -- --headed`
- **Manual checks:**
  1. Sign in as SuperAdmin and open Reporting > Agency Reports. Check the
     Title, Date From, Date To, Modules, Status, Requested By, Created, and
     Actions columns, plus Search, Add, Export, View, and Rows per page.
  2. Open Add. Check the optional report title, the module choices, the
     From/To dates, Apply to All Subaccounts, Email Notification, and Email
     Recipients. Cancel without generating the report.
  3. Reopen Add and confirm the draft title reset. Close the form again.
  4. Open a report's row Actions menu and check the View entry. This check is
     skipped when the list has no generated reports.

### SuperAdmin — Pipeline — `03-SuperAdmin/tests/pipeline.spec.js`

- **Page:** `/pipeline`
- **Command:** `npm.cmd run test:admin-pipeline -- --headed`
- **Manual checks:**
  1. On the Opportunity tab check the pipeline selector, opportunity search,
     Filters, Sort, Smart Lists, and the selected All Opportunities list.
  2. Open the pipeline selector; confirm the pipeline options and close it.
  3. Open Filters, add the first filter row, check the combine and field
     controls, and close without applying.
  4. Open Sort, check the sortable fields and the Direction section, close.
  5. Switch to the Pipeline list and check Name, Description, Published,
     Created At, Updated At, plus Search, Add, Export, View, and pagination.
  6. Search an unmatched value to see "No records found", then clear it.
  7. Switch between List and Card in View, restoring List.
  8. Add opens Create Pipeline. Check the name, description, Flow Direction,
     Publish Status, colors, and Add stage validation. Cancel and reopen to
     confirm the draft resets.
  9. Open the Trash tab and check its columns. Refresh to confirm the
     Opportunity tab and session remain.

### SuperAdmin — Workflow — `03-SuperAdmin/tests/workflow.spec.js`

- **Page:** `/workflow`
- **Command:** `npm.cmd run test:admin-workflow -- --headed`
- **Manual checks:**
  1. Check the All Workflows, Workflow Settings, and Trash tabs, the list
     columns Name, Status, Description, Created At, Updated At, and the
     Search, Add, Export, View, and pagination controls.
  2. Search an existing workflow by name; search an unmatched value to see
     "No records found", then clear it.
  3. Switch List and Card in View, restoring List.
  4. Add opens Create Workflow directly. Check the name and description fields,
     fill a draft, then Close and reopen to confirm it resets. Cancel only.
  5. Open a row View details dialog and check its sections. Close it.
  6. Edit Workflow shows the current name; changing it and closing discards
     the edit.
  7. Duplicate Workflow suggests "Copy - <name>". Delete requires typing
     DELETE before Move to Trash is enabled; cancel instead.
  8. Workflow Settings shows Pause Workflow with Add Dates and Save.
  9. Trash has Name, Description, Deleted At, and Actions columns.
  10. Edit Stages opens the editor. Make a builder change (Auto Layout), then
      Back to workflows asks "Leave without saving?" - leave without saving.
  11. Refresh keeps Workflow open and the session signed in.

### SuperAdmin — Stripe Webhooks — `03-SuperAdmin/tests/stripe-webhooks.spec.js`

- **Page:** `/setting?tab=stripeWebhooks`
- **Command:** `npm.cmd run test:admin-stripe-webhooks -- --headed`
- **Manual checks:**
  1. Sign in as SuperAdmin and open Settings > Stripe Webhooks. Check the
     heading, the description, the Preview setup button, and the Settings
     sidebar modules (Plans, Permission, Update, Templates, Logs, Operations,
     Market Place).
  2. Confirm Platform, Connect, and Update webhook only appear after you open
     Preview setup.
  3. Move to Plans and back to Stripe Webhooks from the sidebar.
  4. Open Preview setup and check the test/live mode, the Platform and Connect
     endpoint URLs and IDs, the Signing secret shown as "Stored securely", the
     last verified delivery, and Update webhook. Do not click Update webhook.
  5. Refresh and confirm the Stripe Webhooks tab stays open, Preview setup is
     available again, and the setup details are collapsed.

### SuperAdmin — Plans — `03-SuperAdmin/tests/plans.spec.js`

- **Page:** `/setting?tab=plans`
- **Command:** `npm.cmd run test:admin-plans -- --headed`
- **Manual checks:**
  1. Sign in as SuperAdmin and open Settings > Plans. Check the Plan Name,
     Amount, Created, Updated, and Actions columns, the Search, Add, Export,
     View, and Rows per page controls, the total, and pagination.
  2. Search an existing plan by name; search an unmatched value to see
     "No records found", then clear the search.
  3. Open View and check the List/Card layout options and the column list.
     Switch to Card and back to List.
  4. Add opens Create Platform Plan. Check the plan name and amount defaults,
     the interval, Have Trial?, Capacity & modules, capacity mode, included
     accounts, media storage, and the module list. Change the amount and watch
     the Plan preview update, then submit with an empty name to see "Plan name
     is required". Close and reopen to confirm the draft resets.
  5. Open a plan's row View details and check Plan Details and Features &
     Limits. Close it.
  6. Edit Plan shows the current name and amount, Apply to existing
     subscribers, and Update Plan. Change the name, close, and reopen to
     confirm the original values return. Do not click Update Plan.
  7. Delete Plan requires typing DELETE before Delete is enabled. Cancel
     instead and confirm the plan is still listed.
  8. Refresh keeps Plans open and the session signed in.

### Agency — Login — `02-Agency/tests/login.spec.js`

- **Page:** `/login`
- **Command:** `npm.cmd run test:agency-login -- --headed`
- **Manual checks:**
  1. Confirm empty and malformed emails show validation and keep the password
     step hidden.
  2. Proceed with the registered Agency email. Check the masked password field
     and the error for an empty password.
  3. Sign in with the Agency test account. Check Agency dashboard and the
     Sub Accounts navigation before and after a refresh.
  4. Follow the shared recovery, provider, and OTP checks below.

### Shared recovery, provider authorization, and OTP

1. From Login, open **Click here** for password recovery. Submit a blank
   address and a malformed address, check the validation message, then
   use the return link to go back to Login. A separate automated check
   enters a valid test address, verifies the reset request, and intercepts
   it before delivery.
2. Open Google and Microsoft individually. Confirm each hands off to its
   authorization endpoint. The automated checks stop at that handoff.
3. Proceed with the registered test email, choose **Sign in with OTP**,
   check the code field and disabled resend countdown, and switch back to
   **Sign in with password**. The automated test intercepts code delivery.

### SubAccount — Change Password — `01-SubAccount/tests/change-password.spec.js`

- **Page:** `/setting?tab=profile`
- **Command:** `npm.cmd run test:sub-change-password -- --headed`
- **Manual checks:**
  1. Open Profile > Edit Profile > Password. Check the three masked fields
     and the Change and Cancel buttons.
  2. Fill the fields with fake data and cancel. Reopen and check whether the
     draft cleared, then refresh and reopen the dialog to check that the
     fields are blank. UAT currently retains the draft until refresh, so the
     immediate reset check is marked as an expected failure.
- The inspected SuperAdmin account menu has Logout and exposes no Change
  Password entry. SuperAdmin recovery is covered from the shared login page.

### Invitation-based signup

- **Agency signup:** Run `npm.cmd run test:agency-signup -- --headed`. As
  SuperAdmin, open Agencies > Create Agencies. Check recipient name, email,
  plan, and modules. Enter a fake recipient, confirm Send Invite stays
  disabled without a plan, and close and reopen to check that the draft resets.
- **SubAccount signup:** Run `npm.cmd run test:sub-signup -- --headed`. As
  Agency, open Sub Accounts > Create Sub Accounts. Check recipient name,
  email, and the default **Not billed** choice. Enter a fake recipient,
  close the dialog, and reopen to confirm the draft resets.
- These tests cover the invitation forms up to the point of sending.
  The shared login page has no public registration entry, and the
  SuperAdmin signup route has yet to be identified.

### Example — `example.spec.js`

- **Page:** https://playwright.dev (not FranMantra)
- **Command:** `npx.cmd playwright test 01-SubAccount/tests/example.spec.js --project=subaccount --workers=1`
- This is Playwright's default sample test. It is not part of FranMantra. You
  can ignore it or delete it from `package.json` runs.

---

## 5. Safe vs data-changing tests

- **Read-only (safe):** login (except real sign-in), dashboard, list columns,
  search, filters, view dialogs, export dialog open/close, refresh checks,
  tab switches.
- **Creates nothing (safe):** every "discard draft on cancel" test — the test
  fills a form and clicks Cancel/Close without saving.
- **May change data:** nothing in the current suite clicks a final
  Create/Update/Save/Delete/Export button. Still review each test before running
  against UAT, and use a dedicated test workspace.

---

## 6. Tips for manual testing

- Always log in with the test account from `.env`, not a personal account.
- Use `--headed` to watch the browser; use `--debug` to step through slowly.
- To test one scenario manually, find the matching test title in the spec file
  and follow its steps top to bottom.
- When you find a bug, note the page, the step, what you expected, and what you
  actually saw.
- Known UAT issue already recorded: in Profile, **Cancel** keeps an unsaved name
  visible until you refresh.
