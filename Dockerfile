FROM node:22-alpine

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY --chown=node:node . .

# Render provides service variables as Docker build args.
# Export the public Vite configuration into the build environment.
ARG VITE_NEON_AUTH_URL
ARG VITE_NEON_DATA_API_URL
ENV VITE_NEON_AUTH_URL=${VITE_NEON_AUTH_URL}
ENV VITE_NEON_DATA_API_URL=${VITE_NEON_DATA_API_URL}

# Fail the build instead of publishing a frontend without Neon Auth.
RUN test -n "$VITE_NEON_AUTH_URL" && pnpm run build

ENV NODE_ENV=production

# Run as the unprivileged Node.js user in production.
USER node

EXPOSE 3000

# Use the health endpoint implemented by the Express server.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["pnpm", "start"]
