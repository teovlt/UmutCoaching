FROM node:24-alpine AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.11.1 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build

FROM node:24-alpine
WORKDIR /app
# ffmpeg compresses the videos uploaded from /admin (D30)
RUN apk add --no-cache ffmpeg
RUN corepack enable && corepack prepare pnpm@10.11.1 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod
COPY --from=builder /app/dist ./dist
ENV NODE_ENV=production
# Uploaded photos and database backups live in volumes mounted here (see compose.yaml)
RUN mkdir -p /app/uploads /app/backups && chown node:node /app/uploads /app/backups
USER node
EXPOSE 4000
CMD ["node", "dist/index.js"]
