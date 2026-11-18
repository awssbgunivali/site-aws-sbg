import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'


// Build da Cloudflare (WORKERS_CI/CF_PAGES) sem as chaves do Supabase gera um app mudo que "deploya com sucesso" mas não lista nada.
// Falha aqui para o erro aparecer no log do build. Defina as variáveis em Settings > Build > Variables and secrets.
function requireEnv(env: Record<string, string>) {
  if (!process.env.WORKERS_CI && !process.env.CF_PAGES) return
  const miss = ['VITE_SUPABASE_URL'].filter((k) => !env[k]?.trim())
  if (!env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() && !env.VITE_SUPABASE_ANON_KEY?.trim()) miss.push('VITE_SUPABASE_PUBLISHABLE_KEY')
  if (miss.length) throw new Error(`Faltam variáveis de build na Cloudflare: ${miss.join(', ')}`)
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  requireEnv(env)
  // Mesmo cálculo de src/config/platform.ts: o nome da plataforma também vai para o index.html (título e prévia de link)
  const name = env.VITE_PLATFORM_NAME?.trim() || 'AWS Student Builder Groups'
  const region = env.VITE_PLATFORM_REGION?.trim() ?? ''
  // Os ícones do site (favicon etc.) ficam no bucket "brand" do Supabase, não no repositório
  const brand = env.VITE_SUPABASE_URL?.trim() ? `${env.VITE_SUPABASE_URL.trim().replace(/\/$/, '')}/storage/v1/object/public/brand` : ''
  const fullName = (region ? `${name} ${region}` : name).replace(/[<>"&]/g, '')

  return {
    plugins: [
      react(),
      tailwindcss(),
      { name: 'platform-name', transformIndexHtml: (html: string) => html.replaceAll('__PLATFORM_FULL_NAME__', fullName).replaceAll('__BRAND_URL__', brand) },
    ],
    preview: {
      // Domínios extras que o `vite preview` aceita (separados por vírgula): ALLOWED_HOSTS=meusite.exemplo
      allowedHosts: (process.env.ALLOWED_HOSTS ?? '').split(',').map((h) => h.trim()).filter(Boolean),
    },
  }
})
