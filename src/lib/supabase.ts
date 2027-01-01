import { createClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config';

/** Read before the client consumes the URL hash: did the user open an invitation link? */
export const OPENED_INVITE = typeof location !== 'undefined' && /type=invite/.test(location.hash);

/** The confirmation or reset link was too old or already used (Supabase sends the reason back in the address). */
export const LINK_FAILED = typeof location !== 'undefined' && /error_code=otp_expired|error=access_denied/.test(location.hash);

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
});

/** Call one of our Edge Functions with the signed-in user's token. */
export async function callFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    // supabase-js wraps non-2xx responses; surface the function's own message when there is one
    const ctx = (error as { context?: Response }).context;
    const detail = ctx ? await ctx.json().catch(() => null) : null;
    throw new Error(detail?.error ?? error.message);
  }
  return data as T;
}
