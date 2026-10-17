import { createClient } from '@supabase/supabase-js';
import { authOptions, keepSessionInSync } from './sharedSession';

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
// Chave pública: nome novo do Supabase ("publishable key") ou o antigo ("anon key")
const supabaseKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

// Sem URL válida o createClient derrubaria o site inteiro (tela em branco). Em vez disso, avisa no console
// e usa um endereço local: as páginas abrem vazias e o erro de configuração fica claro.
const configured = !!rawUrl && /^https?:\/\/[^\s/]+/.test(rawUrl) && !!supabaseKey;
if (!configured) {
  console.error('Supabase não configurado: defina VITE_SUPABASE_URL (https://SEU-PROJETO.supabase.co) e VITE_SUPABASE_PUBLISHABLE_KEY no arquivo .env e reinicie o `npm run dev`.');
}
const supabaseUrl = configured ? rawUrl! : 'http://127.0.0.1:54321';

// Com VITE_AUTH_COOKIE_DOMAIN, o login vale em todos os subdomínios (ver sharedSession.ts)
export const supabase = createClient(supabaseUrl, configured ? supabaseKey! : 'not-configured', { auth: authOptions(supabaseUrl) });

keepSessionInSync(supabase, supabaseUrl);
