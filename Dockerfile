# ==============================================================================
# Multi-stage Dockerfile for Next.js Production Build
# ==============================================================================

FROM node:20-alpine AS base

# Prisma requires OpenSSL at runtime
RUN apk add --no-cache openssl

# ------------------------------------------------------------------------------
# Dependencies
# ------------------------------------------------------------------------------

FROM base AS deps

WORKDIR /app

COPY package.json package-lock.json* ./

RUN npm ci

# ------------------------------------------------------------------------------
# Builder
# ------------------------------------------------------------------------------

FROM base AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules

COPY . .

# Generate Prisma Client with the correct Alpine/OpenSSL engine
RUN npx prisma generate

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

RUN npm run build

# ------------------------------------------------------------------------------
# Production
# ------------------------------------------------------------------------------

FROM base AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/prisma ./prisma

# Give the runtime user permission to write Next.js cache
RUN mkdir -p /app/.next/cache \
    && chown -R nextjs:nodejs /app/.next

USER nextjs

EXPOSE 10000

CMD ["npm", "start"]