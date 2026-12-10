// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/change-password.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SubAccount Change Password
// File: change-password.spec.js   |   Page: /setting?tab=profile
// Run:  npm.cmd run test:sub-change-password -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open Profile > Edit Profile > Password and check the masked fields.
//   2. Enter fake draft values and cancel without pressing Change.
//   3. Check the fields on reopen and after a refresh.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl } from '../../test-support/authentication';
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const profileUrl = new URL('/setting?tab=profile', baseUrl).href;
const email = agencyEmail;
const password = agencyPassword;

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('SubAccount Change Password', () => {
  test.setTimeout(180_000);
  test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');

  test.beforeEach(async ({ page }) => {
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.goto(profileUrl, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Edit Profile', exact: true }).click();
    await page.getByRole('button', { name: 'Password', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Change Password', exact: true })).toBeVisible();
  });

  test('shows masked current, new, and confirmation fields', async ({ page }) => {
    const dialog = page.getByRole('dialog', { name: 'Change Password', exact: true });
    for (const field of ['Current Password *', 'New Password *', 'Confirm New Password *']) {
      await expect(dialog.getByText(field, { exact: true })).toBeVisible();
    }
    await expect(dialog.locator('input[type="password"]')).toHaveCount(3);
    for (const field of await dialog.locator('input[type="password"]').all()) {
      await expect(field).toBeEditable();
      await expect(field).toHaveValue('');
    }
    await expect(dialog.getByRole('button', { name: 'Change', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('clears a canceled password draft and leaves no values after refresh', async ({ page }) => {
    const open = page.getByRole('button', { name: 'Password', exact: true });
    const dialog = page.getByRole('dialog', { name: 'Change Password', exact: true });
    const fields = dialog.locator('input[type="password"]');
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
    await fields.nth(0).fill('Fake-Current-Draft-123!');
    await fields.nth(1).fill('Fake-New-Draft-987!');
    await fields.nth(2).fill('Fake-New-Draft-987!');
    await cancel.click();
    await expect(dialog).toBeHidden();

    await open.click();
    const reopened = await fields.evaluateAll(inputs =>
      inputs.map(input => /** @type {HTMLInputElement} */ (input).value === ''));
    await cancel.click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Edit Profile', exact: true }).click();
    await open.click();
    await expect(fields).toHaveCount(3);
    for (const field of await fields.all()) {
      await expect(field).toHaveValue('');
    }
    await cancel.click();

    test.fail(true, 'UAT retains canceled Change Password fields when reopened before a refresh.');
    expect(reopened, 'Cancel should clear all password fields immediately').toEqual([true, true, true]);
  });
});
