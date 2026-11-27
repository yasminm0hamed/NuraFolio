import { invokeFn } from './functions.js';

// Starts checkout. Premium is NEVER activated here: only the server-side verified webhook
// can change a subscription. After paying, the Plan page polls get_my_plan().
export async function startCheckout() {
  const { url } = await invokeFn('create-checkout', { plan: 'premium' });
  if (!url) throw new Error('No checkout URL returned.');
  window.location.assign(url);
}
