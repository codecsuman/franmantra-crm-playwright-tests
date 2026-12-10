// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/dashboard.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Dashboard (home / KPI overview)
// File: dashboard.spec.js   |   Page: /
// Run:  npm.cmd run test:dashboard -- --headed
//
// This file is fully commented as a teaching example: every line is explained
// so you can copy the pattern when you add your own tests.
//
// What this test does (repeat by hand):
//   1. Log in and check the signed-in user, organization and navigation links.
//   2. Check the KPI region and the three insight sections.
//   3. Switch the opportunity status chart between Donut and Bar.
//   4. Cancel a date-range edit, then apply a new range.
//   5. Open Manage cards and close without saving.
//   6. Open Contacts and return to the Dashboard.
//   7. Refresh and confirm you stay signed in.
// Notes:
//   - Needs FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD in .env.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const homeUrl = 'https://uat.franmantra.com/'; // The FranMantra UAT home URL (dashboard)
const email = agencyEmail; // Login email from .env (empty if not set)
const password = agencyPassword; // Login password from .env (empty if not set)
const dashboardName = 'PAS Digital Technology dashboard'; // Exact dashboard heading for this workspace
const dateRangeName = /^[A-Z][a-z]{2} \d{1,2}, \d{4} - [A-Z][a-z]{2} \d{1,2}, \d{4}$/; // Pattern for the date-range button text, e.g. "Nov 1, 2026 - Nov 30, 2026"

// Authentication runs in each isolated browser context.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording so credentials are never saved

test.describe('PAS Digital Technology dashboard', () => { // Group all dashboard checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test on slow UAT

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open the dashboard
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 }); // 6) Wait until we are on the home URL
    await expect(page.getByRole('heading', { name: dashboardName, exact: true })).toBeVisible({ timeout: 30_000 }); // 7) Wait for the dashboard heading
  });

  test('loads the correct user, organization and module navigation', async ({ page }) => { // Test: user + org + nav
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Account menu shows your email
    await expect(page.getByRole('button', { // The organization switcher...
      name: 'Switch organization, current organization: PAS Digital Technology', exact: true, // ...names the current org
    })).toBeVisible(); // ...and is visible

    const navigation = page.getByRole('navigation'); // The main navigation area
    for (const [name, href] of Object.entries({ // Loop over each module and its expected path
      Dashboard: '/', Accounts: '/accounts', Contacts: '/contacts', Workflow: '/workflow', // First row of modules
      Pipeline: '/pipeline', Tasks: '/tasks', Calendar: '/calendar', Reports: '/reports', // Second row of modules
    })) {
      const link = navigation.getByRole('link', { name, exact: true }); // Find the link by its name
      await expect(link).toBeVisible(); // The link is visible
      await expect(link).toHaveAttribute('href', href); // Its href matches the expected path
    }
  });

  test('displays KPI summaries and the three insight sections', async ({ page }) => { // Test: KPI + insights
    const indicators = page.getByRole('region', { name: 'Key performance indicators', exact: true }); // The KPI region
    for (const label of ['Total leads', 'Winning deals', 'Open sales value', 'Win rate']) { // Each KPI label
      await expect(indicators.getByText(label, { exact: true })).toBeVisible(); // Must be visible in the KPI region
    }
    for (const name of ['What is happening?', 'Where is the problem?', 'Why is it happening?']) { // The three insight sections
      await expect(page.getByRole('region', { name, exact: true })).toBeVisible(); // Each section is visible
    }
    await expect(page.getByRole('heading', { name: 'New Opportunity Status', exact: true })).toBeVisible(); // Chart heading 1
    await expect(page.getByRole('heading', { name: 'Opportunity Source Report', exact: true })).toBeVisible(); // Chart heading 2
  });

  test('switches opportunity status between donut and bar charts', async ({ page }) => { // Test: chart tabs
    const section = page.getByRole('region', { name: 'What is happening?', exact: true }); // The section holding the chart
    await section.getByRole('tab', { name: 'Donut', exact: true }).click(); // Click the Donut tab
    await expect(section.getByRole('tab', { name: 'Donut', exact: true })).toHaveAttribute('aria-selected', 'true'); // Donut is selected
    await expect(section.getByRole('tabpanel', { name: 'Donut', exact: true })).toBeVisible(); // Donut panel is shown
    await section.getByRole('tab', { name: 'Bar Chart', exact: true }).click(); // Click the Bar Chart tab
    await expect(section.getByRole('tab', { name: 'Bar Chart', exact: true })).toHaveAttribute('aria-selected', 'true'); // Bar Chart is selected
    await expect(section.getByRole('tabpanel', { name: 'Bar Chart', exact: true })).toBeVisible(); // Bar Chart panel is shown
  });

  test('cancels a date range edit and preserves the displayed range', async ({ page }) => { // Test: cancel date range
    const rangeButton = page.getByRole('main').getByRole('button', { name: dateRangeName }); // The date-range button inside main
    const originalRange = await rangeButton.innerText(); // Remember the current range text
    await rangeButton.click(); // Open the range dialog
    const dialog = page.getByRole('dialog'); // The range dialog
    await dialog.getByRole('button', { name: 'Yesterday', exact: true }).click(); // Choose Yesterday (do not apply yet)
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Click Cancel
    await expect(dialog).toBeHidden(); // Dialog closes
    await expect(rangeButton).toHaveText(originalRange); // Original range is unchanged
  });

  test('applies a different reporting window', async ({ page }) => { // Test: apply date range
    const rangeButton = page.getByRole('main').getByRole('button', { name: dateRangeName }); // The date-range button
    const originalRange = await rangeButton.innerText(); // Remember the current range
    await rangeButton.click(); // Open the range dialog
    const dialog = page.getByRole('dialog'); // The range dialog
    await dialog.getByRole('button', { name: 'Yesterday', exact: true }).click(); // Choose Yesterday
    await dialog.getByRole('button', { name: 'Update', exact: true }).click(); // Click Update to apply
    await expect(dialog).toBeHidden(); // Dialog closes
    await expect(rangeButton).not.toHaveText(originalRange); // The range text changed
    await expect(page.getByRole('region', { name: 'Key performance indicators', exact: true })).toBeVisible(); // KPIs still load
  });

  test('opens card settings and closes them without saving', async ({ page }) => { // Test: Manage cards
    await page.getByRole('button', { name: 'Manage cards', exact: true }).click(); // Click Manage cards
    const dialog = page.getByRole('dialog', { name: 'Manage dashboard cards', exact: true }); // The card settings dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByRole('heading', { name: 'Available cards', exact: true })).toBeVisible(); // Available cards heading
    await expect(dialog.getByRole('heading', { name: 'New Opportunity Status', exact: true })).toBeVisible(); // A sample card heading
    await expect(dialog.getByRole('button', { name: 'Save changes', exact: true })).toBeDisabled(); // Save disabled until changes
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog closes
    await expect(page.getByRole('heading', { name: dashboardName, exact: true })).toBeVisible(); // Dashboard still shown
  });

  test('opens Contacts and returns to the dashboard', async ({ page }) => { // Test: nav away and back
    const navigation = page.getByRole('navigation'); // The main navigation
    await navigation.getByRole('link', { name: 'Contacts', exact: true }).click(); // Go to Contacts
    await expect(page).toHaveURL(`${homeUrl}contacts`); // URL is /contacts
    await navigation.getByRole('link', { name: 'Dashboard', exact: true }).click(); // Go back to Dashboard
    await expect(page).toHaveURL(homeUrl); // URL is home again
    await expect(page.getByRole('heading', { name: dashboardName, exact: true })).toBeVisible({ timeout: 20_000 }); // Dashboard heading is back
  });

  test('keeps the signed-in dashboard available after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page.getByRole('heading', { name: dashboardName, exact: true })).toBeVisible({ timeout: 30_000 }); // Dashboard heading returns
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in as you
    await expect(page).toHaveURL(homeUrl); // Still on the home URL
  });
});
