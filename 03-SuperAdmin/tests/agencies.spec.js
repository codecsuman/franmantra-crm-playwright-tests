// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Agencies
// File: agencies.spec.js   |   Page: /business
// Run:  npm.cmd run test:admin-agencies -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open Agencies from the SuperAdmin navigation and check the list.
//   2. Search for an unmatched agency and clear the search.
//   3. Check the layout and column controls in View.
//   4. Open Invitation history and return to Agencies.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const agenciesUrl = new URL('/business', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('SuperAdmin Agencies', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to test the Agencies workspace.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.getByRole('button', { name: 'Agencies', exact: true }).click();
    await page.getByRole('link', { name: /^Agencies View all your Agencies lists/ }).click();
    await expect(page).toHaveURL(agenciesUrl);
    await expect(page.getByRole('tab', { name: 'Agencies', exact: true, selected: true }))
      .toBeVisible({ timeout: 20_000 });
  });

  test('shows the Agencies table and list controls', async ({ page }) => {
    const agencies = page.getByRole('tabpanel', { name: 'Agencies', exact: true });
    for (const name of ['Name', 'Address', 'Timezone', 'Created', 'Updated', 'Status', 'Actions']) {
      await expect(agencies.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(agencies.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
    for (const name of ['Add', 'Export', 'View']) {
      await expect(agencies.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(agencies.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  test('shows an empty state for an unmatched agency search', async ({ page }) => {
    const agencies = page.getByRole('tabpanel', { name: 'Agencies', exact: true });
    const search = agencies.getByRole('textbox', { name: 'Search records...', exact: true });
    await search.fill(`pw-${randomUUID()}`);
    await expect(agencies.getByRole('heading', { name: 'No records found', exact: true }))
      .toBeVisible({ timeout: 20_000 });
    await expect(agencies.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled();
    await search.clear();
    await expect(search).toHaveValue('');
  });

  test('opens the layout and column controls from View', async ({ page }) => {
    const agencies = page.getByRole('tabpanel', { name: 'Agencies', exact: true });
    await agencies.getByRole('button', { name: 'View', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'View', exact: true });
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toBeVisible();
    await expect(menu.getByText('Show and reorder columns', { exact: true })).toBeVisible();
    await expect(menu.getByRole('textbox', { name: 'Search fields...', exact: true })).toBeEditable();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('opens invitation history and returns to the Agencies table', async ({ page }) => {
    await page.getByRole('tab', { name: 'Invitation', exact: true }).click();
    const invitations = page.getByRole('tabpanel', { name: 'Invitation', exact: true });
    for (const name of ['Recipient Name', 'Email', 'Invitation Status', 'Created At', 'Expired At']) {
      await expect(invitations.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(invitations.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
    await expect(invitations.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();

    await page.getByRole('tab', { name: 'Agencies', exact: true }).click();
    const agencies = page.getByRole('tabpanel', { name: 'Agencies', exact: true });
    await expect(agencies.getByRole('columnheader', { name: 'Name', exact: true })).toBeVisible();
  });
});
