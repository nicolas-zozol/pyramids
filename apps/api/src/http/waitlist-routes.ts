import type { FastifyPluginAsync } from 'fastify';
import type { Pool } from 'pg';
import { createWaitlist, type WaitlistName } from '../waitlist/index.ts';

const LISTS: WaitlistName[] = ['rooftop'];

/** The routes of the waiting lists: join by address, leave by token or by address. */
export const waitlistRoutes: FastifyPluginAsync<{ pool: Pool }> = async (
  app,
  { pool },
) => {
  for (const name of LISTS) {
    const waitlist = createWaitlist(name, pool);

    app.post(`/waitlists/${name}`, async (request, reply) => {
      const body = request.body;
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        return reply.code(400).send({ error: 'bad-request' });
      }
      const { email, website } = body as Record<string, unknown>;
      const outcome = await waitlist.join({ email, website });
      if (outcome === 'wrong-address') {
        return reply.code(422).send({ error: 'wrong-address' });
      }
      return reply.code(200).send({ status: 'joined' });
    });

    app.post(`/waitlists/${name}/leave`, async (request, reply) => {
      const body = request.body;
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        return reply.code(400).send({ error: 'bad-request' });
      }
      const outcome = await waitlist.leaveByAddress(
        (body as Record<string, unknown>).email,
      );
      if (outcome === 'wrong-address') {
        return reply.code(422).send({ error: 'wrong-address' });
      }
      return reply.code(200).send({ status: 'left' });
    });

    app.delete<{ Params: { token: string } }>(
      `/waitlists/${name}/:token`,
      async (request, reply) => {
        await waitlist.leave(request.params.token);
        return reply.code(200).send({ status: 'left' });
      },
    );
  }
};
