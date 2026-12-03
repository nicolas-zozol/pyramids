import { isRefused, type Refused } from '../visits/index.ts';

export { isRefused };

/** The coded error of a refusal of the visits, for replyRefusal. */
export const refusal = (refused: Refused): { code: string; details: object } => ({
  code: refused.error,
  details: refused.taskId === undefined ? {} : { taskId: refused.taskId },
});
