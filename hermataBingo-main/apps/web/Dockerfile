# Build Stage
FROM node:20-alpine AS builder
WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages/shared/package.json ./packages/shared/package.json

# Install dependencies
RUN npm install

# Copy the rest of the source code
COPY . .

# Build shared package and Web app
RUN npm run build -w @bingo/shared
RUN npm run build -w @bingo/web

# Production Stage
FROM nginx:stable-alpine
WORKDIR /usr/share/nginx/html

# Copy build artifacts from builder to nginx
COPY --from=builder /app/apps/web/dist .

# Copy nginx config if needed (custom config for SPA routing)
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
