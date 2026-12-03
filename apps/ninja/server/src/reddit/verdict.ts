import type { LinkVerdict, Place, RedditBlock, VerdictRule } from '../places/index.ts';
import type { PublicationLog } from '../tasks/index.ts';
import { ratioOf, REQUIRED } from './ratio.ts';
import type { RedditAccounts } from './types.ts';

/** The VerdictRule of the reddit places: ratio, rules read, self promotion and karma, read at each call. */
export function createVerdictRule(publications: PublicationLog, accounts: RedditAccounts): VerdictRule {
  return {
    async verdict(place: Place): Promise<LinkVerdict> {
      const ratio = ratioOf(await publications.byPlace(place.id));
      const blocks: RedditBlock[] = [];
      if (ratio.count < REQUIRED) {
        blocks.push('ratio-below-required');
      }
      if (place.rulesReadAt === undefined) {
        blocks.push('rules-unread');
      }
      if (place.rules?.selfPromotion === 'forbidden') {
        blocks.push('self-promotion-forbidden');
      }
      const minimum = place.rules?.minCommentKarma ?? 0;
      if (minimum > 0) {
        const account = await accounts.read();
        if (account === null) {
          blocks.push('karma-unknown');
        } else if (account.karma.comments < minimum) {
          blocks.push('karma-below-minimum');
        }
      }
      return {
        allowed: blocks.length === 0,
        ...(blocks.length === 0 ? {} : { reason: blocks[0] }),
        ratio,
        blocks,
      };
    },
  };
}
