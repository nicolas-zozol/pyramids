/**
 * App ninja — starts the action server of Ninja: reads the environment, wires the memory store, listens on 127.0.0.1.
 *
 * Design: features/ninja-epic/action-loop-spike/action-loop-spike.design.md
 * Requirements: R-ACTIONLOOP-61, R-ACTIONLOOP-62
 */
import { createActionLoop, createMemoryActionStore } from './actions/index.ts';
import { ConfigError, loadConfig } from './config.ts';
import { buildServer } from './http/index.ts';

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  const loop = createActionLoop(createMemoryActionStore());
  const app = buildServer({
    loop,
    longPollTimeoutMs: config.longPollTimeoutMs,
  });
  await app.listen({ host: '127.0.0.1', port: config.port });
}

main().catch((error: unknown) => {
  const known = error instanceof ConfigError;
  process.stderr.write(`${known ? error.message : 'start failed'}\n`);
  process.exit(1);
});
