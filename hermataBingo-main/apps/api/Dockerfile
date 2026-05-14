# Build Stage
FROM node:20-alpine AS builder
WORKDIR /app

# Install build dependencies for better-sqlite3
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages/shared/package.json ./packages/shared/package.json

# Install all dependencies
RUN npm install

# Copy the rest of the source code
COPY . .

# Build shared package and API
# We want the build to fail if there are typescript errors so we don't get silent runtime crashes
RUN npm run build -w @bingo/shared
RUN npm run build -w @bingo/api

# Production dependencies only
# RUN npm prune --production

# Production Stage
FROM node:20-alpine
WORKDIR /app

# Install runtime dependencies for better-sqlite3
RUN apk add --no-cache python3 make g++

# Copy everything from builder to avoid "dist not found" errors
# This ensures all built files and node_modules are present
COPY --from=builder /app /app

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Expose the API port
EXPOSE 3000

# Run the server
WORKDIR /app/apps/api
CMD ["npm", "run", "start"]
