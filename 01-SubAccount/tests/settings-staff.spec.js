// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Staff
// File: settings-staff.spec.js   |   Page: /setting?tab=users
// Run:  npm.cmd run test:settings-staff -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. All Staff tab columns: Staff Name, Email, Contact, Company, Timezone,
//      Status; search, Add, Export, View, per-row status switch.
//   2. Search by name; junk search -> "No records found"; clearing restores.
//   3. View menu List/Card and column checkboxes (hidden: Address/Image/Last
//      Login).
//   4. Row menu View enabled; Edit / Assigned Contacts / Assigned Tasks are
//      disabled; Delete enabled.
//   5. Read-only Staff Details with Permission Overview and Edit User.
//   6. Staff Invitation draft discarded; Invitations tab columns; invitation
//      view is read-only; export dialog; Edit User page; refresh.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)

const loginUrl = 'https://uat.franmantra.com/login'; // Login page URL
const homeUrl = 'https://uat.franmantra.com/'; // Home page URL
const staffUrl = `${homeUrl}setting?tab=users`; // Staff settings page URL
const email = process.env.FRANMANTRA_EMAIL || ''; // Login email from .env
const password = process.env.FRANMANTRA_PASSWORD || ''; // Login password from .env

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

function staffPanel(page) { // Helper: the All Staff panel
  return page.getByRole('tabpanel', { name: 'All Staff', exact: true }); // Panel named "All Staff"
}

function invitationsPanel(page) { // Helper: the Invitations panel
  return page.getByRole('tabpanel', { name: 'Invitations', exact: true }); // Panel named "Invitations"
}

function staffRows(page) { // Helper: the All Staff data rows
  return staffPanel(page).getByRole('table').locator('tbody tr'); // Body rows of the All Staff table
}

function invitationRows(page) { // Helper: the Invitations data rows
  return invitationsPanel(page).getByRole('table').locator('tbody tr'); // Body rows of the Invitations table
}

function staffSearch(page) { // Helper: the All Staff search box
  return staffPanel(page).getByPlaceholder('Search records...'); // Search input inside the panel
}

async function openStaffRowMenu(page) { // Helper: open the first staff row menu
  await staffRows(page).first().getByRole('button', { name: 'Open menu', exact: true }).click(); // Click first row Open menu
  await expect(page.getByRole('menu')).toBeVisible(); // Wait for the menu
}

async function openStaffView(page) { // Helper: open the first staff's View dialog
  await openStaffRowMenu(page); // Open the row menu
  await page.getByRole('menuitem', { name: 'View', exact: true }).click(); // Click View
  const dialog = page.getByRole('dialog', { name: 'Staff Details', exact: true }); // Staff Details dialog
  await expect(dialog).toBeVisible(); // Wait for it
  return dialog; // Return the dialog for further checks
}

async function waitForStaffData(page) { // Helper: wait until staff rows load and settle
  await expect.poll(async () => { // Poll until...
    const names = (await staffRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean); // ...read name cells in column 2
    return names.length; // ...and return how many there are
  }, { timeout: 20_000 }).toBeGreaterThan(0); // ...at least one
  await expect.poll(async () => { // Poll until the row count is stable
    const first = await staffRows(page).count(); // Read the count
    await page.waitForTimeout(200); // Wait a moment
    return (await staffRows(page).count()) === first; // Same count means it settled
  }, { timeout: 20_000 }).toBe(true); // Pass once stable
}

test.describe('FranMantra Staff Settings', () => { // Group all Staff settings checks
  test.setTimeout(90_000); // Allow up to 90 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Staff
    if (!email || !password) { // If credentials are missing...
      throw new Error('Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD in .env or the environment.'); // ...stop with a clear message
    }
    await page.goto(loginUrl); // 1) Open the login page
    await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(email); // 2) Type the email
    await page.getByRole('button', { name: 'Proceed', exact: true }).click(); // 3) Advance to password step
    await page.locator('input[name="password"]').fill(password); // 4) Type the password
    await page.getByRole('button', { name: 'Sign in', exact: true }).click(); // 5) Sign in
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 }); // 6) Land on home
    await page.goto(staffUrl); // 7) Navigate directly to Staff
    await expect(page).toHaveURL(staffUrl); // 8) Confirm the URL
    await expect(page.getByRole('tab', { name: 'All Staff', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 }); // 9) All Staff selected
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 }); // 10) Add button visible
    await expect(staffPanel(page).getByRole('table')).toBeVisible({ timeout: 20_000 }); // 11) Table visible
    await waitForStaffData(page); // 12) Wait for rows to load
  });

  test('shows the All Staff list, columns and toolbar', async ({ page }) => { // Test: list + columns + toolbar
    const panel = staffPanel(page); // The All Staff panel
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable(); // Search editable
    await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add enabled
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible

    const table = panel.getByRole('table'); // The staff table
    for (const name of ['Staff Name', 'Email', 'Contact', 'Company', 'Timezone', 'Status']) { // Expected columns
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }

    await expect(panel.getByText(/0 of \d+ rows? selected\./i)).toBeVisible(); // Zero rows selected
    await expect(panel.getByText(/Page 1 of \d+/, { exact: true })).toBeVisible(); // Page indicator on page 1
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20'); // Default 20 rows

    const rowCount = await staffRows(page).count(); // How many rows
    await expect(panel.getByRole('switch')).toHaveCount(rowCount); // One status switch per row
    await expect(panel.getByRole('switch').first()).toBeChecked(); // First status is on

    const firstRow = staffRows(page).first().getByRole('cell'); // First row's cells
    await expect(firstRow.nth(1)).toContainText(/.+/); // Staff name not empty
    await expect(firstRow.nth(2)).toContainText(/@/); // Email contains an @
    await expect(firstRow.nth(4)).toContainText('PAS Digital Technology'); // Company is the known value
    await expect(firstRow.nth(5)).toContainText(/.+/); // Timezone not empty
  });

  test('finds a staff member by name and restores the list when cleared', async ({ page }) => { // Test: search + clear
    const initialCount = await staffRows(page).count(); // Remember the row count
    const names = (await staffRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean); // Read all names
    const target = names[0]; // Use the first name

    await staffSearch(page).fill(target); // Search for it
    await expect.poll(async () => { // Poll until...
      const visible = (await staffRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean); // ...read visible names
      return visible.length > 0 && visible.every(value => value.toLowerCase().includes(target.toLowerCase())); // ...all contain the target
    }).toBe(true); // Pass once true

    await staffSearch(page).fill('pw-no-such-staff-xyz'); // Search for a name that cannot exist
    await expect(staffPanel(page).getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 10_000 }); // Empty state appears
    await staffSearch(page).clear(); // Clear the search
    await expect.poll(async () => staffRows(page).count()).toBe(initialCount); // Original count returns
  });

  test('opens the View menu with layout and column options', async ({ page }) => { // Test: View menu
    const panel = staffPanel(page); // The All Staff panel
    await panel.getByRole('button', { name: 'View', exact: true }).click(); // Open the View menu
    const menu = page.getByRole('menu', { name: 'View', exact: true }); // The View menu
    await expect(menu).toBeVisible(); // Menu visible
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true'); // List checked
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false'); // Card not checked
    for (const name of ['Name', 'Email', 'Contact', 'Company', 'Timezone', 'Status']) { // Shown columns
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked(); // Each is checked
    }
    for (const name of ['Address', 'Image', 'Last Login']) { // Hidden columns
      await expect(menu.getByRole('checkbox', { name, exact: true })).not.toBeChecked(); // Each is unchecked
    }
    await expect(menu.getByPlaceholder('Search fields...')).toBeEditable(); // Field search editable
    await page.keyboard.press('Escape'); // Close the menu
    await expect(menu).toBeHidden(); // Menu hidden
  });

  test('opens the row actions menu and respects disabled actions', async ({ page }) => { // Test: row menu states
    await openStaffRowMenu(page); // Open the first row menu
    const menu = page.getByRole('menu'); // The row menu
    await expect(menu.getByRole('menuitem', { name: 'View', exact: true })).toBeEnabled(); // View enabled
    await expect(menu.getByRole('menuitem', { name: 'Edit', exact: true })).toHaveAttribute('aria-disabled', 'true'); // Edit disabled
    await expect(menu.getByRole('menuitem', { name: 'Assigned Contacts', exact: true })).toHaveAttribute('aria-disabled', 'true'); // Assigned Contacts disabled
    await expect(menu.getByRole('menuitem', { name: 'Assigned Tasks', exact: true })).toHaveAttribute('aria-disabled', 'true'); // Assigned Tasks disabled
    await expect(menu.getByRole('menuitem', { name: 'Delete', exact: true })).toBeEnabled(); // Delete enabled
    await page.keyboard.press('Escape'); // Close the menu
    await expect(menu).toBeHidden(); // Menu hidden
  });

  test('opens read-only staff details with permissions', async ({ page }) => { // Test: staff details dialog
    const name = (await staffRows(page).first().locator('td').nth(1).innerText()).trim(); // Read the first staff's name
    const dialog = await openStaffView(page); // Open the Staff Details dialog
    await expect(dialog.getByRole('heading', { name: 'Staff Details', exact: true })).toBeVisible(); // Header visible
    await expect(dialog.getByText('View staff member information, account access, and activity', { exact: true })).toBeVisible(); // Description visible
    await expect(dialog.getByRole('heading', { level: 2, name: new RegExp(name.split('\n')[0]) })).toBeVisible(); // H2 shows the staff name
    for (const heading of ['Personal Information', 'Address Information', 'Role & Access', 'Business Information', 'Permissions', 'Activity']) { // Section headings
      await expect(dialog.getByRole('heading', { name: heading, exact: true })).toBeVisible(); // Each section visible
    }
    await expect(dialog.getByText('Last Login', { exact: true })).toBeVisible(); // Last Login label visible
    await expect(dialog.getByText('Member Since', { exact: true })).toBeVisible(); // Member Since label visible

    const overview = dialog.getByRole('button', { name: /^Permission Overview/ }); // The Permission Overview toggle
    await expect(overview).toBeVisible(); // It is visible
    await overview.click(); // Expand it
    await expect(overview).toHaveAttribute('aria-expanded', 'true'); // It reports expanded
    await expect(dialog.getByRole('region', { name: /^Permission Overview/ })).toBeVisible(); // The overview region is visible
    await expect(dialog.getByRole('button', { name: 'Edit User', exact: true })).toBeEnabled(); // Edit User enabled
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('opens the Staff Invitation form and discards the draft', async ({ page }) => { // Test: invitation draft discard
    const panel = staffPanel(page); // The All Staff panel
    await panel.getByRole('button', { name: 'Add', exact: true }).click(); // Click Add
    const dialog = page.getByRole('dialog', { name: 'Staff Invitation', exact: true }); // Staff Invitation dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('heading', { name: 'Staff Invitation', exact: true })).toBeVisible(); // Heading visible

    const recipient = dialog.getByPlaceholder('eg. John Doe'); // Recipient name field
    const emailInput = dialog.getByPlaceholder('eg. john@example.com'); // Recipient email field
    await expect(recipient).toBeEditable(); // Recipient editable
    await expect(recipient).toHaveValue(''); // Recipient starts empty
    await expect(emailInput).toBeEditable(); // Email editable
    await expect(emailInput).toHaveValue(''); // Email starts empty
    await expect(dialog.getByRole('button', { name: 'Send Invite', exact: true })).toBeVisible(); // Send Invite visible

    const scope = dialog.getByRole('combobox', { name: 'Scope', exact: true }); // Scope dropdown
    await expect(scope).toContainText('All'); // Default scope is All
    await scope.click(); // Open the dropdown
    await expect(page.getByRole('listbox')).toBeVisible(); // List opens
    await expect(page.getByRole('option', { name: 'All', exact: true })).toHaveAttribute('aria-selected', 'true'); // All is selected
    await expect(page.getByRole('option', { name: 'Assigned To Only', exact: true })).toBeVisible(); // Assigned To Only visible
    await page.keyboard.press('Escape'); // Close the dropdown
    await expect(page.getByRole('listbox')).toBeHidden(); // List hidden

    const role = dialog.getByRole('combobox', { name: 'Role *', exact: true }); // Role dropdown
    await expect(role).toContainText('Select a user role'); // It starts unselected
    await role.click(); // Open the dropdown
    await expect(page.getByRole('listbox').getByPlaceholder('Search options...')).toBeEditable(); // Search inside dropdown editable
    await expect(page.getByRole('option', { name: 'None', exact: true })).toBeVisible(); // None option visible
    await expect(page.getByRole('option', { name: 'Account User', exact: true })).toBeVisible(); // Account User option visible
    await page.keyboard.press('Escape'); // Close the dropdown
    await expect(page.getByRole('listbox')).toBeHidden(); // List hidden

    await recipient.fill('PW Staff draft'); // Type a draft recipient
    await emailInput.fill('pw.staff.draft@example.com'); // Type a draft email
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await panel.getByRole('button', { name: 'Add', exact: true }).click(); // Reopen the dialog
    await expect(recipient).toHaveValue(''); // Draft recipient discarded
    await expect(emailInput).toHaveValue(''); // Draft email discarded
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('shows the Invitations tab with its own columns', async ({ page }) => { // Test: Invitations tab
    await page.getByRole('tab', { name: 'Invitations', exact: true }).click(); // Open Invitations
    await expect(page).toHaveURL(/sub-tab=invitation/); // URL shows invitation sub-tab
    await expect(page.getByRole('tab', { name: 'Invitations', exact: true })).toHaveAttribute('aria-selected', 'true'); // Invitations selected

    const panel = invitationsPanel(page); // The Invitations panel
    await expect(panel.getByRole('button', { name: 'Add', exact: true })).toHaveCount(0); // No Add button here
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable(); // Search editable

    const table = panel.getByRole('table'); // The invitations table
    for (const name of ['Recipient Name', 'Email', 'Invitation Status', 'Created At', 'Expired At']) { // Expected columns
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect.poll(async () => invitationRows(page).count()).toBeGreaterThan(0); // At least one invitation

    const firstRow = invitationRows(page).first().getByRole('cell'); // First invitation's cells
    await expect(firstRow.nth(1)).toContainText(/.+/); // Recipient not empty
    await expect(firstRow.nth(2)).toContainText(/@/); // Email contains an @
    await expect(firstRow.nth(3)).toContainText(/Invited|Expired|Accepted/i); // Status is a known value

    await invitationRows(page).first().getByRole('button', { name: 'Open menu', exact: true }).click(); // Open the first row menu
    const menu = page.getByRole('menu'); // The row menu
    await expect(menu.getByRole('menuitem', { name: 'View', exact: true })).toBeEnabled(); // View enabled
    await page.keyboard.press('Escape'); // Close the menu
    await expect(menu).toBeHidden(); // Menu hidden
  });

  test('opens a read-only invitation dialog', async ({ page }) => { // Test: invitation details
    await page.getByRole('tab', { name: 'Invitations', exact: true }).click(); // Open Invitations
    await expect.poll(async () => invitationRows(page).count()).toBeGreaterThan(0); // Wait for at least one invitation
    await invitationRows(page).first().getByRole('button', { name: 'Open menu', exact: true }).click(); // Open the first row menu
    await page.getByRole('menuitem', { name: 'View', exact: true }).click(); // Click View

    const dialog = page.getByRole('dialog', { name: 'Invitation', exact: true }); // Invitation dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('heading', { name: 'Invitation', exact: true })).toBeVisible(); // Heading visible
    await expect(dialog.getByText('Get the invitation Details', { exact: true })).toBeVisible(); // Description visible
    await expect(dialog.getByRole('heading', { name: 'Invitation Informations', exact: true })).toBeVisible(); // Info section visible
    for (const label of ['Name', 'Email', 'Expired at', 'Type']) { // Field labels
      await expect(dialog.getByText(label, { exact: true })).toBeVisible(); // Each label visible
    }
    await expect(dialog.getByRole('heading', { name: 'Status', exact: true })).toBeVisible(); // Status heading visible
    await expect(dialog.getByText(/Is Invited/)).toBeVisible(); // Invitation status text visible
    await expect(dialog.getByRole('button', { name: 'Edit', exact: true })).toBeDisabled(); // Edit disabled (read-only)
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('opens the staff export dialog without downloading', async ({ page }) => { // Test: export dialog
    const panel = staffPanel(page); // The All Staff panel
    await panel.getByRole('button', { name: 'Export', exact: true }).click(); // Click Export
    const dialog = page.getByRole('dialog', { name: 'Select Fields to Export', exact: true }); // Export dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByText(/select all fields/i)).toBeVisible(); // Select-all option visible
    await expect(dialog.getByRole('radio', { name: /current page/i })).toBeChecked(); // Current page selected
    await expect(dialog.getByRole('radio', { name: /all records/i })).toBeVisible(); // All records option visible
    for (const name of ['Staff Name', 'Email', 'Contact', 'Company', 'Timezone', 'Status', 'Created At']) { // Export fields
      await expect(dialog.getByText(name, { exact: true })).toBeVisible(); // Each field visible
    }
    await expect(dialog.getByRole('button', { name: 'Export CSV', exact: true })).toBeVisible(); // Export CSV visible
    await expect(dialog.getByRole('button', { name: 'Export Excel', exact: true })).toBeVisible(); // Export Excel visible
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without downloading
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('opens the Edit User page and returns without saving', async ({ page }) => { // Test: Edit User page
    const dialog = await openStaffView(page); // Open the Staff Details dialog
    await dialog.getByRole('button', { name: 'Edit User', exact: true }).click(); // Click Edit User
    await expect(page).toHaveURL(/\/account\/create\?.*edit=/, { timeout: 20_000 }); // Navigates to the edit page

    const editMain = page.getByRole('main'); // The edit page main area
    await expect(editMain).toContainText('Edit User', { timeout: 20_000 }); // "Edit User" text visible
    for (const label of ['first Name', 'Last Name', 'Email', 'Contact', 'Role', 'Scope', 'Timezone', 'Address Information', 'Private Information', 'Permission Management']) { // Expected labels
      await expect(editMain).toContainText(label); // Each label present
    }
    await expect(editMain.getByRole('button', { name: 'Edit', exact: true })).toBeVisible(); // Edit button visible
    await editMain.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
    await expect(page.getByRole('tab', { name: 'All Staff', exact: true })).toBeVisible({ timeout: 20_000 }); // Back on All Staff
    await expect(staffPanel(page).getByRole('table')).toBeVisible({ timeout: 20_000 }); // Staff table visible
  });

  test('keeps Staff accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(staffUrl); // Still on the staff URL
    await expect(page.getByRole('tab', { name: 'All Staff', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 }); // All Staff still selected
    await expect(staffPanel(page).getByRole('table')).toBeVisible({ timeout: 20_000 }); // Table visible
    await expect.poll(async () => staffRows(page).count()).toBeGreaterThan(0); // Rows loaded
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
