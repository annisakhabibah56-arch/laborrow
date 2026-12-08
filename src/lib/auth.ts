import { redirect } from 'next/navigation';
import { db, configured } from './supabase/server';
export async function profile() {
  if (!configured()) return null;
  const client = await db();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return null;
  const { data, error } = await client.from('profiles').select('*').eq('id',user.id).single();
  if (error || !data || data.status !== 'active') return null;
  return data;
}
export async function requireUser(roles?: string[]) {
  const user = await profile();
  if (!user) redirect('/login');
  if (roles && !roles.includes(user.role)) redirect('/app/dashboard');
  return user;
}
