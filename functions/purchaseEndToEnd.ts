import { Page } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { ChooseFlightPage } from '../pages/ChooseFlightPage';
import { PurchasePage } from '../pages/PurchasePage';

/**
 * purchaseEndToEnd:
 * - returns true if purchase flow completed + validations passed
 * - returns false if scenario was skipped because no flights or early problem (non-fatal)
 * - throws Error for invalid user inputs or fatal validation failures
 */
export async function purchaseEndToEnd(
  page: Page,
  deptCity?: string,
  desCity?: string,
  flightSeq?: number
): Promise<boolean> {
  const home = new HomePage(page);
  const choose = new ChooseFlightPage(page);
  const purchase = new PurchasePage(page);

  // Navigate and select flight (this will validate dept/des if provided)
  const searchExecuted = await home.selectFlight(deptCity, desCity);
  if (!searchExecuted) {
    // no select options or cannot run search - skip
    return false;
  }

  // choose flight (returns false if none)
  const chosen = await choose.chooseFlight(flightSeq);
  if (!chosen) {
    return false;
  }

  // fill form and perform purchase
  await purchase.fillForm();
  await purchase.purchase();

  // validate, may throw with explicit reasons (will halt as required)
  await purchase.validate();

  return true;
}
