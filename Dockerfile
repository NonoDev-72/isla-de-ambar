# Compila la web con Vite
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY vite.config.js LICENSE ./
COPY scripts/licenses.mjs ./scripts/
COPY client ./client
COPY shared ./shared
RUN npm run build

# Imagen final: solo el servidor, el motor compartido, la web compilada y ws
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8787
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server ./server
COPY shared ./shared
COPY --from=build /app/dist ./dist
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- "http://127.0.0.1:$PORT/salud" || exit 1
CMD ["node", "server/index.ts"]
