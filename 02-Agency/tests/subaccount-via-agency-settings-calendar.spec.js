// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-calendar.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Calendar
// File: settings-calendar.spec.js   |   Page: /setting?tab=calendar
// Run:  npm.cmd run test:settings-calendar -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Calendar settings table columns: Name, Duration, Color, Description,
//      Status, Created At, Actions; search + Rows per page.
//   2. Create Calendar opens a type chooser (Personal Booking, Round Robin,
//      Event Booking) and closes without saving.
//   3. Each booking type opens its scheduling fields; Members differ by type.
//   4. Personal Booking shows required-field errors when submitted empty.
//   5. Unsaved booking fields reset after Cancel + reopen.
//   6. Refresh keeps Calendar settings open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const calendarUrl = 'https://uat.franmantra.com/setting?tab=calendar'; // Calendar settings page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 10_000 }); // Disable recording; 10s per action

test.describe('FranMantra Calendar Settings', () => { // Group all Calendar settings checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Calendar settings
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
    await page.locator('a[href="/setting?tab=calendar"]').click(); // 7) Click the Calendar settings link
    await expect(page).toHaveURL(calendarUrl); // 8) Confirm the URL
    await expect(page.getByRole('heading', { name: 'Calendar', exact: true })).toBeVisible({ timeout: 20_000 }); // 9) Calendar heading visible
    await expect(page.getByRole('button', { name: 'Create Calendar', exact: true })).toBeEnabled(); // 10) Create Calendar enabled
  });

  test('shows the calendar table and list controls', async ({ page }) => { // Test: table + list controls
    await expect(page.getByPlaceholder('Search records...')).toBeEditable(); // Search box editable
    for (const name of ['Name', 'Duration', 'Color', 'Description', 'Status', 'Created At', 'Actions']) { // Expected columns
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export button visible
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
  });

  test('opens the calendar type chooser and closes it', async ({ page }) => { // Test: type chooser
    await page.getByRole('button', { name: 'Create Calendar', exact: true }).click(); // Open Create Calendar
    const dialog = page.getByRole('dialog', { name: 'Create Calendar', exact: true }); // The dialog
    for (const name of ['Personal Booking', 'Round Robin', 'Event Booking']) { // Calendar types
      await expect(dialog.getByText(name, { exact: true })).toBeVisible(); // Each type visible
    }
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without choosing
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  for (const type of ['Personal Booking', 'Round Robin', 'Event Booking']) { // Repeat the checks for each booking type
    test(`opens ${type} with its scheduling fields`, async ({ page }) => { // Test: scheduling fields per type
      await page.getByRole('button', { name: 'Create Calendar', exact: true }).click(); // Open Create Calendar
      const dialog = page.getByRole('dialog', { name: 'Create Calendar', exact: true }); // The dialog
      await dialog.getByText(type, { exact: true }).click(); // Choose this booking type
      await expect(dialog.getByPlaceholder('eg. call with john', { exact: true })).toBeEditable(); // Name field editable
      await expect(dialog.getByPlaceholder('eg. call-john', { exact: true })).toBeEditable(); // Custom URL slug editable
      await expect(dialog.getByRole('checkbox')).toHaveCount(7); // Seven weekday checkboxes
      await expect(dialog.getByRole('checkbox', { name: 'Monday', exact: true })).not.toBeChecked(); // Monday unchecked
      if (type === 'Personal Booking') { // Personal Booking has a Members dropdown
        await expect(dialog.getByRole('combobox', { name: 'Members *', exact: true })).toBeVisible(); // Members dropdown visible
      } else if (type === 'Round Robin') { // Round Robin has a Members button
        await expect(dialog.getByRole('button', { name: 'Members *', exact: true })).toBeVisible(); // Members button visible
      } else { // Event Booking has no Members control
        await expect(dialog.getByText('Members *', { exact: true })).toHaveCount(0); // Members label absent
      }
      await dialog.getByRole('checkbox', { name: 'Monday', exact: true }).locator('..').click(); // Click Monday's wrapper to toggle
      await expect(dialog.getByRole('checkbox', { name: 'Monday', exact: true })).toBeChecked(); // Monday now checked
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
      await expect(dialog).toBeHidden(); // Dialog hidden
    });
  }

  test('validates required personal booking fields', async ({ page }) => { // Test: required-field errors
    await page.getByRole('button', { name: 'Create Calendar', exact: true }).click(); // Open Create Calendar
    const dialog = page.getByRole('dialog', { name: 'Create Calendar', exact: true }); // The dialog
    await dialog.getByText('Personal Booking', { exact: true }).click(); // Choose Personal Booking
    await dialog.getByRole('button', { name: 'Create', exact: true }).click(); // Submit empty form
    for (const message of ['Calendar name is required', 'Member is required', 'Custom URL is required', 'At least one day is required']) { // Expected errors
      await expect(dialog.getByText(message, { exact: true })).toBeVisible(); // Each error visible
    }
    await expect(dialog).toBeVisible(); // Dialog stays open
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel
  });

  test('discards unsaved booking fields when cancelled', async ({ page }) => { // Test: discard booking draft
    await page.getByRole('button', { name: 'Create Calendar', exact: true }).click(); // Open Create Calendar
    const dialog = page.getByRole('dialog', { name: 'Create Calendar', exact: true }); // The dialog
    await dialog.getByText('Event Booking', { exact: true }).click(); // Choose Event Booking
    await dialog.getByPlaceholder('eg. call with john', { exact: true }).fill('PW cancelled booking'); // Type a draft name
    await dialog.getByPlaceholder('eg. call-john', { exact: true }).fill('pw-cancelled-booking'); // Type a draft slug
    await dialog.getByRole('checkbox', { name: 'Tuesday', exact: true }).locator('..').click(); // Check Tuesday
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await page.getByRole('button', { name: 'Create Calendar', exact: true }).click(); // Reopen Create Calendar
    await dialog.getByText('Event Booking', { exact: true }).click(); // Choose Event Booking again
    await expect(dialog.getByPlaceholder('eg. call with john', { exact: true })).toHaveValue(''); // Draft name discarded
    await expect(dialog.getByPlaceholder('eg. call-john', { exact: true })).toHaveValue(''); // Draft slug discarded
    await expect(dialog.getByRole('checkbox', { name: 'Tuesday', exact: true })).not.toBeChecked(); // Tuesday unchecked again
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close the dialog
  });

  test('keeps calendar settings accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(calendarUrl); // Still on the calendar URL
    await expect(page.getByRole('heading', { name: 'Calendar', exact: true })).toBeVisible({ timeout: 20_000 }); // Heading visible
    await expect(page.getByRole('button', { name: 'Create Calendar', exact: true })).toBeEnabled(); // Create Calendar enabled
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
