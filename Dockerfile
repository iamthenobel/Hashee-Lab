FROM node:22-alpine

WORKDIR /app

# Enable Corepack and pnpm
RUN corepack enable

# Copy dependency manifests, including pnpm configuration
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install using the repository's pinned pnpm version
RUN pnpm install --frozen-lockfile

# Copy application source
COPY . .

# Render passes service environment variables as Docker build args.
# Vite embeds VITE_* values into the frontend at build time.
ARG VITE_NEON_AUTH_URL
ARG VITE_NEON_DATA_API_URL

# Build React frontend
RUN pnpm run build

ENV NODE_ENV=production

EXPOSE 3000

# Start Express production server
CMD ["pnpm", "start"]
