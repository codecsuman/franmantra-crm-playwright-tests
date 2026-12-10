// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Settings: Staff
// File: settings-staff.spec.js   |   Page: /setting?tab=users
// Run:  npm.cmd run test:agency-settings-staff -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Settings > Staff.
//      All Staff columns: Staff Name, Email, Contact, Company,
//      Timezone, Status; search, Add, Export, View, status switch.
//   2. Search by name; junk search -> "No records found"; clear
//      restores the list (search works on this page).
//   3. View menu List/Card and column checkboxes (hidden:
//      Address/Image/Last Login).
//   4. Row menu View/Edit/Assigned Contacts/Assigned Tasks/Delete
//      (viewed only — Delete is never clicked, Edit is not opened
//      from the menu).
//   5. Read-only Staff Details with Permission Overview; Edit User
//      opens the edit page (Email/Edit disabled), then Close back.
//   6. Staff Invitation draft discarded on Cancel (Role and
//      Add Sub Accounts pickers checked; never Send Invite).
//   7. Invitations tab is empty: its columns and empty state.
//   8. Export dialog opens and closes; refresh keeps Staff open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const staffUrl = new URL('/setting?tab=users', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function staffPanel(page) {
  return page.getByRole('tabpanel', { name: 'All Staff', exact: true });
}

/** @param {import('@playwright/test').Page} page */
function invitationsPanel(page) {
  return page.getByRole('tabpanel', { name: 'Invitations', exact: true });
}

/** @param {import('@playwright/test').Page} page */
function staffRows(page) {
  return staffPanel(page).getByRole('table').locator('tbody tr');
}

/**
 * Staff names from column 2; the avatar cell may add an initials
 * line, so keep the last non-empty line of each cell.
 * @param {import('@playwright/test').Page} page
 */
async function staffNames(page) {
  const cells = await staffRows(page).locator('td:nth-child(2)').allInnerTexts();
  return cells.map(value => value.split('\n').map(line => line.trim()).filter(Boolean).pop() || '').filter(Boolean);
}

/** @param {import('@playwright/test').Page} page */
async function openStaffRowMenu(page) {
  await staffRows(page).first().getByRole('button', { name: 'Open menu', exact: true }).click();
  await expect(page.getByRole('menu')).toBeVisible();
}

/**
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<import('@playwright/test').Locator>}
 */
async function openStaffView(page) {
  await openStaffRowMenu(page);
  await page.getByRole('menuitem', { name: 'View', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Staff Details', exact: true });
  await expect(dialog).toBeVisible();
  return dialog;
}

/** @param {import('@playwright/test').Page} page */
async function waitForStaffData(page) {
  await expect.poll(async () => (await staffNames(page)).length, { timeout: 20_000 }).toBeGreaterThan(0);
  await expect.poll(async () => {
    const first = await staffRows(page).count();
    await page.waitForTimeout(500);
    return (await staffRows(page).count()) === first;
  }, { timeout: 20_000 }).toBe(true);
}

test.describe('Agency Staff Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency Staff.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(staffUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(staffUrl);
    await expect(page.getByRole('tab', { name: 'All Staff', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(staffPanel(page).getByRole('table')).toBeVisible({ timeout: 20_000 });
    await waitForStaffData(page);
  });

  test('shows the All Staff list, columns and toolbar', async ({ page }) => {
    const panel = staffPanel(page);
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable();
    await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible();

    const table = panel.getByRole('table');
    for (const name of ['Staff Name', 'Email', 'Contact', 'Company', 'Timezone', 'Status']) {
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }

    await expect(panel.getByText(/0 of \d+ rows? selected\./i)).toBeVisible();
    await expect(panel.getByText(/Page 1 of \d+/, { exact: true })).toBeVisible();
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');

    const rowCount = await staffRows(page).count();
    await expect(panel.getByRole('switch')).toHaveCount(rowCount);
    await expect(panel.getByRole('switch').first()).toBeChecked();

    const firstRow = staffRows(page).first().getByRole('cell');
    await expect(firstRow.nth(1)).toContainText(/.+/);
    await expect(firstRow.nth(2)).toContainText(/@/);
    await expect(firstRow.nth(4)).toContainText(/.+/);
    await expect(firstRow.nth(5)).toContainText(/.+/);
  });

  test('finds a staff member by name and restores the list when cleared', async ({ page }) => {
    const initialCount = await staffRows(page).count();
    const names = await staffNames(page);
    expect(names.length).toBeGreaterThan(0);
    const target = names[0];

    await staffPanel(page).getByPlaceholder('Search records...').fill(target);
    await expect.poll(async () => {
      const visible = await staffNames(page);
      return visible.length > 0 && visible.every(value => value.toLowerCase().includes(target.toLowerCase()));
    }).toBe(true);

    await staffPanel(page).getByPlaceholder('Search records...').fill('pw-no-such-staff-xyz');
    await expect(staffPanel(page).getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 10_000 });
    await staffPanel(page).getByPlaceholder('Search records...').clear();
    await expect.poll(async () => staffRows(page).count()).toBe(initialCount);
  });

  test('opens the View menu with layout and column options', async ({ page }) => {
    await staffPanel(page).getByRole('button', { name: 'View', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'View', exact: true });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false');
    for (const name of ['Name', 'Email', 'Contact', 'Company', 'Timezone', 'Status']) {
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked();
    }
    for (const name of ['Address', 'Image', 'Last Login']) {
      await expect(menu.getByRole('checkbox', { name, exact: true })).not.toBeChecked();
    }
    await expect(menu.getByPlaceholder('Search fields...')).toBeEditable();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('shows the row actions menu without using destructive actions', async ({ page }) => {
    await openStaffRowMenu(page);
    const menu = page.getByRole('menu');
    await expect(menu.getByRole('menuitem', { name: 'View', exact: true })).toBeEnabled();
    for (const name of ['Edit', 'Assigned Contacts', 'Assigned Tasks', 'Delete']) {
      await expect(menu.getByRole('menuitem', { name, exact: true })).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('opens read-only staff details with permissions', async ({ page }) => {
    const dialog = await openStaffView(page);
    await expect(dialog.getByRole('heading', { name: 'Staff Details', exact: true })).toBeVisible();
    await expect(dialog.getByText('View staff member information, account access, and activity', { exact: true })).toBeVisible();
    for (const heading of ['Personal Information', 'Address Information', 'Role & Access', 'Business Information', 'Permissions', 'Activity']) {
      await expect(dialog.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    }
    await expect(dialog.getByText('Last Login', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Member Since', { exact: true })).toBeVisible();

    const overview = dialog.getByRole('button', { name: /^Permission Overview/ });
    await expect(overview).toBeVisible();
    await overview.click();
    await expect(overview).toHaveAttribute('aria-expanded', 'true');
    await expect(dialog.getByRole('region', { name: /^Permission Overview/ })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Edit User', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click();
    await expect(dialog).toBeHidden();
  });

  test('opens the Staff Invitation form and discards the draft', async ({ page }) => {
    const panel = staffPanel(page);
    await panel.getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Staff Invitation', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Staff Invitation', exact: true })).toBeVisible();

    const recipient = dialog.getByPlaceholder('eg. John Doe');
    const emailInput = dialog.getByPlaceholder('eg. john@example.com');
    await expect(recipient).toBeEditable();
    await expect(recipient).toHaveValue('');
    await expect(emailInput).toBeEditable();
    await expect(emailInput).toHaveValue('');
    await expect(dialog.getByRole('button', { name: 'Send Invite', exact: true })).toBeVisible();

    const role = dialog.getByRole('combobox', { name: 'Role *', exact: true });
    await expect(role).toContainText('Select a user role');
    await role.click();
    await expect(page.getByRole('listbox').getByPlaceholder('Search options...')).toBeEditable();
    await expect(page.getByRole('option', { name: 'None', exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Agency User', exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Agency Admin', exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Account User', exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Account Admin', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();

    const addSubAccounts = dialog.getByRole('button', { name: 'Add Sub Accounts', exact: true });
    await expect(addSubAccounts).toContainText('Select an option');
    await addSubAccounts.click();
    const suggestions = page.getByRole('listbox', { name: 'Suggestions', exact: true });
    await expect(suggestions).toBeVisible();
    await expect(suggestions.getByRole('option', { name: '(Select All)', exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Escape');
    await expect(suggestions).toBeHidden();

    await recipient.fill('PW Staff draft');
    await emailInput.fill('pw.staff.draft@example.com');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await panel.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(recipient).toHaveValue('');
    await expect(emailInput).toHaveValue('');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('shows the empty Invitations tab with its own columns', async ({ page }) => {
    await page.getByRole('tab', { name: 'Invitations', exact: true }).click();
    await expect(page).toHaveURL(/sub-tab=invitation/);
    await expect(page.getByRole('tab', { name: 'Invitations', exact: true })).toHaveAttribute('aria-selected', 'true');

    const panel = invitationsPanel(page);
    await expect(panel.getByRole('button', { name: 'Add', exact: true })).toHaveCount(0);
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible();
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable();

    const table = panel.getByRole('table');
    for (const name of ['Recipient Name', 'Email', 'Invitation Status', 'Created At', 'Expired At']) {
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(panel.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible();
    await expect(panel.getByText(/0 of 0 row selected\./i)).toBeVisible();
  });

  test('opens the staff export dialog without downloading', async ({ page }) => {
    await staffPanel(page).getByRole('button', { name: 'Export', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Select Fields to Export', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/records total/)).toBeVisible();
    await expect(dialog.getByText(/select all fields/i)).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /selected/i })).toBeDisabled();
    await expect(dialog.getByRole('radio', { name: /current page/i })).toBeChecked();
    await expect(dialog.getByRole('radio', { name: /all records/i })).toBeVisible();
    for (const name of ['Staff Name', 'Email', 'Contact', 'Company', 'Timezone', 'Status', 'Created At']) {
      await expect(dialog).toContainText(name);
    }
    await expect(dialog.getByRole('button', { name: 'Export CSV', exact: true })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Export Excel', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens the Edit User page and returns without saving', async ({ page }) => {
    const dialog = await openStaffView(page);
    await dialog.getByRole('button', { name: 'Edit User', exact: true }).click();
    await expect(page).toHaveURL(/\/account\/create\?.*edit=/, { timeout: 20_000 });

    const editMain = page.getByRole('main');
    await expect(editMain).toContainText('Edit User', { timeout: 20_000 });
    for (const label of ['first Name', 'Last Name', 'Email', 'Contact', 'Timezone', 'Address Information', 'Private Information']) {
      await expect(editMain).toContainText(label);
    }
    await expect(editMain.getByRole('textbox', { name: 'Email *', exact: true })).toBeDisabled();
    await expect(editMain.getByRole('button', { name: 'Edit', exact: true })).toBeDisabled();
    await editMain.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'All Staff', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(staffPanel(page).getByRole('table')).toBeVisible({ timeout: 20_000 });
  });

  test('keeps Staff accessible after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(staffUrl);
    await expect(page.getByRole('tab', { name: 'All Staff', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(staffPanel(page).getByRole('table')).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => staffRows(page).count()).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
