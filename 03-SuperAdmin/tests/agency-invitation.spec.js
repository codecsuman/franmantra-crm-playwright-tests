// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Signup Invitation
// File: agency-invitation.spec.js   |   Page: /business
// Run:  npm.cmd run test:agency-signup -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as SuperAdmin and open Agencies > Create Agencies.
//   2. Check the recipient, email, plan, and Send Invite controls.
//   3. Enter a fake recipient, close, and reopen to check the form resets.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const agenciesUrl = new URL('/business', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
async function openInvite(page) {
  await page.getByRole('button', { name: 'Agencies', exact: true }).click();
  await page.getByRole('link', { name: /^Create Agencies\b/ }).click();
  await expect(page).toHaveURL(agenciesUrl);
  return page.getByRole('dialog', { name: 'Agency Invitation', exact: true });
}

test.describe('Agency signup invitation from SuperAdmin', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to verify the Agency invitation.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
  });

  test('checks the required invitation controls and discards the draft', async ({ page }) => {
    const dialog = await openInvite(page);
    const name = dialog.getByPlaceholder('eg. John Doe', { exact: true });
    const address = dialog.getByPlaceholder('eg. john@example.com', { exact: true });
    const send = dialog.getByRole('button', { name: 'Send Invite', exact: true });
    const close = dialog.getByRole('button', { name: 'Close', exact: true });

    await expect(dialog.getByRole('combobox', { name: 'Plan *', exact: true })).toContainText('Select a plan');
    await expect(dialog.getByRole('heading', { name: 'Modules (0)', exact: true })).toBeVisible();
    await expect(send).toBeDisabled();
    await name.fill('PW Agency Recipient');
    await address.fill(`pw-${randomUUID()}@example.com`);
    await expect(send).toBeDisabled();
    await close.click();
    await expect(dialog).toBeHidden();

    await openInvite(page);
    await expect(name).toHaveValue('');
    await expect(address).toHaveValue('');
    await expect(send).toBeDisabled();
    await close.click();
  });
});
