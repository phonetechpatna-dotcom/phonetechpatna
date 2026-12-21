import 'server-only';
import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';

// Use the same public catalog permissions as the storefront, without user cookies.
function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, {
      ...init, next: { revalidate: 300 }, signal: AbortSignal.timeout(3500),
    }) },
  });
}

// Share the lookup between the metadata and structured data for this request.
export const getPublicProduct = cache(async id => {
  if (!/^[1-9]\d{0,18}$/.test(id)) return null;
  const db = publicClient();
  if (!db) return null;
  const { data, error } = await db.from('products')
    .select('id,name,brand,category,storage,color,condition,price,stock,image')
    .eq('active', true).eq('id', id).limit(1);
  if (error) console.warn('Could not load product metadata', error.code);
  return data?.find(p => String(p.id) === id) ?? null;
});

export async function getSitemapProducts() {
  const db = publicClient();
  if (!db) return [];
  const rows = [];
  const batch = 500;
  while (true) {
    const { data, error } = await db.from('products').select('id')
      .eq('active', true).order('id').range(rows.length, rows.length + batch - 1);
    if (error) {
      console.warn('Could not load sitemap products', error.code);
      return [];
    }
    rows.push(...data);
    if (data.length < batch) return rows;
  }
}
