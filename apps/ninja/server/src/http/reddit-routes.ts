import type { FastifyPluginAsync } from 'fastify';
import type { PlaceBook } from '../places/index.ts';
import { parseRedditAccount, type Reddit } from '../reddit/index.ts';

interface RedditRoutesOptions {
  reddit: Reddit;
  places: PlaceBook;
}

/** The routes of Reddit: the account header and the subreddits with their pause. */
export const redditRoutes: FastifyPluginAsync<RedditRoutesOptions> = async (app, { reddit, places }) => {
  app.get('/api/reddit/account', async (_request, reply) => {
    const account = await reddit.accounts.read();
    return account === null
      ? reply.code(404).send({ error: 'reddit-account-unknown' })
      : reply.code(200).send(account);
  });

  app.post('/api/reddit/account', async (request, reply) => {
    const input = parseRedditAccount(request.body);
    if (input === undefined) {
      return reply.code(400).send({ error: 'invalid-reddit-account' });
    }
    return reply.code(200).send(await reddit.accounts.write(input));
  });

  app.get('/api/reddit/subreddits', async (_request, reply) => {
    const subreddits = [];
    for (const place of await places.list('reddit')) {
      const view = await places.view(place.id);
      if (view !== undefined) {
        subreddits.push({ ...view, pause: (await reddit.pauses.of(place.id)) ?? null });
      }
    }
    return reply.code(200).send({ subreddits });
  });
};
