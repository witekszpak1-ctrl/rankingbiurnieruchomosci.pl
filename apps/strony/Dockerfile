# flyilo (apps/strony) na serwerze PH24 (Coolify). Base directory w Coolify: /apps/strony.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 STRONY_DATA_DIR=/data
COPY --from=build /app ./
# Dane (plik strony.json), gdy nie ma STRONY_DATABASE_URL. W Coolify podepnij tu trwały wolumin.
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 3200
CMD ["npm", "start"]
