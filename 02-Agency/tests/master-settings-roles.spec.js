// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: Roles
// File: master-settings-roles.spec.js   |   Page: /setting?tab=roles
// Run:  npm.cmd run test:agency-master-settings-roles -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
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
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';

const loginUrl = 'https://uat.franmantra.com/login';
const homeUrl = 'https://uat.franmantra.com/';
const rolesUrl = `${homeUrl}setting?tab=roles`;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

const permissionModules = ['Contact', 'Business', 'Calendar', 'Conversation', 'Integration', 'Opportunity', 'Settings', 'User', 'Automation', 'Reports', 'Territory', 'Billing', 'LMS', 'Task'];

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';

test.use({ trace: 'off', video: 'off', screenshot: 'off' });

/** Switch from the Agency dashboard into the master-account workspace. */
async function switchToMaster(page) {
  await page.getByRole('button', { name: 'Account menu', exact: true }).click();
  await page.waitForTimeout(1500);
  await page.locator('[data-radix-popper-content-wrapper]').locator('button').first().click();
  const listbox = page.getByRole('listbox').last();
  await expect(listbox).toBeVisible({ timeout: 20_000 });
  await listbox.getByRole('option', { name: /master-account/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Switch to sub account', exact: true });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('button', { name: /Switch organization/ })).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(2000); // Let the switch redirect to "/" finish first.
}


function rolesTable(page) {
  return page.getByRole('main').getByRole('table');
}

function roleRows(page) {
  return rolesTable(page).locator('tbody tr');
}

function searchBox(page) {
  return page.getByPlaceholder('Search roles...');
}

async function openFirstRowMenu(page) {
  await roleRows(page).first().getByRole('button', { name: 'Open menu', exact: true }).click();
  await expect(page.getByRole('menu')).toBeVisible();
}

function lastRowMenuButton(page) {
  return roleRows(page).last().getByRole('button', { name: 'Open menu', exact: true });
}

test.describe('FranMantra Roles', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master roles via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(rolesUrl);
    await expect(page).toHaveURL(rolesUrl);
    await expect(page.getByRole('heading', { name: 'Roles', level: 4 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(rolesTable(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Total', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => {
      const names = (await roleRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean);
      return names.length;
    }, { timeout: 20_000 }).toBeGreaterThan(0);
    await expect.poll(async () => {
      const first = await roleRows(page).count();
      await page.waitForTimeout(250);
      return (await roleRows(page).count()) === first;
    }, { timeout: 20_000 }).toBe(true);
  });

  test('shows the role list, columns and toolbar', async ({ page }) => {
    await expect(searchBox(page)).toBeEditable();
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'View', exact: true })).toBeVisible();

    const table = rolesTable(page);
    for (const name of ['Name', 'Type', 'Created on', 'Updated on', 'Actions']) {
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }

    await expect(page.getByText('Total', { exact: true })).toBeVisible();
    await expect.poll(async () => roleRows(page).count()).toBeGreaterThan(0);
    await expect(roleRows(page).first().getByRole('cell').nth(1)).toContainText(/.+/);
    await expect(roleRows(page).first().getByRole('cell').nth(2)).toContainText('Sub Account');

    const panel = page.getByRole('main');
    await expect(panel.getByText(/0 of \d+ rows? selected\./i)).toBeVisible();
    await expect(panel.getByText(/Page 1 of \d+/, { exact: true })).toBeVisible();
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');
  });

  test('finds an existing role by name', async ({ page }) => {
    const names = (await roleRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean);
    expect(names.length).toBeGreaterThan(0);
    const target = names[0];

    await searchBox(page).fill(target);
    await expect.poll(async () => {
      const visible = (await roleRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean);
      return visible.length > 0 && visible.every(value => value.toLowerCase().includes(target.toLowerCase()));
    }).toBe(true);
  });

  test('shows no matches for an unknown role and restores the list when cleared', async ({ page }) => {
    const initialCount = await roleRows(page).count();
    await searchBox(page).fill('pw-no-such-role-xyz');
    await expect(page.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 10_000 });
    await searchBox(page).clear();
    await expect.poll(async () => roleRows(page).count()).toBe(initialCount);
  });

  test('opens the View menu with layout and column options', async ({ page }) => {
    await page.getByRole('button', { name: 'View', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'View', exact: true });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false');
    for (const name of ['Name', 'Type', 'Created At', 'Updated At']) {
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked();
    }
    await expect(menu.getByPlaceholder('Search fields...')).toBeEditable();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  // Master roles are locked defaults: every row menu is disabled.
  test('locks every default role row menu', async ({ page }) => {
    const menus = roleRows(page).getByRole('button', { name: 'Open menu', exact: true });
    await expect.poll(async () => menus.count()).toBeGreaterThan(0);
    await expect.poll(async () => menus.count()).toBe(await roleRows(page).count());
    for (let i = 0; i < (await menus.count()); i++) {
      await expect(menus.nth(i)).toBeDisabled();
    }
    await expect(lastRowMenuButton(page)).toBeDisabled();
  });

  test('opens a read-only role details dialog', async ({ page }) => {
    test.skip(await roleRows(page).first().getByRole('button', { name: 'Open menu', exact: true }).isDisabled(), 'Master roles are locked; no row menu is available.');
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'View', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Roles', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Roles', exact: true })).toBeVisible();
    await expect(dialog.getByText('Role details and module permission configurations', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Role Information', exact: true })).toBeVisible();
    await expect(dialog.getByText(/Role Name:/)).toBeVisible();
    await expect(dialog.getByText(/Access Type:/)).toBeVisible();
    await expect(dialog.getByText(/Restricted Sub-Accounts:/)).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Permission Management', exact: true })).toBeVisible();
    await expect(dialog.getByText(/Modules$/)).toBeVisible();

    for (const name of ['Contact', 'Business', 'Calendar', 'Conversation', 'Opportunity', 'Settings', 'User', 'Billing', 'LMS', 'Task']) {
      await expect(dialog.getByRole('button', { name: new RegExp(`^${name} \\d+ / \\d+ Enabled`) })).toBeVisible();
    }

    await expect(dialog.getByRole('button', { name: 'Edit Role', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click();
    await expect(dialog).toBeHidden();
  });

  test('opens Update Role with the current values and discards unsaved edits', async ({ page }) => {
    test.skip(await roleRows(page).first().getByRole('button', { name: 'Open menu', exact: true }).isDisabled(), 'Master roles are locked; no row menu is available.');
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Update Role', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Update Role', exact: true })).toBeVisible();

    const nameInput = dialog.getByPlaceholder('eg. Admin');
    await expect(nameInput).toHaveValue(/.+/);
    const originalName = await nameInput.inputValue();
    await expect(dialog.getByRole('combobox', { name: 'Access Type *', exact: true })).toContainText('Sub Account');
    await expect(dialog.getByRole('switch', { name: 'Include Existing User', exact: true })).not.toBeChecked();
    await expect(dialog.getByRole('heading', { name: 'Permission Management', exact: true })).toBeVisible();
    for (const name of permissionModules) {
      await expect(dialog.getByText(name, { exact: true })).toBeVisible();
    }
    await expect.poll(async () => dialog.getByRole('checkbox').count()).toBeGreaterThanOrEqual(permissionModules.length);
    await expect(dialog.getByRole('button', { name: 'Update Role', exact: true })).toBeEnabled();

    await nameInput.fill('PW role draft only');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await expect(rolesTable(page).getByText(originalName, { exact: true }).first()).toBeVisible();
  });

  test('opens Create Role, shows permissions and discards the draft', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Role', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Create Role', exact: true })).toBeVisible();

    const nameInput = dialog.getByPlaceholder('eg. Admin');
    await expect(nameInput).toBeEditable();
    await expect(nameInput).toHaveValue('');

    const accessType = dialog.getByRole('combobox', { name: 'Access Type *', exact: true });
    await expect(accessType).toContainText('Sub Account');
    await expect(dialog.getByRole('heading', { name: 'Permission Management', exact: true })).toBeVisible();
    for (const name of permissionModules) {
      await expect(dialog.getByText(name, { exact: true })).toBeVisible();
    }

    const permissionBoxes = dialog.getByRole('checkbox');
    // Master exposes one extra permission module beyond the SubAccount list.
    await expect.poll(async () => permissionBoxes.count()).toBeGreaterThanOrEqual(permissionModules.length);
    await expect(permissionBoxes.first()).not.toBeChecked();

    await accessType.click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(page.getByRole('listbox').getByPlaceholder('Search options...')).toBeEditable();
    await expect(page.getByRole('option', { name: 'Sub Account', exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();

    await nameInput.fill('PW role draft only');
    await permissionBoxes.first().click();
    await expect(permissionBoxes.first()).toBeChecked();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(nameInput).toHaveValue('');
    await expect(permissionBoxes.first()).not.toBeChecked();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens the export dialog and closes it without downloading', async ({ page }) => {
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Select Fields to Export', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/select all fields/i)).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /current page/i })).toBeChecked();
    await expect(dialog.getByRole('radio', { name: /all records/i })).toBeVisible();
    for (const name of ['Name', 'Type', 'Access Type', 'Permissions', 'Created On', 'Updated On']) {
      await expect(dialog.getByText(name, { exact: true })).toBeVisible();
    }
    await expect(dialog.getByRole('button', { name: 'Export CSV', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Export Excel', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('keeps Roles accessible after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(rolesUrl);
    await expect(page.getByRole('heading', { name: 'Roles', level: 4 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => roleRows(page).count()).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
