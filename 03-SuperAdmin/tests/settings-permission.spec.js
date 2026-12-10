// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Permission
// File: settings-permission.spec.js   |   Page: /setting?tab=permissions
// Run:  npm.cmd run test:admin-permission -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as SuperAdmin and open Settings > Permission.
//   2. Default Roles: check the Name, Access Type, Permissions, Updated, and
//      Actions columns, the Search/Add/View controls, the total, and pagination.
//   3. Switch between the Default Roles and Permissions tabs and check the
//      Permissions columns (Key, Label, Module, View, Dependencies, Updated,
//      Actions) and the Import additional permissions control.
//   4. Open View and switch Default Roles between List and Card layouts.
//   5. Add opens Add Default Role. Check the name and Access Type defaults, the
//      permission modules, pick a draft name and permission, close, and reopen
//      to confirm the draft resets. Do not click Create Default Role.
//   6. Edit default role shows the current name, access type, Apply to existing
//      users, and checked permissions. Change the name, close, and reopen to
//      confirm the original values return. Do not click Update Default Role.
//   7. Permissions tab: Edit permission shows the current label, module,
//      dependencies, and Apply to existing roles/users. Change the label, close,
//      and reopen to confirm it resets. Do not click Update Permission.
//   8. Import additional permissions opens the review table (Action, Key,
//      Label, Module, Changes, Actions). Close it without adding anything.
//   9. Search permissions by a known value and an unmatched value, then clear.
//  10. Refresh and confirm the selected tab and session stay.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const permissionsUrl = new URL('/setting?tab=permissions', baseUrl).href;
const permissionsTabUrl = new URL('/setting?tab=permissions&sub-tab=permissions', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

const permissionModules = ['Contact', 'Business', 'Calendar', 'Settings', 'User', 'Billing', 'Task'];

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function settingsSidebar(page) {
  return page.locator('aside');
}

/** @param {import('@playwright/test').Page} page */
function dataRows(page) {
  return page.getByRole('table').locator('tbody tr');
}

/** @param {import('@playwright/test').Page} page */
function viewButton(page) {
  return page.getByRole('main').getByRole('button', { name: 'View', exact: true }).first();
}

/** @param {import('@playwright/test').Page} page */
async function openPermissionsTab(page) {
  await page.getByRole('tab', { name: 'Permissions', exact: true }).click();
  await expect(page).toHaveURL(permissionsTabUrl, { timeout: 20_000 });
  await expect(page.getByRole('tab', { name: 'Permissions', exact: true, selected: true })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Key', exact: true })).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => {
    const keys = await page.getByRole('table').locator('tbody tr td:nth-child(1)').allInnerTexts();
    return keys.length > 0 && keys[0].includes(':');
  }, { timeout: 20_000 }).toBe(true);
}

/** @param {import('@playwright/test').Page} page */
async function openDefaultRolesTab(page) {
  await page.getByRole('tab', { name: 'Default Roles', exact: true }).click();
  await expect(page).toHaveURL(permissionsUrl, { timeout: 20_000 });
  await expect(page.getByRole('tab', { name: 'Default Roles', exact: true, selected: true })).toBeVisible();
}

test.describe('SuperAdmin Permission', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to test the Permission settings page.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(permissionsUrl);
    await expect(page).toHaveURL(permissionsUrl);
    await expect(page.getByRole('tab', { name: 'Default Roles', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('tab', { name: 'Permissions', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('columnheader', { name: 'Name', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => {
      const names = await page.getByRole('table').locator('tbody tr td:nth-child(1)').allInnerTexts();
      return names.length > 0 && names[0].trim().length > 0;
    }, { timeout: 20_000 }).toBe(true);
  });

  test('shows the Default Roles tab, table, columns and toolbar', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Default Roles', exact: true, selected: true })).toBeVisible();
    await expect(settingsSidebar(page).getByText('Permission', { exact: true })).toBeVisible();

    for (const name of ['Name', 'Scope', 'Access Type', 'Permissions', 'Updated', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
    for (const name of ['Add', 'View']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');

    const main = page.getByRole('main');
    await expect(main).toContainText(/Total\s*\d+/);
    await expect(main).toContainText(/Page 1 of \d+/);
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);

    await expect.poll(async () => {
      const types = await dataRows(page).locator('td:nth-child(3)').allInnerTexts(); // Access Type is column 3 (column 2 is Scope)
      return types.length > 0 && types.every(value => /Sub Account|Agency/.test(value));
    }).toBe(true);
  });

  test('switches between the Default Roles and Permissions tabs', async ({ page }) => {
    await openPermissionsTab(page);
    for (const name of ['Key', 'Label', 'Module', 'View', 'Dependencies', 'Updated', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Import additional permissions', exact: true })).toBeVisible();
    await expect(viewButton(page)).toBeVisible();

    await openDefaultRolesTab(page);
    for (const name of ['Name', 'Scope', 'Access Type', 'Permissions', 'Updated', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
  });

  test('switches the Default Roles list and card layouts from View', async ({ page }) => {
    const firstRole = (await dataRows(page).first().getByRole('cell').nth(0).innerText()).trim();

    await viewButton(page).click();
    const menu = page.getByRole('menu').first();
    await expect(menu.getByText('Change layout', { exact: true })).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false');
    for (const name of ['Name', 'Access Type', 'Permission Count', 'Updated At']) {
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked();
    }

    await menu.getByRole('menuitemradio', { name: 'Card', exact: true }).click();
    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.getByText(firstRole, { exact: true }).first()).toBeVisible({ timeout: 20_000 });

    await viewButton(page).click();
    await expect(page.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'List', exact: true }).click();
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
  });

  test('opens Add Default Role, shows permissions, and discards the draft', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Add Default Role', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Add Default Role', exact: true })).toBeVisible();

    const nameInput = dialog.getByPlaceholder('eg. Agency Manager');
    const accessType = dialog.getByRole('combobox', { name: 'Access Type *', exact: true });
    await expect(nameInput).toBeEditable();
    await expect(nameInput).toHaveValue('');
    await expect(accessType).toContainText('Agency');
    await expect(dialog.getByRole('heading', { name: 'Permission Management', exact: true })).toBeVisible();
    for (const module of permissionModules) {
      await expect(dialog.getByText(module, { exact: true })).toBeVisible();
    }

    const permissionBoxes = dialog.getByRole('checkbox');
    expect(await permissionBoxes.count()).toBeGreaterThan(0);
    await expect(permissionBoxes.first()).not.toBeChecked();

    await accessType.click();
    await expect(page.getByRole('option', { name: 'Agency', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('option', { name: 'Sub Account', exact: true })).toHaveAttribute('aria-selected', 'false');
    await page.keyboard.press('Escape');

    await nameInput.fill('PW default role draft only');
    await permissionBoxes.first().click();
    await expect(permissionBoxes.first()).toBeChecked();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(dialog).toBeVisible();
    await expect(nameInput).toHaveValue('');
    await expect(permissionBoxes.first()).not.toBeChecked();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens Edit Default Role with the current values and discards changes', async ({ page }) => {
    const firstRow = dataRows(page).first();
    const roleName = (await firstRow.getByRole('cell').nth(0).innerText()).trim();
    const accessTypeValue = (await firstRow.getByRole('cell').nth(2).innerText()).trim(); // Access Type is column 3

    await page.getByRole('button', { name: 'Edit default role', exact: true }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Edit Default Role', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Edit Default Role', exact: true })).toBeVisible();

    const nameInput = dialog.getByPlaceholder('eg. Agency Manager');
    await expect(nameInput).toHaveValue(roleName);
    await expect(dialog.getByRole('combobox', { name: 'Access Type *', exact: true })).toContainText(accessTypeValue);
    await expect(dialog.getByRole('switch')).not.toBeChecked();
    await expect(dialog.getByText('Apply to existing users', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Permission Management', exact: true })).toBeVisible();
    await expect.poll(async () => {
      const states = await dialog.getByRole('checkbox').evaluateAll(els => els.map(el => el.getAttribute('aria-checked')));
      return states.filter(state => state === 'true').length;
    }).toBeGreaterThan(0);
    await expect(dialog.getByRole('button', { name: 'Update Default Role', exact: true })).toBeEnabled();

    await nameInput.fill(`${roleName} pw`);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Edit default role', exact: true }).first().click();
    await expect(nameInput).toHaveValue(roleName);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(dataRows(page).first()).toContainText(roleName);
  });

  test('opens Edit permission with the current values and discards changes', async ({ page }) => {
    await openPermissionsTab(page);
    const firstRow = dataRows(page).first();
    const key = (await firstRow.getByRole('cell').nth(0).innerText()).trim();
    const labelValue = (await firstRow.getByRole('cell').nth(1).innerText()).trim();
    const moduleValue = (await firstRow.getByRole('cell').nth(2).innerText()).trim();

    await page.getByRole('button', { name: 'Edit permission', exact: true }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Edit Permission', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Edit Permission', exact: true })).toBeVisible();

    const labelInput = dialog.getByPlaceholder('Permission label');
    await expect(labelInput).toHaveValue(labelValue);
    await expect(dialog.getByPlaceholder('Module')).toHaveValue(moduleValue);
    await expect(dialog.getByText('Dependencies', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('switch')).not.toBeChecked();
    await expect(dialog.getByText('Apply to existing roles/users', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Update Permission', exact: true })).toBeEnabled();

    await labelInput.fill(`${labelValue} pw`);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(firstRow.getByRole('cell').nth(0)).toHaveText(key, { timeout: 20_000 });

    await page.getByRole('button', { name: 'Edit permission', exact: true }).first().click();
    await expect(labelInput).toHaveValue(labelValue);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens Import additional permissions and closes it without adding', async ({ page }) => {
    await openPermissionsTab(page);
    await page.getByRole('button', { name: 'Import additional permissions', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Import Additional Permissions', exact: true });
    await expect(dialog).toBeVisible();

    for (const name of ['Action', 'Key', 'Label', 'Module', 'Changes', 'Actions']) {
      await expect(dialog.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(dialog.getByRole('button', { name: 'Add Selected', exact: true })).toBeVisible();
    await expect(dialog.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
    await expect.poll(async () => dialog.getByRole('row').count()).toBeGreaterThan(1);

    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('finds permissions by value and shows an empty state for an unmatched search', async ({ page }) => {
    await openPermissionsTab(page);
    const search = page.getByRole('textbox', { name: 'Search records...', exact: true });

    await search.fill('workflow');
    await expect.poll(async () => {
      const keys = (await dataRows(page).locator('td:nth-child(1)').allInnerTexts()).map(value => value.trim());
      return keys.length > 0 && keys.every(value => value.toLowerCase().includes('workflow'));
    }, { timeout: 20_000 }).toBe(true);

    await search.fill(`pw-no-match-${randomUUID()}`);
    await expect(page.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('There is nothing to display here yet.', { exact: true })).toBeVisible();

    await search.clear();
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);
  });

  test('keeps the selected tab and session after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(permissionsUrl);
    await expect(page.getByRole('tab', { name: 'Default Roles', exact: true, selected: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('columnheader', { name: 'Name', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();

    await openPermissionsTab(page);
    await page.reload();
    await expect(page).toHaveURL(permissionsTabUrl);
    await expect(page.getByRole('tab', { name: 'Permissions', exact: true, selected: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('columnheader', { name: 'Key', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
