// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/calendar.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Calendar
// File: calendar.spec.js   |   Page: /calendar
// Run:  npm.cmd run test:calendar -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Month view: Day/Week/Month tabs, month dropdown, This Month, Add event,
//      weekday grid; sidebar Users/Calendars/Activity.
//   2. Switch views and the contextual Today/This Week/This Month button.
//   3. Search team members; clear restores the list.
//   4. Add event -> Add Event dialog fields; draft discarded on Cancel; toggle
//      location default/custom; status Confirmed/Unconfirmed.
//   5. Refresh keeps Calendar open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const loginUrl = 'https://uat.franmantra.com/login'; // Login page URL
const homeUrl = 'https://uat.franmantra.com/'; // Home page URL
const calendarUrl = `${homeUrl}calendar`; // Calendar page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

const monthName = new Date().toLocaleString('en-US', { month: 'long' }); // Current month name, e.g. "December"

// Calendar traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

function monthCombo(page) { // Helper: the month dropdown that shows the current month
  return page.getByRole('combobox').filter({ hasText: monthName }); // Combobox whose text contains the month name
}

function addEventDialog(page) { // Helper: the Add Event dialog
  return page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Add Event', exact: true }) }); // Dialog that contains the Add Event heading
}

test.describe('FranMantra Calendar', () => { // Group all Calendar checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Calendar
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 }); // 6) Land on home
    await page.getByRole('link', { name: 'Calendar', exact: true }).first().click(); // 7) Open Calendar
    await expect(page).toHaveURL(calendarUrl); // 8) Confirm the URL
    await expect(page.getByRole('tab', { name: 'Month view', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 }); // 9) Month view selected
    await expect(page.getByRole('button', { name: 'Add event', exact: true })).toBeVisible({ timeout: 20_000 }); // 10) Add event visible
    await expect(page.getByRole('grid')).toBeVisible({ timeout: 20_000 }); // 11) Calendar grid visible
  });

  test('shows the month view toolbar, grid and sidebar tabs', async ({ page }) => { // Test: month view layout
    for (const name of ['Day view', 'Week view', 'Month view']) { // Expected view tabs
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible(); // Each view tab visible
    }
    await expect(page.getByRole('tab', { name: 'Month view', exact: true })).toHaveAttribute('aria-selected', 'true'); // Month view selected
    await expect(monthCombo(page)).toBeVisible(); // Month dropdown visible
    await expect(page.getByRole('button', { name: 'This Month', exact: true })).toBeEnabled(); // This Month button enabled
    await expect(page.getByRole('button', { name: 'Add event', exact: true })).toBeEnabled(); // Add event enabled
    await expect(page.getByRole('button', { name: 'Calendar options', exact: true })).toBeVisible(); // Calendar options visible
    await expect(page.getByRole('grid')).toBeVisible(); // Grid visible
    for (const name of ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']) { // Weekday headers
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each weekday header visible
    }
    for (const name of ['Users', 'Calendars', 'Activity']) { // Sidebar tabs
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible(); // Each sidebar tab visible
    }
  });

  test('switches between day, week and month views', async ({ page }) => { // Test: view switching
    const day = page.getByRole('tab', { name: 'Day view', exact: true }); // Day view tab
    const week = page.getByRole('tab', { name: 'Week view', exact: true }); // Week view tab
    const month = page.getByRole('tab', { name: 'Month view', exact: true }); // Month view tab

    await day.click(); // Switch to Day view
    await expect(day).toHaveAttribute('aria-selected', 'true'); // Day is selected
    await expect(month).toHaveAttribute('aria-selected', 'false'); // Month is not selected

    await week.click(); // Switch to Week view
    await expect(week).toHaveAttribute('aria-selected', 'true'); // Week is selected
    await expect(day).toHaveAttribute('aria-selected', 'false'); // Day is not selected

    await month.click(); // Switch to Month view
    await expect(month).toHaveAttribute('aria-selected', 'true'); // Month is selected
    await expect(week).toHaveAttribute('aria-selected', 'false'); // Week is not selected
    await expect(page.getByRole('grid')).toBeVisible(); // Grid visible
  });

  test('returns to the current period with the contextual button', async ({ page }) => { // Test: Today/This Week/This Month
    const day = page.getByRole('tab', { name: 'Day view', exact: true  }); // Day view tab
    const week = page.getByRole('tab', { name: 'Week view', exact: true }); // Week view tab
    const month = page.getByRole('tab', { name: 'Month view', exact: true }); // Month view tab

    await day.click(); // Switch to Day view
    await expect(day).toHaveAttribute('aria-selected', 'true'); // Day is selected
    await expect(page.getByRole('button', { name: 'Today', exact: true })).toBeEnabled(); // Today button enabled
    await page.getByRole('button', { name: 'Today', exact: true }).click(); // Click Today
    await expect(page.getByRole('grid')).toBeVisible(); // Grid visible

    await week.click(); // Switch to Week view
    await expect(week).toHaveAttribute('aria-selected', 'true'); // Week is selected
    await expect(page.getByRole('button', { name: 'This Week', exact: true })).toBeEnabled(); // This Week button enabled
    await page.getByRole('button', { name: 'This Week', exact: true }).click(); // Click This Week
    await expect(page.getByRole('grid')).toBeVisible(); // Grid visible

    await month.click(); // Switch to Month view
    await expect(month).toHaveAttribute('aria-selected', 'true'); // Month is selected
    await page.getByRole('button', { name: 'This Month', exact: true }).click(); // Click This Month
    await expect(monthCombo(page)).toContainText(monthName); // Dropdown shows the current month
    await expect(page.getByRole('spinbutton', { name: 'Calendar year', exact: true })).toHaveValue(String(new Date().getFullYear())); // Year is current
    await expect(page.getByRole('grid')).toBeVisible(); // Grid visible
  });

  test('switches the sidebar between users, calendars and activity', async ({ page }) => { // Test: sidebar tabs
    const users = page.getByRole('tab', { name: 'Users', exact: true }); // Users tab
    const calendars = page.getByRole('tab', { name: 'Calendars', exact: true }); // Calendars tab
    const activity = page.getByRole('tab', { name: 'Activity', exact: true }); // Activity tab

    await users.click(); // Open Users
    await expect(users).toHaveAttribute('aria-selected', 'true'); // Users selected
    await expect(page.getByText('Team members', { exact: true })).toBeVisible(); // Team members heading shows

    await calendars.click(); // Open Calendars
    await expect(calendars).toHaveAttribute('aria-selected', 'true'); // Calendars selected
    await expect(users).toHaveAttribute('aria-selected', 'false'); // Users not selected

    await activity.click(); // Open Activity
    await expect(activity).toHaveAttribute('aria-selected', 'true'); // Activity selected
    await expect(calendars).toHaveAttribute('aria-selected', 'false'); // Calendars not selected

    await users.click(); // Back to Users
    await expect(users).toHaveAttribute('aria-selected', 'true'); // Users selected again
  });

  test('searches the team member list', async ({ page }) => { // Test: team search
    await page.getByRole('tab', { name: 'Users', exact: true }).click(); // Open Users
    const search = page.getByPlaceholder('Search people'); // The people search box
    await expect(search).toBeEditable(); // Search box editable
    await search.fill('suman'); // Type a known team member name
    await expect(page.getByText(/suman jhanp/i).first()).toBeVisible(); // A matching name is shown
    await search.clear(); // Clear the search
    await expect(page.getByText('Team members', { exact: true })).toBeVisible(); // Default team list returns
  });

  test('opens the Add Event dialog with its fields', async ({ page }) => { // Test: Add Event fields
    await page.getByRole('button', { name: 'Add event', exact: true }).click(); // Click Add event
    const dialog = addEventDialog(page); // The Add Event dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('heading', { name: 'Add Event', exact: true })).toBeVisible(); // Add Event heading
    await expect(dialog.getByPlaceholder('e.g., Meeting')).toBeEditable(); // Title editable
    await expect(dialog.getByPlaceholder('e.g., Team meeting to discuss Q4 strategy.')).toBeEditable(); // Description editable
    await expect(dialog.getByRole('combobox', { name: 'Calendar *', exact: true })).toContainText('Select a Calendar'); // Calendar dropdown default
    await expect(dialog.getByRole('combobox', { name: 'Contact', exact: true })).toContainText('Select a contact'); // Contact dropdown default
    await expect(dialog.getByRole('combobox', { name: 'Status', exact: true })).toContainText('Unconfirmed'); // Status default
    await expect(dialog.getByRole('combobox', { name: 'Timezone *', exact: true })).toContainText(/UTC[+-]\d{2}:\d{2}/); // Timezone shows a UTC offset
    await expect(dialog.getByRole('radio', { name: 'Use calendar default', exact: true })).toBeVisible(); // Default location radio
    await expect(dialog.getByRole('radio', { name: 'Set a custom location', exact: true })).toBeVisible(); // Custom location radio
    await expect(dialog.getByRole('heading', { name: 'Meeting location', exact: true })).toBeVisible(); // Meeting location heading
    await expect(dialog.getByRole('heading', { name: 'Contact preview', exact: true })).toBeVisible(); // Contact preview heading
    await expect(dialog.getByText('No contact selected', { exact: true })).toBeVisible(); // Empty contact preview
    await expect(dialog.getByRole('button', { name: 'Add Event', exact: true })).toBeVisible(); // Add Event button
    await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible(); // Cancel button
  });

  test('discards an unsaved Add Event draft on cancel', async ({ page }) => { // Test: draft discard
    await page.getByRole('button', { name: 'Add event', exact: true }).click(); // Open the Add Event dialog
    const dialog = addEventDialog(page); // The dialog
    const title = dialog.getByPlaceholder('e.g., Meeting'); // Title box
    const description = dialog.getByPlaceholder('e.g., Team meeting to discuss Q4 strategy.'); // Description box
    await title.fill('PW calendar draft only'); // Type a draft title
    await description.fill('Created by Playwright, discarded without saving.'); // Type a draft description
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await page.getByRole('button', { name: 'Add event', exact: true }).click(); // Reopen the dialog
    await expect(title).toHaveValue(''); // Draft title was discarded
    await expect(description).toHaveValue(''); // Draft description was discarded
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('toggles the meeting location between default and custom', async ({ page }) => { // Test: location radios
    await page.getByRole('button', { name: 'Add event', exact: true }).click(); // Open the Add Event dialog
    const dialog = addEventDialog(page); // The dialog
    const defaultLocation = dialog.getByRole('radio', { name: 'Use calendar default', exact: true }); // Default location radio
    const customLocation = dialog.getByRole('radio', { name: 'Set a custom location', exact: true }); // Custom location radio

    await customLocation.click(); // Choose custom location
    await expect(customLocation).toBeChecked(); // Custom is checked
    await expect(defaultLocation).not.toBeChecked(); // Default is not checked
    await defaultLocation.click(); // Choose default location
    await expect(defaultLocation).toBeChecked(); // Default is checked
    await expect(customLocation).not.toBeChecked(); // Custom is not checked

    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('opens the event status selector', async ({ page }) => { // Test: status dropdown
    await page.getByRole('button', { name: 'Add event', exact: true }).click(); // Open the Add Event dialog
    const dialog = addEventDialog(page); // The dialog
    const status = dialog.getByRole('combobox', { name: 'Status', exact: true }); // The Status dropdown
    await status.click(); // Open the Status dropdown
    await expect(page.getByRole('option', { name: 'Confirmed', exact: true })).toBeVisible(); // Confirmed option visible
    await expect(page.getByRole('option', { name: 'Unconfirmed', exact: true })).toBeVisible(); // Unconfirmed option visible
    await page.getByRole('option', { name: 'Unconfirmed', exact: true }).click(); // Choose Unconfirmed
    await expect(status).toContainText('Unconfirmed'); // Status shows Unconfirmed
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('keeps Calendar accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(calendarUrl); // Still on /calendar
    await expect(page.getByRole('tab', { name: 'Month view', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 }); // Month view selected
    await expect(page.getByRole('button', { name: 'Add event', exact: true })).toBeVisible({ timeout: 20_000 }); // Add event visible
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
