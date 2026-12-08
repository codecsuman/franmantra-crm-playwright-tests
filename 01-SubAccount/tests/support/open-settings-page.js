// @ts-check
// Shared helper used by the Settings specs to log in and open a settings tab.
import { expect, test } from '@playwright/test'; // Playwright assertions + test utilities

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com'; // Base site URL (override with FRANMANTRA_URL)
const email = process.env.FRANMANTRA_EMAIL || ''; // Login email from .env
const password = process.env.FRANMANTRA_PASSWORD || ''; // Login password from .env

/**
 * Logs in and navigates to /setting?tab=<tab> using the matching sidebar link.
 * @param {import('@playwright/test').Page} page // Playwright page object
 * @param {string} tab // Value for the ?tab= query parameter (e.g. 'billing')
 * @param {string} linkName // Accessible name of the sidebar settings link
 */
export async function openSettingsPage(page, tab, linkName) { // Declare/export the helper
  test.skip(!email || !password, 'Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD to run Settings tests.'); // Skip cleanly if credentials are missing

  const settingsUrl = new URL('/setting', baseUrl); // Build the settings URL from the base
  settingsUrl.searchParams.set('tab', tab); // Set the requested tab (e.g. ?tab=billing)
  await page.goto(new URL('/login', baseUrl).href); // 1) Open the login page
  await page.locator('input[name="email"]').fill(email); // 2) Type the email
  await page.getByRole('button', { name: 'Proceed', exact: true }).click(); // 3) Advance to password step
  await page.locator('input[name="password"]').fill(password); // 4) Type the password
  await page.getByRole('button', { name: 'Sign in', exact: true }).click(); // 5) Sign in
  await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
  await page.getByRole('link', { name: linkName, exact: true }) // 7) Find the settings link by name...
    .and(page.locator(`a[href="${settingsUrl.pathname}${settingsUrl.search}"]`)).click(); // ...AND matching href, then click it
  await expect(page).toHaveURL(settingsUrl.href); // 8) Confirm we are on the expected settings tab
}
