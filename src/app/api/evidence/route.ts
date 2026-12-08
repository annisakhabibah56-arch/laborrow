import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { profile } from '@/lib/auth';

const ALLOWED_BUCKETS = ['returns', 'damage', 'profiles'] as const;

function getSupabaseEnv() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL;

  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY;

  return { url, key };
}

function normalizeStoragePath(rawPath: string, bucket: string): string {
  let cleanPath = rawPath.trim();

  try {
    cleanPath = decodeURIComponent(cleanPath);
  } catch {
    // Biarkan apa adanya jika gagal decode
  }

  cleanPath = cleanPath.replace(/^\/+/, '');

  if (cleanPath.startsWith(`${bucket}/`)) {
    cleanPath = cleanPath.slice(bucket.length + 1);
  }

  return cleanPath.replace(/^\/+/, '');
}

export async function GET(req: NextRequest) {
  const user = await profile();
  if (!user) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const rawPath = req.nextUrl.searchParams.get('path') || '';
  const bucket = req.nextUrl.searchParams.get('bucket') || 'returns';

  if (!ALLOWED_BUCKETS.includes(bucket as (typeof ALLOWED_BUCKETS)[number])) {
    return new NextResponse('Invalid bucket', { status: 400 });
  }

  const trimmed = rawPath.trim();
  if (!trimmed) {
    return new NextResponse('Missing path', { status: 400 });
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return NextResponse.redirect(trimmed);
  }

  const cleanPath = normalizeStoragePath(trimmed, bucket);
  if (!cleanPath) {
    return new NextResponse('Invalid path', { status: 400 });
  }

  const { url, key } = getSupabaseEnv();
  if (!url || !key) {
    return new NextResponse(
      'Supabase env missing: pastikan URL dan API key Supabase sudah diatur di .env.local lalu restart server',
      { status: 500 }
    );
  }

  const admin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.storage.from(bucket).download(cleanPath);
  if (error || !data) {
    return new NextResponse('Image not found: ' + (error?.message || cleanPath), {
      status: 404,
    });
  }

  const arrayBuffer = await data.arrayBuffer();
  return new NextResponse(arrayBuffer, {
    status: 200,
    headers: {
      'Content-Type': data.type || 'image/jpeg',
      'Cache-Control': 'private, max-age=3600',
    },
  });
}