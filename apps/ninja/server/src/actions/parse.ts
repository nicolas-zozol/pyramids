import { isHttpUrl } from '../http-url.ts';
import { SKIP_REASONS, type NewAction, type SkipReason } from './types.ts';

const REPLY_TYPES = ['task-open', 'draft-request', 'published', 'visit-done'] as const;

/** The NewAction held by a request body, or undefined when the body is not a valid action. */
export function parseNewAction(body: unknown): NewAction | undefined {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return undefined;
  }
  const { type, url, taskId, reason, threadId } = body as Record<string, unknown>;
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
