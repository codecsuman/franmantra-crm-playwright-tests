// @ts-check
// ---------------------------------------------------------------------------
// SAMPLE CHECK — same checks as 01-SubAccount/tests/example.spec.js
// Setup: Playwright sample only; it does not touch FranMantra.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Example (not FranMantra)
// File: example.spec.js   |   Page: https://playwright.dev
// Run:  npx.cmd playwright test 01-SubAccount/tests/example.spec.js --project=subaccount --workers=1
// This is Playwright's default sample test. It does not touch FranMantra;
// ignore or remove it if you only want the CRM tests.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)

test('has title', async ({ page }) => { // Test 1: the page title contains "Playwright"
  await page.goto('https://playwright.dev/'); // Open the Playwright website

  // Expect a title "to contain" a substring.
  await expect(page).toHaveTitle(/Playwright/); // Assert the browser tab title matches /Playwright/
});

test('get started link', async ({ page }) => { // Test 2: the "Get started" link works
  await page.goto('https://playwright.dev/'); // Open the Playwright website again

  // Click the get started link.
  await page.getByRole('link', { name: 'Get started' }).click(); // Click the Get started link

  // Expects page to have a heading with the name of Installation.
  await expect(page.getByRole('heading', { name: 'Installation' })).toBeVisible(); // The Installation heading appears
});
