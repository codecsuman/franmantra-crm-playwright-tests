// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/pipeline.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Pipeline
// File: pipeline.spec.js   |   Page: /pipeline
// Run:  npm.cmd run test:pipeline -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Opportunity tab: pipeline selector, search, Filters, Sort, Smart Lists.
//   2. Switch to the Pipeline tab list; check columns Name, Description,
//      Published, Created At, Updated At.
//   3. Search by name; search junk -> "No records found".
//   4. Add -> Create Pipeline (From Scratch) / Pipeline Templates (Using
//      Template); drafts discarded on Cancel/Close.
//   5. Row View is read-only; Edit discards unsaved changes; a stage without a
//      name shows "Stage name is required".
//   6. Trash tab has its own columns; refresh keeps Pipeline open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // randomUUID builds unique fake values
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const loginUrl = 'https://uat.franmantra.com/login'; // Login page URL
const homeUrl = 'https://uat.franmantra.com/'; // Home page URL
const pipelineUrl = `${homeUrl}pipeline`; // Pipeline page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

// Pipeline traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

function pipelineListPanel(page) { // Helper: the Pipeline (list) tab panel
  return page.getByRole('tabpanel', { name: 'Pipeline', exact: true }); // Panel named "Pipeline"
}

function opportunityPanel(page) { // Helper: the Opportunity tab panel
  return page.getByRole('tabpanel', { name: 'Opportunity', exact: true }); // Panel named "Opportunity"
}

function listRows(page) { // Helper: the pipeline list data rows
  return pipelineListPanel(page)
    .getByRole('row') // Rows inside the Pipeline panel
    .filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) }); // Keep rows that have a row menu
}

async function openPipelineList(page) { // Helper: switch to the Pipeline list tab and wait for it
  await page.getByRole('tab', { name: 'Pipeline', exact: true }).click(); // Click the Pipeline tab
  await expect(page).toHaveURL(/mainTab=pipeline/); // URL shows the pipeline list tab
  const panel = pipelineListPanel(page); // The Pipeline panel
  await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 }); // Add button visible
  await expect(panel.getByRole('table')).toBeVisible({ timeout: 20_000 }); // Table visible
}

async function openFirstRowMenu(page) { // Helper: open the first pipeline row menu
  await pipelineListPanel(page).getByRole('button', { name: 'Open menu', exact: true }).first().click(); // Click first Open menu
  await expect(page.getByRole('menu')).toBeVisible(); // Wait for the menu
}

test.describe('FranMantra Pipeline', () => { // Group all Pipeline checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Pipeline
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 }); // 6) Land on home
    await page.getByRole('navigation').getByRole('link', { name: 'Pipeline', exact: true }).click(); // 7) Open Pipeline from the nav
    await expect(page).toHaveURL(/\/pipeline/); // 8) Confirm the URL
    await expect(page.getByRole('tab', { name: 'Opportunity', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 }); // 9) Opportunity tab selected
    await expect(page.getByRole('tab', { name: 'Pipeline', exact: true })).toBeVisible(); // 10) Pipeline tab visible
  });

  test('shows the Opportunity tab toolbar and smart list', async ({ page }) => { // Test: Opportunity toolbar
    const panel = opportunityPanel(page); // The Opportunity panel
    await expect(page.getByRole('tab', { name: 'Opportunity', exact: true })).toHaveAttribute('aria-selected', 'true'); // Opportunity selected
    await expect(panel.getByRole('combobox').first()).toBeVisible(); // Pipeline selector visible
    await expect(panel.getByPlaceholder('Search opportunities...')).toBeEditable(); // Search box editable
    await expect(panel.getByRole('button', { name: 'Filters', exact: true })).toBeVisible(); // Filters button visible
    await expect(panel.getByRole('button', { name: 'Sort', exact: true })).toBeVisible(); // Sort button visible
    await expect(panel.getByRole('region', { name: 'Opportunity Smart Lists', exact: true })).toBeVisible(); // Smart Lists region visible
    await expect(panel.getByRole('button', { name: 'All Opportunities', exact: true })).toHaveAttribute('aria-pressed', 'true'); // All Opportunities is pressed
  });

  test('opens the pipeline selector and lists the available pipelines', async ({ page }) => { // Test: pipeline dropdown
    await opportunityPanel(page).getByRole('combobox').first().click(); // Open the pipeline selector
    await expect(page.getByRole('listbox')).toBeVisible(); // The list opens
    await expect(page.getByRole('option').first()).toBeVisible(); // At least one pipeline option
    await page.keyboard.press('Escape'); // Close the list
    await expect(page.getByRole('listbox')).toBeHidden(); // List is hidden
  });

  test('opens the Filters dialog and adds a filter row', async ({ page }) => { // Test: Filters dialog
    await page.getByRole('button', { name: 'Filters', exact: true }).click(); // Click Filters
    const dialog = page.getByRole('dialog'); // The Filters dialog
    await expect(dialog.getByRole('heading', { name: 'No filters applied', exact: true })).toBeVisible(); // Empty state heading
    await dialog.getByRole('button', { name: 'Add your first filter', exact: true }).click(); // Add the first filter
    await expect(dialog.getByRole('heading', { name: 'Filters', exact: true })).toBeVisible(); // Filters heading appears
    await expect(dialog.getByText('Combine filters with:', { exact: true })).toBeVisible(); // Combine controls visible
    await expect(dialog.getByRole('button', { name: 'Select field', exact: true })).toBeVisible(); // Select field button visible
    await expect(dialog.getByRole('button', { name: 'Apply Filter', exact: true })).toBeDisabled(); // Apply disabled until configured
    await page.keyboard.press('Escape'); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('opens the Sort dialog with sortable fields', async ({ page }) => { // Test: Sort dialog
    await page.getByRole('button', { name: 'Sort', exact: true }).click(); // Click Sort
    const dialog = page.getByRole('dialog'); // The Sort dialog
    await expect(dialog.getByText('Sort opportunities', { exact: true })).toBeVisible(); // Title text visible
    for (const field of ['Opportunity name', 'Opportunity value', 'Probability', 'Close date', 'Status', 'Created date', 'Updated date']) { // Expected fields
      await expect(dialog.getByRole('button', { name: field, exact: true })).toBeVisible(); // Each field button visible
    }
    await expect(dialog.getByText('Direction', { exact: true })).toBeVisible(); // Direction section visible
    await expect(dialog.getByRole('button', { name: 'Ascending', exact: true })).toBeDisabled(); // Ascending is the default (disabled)
    await page.keyboard.press('Escape'); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('shows the pipeline list, columns and toolbar', async ({ page }) => { // Test: list + toolbar
    await openPipelineList(page); // Switch to the Pipeline list
    const panel = pipelineListPanel(page); // The Pipeline panel
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable(); // Search box editable
    await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add enabled
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
    for (const name of ['Name', 'Description', 'Published', 'Created At', 'Updated At']) { // Expected columns
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
    await expect(panel).toContainText(/Page 1 of \d+/); // Page indicator shows page 1
  });

  test('finds an existing pipeline by name', async ({ page }) => { // Test: search by name
    await openPipelineList(page); // Switch to the Pipeline list
    const panel = pipelineListPanel(page); // The Pipeline panel
    const pipelineName = (await listRows(page).first().getByRole('cell').nth(1).innerText()).trim(); // Read a name from the first row
    await panel.getByPlaceholder('Search records...').fill(pipelineName); // Search for it
    await expect(panel.getByRole('cell', { name: pipelineName, exact: true }).first()).toBeVisible(); // Matching row appears
    await expect.poll(async () => { // Keep checking until...
      const names = await panel.locator('tbody tr td:nth-child(2)').allTextContents(); // ...read all names
      return names.length > 0 && names.every(name => name.toLowerCase().includes(pipelineName.toLowerCase())); // ...all contain the text
    }).toBe(true); // Pass once true
  });

  test('shows no matches for an unknown pipeline and restores the list when cleared', async ({ page }) => { // Test: no-match + clear
    await openPipelineList(page); // Switch to the Pipeline list
    const panel = pipelineListPanel(page); // The Pipeline panel
    const search = panel.getByPlaceholder('Search records...'); // Search box
    await search.fill(`pw-no-match-${randomUUID()}`); // Type a unique value that cannot exist
    await expect(panel.getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 }); // Empty state appears
    await expect(panel.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0); // No data rows remain
    await search.clear(); // Clear the search
    await expect(panel.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 10_000 }); // Rows come back
  });

  test('switches the pipeline list between list and card layouts', async ({ page }) => { // Test: list/card view
    await openPipelineList(page); // Switch to the Pipeline list
    const panel = pipelineListPanel(page); // The Pipeline panel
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

  test('opens the Add menu with create and template options', async ({ page }) => { // Test: Add dropdown
    await openPipelineList(page); // Switch to the Pipeline list
    await pipelineListPanel(page).getByRole('button', { name: 'Add', exact: true }).click(); // Click Add
    await expect(page.getByRole('menu')).toBeVisible(); // The menu opens
    await expect(page.getByRole('menuitem', { name: 'From Scratch', exact: true })).toBeVisible(); // From Scratch option
    await expect(page.getByRole('menuitem', { name: 'Using Template', exact: true })).toBeVisible(); // Using Template option
    await page.keyboard.press('Escape'); // Close the menu
    await expect(page.getByRole('menu')).toBeHidden(); // Menu hidden
  });

  test('opens the Create Pipeline form, adds a stage and discards on cancel', async ({ page }) => { // Test: create draft + stage validation
    await openPipelineList(page); // Switch to the Pipeline list
    await pipelineListPanel(page).getByRole('button', { name: 'Add', exact: true }).click(); // Click Add
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click(); // Choose From Scratch
    const dialog = page.getByRole('dialog', { name: 'Create Pipeline', exact: true }); // The Create Pipeline dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    const nameInput = dialog.getByPlaceholder('eg. Standard Sales Process'); // Name field
    const descriptionInput = dialog.getByPlaceholder('eg. This is the default pipeline for tracking new leads from initial contact through to becoming a paying customer.'); // Description field
    await expect(nameInput).toBeEditable(); // Name editable
    await expect(descriptionInput).toBeEditable(); // Description editable
    await expect(dialog.getByRole('combobox', { name: 'Flow Direction *', exact: true })).toContainText('Left to right'); // Flow Direction default
    await expect(dialog.getByRole('switch', { name: 'Publish Status', exact: true })).toBeVisible(); // Publish Status switch
    for (const color of [/Default \(no color\)/, /Colored dot/, /Background tint/]) { // Color choices
      await expect(dialog.getByRole('button', { name: color })).toBeVisible(); // Each color option visible
    }
    await expect(dialog.getByRole('button', { name: 'Create', exact: true })).toBeEnabled(); // Create enabled
    await nameInput.fill('PW pipeline draft only'); // Type a draft name
    await descriptionInput.fill('Created by Playwright, discarded without saving.'); // Type a draft description
    await dialog.getByRole('button', { name: 'Add stage', exact: true }).click(); // Add a stage
    await expect(dialog.getByRole('textbox', { name: 'Stage name', exact: true })).toBeVisible(); // Stage name box appears
    await expect(dialog.getByText('Stage name is required', { exact: true })).toBeVisible(); // Stage validation message
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await pipelineListPanel(page).getByRole('button', { name: 'Add', exact: true }).click(); // Reopen Add
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click(); // Choose From Scratch again
    await expect(nameInput).toHaveValue(''); // Draft name was discarded
    await expect(descriptionInput).toHaveValue(''); // Draft description was discarded
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close the dialog
  });

  test('browses the pipeline template library', async ({ page }) => { // Test: template library
    await openPipelineList(page); // Switch to the Pipeline list
    await pipelineListPanel(page).getByRole('button', { name: 'Add', exact: true }).click(); // Click Add
    await page.getByRole('menuitem', { name: 'Using Template', exact: true }).click(); // Choose Using Template
    const dialog = page.getByRole('dialog', { name: 'Pipeline Templates', exact: true }); // Template library dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('textbox', { name: 'Search by name, keyword, or tag', exact: true })).toBeEditable(); // Template search box
    await expect(dialog.getByRole('combobox').first()).toBeVisible(); // A filter dropdown visible
    await expect(dialog.getByRole('button', { name: 'Use template', exact: true }).first()).toBeVisible(); // A Use template button exists
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close the library
    await expect(dialog).toBeHidden(); // Dialog closes
  });

  test('opens a read-only pipeline settings details view', async ({ page }) => { // Test: View details
    await openPipelineList(page); // Switch to the Pipeline list
    const pipelineName = (await listRows(page).first().getByRole('cell').nth(1).innerText()).trim(); // Read a pipeline name
    await openFirstRowMenu(page); // Open the first row menu
    await page.getByRole('menuitem', { name: 'View', exact: true }).click(); // Click View
    const dialog = page.getByRole('dialog', { name: 'Pipeline Settings Details', exact: true }); // Details dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('heading', { name: pipelineName, exact: true })).toBeVisible(); // Heading shows the name
    await expect(dialog.getByText('Configuration & Status', { exact: true })).toBeVisible(); // Configuration section
    await expect(dialog.getByText('Access & Privacy', { exact: true })).toBeVisible(); // Access section
    await expect(dialog.getByRole('button', { name: 'Edit Pipeline', exact: true })).toBeVisible(); // Edit Pipeline button
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog closes
  });

  test('opens Edit Pipeline with current values and discards unsaved edits', async ({ page }) => { // Test: edit discard
    await openPipelineList(page); // Switch to the Pipeline list
    const pipelineName = (await listRows(page).first().getByRole('cell').nth(1).innerText()).trim(); // Read a pipeline name
    await openFirstRowMenu(page); // Open the row menu
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click(); // Click Edit
    const dialog = page.getByRole('dialog', { name: 'Edit Pipeline', exact: true }); // Edit dialog
    const nameInput = dialog.getByPlaceholder('eg. Standard Sales Process'); // Name field
    await expect(nameInput).toHaveValue(pipelineName); // Name pre-filled
    await expect(dialog.getByRole('switch', { name: 'Publish Status', exact: true })).toBeVisible(); // Publish Status switch
    await expect(dialog.getByRole('button', { name: 'Update', exact: true })).toBeVisible(); // Update button
    await nameInput.fill(`${pipelineName} pw edit`); // Change the name (do not save)
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel
    await expect(dialog).toBeHidden(); // Dialog closes

    await openFirstRowMenu(page); // Reopen the row menu
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click(); // Click Edit again
    await expect(nameInput).toHaveValue(pipelineName); // Original name is back
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close the dialog
  });

  test('shows the Trash tab with its own columns', async ({ page }) => { // Test: Trash tab
    await page.getByRole('tab', { name: 'Trash', exact: true }).click(); // Open Trash tab
    const panel = page.getByRole('tabpanel', { name: 'Trash', exact: true }); // The Trash panel
    await expect(panel).toBeVisible(); // Panel visible
    for (const name of ['Name', 'Description', 'Deleted At', 'Last Updated', 'Actions']) { // Expected Trash columns
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable(); // Trash search box editable
  });

  test('keeps Pipeline accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await expect(page.getByRole('tab', { name: 'Opportunity', exact: true })).toHaveAttribute('aria-selected', 'true'); // Opportunity selected before refresh
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(/\/pipeline/); // Still on /pipeline
    await expect(page.getByRole('tab', { name: 'Opportunity', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 }); // Opportunity still selected
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
