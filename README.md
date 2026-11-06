<div align="center">

# Site · AWS Student Builder Groups

**Uma plataforma, vários grupos.** Cada AWS Student Builder Group tem o próprio site (sobre, equipe, eventos,
galeria, apoiadores e membros) e o líder configura tudo por um painel, sem mexer em código.

> **Projeto da comunidade, não oficial.** Este projeto é feito por estudantes e voluntários da comunidade AWS Student Builder Groups. Não é um produto oficial da AWS, nem é mantido ou endossado pela Amazon Web Services. AWS e Amazon Web Services são marcas da Amazon.com, Inc. ou de suas afiliadas.


</div>

---

## Como funciona

- `/` — página do **programa**: o que são os AWS Student Builder Groups, números, pilares, benefícios (Student Rewards), eventos do ecossistema AWS, FAQ e a porta de entrada para os grupos. É igual para todos.
- `/grupos` — lista de todos os grupos, com busca.
- `/galeria` e `/membros` — a galeria e o mural de TODOS os grupos juntos; cada foto e cada pessoa traz o selo do grupo.
- `/<grupo>` — o site **só do grupo**: Home, `/sobre` (apresentação e linha do tempo), `/equipe`, `/eventos`, `/galeria`, `/membros`, `/comece`.
- `/<grupo>/dashboard` — painel do grupo, em abas, conforme o cargo da pessoa **naquele grupo**:

| Aba | Quem | O que faz |
|---|---|---|
| **Grupo** | líder | Nome, instituição, cidade, textos (PT/EN/ES), redes sociais, links (grupo de estudos, chamada de palestrantes, apoio), recursos (mural, inscrição) e mascote |
| **Equipe** | líder | Gestões por ano, com líder e core team, ligadas aos perfis |
| **Membros** | líder | Quem participa, cargos, convite por e-mail, mural, exportação em CSV |
| **Eventos** | core, líder | Meetups e Student Community Day, palestrantes, programação, apoiadores, inscritos |
| **Apoiadores** | core, líder | Logos e textos nos 3 idiomas |
| **Comunicados** | core, líder | E-mail para os membros do grupo |
| **Galeria** | core, líder | Fotos do grupo |

- `/login`, `/perfil` — a conta é uma só e vale em todos os grupos; em **Meus grupos** a pessoa escolhe em quais aparece no mural.
- `/grupos/novo` — pedido de novo grupo (precisa de login); o administrador aprova no `/admin`.
- `/admin` — administrador da plataforma: pedidos de grupo, criação de grupos, líder e domínio próprio de cada um,
  e as configurações da plataforma (nome, região, frase da página inicial, redes e os textos do programa).

Cargos (`member`, `speaker`, `core`, `leader`) são **por grupo** (tabela `group_members`). As regras de acesso são
garantidas pelo banco (RLS), não só pela interface.

## Rodando localmente

Precisa do repositório `supabase-aws-sbg` aplicado em um projeto Supabase (veja o `docs/PRIMEIROS-PASSOS.md` dele).

```bash
npm install
cp exemple.env .env     # preencha VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY
                        # opcional: VITE_PLATFORM_NAME e VITE_PLATFORM_REGION (ex.: Brasil)
npm run dev             # http://localhost:5173
```

```bash
npm run lint    # ESLint
npm test        # Vitest
npm run build   # tsc + vite build, gera dist/
```

## Estrutura

```
src/
  groups/        grupo da rota (/:slug): contexto, links com prefixo, configuração (redes, mascote, recursos)
  pages/         ProgramHome (programa), Grupos (lista), Home (do grupo), Sobre, Equipe, Eventos, Galeria, Membros, Comece,
                 Dashboard (abas), Perfil, Auth, Admin
  components/    grade do kit, seções, painéis do Dashboard (GroupSettings, TeamAdmin, MembersAdmin...)
  i18n/          textos PT/EN/ES. Marcadores {group}, {short} e {school} viram o nome do grupo
  lib/           acesso ao Supabase por assunto (team, members, sponsors, gallery, groups...)
  data/          só o que é do PROGRAMA (links da AWS, eventos do ecossistema)
```

Nenhum dado de grupo fica no código: equipe, eventos, apoiadores, redes, logo, cor e textos vêm do banco.
Os textos do programa (números, pilares, benefícios, FAQ) têm um padrão no código e podem ser trocados no `/admin`.

## Configuração (`.env`)

| Variável | Para quê |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Projeto Supabase (obrigatórias) |
| `VITE_PLATFORM_NAME`, `VITE_PLATFORM_REGION` | Nome e região padrão da plataforma (o `/admin` pode trocar) |
| `VITE_PLATFORM_URL` | Endereço principal, para os links de volta quando um grupo usa domínio próprio |
| `VITE_AUTH_COOKIE_DOMAIN` | Login compartilhado entre subdomínios (ex.: domínios dos grupos) |

## Domínio próprio de um grupo

O administrador define o domínio no `/admin`. Aberto por esse domínio, o site inteiro vira o site do grupo, sem
o `/<grupo>` nos endereços. Passo a passo no `docs/PRIMEIROS-PASSOS.md` do repositório do Supabase.

## Deploy

Site estático (Vite). Guia para S3 + CloudFront em [`docs/DEPLOY-AWS.md`](docs/DEPLOY-AWS.md); também há `Dockerfile`
(nginx) e `wrangler.jsonc` (Cloudflare). Na **Cloudflare**, o Worker em `worker/` ainda gera o `sitemap.xml` com
todos os grupos e a prévia de link de cada grupo (título, descrição e logo ao compartilhar no WhatsApp/LinkedIn);
preencha `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` nas `vars` do `wrangler.jsonc`. Em qualquer um, o servidor precisa devolver o `index.html` para rotas
desconhecidas (SPA). No Supabase, adicione a URL do site em Authentication > URL Configuration > Redirect URLs.

## Créditos

Os ícones de redes sociais vêm do [Font Awesome Free](https://fontawesome.com) (Brands), licença
[CC BY 4.0](https://fontawesome.com/license/free).

## Marca e licença

Código sob licença **MIT** (veja `LICENSE`). Fontes, ícones e logos da AWS **não** estão neste repositório nem
cobertos pela licença: veja [`docs/FONTES.md`](docs/FONTES.md). Para contribuir, veja `CONTRIBUTING.md`.
