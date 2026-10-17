import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { PLATFORM_NAME, PLATFORM_REGION } from '../config/platform';
import { PlatformContext } from './context';
import type { PlatformSettings } from './types';

export function PlatformProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PlatformSettings | null>(null);

  const reload = useCallback(async () => {
    const { data } = await supabase
      .from('platform_settings')
      .select('name, region, tagline, contact_email, socials, content')
      .maybeSingle();
    if (data) setSettings(data as unknown as PlatformSettings);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(reload);
  }, [reload]);

  const value = useMemo(() => {
    const name = settings?.name?.trim() || PLATFORM_NAME;
    // Região salva no /admin vale mais que a do .env (inclusive vazia, se o admin apagou de propósito)
    const region = settings && settings.region !== null ? settings.region.trim() : PLATFORM_REGION;
    return { settings, name, region, fullName: region ? `${name} ${region}` : name, reload };
  }, [settings, reload]);

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}
