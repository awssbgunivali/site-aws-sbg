# Fontes e materiais de marca

O visual do programa AWS Student Builder Groups usa a fonte **Amazon Ember**, os ícones do kit do
AWS Builder Center e logos da AWS. Esses arquivos pertencem à Amazon e **não fazem parte deste repositório**.

## Sem os arquivos (padrão)

O site funciona normalmente: usa **Inter** e **IBM Plex Mono** (fontes abertas, carregadas do Google Fonts) e os
ícones desenhados em pixel art do próprio código (`PixelIcon`).

## Com os arquivos (se você tem direito de usar)

1. Coloque os `.woff2` em `public/fonts/` (ex.: `AmazonEmberDisplay_Rg.woff2`, `AmazonEmberMono_Rg.woff2`).
2. Adicione os `@font-face` correspondentes ao `index.html`, com `font-family: 'Amazon Ember Display'` e
   `'Amazon Ember Mono'` (o `index.css` já lista essas famílias antes das abertas).
3. Os ícones oficiais, logos e fundos ficam no bucket público `brand` do seu Supabase (`scripts/upload-brand-assets.mjs`).
   O bucket não é criado pelas migrations: crie-o no painel do Supabase se for usar.

Confira os termos de uso da Amazon antes de publicar qualquer um desses arquivos num repositório público.
