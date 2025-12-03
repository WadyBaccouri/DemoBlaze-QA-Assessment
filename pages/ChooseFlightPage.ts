import { Page } from '@playwright/test';

/**
 * ChooseFlightPage POM
 * - chooseFlight returns true when a flight was selected, false otherwise.
 * - If flightSeq is provided but out of range, throws an Error (sanitization as requested).
 */
export class ChooseFlightPage {
  constructor(private page: Page) {}

  async chooseFlight(flightSeq?: number): Promise<boolean> {
    const tableRows = this.page.locator('table tbody tr');
    try {
      await tableRows.first().waitFor({ state: 'visible', timeout: 8000 });
    } catch {
      // table did not appear
      return false;
    }

    const rows = await tableRows.count();
    if (rows === 0) return false;

    if (flightSeq != null) {
      if (!Number.isInteger(flightSeq) || flightSeq < 0) {
        throw new Error('flightSeq must be a non-negative integer if provided.');
      }
      if (flightSeq >= rows) {
        throw new Error(`Requested flightSeq ${flightSeq} is out of range (available: ${rows}).`);
      }
    }

    const index = (flightSeq != null && flightSeq < rows) ? flightSeq : Math.floor(Math.random() * rows);
    // In BlazeDemo, the choose control may be an <input type="submit"> or a button.
    const rowLocator = tableRows.nth(index);
    const chooseLocator = rowLocator.locator('input[type="submit"], button, input[value*="Choose"]');

    const chooseCount = await chooseLocator.count();
    if (chooseCount === 0) {
      // no button found for the selected row
      return false;
    }

    await chooseLocator.first().waitFor({ state: 'visible', timeout: 8000 });
    await chooseLocator.first().click({ timeout: 10_000 });
    return true;
  }
}
