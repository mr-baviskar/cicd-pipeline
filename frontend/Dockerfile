# syntax=docker/dockerfile:1

# ---- Stage 1: build the static export ----
FROM node:26-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- Stage 2: serve the exported site with nginx (port 8080, GET /) ----
# nginx-unprivileged runs the master process as UID 101 (non-root) and listens
# on 8080, so the container can satisfy the "restricted" Pod Security Standard
# (runAsNonRoot, no NET_BIND_SERVICE capability, read-only root filesystem).
FROM nginxinc/nginx-unprivileged:1.29-alpine AS runtime
USER root
RUN apk upgrade --no-cache
USER 101
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
