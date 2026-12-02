FROM node:20-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm config set strict-ssl false \
  && NODE_TLS_REJECT_UNAUTHORIZED=0 npm ci --no-audit --no-fund \
  || NODE_TLS_REJECT_UNAUTHORIZED=0 npm install --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src
RUN ./node_modules/.bin/tsc -p tsconfig.json

FROM node:20-bookworm-slim AS runtime

WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm config set strict-ssl false \
  && NODE_TLS_REJECT_UNAUTHORIZED=0 npm ci --omit=dev --no-audit --no-fund \
  || NODE_TLS_REJECT_UNAUTHORIZED=0 npm install --omit=dev --no-audit --no-fund

COPY --from=build /app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/server.js"]
