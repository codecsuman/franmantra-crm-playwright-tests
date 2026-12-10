// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/reports.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Reports
// File: reports.spec.js   |   Page: /reports
// Run:  npm.cmd run test:reports -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. All Reports / Trash tabs; columns Title, Range, Frequency, Created by,
//      Pages, Actions; toolbar Search/Add/Export/View.
//   2. Search by title; search junk -> "No records found".
//   3. Add -> New Report (From Scratch) / templates. Draft discarded on Cancel.
//   4. Row menu View/Edit/Delete; Export dialog opens and closes without
//      downloading.
//   5. Pagination Next/First; refresh keeps Reports open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // randomUUID builds unique fake values
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const loginUrl = 'https://uat.franmantra.com/login'; // Login page URL
const homeUrl = 'https://uat.franmantra.com/'; // Home page URL
const reportsUrl = `${homeUrl}reports`; // Reports page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

// Report traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

function reportsTable(page) { // Helper: the reports table
  return page.getByRole('table'); // The first table on the page
}

function reportRows(page) { // Helper: the report data rows
  return reportsTable(page).locator('tbody tr'); // Body rows of the reports table
}

function searchBox(page) { // Helper: the search input
  return page.getByPlaceholder(/e\.g\., abcd|Search records/i); // Matches either placeholder text
}

function rowActionButton(page) { // Helper: a row's actions button
  return page.getByRole('button', { name: /open menu|actions|more/i }); // Matches common action labels
}

async function openFirstRowMenu(page) { // Helper: open the first row's actions menu
  await rowActionButton(page).first().click(); // Click the first action button
  await expect(page.getByRole('menu')).toBeVisible(); // Wait for the menu
}

test.describe('FranMantra Reports', () => { // Group all Reports checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Reports
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 }); // 6) Land on home
    await page.getByRole('navigation').getByRole('link', { name: 'Reports', exact: true }).click(); // 7) Open Reports from the nav
    await expect(page).toHaveURL(reportsUrl); // 8) Confirm the URL
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 }); // 9) Add button visible
    await expect(reportsTable(page)).toBeVisible({ timeout: 20_000 }); // 10) Table visible
  });

  test('shows the report list, columns and toolbar', async ({ page }) => { // Test: list + toolbar
    await expect(page.getByRole('tab', { name: 'All Reports', exact: true })).toHaveAttribute('aria-selected', 'true'); // All Reports selected
    await expect(page.getByRole('tab', { name: 'Trash', exact: true })).toBeVisible(); // Trash tab visible
    await expect(searchBox(page)).toBeEditable(); // Search box editable
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add enabled
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(page.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
    for (const name of ['Title', 'Range', 'Frequency', 'Created by', 'Pages', 'Actions']) { // Expected columns
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
    await expect(page.getByRole('main')).toContainText(/Page 1 of \d+/); // Page indicator shows page 1
    await expect(page.getByRole('main')).toContainText(/rows? selected/i); // Selection counter visible
  });

  test('finds an existing report by title', async ({ page }) => { // Test: search by title
    const titleCell = reportRows(page).first().locator('td').nth(1); // Title is column 2 (column 1 is the row checkbox)
    await expect.poll(async () => (await titleCell.innerText()).trim(), { timeout: 20_000 }).not.toBe(''); // Wait for the row data to load
    const title = (await titleCell.innerText()).trim(); // Read the loaded title
    await searchBox(page).fill(title); // Search for it
    await expect(reportsTable(page).getByRole('cell', { name: title, exact: true }).first()).toBeVisible(); // Matching row appears
    await expect.poll(async () => { // Keep checking until...
      const titles = await reportRows(page).locator('td:nth-child(2)').allTextContents(); // ...read all titles
      return titles.length > 0 && titles.every(value => value.toLowerCase().includes(title.toLowerCase())); // ...all contain the text
    }).toBe(true); // Pass once true
  });

  test('shows no matches for an unknown report and restores the list when cleared', async ({ page }) => { // Test: no-match + clear
    const search = searchBox(page); // Search box
    await search.fill(`pw-no-match-${randomUUID()}`); // Type a unique value that cannot exist
    await expect(page.getByRole('main').getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 }); // Empty state appears
    await search.clear(); // Clear the search
    await expect.poll(async () => (await reportRows(page).count())).toBeGreaterThan(0); // Rows come back
  });

  test('opens the Add menu with create and template options', async ({ page }) => { // Test: Add dropdown
    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Click Add
    await expect(page.getByRole('menu')).toBeVisible(); // The menu opens
    await expect(page.getByRole('menuitem', { name: 'From Scratch', exact: true })).toBeVisible(); // From Scratch option
    await expect(page.getByRole('menuitem', { name: 'Using Template', exact: true })).toBeVisible(); // Using Template option
    await page.keyboard.press('Escape'); // Close the menu
    await expect(page.getByRole('menu')).toBeHidden(); // Menu hidden
  });

  test('opens the New Report form and discards the draft on cancel', async ({ page }) => { // Test: create draft discard
    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Click Add
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click(); // Choose From Scratch
    const dialog = page.getByRole('dialog'); // The New Report dialog
    await expect(dialog.getByRole('heading', { name: 'New Report', exact: true })).toBeVisible(); // New Report heading
    await expect(dialog.getByText(/general information/i).first()).toBeVisible(); // General information section
    const nameInput = dialog.getByRole('textbox'); // The report name box
    const createButton = dialog.getByRole('button', { name: 'Create Report', exact: true }); // Create Report button
    await expect(nameInput).toBeEditable(); // Name box editable
    await expect(createButton).toBeDisabled(); // Create disabled when empty
    await nameInput.fill('PW report draft only'); // Type a draft name
    await expect(createButton).toBeEnabled(); // Create enabled with a name
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Reopen Add
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click(); // Choose From Scratch again
    await expect(nameInput).toHaveValue(''); // Draft name was discarded
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('opens the report row actions menu', async ({ page }) => { // Test: row menu items
    await openFirstRowMenu(page); // Open the first row menu
    for (const name of ['View', 'Edit', 'Delete']) { // Expected menu items
      await expect(page.getByRole('menuitem', { name, exact: true })).toBeVisible(); // Each item visible
    }
    await page.keyboard.press('Escape'); // Close the menu
    await expect(page.getByRole('menu')).toBeHidden(); // Menu hidden
  });

  test('opens the export dialog and closes it without downloading', async ({ page }) => { // Test: export dialog
    await page.getByRole('button', { name: 'Export', exact: true }).click(); // Click Export
    const dialog = page.getByRole('dialog', { name: 'Select Fields to Export', exact: true }); // Export dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByText(/select all fields/i)).toBeVisible(); // Select-all option visible
    await expect(dialog.getByRole('radio', { name: /current page/i })).toBeChecked(); // Current page is selected
    await expect(dialog.getByRole('radio', { name: /all records/i })).toBeVisible(); // All records option visible
    await expect(dialog.getByRole('button', { name: 'Export CSV', exact: true })).toBeVisible(); // Export CSV button
    await expect(dialog.getByRole('button', { name: 'Export Excel', exact: true })).toBeVisible(); // Export Excel button
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without downloading
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('moves to the next page and returns to the first page', async ({ page }) => { // Test: pagination
    const next = page.getByRole('button', { name: 'Go to next page', exact: true }); // Next page button
    test.skip(await next.isDisabled(), 'Pagination requires more than one page of reports.'); // Skip if only one page
    await expect(page.getByRole('button', { name: 'Go to previous page', exact: true })).toBeDisabled(); // Previous disabled on page 1
    await next.click(); // Go to page 2
    await expect(page.getByRole('main')).toContainText(/Page 2 of \d+/); // Page 2 is shown
    await page.getByRole('button', { name: 'Go to first page', exact: true }).click(); // Jump back to page 1
    await expect(page.getByRole('main')).toContainText(/Page 1 of \d+/); // Page 1 is shown
    await expect(page.getByRole('button', { name: 'Go to previous page', exact: true })).toBeDisabled(); // Previous disabled again
  });

  test('keeps Reports accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(reportsUrl); // Still on /reports
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 }); // Add button visible
    await expect(reportsTable(page)).toBeVisible({ timeout: 20_000 }); // Table visible
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
