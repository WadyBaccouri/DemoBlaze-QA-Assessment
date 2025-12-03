import { Page } from '@playwright/test';

/**
 * HomePage POM
 * Assumptions:
 * - The <select> options contain the city names as visible text.
 * - If user passes deptCity/desCity and they are not present in the select, we throw an error (sanitization).
 */
export class HomePage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('https://blazedemo.com/index.php', { waitUntil: 'networkidle' });
    await this.page.locator('select[name="fromPort"]').waitFor({ state: 'visible' });
  }

  /**
   * Select flight origin/destination, or pick random valid ones.
   * Returns true if search executed (Find Flights clicked), false if cannot (e.g., option missing).
   *
   * Throws error if user input is invalid (same dept and dest) or dept/desCity provided but invalid.
   */
  async selectFlight(deptCity?: string, desCity?: string): Promise<boolean> {
    // Wait for selects to be visible
    const fromSelect = this.page.locator('select[name="fromPort"]');
    const toSelect = this.page.locator('select[name="toPort"]');
    await fromSelect.waitFor({ state: 'visible', timeout: 5000 });
    await toSelect.waitFor({ state: 'visible', timeout: 5000 });

    // Get available option labels
    const fromOptions = await fromSelect.locator('option').allTextContents();
    const toOptions = await toSelect.locator('option').allTextContents();

    // If both undefined -> choose two random distinct cities from the available options
    let departure = deptCity;
    let destination = desCity;

    if (!departure && !destination) {
      // pick two distinct random
      const opts = fromOptions;
      if (opts.length < 2) {
        console.warn('Not enough cities in selects to choose random pair.');
        return false;
      }
      const idxA = Math.floor(Math.random() * opts.length);
      let idxB = Math.floor(Math.random() * opts.length);
      while (idxB === idxA) idxB = Math.floor(Math.random() * opts.length);
      departure = opts[idxA];
      destination = opts[idxB];
    } else if (!departure) {
      // destination provided, choose random departure != destination
      if (!toOptions.includes(destination!)) {
        throw new Error(`Destination "${destination}" is not available in the site selects.`);
      }
      const opts = fromOptions.filter(c => c !== destination);
      if (opts.length === 0) throw new Error('No available departure city different from destination.');
      departure = opts[Math.floor(Math.random() * opts.length)];
    } else if (!destination) {
      // departure provided, random destination != departure
      if (!fromOptions.includes(departure)) {
        throw new Error(`Departure "${departure}" is not available in the site selects.`);
      }
      const opts = toOptions.filter(c => c !== departure);
      if (opts.length === 0) throw new Error('No available destination city different from departure.');
      destination = opts[Math.floor(Math.random() * opts.length)];
    } else {
      // both provided - validate
      if (departure === destination) {
        throw new Error('Departure and destination must not be the same.');
      }
      if (!fromOptions.includes(departure)) {
        throw new Error(`Departure "${departure}" is not available in the site selects.`);
      }
      if (!toOptions.includes(destination)) {
        throw new Error(`Destination "${destination}" is not available in the site selects.`);
      }
    }

    // final check
    if (!departure || !destination) {
      console.warn('Unable to determine departure/destination.');
      return false;
    }

    // Select the options by label (works if visible text matches)
    // Use waitFor for each select to be ready to accept selection.
    await fromSelect.waitFor({ state: 'visible' });
    await toSelect.waitFor({ state: 'visible' });

    // selectOption by label
    await fromSelect.selectOption({ label: departure });
    await toSelect.selectOption({ label: destination });

    // Click Find Flights and wait for navigation/networkidle
    await this.page.getByRole('button', { name: 'Find Flights' }).click();
    // Wait for table rows to appear (or some navigation)
    await this.page.locator('table tbody tr').first().waitFor({ state: 'visible', timeout: 10_000 });

    return true;
  }
}
