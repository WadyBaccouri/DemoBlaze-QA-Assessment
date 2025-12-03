// tests/purchase.spec.ts
import { test, Browser } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { ChooseFlightPage } from '../pages/ChooseFlightPage';
import { PurchasePage } from '../pages/PurchasePage';
import fs from 'fs';
import path from 'path';

type ScenarioResult = {
  scenario: string;
  status: 'PASSED' | 'FAILED' | 'SKIPPED';
  reason?: string;
};

// Fonction principale
async function purchaseEndToEnd(
  page,
  deptCity?: string,
  desCity?: string,
  flightSeq?: number
): Promise<void> {
  const homePage = new HomePage(page);
  const choosePage = new ChooseFlightPage(page);
  const purchasePage = new PurchasePage(page);

  await homePage.goto();

  // Vérifie si les villes existent
  const fromCities = await page.locator('select[name="fromPort"] option').allTextContents();
  const toCities = await page.locator('select[name="toPort"] option').allTextContents();

  if (!deptCity) deptCity = fromCities[Math.floor(Math.random() * fromCities.length)];
  if (!desCity) desCity = toCities[Math.floor(Math.random() * toCities.length)];

  if (!fromCities.includes(deptCity)) throw new Error(`Destination city "${deptCity}" is not available`);
  if (!toCities.includes(desCity)) throw new Error(`Ville de destination "${desCity}" is not available`);

  await homePage.selectFlight(deptCity, desCity);

  // Choisir le vol
  const flightChosen = await choosePage.chooseFlight(flightSeq);
  if (!flightChosen) throw new Error(`Aucun vol disponible pour "${deptCity}" -> "${desCity}"`);

  // Remplir formulaire et valider achat
  await purchasePage.fillForm();
  await purchasePage.purchase();
  await purchasePage.validate();
}

// Scénarios à tester
const scenarios: Array<[string | undefined, string | undefined, number | undefined]> = [
  ['Boston', 'Berlin', 2],
  [undefined, undefined, undefined], // random
  ['Boston', 'Boston', 1],
  ['Paris', 'Berlin', 0],
  ['Rome', 'Buenos Aires', 3],
];

test('Purchase Flight Scenarios', async ({ browser }) => {
  const results: ScenarioResult[] = [];

  for (const [dept, des, seq] of scenarios) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const scenarioLabel = `${dept ?? 'random'} -> ${des ?? 'random'} (seq=${seq ?? 'random'})`;

    try {
      await purchaseEndToEnd(page, dept, des, seq);
      console.log(`✅ ${scenarioLabel} : PASSED`);
      results.push({ scenario: scenarioLabel, status: 'PASSED' });
    } catch (err: any) {
      console.error(`❌ ${scenarioLabel} : FAILED`);
      console.error(err.message);
      results.push({ scenario: scenarioLabel, status: 'FAILED', reason: err.message });
    } finally {
      await context.close();
    }
  }

  // Générer un rapport HTML simple
  const reportFile = path.join(__dirname, '../test-report.html');
  let html = `<html><head><title>Test Report</title></head><body>`;
  html += `<h1>Purchase Flight Scenarios - Report</h1><table border="1" cellpadding="5" cellspacing="0">`;
  html += `<tr><th>Scenario</th><th>Status</th><th>Reason</th></tr>`;
  results.forEach(r => {
    html += `<tr>
      <td>${r.scenario}</td>
      <td>${r.status}</td>
      <td>${r.reason ?? ''}</td>
    </tr>`;
  });
  html += `</table></body></html>`;
  fs.writeFileSync(reportFile, html);
  console.log(`📄 Report generated: ${reportFile}`);
});
