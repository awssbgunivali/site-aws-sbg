#!/usr/bin/env node
// Envia a pasta preparada por prepare-brand-assets.py para o bucket "brand" do Supabase.
// A chave service_role fica só no seu terminal (nunca em arquivo nem no código):
//
//   SUPABASE_SERVICE_ROLE_KEY=<chave> node scripts/upload-brand-assets.mjs [pasta] [--dry-run]
//
// Chave: painel do Supabase → Project Settings → API → service_role (secret).
// Pasta padrão: ../assets/_bucket/brand. Pode rodar de novo: envia por cima (upsert).
// Variável SUPABASE_URL (obrigatória): a URL do seu projeto Supabase.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const folderArg = args.find((a) => !a.startsWith('--'));
const ROOT = path.resolve(folderArg || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', '_bucket', 'brand'));
if (!process.env.SUPABASE_URL) {
  console.error('Defina SUPABASE_URL (ex.: https://abcdefgh.supabase.co).');
  process.exit(1);
}
const URL_BASE = process.env.SUPABASE_URL.replace(/\/$/, '');
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = 'brand';
const CACHE = '2592000'; // 30 dias: se trocar um arquivo, o navegador de quem já viu pode demorar a pegar

const TYPES = {
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.ai': 'application/postscript', '.json': 'application/json',
};

if (!fs.existsSync(ROOT)) { console.error(`Pasta não encontrada: ${ROOT}\nRode antes: python3 scripts/prepare-brand-assets.py`); process.exit(1); }
if (!KEY && !dryRun) { console.error('Defina SUPABASE_SERVICE_ROLE_KEY (painel do Supabase → Project Settings → API → service_role).'); process.exit(1); }

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p); else files.push(p);
  }
})(ROOT);

const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');
const mb = files.reduce((s, f) => s + fs.statSync(f).size, 0) / 1024 / 1024;
console.log(`${files.length} arquivos (${mb.toFixed(1)} MB) de ${ROOT} → ${URL_BASE}/storage/v1/object/public/${BUCKET}/`);
if (dryRun) { files.slice(0, 8).forEach((f) => console.log('  ', rel(f))); console.log('  … (dry-run: nada foi enviado)'); process.exit(0); }

const encode = (p) => p.split('/').map(encodeURIComponent).join('/');
let done = 0;
const failed = [];

async function send(file) {
  const p = rel(file);
  const res = await fetch(`${URL_BASE}/storage/v1/object/${BUCKET}/${encode(p)}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, apikey: KEY, 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'x-upsert': 'true', 'cache-control': `max-age=${CACHE}` },
    body: fs.readFileSync(file),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 160)}`);
  process.stdout.write(`\r${++done}/${files.length}  ${p.slice(0, 60).padEnd(60)}`);
}

// 4 por vez
const queue = [...files];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) {
    const f = queue.shift();
    try { await send(f); } catch (e) { failed.push([rel(f), e.message]); }
  }
}));
console.log();

// Confere: cada arquivo tem que abrir pela URL pública (é o que o site usa)
let missing = 0;
for (const f of files.filter((x) => /\.(woff2|svg|png|jpg)$/.test(x)).slice(0, 25)) {
  const r = await fetch(`${URL_BASE}/storage/v1/object/public/${BUCKET}/${encode(rel(f))}`, { method: 'HEAD' });
  if (!r.ok) { missing++; console.log('  não abriu:', rel(f), r.status); }
}
if (failed.length) { console.log(`\n${failed.length} falharam:`); failed.forEach(([p, m]) => console.log('  ', p, '→', m)); process.exit(1); }
console.log(missing ? `\nEnviado, mas ${missing} não abriram pela URL pública: confira se rodou a migration do bucket (público).` : '\nPronto: tudo enviado e abrindo pela URL pública.');
