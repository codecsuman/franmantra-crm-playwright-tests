# FranMantra CRM Playwright Test Plan

**Draft for discussion**

Test the FranMantra CRM in [UAT](https://uat.franmantra.com/login). Start with email and password, Google sign-in, and Microsoft sign-in. Then verify that a sales user can take a test contact through the first stages of a pipeline.

## First discussion

1. What page and sub-account should a user land on after signing in?
2. Which Google and Microsoft test accounts are available? Should each account already be linked to an invited CRM user, or should first sign-in create or link the user? For Microsoft, confirm which account types or tenants UAT accepts.
3. Which UAT sub-account, pipeline, and two stages can we use to create and move test opportunities? Who can clean up the test records?

## Phase 1 Login

| Case | How to test | Expected result |
| --- | --- | --- |
| Email and password | Automate valid login, empty fields, and a rejected sign-in using a dedicated test account. | Valid login opens the agreed CRM page. Invalid input keeps the user signed out and shows a clear message. |
| Google sign-in | Automate the button and provider handoff. Run a live UAT check with the Google test account for success and cancellation. | Success opens the CRM as the expected user and sub-account. Cancellation leaves the user signed out with a way to retry. |
| Microsoft sign-in | Run the same checks independently with the approved Microsoft test account. | Success opens the CRM as the expected user and sub-account. Cancellation leaves the user signed out with a way to retry. |
| Session and logout | Refresh after login. Log out, then reopen a CRM page in the same browser. | Refresh keeps the signed-in session. After logout, the CRM asks the user to sign in again. |
| First-time or unapproved account | Add cases after we agree on invitation, account linking, tenant, and MFA rules. | The CRM applies the agreed access rules and shows the appropriate next step. |

Start the automated suite in Chromium. Keep provider MFA or consent prompts in the live checks, and keep credentials and saved browser sessions out of source control.

## Phase 2 Contacts and Pipeline

1. Create a uniquely named test contact and verify it appears in the Contacts list. [Create a Contact](https://docs.franmantra.com/docs/how-to/create-contact/)
2. Open the agreed pipeline and create a test opportunity in the starting stage. Verify it appears on the board and can be found in the Opportunity view. [Pipeline Module](https://docs.franmantra.com/docs/crm-overview/pipeline/)
3. Move the opportunity to the next stage, refresh, and verify it appears in that stage and its details agree. Use the stage names configured in UAT. [Pipeline Module](https://docs.franmantra.com/docs/crm-overview/pipeline/)
4. Clean up the records created by the run using the agreed process. Check whether contact or opportunity creation triggers messages or other workflows before running this test. [Workflow Module](https://docs.franmantra.com/docs/crm-overview/workflow/)

## Phase 3 CRM regression coverage

| Area | Candidate coverage |
| --- | --- |
| Sales and operations | Accounts and territories, contact filters and imports, lead scoring, tasks, calendar, and workflow triggers. |
| Access and settings | Staff, roles and permissions, profile, sub-account settings, tags, custom fields and values, and service connections. |
| Communication and publishing | Conversations and mailbox, templates, mail parser, social media, websites and forms, media, and Link Manager. |
| Reporting and background work | Reports, exports, agency reporting, notifications, and background job status. |
| Billing and AI | Subscription and customer billing in a sandbox, plus knowledge base, conversation AI, and voice agent checks where enabled. |

Prioritize these areas by the features enabled for the UAT role. Use test recipients and sandbox integrations for cases that send messages, publish content, or affect billing. [FranMantra CRM overview](https://docs.franmantra.com/docs/welcome/)

## First milestone

The Playwright report shows the login smoke checks and contact-to-pipeline test passing. Record the Google and Microsoft live sign-in results separately so each provider has its own result. For failures, capture the case, account role, expected result, and actual result, with a sanitized screenshot or trace where useful.

The official login and sign-in account guides were unavailable during this review. Confirm the provider behavior and actual screen labels in UAT before turning the draft cases into assertions.
