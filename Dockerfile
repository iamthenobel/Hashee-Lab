FROM node:22-alpine

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

# Render provides service variables as Docker build args.
# Export the public Vite configuration into the build environment.
ARG VITE_NEON_AUTH_URL
ARG VITE_NEON_DATA_API_URL
ENV VITE_NEON_AUTH_URL=${VITE_NEON_AUTH_URL}
ENV VITE_NEON_DATA_API_URL=${VITE_NEON_DATA_API_URL}

# Fail the build instead of publishing a frontend without Neon Auth.
RUN test -n "$VITE_NEON_AUTH_URL" && pnpm run build

ENV NODE_ENV=production

EXPOSE 3000

CMD ["pnpm", "start"]
