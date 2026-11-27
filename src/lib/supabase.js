import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// When the env vars are missing the app shows a setup screen instead of pretending to work.
export const supabaseConfigured = Boolean(url && key && !String(url).includes('YOUR-PROJECT'));

export const supabase = supabaseConfigured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

const BASE = (import.meta.env.VITE_PUBLIC_PORTFOLIO_BASE_URL || `${window.location.origin}/p`).replace(/\/$/, '');
export const publicUrl = (slug) => `${BASE}/${slug}`;
