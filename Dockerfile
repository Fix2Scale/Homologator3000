# Imagen portable del Homologator 3000 (A3). Corre en la infraestructura de la universidad
# con su propio Supabase (autohospedado o en la nube) y su propia llave de IA.
FROM node:22-alpine AS base
RUN corepack enable

FROM base AS dependencias
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS construccion
WORKDIR /app
COPY --from=dependencias /app/node_modules ./node_modules
COPY . .
# Las variables NEXT_PUBLIC_* se fijan al construir: pásalas con --build-arg.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

FROM node:22-alpine AS ejecucion
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=construccion --chown=app:app /app/.next/standalone ./
COPY --from=construccion --chown=app:app /app/.next/static ./.next/static
COPY --from=construccion --chown=app:app /app/public ./public
USER app
EXPOSE 3000
CMD ["node", "server.js"]
