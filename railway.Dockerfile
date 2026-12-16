# syntax=docker/dockerfile:1.7
# Image for Railway: keeps the full source and dev tooling so the pre-deploy
# release step (migrations, seed, catalogue import) can run in the same image.
# The lean production image is ./Dockerfile; this one trades size for a one-service setup.
FROM node:22-bookworm-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# placeholder so modules load during the build; nothing connects to a database at build time
RUN DATABASE_URL=postgres://build:build@127.0.0.1:5432/build npm run build \
 && cp -r .next/static .next/standalone/.next/static \
 && if [ -d public ]; then cp -r public .next/standalone/public; fi
ENV NODE_ENV=production HOSTNAME=0.0.0.0
EXPOSE 3000
CMD ["node", ".next/standalone/server.js"]
