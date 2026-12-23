import { isHttpUrl } from '../http-url.ts';
import type { PlaceRules } from '../places/index.ts';
import type { ReplyResult } from './types.ts';

type Body = Record<string, unknown>;

/** The result a request body holds, `actionId` apart and extra fields dropped, or undefined when it is not valid. */
export function parseTaskResult(
  body: unknown,
): { actionId: number; result: ReplyResult } | undefined {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return undefined;
  }
  if (hasNul(body)) {
    return undefined;
  }
  const record = body as Body;
  const { actionId } = record;
  if (typeof actionId !== 'number' || !Number.isInteger(actionId) || actionId < 1) {
    return undefined;
  }
  const result = resultOf(record);
  return result === undefined ? undefined : { actionId, result };
}

function resultOf(record: Body): ReplyResult | undefined {
  const { kind, text, found } = record;
  if (typeof text !== 'string') {
    return undefined;
  }
  if (kind === 'thread') {
    const rules = record.rules === undefined ? {} : rulesOf(record.rules);
    if (typeof found !== 'boolean' || typeof record.ask !== 'string' || rules === undefined) {
      return undefined;
    }
    return {
      kind,
      found,
      text,
      ask: record.ask,
      ...(record.rules === undefined ? {} : { rules }),
    };
  }
  if (kind === 'draft') {
    const { targetUrl, noTarget } = record;
    if (targetUrl !== undefined && noTarget !== undefined) {
      return undefined;
    }
    if (targetUrl !== undefined && !isHttpUrl(targetUrl)) {
      return undefined;
    }
    if (noTarget !== undefined && noTarget !== 'sitemap-unreachable') {
      return undefined;
    }
    return {
      kind,
      text,
      ...(targetUrl === undefined ? {} : { targetUrl: targetUrl as string }),
      ...(noTarget === undefined ? {} : { noTarget }),
    };
  }
  if (kind === 'published') {
    const { messageUrl, note } = record;
    if (typeof found !== 'boolean') {
      return undefined;
    }
    if (
      (messageUrl !== undefined && typeof messageUrl !== 'string') ||
      (note !== undefined && typeof note !== 'string')
    ) {
      return undefined;
    }
    return {
      kind,
      found,
      text,
      ...(messageUrl === undefined ? {} : { messageUrl }),
      ...(note === undefined ? {} : { note }),
    };
  }
  return undefined;
}

function rulesOf(value: unknown): PlaceRules | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return undefined;
  }
  const { linkAfterMessages, dofollowCheckedOn, charter, selfPromotion, minCommentKarma } = value as Body;
  if (
    selfPromotion !== undefined &&
    selfPromotion !== 'allowed' &&
    selfPromotion !== 'conditional' &&
    selfPromotion !== 'forbidden'
  ) {
    return undefined;
  }
  if (
    minCommentKarma !== undefined &&
    (typeof minCommentKarma !== 'number' || !Number.isInteger(minCommentKarma) || minCommentKarma < 0)
  ) {
    return undefined;
  }
  if (
    linkAfterMessages !== undefined &&
    (typeof linkAfterMessages !== 'number' ||
      !Number.isInteger(linkAfterMessages) ||
      linkAfterMessages < 0)
  ) {
    return undefined;
  }
  if (
    (dofollowCheckedOn !== undefined && typeof dofollowCheckedOn !== 'string') ||
    (charter !== undefined && typeof charter !== 'string')
  ) {
    return undefined;
  }
  return {
    ...(linkAfterMessages === undefined ? {} : { linkAfterMessages }),
    ...(dofollowCheckedOn === undefined ? {} : { dofollowCheckedOn }),
    ...(charter === undefined ? {} : { charter }),
    ...(selfPromotion === undefined ? {} : { selfPromotion }),
    ...(minCommentKarma === undefined ? {} : { minCommentKarma }),
  };
}

/** Whether a string of the value holds a real U+0000 character, which Postgres refuses in jsonb. */
function hasNul(value: unknown): boolean {
  if (typeof value === 'string') {
    return value.includes('\u0000');
  }
  if (Array.isArray(value)) {
    return value.some(hasNul);
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).some(([key, entry]) => hasNul(key) || hasNul(entry));
  }
  return false;
}
