// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Settings: Roles
// File: settings-roles.spec.js   |   Page: /setting?tab=roles
// Run:  npm.cmd run test:agency-settings-roles -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Settings > Roles.
//   2. Columns Name, Type, Created on, Updated on, Actions; toolbar
//      Search/Add/Export/View; Total and pagination.
//   3. All default roles (Agency User, Agency Admin, Account User,
//      Account Admin) are locked: every row menu is disabled.
//   4. Search by name; search junk -> "No records found", then clear.
//   5. View menu List/Card + column checkboxes.
//   6. Create Role draft discarded on Close; permission checkboxes
//      and Access Type options (Agency / Sub Account).
//   7. Export dialog opens and closes without downloading; refresh
//      keeps Roles open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const rolesUrl = new URL('/setting?tab=roles', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

const permissionModules = ['Contact', 'Business', 'Calendar', 'Conversation', 'Integration', 'Opportunity', 'Settings', 'User', 'Automation', 'Reports', 'Territory', 'Billing', 'LMS', 'Task', 'Agency customer billing'];

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function rolesTable(page) {
  return page.getByRole('main').getByRole('table');
}

/** @param {import('@playwright/test').Page} page */
function roleRows(page) {
  return rolesTable(page).locator('tbody tr');
}

/** @param {import('@playwright/test').Page} page */
function searchBox(page) {
  return page.getByPlaceholder('Search roles...');
}

/**
 * Role names from column 2; the avatar cell may add an initials line,
 * so keep the last non-empty line of each cell.
 * @param {import('@playwright/test').Page} page
 */
async function roleNames(page) {
  const cells = await roleRows(page).locator('td:nth-child(2)').allInnerTexts();
  return cells.map(value => value.split('\n').map(line => line.trim()).filter(Boolean).pop() || '').filter(Boolean);
}

test.describe('FranMantra Agency Roles', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency Roles.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(rolesUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(rolesUrl);
    await expect(page.getByRole('heading', { name: 'Roles', level: 4 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(rolesTable(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Total', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => (await roleNames(page)).length, { timeout: 20_000 }).toBeGreaterThan(0);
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
    await expect(roleRows(page).first().getByRole('cell').nth(2)).toContainText(/Agency|Sub Account/);

    const panel = page.getByRole('main');
    await expect(panel.getByText(/0 of \d+ rows? selected\./i)).toBeVisible();
    await expect(panel.getByText(/Page 1 of \d+/, { exact: true })).toBeVisible();
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');
  });

  test('finds an existing role by name', async ({ page }) => {
    const names = await roleNames(page);
    expect(names.length).toBeGreaterThan(0);
    const target = names[0];

    await searchBox(page).fill(target);
    await expect.poll(async () => {
      const visible = await roleNames(page);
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

  test('locks every default role row menu', async ({ page }) => {
    const menus = roleRows(page).getByRole('button', { name: 'Open menu', exact: true });
    await expect.poll(async () => menus.count()).toBeGreaterThan(0);
    await expect.poll(async () => menus.count()).toBe(await roleRows(page).count());
    for (let i = 0; i < (await menus.count()); i++) {
      await expect(menus.nth(i)).toBeDisabled();
    }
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
    await expect(permissionBoxes).toHaveCount(permissionModules.length);
    await expect(permissionBoxes.first()).not.toBeChecked();

    await accessType.click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(page.getByRole('listbox').getByPlaceholder('Search options...')).toBeEditable();
    await expect(page.getByRole('option', { name: 'Agency', exact: true })).toBeVisible();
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
    await expect(dialog.getByText(/records total/)).toBeVisible();
    await expect(dialog.getByText(/select all fields/i)).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /selected/i })).toBeDisabled();
    await expect(dialog.getByRole('radio', { name: /current page/i })).toBeChecked();
    await expect(dialog.getByRole('radio', { name: /all records/i })).toBeVisible();
    for (const name of ['Record ID', 'Name', 'Type', 'Access Type', 'Is Default', 'Permissions', 'Restricted Sub Accounts', 'Created On', 'Updated On']) {
      await expect(dialog.getByText(name, { exact: true })).toBeVisible();
    }
    await expect(dialog.getByRole('button', { name: 'Export CSV', exact: true })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Export Excel', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('keeps Roles accessible after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(rolesUrl);
    await expect(page.getByRole('heading', { name: 'Roles', level: 4 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => roleRows(page).count()).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
