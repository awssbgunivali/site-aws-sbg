#!/usr/bin/env python3
"""
Organiza os arquivos oficiais da marca (pasta "assets", fora dos repositórios) numa estrutura limpa,
pronta para subir ao bucket público "brand" do Supabase (ver supabase/migrations/*_brand_bucket.sql
e scripts/upload-brand-assets.mjs). Não altera os originais.

    python3 scripts/prepare-brand-assets.py [pasta-assets] [pasta-saida]

Saída para o bucket (padrão: <assets>/_bucket/brand):
  icons/<icone>-<cor>.svg        os 11 ícones oficiais do AWS Student Builder Group em 7 cores
  logos/<nome>.png|pdf|ai        logos oficiais (AWS branca/preta, Builder Center branca/preta)
  fundos/endcard-<n>.jpg         quadro limpo do degradê de cada vídeo de encerramento
  video/endcard-<n>.mp4          vídeos de encerramento (9:16) com o logo animado
  manifest.json                  lista de tudo (nome, tamanho, tipo) para conferência

As FONTES (Amazon Ember, proprietárias) NÃO vão para o bucket: saem em WOFF2 numa pasta à parte
(<saída>/../fontes-web) para serem copiadas para public/fonts de cada projeto (repositórios privados).

Requer: Python 3 com fonttools + brotli + pillow (pip install fonttools brotli pillow) e, para os
fundos, o ffmpeg no PATH (sem ele, os fundos são pulados).
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'assets')
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else SRC / '_bucket' / 'brand')

# Nome do arquivo oficial -> nome curto (slug) usado nas URLs
ICON_SLUGS = {
    'Bolt': 'bolt',
    'Clock': 'clock',
    'Double Bracket Smile': 'bracket-smile-double',
    'Drop': 'drop',
    'Key': 'key',
    'Ladder': 'ladder',
    'Single Bracket Smile': 'bracket-smile',
    'Speaker': 'speaker',
    'Teams': 'teams',
    'Trophy': 'trophy',
    'Wrench': 'wrench',
}
COLOR_SLUGS = {'Amber': 'amber', 'Blue': 'blue', 'Grey 850': 'grey-850', 'Magenta': 'magenta', 'Mint': 'mint', 'Purple': 'purple', 'White': 'white'}
LOGOS = {
    'logo amazon-web-services branca.png': 'aws-branca.png',
    'logo amazon-web-services preta.png': 'aws-preta.png',
    # A versão com a seta laranja é do ciclo anterior: fica guardada, mas não é usada
    'logo amazon-web-services colorida.png': 'legado/aws-colorida.png',
    'AWS-BuilderCenter.png': 'builder-center-preta.png',
    'AWS-BuilderCenter BRANCA-02.png': 'builder-center-branca.png',
    'AWS-BuilderCenter.pdf': 'originais/builder-center.pdf',
    'AWS-BuilderCenter.ai': 'originais/builder-center.ai',
}

manifest = []


def put(dest: Path, kind: str):
    manifest.append({'path': dest.relative_to(OUT).as_posix(), 'kind': kind, 'bytes': dest.stat().st_size})


def main():
    if not SRC.is_dir():
        sys.exit(f'Pasta de assets não encontrada: {SRC}')
    if OUT.exists():
        shutil.rmtree(OUT)

    OUT.mkdir(parents=True)

    # ---- fontes: só para os repositórios, fora do bucket (licença da Amazon)
    from fontTools.ttLib import TTFont
    fonts_dir = OUT.parent / 'fontes-web'
    if fonts_dir.exists():
        shutil.rmtree(fonts_dir)
    fonts_dir.mkdir(parents=True)
    for ttf in sorted((SRC / 'fonte-amazon-ember').glob('*.ttf')):
        font = TTFont(ttf)
        font.flavor = 'woff2'
        font.save(fonts_dir / (ttf.stem + '.woff2'))
    print(f'fontes (fora do bucket): {len(list(fonts_dir.iterdir()))} em {fonts_dir}')

    # ---- ícones (o zip original foi extraído com "\" no nome: "SVG\AWS ...svg")
    (OUT / 'icons').mkdir()
    pattern = re.compile(r'AWS Student Builder Group_RGB_Icons_(.+)_(Amber|Blue|Grey 850|Magenta|Mint|Purple|White)\.svg$')
    found = 0
    for f in sorted((SRC / 'icones').iterdir()):
        m = pattern.search(f.name)
        if not m or not f.name.upper().startswith('SVG'):
            continue
        name, color = m.groups()
        dest = OUT / 'icons' / f'{ICON_SLUGS[name]}-{COLOR_SLUGS[color]}.svg'
        shutil.copy2(f, dest)
        put(dest, 'icon')
        found += 1
    print(f'ícones: {found} (esperado: {len(ICON_SLUGS) * len(COLOR_SLUGS)})')

    # ---- logos
    for original, target in LOGOS.items():
        src = SRC / 'logos' / original
        if not src.exists():
            print('  (faltando)', original)
            continue
        dest = OUT / 'logos' / target
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dest)
        put(dest, 'logo')

    # ---- vídeos de encerramento + quadro limpo de cada um (como fundo de post)
    (OUT / 'video').mkdir()
    (OUT / 'fundos').mkdir()
    has_ffmpeg = shutil.which('ffmpeg') is not None
    for n in range(1, 7):
        mp4 = SRC / 'logo-animada' / f'AWS_EndCard_9x16_Option{n}.mp4'
        if not mp4.exists():
            continue
        dest = OUT / 'video' / f'endcard-{n}.mp4'
        shutil.copy2(mp4, dest)
        put(dest, 'video')
        if has_ffmpeg:
            jpg = OUT / 'fundos' / f'endcard-{n}.jpg'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', '0.5', '-i', str(mp4), '-frames:v', '1', '-q:v', '3', str(jpg)], check=True)
            put(jpg, 'fundo')
    if not has_ffmpeg:
        print('ffmpeg não encontrado: fundos/ não foi gerado')

    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
    total = sum(x['bytes'] for x in manifest)
    print(f'{len(manifest)} arquivos, {total / 1024 / 1024:.1f} MB em {OUT}')


main()
