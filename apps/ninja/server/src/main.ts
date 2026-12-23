/**
 * App ninja — starts the server of Ninja: reads the environment, connects and migrates Postgres, serves the API and, in production, the built UI.
 *
 * Design: features/ninja-epic/action-loop-spike/action-loop-spike.design.md
 * Requirements: R-ACTIONLOOP-61, R-ACTIONLOOP-62
 * Design: features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md
 * Requirements: R-NINJASKELETON-22, R-NINJASKELETON-44, R-NINJASKELETON-45, R-NINJASKELETON-46
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-21
 * Design: features/ninja-epic/reddit-ratio/reddit-ratio.design.md
 * Requirements: R-REDDITRATIO-24, R-REDDITRATIO-44
 * Design: features/ninja-epic/ninja-deploy/ninja-deploy.design.md
 * Requirements: R-NINJADEPLOY-61, R-NINJADEPLOY-62, R-NINJADEPLOY-63, R-NINJADEPLOY-64
 */
import { fileURLToPath } from 'node:url';
import { start, startupMessage } from './start.ts';

const directories = {
  migrations: fileURLToPath(new URL('../migrations', import.meta.url)),
  ui: fileURLToPath(new URL('../../ui/dist', import.meta.url)),
  seed: fileURLToPath(new URL('../seed.json', import.meta.url)),
};

try {
  const { app, pool } = await start(process.env, directories);
  const stop = () => {
    void app
      .close()
      .then(() => pool.end())
      .then(() => process.exit(0));
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
} catch (error: unknown) {
  process.stderr.write(`${startupMessage(error)}\n`);
  process.exit(1);
}
