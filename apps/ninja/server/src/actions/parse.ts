import { isHttpUrl } from '../http-url.ts';
import { SKIP_REASONS, type ActionBody, type ModerationRemovalAction, type SkipReason } from './types.ts';

const REPLY_TYPES = ['task-open', 'draft-request', 'published', 'visit-done'] as const;

/** The action held by a request body, without origin, or undefined when the body is not a valid action. */
export function parseNewAction(body: unknown): ActionBody | undefined {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return undefined;
  }
  const { type, url, taskId, reason, threadId } = body as Record<string, unknown>;
  if (type === 'moderation-removal') {
    return parseModerationRemoval(body as Record<string, unknown>);
  }
  if (type === 'open-url') {
    return typeof url === 'string' && isHttpUrl(url) ? { type, url } : undefined;
  }
  if (!isTaskId(taskId)) {
    return undefined;
  }
  if (REPLY_TYPES.some((replyType) => replyType === type)) {
    return { type: type as (typeof REPLY_TYPES)[number], taskId };
  }
  if ((type === 'thread-add' || type === 'thread-ignore') && isTaskId(threadId)) {
    return { type, taskId, threadId };
  }
  if (type === 'task-skip' && SKIP_REASONS.includes(reason as SkipReason)) {
    return { type, taskId, reason: reason as SkipReason };
  }
  return undefined;
}

const isTaskId = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 2_147_483_647;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const isDay = (value: unknown): value is string =>
  typeof value === 'string' && DAY.test(value) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);

function parseModerationRemoval(body: Record<string, unknown>): ModerationRemovalAction | undefined {
  const { placeId, removedOn, reason, until } = body;
  if (
    !isTaskId(placeId) ||
    !isDay(removedOn) ||
    typeof reason !== 'string' ||
    reason.trim() === '' ||
    reason.includes('\u0000') ||
    (until !== undefined && !isDay(until))
  ) {
    return undefined;
  }
  return { type: 'moderation-removal', placeId, removedOn, reason, ...(until === undefined ? {} : { until }) };
}
