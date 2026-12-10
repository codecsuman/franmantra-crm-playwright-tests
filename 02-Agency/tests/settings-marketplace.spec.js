// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Settings: Marketplace
// File: settings-marketplace.spec.js   |   Page: /setting?tab=marketplace
// Run:  npm.cmd run test:agency-settings-marketplace -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Settings > Marketplace.
//   2. Check the "Coming Soon" headings, the under-construction
//      message, and the Notify Me button.
//   3. Confirm the Settings sidebar still lists Business, Roles,
//      Billing, Customer Billing, Franmantra AI, LMS, Staff,
//      Profile, All Connections, Logs, Marketplace, Update.
//   4. Move to Logs from the sidebar and back to Marketplace.
//   5. Click Notify Me and confirm it is a placeholder: the URL and
//      page stay the same and no dialog opens.
//   6. Refresh and confirm the Marketplace tab and session stay.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const marketplaceUrl = new URL('/setting?tab=marketplace', baseUrl).href;
const logsUrl = new URL('/setting?tab=logs', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

const comingSoonMessage = "Our website is under construction. We'll be here soon with a new experience.";
const settingsModules = ['Business', 'Roles', 'Billing', 'Customer Billing', 'Franmantra AI', 'LMS', 'Staff', 'Profile', 'All Connections', 'Logs', 'Marketplace', 'Update'];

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

test.describe('Agency Market Place', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency Marketplace.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(marketplaceUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(marketplaceUrl);
    await expect(page.getByText(comingSoonMessage, { exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows the Marketplace coming soon page and Notify Me', async ({ page }) => {
    const headings = comingSoonHeadings(page);
    await expect(headings).toHaveCount(2);
    await expect(headings.first()).toBeVisible();
    await expect(headings.last()).toBeVisible();
    await expect(page.getByText(comingSoonMessage, { exact: true })).toBeVisible();
    await expect(notifyButton(page)).toBeVisible();
    await expect(notifyButton(page)).toBeEnabled();
    await expect(settingsSidebar(page).getByText('Marketplace', { exact: true })).toBeVisible();
  });

  test('lists the agency settings sidebar modules', async ({ page }) => {
    const sidebar = settingsSidebar(page);
    for (const name of settingsModules) {
      await expect(sidebar.getByText(name, { exact: true })).toBeVisible();
    }
  });

  test('moves to Logs from the sidebar and back to Marketplace', async ({ page }) => {
    const sidebar = settingsSidebar(page);
    await sidebar.getByText('Logs', { exact: true }).click();
    await expect(page).toHaveURL(logsUrl);
    await expect(page.getByRole('heading', { name: 'Agency Dashboard', level: 2 })).toBeVisible({ timeout: 20_000 });

    await sidebar.getByText('Marketplace', { exact: true }).click();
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

  test('keeps the Marketplace tab and session after reload', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(marketplaceUrl);
    await expect(comingSoonHeadings(page)).toHaveCount(2);
    await expect(page.getByText(comingSoonMessage, { exact: true })).toBeVisible();
    await expect(notifyButton(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
