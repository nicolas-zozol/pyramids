import { defineConfig } from 'vitest/config';

/** One local Postgres serves every spec: the files run one after the other. */
export default defineConfig({
  test: {
    include: [
      'server/src/**/*.spec.ts',
      'ui/src/**/*.spec.{ts,tsx}',
      'scripts/**/*.spec.ts',
      'deploy/**/*.spec.ts',
    ],
    environment: 'node',
    fileParallelism: false,
    hookTimeout: 20000,
  },
});
