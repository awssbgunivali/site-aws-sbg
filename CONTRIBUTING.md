# Como contribuir

Obrigado por querer ajudar! Este é o site dos AWS Student Builder Groups: uma plataforma onde cada grupo tem o
próprio site e o líder configura tudo pelo painel, sem mexer em código.

## Rodando

1. Prepare o banco com o repositório [`supabase-aws-sbg`](../supabase-aws-sbg) (veja o `docs/PRIMEIROS-PASSOS.md` dele).
2. Aqui: `npm install`, `cp exemple.env .env` (preencha as chaves do Supabase) e `npm run dev`.

## Antes de abrir um pull request

```bash
npm run lint    # sem erros nem avisos
npm test        # Vitest
npm run build
```

## Regras da casa

- **Nada de dado de grupo no código.** Nome, redes, equipe, eventos, cores e textos de um grupo vêm do banco e são
  editados no painel. Se você precisar de um campo novo, crie a coluna (migration) e o campo no painel.
- **Textos em três idiomas.** Todo texto da interface entra em `src/i18n` (pt, en e es) ou em `src/i18n/groups.ts`.
  Use `{group}`, `{short}` e `{school}` para citar o grupo.
- **Grade do kit.** Os componentes seguem a grade de células (`src/components/grid`): tamanhos em células inteiras.
- **Comentários em português**, explicando o porquê, no mesmo tom do código ao redor.
- **Marca da Amazon:** não inclua fontes, logos ou ícones da Amazon no repositório (veja `docs/FONTES.md`).

## Reportando problemas

Abra uma issue com os passos para reproduzir. Falhas de segurança: veja `SECURITY.md`.
