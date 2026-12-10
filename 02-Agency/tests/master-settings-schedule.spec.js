// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: Schedule
// File: master-settings-schedule.spec.js   |   Page: /setting?tab=schedule
// Run:  npm.cmd run test:agency-master-settings-schedule -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check that Emails opens first and all four channel tabs are available.
//   2. Check the different table columns for Emails, SMS, and WhatsApp.
//   3. Search for an unmatched email and check the empty state.
//   4. Switch to Social Posts and back to Emails.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';


const channelColumns = [
  { channel: 'Emails', columns: ['Subject', 'Recipient', 'Status', 'Scheduled At', 'Actions'] },
  { channel: 'SMS', columns: ['Message', 'Sender Phone Number', 'Receiver Phone Number', 'Status', 'Scheduled At', 'Actions'] },
  { channel: 'WhatsApp', columns: ['Message', 'WhatsApp Number', 'Receiver Phone Number', 'Status', 'Scheduled For', 'Actions'] },
];

const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';
const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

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


test.describe('Master account Schedule Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master schedule via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(new URL('/setting?tab=schedule', baseUrl).href, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('tab', { name: 'Emails', exact: true, selected: true }))
      .toBeVisible({ timeout: 20_000 });
  });

  test('lists the available channels and lets users switch to Social Posts', async ({ page }) => {
    const tabs = page.getByRole('main').getByRole('tablist');
    for (const name of ['Emails', 'SMS', 'WhatsApp', 'Social Posts']) {
      await expect(tabs.getByRole('tab', { name, exact: true })).toBeVisible();
    }
    await tabs.getByRole('tab', { name: 'Social Posts', exact: true }).click();
    await expect(tabs.getByRole('tab', { name: 'Social Posts', exact: true, selected: true })).toBeVisible();
    await tabs.getByRole('tab', { name: 'Emails', exact: true }).click();
    await expect(page.getByRole('tabpanel', { name: 'Emails', exact: true }).getByRole('table')).toBeVisible();
  });

  for (const { channel, columns } of channelColumns) {
    test(`shows the ${channel} table and controls`, async ({ page }) => {
      await page.getByRole('tab', { name: channel, exact: true }).click();
      const panel = page.getByRole('tabpanel', { name: channel, exact: true });
      for (const name of columns) {
        await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible();
      }
      await expect(panel.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
      await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible();
      await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
    });
  }

  test('shows an empty state for an unmatched scheduled email search', async ({ page }) => {
    const emails = page.getByRole('tabpanel', { name: 'Emails', exact: true });
    const search = emails.getByRole('textbox', { name: 'Search records...', exact: true });
    await search.fill(`pw-${randomUUID()}`);
    await expect(emails.getByRole('heading', { name: 'No records found', exact: true }))
      .toBeVisible({ timeout: 20_000 });
    await expect(emails.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled();
    await search.clear();
    await expect(search).toHaveValue('');
  });
});
