/**
 * Invite link for existing customers: app.patricksimiglai.com/kunde.
 * Opening it remembers (on this device) that the person is already a customer, so after sign-up
 * they wait for the coach to activate their plan instead of seeing prices and checkout.
 */
export const CUSTOMER_PATH = '/kunde';
const KEY = 'ps-existing-customer';

export function rememberExistingCustomer() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* private mode: the account still works, it just shows the plan page */
  }
}

export function isExistingCustomer() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
