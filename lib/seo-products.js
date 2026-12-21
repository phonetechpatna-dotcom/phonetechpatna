import 'server-only';
import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';

// Use the same public catalog permissions as the storefront, without user cookies.
export const getPublicProducts = cache(async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, {
      ...init, next: { revalidate: 300 }, signal: AbortSignal.timeout(3500),
    }) },
  });
  const { data, error } = await db.from('products')
    .select('id,name,brand,category,storage,color,condition,price,stock,image')
    .eq('active', true).order('id');
  if (error) console.warn('Could not load public SEO catalog', error.code);
  return data;
});
