# Contexto de build: raíz del monorepo.  docker build -f apps/worker/Dockerfile .
# La versión de la imagen debe coincidir con la de `playwright` en apps/worker/package.json.
FROM mcr.microsoft.com/playwright:v1.64.1-noble

ENV CI=true \
    PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH
RUN corepack enable

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/core/package.json packages/core/
COPY apps/worker/package.json apps/worker/
# Solo el manifiesto de la web: el lockfile la referencia, pero no se instalan sus dependencias.
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter "@conforma/worker..."

COPY packages/core packages/core
COPY apps/worker apps/worker

ENV NODE_ENV=production
USER pwuser

CMD ["pnpm", "--filter", "@conforma/worker", "start"]
