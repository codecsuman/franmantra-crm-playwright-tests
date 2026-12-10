// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Stripe Webhooks
// File: stripe-webhooks.spec.js   |   Page: /setting?tab=stripeWebhooks
// Run:  npm.cmd run test:admin-stripe-webhooks -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as SuperAdmin and open Settings > Stripe Webhooks.
//   2. Check the heading, description, Preview setup button, and the Settings
//      sidebar modules (Plans, Permission, Update, Templates, Logs, Operations,
//      Market Place).
//   3. Move to Plans and back to Stripe Webhooks from the sidebar.
//   4. Expand Preview setup and check the Platform and Connect sections, the
//      test/live mode, endpoint URLs and IDs, the hidden signing secret, and
//      the Update webhook control. Do not click Update webhook.
//   5. Refresh and confirm the Stripe Webhooks tab stays selected and the
//      preview collapses again.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const stripeWebhooksUrl = new URL('/setting?tab=stripeWebhooks', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

const settingsModules = ['Stripe Webhooks', 'Plans', 'Permission', 'Update', 'Templates', 'Logs', 'Operations', 'Market Place'];

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function stripeHeading(page) {
  return page.getByRole('heading', { name: 'Stripe Webhooks', exact: true, level: 1 });
}

/** @param {import('@playwright/test').Page} page */
function settingsSidebar(page) {
  return page.locator('aside');
}

test.describe('SuperAdmin Stripe Webhooks', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to test the Stripe Webhooks settings page.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(stripeWebhooksUrl);
    await expect(page).toHaveURL(stripeWebhooksUrl);
    await expect(stripeHeading(page)).toBeVisible({ timeout: 20_000 });
  });

  test('shows the Stripe Webhooks settings page and sidebar modules', async ({ page }) => {
    await expect(page.getByText('Use Preview setup to check the Platform and Connect webhook endpoints.', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Preview setup', exact: true })).toBeEnabled();

    const sidebar = settingsSidebar(page);
    for (const name of settingsModules) {
      await expect(sidebar.getByText(name, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole('heading', { name: 'Platform', exact: true })).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Connect', exact: true })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Update webhook', exact: true })).toBeHidden();
  });

  test('moves between settings modules and returns to Stripe Webhooks', async ({ page }) => {
    const sidebar = settingsSidebar(page);
    await sidebar.getByText('Plans', { exact: true }).click();
    await expect(page).toHaveURL(new URL('/setting?tab=plans', baseUrl).href);
    await expect(page.getByRole('heading', { name: 'Plans', exact: true, level: 4 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible();

    await sidebar.getByText('Stripe Webhooks', { exact: true }).click();
    await expect(page).toHaveURL(stripeWebhooksUrl);
    await expect(stripeHeading(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Preview setup', exact: true })).toBeVisible();
  });

  test('previews the Platform and Connect webhook setup without exposing the secret', async ({ page }) => {
    await page.getByRole('button', { name: 'Preview setup', exact: true }).click();

    for (const name of ['Platform', 'Connect']) {
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible({ timeout: 20_000 });
    }
    await expect(page.getByText(/^(?:Test|Live) mode$/)).toBeVisible();
    await expect(page.getByText(/^acct_[A-Za-z0-9]+$/)).toBeVisible();
    await expect(page.getByText(/\/communication\/stripe-status/).first()).toBeVisible();
    await expect(page.getByText(/\/communication\/stripe-connect-status/).first()).toBeVisible();
    await expect(page.getByText(/^we_[A-Za-z0-9]+ · /).first()).toBeVisible();

    for (const label of ['Endpoint', 'Signing secret', 'Last verified delivery']) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
    }
    await expect(page.getByText('Stored securely', { exact: true }).first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText('whsec_');

    const update = page.getByRole('button', { name: 'Update webhook', exact: true });
    await expect(update).toBeVisible();
    await expect(update).toBeEnabled();
  });

  test('keeps the Stripe Webhooks tab and resets the preview after refresh', async ({ page }) => {
    await page.getByRole('button', { name: 'Preview setup', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Platform', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Update webhook', exact: true })).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(stripeWebhooksUrl);
    await expect(stripeHeading(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Preview setup', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Platform', exact: true })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Update webhook', exact: true })).toBeHidden();
  });
});
