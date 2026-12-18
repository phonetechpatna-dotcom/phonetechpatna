'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const defaults = {
  delivery_pins: (process.env.NEXT_PUBLIC_DELIVERY_PIN_CODES || '').split(',').map((pin) => pin.trim()).filter((pin) => /^[1-9][0-9]{5}$/.test(pin)),
  contact_address: 'Opposite Pillar no 48, Raja Bazar, Patna 800014, Bihar, India',
  contact_url: 'https://www.instagram.com/phonetechbihar/',
  terms_url: process.env.NEXT_PUBLIC_CHECKOUT_TERMS_URL,
  privacy_url: process.env.NEXT_PUBLIC_CHECKOUT_PRIVACY_URL,
  warranty_text: 'One-year warranty on eligible devices. Ask the store to confirm coverage and terms.',
};
const SettingsContext = createContext(defaults);

export default function StoreSettings({ children }) {
  const [settings, setSettings] = useState(defaults);
  useEffect(() => {
    if (!supabase) return;
    const controller = new AbortController();
    supabase.from('store_settings').select('delivery_pins,contact_address,contact_url,terms_url,privacy_url,warranty_text')
      .eq('id', 1).abortSignal(controller.signal).maybeSingle().then(({ data }) => {
        if (controller.signal.aborted || !data) return;
        setSettings({ ...defaults, ...Object.fromEntries(Object.entries(data).filter(([, value]) => value !== null)) });
      });
    return () => controller.abort();
  }, []);

  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

export function useStoreSettings() {
  return useContext(SettingsContext);
}
