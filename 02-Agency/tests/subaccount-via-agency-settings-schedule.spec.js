// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-schedule.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Schedule
// File: settings-schedule.spec.js   |   Page: /setting?tab=schedule
// Run:  npm.cmd run test:settings-schedule -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check that Emails opens first and all four channel tabs are available.
//   2. Check the different table columns for Emails, SMS, and WhatsApp.
//   3. Search for an unmatched email and check the empty state.
//   4. Switch to Social Posts and back to Emails.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build a unique search string
import { openSettingsPage } from '../test-support/switch-organization'; // Shared login + settings navigation helper

const channelColumns = [ // Columns each channel table should show
  { channel: 'Emails', columns: ['Subject', 'Recipient', 'Status', 'Scheduled At', 'Actions'] }, // Emails columns
  { channel: 'SMS', columns: ['Message', 'Sender Phone Number', 'Receiver Phone Number', 'Status', 'Scheduled At', 'Actions'] }, // SMS columns
  { channel: 'WhatsApp', columns: ['Message', 'WhatsApp Number', 'Receiver Phone Number', 'Status', 'Scheduled For', 'Actions'] }, // WhatsApp columns
];

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Schedule Settings', () => { // Group all Schedule checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Schedule
    await openSettingsPage(page, 'schedule', 'Schedule'); // Log in and open the tab via the helper
    await expect(page.getByRole('tab', { name: 'Emails', exact: true, selected: true })) // Find the selected Emails tab...
      .toBeVisible({ timeout: 20_000 }); // ...and confirm it is visible
  });

  test('lists the available channels and lets users switch to Social Posts', async ({ page }) => { // Test: channel tabs
    const tabs = page.getByRole('main').getByRole('tablist'); // The channel tab list
    for (const name of ['Emails', 'SMS', 'WhatsApp', 'Social Posts']) { // Channel tab names
      await expect(tabs.getByRole('tab', { name, exact: true })).toBeVisible(); // Each tab visible
    }
    await tabs.getByRole('tab', { name: 'Social Posts', exact: true }).click(); // Open Social Posts
    await expect(tabs.getByRole('tab', { name: 'Social Posts', exact: true, selected: true })).toBeVisible(); // Social Posts is selected
    await tabs.getByRole('tab', { name: 'Emails', exact: true }).click(); // Return to Emails
    await expect(page.getByRole('tabpanel', { name: 'Emails', exact: true }).getByRole('table')).toBeVisible(); // Emails table visible
  });

  for (const { channel, columns } of channelColumns) { // For each channel...
    test(`shows the ${channel} table and controls`, async ({ page }) => { // Test: table + controls per channel
      await page.getByRole('tab', { name: channel, exact: true }).click(); // Open this channel tab
      const panel = page.getByRole('tabpanel', { name: channel, exact: true }); // Its panel
      for (const name of columns) { // For each expected column
        await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Column visible
      }
      await expect(panel.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable(); // Search editable
      await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
      await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
    });
  }

  test('shows an empty state for an unmatched scheduled email search', async ({ page }) => { // Test: empty email search
    const emails = page.getByRole('tabpanel', { name: 'Emails', exact: true }); // The Emails panel
    const search = emails.getByRole('textbox', { name: 'Search records...', exact: true }); // Search box
    await search.fill(`pw-${randomUUID()}`); // Search for a unique value
    await expect(emails.getByRole('heading', { name: 'No records found', exact: true })) // Expect the empty state...
      .toBeVisible({ timeout: 20_000 }); // ...within 20 seconds
    await expect(emails.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled(); // No next page
    await search.clear(); // Clear the search
    await expect(search).toHaveValue(''); // Search box is empty
  });
});
