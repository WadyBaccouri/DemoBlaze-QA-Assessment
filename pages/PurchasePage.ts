import { Page } from '@playwright/test';

/**
 * PurchasePage POM
 * - randomUser() returns dummy user data (sanitized basic checks)
 * - validate() verifies PendingCapture and price > 100 USD
 * Assumptions:
 * - Confirmation page contains 'Status: PendingCapture' and 'Amount: <number> USD' as plain text.
 */
export class PurchasePage {
  constructor(private page: Page) {}

  private randomUser() {
    const firstNames = ['Alice','Bob','Charlie','Dana','Eve','Frank','Grace'];
    const lastNames = ['Smith','Johnson','Brown','Williams','Davis','Miller','Wilson'];
    const name = `${firstNames[Math.floor(Math.random()*firstNames.length)]} ${lastNames[Math.floor(Math.random()*lastNames.length)]}`;
    const address = `${Math.floor(Math.random()*9999)} Test St`;
    const zip = String(Math.floor(Math.random() * 90000) + 10000);
    const cardNumber = String(Math.floor(Math.random() * 9e15) + 1e14); // pseudo random
    return {
      name,
      address,
      city: 'TestCity',
      state: 'TestState',
      zip,
      cardType: 'amex',
      cardNumber,
      nameOnCard: name,
    };
  }

  async fillForm() {
    const user = this.randomUser();

    // basic sanitization
    if (!user.name || !user.address || !user.city || !user.zip) {
      throw new Error('Generated user data is invalid.');
    }

    await this.page.locator('#inputName').waitFor({ state: 'visible', timeout: 5000 });
    await this.page.locator('#inputName').fill(user.name);
    await this.page.locator('#address').fill(user.address);
    await this.page.locator('#city').fill(user.city);
    await this.page.locator('#state').fill(user.state);
    await this.page.locator('#zipCode').fill(user.zip);

    await this.page.locator('#cardType').selectOption(user.cardType);
    await this.page.locator('#creditCardNumber').fill(user.cardNumber);
    await this.page.locator('#nameOnCard').fill(user.nameOnCard);
  }

  async purchase() {
    await this.page.getByRole('button', { name: 'Purchase Flight' }).click();
  }

  async validate() {
    const body = this.page.locator('body');
    await body.waitFor({ state: 'visible', timeout: 10_000 });
    const bodyText = await body.textContent();
    if (!bodyText) throw new Error('Cannot read confirmation page body');

    // Status check
    if (!bodyText.includes('PendingCapture')) {
      throw new Error('Validation failed: Status is not "PendingCapture"');
    }

    // Price check: BlazeDemo prints "Amount: 400 USD" -> parse that
    const priceMatch = bodyText.match(/Amount:\s*([\d.]+)\s*USD/);
    if (!priceMatch) throw new Error('Validation failed: Price not found on confirmation page');

    const price = parseFloat(priceMatch[1]);
    if (Number.isNaN(price)) throw new Error('Validation failed: Price parsed is NaN');
    if (price <= 100) throw new Error(`Validation failed: Price ${price} is not greater than $100.00`);
  }
}
