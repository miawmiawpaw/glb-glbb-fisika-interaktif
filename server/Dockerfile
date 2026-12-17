# Build dari akar repo: docker build -f server/Dockerfile -t labgerak-server .
# Variabel DB_*, JWT_SECRET, SMTP_*, APP_URL diberikan saat `docker run` (--env-file).
FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/physics/package.json shared/physics/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --omit=dev -w server -w @glb/physics
COPY shared/physics shared/physics
COPY server server
RUN mkdir -p server/uploads && chown -R node server/uploads
USER node
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
WORKDIR /app/server
CMD ["node", "src/index.js"]
