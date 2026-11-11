import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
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
