// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/tasks.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Tasks
// File: tasks.spec.js   |   Page: /tasks
// Run:  npm.cmd run test:tasks -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Tasks / Trash tabs; columns Title, Description, Contacts, Assigned to,
//      Due date, Priority, Recurring, Status; toolbar Search/Add/Export/View.
//   2. Search by title; search junk -> "No records found".
//   3. Add Tasks -> Create Task (contacts picker, due date, recurring). Draft is
//      discarded on Cancel.
//   4. Row View is read-only; Edit discards unsaved changes; Delete requires
//      typing DELETE.
//   5. Trash tab columns; refresh keeps Tasks open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // randomUUID builds unique fake values
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const loginUrl = 'https://uat.franmantra.com/login'; // Login page URL
const homeUrl = 'https://uat.franmantra.com/'; // Home page URL
const tasksUrl = `${homeUrl}tasks`; // Tasks page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

// Task traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

function tasksPanel(page) { // Helper: the Tasks tab panel
  return page.getByRole('tabpanel', { name: 'Tasks', exact: true }); // Panel named "Tasks"
}

function taskRows(page) { // Helper: the task data rows
  return tasksPanel(page)
    .getByRole('row') // Rows inside the Tasks panel
    .filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) }); // Keep rows that have a row menu
}

async function openFirstRowMenu(page) { // Helper: open the first task's row menu
  await tasksPanel(page).getByRole('button', { name: 'Open menu', exact: true }).first().click(); // Click first Open menu
  await expect(page.getByRole('menu')).toBeVisible(); // Wait for the menu
}

async function requireTaskRows(page) { // Helper: row checks need at least one existing task
  // The PAS workspace can legitimately have no tasks, and this suite never creates records.
  await expect.poll(async () => taskRows(page).count(), { timeout: 15_000 }).toBeGreaterThan(0).catch(() => {}); // Give the list time to load
  test.skip((await taskRows(page).count()) === 0, 'No tasks exist in the PAS Digital Technology workspace; row-level checks need existing task data and the suite does not create records.'); // Skip data-dependent checks
}

test.describe('FranMantra Tasks', () => { // Group all Tasks checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Tasks
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 }); // 6) Land on home
    await page.getByRole('navigation').getByRole('link', { name: 'Tasks', exact: true }).click(); // 7) Open Tasks from the nav
    await expect(page).toHaveURL(tasksUrl); // 8) Confirm the URL
    await expect(page.getByRole('tab', { name: 'Tasks', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 }); // 9) Tasks tab selected
    await expect(tasksPanel(page).getByRole('button', { name: 'Add Tasks', exact: true })).toBeVisible({ timeout: 20_000 }); // 10) Add Tasks visible
    await expect(tasksPanel(page).getByRole('table')).toBeVisible({ timeout: 20_000 }); // 11) Table visible
  });

  test('shows the task tabs, toolbar and list columns', async ({ page }) => { // Test: list + toolbar
    const panel = tasksPanel(page); // The Tasks panel
    await expect(page.getByRole('tablist', { name: 'Task source', exact: true })).toBeVisible(); // The tab list is visible
    for (const name of ['Tasks', 'Trash']) { // Expected tabs
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible(); // Each tab visible
    }
    await expect(page.getByRole('tab', { name: 'Tasks', exact: true })).toHaveAttribute('aria-selected', 'true'); // Tasks tab selected
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable(); // Search box editable
    await expect(panel.getByRole('button', { name: 'Add Tasks', exact: true })).toBeEnabled(); // Add Tasks enabled
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
    for (const name of ['Title', 'Description', 'Contacts', 'Assigned to', 'Due date', 'Priority', 'Recurring', 'Status']) { // Expected columns
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column header visible
    }
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
    await expect(panel).toContainText(/Page 1 of \d+/); // Page indicator shows page 1
  });

  test('finds an existing task by title', async ({ page }) => { // Test: search by title
    await requireTaskRows(page); // Skip when the workspace has no tasks
    const panel = tasksPanel(page); // The Tasks panel
    const title = (await taskRows(page).first().getByRole('cell').nth(1).innerText()).trim(); // Read a title from the first row
    await panel.getByPlaceholder('Search records...').fill(title); // Search for it
    await expect(panel.getByRole('cell', { name: title, exact: true }).first()).toBeVisible(); // Matching row appears
    await expect.poll(async () => { // Keep checking until...
      const titles = await panel.locator('tbody tr td:nth-child(2)').allTextContents(); // ...read all titles
      return titles.length > 0 && titles.every(value => value.toLowerCase().includes(title.toLowerCase())); // ...all contain the text
    }).toBe(true); // Pass once true
  });

  test('shows no matches for an unknown task and restores the list when cleared', async ({ page }) => { // Test: no-match + clear
    await requireTaskRows(page); // Restoring the list needs an existing task
    const panel = tasksPanel(page); // The Tasks panel
    const search = panel.getByPlaceholder('Search records...'); // Search box
    await search.fill(`pw-no-match-${randomUUID()}`); // Type a unique value that cannot exist
    await expect(panel.getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 }); // Empty state appears
    await expect(panel.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0); // No data rows remain
    await search.clear(); // Clear the search
    await expect(panel.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 10_000 }); // Rows come back
  });

  test('switches the task list between list and card layouts', async ({ page }) => { // Test: list/card view
    const panel = tasksPanel(page); // The Tasks panel
    await panel.getByRole('button', { name: 'View', exact: true }).click(); // Open the View menu
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true'); // List is checked
    await page.getByRole('menuitemradio', { name: 'Card', exact: true }).click(); // Switch to Card
    await panel.getByRole('button', { name: 'View', exact: true }).click(); // Open View menu again
    await expect(page.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'true'); // Card is checked
    // Restore the list layout so later runs start from the default view.
    await page.getByRole('menuitemradio', { name: 'List', exact: true }).click(); // Switch back to List
    await panel.getByRole('button', { name: 'View', exact: true }).click(); // Open View menu again
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true'); // List is checked
  });

  test('opens the Create Task form and discards the draft on cancel', async ({ page }) => { // Test: create draft discard
    await tasksPanel(page).getByRole('button', { name: 'Add Tasks', exact: true }).click(); // Open the Create Task form
    const dialog = page.getByRole('dialog', { name: 'Create Task', exact: true }); // The Create Task dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    const titleInput = dialog.getByPlaceholder('e.g., Follow up with client regarding contract'); // Title field
    const descriptionInput = dialog.getByPlaceholder('e.g., Call the client to confirm the contract terms and address any questions.'); // Description field
    const noteInput = dialog.getByPlaceholder('e.g., Client prefers morning calls.'); // Note field
    await expect(titleInput).toBeEditable(); // Title editable
    await expect(descriptionInput).toBeEditable(); // Description editable
    await expect(noteInput).toBeEditable(); // Note editable
    await expect(dialog.getByRole('combobox').first()).toBeVisible(); // Contacts picker visible
    await expect(dialog.getByRole('combobox', { name: 'Assigned to*', exact: true })).toBeVisible(); // Assigned to visible
    await expect(dialog.getByRole('combobox', { name: 'Priority', exact: true })).toBeVisible(); // Priority visible
    await expect(dialog.getByRole('button', { name: 'Pick a date', exact: true })).toBeVisible(); // Due date button visible
    await expect(dialog.locator('input[type="checkbox"]')).toBeAttached(); // Recurring checkbox exists
    await expect(dialog.getByRole('button', { name: 'Create Task', exact: true })).toBeEnabled(); // Create Task enabled
    await titleInput.fill('PW task draft only'); // Type a draft title
    await descriptionInput.fill('Created by Playwright, discarded without saving.'); // Type a draft description
    await noteInput.fill('Discarded on cancel.'); // Type a draft note

    // Contacts picker offers the workspace contacts.
    await dialog.getByRole('combobox').first().click(); // Open the contacts picker
    await expect(page.getByRole('listbox', { name: 'Suggestions', exact: true })).toBeVisible(); // Suggestions list opens
    await expect(page.getByRole('option').first()).toBeVisible(); // At least one option shows
    await page.keyboard.press('Escape'); // Close the picker
    await expect(page.getByRole('listbox', { name: 'Suggestions', exact: true })).toBeHidden(); // Suggestions hidden

    // Due date opens a calendar picker.
    await dialog.getByRole('button', { name: 'Pick a date', exact: true }).click(); // Open the date picker
    await expect(page.getByRole('gridcell').first()).toBeVisible(); // Calendar grid appears
    await page.keyboard.press('Escape'); // Close the picker
    await expect(dialog).toBeVisible(); // Back on the task dialog

    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await tasksPanel(page).getByRole('button', { name: 'Add Tasks', exact: true }).click(); // Reopen the form
    await expect(titleInput).toHaveValue(''); // Draft title was discarded
    await expect(descriptionInput).toHaveValue(''); // Draft description was discarded
    await expect(noteInput).toHaveValue(''); // Draft note was discarded
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close the form
  });

  test('opens a read-only task overview', async ({ page }) => { // Test: View overview
    await requireTaskRows(page); // Skip when the workspace has no tasks
    const title = (await taskRows(page).first().getByRole('cell').nth(1).innerText()).trim(); // Read a task title
    await openFirstRowMenu(page); // Open the first row menu
    await page.getByRole('menuitem', { name: 'View', exact: true }).click(); // Click View
    const dialog = page.getByRole('dialog', { name: 'Task Overview', exact: true }); // Task Overview dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('heading', { name: title, exact: true })).toBeVisible(); // Heading shows the title
    for (const label of ['Assigned To', 'Contacts', 'Created By', 'Schedule']) { // Expected labels
      await expect(dialog.getByText(label, { exact: true })).toBeVisible(); // Each label visible
    }
    await expect(dialog.getByRole('button', { name: 'Edit Task', exact: true })).toBeVisible(); // Edit Task button
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog closes
  });

  test('opens Update Task with current values and discards unsaved edits', async ({ page }) => { // Test: edit discard
    await requireTaskRows(page); // Skip when the workspace has no tasks
    const title = (await taskRows(page).first().getByRole('cell').nth(1).innerText()).trim(); // Read a task title
    await openFirstRowMenu(page); // Open the row menu
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click(); // Click Edit
    const dialog = page.getByRole('dialog', { name: 'Update Task', exact: true }); // Update Task dialog
    const titleInput = dialog.getByPlaceholder('e.g., Follow up with client regarding contract'); // Title field
    await expect(titleInput).toHaveValue(title); // Title is pre-filled
    await expect(dialog.getByRole('button', { name: 'Update Task', exact: true })).toBeVisible(); // Update Task button
    await titleInput.fill(`${title} pw edit`); // Change the title (do not save)
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await openFirstRowMenu(page); // Reopen the row menu
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click(); // Click Edit again
    await expect(titleInput).toHaveValue(title); // Original title is back
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close the dialog
  });

  test('requires typing DELETE before moving a task to trash', async ({ page }) => { // Test: delete confirmation
    await requireTaskRows(page); // Skip when the workspace has no tasks
    await openFirstRowMenu(page); // Open the row menu
    await page.getByRole('menuitem', { name: 'Delete', exact: true }).click(); // Click Delete
    const dialog = page.getByRole('alertdialog', { name: 'Move Task to Trash', exact: true }); // Confirmation dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('textbox')).toBeEditable(); // Type-to-confirm box editable
    await expect(dialog.getByRole('button', { name: 'Move to Trash', exact: true })).toBeDisabled(); // Move to Trash disabled
    await dialog.getByRole('textbox').fill('DELETE'); // Type DELETE
    await expect(dialog.getByRole('button', { name: 'Move to Trash', exact: true })).toBeEnabled(); // Move to Trash enabled
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel, do not delete
    await expect(dialog).toBeHidden(); // Dialog closes
  });

  test('shows the Trash tab with its own columns', async ({ page }) => { // Test: Trash tab
    await page.getByRole('tab', { name: 'Trash', exact: true }).click(); // Open Trash tab
    const panel = page.getByRole('tabpanel', { name: 'Trash', exact: true }); // The Trash panel
    await expect(panel).toBeVisible(); // Panel visible
    for (const name of ['Title', 'Description', 'Deleted At', 'Actions']) { // Expected Trash columns
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable(); // Trash search box editable
  });

  test('keeps Tasks accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(tasksUrl); // Still on /tasks
    await expect(page.getByRole('tab', { name: 'Tasks', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 }); // Tasks tab selected
    await expect(tasksPanel(page).getByRole('button', { name: 'Add Tasks', exact: true })).toBeVisible({ timeout: 20_000 }); // Add Tasks visible
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
