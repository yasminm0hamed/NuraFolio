import { supabase } from '../lib/supabase.js';
import { ApiError } from '../lib/errors.js';
import { cleanDocument } from '../lib/portfolioSchema.js';

const LIST_COLS = 'id,title,slug,status,creation_method,template_id,updated_at,published_at,created_at,content';

export async function listPortfolios() {
  const { data, error } = await supabase.from('portfolios').select(LIST_COLS).order('updated_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getPortfolio(id) {
  const { data, error } = await supabase.from('portfolios').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

// Manual creation (no AI, no generation used): used by "fill the template with my info".
export async function createPortfolio({ userId, title, method, templateId, prompt, content }) {
  const { data, error } = await supabase.from('portfolios').insert({
    user_id: userId, title, creation_method: method, template_id: templateId ?? null, prompt: prompt ?? null,
    content: cleanDocument(content),
  }).select('id').single();
  if (error) throw error;
  return data.id;
}

// Editing never touches the AI quota.
export async function savePortfolio(id, { title, content }) {
  const { error } = await supabase.from('portfolios').update({ title, content: cleanDocument(content) }).eq('id', id);
  if (error) throw error;
}

export async function deletePortfolio(id) {
  const { error } = await supabase.from('portfolios').delete().eq('id', id);
  if (error) throw error;
}

export async function duplicatePortfolio(id) {
  const { data, error } = await supabase.rpc('duplicate_portfolio', { p_id: id });
  if (error) throw error;
  return data;
}

export async function checkSlug(slug, portfolioId) {
  const { data, error } = await supabase.rpc('check_slug_available', { p_slug: slug, p_portfolio: portfolioId ?? null });
  if (error) throw error;
  return !!data;
}

export async function publishPortfolio(id, slug) {
  const { data, error } = await supabase.rpc('publish_portfolio', { p_id: id, p_slug: slug });
  if (error) {
    const code = ['slug_taken', 'slug_invalid', 'premium_required', 'portfolio_not_found'].find((c) => error.message.includes(c));
    throw new ApiError(code || 'publish_failed', error.message);
  }
  return data;
}

export async function unpublishPortfolio(id) {
  const { error } = await supabase.rpc('unpublish_portfolio', { p_id: id });
  if (error) throw error;
}

export async function getPublished(slug) {
  const { data, error } = await supabase.rpc('get_published_portfolio', { p_slug: slug });
  if (error) throw error;
  return data; // null when not found / not published / owner not allowed
}

export const hasUnpublishedChanges = (p) =>
  p.status === 'published' && p.published_at && new Date(p.updated_at).getTime() - new Date(p.published_at).getTime() > 1500;
