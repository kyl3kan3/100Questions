const storageKey = "100q:guest-checkout-attempt";
let fallbackRequestKey: string | undefined;

// The same browser can retry a lost response or resume a cancelled Checkout.
// Stripe decides when an attempt has expired, so we never guess based on age.
export function checkoutRequestKey() {
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing && /^[A-Za-z0-9._:-]{8,80}$/.test(existing)) return existing;
    const key = fallbackRequestKey ?? crypto.randomUUID();
    localStorage.setItem(storageKey, key);
    return key;
  } catch {
    return (fallbackRequestKey ??= crypto.randomUUID());
  }
}

export function clearCheckoutRequestKey() {
  fallbackRequestKey = undefined;
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // Storage can be disabled.
  }
}
