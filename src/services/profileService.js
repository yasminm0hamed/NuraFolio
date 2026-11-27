import { supabase } from '../lib/supabase.js';
import { newId } from '../lib/portfolioSchema.js';

export const emptyInfo = () => ({
  full_name: '', headline: '', email: '', phone: '', location: '', summary: '', avatar_url: '',
  social_links: {}, skills: [], experiences: [], education: [], projects: [], services: [], testimonials: [],
});

const must = ({ data, error }) => { if (error) throw error; return data; };

export async function loadProfile(userId) {
  const [p, sk, ex, ed, pr] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('skills').select('name,position').eq('user_id', userId).order('position'),
    supabase.from('experiences').select('*').eq('user_id', userId).order('position'),
    supabase.from('education').select('*').eq('user_id', userId).order('position'),
    supabase.from('projects').select('*').eq('user_id', userId).order('position'),
  ]);
  const profile = must(p);
  const info = {
    ...emptyInfo(),
    full_name: profile?.full_name ?? '', headline: profile?.headline ?? '', email: profile?.email ?? '',
    phone: profile?.phone ?? '', location: profile?.location ?? '', summary: profile?.summary ?? '',
    avatar_url: profile?.avatar_url ?? '', social_links: profile?.social_links ?? {},
    skills: must(sk).map((s) => s.name),
    experiences: must(ex).map((e) => ({ id: e.id, role: e.role, company: e.company, start_date: e.start_date, end_date: e.end_date, is_current: e.is_current, description: e.description })),
    education: must(ed).map((e) => ({ id: e.id, title: e.title, institution: e.institution, start_date: e.start_date, end_date: e.end_date, description: e.description })),
    projects: must(pr).map((x) => ({ id: x.id, name: x.name, description: x.description, url: x.url, image_url: x.image_url, tags: x.tags ?? [] })),
  };
  return { profile, info };
}

export async function saveProfileInfo(info) {
  const { error } = await supabase.rpc('save_profile_bundle', { p: info });
  if (error) throw error;
}

export async function updateProfileFields(userId, fields) {
  const { error } = await supabase.from('profiles').update(fields).eq('id', userId);
  if (error) throw error;
}

function ext(file) {
  const m = /\.([a-z0-9]+)$/i.exec(file.name);
  return m ? m[1].toLowerCase() : 'bin';
}

async function uploadPublic(bucket, userId, file, maxBytes) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image (JPG, PNG or WebP).');
  if (file.size > maxBytes) throw new Error(`Image is too large (max ${Math.round(maxBytes / 1048576)} MB).`);
  const path = `${userId}/${newId()}.${ext(file)}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
export const uploadAvatar = (userId, file) => uploadPublic('avatars', userId, file, 2 * 1048576);
export const uploadAsset = (userId, file) => uploadPublic('portfolio-assets', userId, file, 5 * 1048576);

export async function uploadCv(userId, profile, file) {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) throw new Error('Please upload a PDF file.');
  if (file.size > 5 * 1048576) throw new Error('CV is too large (max 5 MB).');
  const path = `${userId}/${newId()}.pdf`;
  const { error } = await supabase.storage.from('cvs').upload(path, file, { contentType: 'application/pdf', upsert: false });
  if (error) throw error;
  await updateProfileFields(userId, { cv_path: path, cv_filename: file.name.slice(0, 120), cv_uploaded_at: new Date().toISOString(), cv_parsed_at: null });
  if (profile?.cv_path && profile.cv_path !== path) await supabase.storage.from('cvs').remove([profile.cv_path]);
  return path;
}

export async function getCvSignedUrl(path) {
  const { data, error } = await supabase.storage.from('cvs').createSignedUrl(path, 120);
  if (error) throw error;
  return data.signedUrl;
}

export async function getProfileRow(userId) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}
