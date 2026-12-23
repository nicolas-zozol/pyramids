import type { FastifyReply } from 'fastify';

const STATUS: Record<string, number> = {
  'invalid-url': 400,
  'invalid-place-key': 400,
  'invalid-result': 400,
  'invalid-counters': 400,
  'invalid-platform': 400,
  'site-not-found': 404,
  'task-not-found': 404,
  'place-not-found': 404,
  'thread-outside-place': 422,
  'action-not-of-task': 422,
  'link-forbidden': 422,
  'target-not-in-sitemap': 422,
  'thread-not-found': 404,
  'source-not-found': 404,
  'invalid-cadence': 400,
  'not-a-visit': 409,
  'not-spotted': 409,
  'task-exists': 409,
  'task-not-open': 409,
  'no-draft': 409,
  'no-publication': 409,
  'sitemap-unreachable': 503,
  'place-paused': 409,
  'not-a-subreddit': 400,
  'resume-date-in-past': 400,
  'removal-date-in-future': 400,
  'invalid-action': 400,
};

/** A refusal of a package, `code` and extra `details` apart, or undefined for any other error. */
export function codedRefusal(error: unknown): { code: string; details: object } | undefined {
  const { code, details } = (error ?? {}) as { code?: unknown; details?: object };
  return typeof code === 'string' && code in STATUS ? { code, details: details ?? {} } : undefined;
}

/** Answers the refusal with its status (`overrides` change a code's status for one route) and `{ error, ...details }`; rethrows anything else. */
export function replyRefusal(
  reply: FastifyReply,
  error: unknown,
  overrides: Record<string, number> = {},
): FastifyReply {
  const refusal = codedRefusal(error);
  if (refusal === undefined) {
    throw error;
  }
  const status = overrides[refusal.code] ?? STATUS[refusal.code];
  return reply.code(status).send({ error: refusal.code, ...refusal.details });
}
