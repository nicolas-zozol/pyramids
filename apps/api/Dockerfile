# Built from the repository root: docker build -f apps/api/Dockerfile .
# Yarn 4 needs yarn.lock, .yarnrc.yml, .yarn/releases and the package.json of every
# workspace to install one of them; Dockerfile.dockerignore keeps only those and the app.
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn/releases .yarn/releases
COPY apps apps
COPY packages packages

RUN node .yarn/releases/yarn-4.17.1.cjs workspaces focus @robusta/api --production \
  && node .yarn/releases/yarn-4.17.1.cjs cache clean --all

USER node
EXPOSE 8080
CMD ["node", "apps/api/src/main.ts"]
