import type { ArticleIndexEntry } from '../content/article-index.ts';
import type { PageUrl, RollUrl } from '../routing/url-scheme/index.ts';
import type { PageVersion } from '../seo/index.ts';

export interface ArticleKey {
  locale: string;
  slug: string;
}

export interface ArticleVersion {
  locale: string;
  url: string;
}

export interface ArticlePage {
  article: ArticleIndexEntry;
  /** Its root-relative canonical path. */
  url: string;
  /** The excerpt as plain text, whole; the title of an article with no excerpt. */
  description: string;
  /** The body, every reference resolved. */
  html: string;
  /** Absent when the article declares no cover. */
  coverUrl?: string;
  /** Absent when the article claims no category. */
  categoryUrl?: string;
  /** Every other published version of the article, in the order of the scheme's Locales. */
  versions: ArticleVersion[];
  /** The date as the article's locale writes it, computed at build. */
  writtenDate: string;
  /** `updated` as the article's Locale writes it; absent without one. */
  writtenUpdated?: string;
  /** Minutes of reading, one at least. */
  readingMinutes: number;
  /** The alternative text of the cover; empty when the article declares none. */
  coverAlt: string;
  /** Two at most, of the article's Locale. */
  related: PostCardData[];
}

/** A date in three parts, each as the Locale writes it on its own. */
export interface PostDate {
  month: string;
  day: string;
  year: string;
}

/** What a card of an article shows, on every page that shows one. */
export interface PostCardData {
  title: string;
  url: string;
  date: PostDate;
  /** The excerpt as plain text, whole; absent without an excerpt. */
  summary?: string;
  /** The Category slug; absent when the article claims none. */
  category?: string;
}

export interface NotesFeedRequest {
  locale: string;
  limit: number;
}

export interface LocaleRequest {
  locale: string;
}

/** One page of a roll, every URL built and every date written at build. */
export interface RollPage {
  locale: string;
  /** Absent on a blog home. */
  category?: string;
  /** isIndexable of the page, at build. */
  indexable: boolean;
  /** The same page in the other Locales, built and indexable only. */
  versions: PageVersion[];
  /** Newest first, ROLL_SIZE at most. */
  posts: PostCardData[];
  /** The first page of each roll of the Locale, blog home first. */
  rolls: RollUrl[];
  /** Absent on the first page; on page 2, the first page, without /p/. */
  previousUrl?: string;
  /** Absent on the last page. */
  nextUrl?: string;
}

export interface PageData {
  /** At build, throws naming the key when no article matches. On the deploy,
   *  rejects when the build wrote no file for that key. */
  getArticlePage(call: { data: ArticleKey }): Promise<ArticlePage>;
  /** The newest published articles of one locale, newest first. */
  getNotesFeed(call: { data: NotesFeedRequest }): Promise<PostCardData[]>;
  /** The same page in each other Locale that has it, among the landing pages and the content URLs. */
  getCounterparts(call: { data: PageUrl }): Promise<PageUrl[]>;
  /** One page of a roll, a data file per page at prerender. At build, throws naming the page when the URL set does not hold it. */
  getRollPage(call: { data: RollUrl }): Promise<RollPage>;
  /** The first page of each roll of a Locale, blog home first; empty when the Locale publishes no article. A data file per Locale. */
  getLocaleRolls(call: { data: LocaleRequest }): Promise<RollUrl[]>;
}
