import { isHttpUrl } from '../http-url.ts';
import type { SpottedResult, SpottedThread } from './types.ts';

const ISO_8601 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const INT_MAX = 2_147_483_647;

const isIsoDate = (value: unknown): value is string =>
  typeof value === 'string' && ISO_8601.test(value) && !Number.isNaN(Date.parse(value));

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= INT_MAX;

const hasNul = (value: unknown): boolean => JSON.stringify(value).includes('\\u0000');

function threadOf(value: unknown): SpottedThread | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const { url, title, replies, lastPostAt } = value as Record<string, unknown>;
  if (typeof url !== 'string' || !isHttpUrl(url) || typeof title !== 'string' || !isCount(replies) || !isIsoDate(lastPostAt)) {
    return undefined;
  }
  return { url, title, replies, lastPostAt };
}

/** The `{ actionId } & SpottedResult` of a request body, extra fields dropped, or undefined when it is not valid. */
export function parseSpottedResult(body: unknown): { actionId: number; result: SpottedResult } | undefined {
  if (typeof body !== 'object' || body === null || Array.isArray(body) || hasNul(body)) {
    return undefined;
  }
  const { actionId, kind, threads, forum } = body as Record<string, unknown>;
  if (typeof actionId !== 'number' || !Number.isInteger(actionId) || actionId < 1 || kind !== 'spotted') {
    return undefined;
  }
  if (!Array.isArray(threads)) {
    return undefined;
  }
  const parsed = threads.map(threadOf);
  if (parsed.some((thread) => thread === undefined)) {
    return undefined;
  }
  const result: SpottedResult = { kind: 'spotted', threads: parsed as SpottedThread[] };
  if (forum !== undefined) {
    const { lastMessageAt, messagesLast30Days } = (forum ?? {}) as Record<string, unknown>;
    if (!isIsoDate(lastMessageAt) || !isCount(messagesLast30Days)) {
      return undefined;
    }
    result.forum = { lastMessageAt, messagesLast30Days };
  }
  return { actionId, result };
}
