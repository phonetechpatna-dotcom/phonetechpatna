'use client';
import { useEffect, useState } from 'react';
import { products as demoProducts } from '@/lib/products';
import { supabase } from '@/lib/supabase';

// Loads products + login session from Supabase (falls back to demo data).
export default function useCatalog(onError) {
  const [products, setProducts] = useState(demoProducts);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;

    supabase
      .from('products')
      .select('*')
      .eq('active', true)
      .then(({ data, error }) => {
        if (!error) setProducts(data);
        else onError?.('Catalog connection failed; showing sample products.');
        setLoading(false);
      });

    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, s) => setSession(s));

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { products, session, loading };
}
