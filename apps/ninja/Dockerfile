# Built from the repository root: docker build -f apps/ninja/Dockerfile .
# Yarn 4 needs yarn.lock, .yarnrc.yml, .yarn/releases and the package.json of every
# workspace; Dockerfile.dockerignore keeps only those, the app and the design system.
FROM node:22-alpine AS build

WORKDIR /app

COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn/releases .yarn/releases
COPY apps apps
COPY packages packages

RUN node .yarn/releases/yarn-4.17.1.cjs workspaces focus @robusta/ninja @robusta/pyramids-design-system \
  && node .yarn/releases/yarn-4.17.1.cjs workspace @robusta/pyramids-design-system run build \
  && node .yarn/releases/yarn-4.17.1.cjs workspace @robusta/ninja run build

FROM node:22-alpine

ENV NODE_ENV=production
ENV HOST=0.0.0.0
WORKDIR /app

COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn/releases .yarn/releases
COPY apps/ninja/package.json apps/ninja/package.json
COPY packages/robusta-design-system/package.json packages/robusta-design-system/package.json

RUN node .yarn/releases/yarn-4.17.1.cjs workspaces focus @robusta/ninja --production \
  && node .yarn/releases/yarn-4.17.1.cjs cache clean --all

COPY apps/ninja/server/src apps/ninja/server/src
COPY apps/ninja/server/migrations apps/ninja/server/migrations
COPY apps/ninja/server/seed.json apps/ninja/server/seed.json
COPY --from=build /app/apps/ninja/ui/dist apps/ninja/ui/dist

USER node
EXPOSE 8080
CMD ["node", "apps/ninja/server/src/main.ts"]
