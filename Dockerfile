FROM node:24-alpine AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev
COPY server/src ./src
COPY server/migrations ./migrations
COPY server/scripts/import-firebase.ts ./scripts/
COPY --from=web /app/dist /web
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4180 WEB_ROOT=/web TRUST_PROXY=1
USER node
EXPOSE 4180
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:4180/api/health || exit 1
# Run one copy only: live updates are passed between people inside this process.
CMD ["node", "src/index.ts"]
