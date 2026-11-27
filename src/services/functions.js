import { supabase } from '../lib/supabase.js';
import { ApiError } from '../lib/errors.js';

// Calls an Edge Function with the user's session. Non-2xx responses are turned into ApiError
// carrying the server's error code (e.g. limit_reached, premium_required).
export async function invokeFn(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) {
    if (data?.error) throw new ApiError(data.error, data.message, data);
    return data;
  }
  let payload = null;
  try { payload = await error.context?.json?.(); } catch { /* not JSON */ }
  if (payload?.error) throw new ApiError(payload.error, payload.message, payload);
  throw new ApiError('network', error.message || 'Request failed');
}
