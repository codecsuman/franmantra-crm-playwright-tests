// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Market Place
// File: settings-market-place.spec.js   |   Page: /setting?tab=marketplace
// Run:  npm.cmd run test:admin-market-place -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as SuperAdmin and open Settings > Market Place.
//   2. Check the "Coming Soon" header and hero, the under-construction
//      message, and the Notify Me button.
//   3. Confirm the Settings sidebar modules still list Stripe Webhooks,
//      Plans, Permission, Update, Templates, Logs, Operations, Market Place.
//   4. Move to Operations from the sidebar and back to Market Place.
//   5. Click Notify Me and confirm it is a placeholder: the URL, page, and
//      button stay the same and no dialog opens.
//   6. Refresh and confirm the Market Place tab and session stay.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const marketplaceUrl = new URL('/setting?tab=marketplace', baseUrl).href;
const operationsUrl = new URL('/setting?tab=operations', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

const comingSoonMessage = "Our website is under construction. We'll be here soon with a new experience.";
const settingsModules = ['Stripe Webhooks', 'Plans', 'Permission', 'Update', 'Templates', 'Logs', 'Operations', 'Market Place'];

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function comingSoonHeadings(page) {
  return page.getByRole('heading', { name: 'Coming Soon', exact: true });
}

/** @param {import('@playwright/test').Page} page */
function settingsSidebar(page) {
  return page.locator('aside');
}

/** @param {import('@playwright/test').Page} page */
function notifyButton(page) {
  return page.getByRole('button', { name: 'Notify Me', exact: true });
}

test.describe('SuperAdmin Market Place', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to test the Market Place settings page.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(marketplaceUrl);
    await expect(page).toHaveURL(marketplaceUrl);
    await expect(page.getByText(comingSoonMessage, { exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows the Market Place coming soon page and Notify Me', async ({ page }) => {
    const headings = comingSoonHeadings(page);
    await expect(headings).toHaveCount(2);
    await expect(headings.first()).toBeVisible();
    await expect(headings.last()).toBeVisible();
    await expect(page.getByText(comingSoonMessage, { exact: true })).toBeVisible();
    await expect(notifyButton(page)).toBeVisible();
    await expect(notifyButton(page)).toBeEnabled();
    await expect(settingsSidebar(page).getByText('Market Place', { exact: true })).toBeVisible();
  });

  test('lists the settings sidebar modules', async ({ page }) => {
    const sidebar = settingsSidebar(page);
    for (const name of settingsModules) {
      await expect(sidebar.getByText(name, { exact: true })).toBeVisible();
    }
  });

  test('moves to Operations from the sidebar and back to Market Place', async ({ page }) => {
    const sidebar = settingsSidebar(page);
    await sidebar.getByText('Operations', { exact: true }).click();
    await expect(page).toHaveURL(operationsUrl);
    await expect(page.getByRole('heading', { name: 'Operations', exact: true, level: 1 })).toBeVisible();

    await sidebar.getByText('Market Place', { exact: true }).click();
    await expect(page).toHaveURL(marketplaceUrl);
    await expect(comingSoonHeadings(page)).toHaveCount(2);
    await expect(page.getByText(comingSoonMessage, { exact: true })).toBeVisible();
  });

  test('keeps the placeholder page when Notify Me is clicked', async ({ page }) => {
    await notifyButton(page).click();
    await expect(page).toHaveURL(marketplaceUrl);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(comingSoonHeadings(page)).toHaveCount(2);
    await expect(page.getByText(comingSoonMessage, { exact: true })).toBeVisible();
    await expect(notifyButton(page)).toBeVisible();
  });

  test('keeps the Market Place tab and session after reload', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(marketplaceUrl);
    await expect(comingSoonHeadings(page)).toHaveCount(2);
    await expect(page.getByText(comingSoonMessage, { exact: true })).toBeVisible();
    await expect(notifyButton(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
