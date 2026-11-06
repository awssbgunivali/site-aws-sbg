# Fontes e materiais de marca

O visual do programa AWS Student Builder Groups usa a fonte **Amazon Ember**, os ícones do kit do
AWS Builder Center e logos da AWS. Esses arquivos pertencem à Amazon e **não fazem parte deste repositório**.

## Sem os arquivos (padrão)

O site funciona normalmente: usa **Inter** e **IBM Plex Mono** (fontes abertas, carregadas do Google Fonts) e os
ícones desenhados em pixel art do próprio código (`PixelIcon`). O chip do programa e os favicons só aparecem depois
de você enviar os arquivos ao bucket (veja abaixo); antes disso, o chip não aparece e o favicon fica o padrão do navegador.

## Com os arquivos (se você tem direito de usar)

1. Coloque os `.woff2` em `public/fonts/` (ex.: `AmazonEmberDisplay_Rg.woff2`, `AmazonEmberMono_Rg.woff2`).
2. Adicione os `@font-face` correspondentes ao `index.html`, com `font-family: 'Amazon Ember Display'` e
   `'Amazon Ember Mono'` (o `index.css` já lista essas famílias antes das abertas).
3. Os ícones, favicons, logos e fundos ficam no bucket público `brand` do seu Supabase, **fora do repositório**. A migration
   `20261112000000_brand_bucket.sql` cria o bucket (só o administrador da plataforma envia). Suba pelo painel
   (*Storage → brand*):
   - `site/sbg-icon.svg` (chip do programa, usado como máscara: a cor vem do texto), `site/favicon.ico`, `site/apple-touch-icon.png`;
   - opcional: `icons/…`, `logos/…`, `fundos/…` (veja `scripts/upload-brand-assets.mjs`).
   O logo do apoiador padrão da AWS vai no bucket `sponsors`, em `global/aws.svg`.

Confira os termos de uso da Amazon antes de publicar qualquer um desses arquivos num repositório público.
