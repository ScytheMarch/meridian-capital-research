# ─────────────────────────────────────────────────────────────────────────────
# Multi-stage Dockerfile for the Meridian Capital Research dashboard.
#
# - "deps"     installs node_modules using the lockfile (cached layer)
# - "builder"  runs `next build` to produce the standalone server bundle
# - "runner"   minimal Alpine image that only carries the built artifacts
#
# Final image is ~150MB; runs as non-root `node` user; listens on $PORT (3000).
# Build:  docker build -t meridian:latest .
# Run:    docker run -p 3000:3000 --env-file .env.local meridian:latest
# ─────────────────────────────────────────────────────────────────────────────

# Use Node 22 LTS — required by Next 16.
ARG NODE_VERSION=22-alpine

# ── 1. Dependencies ──────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS deps
WORKDIR /app

# libc6-compat covers binaries Next sometimes pulls in.
RUN apk add --no-cache libc6-compat

# Copy lockfiles first so this layer caches when only source changes.
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund

# ── 2. Builder ───────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS builder
WORKDIR /app

# Pull in the cached node_modules.
COPY --from=deps /app/node_modules ./node_modules

# Now copy the rest of the source. Anything in .dockerignore is excluded.
COPY . .

# Bake the FRED key (and any other build-time env) so the static pages can
# render. Pass them at build time:
#   docker build --build-arg FRED_API_KEY=xxx -t meridian:latest .
# Or skip — the running container can override at runtime via --env-file.
ARG FRED_API_KEY
ARG NEXT_PUBLIC_USE_LIVE_DATA=1
ENV FRED_API_KEY=$FRED_API_KEY
ENV NEXT_PUBLIC_USE_LIVE_DATA=$NEXT_PUBLIC_USE_LIVE_DATA
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ── 3. Runner ────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Run as the unprivileged "node" user that ships in the base image.
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 nextjs

# Static + standalone server bundle from the builder stage.
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

# The standalone build emits a server.js entrypoint at the project root.
CMD ["node", "server.js"]
