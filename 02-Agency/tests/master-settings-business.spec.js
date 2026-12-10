// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Business
// File: master-settings-business.spec.js   |   Page: /setting?tab=business
// Run:  npm.cmd run test:agency-master-settings-business -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Business Details profile form; Business Appearance, Navigation Settings,
//      Phone Numbers, Territory Settings tabs.
//   2. Switching tabs updates the URL (sub-tab=...) and the panel.
//   3. Appearance branding controls; Navigation drag/move controls.
//   4. Phone Numbers empty state; Territory routing off by default.
//   5. Connect Brand Domain dialog opens and closes without change.
//   6. Refresh keeps settings and the business name.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';

const loginUrl = 'https://uat.franmantra.com/login';
const homeUrl = 'https://uat.franmantra.com/';
const businessUrl = `${homeUrl}setting?tab=business`;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';

test.use({ trace: 'off', video: 'off', screenshot: 'off' });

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


function businessPanel(page) {
  return page.getByRole('tabpanel', { name: 'Business Details', exact: true });
}

function appearancePanel(page) {
  return page.getByRole('tabpanel', { name: 'Business Appearance', exact: true });
}

function navigationPanel(page) {
  return page.getByRole('tabpanel', { name: 'Navigation Settings', exact: true });
}

function phonePanel(page) {
  return page.getByRole('tabpanel', { name: 'Phone Numbers', exact: true });
}

function territoryPanel(page) {
  return page.getByRole('tabpanel', { name: 'Territory Settings', exact: true });
}

function brandDomainDialog(page) {
  return page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Custom Domain', exact: true }) });
}

test.describe('FranMantra Business Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master business via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(businessUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(businessUrl);
    await expect(page.getByRole('tab', { name: 'Business Details', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(businessPanel(page)).toBeVisible({ timeout: 20_000 });
  });

  test('shows the business tabs and the profile form', async ({ page }) => {
    for (const name of ['Business Details', 'Business Appearance', 'Navigation Settings', 'Phone Numbers', 'Territory Settings']) {
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
    }

    const panel = businessPanel(page);
    await expect(panel.getByText('Business profile', { exact: true })).toBeVisible();
    await expect(panel.getByText('Up to date', { exact: true })).toBeVisible();

    const nameInput = panel.getByPlaceholder('eg. Sunshine Bakery', { exact: true });
    await expect(nameInput).toHaveValue(/.+/, { timeout: 20_000 });
    const businessName = await nameInput.inputValue();
    await expect(panel.getByRole('heading', { level: 2, name: businessName, exact: true })).toBeVisible();

    for (const heading of ['How customers recognize you', 'Where this business operates', 'What your business does', 'Extend your brand beyond the CRM']) {
      await expect(panel.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    }

    await expect(panel.getByPlaceholder('eg. Sunshine Bakery', { exact: true })).toHaveValue(businessName);
    await expect(panel.getByPlaceholder('eg. Sunshine Bakery LLC')).toBeEditable();
    await expect(panel.getByPlaceholder('eg.contact@sunshinebakery.com')).toHaveValue(/@/);
    await expect(panel.locator('input[type="tel"]')).toHaveValue(/.+/);
    await expect(panel.getByPlaceholder('eg. John Smith')).toBeEditable();
    await expect(panel.getByPlaceholder('eg.www.sunshinebakery.com')).toBeEditable();
    await expect(panel.getByPlaceholder('e.g., 123 Main St, Suite 200')).toBeEditable();
    await expect(panel.getByPlaceholder('eg. 78701')).toBeEditable();
    await expect(panel.getByPlaceholder('Describe your business in a few words')).toBeEditable();

    for (const name of ['Country *', 'State *', 'City *', 'Timezone *', 'Business Niche', 'Business Type', 'Business Industry', 'Number of Employees']) {
      await expect(panel.getByRole('combobox', { name, exact: true })).toBeVisible();
    }

    await expect(panel.getByText('Web Key', { exact: true })).toBeVisible();
    await expect(panel.locator('input[disabled]')).toHaveValue(/^[0-9a-f-]{36}$/);

    const switches = panel.getByRole('switch');
    await expect(switches).toHaveCount(2);
    await expect(panel.getByText('Link Shortener', { exact: true })).toBeVisible();
    await expect(panel.getByText('Link Manager', { exact: true })).toBeVisible();

    await expect(panel.getByText('No brand domain connected yet', { exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Connect Brand Domain', exact: true })).toBeEnabled();
  });

  test('switches between the business settings tabs', async ({ page }) => {
    await page.getByRole('tab', { name: 'Business Appearance', exact: true }).click();
    await expect(page).toHaveURL(/sub-tab=appearance/);
    await expect(page.getByRole('tab', { name: 'Business Appearance', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(appearancePanel(page).getByRole('heading', { name: 'Business Appearance', exact: true })).toBeVisible();

    await page.getByRole('tab', { name: 'Navigation Settings', exact: true }).click();
    await expect(page).toHaveURL(/sub-tab=navbar/);
    await expect(page.getByRole('tab', { name: 'Navigation Settings', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(navigationPanel(page).getByRole('heading', { name: 'Navigation Settings', exact: true })).toBeVisible();

    await page.getByRole('tab', { name: 'Phone Numbers', exact: true }).click();
    await expect(page).toHaveURL(/sub-tab=phone-number/);
    await expect(page.getByRole('tab', { name: 'Phone Numbers', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(phonePanel(page).getByRole('button', { name: 'Add', exact: true })).toBeVisible();

    await page.getByRole('tab', { name: 'Territory Settings', exact: true }).click();
    await expect(page).toHaveURL(/sub-tab=territory/);
    await expect(page.getByRole('tab', { name: 'Territory Settings', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(territoryPanel(page).getByRole('heading', { name: 'Territory settings', exact: true })).toBeVisible();

    await page.getByRole('tab', { name: 'Business Details', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Business Details', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(businessPanel(page).getByPlaceholder('eg. Sunshine Bakery', { exact: true })).toBeVisible();
  });

  test('shows the business appearance branding controls', async ({ page }) => {
    await page.getByRole('tab', { name: 'Business Appearance', exact: true }).click();
    const panel = appearancePanel(page);
    await expect(panel.getByRole('heading', { name: 'Business Appearance', exact: true })).toBeVisible();
    await expect(panel.getByText('Brand system', { exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Save changes', exact: true })).toBeDisabled();

    await expect(panel.getByRole('heading', { name: 'Light Theme Logo', exact: true })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Dark Theme Logo', exact: true })).toBeVisible();
    for (const name of ['Upload light theme logo', 'Remove light theme logo', 'Upload dark theme logo', 'Remove dark theme logo', 'Upload favicon', 'Remove favicon']) {
      await expect(panel.getByRole('button', { name, exact: true })).toBeVisible();
    }

    await expect(panel.getByPlaceholder('Enter your page title (e.g., PAS Digital Technology)')).toBeEditable();
    await expect(panel.getByText('Favicon', { exact: true })).toBeVisible();
    await expect(panel.getByText('Page title', { exact: true })).toBeVisible();
    await expect(panel.getByText(/Selected color/i)).toBeVisible();
    await expect(panel.getByRole('radio')).toHaveCount(6);
    await expect(panel.getByRole('radio', { checked: true })).toHaveCount(1);
  });

  test('shows the navigation setup and ordering controls', async ({ page }) => {
    await page.getByRole('tab', { name: 'Navigation Settings', exact: true }).click();
    const panel = navigationPanel(page);
    await expect(panel.getByRole('heading', { name: 'Navigation Settings', exact: true })).toBeVisible();
    await expect(panel.getByRole('link', { name: /Customize Navigation guide/i })).toHaveAttribute('href', 'https://docs.franmantra.com/docs/how-to/customize-navigation');
    await expect(panel.getByRole('button', { name: 'Reset', exact: true })).toBeEnabled();
    await expect(panel.getByRole('button', { name: 'Save changes', exact: true })).toBeDisabled();

    await expect(panel.getByRole('tab', { name: 'Setup & Order', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(panel.getByRole('tab', { name: /Sidebar Design/i })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Navigation Setup', exact: true })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Top Navbar', exact: true })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'More Menu', exact: true })).toBeVisible();

    for (const name of ['Top Navbar Navigation stays at the top.', 'Left Sidebar Navigation appears in the left sidebar.']) {
      await expect(panel.getByRole('button', { name, exact: true })).toBeVisible();
    }
    for (const module of ['Accounts', 'Contacts', 'Workflow', 'Pipeline', 'Tasks', 'Calendar', 'Reports', 'Social']) {
      await expect(panel.getByRole('button', { name: `Drag ${module}`, exact: true })).toBeVisible();
      await expect(panel.getByText(module, { exact: true }).first()).toBeVisible();
    }
    await expect(panel.getByRole('button', { name: 'Move Accounts up', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Move Accounts down', exact: true })).toBeEnabled();
  });

  test('shows the phone numbers list and empty state', async ({ page }) => {
    await page.getByRole('tab', { name: 'Phone Numbers', exact: true }).click();
    const panel = phonePanel(page);
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable();
    await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible();

    const table = panel.getByRole('table');
    await expect(table).toBeVisible();
    for (const name of ['Numbers', 'Friendly Name', 'Created At', 'Updated At', 'Actions']) {
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(panel.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible();
    await expect(panel.getByText('There is nothing to display here yet.', { exact: true })).toBeVisible();
    await expect(panel.getByText(/0 of 0 rows? selected/i)).toBeVisible();
    await expect(panel.getByText('Page 1 of 1', { exact: true })).toBeVisible();
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');
    await expect(panel.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled();
  });

  test('shows territory routing disabled by default', async ({ page }) => {
    await page.getByRole('tab', { name: 'Territory Settings', exact: true }).click();
    const panel = territoryPanel(page);
    await expect(panel.getByRole('heading', { name: 'Territory settings', exact: true })).toBeVisible();
    await expect(panel.getByText('Territory routing', { exact: true })).toBeVisible();
    const routing = panel.getByRole('switch', { name: 'Enable territory routing', exact: true });
    await expect(routing).not.toBeChecked();
    await expect(panel.getByText('Off', { exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Save changes', exact: true })).toBeDisabled();
    await expect(panel.getByText('Territory routing is turned off', { exact: true })).toBeVisible();
  });

  test('opens the brand domain dialog and closes it without changes', async ({ page }) => {
    await businessPanel(page).getByRole('button', { name: 'Connect Brand Domain', exact: true }).click();
    const dialog = brandDomainDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Connect an exact host as the CRM brand domain for this business.', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Connect Brand Domain', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: /Brand Domain/i })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(businessPanel(page).getByPlaceholder('eg. Sunshine Bakery', { exact: true })).toBeVisible();
  });

  test('keeps the business settings after refresh', async ({ page }) => {
    const nameInput = businessPanel(page).getByPlaceholder('eg. Sunshine Bakery', { exact: true });
    await expect(nameInput).toHaveValue(/.+/, { timeout: 20_000 });
    const businessName = await nameInput.inputValue();
    await page.reload();
    await expect(page).toHaveURL(businessUrl);
    await expect(page.getByRole('tab', { name: 'Business Details', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(nameInput).toHaveValue(businessName, { timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
