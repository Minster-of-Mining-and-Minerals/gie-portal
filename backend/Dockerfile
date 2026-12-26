# GIE portal API (Express). Built by docker compose; see ../docker-compose.yml.
FROM node:24-alpine
WORKDIR /app

# Build tools for native modules (bcrypt, sharp).
RUN apk add --no-cache python3 make g++ libc6-compat

COPY package*.json ./
# sequelize-cli (needed at start-up) is a dev dependency, so dev packages are kept.
RUN npm ci --no-audit --no-fund

COPY . .
# Uploaded and protected files are mounted from the server (see docker-compose.yml).
RUN mkdir -p uploads storage

EXPOSE 4000
# On every start: apply new database changes, make sure permissions exist, then start.
CMD ["sh", "-c", "npx sequelize-cli db:migrate && npx sequelize-cli db:seed --seed 20260622130000-seed-production-permissions.js && npm start"]
