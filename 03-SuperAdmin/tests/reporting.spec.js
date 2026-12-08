// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Reporting
// File: reporting.spec.js   |   Page: /reporting
// Run:  npm.cmd run test:admin-reporting -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as SuperAdmin, open Reporting > Agency Reports, and check the
//      list columns and toolbar.
//   2. Open Add > Create Agency Report and check the optional title, modules,
//      dates, subaccount, and notification defaults.
//   3. Cancel the draft without generating the report, then reopen to confirm
//      the title resets.
//   4. Open a report's row Actions menu and check the View entry.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const reportingUrl = new URL('/reporting', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

const modules = ['contacts', 'leads', 'communications', 'pipeline', 'appointments', 'workflow', 'shared'];

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('SuperAdmin Reporting', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to test the Reporting workspace.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(reportingUrl);
    await expect(page).toHaveURL(reportingUrl);
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows the Agency Reports table, columns and toolbar', async ({ page }) => {
    await expect(page.getByText('Reporting', { exact: true }).first()).toBeVisible();
    for (const name of ['Title', 'Date From', 'Date To', 'Modules', 'Status', 'Requested By', 'Created', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
    for (const name of ['Add', 'Export', 'View']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  test('opens the Create Agency Report form and discards the draft on cancel', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Create Agency Report', { exact: true })).toBeVisible();
    const title = dialog.getByPlaceholder('e.g., Monthly Leads Report', { exact: true });
    await expect(title).toBeEditable();

    for (const name of modules) {
      await expect(dialog.getByText(name, { exact: true })).toBeVisible();
    }
    await expect(dialog.getByText(/From Date/).first()).toBeVisible();
    await expect(dialog.getByText(/To Date/).first()).toBeVisible();
    await expect(dialog.getByRole('switch', { name: 'Apply to All Subaccounts', exact: true })).toBeChecked();
    await expect(dialog.getByRole('switch', { name: 'Email Notification', exact: true })).toBeChecked();
    await expect(dialog.getByText('Email Recipients', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Generate Report', exact: true })).toBeVisible();

    await title.fill('PW agency reporting draft');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(title).toHaveValue('');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens a report row Actions menu', async ({ page }) => {
    const rowMenus = page.getByRole('button', { name: 'Open menu', exact: true });
    test.skip((await rowMenus.count()) === 0, 'No generated agency reports are available to open.');
    await rowMenus.first().click();
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'View', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });
});
