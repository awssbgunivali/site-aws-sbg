# Deploy na AWS (S3 + CloudFront)

O GitHub Actions ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) roda lint, testes e build a cada pull request. A cada push na `main`
(ou pelo botão **Run workflow**) ele também publica o build do **site do AWS SBG** num bucket S3, sem guardar nenhuma
chave da AWS no GitHub: o login é por **OIDC**, com uma role que só este repositório consegue assumir.

```
push na main ─▶ GitHub Actions ─▶ lint · testes · build ─▶ OIDC ─▶ S3 (privado) ◀─ CloudFront (HTTPS, cache, domínio) ◀─ visitante
```

> O bucket fica **privado**. Quem entrega o site ao público é o CloudFront (com OAC). Assim dá para ter HTTPS, domínio próprio,
> cabeçalhos de segurança e as rotas do React Router funcionando, coisas que o "site estático" do S3 sozinho não faz bem.

## O que o workflow faz no deploy

1. Baixa o `dist/` gerado no job de build (o mesmo que passou nos testes).
2. Entra na AWS assumindo a role `AWS_ROLE_ARN`.
3. Envia primeiro `assets/` e `fonts/` (nomes com hash, **cache de 1 ano**), depois o restante (**1 hora**, apagando o que saiu do projeto) e,
   por último, o `index.html` (**sem cache**). Quem abrir o site durante o deploy nunca vê uma página apontando para arquivo que ainda não subiu.
4. Se `CLOUDFRONT_DISTRIBUTION_ID` estiver definida, limpa o cache do CloudFront (`/*`).
5. O arquivo `public/_headers` **não** é enviado: ele é só da Cloudflare. Na AWS, os cabeçalhos vêm da *response headers policy* (passo 5 abaixo).

## Configuração (uma vez só)

Troque `SEU_BUCKET`, `SEU_ACCOUNT_ID` e `SUA_REGIAO` (ex.: `sa-east-1`) pelos seus valores.

### 1. Bucket S3 (privado)

```bash
aws s3api create-bucket --bucket SEU_BUCKET --region SUA_REGIAO \
  --create-bucket-configuration LocationConstraint=SUA_REGIAO   # em us-east-1, tire esta linha
aws s3api put-public-access-block --bucket SEU_BUCKET \
  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
```

### 2. CloudFront apontando para o bucket

No console: **CloudFront → Create distribution**

- **Origin**: o bucket S3 (endpoint REST, não o "website"), com **Origin access control (OAC)** e "Sign requests".
- **Default root object**: `index.html`.
- **Viewer protocol policy**: Redirect HTTP to HTTPS. Compressão ligada.
- **Alternate domain name (CNAME)** e certificado do **ACM** (o certificado precisa ser criado na região **us-east-1**), se for usar domínio próprio.
- Depois de criada, o console mostra a **bucket policy** para copiar. Ela fica assim:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "AllowCloudFrontRead",
    "Effect": "Allow",
    "Principal": { "Service": "cloudfront.amazonaws.com" },
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::SEU_BUCKET/*",
    "Condition": { "StringEquals": { "AWS:SourceArn": "arn:aws:cloudfront::SEU_ACCOUNT_ID:distribution/ID_DA_DISTRIBUICAO" } }
  }]
}
```

### 3. Rotas do React Router (obrigatório)

O app é uma SPA: `/eventos` não existe como arquivo. Na distribuição, em **Error pages → Create custom error response**, crie duas regras:

| HTTP error code | Response page path | HTTP response code |
|-----------------|--------------------|--------------------|
| 403 | `/index.html` | 200 |
| 404 | `/index.html` | 200 |

(Com o bucket privado, uma chave inexistente devolve 403, por isso as duas.)

As páginas públicas (`/sobre`, `/eventos`, `/comece`...) **existem** no bucket: o build gera `dist/sobre.html` com título e
Open Graph da página (`scripts/prerender-meta.ts`) e o workflow envia também uma cópia sem extensão (`sobre`). Assim o
link compartilhado mostra a página certa; as regras acima só cobrem rotas sem página própria (ex.: `/dashboard`).

### 4. Login do GitHub na AWS (OIDC)

Provedor de identidade (uma vez por conta AWS; se já existir, pule):

```bash
aws iam create-open-id-connect-provider \
  --url https://token.actions.githubusercontent.com \
  --client-id-list sts.amazonaws.com
```

Crie a role `github-deploy-site-aws-sbg` com esta **trust policy** (só a branch `main` deste repositório entra):

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "arn:aws:iam::SEU_ACCOUNT_ID:oidc-provider/token.actions.githubusercontent.com" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": "repo:SEU-USUARIO/site-aws-sbg:ref:refs/heads/main"
      }
    }
  }]
}
```

E esta **permissão** (mínima: só este bucket e, se houver, a invalidação do CloudFront):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": ["s3:ListBucket"], "Resource": "arn:aws:s3:::SEU_BUCKET" },
    { "Effect": "Allow", "Action": ["s3:PutObject", "s3:DeleteObject"], "Resource": "arn:aws:s3:::SEU_BUCKET/*" },
    { "Effect": "Allow", "Action": ["cloudfront:CreateInvalidation"], "Resource": "arn:aws:cloudfront::SEU_ACCOUNT_ID:distribution/ID_DA_DISTRIBUICAO" }
  ]
}
```

> Se um dia o job de deploy passar a usar um *Environment* do GitHub, o `sub` muda para `repo:SEU-USUARIO/site-aws-sbg:environment:NOME`.

### 5. Cabeçalhos de segurança

O site usa uma CSP rígida e outros cabeçalhos, definidos em [`public/_headers`](../public/_headers) (formato da Cloudflare). Na AWS eles viram uma
*response headers policy* do CloudFront. O arquivo [`aws/response-headers-policy.json`](aws/response-headers-policy.json) já está pronto:

```bash
aws cloudfront create-response-headers-policy \
  --response-headers-policy-config file://docs/aws/response-headers-policy.json
```

Depois, em **CloudFront → Behaviors → Edit → Response headers policy**, escolha `site-aws-sbg-seguranca`.

Se mudar a CSP em `public/_headers` (ex.: um novo serviço externo), atualize o JSON também: o CI
(`scripts/check-headers.mjs`) falha se eles ficarem diferentes.

### 6. Variáveis no GitHub

Em **Settings → Secrets and variables → Actions → Variables** (aba *Variables*, não *Secrets*):

| Variável | Valor | Obrigatória |
|----------|-------|-------------|
| `AWS_ROLE_ARN` | `arn:aws:iam::SEU_ACCOUNT_ID:role/github-deploy-site-aws-sbg` | sim |
| `AWS_REGION` | `SUA_REGIAO` | sim |
| `S3_BUCKET` | `SEU_BUCKET` | sim |
| `CLOUDFRONT_DISTRIBUTION_ID` | ID da distribuição (ex.: `E2ABCDEF123456`) | não (sem ela o cache não é limpo) |
| `VITE_SUPABASE_URL` | URL do projeto Supabase | sim |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | chave *publishable* do Supabase | sim |
| `VITE_PLATFORM_NAME` | nome da plataforma (padrão: AWS Student Builder Groups) | não |
| `VITE_PLATFORM_REGION` | região/país desta instância (ex.: Brasil) | não |
| `VITE_AUTH_COOKIE_DOMAIN` | domínio-pai para o login valer em todos os subdomínios | não |

As variáveis `VITE_*` entram **dentro do código publicado** (qualquer visitante as enxerga), por isso não há segredo nelas: a chave do Supabase é a *publishable*,
protegida pelas políticas RLS do banco. O workflow também aceita as mesmas chaves como *Secrets*, caso o repositório já as tenha assim.

## Testando

1. Faça um push na `main` (ou **Actions → CI e deploy na AWS → Run workflow**).
2. No job **Publicar no S3**, o resumo mostra o bucket e o commit publicados.
3. Abra o endereço do CloudFront e um caminho direto (/eventos): deve abrir a página, não um erro.

## Problemas comuns

| Sintoma | Causa provável |
|---------|----------------|
| `Falta a variável de repositório …` | Faltou criar a variável na aba *Variables* (veja o passo 6). |
| `Not authorized to perform sts:AssumeRoleWithWebIdentity` | A trust policy não bate com o repositório/branch (`sub`) ou o provedor OIDC não existe na conta. |
| `AccessDenied` no `s3 sync` | A permissão da role não cobre o bucket (veja `ListBucket` no bucket e `PutObject`/`DeleteObject` nos objetos). |
| Página em branco / "Access Denied" em rota interna | Faltam as regras 403/404 → `/index.html` (passo 3). |
| Mudança não apareceu | Cache do navegador ou do CloudFront: confira `CLOUDFRONT_DISTRIBUTION_ID`. O `index.html` sai sem cache, os arquivos com hash mudam de nome. |
| Login não funciona no endereço novo | Adicione a URL em **Supabase → Authentication → URL Configuration → Redirect URLs**. |
