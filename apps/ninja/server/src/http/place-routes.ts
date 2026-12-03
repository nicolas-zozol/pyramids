import type { FastifyPluginAsync } from 'fastify';
import type { PlaceBook } from '../places/index.ts';
import type { SiteBook } from '../sites/index.ts';
import { replyRefusal } from './errors.ts';
import { parseId } from './ids.ts';

interface PlaceRoutesOptions {
  places: PlaceBook;
  sites: SiteBook;
}

/** The routes of the sites, the places and the counters of the account in a place. */
export const placeRoutes: FastifyPluginAsync<PlaceRoutesOptions> = async (app, { places, sites }) => {
  app.get('/api/sites', async (_request, reply) => reply.code(200).send({ sites: await sites.list() }));

  app.get('/api/places', async (request, reply) => {
    const { platform } = request.query as Record<string, unknown>;
    if (platform !== 'forum' && platform !== 'reddit') {
      return reply.code(400).send({ error: 'invalid-platform' });
    }
    return reply.code(200).send({ places: await places.list(platform) });
  });

  app.get<{ Params: { id: string } }>('/api/places/:id', async (request, reply) => {
    const id = parseId(request.params.id);
    const view = id === undefined ? undefined : await places.view(id);
    return view === undefined
      ? reply.code(404).send({ error: 'place-not-found' })
      : reply.code(200).send(view);
  });

  app.patch<{ Params: { id: string } }>('/api/places/:id/counters', async (request, reply) => {
    const id = parseId(request.params.id);
    if (id === undefined) {
      return reply.code(404).send({ error: 'place-not-found' });
    }
    const body = request.body;
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return reply.code(400).send({ error: 'invalid-counters' });
    }
    const { messages, messagesWithLink, lastMessageAt } = body as Record<string, unknown>;
    try {
      const view = await places.setCounters(id, {
        messages: messages as number,
        messagesWithLink: messagesWithLink as number,
        ...(lastMessageAt === undefined ? {} : { lastMessageAt: lastMessageAt as string }),
      });
      return reply.code(200).send(view);
    } catch (error) {
      return replyRefusal(reply, error);
    }
  });
};
