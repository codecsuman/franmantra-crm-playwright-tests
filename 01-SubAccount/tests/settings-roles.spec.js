// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Roles
// File: settings-roles.spec.js   |   Page: /setting?tab=roles
// Run:  npm.cmd run test:settings-roles -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Columns Name, Type, Created on, Updated on, Actions; toolbar
//      Search/Add/Export/View.
//   2. Search by name; search junk -> "No records found".
//   3. View menu List/Card + column checkboxes.
//   4. Row menu View/Edit/Delete; the default (last) role is locked.
//   5. Create/Update Role drafts discarded on Close; permission checkboxes.
//   6. Export dialog opens and closes; refresh keeps Roles open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)

const loginUrl = 'https://uat.franmantra.com/login'; // Login page URL
const homeUrl = 'https://uat.franmantra.com/'; // Home page URL
const rolesUrl = `${homeUrl}setting?tab=roles`; // Roles settings page URL
const email = process.env.FRANMANTRA_EMAIL || ''; // Login email from .env
const password = process.env.FRANMANTRA_PASSWORD || ''; // Login password from .env

const permissionModules = ['Contact', 'Business', 'Calendar', 'Conversation', 'Integration', 'Opportunity', 'Settings', 'User', 'Automation', 'Reports', 'Territory', 'Billing', 'LMS', 'Task', 'Agency customer billing']; // All permission module names

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

function rolesTable(page) { // Helper: the roles table inside main
  return page.getByRole('main').getByRole('table'); // First table inside the main area
}

function roleRows(page) { // Helper: the role data rows
  return rolesTable(page).locator('tbody tr'); // Body rows of the roles table
}

function searchBox(page) { // Helper: the roles search box
  return page.getByPlaceholder('Search roles...'); // Search input with this placeholder
}

async function openFirstRowMenu(page) { // Helper: open the first role's row menu
  await roleRows(page).first().getByRole('button', { name: 'Open menu', exact: true }).click(); // Click first row Open menu
  await expect(page.getByRole('menu')).toBeVisible(); // Wait for the menu
}

function lastRowMenuButton(page) { // Helper: the last role's row menu button (default role)
  return roleRows(page).last().getByRole('button', { name: 'Open menu', exact: true }); // Open menu button in the last row
}

test.describe('FranMantra Roles', () => { // Group all Roles checks
  test.setTimeout(90_000); // Allow up to 90 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Roles
    if (!email || !password) { // If credentials are missing...
      throw new Error('Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD in .env or the environment.'); // ...stop with a clear message
    }
    await page.goto(loginUrl); // 1) Open the login page
    await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(email); // 2) Type the email
    await page.getByRole('button', { name: 'Proceed', exact: true }).click(); // 3) Advance to password step
    await page.locator('input[name="password"]').fill(password); // 4) Type the password
    await page.getByRole('button', { name: 'Sign in', exact: true }).click(); // 5) Sign in
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 }); // 6) Land on home
    await page.goto(rolesUrl); // 7) Navigate directly to Roles
    await expect(page).toHaveURL(rolesUrl); // 8) Confirm the URL
    await expect(page.getByRole('heading', { name: 'Roles', level: 4 })).toBeVisible({ timeout: 20_000 }); // 9) Roles heading visible
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 }); // 10) Add button visible
    await expect(rolesTable(page)).toBeVisible({ timeout: 20_000 }); // 11) Table visible
    await expect(page.getByText('Total', { exact: true })).toBeVisible({ timeout: 20_000 }); // 12) Total label visible
    await expect.poll(async () => { // 13) Wait until role names load...
      const names = (await roleRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean); // ...read names in column 2
      return names.length; // ...and return how many there are
    }, { timeout: 20_000 }).toBeGreaterThan(0); // ...at least one
    await expect.poll(async () => { // 14) Wait until the row count is stable
      const first = await roleRows(page).count(); // Read the count
      await page.waitForTimeout(250); // Wait a moment
      return (await roleRows(page).count()) === first; // Same count means it settled
    }, { timeout: 20_000 }).toBe(true); // Pass once stable
  });

  test('shows the role list, columns and toolbar', async ({ page }) => { // Test: list + toolbar
    await expect(searchBox(page)).toBeEditable(); // Search box editable
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add enabled
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(page.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible

    const table = rolesTable(page); // The roles table
    for (const name of ['Name', 'Type', 'Created on', 'Updated on', 'Actions']) { // Expected columns
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }

    await expect(page.getByText('Total', { exact: true })).toBeVisible(); // Total label visible
    await expect.poll(async () => roleRows(page).count()).toBeGreaterThan(0); // At least one role row
    await expect(roleRows(page).first().getByRole('cell').nth(1)).toContainText(/.+/); // First row name is not empty
    await expect(roleRows(page).first().getByRole('cell').nth(2)).toContainText('Sub Account'); // First row type is Sub Account

    const panel = page.getByRole('main'); // The main area
    await expect(panel.getByText(/0 of \d+ rows? selected\./i)).toBeVisible(); // Zero rows selected counter
    await expect(panel.getByText(/Page 1 of \d+/, { exact: true })).toBeVisible(); // Page indicator shows page 1
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20'); // Default is 20 rows
  });

  test('finds an existing role by name', async ({ page }) => { // Test: search by name
    const names = (await roleRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean); // Read all role names
    expect(names.length).toBeGreaterThan(0); // There must be at least one
    const target = names[0]; // Use the first name

    await searchBox(page).fill(target); // Search for it
    await expect.poll(async () => { // Keep checking until...
      const visible = (await roleRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean); // ...read visible names
      return visible.length > 0 && visible.every(value => value.toLowerCase().includes(target.toLowerCase())); // ...all contain the target
    }).toBe(true); // Pass once true
  });

  test('shows no matches for an unknown role and restores the list when cleared', async ({ page }) => { // Test: no-match + clear
    const initialCount = await roleRows(page).count(); // Remember how many rows there are
    await searchBox(page).fill('pw-no-such-role-xyz'); // Search for a role that cannot exist
    await expect(page.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 10_000 }); // Empty state appears
    await searchBox(page).clear(); // Clear the search
    await expect.poll(async () => roleRows(page).count()).toBe(initialCount); // Original row count returns
  });

  test('opens the View menu with layout and column options', async ({ page }) => { // Test: View menu
    await page.getByRole('button', { name: 'View', exact: true }).click(); // Open the View menu
    const menu = page.getByRole('menu', { name: 'View', exact: true }); // The View menu
    await expect(menu).toBeVisible(); // Menu visible
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true'); // List checked
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false'); // Card not checked
    for (const name of ['Name', 'Type', 'Created At', 'Updated At']) { // Column checkboxes
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked(); // Each column is shown
    }
    await expect(menu.getByPlaceholder('Search fields...')).toBeEditable(); // Fields search box editable
    await page.keyboard.press('Escape'); // Close the menu
    await expect(menu).toBeHidden(); // Menu hidden
  });

  test('opens the row actions menu and locks default roles', async ({ page }) => { // Test: row menu + locked default
    await openFirstRowMenu(page); // Open the first row menu
    const menu = page.getByRole('menu'); // The row menu
    await expect(menu.getByRole('menuitem', { name: 'View', exact: true })).toBeVisible(); // View item visible
    await expect(menu.getByRole('menuitem', { name: 'Edit', exact: true })).toBeVisible(); // Edit item visible
    await expect(menu.getByRole('menuitem', { name: 'Delete', exact: true })).toBeVisible(); // Delete item visible
    await page.keyboard.press('Escape'); // Close the menu
    await expect(menu).toBeHidden(); // Menu hidden

    await expect(lastRowMenuButton(page)).toBeDisabled(); // The last (default) role's menu is disabled
  });

  test('opens a read-only role details dialog', async ({ page }) => { // Test: View details
    await openFirstRowMenu(page); // Open the first row menu
    await page.getByRole('menuitem', { name: 'View', exact: true }).click(); // Click View
    const dialog = page.getByRole('dialog', { name: 'Roles', exact: true }); // The Roles details dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('heading', { name: 'Roles', exact: true })).toBeVisible(); // Heading visible
    await expect(dialog.getByText('Role details and module permission configurations', { exact: true })).toBeVisible(); // Description text visible
    await expect(dialog.getByRole('heading', { name: 'Role Information', exact: true })).toBeVisible(); // Role Information heading
    await expect(dialog.getByText(/Role Name:/)).toBeVisible(); // Role Name label visible
    await expect(dialog.getByText(/Access Type:/)).toBeVisible(); // Access Type label visible
    await expect(dialog.getByText(/Restricted Sub-Accounts:/)).toBeVisible(); // Restricted Sub-Accounts label visible
    await expect(dialog.getByRole('heading', { name: 'Permission Management', exact: true })).toBeVisible(); // Permission Management heading
    await expect(dialog.getByText(/Modules$/)).toBeVisible(); // Modules text visible

    for (const name of ['Contact', 'Business', 'Calendar', 'Conversation', 'Opportunity', 'Settings', 'User', 'Billing', 'LMS', 'Task']) { // Module buttons
      await expect(dialog.getByRole('button', { name: new RegExp(`^${name} \\d+ / \\d+ Enabled`) })).toBeVisible(); // Each module shows an "X / Y Enabled" button
    }

    await expect(dialog.getByRole('button', { name: 'Edit Role', exact: true })).toBeVisible(); // Edit Role button visible
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('opens Update Role with the current values and discards unsaved edits', async ({ page }) => { // Test: edit discard
    await openFirstRowMenu(page); // Open the first row menu
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click(); // Click Edit
    const dialog = page.getByRole('dialog', { name: 'Update Role', exact: true }); // Update Role dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('heading', { name: 'Update Role', exact: true })).toBeVisible(); // Heading visible

    const nameInput = dialog.getByPlaceholder('eg. Admin'); // Role name field
    await expect(nameInput).toHaveValue(/.+/); // It has a current value
    const originalName = await nameInput.inputValue(); // Remember the name
    await expect(dialog.getByRole('combobox', { name: 'Access Type *', exact: true })).toContainText('Sub Account'); // Access type is Sub Account
    await expect(dialog.getByRole('switch', { name: 'Include Existing User', exact: true })).not.toBeChecked(); // Include Existing User is off
    await expect(dialog.getByRole('heading', { name: 'Permission Management', exact: true })).toBeVisible(); // Permission Management heading
    for (const name of permissionModules) { // Each permission module
      await expect(dialog.getByText(name, { exact: true })).toBeVisible(); // Module label visible
    }
    await expect(dialog.getByRole('checkbox')).toHaveCount(permissionModules.length); // One checkbox per module
    await expect(dialog.getByRole('button', { name: 'Update Role', exact: true })).toBeEnabled(); // Update Role enabled

    await nameInput.fill('PW role draft only'); // Change the name (do not save)
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await expect(rolesTable(page).getByText(originalName, { exact: true }).first()).toBeVisible(); // Original name still in the table
  });

  test('opens Create Role, shows permissions and discards the draft', async ({ page }) => { // Test: create draft discard
    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Click Add
    const dialog = page.getByRole('dialog', { name: 'Create Role', exact: true }); // Create Role dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('heading', { name: 'Create Role', exact: true })).toBeVisible(); // Heading visible

    const nameInput = dialog.getByPlaceholder('eg. Admin'); // Role name field
    await expect(nameInput).toBeEditable(); // Name editable
    await expect(nameInput).toHaveValue(''); // Name starts empty

    const accessType = dialog.getByRole('combobox', { name: 'Access Type *', exact: true }); // Access Type dropdown
    await expect(accessType).toContainText('Sub Account'); // Default is Sub Account
    await expect(dialog.getByRole('heading', { name: 'Permission Management', exact: true })).toBeVisible(); // Permission Management heading
    for (const name of permissionModules) { // Each permission module
      await expect(dialog.getByText(name, { exact: true })).toBeVisible(); // Module label visible
    }

    const permissionBoxes = dialog.getByRole('checkbox'); // All permission checkboxes
    await expect(permissionBoxes).toHaveCount(permissionModules.length); // One per module
    await expect(permissionBoxes.first()).not.toBeChecked(); // None checked by default

    await accessType.click(); // Open the Access Type dropdown
    await expect(page.getByRole('listbox')).toBeVisible(); // List opens
    await expect(page.getByRole('listbox').getByPlaceholder('Search options...')).toBeEditable(); // Search inside dropdown editable
    await expect(page.getByRole('option', { name: 'Sub Account', exact: true })).toHaveAttribute('aria-selected', 'true'); // Sub Account is selected
    await page.keyboard.press('Escape'); // Close the dropdown
    await expect(page.getByRole('listbox')).toBeHidden(); // List hidden

    await nameInput.fill('PW role draft only'); // Type a draft name
    await permissionBoxes.first().click(); // Check the first permission
    await expect(permissionBoxes.first()).toBeChecked(); // It is checked
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Reopen the dialog
    await expect(nameInput).toHaveValue(''); // Draft name was discarded
    await expect(permissionBoxes.first()).not.toBeChecked(); // Draft checkbox was discarded
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('opens the export dialog and closes it without downloading', async ({ page }) => { // Test: export dialog
    await page.getByRole('button', { name: 'Export', exact: true }).click(); // Click Export
    const dialog = page.getByRole('dialog', { name: 'Select Fields to Export', exact: true }); // Export dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByText(/select all fields/i)).toBeVisible(); // Select-all option visible
    await expect(dialog.getByRole('radio', { name: /current page/i })).toBeChecked(); // Current page selected
    await expect(dialog.getByRole('radio', { name: /all records/i })).toBeVisible(); // All records option visible
    for (const name of ['Name', 'Type', 'Access Type', 'Permissions', 'Created On', 'Updated On']) { // Export field options
      await expect(dialog.getByText(name, { exact: true })).toBeVisible(); // Each field visible
    }
    await expect(dialog.getByRole('button', { name: 'Export CSV', exact: true })).toBeVisible(); // Export CSV button
    await expect(dialog.getByRole('button', { name: 'Export Excel', exact: true })).toBeVisible(); // Export Excel button
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without downloading
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('keeps Roles accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(rolesUrl); // Still on the roles URL
    await expect(page.getByRole('heading', { name: 'Roles', level: 4 })).toBeVisible({ timeout: 20_000 }); // Roles heading visible
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 }); // Add button visible
    await expect.poll(async () => roleRows(page).count()).toBeGreaterThan(0); // Role rows loaded
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
