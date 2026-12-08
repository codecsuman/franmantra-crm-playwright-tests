// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SubAccount Signup Invitation
// File: subaccount-invitation.spec.js   |   Entry: Agency > Sub Accounts
// Run:  npm.cmd run test:sub-signup -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as Agency and open Sub Accounts > Create Sub Accounts.
//   2. Check the recipient fields and default Not billed option.
//   3. Enter a fake recipient, close, and reopen to check the form resets.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { signInWithPassword } from '../../test-support/authentication';

const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
async function openInvite(page) {
  await page.getByRole('button', { name: 'Sub Accounts', exact: true }).click();
  await page.getByRole('link', { name: /^Create Sub Accounts\b/ }).click();
  return page.getByRole('dialog', { name: 'Sub-Account Invitation', exact: true });
}

test.describe('SubAccount signup invitation from Agency', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set Agency UAT credentials to verify the SubAccount invitation.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
  });

  test('checks invitation fields and billing defaults, then discards the draft', async ({ page }) => {
    const dialog = await openInvite(page);
    const name = dialog.getByPlaceholder('eg. John Doe', { exact: true });
    const address = dialog.getByPlaceholder('eg. john@example.com', { exact: true });
    const billed = dialog.getByRole('radio', { name: 'Billed', exact: true });
    const notBilled = dialog.getByRole('radio', { name: 'Not billed', exact: true });
    const close = dialog.getByRole('button', { name: 'Close', exact: true });

    await expect(notBilled).toBeChecked();
    await expect(billed).not.toBeChecked();
    await expect(dialog.getByRole('button', { name: 'Send Invite', exact: true })).toBeVisible();
    await name.fill('PW SubAccount Recipient');
    await address.fill(`pw-${randomUUID()}@example.com`);
    await close.click();
    await expect(dialog).toBeHidden();

    await openInvite(page);
    await expect(name).toHaveValue('');
    await expect(address).toHaveValue('');
    await expect(notBilled).toBeChecked();
    await close.click();
  });
});
