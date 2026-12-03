import type { FastifyPluginAsync } from 'fastify';
import { replyRefusal } from './errors.ts';
import { isRefused, refusal } from './refusal.ts';
import { parseId } from './ids.ts';
import type { VisitSchedule } from '../visits/index.ts';

interface SourceRoutesOptions {
  schedule: VisitSchedule;
}

/** The route of the sources: the cadence of a source. */
export const sourceRoutes: FastifyPluginAsync<SourceRoutesOptions> = async (app, { schedule }) => {
  app.patch<{ Params: { id: string } }>('/api/sources/:id', async (request, reply) => {
    const id = parseId(request.params.id);
    if (id === undefined) {
      return reply.code(404).send({ error: 'source-not-found' });
    }
    const body = request.body;
    const cadence = typeof body === 'object' && body !== null ? (body as Record<string, unknown>).cadenceDays : undefined;
    if (typeof cadence !== 'number' || !Number.isInteger(cadence) || cadence < 1) {
      return reply.code(400).send({ error: 'invalid-cadence' });
    }
    const source = await schedule.setCadence(id, cadence);
    return isRefused(source) ? replyRefusal(reply, refusal(source)) : reply.code(200).send(source);
  });
};
