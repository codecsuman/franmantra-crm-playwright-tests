import { chromium } from '@playwright/test';
import { loadEnvFile } from 'node:process';

loadEnvFile('C:/Users/User/PROGRAMMING/Franmantra/.env');
const base = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';
const email = process.env.FRANMANTRA_AGENCY_EMAIL;
const password = process.env.FRANMANTRA_AGENCY_PASSWORD;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
page.setDefaultTimeout(30000);

try {
  await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(email);
  await page.getByRole('button', { name: 'Proceed', exact: true }).click();
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Account menu', exact: true }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Account menu', exact: true }).click();
  const menu = page.getByRole('dialog').last();
  await menu.waitFor({ state: 'visible' });
  await menu.getByRole('combobox').click();
  const listbox = page.getByRole('listbox').last();
  await listbox.waitFor({ state: 'visible' });
  await listbox.getByPlaceholder('Search...', { exact: true }).fill('master-account');
  await listbox.getByRole('option', { name: /master-account/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Switch to sub account', exact: true });
  await dialog.getByRole('radio', { name: /Continue as agency/i }).check();
  await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: /Switch organization/ }).waitFor({ state: 'visible' });
  await page.waitForTimeout(2000);

  await page.goto(`${base}/workflow`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Open menu', exact: true }).first().waitFor({ state: 'visible' });

  const before = await page.getByRole('button', { name: 'View', exact: true }).count();
  console.log('LIST view: buttons named View =', before);

  await page.getByRole('button', { name: 'View', exact: true }).click();
  await page.getByRole('menuitemradio', { name: 'Card', exact: true }).click();
  await page.waitForTimeout(1500);

  const info = await page.evaluate(() => {
    const overlays = [...document.querySelectorAll('button[aria-label]')]
      .filter(b => /View/.test(b.getAttribute('aria-label') || ''))
      .map(b => {
        const card = b.parentElement;
        return {
          labelRaw: JSON.stringify(b.getAttribute('aria-label')),
          labelCodes: [...b.getAttribute('aria-label')].map(c => c.codePointAt(0)),
          cls: b.className,
          text: b.textContent,
          parentTag: card ? card.tagName : null,
          parentClass: card ? String(card.className).slice(0, 120) : null,
          parentText: card ? (card.innerText || '').trim().slice(0, 200) : null,
          grandParentText: card && card.parentElement ? (card.parentElement.innerText || '').trim().slice(0, 300) : null,
        };
      });
    return {
      totalButtonsNamedView: [...document.querySelectorAll('button')]
        .filter(b => (b.getAttribute('aria-label') || '').trim() === 'View' || (b.innerText || '').trim() === 'View').length,
      overlays,
    };
  });
  console.log('CARD view:', JSON.stringify(info, null, 2));
} catch (error) {
  console.error('ERROR:', error);
} finally {
  await browser.close();
}
