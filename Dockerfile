# syntax=docker/dockerfile:1

# ───────── Build ─────────
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .

# As variáveis VITE_* são embutidas no bundle em tempo de build (a chave publishable é pública por design)
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_AUTH_COOKIE_DOMAIN
ARG VITE_PLATFORM_NAME
ARG VITE_PLATFORM_REGION
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY \
    VITE_AUTH_COOKIE_DOMAIN=$VITE_AUTH_COOKIE_DOMAIN \
    VITE_PLATFORM_NAME=$VITE_PLATFORM_NAME \
    VITE_PLATFORM_REGION=$VITE_PLATFORM_REGION

RUN npm run build

# ───────── Produção (nginx, em vez do vite preview) ─────────
FROM nginx:1.27-alpine AS prod
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx-security.conf /etc/nginx/snippets/security.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1
