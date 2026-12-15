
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

# Build React frontend
RUN pnpm run build

ENV NODE_ENV=production

EXPOSE 3000

# Start Express production server
CMD ["pnpm", "start"]
