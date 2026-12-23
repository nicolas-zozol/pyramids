import type { PlaceView, RedditBlock } from '../forums/index.ts';

export type { RedditBlock };

export interface Pause {
  until: string;
  reason: string;
  removedOn: string;
}

export type SubredditView = PlaceView & { pause: Pause | null };

export interface ShadowbanCheck {
  checkedAt: string;
  visibleLoggedOut: boolean;
}

export interface RedditAccount {
  username: string;
  ageDays: number;
  karma: { posts: number; comments: number };
  shadowban: ShadowbanCheck | null;
  updatedAt: string;
}

export interface Ratio {
  count: number;
  required: number;
}

export interface RemovalInput {
  placeId: number;
  removedOn: string;
  reason: string;
  until: string;
}

export type RemovalField = 'placeId' | 'removedOn' | 'reason' | 'until';
