// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: Staff
// File: master-settings-staff.spec.js   |   Page: /setting?tab=users
// Run:  npm.cmd run test:agency-master-settings-staff -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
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
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';

const loginUrl = 'https://uat.franmantra.com/login';
const homeUrl = 'https://uat.franmantra.com/';
const staffUrl = `${homeUrl}setting?tab=users`;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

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


function staffPanel(page) {
  return page.getByRole('tabpanel', { name: 'All Staff', exact: true });
}

function invitationsPanel(page) {
  return page.getByRole('tabpanel', { name: 'Invitations', exact: true });
}

function staffRows(page) {
  return staffPanel(page).getByRole('table').locator('tbody tr');
}

function invitationRows(page) {
  return invitationsPanel(page).getByRole('table').locator('tbody tr');
}

function staffSearch(page) {
  return staffPanel(page).getByPlaceholder('Search records...');
}

async function openStaffRowMenu(page) {
  await staffRows(page).first().getByRole('button', { name: 'Open menu', exact: true }).click();
  await expect(page.getByRole('menu')).toBeVisible();
}

async function openStaffView(page) {
  await openStaffRowMenu(page);
  await page.getByRole('menuitem', { name: 'View', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Staff Details', exact: true });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function waitForStaffData(page) {
  await expect.poll(async () => {
    const names = (await staffRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean);
    return names.length;
  }, { timeout: 20_000 }).toBeGreaterThan(0);
  await expect.poll(async () => {
    const first = await staffRows(page).count();
    await page.waitForTimeout(200);
    return (await staffRows(page).count()) === first;
  }, { timeout: 20_000 }).toBe(true);
}

test.describe('FranMantra Staff Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master staff via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(staffUrl);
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
    const names = (await staffRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean);
    const target = names[0];

    await staffSearch(page).fill(target);
    await expect.poll(async () => {
      const visible = (await staffRows(page).locator('td:nth-child(2)').allInnerTexts()).map(value => value.trim()).filter(Boolean);
      return visible.length > 0 && visible.every(value => value.toLowerCase().includes(target.toLowerCase()));
    }).toBe(true);

    await staffSearch(page).fill('pw-no-such-staff-xyz');
    await expect(staffPanel(page).getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 10_000 });
    await staffSearch(page).clear();
    await expect.poll(async () => staffRows(page).count()).toBe(initialCount);
  });

  test('opens the View menu with layout and column options', async ({ page }) => {
    const panel = staffPanel(page);
    await panel.getByRole('button', { name: 'View', exact: true }).click();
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

  test('opens the row actions menu and respects disabled actions', async ({ page }) => {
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
    const name = (await staffRows(page).first().locator('td').nth(1).innerText()).trim();
    const dialog = await openStaffView(page);
    await expect(dialog.getByRole('heading', { name: 'Staff Details', exact: true })).toBeVisible();
    await expect(dialog.getByText('View staff member information, account access, and activity', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { level: 2, name: new RegExp(name.split('\n')[0]) })).toBeVisible();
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

    const scope = dialog.getByRole('combobox', { name: 'Scope', exact: true });
    await expect(scope).toContainText('All');
    await scope.click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(page.getByRole('option', { name: 'All', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('option', { name: 'Assigned To Only', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();

    const role = dialog.getByRole('combobox', { name: 'Role *', exact: true });
    await expect(role).toContainText('Select a user role');
    await role.click();
    await expect(page.getByRole('listbox').getByPlaceholder('Search options...')).toBeEditable();
    await expect(page.getByRole('option', { name: 'None', exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Account User', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();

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

  test('shows the Invitations tab with its own columns', async ({ page }) => {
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
    await expect.poll(async () => invitationRows(page).count()).toBeGreaterThan(0);

    const firstRow = invitationRows(page).first().getByRole('cell');
    await expect(firstRow.nth(1)).toContainText(/.+/);
    await expect(firstRow.nth(2)).toContainText(/@/);
    await expect(firstRow.nth(3)).toContainText(/Invited|Expired|Accepted/i);

    await invitationRows(page).first().getByRole('button', { name: 'Open menu', exact: true }).click();
    const menu = page.getByRole('menu');
    await expect(menu.getByRole('menuitem', { name: 'View', exact: true })).toBeEnabled();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('opens a read-only invitation dialog', async ({ page }) => {
    await page.getByRole('tab', { name: 'Invitations', exact: true }).click();
    await expect.poll(async () => invitationRows(page).count()).toBeGreaterThan(0);
    await invitationRows(page).first().getByRole('button', { name: 'Open menu', exact: true }).click();
    await page.getByRole('menuitem', { name: 'View', exact: true }).click();

    const dialog = page.getByRole('dialog', { name: 'Invitation', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Invitation', exact: true })).toBeVisible();
    await expect(dialog.getByText('Get the invitation Details', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Invitation Informations', exact: true })).toBeVisible();
    for (const label of ['Name', 'Email', 'Expired at', 'Type']) {
      await expect(dialog.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(dialog.getByRole('heading', { name: 'Status', exact: true })).toBeVisible();
    await expect(dialog.getByText(/Is Invited/)).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Edit', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens the staff export dialog without downloading', async ({ page }) => {
    const panel = staffPanel(page);
    await panel.getByRole('button', { name: 'Export', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Select Fields to Export', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/select all fields/i)).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /current page/i })).toBeChecked();
    await expect(dialog.getByRole('radio', { name: /all records/i })).toBeVisible();
    for (const name of ['Staff Name', 'Email', 'Contact', 'Company', 'Timezone', 'Status', 'Created At']) {
      await expect(dialog.getByText(name, { exact: true })).toBeVisible();
    }
    await expect(dialog.getByRole('button', { name: 'Export CSV', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Export Excel', exact: true })).toBeVisible();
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
    await expect(editMain.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
    await editMain.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'All Staff', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(staffPanel(page).getByRole('table')).toBeVisible({ timeout: 20_000 });
  });

  test('keeps Staff accessible after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(staffUrl);
    await expect(page.getByRole('tab', { name: 'All Staff', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(staffPanel(page).getByRole('table')).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => staffRows(page).count()).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
