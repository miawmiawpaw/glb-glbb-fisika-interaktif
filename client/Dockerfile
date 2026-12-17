# Build dari akar repo: docker build -f client/Dockerfile -t labgerak-client .
# Jalankan: docker run -p 8080:80 -e API_UPSTREAM=http://<host-server>:3000 labgerak-client
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/physics/package.json shared/physics/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci -w client -w @glb/physics
COPY shared/physics shared/physics
COPY client client
RUN npm run build -w client

FROM nginx:alpine
ENV API_UPSTREAM=http://server:3000
RUN mkdir -p /etc/nginx/templates && printf '%s\n' \
  'server {' \
  '  listen 80;' \
  '  root /usr/share/nginx/html;' \
  '  client_max_body_size 51m;' \
  '  location /api/ { proxy_pass ${API_UPSTREAM}; }' \
  '  location /uploads/ { proxy_pass ${API_UPSTREAM}; }' \
  '  location / { try_files $uri /index.html; }' \
  '}' > /etc/nginx/templates/default.conf.template
COPY --from=build /app/client/dist /usr/share/nginx/html
EXPOSE 80
