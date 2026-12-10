// @ts-check
// ---------------------------------------------------------------------------
// Agency -> Sub Account organization switching helper
// File: 02-Agency/test-support/switch-organization.js
//
// Flow used by every subaccount-via-agency-*.spec.js test:
//   1. Sign in with the Agency account (FRANMANTRA_AGENCY_*).
//   2. Open the Account menu (avatar) and the Current Organization dropdown.
//   3. Pick the target organization from My Organizations (Search if needed).
//   4. In the "Switch to sub account" dialog, choose "Continue as agency" and
//      press Continue.
//   5. Wait until the organization switcher shows the target organization.
//
// Credentials come from .env only. No data is changed.
// ---------------------------------------------------------------------------
import { expect, test } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

export const agencyEmail = process.env.FRANMANTRA_AGENCY_EMAIL || '';
export const agencyPassword = process.env.FRANMANTRA_AGENCY_PASSWORD || '';
export const subAccountName = 'PAS Digital Technology';

const agencyHomeUrl = new URL('/', baseUrl).href;

/** @param {string} value */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** @param {import('@playwright/test').Page} page */
const accountMenuButton = page =>
  page.getByRole('button', { name: 'Account menu', exact: true });

/**
 * Sign in as the Agency account and wait for the Agency dashboard.
 * @param {import('@playwright/test').Page} page
 */
export async function signInAsAgency(page) {
  test.skip(!agencyEmail || !agencyPassword,
    'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');

  await signInWithPassword(page, agencyEmail, agencyPassword);
  await expect(page.getByRole('heading', { name: 'Agency dashboard', exact: true }))
    .toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(agencyHomeUrl);
}

/**
 * Switch from the Agency account menu into an organization.
 * @param {import('@playwright/test').Page} page
 * @param {string} orgName
 * @param {{ continueAs?: 'agency' }} [options]
 */
export async function switchOrganization(page, orgName, options = {}) {
  const { continueAs = 'agency' } = options;
  test.skip(!agencyEmail || !agencyPassword,
    'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
  expect(continueAs, 'Only continueAs: "agency" is supported.').toBe('agency');

  const accountMenu = accountMenuButton(page);
  if (!(await accountMenu.isVisible().catch(() => false))) {
    await signInAsAgency(page);
  }

  // 1) Open the avatar menu and the Current Organization dropdown.
  await accountMenu.click();
  const menu = page.getByRole('dialog').last();
  await expect(menu).toBeVisible({ timeout: 20_000 });
  const orgSelect = menu.getByRole('combobox');
  await expect(orgSelect).toBeVisible();
  await expect(orgSelect).toBeEnabled();
  await orgSelect.click();

  // 2) Pick the organization from My Organizations.
  const listbox = page.getByRole('listbox').last();
  await expect(listbox).toBeVisible({ timeout: 20_000 });
  const search = listbox.getByPlaceholder('Search...', { exact: true });
  if (await search.isVisible().catch(() => false)) {
    await search.fill(orgName);
  }

  const option = listbox.getByRole('option', {
    name: new RegExp(`^${escapeRegExp(orgName)}(?:\\s|$)`, 'i'),
  }).first();
  await expect(option).toBeVisible({ timeout: 20_000 });
  await option.click();

  // 3) Continue as agency in the "Switch to sub account" dialog.
  const dialog = page.getByRole('dialog', { name: 'Switch to sub account', exact: true });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  const agencyRadio = dialog.getByRole('radio', { name: /Continue as agency/i });
  await agencyRadio.check();
  await expect(agencyRadio).toBeChecked();
  await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(dialog).toBeHidden({ timeout: 30_000 });

  // 4) The organization switcher confirms the selected organization.
  await expect(page.getByRole('button', {
    name: `Switch organization, current organization: ${orgName}`,
    exact: true,
  })).toBeVisible({ timeout: 45_000 });
}

/**
 * Switch to the PAS Digital Technology sub account, then open /setting?tab=<tab>
 * using the matching settings sidebar link.
 * @param {import('@playwright/test').Page} page
 * @param {string} tab
 * @param {string} linkName
 */
export async function openSettingsPage(page, tab, linkName) {
  await switchOrganization(page, subAccountName, { continueAs: 'agency' });

  const settingsUrl = new URL('/setting', baseUrl);
  settingsUrl.searchParams.set('tab', tab);

  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('link', { name: linkName, exact: true })
    .and(page.locator(`a[href="${settingsUrl.pathname}${settingsUrl.search}"]`))
    .click();
  await expect(page).toHaveURL(settingsUrl.href);
}
