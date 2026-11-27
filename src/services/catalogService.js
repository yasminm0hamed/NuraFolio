import { supabase } from '../lib/supabase.js';

export async function listTemplates() {
  const { data, error } = await supabase.from('templates').select('*').eq('is_active', true).order('sort_order');
  if (error) throw error;
  return data;
}

export async function listPlans() {
  const { data, error } = await supabase.from('plans').select('*').eq('is_active', true).order('sort_order');
  if (error) throw error;
  return data;
}

export async function getMyPlan() {
  const { data, error } = await supabase.rpc('get_my_plan');
  if (error) throw error;
  return data;
}

export async function listMyPayments() {
  const { data, error } = await supabase.from('payments').select('id,plan_code,amount_cents,currency,status,created_at').order('created_at', { ascending: false }).limit(10);
  if (error) throw error;
  return data;
}
