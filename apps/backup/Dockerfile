FROM postgres:16-alpine3.25 AS postgres-client

FROM node:24-alpine3.25 AS base
RUN apk add --no-cache krb5-libs libcrypto3 libldap libssl3 libedit lz4-libs zlib zstd-libs
COPY --from=postgres-client /usr/local/bin/pg_dump /usr/local/bin/pg_restore /usr/local/bin/psql /usr/local/bin/
COPY --from=postgres-client /usr/local/lib/libpq.so.5 /usr/local/lib/
RUN pg_dump --version && pg_restore --version && psql --version

FROM base AS build
ENV HUSKY=0
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/backup/package.json apps/backup/
RUN pnpm install --frozen-lockfile --filter "@atrium/backup..."
COPY packages/shared packages/shared
COPY apps/backup apps/backup
RUN pnpm --filter "@atrium/backup..." build
RUN pnpm --filter @atrium/backup deploy --prod --legacy /deploy

FROM base AS runtime
WORKDIR /app
COPY --from=build /deploy ./
RUN mkdir /backups && chown node:node /backups
USER node
CMD ["node", "dist/main.js"]
