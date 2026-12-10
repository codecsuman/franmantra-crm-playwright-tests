// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Workflow
// File: workflow.spec.js   |   Page: /workflow
// Run:  npm.cmd run test:workflow -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Tabs All Workflows / Workflow Settings / Trash; list columns and toolbar.
//   2. Search by name; search junk -> "No records found".
//   3. View menu List/Card; Add menu From Scratch / Using Template.
//   4. Create/Edit drafts are discarded on Cancel/Close.
//   5. Row View is read-only; Delete requires typing DELETE; Duplicate suggests
//      "Copy - <name>".
//   6. Edit Stages opens the editor; leaving asks "Leave without saving?".
//   7. Refresh keeps Workflow open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // randomUUID builds unique fake values

const loginUrl = 'https://uat.franmantra.com/login'; // Login page URL
const homeUrl = 'https://uat.franmantra.com/'; // Home page URL
const workflowUrl = `${homeUrl}workflow`; // Workflow page URL
const email = process.env.FRANMANTRA_EMAIL || ''; // Login email from .env
const password = process.env.FRANMANTRA_PASSWORD || ''; // Login password from .env

// Workflow traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

function dataRows(page) { // Helper: the table data rows (rows that have an Open menu button)
  return page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) }); // Filter rows by the menu button
}

async function openFirstRowMenu(page) { // Helper: open the first row's actions menu
  await page.getByRole('button', { name: 'Open menu', exact: true }).first().click(); // Click the first Open menu button
  await expect(page.getByRole('menu')).toBeVisible(); // Wait for the menu to appear
}

test.describe('FranMantra Workflow', () => { // Group all Workflow checks
  test.setTimeout(90_000); // Allow up to 90 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Workflow
    if (!email || !password) { // If credentials are missing...
      throw new Error('Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD in .env or the environment.'); // ...stop with a clear message
    }
    await page.goto(loginUrl); // 1) Open the login page
    await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(email); // 2) Type the email
    await page.getByRole('button', { name: 'Proceed', exact: true }).click(); // 3) Advance to password step
    await page.locator('input[name="password"]').fill(password); // 4) Type the password
    await page.getByRole('button', { name: 'Sign in', exact: true }).click(); // 5) Sign in
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 }); // 6) Land on home
    await page.getByRole('navigation').getByRole('link', { name: 'Workflow', exact: true }).click(); // 7) Open Workflow from the nav
    await expect(page).toHaveURL(workflowUrl); // 8) Confirm the URL
    await expect(page.getByRole('tab', { name: 'All Workflows', exact: true })).toHaveAttribute('aria-selected', 'true'); // 9) All Workflows tab selected
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 }); // 10) Table visible
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 }); // 11) Add button visible
  });

  test('shows the workflow tabs, toolbar and list columns', async ({ page }) => { // Test: list + toolbar
    for (const name of ['All Workflows', 'Workflow Settings', 'Trash']) { // Expected tabs
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible(); // Each tab is visible
    }
    await expect(page.getByRole('tab', { name: 'All Workflows', exact: true })).toHaveAttribute('aria-selected', 'true'); // All Workflows selected
    await expect(page.getByPlaceholder('Search records...')).toBeEditable(); // Search box editable
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add enabled
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(page.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
    for (const name of ['Name', 'Status', 'Description', 'Created At', 'Updated At']) { // Expected columns
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column header visible
    }
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
    await expect(page.getByRole('main')).toContainText(/Page 1 of \d+/); // Page indicator shows page 1
  });

  test('finds an existing workflow by name', async ({ page }) => { // Test: search by name
    const workflowName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim(); // Read a name from the first row
    await page.getByPlaceholder('Search records...').fill(workflowName); // Search for it
    await expect(page.getByRole('cell', { name: workflowName, exact: true }).first()).toBeVisible(); // Matching row appears
    await expect.poll(async () => { // Keep checking until...
      const names = await page.getByRole('table').locator('tbody tr td:nth-child(2)').allTextContents(); // ...read all names
      return names.length > 0 && names.every(name => name.toLowerCase().includes(workflowName.toLowerCase())); // ...all contain the text
    }).toBe(true); // Pass once true
  });

  test('shows no matches for an unknown workflow and restores the list when cleared', async ({ page }) => { // Test: no-match + clear
    const search = page.getByPlaceholder('Search records...'); // Search box
    await search.fill(`pw-no-match-${randomUUID()}`); // Type a unique value that cannot exist
    await expect(page.getByRole('main').getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 }); // Empty state appears
    await expect(page.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0); // No data rows remain
    await search.clear(); // Clear the search
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 10_000 }); // Rows come back
  });

  test('switches between list and card layouts', async ({ page }) => { // Test: list/card view
    await page.getByRole('button', { name: 'View', exact: true }).click(); // Open the View menu
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true'); // List is checked
    await page.getByRole('menuitemradio', { name: 'Card', exact: true }).click(); // Switch to Card
    await page.getByRole('button', { name: 'View', exact: true }).click(); // Open View menu again
    await expect(page.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'true'); // Card is checked
    // Restore the list layout so later runs start from the default view.
    await page.getByRole('menuitemradio', { name: 'List', exact: true }).click(); // Switch back to List
    await page.getByRole('button', { name: 'View', exact: true }).click(); // Open View menu again
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true'); // List is checked
  });

  test('opens the Add menu with create and template options', async ({ page }) => { // Test: Add dropdown
    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Click Add
    await expect(page.getByRole('menu')).toBeVisible(); // The menu opens
    await expect(page.getByRole('menuitem', { name: 'From Scratch', exact: true })).toBeVisible(); // From Scratch option
    await expect(page.getByRole('menuitem', { name: 'Using Template', exact: true })).toBeVisible(); // Using Template option
    await page.keyboard.press('Escape'); // Close the menu with Escape
    await expect(page.getByRole('menu')).toBeHidden(); // Menu is hidden
  });

  test('opens the Create Workflow form and discards a draft on close', async ({ page }) => { // Test: create draft discard
    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Click Add
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click(); // Choose From Scratch
    const dialog = page.getByRole('dialog', { name: 'Create Workflow', exact: true }); // The Create Workflow dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    const nameInput = dialog.getByPlaceholder('eg. New Lead Welcome Series'); // Name field
    const descriptionInput = dialog.getByPlaceholder('eg. Sends a 3-email sequence to new leads over 5 days.'); // Description field
    await expect(nameInput).toBeEditable(); // Name is editable
    await expect(descriptionInput).toBeEditable(); // Description is editable
    await expect(dialog.getByRole('button', { name: 'Create', exact: true })).toBeEnabled(); // Create is enabled
    await nameInput.fill('PW draft only'); // Type a draft name
    await descriptionInput.fill('Created by Playwright, discarded without saving.'); // Type a draft description
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Reopen Add
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click(); // Choose From Scratch again
    await expect(nameInput).toHaveValue(''); // Draft name was discarded
    await expect(descriptionInput).toHaveValue(''); // Draft description was discarded
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close the dialog
  });

  test('browses the workflow template library', async ({ page }) => { // Test: template library
    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Click Add
    await page.getByRole('menuitem', { name: 'Using Template', exact: true }).click(); // Choose Using Template
    const dialog = page.getByRole('dialog', { name: 'Workflow Templates', exact: true }); // Template library dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('textbox', { name: 'Search by name, keyword, or tag', exact: true })).toBeEditable(); // Template search box
    await expect(dialog.getByRole('combobox').first()).toBeVisible(); // A filter dropdown is visible
    await expect(dialog.getByRole('button', { name: 'Use template', exact: true }).first()).toBeVisible(); // A Use template button exists
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close the library
    await expect(dialog).toBeHidden(); // Dialog closes
  });

  test('opens a read-only workflow details view', async ({ page }) => { // Test: View details
    const workflowName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim(); // Read a workflow name
    await openFirstRowMenu(page); // Open the first row menu
    await page.getByRole('menuitem', { name: 'View', exact: true }).click(); // Click View
    const dialog = page.getByRole('dialog', { name: 'Workflow', exact: true }); // Details dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('heading', { name: workflowName, exact: true })).toBeVisible(); // Heading shows the name
    for (const heading of ['Configuration & State', 'Workflow Behavior', 'Workflow Structure']) { // Expected sections
      await expect(dialog.getByText(heading, { exact: true })).toBeVisible(); // Each section is visible
    }
    await expect(dialog.getByRole('button', { name: 'Execution Logs', exact: true })).toBeVisible(); // Execution Logs button
    await expect(dialog.getByRole('button', { name: 'Open Editor', exact: true })).toBeVisible(); // Open Editor button
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog closes
  });

  test('opens Edit Workflow with the current name and discards unsaved edits', async ({ page }) => { // Test: edit discard
    const workflowName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim(); // Read a workflow name
    await openFirstRowMenu(page); // Open the row menu
    await page.getByRole('menuitem', { name: 'Edit Workflow', exact: true }).click(); // Click Edit Workflow
    const dialog = page.getByRole('dialog', { name: 'Edit Workflow', exact: true }); // Edit dialog
    const nameInput = dialog.getByPlaceholder('eg. New Lead Welcome Series'); // Name field
    await expect(nameInput).toHaveValue(workflowName); // Name is pre-filled with the current value
    await expect(dialog.getByRole('button', { name: 'Update', exact: true })).toBeVisible(); // Update button visible
    await nameInput.fill(`${workflowName} pw edit`); // Change the name (do not save)
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await openFirstRowMenu(page); // Reopen the row menu
    await page.getByRole('menuitem', { name: 'Edit Workflow', exact: true }).click(); // Click Edit Workflow again
    await expect(nameInput).toHaveValue(workflowName); // Original name is back (edit discarded)
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close the dialog
  });

  test('suggests a copy name in the Duplicate Workflow dialog', async ({ page }) => { // Test: duplicate name
    const workflowName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim(); // Read a workflow name
    await openFirstRowMenu(page); // Open the row menu
    await page.getByRole('menuitem', { name: 'Duplicate Workflow', exact: true }).click(); // Click Duplicate Workflow
    const dialog = page.getByRole('dialog', { name: 'What should be the name of the copied workflow?', exact: true }); // Duplicate dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('textbox')).toHaveValue(`Copy - ${workflowName}`); // Name is suggested as "Copy - <name>"
    await expect(dialog.getByRole('button', { name: 'Duplicate', exact: true })).toBeVisible(); // Duplicate button visible
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without duplicating
    await expect(dialog).toBeHidden(); // Dialog closes
  });

  test('requires typing DELETE before moving a workflow to trash', async ({ page }) => { // Test: delete confirmation
    await openFirstRowMenu(page); // Open the row menu
    await page.getByRole('menuitem', { name: 'Delete', exact: true }).click(); // Click Delete
    const dialog = page.getByRole('alertdialog', { name: 'Move Workflow to Trash', exact: true }); // Confirmation dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('textbox')).toBeEditable(); // The type-to-confirm box is editable
    await expect(dialog.getByRole('button', { name: 'Move to Trash', exact: true })).toBeDisabled(); // Move to Trash disabled
    await dialog.getByRole('textbox').fill('DELETE'); // Type DELETE
    await expect(dialog.getByRole('button', { name: 'Move to Trash', exact: true })).toBeEnabled(); // Move to Trash enabled
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel, do not delete
    await expect(dialog).toBeHidden(); // Dialog closes
  });

  test('opens the Workflow Settings tab with pause controls', async ({ page }) => { // Test: settings tab
    await page.getByRole('tab', { name: 'Workflow Settings', exact: true }).click(); // Open Workflow Settings tab
    const panel = page.getByRole('tabpanel', { name: 'Workflow Settings', exact: true }); // The settings panel
    await expect(panel).toBeVisible(); // Panel is visible
    await expect(panel.getByRole('heading', { name: 'Pause Workflow', exact: true })).toBeVisible(); // Pause Workflow heading
    await expect(panel.getByRole('button', { name: 'Add Dates', exact: true })).toBeVisible(); // Add Dates button
    await expect(panel.getByRole('button', { name: 'Save', exact: true })).toBeVisible(); // Save button
  });

  test('opens the Trash tab with its own columns', async ({ page }) => { // Test: Trash tab
    await page.getByRole('tab', { name: 'Trash', exact: true }).click(); // Open Trash tab
    const panel = page.getByRole('tabpanel', { name: 'Trash', exact: true }); // The Trash panel
    await expect(panel).toBeVisible(); // Panel is visible
    for (const name of ['Name', 'Description', 'Deleted At', 'Actions']) { // Expected Trash columns
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable(); // Trash search box editable
  });

  test('opens the workflow editor and leaves without saving', async ({ page }) => { // Test: editor leave
    await openFirstRowMenu(page); // Open the row menu
    await page.getByRole('menuitem', { name: 'Edit Stages', exact: true }).click(); // Click Edit Stages
    await expect(page).toHaveURL(/\/workflow\/editor\/.+/); // URL is the workflow editor
    await expect(page.getByRole('tablist', { name: 'Workflow views', exact: true })).toBeVisible({ timeout: 20_000 }); // Editor tabs visible
    await expect(page.getByRole('button', { name: 'Save changes', exact: true })).toBeVisible({ timeout: 20_000 }); // Editor finished loading
    await expect(page.getByRole('button', { name: 'Back to workflows', exact: true })).toBeVisible(); // Back button visible
    await page.getByRole('button', { name: 'Auto Layout', exact: true }).click(); // Make an explicit builder change (not saved)
    await page.getByRole('button', { name: 'Back to workflows', exact: true }).click(); // Click Back
    const dialog = page.getByRole('alertdialog', { name: 'Leave without saving?', exact: true }); // Leave-confirm dialog
    await expect(dialog).toBeVisible({ timeout: 20_000 }); // Dialog is open once the guard is active
    await dialog.getByRole('button', { name: 'Leave Without Saving', exact: true }).click(); // Leave without saving
    await expect(page).toHaveURL(workflowUrl); // Back on the workflow page
    await expect(page.getByRole('tab', { name: 'All Workflows', exact: true })).toHaveAttribute('aria-selected', 'true'); // All Workflows selected
  });

  test('keeps Workflow accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(workflowUrl); // Still on /workflow
    await expect(page.getByRole('tab', { name: 'All Workflows', exact: true })).toHaveAttribute('aria-selected', 'true'); // All Workflows still selected
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 20_000 }); // Rows load again
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
