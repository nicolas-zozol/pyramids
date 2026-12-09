/**
 * Site configuration — the site's domain, Locales, contact and the page copy of each Locale, read through getPageCopy, getCategoryLabel and getCategoryTone.
 *
 * Design: features/__done/pyramid-v2-epic/__done/multilingual-site/multilingual-site.design.md
 * Requirements: R-MULTILINGUAL-41, R-MULTILINGUAL-42, R-MULTILINGUAL-43, R-MULTILINGUAL-44, R-MULTILINGUAL-48, R-MULTILINGUAL-49
 * Design: features/__done/pyramid-v2-epic/__done/blog-rolls/blog-rolls.design.md
 * Requirements: R-BLOGROLLS-41, R-BLOGROLLS-42
 * Design: features/__done/pyramid-v2-epic/__done/seo-excellence/seo-excellence.design.md
 * Requirements: R-SEOEXCELLENCE-44, R-SEOEXCELLENCE-121, R-SEOEXCELLENCE-122
 * Design: features/__done/pyramid-v2-epic/__done/rb-compound-positioning/rb-compound-positioning.design.md
 * Requirements: R-RBCOMPOUND-101, R-RBCOMPOUND-102, R-RBCOMPOUND-103
 * Design: features/article-pages/article-pages.design.md
 * Requirements: R-ARTICLECOVER-82
 */
import type {
  ChartExample,
  ChartRun,
  FlowExampleLine,
  PmfLane,
  PmfLine,
  QuestionEntry,
  QuestionLabels,
  QuestionsStop,
  TextRun,
} from '@robusta/pyramids-design-system';
import { wordmarkSrc } from './design-system/assets.ts';
import {
  LOCALES,
  ROLL_SIZE,
  SITE_ORIGIN,
  urlScheme,
  type Locale,
} from './routing/scheme.ts';

export { ROLL_SIZE };

export interface BlogConfig {
  /** The single segment under which the site publishes its content section. */
  contentRoot: string;
  defaultLocale: string;
  otherLocales: string[];
  debugImagePath: boolean;
  rollSize: typeof ROLL_SIZE;
  author?: string;
}

interface SeoPyramidsConfig {
  domain: string;
  siteName: string;
  logo: string;
  defaultLocale: string;
  otherLocales: string[];
  blogConfig: BlogConfig;
  contact: Contact;
  pageCopy: Record<Locale, PageCopy>;
}

export interface Contact {
  /** The real address: no prerendered page carries it, the browser swaps it in for `decoyEmail` after a delay (`useContactEmail`); `mailto:` is derived from it. */
  email: string;
  /** The address the prerendered pages show, and the browser until the delay is over: no bot that reads the HTML gets the real one. */
  decoyEmail: string;
  /** Absolute https URL of the profile. */
  linkedIn: string;
}

/** Every text a page of one Locale displays, in plain text, in that Locale. */
export interface PageCopy {
  /** The Locale named in its own language. */
  localeName: string;
  /** Footer tagline. */
  tagline: string;
  header: {
    /** The name of the wordmark's link to the landing page. */
    homeLabel: string;
    /** The name of the header's navigation. */
    navLabel: string;
    contactLabel: string;
    nav: NavCopy;
  };
  /** The footer's bottom line: `{copyright} · {madeWith} ♥ {place} 🇫🇷`, the heart and the flag drawn and named by `love` and `country`. */
  footer: {
    copyright: string;
    madeWith: string;
    love: string;
    place: string;
    country: string;
  };
  /** The title and the description of the page 404 and of the failed navigation state. */
  head: { title: string; description: string };
  /** The cover of an article page and its end of page. */
  article: {
    /** The way back to the list, first of the path. */
    backLabel: string;
    /** The name of the path nav of the cover. */
    pathLabel: string;
    /** `{minutes}` stands for the reading time. */
    minRead: string;
    /** After the date, before the update date. */
    updatedPrefix: string;
    /** Before the other languages of the article. */
    alsoIn: string;
    /** The title of the band of related articles. */
    keepReading: string;
    /** `{category}` stands for the Category label. */
    moreOn: string;
    moreArticles: string;
  };
  /** The listing pages: the blog home and the Category rolls. */
  listing: ListingCopy;
  landing: LandingCopy;
  /** The page of RB Compound: its agents, their open questions and boss. */
  rbCompound: RbCompoundCopy;
  /** The privacy page: what the waiting list stores, why, how to leave and whom to write to. */
  privacy: PrivacyCopy;
  /** The page where a visitor leaves the waiting list. */
  leave: LeaveCopy;
  /** Category slug to its label, for the Categories the Locale's published articles claim. */
  categoryLabels: Record<string, string>;
}

/** Every text of the privacy page. */
export interface PrivacyCopy {
  head: { title: string; description: string };
  title: string;
  lede: string;
  storedTitle: string;
  /** What is stored, one line each: the registration, the exit token, the submissions caught by the decoy field; each with its duration. */
  stored: [string, string, string];
  /** The API logs hold no address. */
  logs: string;
  /** One line: rb_visits and rb_seen, what they choose, their duration (6 months, 30 minutes). */
  cookies: string;
  whyTitle: string;
  why: string;
  leaveTitle: string;
  leave: string;
  /** The label of the link to the leave page. */
  leaveLink: string;
  /** Anyone can remove an address by typing it. */
  anyone: string;
  contactTitle: string;
  /** The sentence the mailto link ends. */
  contact: string;
}

/** Every text of the leave page. */
export interface LeaveCopy {
  head: { title: string; description: string };
  title: string;
  say: string;
  label: string;
  placeholder: string;
  button: string;
  /** Under the field when the address is wrong. */
  addressError: string;
  /** In its own line when the list could not be reached. */
  retry: string;
  /** The one confirmation, whatever the address. */
  done: string;
}

export interface ListingCopy {
  /** The h1 of every page of the blog home's roll. */
  blogTitle: string;
  /** `{category}` stands for the Category label, `{page}` for the page number. */
  head: {
    blogHome: { title: string; description: string };
    category: { title: string; description: string };
    /** Appended to the title and to the description from page 2 on. */
    pageSuffix: string;
  };
  pagination: { navLabel: string; newerLabel: string; olderLabel: string };
  footer: { title: string; blogHomeLabel: string };
  /** The tag of the blog home among the Categories of the cover. */
  allLabel: string;
  /** The name of the nav of the Categories on the cover. */
  categoriesLabel: string;
}

/** The links of the header to the site's own pages. */
export interface NavCopy {
  rooftop: string;
  rbCompound: string;
  /** The math site, `/math/`, outside this app. */
  math: string;
  masala: string;
  articles: string;
}

/** The home page: the building, the two products, Masala Parser, the notes and the workshop. */
export interface LandingCopy {
  head: { title: string; description: string };
  hello: HelloCopy;
  hero: HomeHeroCopy;
  products: ProductsCopy;
  masala: MasalaCopy;
  notes: NotesCopy;
  workshop: WorkshopCopy;
}

/** The band under the site header of the home, for a first visit: what the house is. */
export interface HelloCopy {
  /** The name of the band, for readers. */
  label: string;
  /** The tag before the first line. */
  tag: string;
  /** What the house is, in one sentence. */
  house: TextRun[];
  /** The products, in one sentence. */
  products: TextRun[];
}

/** A floor of the building of the home page. */
export interface FloorCopy {
  name: string;
  /** The tag after the name: `coming soon` on the roof, `try for free` on the floor; none on the ground. */
  tag?: string;
  kind: string;
  say: TextRun[];
}

export interface HomeHeroCopy {
  title: string;
  /** The tagline under the title. */
  eyebrow: string;
  /** The paragraphs under the tagline. */
  body: TextRun[][];
  /** The quote of the testimonial under the paragraphs. */
  testimonial: string;
  /** The alt text of the billboard on the roof. */
  billboardAlt: string;
  /** Rooftop, the roof. */
  roof: FloorCopy;
  /** RB Compound, the floors. */
  floor: FloorCopy;
  /** The reader's repository, the ground. */
  ground: FloorCopy;
}

/** A step of the small flow of the RB Compound door: its agent, and what it does. */
export interface MiniStepCopy {
  agent: string;
  note: string;
}

/** The flow of the RB Compound door, told small: four steps, the mascot in place of tddman's disk. */
export interface MiniFlowCopy {
  epic: MiniStepCopy;
  story: MiniStepCopy;
  /** bsman, under storyman. */
  challenge: MiniStepCopy;
  code: MiniStepCopy;
  docs: MiniStepCopy;
  /** The label between storyman and bsman, and the words before it for readers alone. */
  exchange: string;
  exchangeLead: string;
  /** The alt text of the mascot that stands for tddman. */
  mascotAlt: string;
}

/** The two doors: RB Compound, then Rooftop, not out yet. */
export interface ProductsCopy {
  title: string;
  eyebrow: string;
  rbCompound: {
    where: string;
    name: string;
    tag: string;
    say: TextRun[];
    flow: MiniFlowCopy;
    actionLabel: string;
  };
  rooftop: {
    where: string;
    name: string;
    tag: string;
    /** Its sentences, one line each. */
    say: TextRun[][];
    shotAlt: string;
    /** The note under the screenshot, in italics. */
    note: string;
    waitingListLabel: string;
    /** The popup the waiting list button opens. */
    waitlist: WaitlistCopy;
  };
}

/** The first screen of the waiting list popup: the request for an email. */
export interface WaitlistFormCopy {
  eyebrow: string;
  title: string;
  say: string;
  label: string;
  placeholder: string;
  button: string;
  /** Under the field when the address is wrong. */
  addressError: string;
  /** In its own line when the list could not be reached. */
  retry: string;
  /** Before the link to the privacy notice. */
  note: string;
  privacyLink: string;
  promisesLabel: string;
  /** What the email is used for: three promises. */
  promises: [string, string, string];
  benefitsLabel: string;
  benefits: [string, string, string];
  /** The text of the cross, for readers who cannot see it. */
  close: string;
}

/** The second screen of the waiting list popup: the thanks. */
export interface WaitlistDoneCopy {
  title: string;
  say: string;
  close: string;
  rbCompoundLink: string;
}

/** Every text of the waiting list popup of Rooftop. */
export interface WaitlistCopy {
  form: WaitlistFormCopy;
  done: WaitlistDoneCopy;
  /** The label of the decoy field, which no visitor reads. */
  decoyLabel: string;
}

/** The texts of Masala Parser's section; its code is the same in every Locale. */
export interface MasalaCopy {
  title: string;
  eyebrow: string;
  lede: string;
  ticks: string[];
  /** The caption of each recipe, in their order. */
  captions: [string, string];
  /** The accessible name of the arrow before what a recipe returns. */
  resultLabel: string;
  wordsLead: string;
  /** What each word of the library means. */
  meanings: Record<MasalaWord, string>;
  installNote: string;
  videoLabel: string;
}

/** The words of Masala Parser the section teaches: three modules, then five combinators. */
export type MasalaWord =
  | 'C'
  | 'N'
  | 'F'
  | 'then'
  | 'or'
  | 'rep'
  | 'opt'
  | 'map';

export interface WorkshopCopy {
  title: string;
  eyebrow: string;
  lede: string;
  /** The price, then where. */
  facts: [{ strong: string; say: string }, { strong: string; say: string }];
  linkedInLabel: string;
  fine: string;
  mascotAlt: string;
}

/** A run of a paragraph of the hero of RB Compound: plain text, or words set in bold. */
export type HeroRun = string | { b: string };

/** The commands that install a product in Claude Code, and what their console and its copy button say to a screen reader. */
export interface InstallCopy {
  /** The commands, one per line, as typed in Claude Code: the same in every Locale. */
  commands: string[];
  /** The name of the list of commands. */
  label: string;
  /** The name of the copy button. */
  copyLabel: string;
  /** What the status line says once the commands are copied. */
  copied: string;
}

/** The hero of the page of RB Compound: the product, its paragraphs, the way to its code, its license, and the documents its agents write. */
export interface ProductHeroCopy {
  kicker: string;
  title: string;
  /** The paragraphs under the title, one list of runs each. */
  body: HeroRun[][];
  /** The commands that install the product, above the action to its code. */
  install: InstallCopy;
  /** The action to the code on GitHub. */
  codeLabel: string;
  /** The line under the action. */
  license: string;
  cascadeLabel: string;
  /** The epic, the stories, the brainstorm, the design and the docs, in that order; each agent's name is the one of its step. */
  documents: [string, string, string, string, string];
  /** What the code block of the cascade says, beside its agent. */
  codeCommand: string;
  /** The reader's approval, between the design and the code. */
  gate: { label: string; say: string };
}

/** The page of RB Compound, in the order of the canvas: the hero, the agents, their open questions, boss, pmf, the two ways to use it and the price. */
export interface RbCompoundCopy {
  head: { title: string; description: string };
  /** The repository of RB Compound, which the hero, the offers and the first plan link to. */
  code: { label: string; href: string };
  hero: ProductHeroCopy;
  /** The agents of RB Compound, one step each. */
  agents: FlowCopy;
  /** The open questions that close every step. */
  openQuestions: QuestionsCopy;
  /** boss, running the six agents in one command, and its three ways to run them. */
  boss: BossCopy;
  /** pmf, boss at full speed: the red band. */
  pmf: PmfCopy;
  plans: PlansCopy;
  price: PriceCopy;
}

/** One agent in a row of steps: its number, its name, what it does. */
export interface AgentStep {
  n: number;
  label: string;
  sub: string;
}

/** The row of the six agents, their run on an example epic, and the license. */
export interface FlowCopy {
  eyebrow: string;
  title: string;
  intro: string;
  steps: AgentStep[];
  /** What storyman and bsman pass back and forth, on its callout, led for a reader who cannot see the arrows. */
  exchange: { label: string; lead: string };
  /** What designman hands to tddman, under the arrow, and the end of its name for a reader who cannot see the arrow. */
  handoff: { label: string; rest: string };
  /** What docman leaves behind, on two lines. */
  out: [string, string];
  /** A word about the whole row. */
  say: TextRun[];
  /** The alt text of the mascot that takes the disk of tddman. */
  mascotAlt: string;
  example: { title: string; lines: FlowExampleLine[] };
  /** The license, then the lead of the link to the code. */
  caveat: string;
  codeLead: string;
}

/** The section of boss: the steps it runs, its three ways to run them, the example and the offer. */
export interface BossCopy {
  eyebrow: string;
  title: string;
  intro: string;
  conductor: string;
  say: string;
  steps: AgentStep[];
  runs: ChartRun[];
  example: ChartExample;
  caveat: string;
  /** The action of the offer, to the code on GitHub. */
  actionLabel: string;
}

/** The red band of pmf, boss at full speed. */
export interface PmfCopy {
  pre: string;
  title: string;
  go: string;
  eyebrow: string;
  lede: TextRun[];
  mascotAlt: string;
  lines: PmfLine[];
  facts: string[];
  lane: PmfLane;
  credit: { lead: string; label: string; href: string };
}

/** One of the two open questions of the page: the answer it shows, then the entry as its file writes it. */
export interface QuestionExample extends QuestionEntry {
  /** The answer, on a chip: `lgtm`, or the reader's words. */
  tag: string;
  name: string;
  say: string;
  /** Whether boss leaves it to the reader. */
  rloq: boolean;
}

/** The open questions: what they are, two examples, and the ones that hold the pipeline. */
export interface QuestionsCopy {
  eyebrow: string;
  title: string;
  intro: string;
  /** The line that leads into the two examples. */
  between: string;
  labels: QuestionLabels & { rloq: string };
  entries: QuestionExample[];
  legend: string;
  /** The questions that hold the pipeline: RLOQ. */
  stop: QuestionsStop;
}

/** The two ways to use RB Compound: agent by agent, or with boss. */
export interface PlansCopy {
  eyebrow: string;
  title: string;
  byAgent: {
    name: string;
    price: string;
    ticks: string[];
    note: string;
    codeLabel: string;
  };
  withBoss: { name: string; price: string; ticks: string[] };
}

/** The price: what stays free, then the commercial license on its tag. */
export interface PriceCopy {
  eyebrow: string;
  title: string;
  ticks: TextRun[][];
  tag: {
    name: string;
    amount: string;
    chip: string;
    note: string;
    fine: string;
  };
}

export interface NotesCopy {
  eyebrow: string;
  title: string;
  allLinkLabel: string;
}

const en: PageCopy = {
  localeName: 'English',
  tagline: 'Robusta Build · building software with AI agents',
  header: {
    homeLabel: 'Robusta Build, home',
    navLabel: 'main',
    contactLabel: 'contact me',
    nav: {
      rooftop: 'Rooftop',
      rbCompound: 'RB Compound',
      math: 'Math',
      masala: 'Masala Parser',
      articles: 'articles',
    },
  },
  footer: {
    copyright: '© Robusta Build',
    madeWith: 'made with',
    love: 'love',
    place: 'in Toulouse,',
    country: 'France',
  },
  head: {
    title: 'Robusta Build',
    description:
      'Articles by Robusta Build on software: the web, JavaScript, TypeScript, blockchain and privacy.',
  },
  article: {
    backLabel: '← all articles',
    pathLabel: 'you are here',
    minRead: '{minutes} min read',
    updatedPrefix: 'updated',
    alsoIn: 'Also in',
    keepReading: 'Keep reading.',
    moreOn: '// More on {category}',
    moreArticles: '// More articles',
  },
  listing: {
    blogTitle: 'articles',
    head: {
      blogHome: {
        title: 'Articles by Robusta Build',
        description:
          'Every article by Robusta Build on software, newest first: the web, JavaScript, TypeScript, blockchain and privacy.',
      },
      category: {
        title: '{category}: articles by Robusta Build',
        description:
          'The articles by Robusta Build filed under {category}, newest first.',
      },
      pageSuffix: ' (page {page})',
    },
    pagination: {
      navLabel: 'Pages of articles',
      newerLabel: 'newer articles',
      olderLabel: 'older articles',
    },
    footer: { title: 'articles', blogHomeLabel: 'all articles' },
    allLabel: 'all',
    categoriesLabel: 'categories',
  },
  landing: {
    head: {
      title: 'Robusta Build: building software with AI agents',
      description:
        'Robusta Build makes RB Compound, six agents for Claude Code, and Rooftop, the view from above that lets you steer them. Also Masala Parser, a library of parser combinators, and AI workshops for teams.',
    },
    hello: {
      label: 'About this site',
      tag: 'new here?',
      house: [
        'Robusta Build is a french company working in developer tools and ecommerce.',
      ],
      products: [
        { strong: 'RB Compound' },
        ' and ',
        { strong: 'Rooftop' },
        ' are AI tools. ',
        { strong: 'Masala Parser' },
        ' is an open sourced parser generator.',
      ],
    },
    hero: {
      title: 'Invest in your code for the long term',
      eyebrow: '// Stop gambling in a one-shot-app',
      body: [
        [
          'RB Compound is an ',
          { strong: 'Claude code agents suite' },
          ' that writes documents, code and decisions in your repository, at the right place.',
        ],
        [{ strong: 'The longer you build' }, ', the better your agents get.'],
        ['That is compound interest.'],
      ],
      testimonial:
        'Compared to Claude Code alone: 2x more code commits per day',
      billboardAlt:
        'Niktux, the Robusta Build penguin, in a suit and glasses, arms crossed in front of a board of figures and a gold arrow that climbs',
      roof: {
        name: 'Rooftop',
        tag: 'coming soon',
        kind: 'a desktop app',
        say: [
          'Step out of the terminal. See the whole construction, and decide its architecture.',
        ],
      },
      floor: {
        name: 'RB Compound',
        tag: 'try for free',
        kind: 'agents for Claude Code',
        say: [
          'Six agents write the code and the documents. Manage them closely, or hand the run to ',
          { strong: 'boss' },
          '.',
        ],
      },
      ground: {
        name: 'Your repository',
        kind: 'your wealth',
        say: [
          'SOLID code and well-organized Markdown files, compounding features and quality.',
        ],
      },
    },
    products: {
      title: 'RB Compound does the work. Rooftop shows where it stands.',
      eyebrow: '// Two products',
      rbCompound: {
        where: 'a suite of six agents for Claude Code',
        name: 'RB Compound',
        tag: 'try for free',
        say: [
          'Use the standard enterprise & startup workflow for building premium softwares, leave the heaviness to the agents.',
        ],
        flow: {
          epic: { agent: 'epicman', note: 'writes the epic' },
          story: { agent: 'storyman', note: 'writes the story' },
          challenge: { agent: 'bsman', note: 'challenges it' },
          code: { agent: 'tddman', note: 'tests, then code' },
          docs: { agent: 'docman', note: 'updates the docs' },
          exchange: 'open questions',
          exchangeLead: 'back and forth with bsman: ',
          mascotAlt:
            '4 · Niktux at his laptop, headphones on, writing the code',
        },
        actionLabel: 'meet the six agents',
      },
      rooftop: {
        where: 'a desktop app',
        name: 'Rooftop',
        tag: 'coming soon',
        say: [
          ['Your agents write faster than you can read.'],
          [
            'Rooftop ',
            { strong: 'reads the Compound documents' },
            " and lays it out as one plan: what's the next ",
            { strong: 'milestone' },
            ', what is done, what comes next, and the questions that wait for you.',
          ],
        ],
        shotAlt:
          'A screenshot of Rooftop: a module and its five batches in a row on a blue mat. The first batch is open, with its open questions; the next four are locked behind it.',
        note: 'A module of a real project: the first batch is being built, and the next four wait for it.',
        waitingListLabel: 'join the waiting list',
        waitlist: {
          form: {
            eyebrow: '// Rooftop · waiting list',
            title: 'Know the day Rooftop opens.',
            say: 'Rooftop is not out yet. Leave your email and you get one message, the day it is ready to install.',
            label: 'Your email',
            placeholder: 'name@example.com',
            button: 'join the waiting list',
            addressError:
              'This does not look like an email address. Example: name@example.com.',
            retry:
              'The list did not answer. Your address is kept: try again in a moment.',
            note: 'Robusta Build uses this address for that one message.',
            privacyLink: 'privacy notice',
            promisesLabel: 'What happens to your email',
            promises: [
              'one message, no newsletter',
              'never sold, never shared',
              'one click to leave the list',
            ],
            benefitsLabel: 'Three things you only see from above:',
            benefits: [
              'the whole plan, on one mat',
              'where each story stands',
              'the questions that wait for you',
            ],
            close: 'close',
          },
          done: {
            title: 'You are on the list.',
            say: 'Thank you. You get one message, the day Rooftop opens.',
            close: 'close',
            rbCompoundLink: 'while you wait: RB Compound →',
          },
          decoyLabel: 'Do not fill in this field',
        },
      },
    },
    masala: {
      title: 'Masala Parser: small parsers, combined.',
      eyebrow: '// Open source since 2016',
      lede: 'Masala Parser is a JavaScript library of parser combinators: you write small parsers, each one reads one thing, and you combine them into the parser you need. It replaces the regexp nobody dares to touch, and it can carry a whole language.',
      ticks: [
        'zero dependency',
        'runs in the browser and in Node',
        'a TypeScript API',
        'more than 500 unit tests, on 100% of the lines',
      ],
      captions: [
        'Small parsers, one after the other:',
        'Text in, your data out:',
      ],
      resultLabel: 'returns',
      wordsLead: 'A handful of words to learn:',
      meanings: {
        C: 'characters: char, string, letters',
        N: 'numbers: digits, integer, number',
        F: 'the flow: try, not, lazy',
        then: 'one after the other',
        or: 'this one, or that one',
        rep: 'again and again',
        opt: 'or nothing at all',
        map: 'from text to your data',
      },
      installNote: 'LGPL license, maintained by Robusta Build',
      videoLabel: 'how to write a parser, in seven minutes →',
    },
    notes: {
      eyebrow: '// Latest articles',
      title: 'What I write.',
      allLinkLabel: 'all articles →',
    },
    workshop: {
      title: 'AI workshops, by the day.',
      eyebrow: "// Let's talk about your team",
      lede: 'Need a custom workshop on using AI to build software? Tell me how your team works today: I shape the days around it, and I come to you.',
      facts: [
        { strong: 'starting at €2,000', say: 'per day' },
        { strong: 'anywhere in EMEA', say: 'Europe, the Middle East, Africa' },
      ],
      linkedInLabel: 'see my LinkedIn profile',
      fine: 'No form, no newsletter: I read and answer every message myself.',
      mascotAlt:
        'Niktux, the Robusta Build penguin, in glasses and a white hoodie, with handwritten notes around him: 25 years of coding, sees the big picture, flexible frontend, solid foundations',
    },
  },
  rbCompound: {
    head: {
      title: 'RB Compound: build software with AI agents, documents first',
      description:
        'RB Compound is the workflow Robusta Build uses to build software with AI agents: a story, a design you approve, then test-first code. Free for noncommercial use, boss included.',
    },
    code: {
      label: 'github.com/robusta-build/rb-compound',
      href: 'https://github.com/robusta-build/rb-compound',
    },
    hero: {
      kicker: 'RB Compound · agents for Claude Code',
      title: 'RB Compound: Enterprise grade agents suite',
      body: [
        [
          'RB Compound is an ',
          {
            b: 'Claude code agents suite',
          },
          ' that writes documents, code and decisions in your repository, at the right place.',
        ],
        [
          {
            b: 'The longer you build',
          },
          ', the better your agents get.',
        ],
      ],
      install: {
        commands: [
          '/plugin marketplace add robusta-build/rb-compound',
          '/plugin install rbc@robusta-build',
        ],
        label: 'Install RB Compound: two commands for Claude Code',
        copyLabel: 'Copy the two commands',
        copied: 'Copied',
      },
      codeLabel: 'see the code on GitHub',
      license:
        'License PolyForm Noncommercial 1.0.0: free for noncommercial use.',
      cascadeLabel: 'the documents, in the order they are written',
      documents: [
        'the epic',
        'the stories',
        'the brainstorm',
        'the design',
        'the right docs',
      ],
      codeCommand: 'write the code',
      gate: {
        label: 'you approve',
        say: 'and only then, the code:',
      },
    },
    agents: {
      eyebrow: '// RB Compound, the agents',
      title: 'Six agents, from the epic to the docs.',
      intro:
        'RB Compound is a suite of agents for Claude Code. Each one does one job and leaves a written file behind: the next agent starts from that file, and so do you.',
      steps: [
        {
          n: 1,
          label: 'epicman',
          sub: 'cuts the project into stories',
        },
        {
          n: 2,
          label: 'storyman',
          sub: 'writes what the feature must do',
        },
        {
          n: 3,
          label: 'bsman',
          sub: 'challenges the story before any code',
        },
        {
          n: 4,
          label: 'designman',
          sub: 'sees how to deal with existing code',
        },
        {
          n: 5,
          label: 'tddman',
          sub: 'writes the tests, then the code',
        },
        {
          n: 6,
          label: 'docman',
          sub: 'updates the docs to what shipped',
        },
      ],
      exchange: {
        label: 'open questions',
        lead: 'back and forth with bsman: ',
      },
      handoff: {
        label: 'design file',
        rest: ', handed to tddman',
      },
      out: [
        'The docs stay in sync with the new code:',
        'the source of the next stories.',
      ],
      say: [
        'Every step is ',
        {
          mark: 'optional',
        },
        '.',
      ],
      mascotAlt: '5 · niktux at his laptop, headphones on, writing the code',
      example: {
        title: 'For example, an epic that compares todo-list algorithms:',
        lines: [
          {
            agent: 'epicman',
            command: [
              'create the ',
              {
                strong: 'benchmark',
              },
              ' epic for comparing todo-list algorithms, and its stories',
            ],
            note: 'writes the epic and five stories',
          },
          {
            agent: 'bsman',
            command: 'on benchmark',
            note: 'asks the open questions, each with a proposition and its rationale',
          },
          {
            agent: 'storyman',
            command: 'update',
            note: 'folds your answers into the story',
          },
          {
            agent: 'designman',
            command: 'lfg',
            note: 'plans the code from what the repository holds today',
          },
          {
            agent: 'tddman',
            command: [],
            note: 'writes the tests, sees them fail, then writes the code',
          },
          {
            agent: 'docman',
            command: 'on benchmark',
            note: 'completes the documentation',
          },
          {
            agent: 'storyman',
            command: 'submit',
            note: 'closes the story: it no longer blocks the others',
          },
        ],
      },
      caveat:
        'License PolyForm Noncommercial 1.0.0: free for noncommercial use.',
      codeLead: 'The code:',
    },
    openQuestions: {
      eyebrow: '// Open questions',
      title: 'Each step asks questions and proposes thoughtful solutions.',
      intro:
        'An agent never decides in silence. When the epic, a story, a brainstorm or a design leaves a choice open, its agent writes an open question at the end of the file: the question, the one answer it proposes, and why. The answer is one line: yours, or the one boss gives when the proposition settles the question. The next agent starts from it. One step after the other, the project gets sharper.',
      between:
        'A question can close any document, at any step. Two examples, as they are written in the file:',
      labels: {
        proposition: 'Proposition:',
        rationale: 'Rationale:',
        rloq: 'rloq:',
        resolution: 'Resolution:',
      },
      entries: [
        {
          tag: 'lgtm',
          name: 'The fast path.',
          say: 'The proposition is right: four letters, and the pipeline moves on.',
          key: 'OQ-BENCH-2',
          question: 'How many items does the benchmark measure?',
          proposition: '1,000, 10,000 and 100,000 items.',
          rationale:
            'Three orders of magnitude show where an algorithm stops scaling, and a run stays under a minute.',
          rloq: false,
          resolution: 'lgtm',
        },
        {
          tag: 'your words',
          name: 'The steering wheel.',
          say: 'You see it differently: one line, and the project turns.',
          key: 'OQ-BENCH-3',
          question: 'Which algorithms go into the first comparison?',
          proposition: 'An array, a linked list and a balanced tree.',
          rationale:
            'They cover the three costs of an insertion: shifting, linking, rebalancing.',
          rloq: true,
          resolution:
            'Keep the array and the list, add a skip list instead of the tree.',
        },
      ],
      legend:
        'lgtm, “looks good to me”: the proposition is taken as it is. Any other answer is yours, in your own words. Either way it is one line in a file, not a meeting.',
      stop: {
        sign: 'RLOQ',
        name: 'ReLevant Open Question.',
        say: [
          'A question marked RLOQ is ',
          {
            strong: 'blocking',
          },
          ': boss does not answer it. It stops there, and the pipeline waits for your line.',
        ],
      },
    },
    boss: {
      eyebrow: '// RB Compound, the conductor',
      title: 'Boss: one command, the whole pipeline.',
      intro:
        'Boss runs the six agents in your place, one after the other, story after story. It answers the open questions their propositions settle, signs each answer, and leaves you the ones that need you. It stops where you tell it to, and logs every decision in one file.',
      conductor: 'boss',
      say: 'One pipeline, three ways to run it.',
      steps: [
        {
          n: 1,
          label: 'epicman',
          sub: 'the epic',
        },
        {
          n: 2,
          label: 'storyman',
          sub: 'the stories',
        },
        {
          n: 3,
          label: 'bsman',
          sub: 'the questions',
        },
        {
          n: 4,
          label: 'designman',
          sub: 'the design',
        },
        {
          n: 5,
          label: 'tddman',
          sub: 'the tests, the code',
        },
        {
          n: 6,
          label: 'docman',
          sub: 'the docs',
        },
      ],
      runs: [
        {
          name: 'All the way.',
          say: [
            'With ',
            {
              code: 'atw',
            },
            ', boss runs each story to the commit.',
          ],
          reach: 6,
          stop: 'done',
          label: 'the six steps run, to the commit',
        },
        {
          name: 'Up to your stop.',
          say: ['Boss stops where you plant the flag.'],
          reach: 4,
          stop: 'flag',
          label: 'steps 1 to 4 run, then the stop you planted',
        },
        {
          name: 'Until the first RLOQ.',
          say: ['Boss stops at the blocking question.'],
          reach: 3,
          stop: 'question',
          sign: 'RLOQ',
          label: 'steps 1 to 3 run, then boss stops on the first RLOQ',
        },
      ],
      example: {
        lead: 'The same epic, with boss:',
        struck: 'seven commands for one story',
        rest: 'two for the five.',
        lines: [
          {
            agent: 'epicman',
            command: [
              'create the ',
              {
                strong: 'benchmark',
              },
              ' epic for comparing todo-list algorithms, and its stories',
            ],
            note: 'writes the epic and five stories',
          },
          {
            agent: 'boss',
            command: 'atw benchmark',
            note: 'runs the five stories to the commit, answers the open questions and logs why',
          },
        ],
      },
      caveat:
        'Boss ships with RB Compound: one version, license PolyForm Noncommercial 1.0.0, free for noncommercial use.',
      actionLabel: 'see the code on GitHub',
    },
    pmf: {
      pre: 'Tired of',
      title: 'Agile stuff?',
      go: 'Go pmf.',
      eyebrow: '// pmf: programming, motherfucker',
      lede: [
        'Join the PMF Manifesto; forget the PRs, the meetings, the docs. Push to the ',
        {
          code: 'main',
        },
        ' branch, still with ',
        {
          strong: 'great code',
        },
        '!',
      ],
      mascotAlt:
        'Niktux in a black suit and tie, glaring, his revolver pointed at you',
      lines: [
        {
          agent: 'boss',
          command: 'pmf on',
          note: [
            'boss runs in pmf until ',
            {
              code: 'pmf off',
            },
          ],
        },
        {
          agent: 'boss',
          command: 'atw all epics',
          note: ['runs the epics one after the other, each to the push'],
        },
      ],
      facts: [
        'boss answers every open question itself, even the RLOQs, picks the next epic, and keeps the epic files up to date.',
        'it commits on your current branch and pushes, never by force. no new branch, no switch, no merge, no pull, no rebase, and no pull request.',
        'pmf never turns itself on: you ask for it, every session.',
        'no promise. at the end, you’re still responsible for the work.',
      ],
      lane: {
        tab: 'boss, in pmf',
        label: 'the six steps, in pmf: two run, four are skipped',
        skipped: 'skipped: ',
        again: 'then the next epic',
        steps: [
          {
            n: 1,
            name: 'epicman',
            who: 'the epic starts the Odyssey',
            kept: true,
          },
          {
            n: 2,
            name: 'storyman',
            kept: false,
          },
          {
            n: 3,
            name: 'bsman',
            kept: false,
          },
          {
            n: 4,
            name: 'designman',
            kept: false,
          },
          {
            n: 5,
            name: 'tddman',
            who: 'the tests, then the code',
            kept: true,
          },
          {
            n: 6,
            name: 'docman',
            kept: false,
          },
        ],
      },
      credit: {
        lead: 'Find the original PMF Manifesto:',
        label: 'programming-motherfucker.com →',
        href: 'https://programming-motherfucker.com/',
      },
    },
    plans: {
      eyebrow: '// Two ways to use it',
      title: 'Call the agents yourself, or let boss call them.',
      byAgent: {
        name: 'Agent by agent',
        price: 'Free for noncommercial use',
        ticks: [
          'the six agents, from the epic to the docs',
          'open questions at the end of every document',
          'you call each agent: seven commands for a story',
          'the code on GitHub, license PolyForm Noncommercial 1.0.0',
        ],
        note: 'Commercial use: €20, all time.',
        codeLabel: 'see the code on GitHub',
      },
      withBoss: {
        name: 'With boss',
        price: 'Same version, same license',
        ticks: [
          'the six agents, and boss to call them: two commands for an epic',
          'boss answers the questions a proposition settles, and signs',
          'it stops where you tell it to, and logs every decision',
          'free for noncommercial use, like the six agents',
        ],
      },
    },
    price: {
      eyebrow: '// The price',
      title: 'Try it first. Then €20, once.',
      ticks: [
        [
          {
            strong: 'free for noncommercial use',
          },
          ', with no time limit.',
        ],
        [
          {
            strong: '30 days at work',
          },
          ' to evaluate it on your real code, before you pay.',
        ],
        [
          {
            strong: 'no signup, no card.',
          },
        ],
      ],
      tag: {
        name: 'The commercial license',
        amount: '€20',
        chip: 'all time',
        note: 'One payment per developer. No subscription.',
        fine: 'Checkout by Stripe. Invoice by email.',
      },
    },
  },
  privacy: {
    head: {
      title: 'Privacy: what Robusta Build keeps for the Rooftop waiting list',
      description:
        'What Robusta Build stores when you join the Rooftop waiting list, for how long, why, and how to leave the list.',
    },
    title: 'What Robusta Build keeps about you',
    lede: 'The Rooftop waiting list is the only form of this site. Here is what it keeps.',
    storedTitle: 'What is stored',
    stored: [
      'Your registration: your email address, in lower case, and the date you joined. Kept until you leave the list, or until the message announcing Rooftop is sent.',
      'Your exit token: a random code tied to your registration. It is not sent to you yet. Deleted with the registration.',
      'The submissions caught by the hidden field: when something fills a field no visitor sees, the date, the address and the content of that field are kept. Kept with no time limit. Leaving the list does not delete them.',
    ],
    logs: 'The logs of the API contain no email address.',
    cookies:
      'Two cookies, rb_visits (6 months) and rb_seen (30 minutes), choose whether the home page shows its introduction band: the first counts your visits up to four, the second marks a visit in progress. They hold no identifier.',
    whyTitle: 'Why',
    why: 'To send you one message, the day Rooftop opens. Nothing else: no newsletter, no sale, no sharing.',
    leaveTitle: 'Leave the list',
    leave:
      'Type your address on the leave page and your registration is deleted.',
    leaveLink: 'leave the list',
    anyone:
      'Anyone can remove an address by typing it: the page cannot tell who is typing. If someone removes yours, join again.',
    contactTitle: 'Any other request',
    contact:
      'To see what the hidden-field submissions hold about you, or to ask for their deletion, write to',
  },
  leave: {
    head: {
      title: 'Leave the Rooftop waiting list',
      description:
        'Type your email address to be removed from the Rooftop waiting list of Robusta Build.',
    },
    title: 'Leave the waiting list',
    say: 'Type the address you joined with. It is removed from the list, and you get no message the day Rooftop opens.',
    label: 'Your email',
    placeholder: 'name@example.com',
    button: 'leave the list',
    addressError:
      'This does not look like an email address. Example: name@example.com.',
    retry:
      'The list did not answer. What you typed is still there: try again in a moment.',
    done: 'Done. If this address was on the list, it is removed.',
  },
  categoryLabels: {
    blockchain: 'blockchain',
    javascript: 'javascript',
    typescript: 'typescript',
    privacy: 'privacy',
    web: 'web',
  },
};

const fr: PageCopy = {
  localeName: 'Français',
  tagline: 'Robusta Build · construire du logiciel avec des agents IA',
  header: {
    homeLabel: 'Robusta Build, accueil',
    navLabel: 'principale',
    contactLabel: 'me contacter',
    nav: {
      rooftop: 'Rooftop',
      rbCompound: 'RB Compound',
      math: 'Maths',
      masala: 'Masala Parser',
      articles: 'articles',
    },
  },
  footer: {
    copyright: '© Robusta Build',
    madeWith: 'fait avec',
    love: 'amour',
    place: 'à Toulouse,',
    country: 'France',
  },
  head: {
    title: 'Robusta Build',
    description:
      'Articles de Robusta Build sur le logiciel : le web, JavaScript, TypeScript, la blockchain et la vie privée.',
  },
  article: {
    backLabel: '← tous les articles',
    pathLabel: 'vous êtes ici',
    minRead: '{minutes} min de lecture',
    updatedPrefix: 'mis à jour le',
    alsoIn: 'Aussi en',
    keepReading: 'À lire ensuite.',
    moreOn: '// Autres articles : {category}',
    moreArticles: '// Autres articles',
  },
  listing: {
    blogTitle: 'articles',
    head: {
      blogHome: {
        title: 'Articles de Robusta Build',
        description:
          'Tous les articles de Robusta Build sur le logiciel, du plus récent au plus ancien : le web, JavaScript, TypeScript, la blockchain et la vie privée.',
      },
      category: {
        title: '{category} : articles de Robusta Build',
        description:
          'Les articles de Robusta Build classés dans {category}, du plus récent au plus ancien.',
      },
      pageSuffix: ' (page {page})',
    },
    pagination: {
      navLabel: 'Pages des articles',
      newerLabel: 'articles plus récents',
      olderLabel: 'articles plus anciens',
    },
    footer: { title: 'articles', blogHomeLabel: 'tous les articles' },
    allLabel: 'tous',
    categoriesLabel: 'catégories',
  },
  landing: {
    head: {
      title: 'Robusta Build : construire du logiciel avec des agents IA',
      description:
        'Robusta Build fait RB Compound, six agents pour Claude Code, et Rooftop, la vue d’en haut pour les piloter. Et aussi Masala Parser, une bibliothèque de parser combinators, et des workshops IA pour les équipes.',
    },
    hello: {
      label: 'À propos de ce site',
      tag: 'nouveau ici ?',
      house: [
        'Robusta Build est une entreprise française qui travaille sur les outils pour développeurs et l’e-commerce.',
      ],
      products: [
        { strong: 'RB Compound' },
        ' et ',
        { strong: 'Rooftop' },
        ' sont des outils d’IA. ',
        { strong: 'Masala Parser' },
        ' est un générateur de parsers open source.',
      ],
    },
    hero: {
      title: 'Investissez dans votre code sur le long terme',
      eyebrow: '// Arrêtez de jouer votre code sur une app one-shot',
      body: [
        [
          'RB Compound est une ',
          { strong: 'suite d’agents Claude Code' },
          ' qui écrit les documents, le code et les décisions dans votre dépôt, au bon endroit.',
        ],
        [
          { strong: 'Plus vous construisez longtemps' },
          ', meilleurs deviennent vos agents.',
        ],
        ['Ce sont les intérêts composés.'],
      ],
      testimonial:
        'Comparé à Claude Code seul : 2x plus de commits de code par jour',
      billboardAlt:
        'Niktux, le pingouin de Robusta Build, en costume et lunettes, bras croisés devant un tableau de chiffres et une flèche dorée qui monte',
      roof: {
        name: 'Rooftop',
        tag: 'bientôt',
        kind: 'une app de bureau',
        say: [
          'Sortez du terminal. Voyez tout le chantier, et décidez de son architecture.',
        ],
      },
      floor: {
        name: 'RB Compound',
        tag: 'essai gratuit',
        kind: 'agents pour Claude Code',
        say: [
          'Six agents écrivent le code et les documents. Pilotez-les de près, ou confiez la course à ',
          { strong: 'boss' },
          '.',
        ],
      },
      ground: {
        name: 'Votre dépôt',
        kind: 'votre patrimoine',
        say: [
          'Du code SOLID et des fichiers Markdown bien rangés : les features et la qualité se composent.',
        ],
      },
    },
    products: {
      title: 'RB Compound fait le travail. Rooftop montre où il en est.',
      eyebrow: '// Deux produits',
      rbCompound: {
        where: 'une suite de six agents pour Claude Code',
        name: 'RB Compound',
        tag: 'essai gratuit',
        say: [
          'Suivez le workflow standard des entreprises et des startups pour construire des logiciels premium, et laissez la lourdeur aux agents.',
        ],
        flow: {
          epic: { agent: 'epicman', note: 'écrit l’epic' },
          story: { agent: 'storyman', note: 'écrit la story' },
          challenge: { agent: 'bsman', note: 'la challenge' },
          code: { agent: 'tddman', note: 'les tests, puis le code' },
          docs: { agent: 'docman', note: 'met la doc à jour' },
          exchange: 'questions ouvertes',
          exchangeLead: 'aller-retour avec bsman : ',
          mascotAlt:
            '4 · Niktux à son ordinateur, casque sur les oreilles, en train d’écrire le code',
        },
        actionLabel: 'découvrir les six agents',
      },
      rooftop: {
        where: 'une app de bureau',
        name: 'Rooftop',
        tag: 'bientôt',
        say: [
          ['Vos agents écrivent plus vite que vous ne lisez.'],
          [
            'Rooftop ',
            { strong: 'lit les documents de Compound' },
            ' et les met à plat en un seul plan : le prochain ',
            { strong: 'jalon' },
            ', ce qui est fait, ce qui vient ensuite, et les questions qui vous attendent.',
          ],
        ],
        shotAlt:
          'Une capture de Rooftop : un module et ses cinq lots en rang sur un tapis bleu. Le premier lot est ouvert, avec ses questions ouvertes ; les quatre suivants sont verrouillés derrière lui.',
        note: 'Un module d’un vrai projet : le premier lot est en construction, et les quatre suivants l’attendent.',
        waitingListLabel: 'rejoindre la liste d’attente',
        waitlist: {
          form: {
            eyebrow: '// Rooftop · liste d’attente',
            title: 'Sachez le jour où Rooftop ouvre.',
            say: 'Rooftop n’est pas encore sorti. Laissez votre e-mail et vous recevez un seul message, le jour où il est prêt à installer.',
            label: 'Votre e-mail',
            placeholder: 'nom@exemple.com',
            button: 'rejoindre la liste d’attente',
            addressError:
              'Cela ne ressemble pas à une adresse e-mail. Exemple : nom@exemple.com.',
            retry:
              'La liste n’a pas répondu. Votre adresse est gardée : réessayez dans un instant.',
            note: 'Robusta Build utilise cette adresse pour ce seul message.',
            privacyLink: 'avis de confidentialité',
            promisesLabel: 'Ce qui arrive à votre e-mail',
            promises: [
              'un seul message, pas de newsletter',
              'jamais vendu, jamais partagé',
              'un clic pour quitter la liste',
            ],
            benefitsLabel: 'Trois choses qu’on ne voit que d’en haut :',
            benefits: [
              'tout le plan, sur un seul tapis',
              'où en est chaque story',
              'les questions qui vous attendent',
            ],
            close: 'fermer',
          },
          done: {
            title: 'Vous êtes sur la liste.',
            say: 'Merci. Vous recevez un seul message, le jour où Rooftop ouvre.',
            close: 'fermer',
            rbCompoundLink: 'en attendant : RB Compound →',
          },
          decoyLabel: 'Ne remplissez pas ce champ',
        },
      },
    },
    masala: {
      title: 'Masala Parser : de petits parsers, combinés.',
      eyebrow: '// Open source depuis 2016',
      lede: 'Masala Parser est une bibliothèque JavaScript de parser combinators : vous écrivez de petits parsers, chacun lit une seule chose, et vous les combinez pour obtenir le parser qu’il vous faut. Elle remplace la regexp que personne n’ose toucher, et elle peut porter un langage entier.',
      ticks: [
        'zéro dépendance',
        'tourne dans le navigateur et dans Node',
        'une API TypeScript',
        'plus de 500 tests unitaires, sur 100 % des lignes',
      ],
      captions: [
        'De petits parsers, l’un après l’autre :',
        'Du texte en entrée, vos données en sortie :',
      ],
      resultLabel: 'renvoie',
      wordsLead: 'Une poignée de mots à apprendre :',
      meanings: {
        C: 'les caractères : char, string, letters',
        N: 'les nombres : digits, integer, number',
        F: 'le flux : try, not, lazy',
        then: 'l’un après l’autre',
        or: 'celui-ci, ou celui-là',
        rep: 'encore et encore',
        opt: 'ou rien du tout',
        map: 'du texte à vos données',
      },
      installNote: 'licence LGPL, maintenue par Robusta Build',
      videoLabel: 'écrire un parser, en sept minutes →',
    },
    notes: {
      eyebrow: '// Derniers articles',
      title: 'Ce que j’écris.',
      allLinkLabel: 'tous les articles →',
    },
    workshop: {
      title: 'Des workshops IA, à la journée.',
      eyebrow: '// Parlons de votre équipe',
      lede: 'Besoin d’un workshop sur mesure pour construire du logiciel avec l’IA ? Dites-moi comment votre équipe travaille aujourd’hui : je construis les journées autour, et je viens chez vous.',
      facts: [
        { strong: 'à partir de 2 000 €', say: 'la journée' },
        { strong: 'partout en EMEA', say: 'Europe, Moyen-Orient, Afrique' },
      ],
      linkedInLabel: 'voir mon profil LinkedIn',
      fine: 'Pas de formulaire ni de newsletter : je lis et je réponds moi-même à chaque message.',
      mascotAlt:
        'Niktux, le pingouin de Robusta Build, en lunettes et sweat blanc, entouré de notes manuscrites : 25 ans de code, la vue d’ensemble, un frontend souple, des fondations solides',
    },
  },
  rbCompound: {
    head: {
      title:
        'RB Compound : construire du logiciel avec des agents IA, la documentation d’abord',
      description:
        'RB Compound est le workflow de Robusta Build pour construire du logiciel avec des agents IA : une story, un design que vous approuvez, puis du code écrit test-first. Gratuit pour un usage non commercial, boss compris.',
    },
    code: {
      label: 'github.com/robusta-build/rb-compound',
      href: 'https://github.com/robusta-build/rb-compound',
    },
    hero: {
      kicker: 'RB Compound · des agents pour Claude Code',
      title: 'RB Compound : une suite d’agents de niveau entreprise',
      body: [
        [
          'RB Compound est une ',
          {
            b: 'suite d’agents Claude Code',
          },
          ' qui écrit les documents, le code et les décisions dans votre dépôt, au bon endroit.',
        ],
        [
          {
            b: 'Plus vous construisez longtemps',
          },
          ', meilleurs deviennent vos agents.',
        ],
      ],
      install: {
        commands: [
          '/plugin marketplace add robusta-build/rb-compound',
          '/plugin install rbc@robusta-build',
        ],
        label: 'Installer RB Compound : deux commandes pour Claude Code',
        copyLabel: 'Copier les deux commandes',
        copied: 'Copié',
      },
      codeLabel: 'voir le code sur GitHub',
      license:
        'Licence PolyForm Noncommercial 1.0.0 : gratuit pour un usage non commercial.',
      cascadeLabel: 'les documents, dans l’ordre où ils sont écrits',
      documents: [
        'l’epic',
        'les stories',
        'le brainstorm',
        'le design',
        'la bonne doc',
      ],
      codeCommand: 'écrire le code',
      gate: {
        label: 'vous approuvez',
        say: 'et seulement ensuite, le code :',
      },
    },
    agents: {
      eyebrow: '// RB Compound, les agents',
      title: 'Six agents, de l’epic à la documentation.',
      intro:
        'RB Compound est une suite d’agents pour Claude Code. Chacun fait un seul travail et laisse un fichier écrit derrière lui : l’agent suivant part de ce fichier, et vous aussi.',
      steps: [
        {
          n: 1,
          label: 'epicman',
          sub: 'découpe le projet en stories',
        },
        {
          n: 2,
          label: 'storyman',
          sub: 'écrit ce que la feature doit faire',
        },
        {
          n: 3,
          label: 'bsman',
          sub: 'challenge la story avant tout code',
        },
        {
          n: 4,
          label: 'designman',
          sub: 'voit comment traiter le code existant',
        },
        {
          n: 5,
          label: 'tddman',
          sub: 'écrit les tests, puis le code',
        },
        {
          n: 6,
          label: 'docman',
          sub: 'met la doc à jour de ce qui est livré',
        },
      ],
      exchange: {
        label: 'open questions',
        lead: 'aller-retour avec bsman : ',
      },
      handoff: {
        label: 'fichier de design',
        rest: ', remis à tddman',
      },
      out: [
        'La doc reste synchronisée avec le nouveau code :',
        'la source des prochaines stories.',
      ],
      say: [
        'Chaque étape est ',
        {
          mark: 'optionnelle',
        },
        '.',
      ],
      mascotAlt:
        '5 · Niktux à son portable, casque sur la tête, en train d’écrire le code',
      example: {
        title:
          'Par exemple, une epic qui compare des algorithmes de todo-list :',
        lines: [
          {
            agent: 'epicman',
            command: [
              'crée l’epic ',
              {
                strong: 'benchmark',
              },
              ' pour comparer des algorithmes de todo-list, et ses stories',
            ],
            note: 'écrit l’epic et cinq stories',
          },
          {
            agent: 'bsman',
            command: 'on benchmark',
            note: 'pose les questions ouvertes, chacune avec une proposition et sa justification',
          },
          {
            agent: 'storyman',
            command: 'update',
            note: 'reporte vos réponses dans la story',
          },
          {
            agent: 'designman',
            command: 'lfg',
            note: 'planifie le code d’après ce que contient le dépôt aujourd’hui',
          },
          {
            agent: 'tddman',
            command: [],
            note: 'écrit les tests, les voit échouer, puis écrit le code',
          },
          {
            agent: 'docman',
            command: 'on benchmark',
            note: 'complète la documentation',
          },
          {
            agent: 'storyman',
            command: 'submit',
            note: 'clôt la story : elle ne bloque plus les autres',
          },
        ],
      },
      caveat:
        'Licence PolyForm Noncommercial 1.0.0 : gratuit pour un usage non commercial.',
      codeLead: 'Le code :',
    },
    openQuestions: {
      eyebrow: '// Open questions',
      title:
        'Chaque étape pose des questions et propose des solutions réfléchies.',
      intro:
        'Un agent ne décide jamais en silence. Quand l’epic, une story, un brainstorm ou un design laisse un choix ouvert, son agent écrit une open question à la fin du fichier : la question, la seule réponse qu’il propose, et pourquoi. La réponse tient en une ligne : la vôtre, ou celle que donne boss quand la proposition tranche la question. L’agent suivant part de là. Étape après étape, le projet se précise.',
      between:
        'Une question peut clore n’importe quel document, à n’importe quelle étape. Deux exemples, tels qu’ils sont écrits dans le fichier :',
      labels: {
        proposition: 'Proposition:',
        rationale: 'Rationale:',
        rloq: 'rloq:',
        resolution: 'Resolution:',
      },
      entries: [
        {
          tag: 'lgtm',
          name: 'La voie rapide.',
          say: 'La proposition est juste : quatre lettres, et le pipeline avance.',
          key: 'OQ-BENCH-2',
          question: 'Combien d’éléments le benchmark mesure-t-il ?',
          proposition: '1 000, 10 000 et 100 000 éléments.',
          rationale:
            'Trois ordres de grandeur montrent où un algorithme cesse de tenir la charge, et une exécution reste sous la minute.',
          rloq: false,
          resolution: 'lgtm',
        },
        {
          tag: 'vos mots',
          name: 'Le volant.',
          say: 'Vous voyez les choses autrement : une ligne, et le projet change de cap.',
          key: 'OQ-BENCH-3',
          question: 'Quels algorithmes entrent dans la première comparaison ?',
          proposition: 'Un tableau, une liste chaînée et un arbre équilibré.',
          rationale:
            'Ils couvrent les trois coûts d’une insertion : décaler, chaîner, rééquilibrer.',
          rloq: true,
          resolution:
            'Garder le tableau et la liste, remplacer l’arbre par une skip list.',
        },
      ],
      legend:
        'lgtm, « looks good to me » : la proposition est prise telle quelle. Toute autre réponse est la vôtre, avec vos mots. Dans les deux cas, c’est une ligne dans un fichier, pas une réunion.',
      stop: {
        sign: 'RLOQ',
        name: 'ReLevant Open Question.',
        say: [
          'Une question marquée RLOQ est ',
          {
            strong: 'bloquante',
          },
          ' : boss n’y répond pas. Il s’arrête là, et le pipeline attend votre ligne.',
        ],
      },
    },
    boss: {
      eyebrow: '// RB Compound, le chef d’orchestre',
      title: 'Boss : une commande, tout le pipeline.',
      intro:
        'Boss lance les six agents à votre place, l’un après l’autre, story après story. Il répond aux open questions que leurs propositions tranchent, signe chaque réponse, et vous laisse celles qui ont besoin de vous. Il s’arrête là où vous le lui dites, et note chaque décision dans un seul fichier.',
      conductor: 'boss',
      say: 'Un pipeline, trois façons de le lancer.',
      steps: [
        {
          n: 1,
          label: 'epicman',
          sub: 'l’epic',
        },
        {
          n: 2,
          label: 'storyman',
          sub: 'les stories',
        },
        {
          n: 3,
          label: 'bsman',
          sub: 'les questions',
        },
        {
          n: 4,
          label: 'designman',
          sub: 'le design',
        },
        {
          n: 5,
          label: 'tddman',
          sub: 'les tests, le code',
        },
        {
          n: 6,
          label: 'docman',
          sub: 'la doc',
        },
      ],
      runs: [
        {
          name: 'Jusqu’au bout.',
          say: [
            'Avec ',
            {
              code: 'atw',
            },
            ', boss mène chaque story jusqu’au commit.',
          ],
          reach: 6,
          stop: 'done',
          label: 'les six étapes tournent, jusqu’au commit',
        },
        {
          name: 'Jusqu’à votre arrêt.',
          say: ['Boss s’arrête là où vous plantez le drapeau.'],
          reach: 4,
          stop: 'flag',
          label: 'les étapes 1 à 4 tournent, puis l’arrêt que vous avez planté',
        },
        {
          name: 'Jusqu’à la première RLOQ.',
          say: ['Boss s’arrête à la question bloquante.'],
          reach: 3,
          stop: 'question',
          sign: 'RLOQ',
          label:
            'les étapes 1 à 3 tournent, puis boss s’arrête sur la première RLOQ',
        },
      ],
      example: {
        lead: 'La même epic, avec boss :',
        struck: 'sept commandes pour une story',
        rest: 'deux pour les cinq.',
        lines: [
          {
            agent: 'epicman',
            command: [
              'crée l’epic ',
              {
                strong: 'benchmark',
              },
              ' pour comparer des algorithmes de todo-list, et ses stories',
            ],
            note: 'écrit l’epic et cinq stories',
          },
          {
            agent: 'boss',
            command: 'atw benchmark',
            note: 'mène les cinq stories jusqu’au commit, répond aux open questions et note pourquoi',
          },
        ],
      },
      caveat:
        'Boss est livré avec RB Compound : une seule version, licence PolyForm Noncommercial 1.0.0, gratuit pour un usage non commercial.',
      actionLabel: 'voir le code sur GitHub',
    },
    pmf: {
      pre: 'Marre des',
      title: 'trucs Agile ?',
      go: 'Passez en pmf.',
      eyebrow: '// pmf : programming, motherfucker',
      lede: [
        'Rejoignez le PMF Manifesto ; oubliez les PR, les réunions, la doc. Poussez sur la branche ',
        {
          code: 'main',
        },
        ', toujours avec du ',
        {
          strong: 'code de qualité',
        },
        ' !',
      ],
      mascotAlt:
        'Niktux en costume noir et cravate, l’œil mauvais, son revolver pointé sur vous',
      lines: [
        {
          agent: 'boss',
          command: 'pmf on',
          note: [
            'boss tourne en pmf jusqu’à ',
            {
              code: 'pmf off',
            },
          ],
        },
        {
          agent: 'boss',
          command: 'atw all epics',
          note: [
            'enchaîne les epics l’une après l’autre, chacune jusqu’au push',
          ],
        },
      ],
      facts: [
        'boss répond lui-même à toutes les open questions, même aux RLOQ, choisit l’epic suivante et tient les fichiers d’epic à jour.',
        'il commite sur votre branche courante et pousse, jamais en force. pas de nouvelle branche, pas de changement de branche, pas de merge, pas de pull, pas de rebase, et pas de pull request.',
        'pmf ne s’active jamais tout seul : vous le demandez, à chaque session.',
        'aucune promesse. à la fin, vous restez responsable du travail.',
      ],
      lane: {
        tab: 'boss, en pmf',
        label: 'les six étapes, en pmf : deux tournent, quatre sont sautées',
        skipped: 'sautée : ',
        again: 'puis l’epic suivante',
        steps: [
          {
            n: 1,
            name: 'epicman',
            who: 'l’epic lance l’Odyssée',
            kept: true,
          },
          {
            n: 2,
            name: 'storyman',
            kept: false,
          },
          {
            n: 3,
            name: 'bsman',
            kept: false,
          },
          {
            n: 4,
            name: 'designman',
            kept: false,
          },
          {
            n: 5,
            name: 'tddman',
            who: 'les tests, puis le code',
            kept: true,
          },
          {
            n: 6,
            name: 'docman',
            kept: false,
          },
        ],
      },
      credit: {
        lead: 'Retrouvez le PMF Manifesto original :',
        label: 'programming-motherfucker.com →',
        href: 'https://programming-motherfucker.com/',
      },
    },
    plans: {
      eyebrow: '// Deux façons de l’utiliser',
      title: 'Appelez les agents vous-même, ou laissez boss les appeler.',
      byAgent: {
        name: 'Agent par agent',
        price: 'Gratuit pour un usage non commercial',
        ticks: [
          'les six agents, de l’epic à la doc',
          'des open questions à la fin de chaque document',
          'vous appelez chaque agent : sept commandes pour une story',
          'le code sur GitHub, licence PolyForm Noncommercial 1.0.0',
        ],
        note: 'Usage commercial : 20 €, à vie.',
        codeLabel: 'voir le code sur GitHub',
      },
      withBoss: {
        name: 'Avec boss',
        price: 'Même version, même licence',
        ticks: [
          'les six agents, et boss pour les appeler : deux commandes pour une epic',
          'boss répond aux questions qu’une proposition tranche, et signe',
          'il s’arrête là où vous le lui dites, et note chaque décision',
          'gratuit pour un usage non commercial, comme les six agents',
        ],
      },
    },
    price: {
      eyebrow: '// Le prix',
      title: 'Essayez d’abord. Ensuite 20 €, une fois.',
      ticks: [
        [
          {
            strong: 'gratuit pour un usage non commercial',
          },
          ', sans limite de durée.',
        ],
        [
          {
            strong: '30 jours au travail',
          },
          ' pour l’évaluer sur votre vrai code, avant de payer.',
        ],
        [
          {
            strong: 'ni inscription, ni carte.',
          },
        ],
      ],
      tag: {
        name: 'La licence commerciale',
        amount: '20 €',
        chip: 'à vie',
        note: 'Un seul paiement par développeur. Pas d’abonnement.',
        fine: 'Paiement par Stripe. Facture par e-mail.',
      },
    },
  },
  privacy: {
    head: {
      title:
        'Confidentialité : ce que Robusta Build garde pour la liste d’attente Rooftop',
      description:
        'Ce que Robusta Build enregistre quand vous rejoignez la liste d’attente de Rooftop, combien de temps, pourquoi, et comment quitter la liste.',
    },
    title: 'Ce que Robusta Build garde de vous',
    lede: 'La liste d’attente de Rooftop est le seul formulaire de ce site. Voici ce qu’elle garde.',
    storedTitle: 'Ce qui est enregistré',
    stored: [
      'Votre inscription : votre adresse e-mail, en minuscules, et la date d’inscription. Gardée jusqu’à ce que vous quittiez la liste, ou que le message d’ouverture de Rooftop soit envoyé.',
      'Votre jeton de sortie : un code aléatoire rattaché à votre inscription. Il ne vous est pas encore envoyé. Supprimé avec l’inscription.',
      'Les soumissions piégées par le champ caché : quand quelque chose remplit un champ qu’aucun visiteur ne voit, la date, l’adresse et le contenu de ce champ sont gardés. Gardées sans limite de durée. Quitter la liste ne les supprime pas.',
    ],
    logs: 'Les journaux de l’API ne contiennent aucune adresse e-mail.',
    cookies:
      'Deux cookies, rb_visits (6 mois) et rb_seen (30 minutes), choisissent si la page d’accueil affiche son bandeau d’introduction : le premier compte vos visites jusqu’à quatre, le second marque une visite en cours. Ils ne contiennent aucun identifiant.',
    whyTitle: 'Pourquoi',
    why: 'Pour vous envoyer un seul message, le jour où Rooftop ouvre. Rien d’autre : pas de newsletter, pas de vente, pas de partage.',
    leaveTitle: 'Quitter la liste',
    leave:
      'Saisissez votre adresse sur la page de départ : votre inscription est supprimée.',
    leaveLink: 'quitter la liste',
    anyone:
      'N’importe qui peut retirer une adresse en la saisissant : la page ne sait pas qui écrit. Si quelqu’un retire la vôtre, inscrivez-vous de nouveau.',
    contactTitle: 'Toute autre demande',
    contact:
      'Pour voir ce que contiennent sur vous les soumissions piégées, ou en demander la suppression, écrivez à',
  },
  leave: {
    head: {
      title: 'Quitter la liste d’attente de Rooftop',
      description:
        'Saisissez votre adresse e-mail pour la retirer de la liste d’attente de Rooftop, chez Robusta Build.',
    },
    title: 'Quitter la liste d’attente',
    say: 'Saisissez l’adresse avec laquelle vous vous êtes inscrit. Elle est retirée de la liste, et vous ne recevez rien le jour où Rooftop ouvre.',
    label: 'Votre e-mail',
    placeholder: 'nom@exemple.com',
    button: 'quitter la liste',
    addressError:
      'Cela ne ressemble pas à une adresse e-mail. Exemple : nom@exemple.com.',
    retry:
      'La liste n’a pas répondu. Ce que vous avez saisi est toujours là : réessayez dans un instant.',
    done: 'C’est fait. Si cette adresse était sur la liste, elle est retirée.',
  },
  categoryLabels: {
    blockchain: 'blockchain',
    javascript: 'javascript',
    typescript: 'typescript',
    privacy: 'vie privée',
    theory: 'théorie',
    web: 'web',
  },
};

const es: PageCopy = {
  localeName: 'Español',
  tagline: 'Robusta Build · construir software con agentes de IA',
  header: {
    homeLabel: 'Robusta Build, inicio',
    navLabel: 'principal',
    contactLabel: 'contactarme',
    nav: {
      rooftop: 'Rooftop',
      rbCompound: 'RB Compound',
      math: 'Matemáticas',
      masala: 'Masala Parser',
      articles: 'artículos',
    },
  },
  footer: {
    copyright: '© Robusta Build',
    madeWith: 'hecho con',
    love: 'amor',
    place: 'en Toulouse,',
    country: 'Francia',
  },
  head: {
    title: 'Robusta Build',
    description:
      'Artículos de Robusta Build sobre software: la web, JavaScript, TypeScript, blockchain y privacidad.',
  },
  article: {
    backLabel: '← todos los artículos',
    pathLabel: 'estás aquí',
    minRead: '{minutes} min de lectura',
    updatedPrefix: 'actualizado el',
    alsoIn: 'También en',
    keepReading: 'Sigue leyendo.',
    moreOn: '// Más sobre {category}',
    moreArticles: '// Más artículos',
  },
  listing: {
    blogTitle: 'artículos',
    head: {
      blogHome: {
        title: 'Artículos de Robusta Build',
        description:
          'Todos los artículos de Robusta Build sobre software, del más reciente al más antiguo: la web, JavaScript, TypeScript, blockchain y privacidad.',
      },
      category: {
        title: '{category}: artículos de Robusta Build',
        description:
          'Los artículos de Robusta Build archivados en {category}, del más reciente al más antiguo.',
      },
      pageSuffix: ' (página {page})',
    },
    pagination: {
      navLabel: 'Páginas de artículos',
      newerLabel: 'artículos más recientes',
      olderLabel: 'artículos más antiguos',
    },
    footer: { title: 'artículos', blogHomeLabel: 'todos los artículos' },
    allLabel: 'todos',
    categoriesLabel: 'categorías',
  },
  landing: {
    head: {
      title: 'Robusta Build: construir software con agentes de IA',
      description:
        'Robusta Build hace RB Compound, seis agentes para Claude Code, y Rooftop, la vista desde arriba para dirigirlos. Y también Masala Parser, una biblioteca de parser combinators, y talleres de IA para equipos.',
    },
    hello: {
      label: 'Sobre este sitio',
      tag: '¿nuevo aquí?',
      house: [
        'Robusta Build es una empresa francesa que trabaja en herramientas para desarrolladores y comercio electrónico.',
      ],
      products: [
        { strong: 'RB Compound' },
        ' y ',
        { strong: 'Rooftop' },
        ' son herramientas de IA. ',
        { strong: 'Masala Parser' },
        ' es un generador de parsers de código abierto.',
      ],
    },
    hero: {
      title: 'Invierte en tu código a largo plazo',
      eyebrow: '// Deja de apostar tu código a una app de un solo uso',
      body: [
        [
          'RB Compound es una ',
          { strong: 'suite de agentes de Claude Code' },
          ' que escribe los documentos, el código y las decisiones en tu repositorio, en el lugar correcto.',
        ],
        [
          { strong: 'Cuanto más tiempo construyes' },
          ', mejores se vuelven tus agentes.',
        ],
        ['Es el interés compuesto.'],
      ],
      testimonial:
        'Comparado con Claude Code solo: 2x más commits de código al día',
      billboardAlt:
        'Niktux, el pingüino de Robusta Build, con traje y gafas, de brazos cruzados ante un tablero de cifras y una flecha dorada que sube',
      roof: {
        name: 'Rooftop',
        tag: 'muy pronto',
        kind: 'una app de escritorio',
        say: ['Sal de la terminal. Ve toda la obra y decide su arquitectura.'],
      },
      floor: {
        name: 'RB Compound',
        tag: 'pruébalo gratis',
        kind: 'agentes para Claude Code',
        say: [
          'Seis agentes escriben el código y los documentos. Dirígelos de cerca, o deja la ejecución a ',
          { strong: 'boss' },
          '.',
        ],
      },
      ground: {
        name: 'Tu repositorio',
        kind: 'tu patrimonio',
        say: [
          'Código SOLID y archivos Markdown bien ordenados: las features y la calidad se acumulan.',
        ],
      },
    },
    products: {
      title: 'RB Compound hace el trabajo. Rooftop muestra dónde está.',
      eyebrow: '// Dos productos',
      rbCompound: {
        where: 'una suite de seis agentes para Claude Code',
        name: 'RB Compound',
        tag: 'pruébalo gratis',
        say: [
          'Usa el workflow estándar de empresas y startups para construir software premium, y deja lo pesado a los agentes.',
        ],
        flow: {
          epic: { agent: 'epicman', note: 'escribe la epic' },
          story: { agent: 'storyman', note: 'escribe la story' },
          challenge: { agent: 'bsman', note: 'la cuestiona' },
          code: { agent: 'tddman', note: 'los tests, luego el código' },
          docs: { agent: 'docman', note: 'actualiza la doc' },
          exchange: 'preguntas abiertas',
          exchangeLead: 'ida y vuelta con bsman: ',
          mascotAlt:
            '4 · Niktux con su portátil, con los auriculares puestos, escribiendo el código',
        },
        actionLabel: 'conocer los seis agentes',
      },
      rooftop: {
        where: 'una app de escritorio',
        name: 'Rooftop',
        tag: 'muy pronto',
        say: [
          ['Tus agentes escriben más rápido de lo que puedes leer.'],
          [
            'Rooftop ',
            { strong: 'lee los documentos de Compound' },
            ' y los presenta como un solo plano: el próximo ',
            { strong: 'hito' },
            ', lo que está hecho, lo que viene después, y las preguntas que te esperan.',
          ],
        ],
        shotAlt:
          'Una captura de Rooftop: un módulo y sus cinco lotes en fila sobre una alfombra azul. El primer lote está abierto, con sus preguntas abiertas; los cuatro siguientes están bloqueados detrás.',
        note: 'Un módulo de un proyecto real: el primer lote está en construcción, y los cuatro siguientes lo esperan.',
        waitingListLabel: 'unirme a la lista de espera',
        waitlist: {
          form: {
            eyebrow: '// Rooftop · lista de espera',
            title: 'Entérate del día en que Rooftop abre.',
            say: 'Rooftop aún no ha salido. Deja tu email y recibes un solo mensaje, el día en que esté listo para instalar.',
            label: 'Tu email',
            placeholder: 'nombre@ejemplo.com',
            button: 'unirme a la lista de espera',
            addressError:
              'Esto no parece una dirección de email. Ejemplo: nombre@ejemplo.com.',
            retry:
              'La lista no respondió. Tu dirección se conserva: inténtalo de nuevo en un momento.',
            note: 'Robusta Build usa esta dirección para ese único mensaje.',
            privacyLink: 'aviso de privacidad',
            promisesLabel: 'Qué pasa con tu email',
            promises: [
              'un solo mensaje, sin newsletter',
              'nunca vendido, nunca compartido',
              'un clic para salir de la lista',
            ],
            benefitsLabel: 'Tres cosas que solo se ven desde arriba:',
            benefits: [
              'todo el plan, sobre una sola alfombra',
              'en qué punto está cada story',
              'las preguntas que te esperan',
            ],
            close: 'cerrar',
          },
          done: {
            title: 'Estás en la lista.',
            say: 'Gracias. Recibes un solo mensaje, el día en que Rooftop abre.',
            close: 'cerrar',
            rbCompoundLink: 'mientras esperas: RB Compound →',
          },
          decoyLabel: 'No rellenes este campo',
        },
      },
    },
    masala: {
      title: 'Masala Parser: pequeños parsers, combinados.',
      eyebrow: '// Open source desde 2016',
      lede: 'Masala Parser es una biblioteca JavaScript de parser combinators: escribes pequeños parsers, cada uno lee una sola cosa, y los combinas en el parser que necesitas. Sustituye a la regexp que nadie se atreve a tocar, y puede llevar un lenguaje entero.',
      ticks: [
        'cero dependencias',
        'funciona en el navegador y en Node',
        'una API TypeScript',
        'más de 500 tests unitarios, sobre el 100 % de las líneas',
      ],
      captions: [
        'Pequeños parsers, uno tras otro:',
        'Texto de entrada, tus datos de salida:',
      ],
      resultLabel: 'devuelve',
      wordsLead: 'Un puñado de palabras que aprender:',
      meanings: {
        C: 'los caracteres: char, string, letters',
        N: 'los números: digits, integer, number',
        F: 'el flujo: try, not, lazy',
        then: 'uno tras otro',
        or: 'este, o aquel',
        rep: 'una y otra vez',
        opt: 'o nada en absoluto',
        map: 'del texto a tus datos',
      },
      installNote: 'licencia LGPL, mantenida por Robusta Build',
      videoLabel: 'escribir un parser, en siete minutos →',
    },
    notes: {
      eyebrow: '// Últimos artículos',
      title: 'Lo que escribo.',
      allLinkLabel: 'todos los artículos →',
    },
    workshop: {
      title: 'Talleres de IA, por días.',
      eyebrow: '// Hablemos de tu equipo',
      lede: '¿Necesitas un taller a medida para construir software con IA? Cuéntame cómo trabaja tu equipo hoy: organizo los días a partir de eso, y voy a verte.',
      facts: [
        { strong: 'desde 2.000 €', say: 'por día' },
        { strong: 'en toda EMEA', say: 'Europa, Oriente Medio, África' },
      ],
      linkedInLabel: 'ver mi perfil de LinkedIn',
      fine: 'Sin formulario ni newsletter: leo y respondo yo mismo cada mensaje.',
      mascotAlt:
        'Niktux, el pingüino de Robusta Build, con gafas y sudadera blanca, rodeado de notas manuscritas: 25 años programando, visión de conjunto, frontend flexible, bases sólidas',
    },
  },
  rbCompound: {
    head: {
      title:
        'RB Compound: construir software con agentes de IA, primero la documentación',
      description:
        'RB Compound es el workflow de Robusta Build para construir software con agentes de IA: una story, un design que tú apruebas y luego código escrito test-first. Gratis para uso no comercial, boss incluido.',
    },
    code: {
      label: 'github.com/robusta-build/rb-compound',
      href: 'https://github.com/robusta-build/rb-compound',
    },
    hero: {
      kicker: 'RB Compound · agentes para Claude Code',
      title: 'RB Compound: una suite de agentes de nivel empresarial',
      body: [
        [
          'RB Compound es una ',
          {
            b: 'suite de agentes de Claude Code',
          },
          ' que escribe documentos, código y decisiones en tu repositorio, en el lugar adecuado.',
        ],
        [
          {
            b: 'Cuanto más tiempo construyes',
          },
          ', mejores se vuelven tus agentes.',
        ],
      ],
      install: {
        commands: [
          '/plugin marketplace add robusta-build/rb-compound',
          '/plugin install rbc@robusta-build',
        ],
        label: 'Instalar RB Compound: dos comandos para Claude Code',
        copyLabel: 'Copiar los dos comandos',
        copied: 'Copiado',
      },
      codeLabel: 'ver el código en GitHub',
      license:
        'Licencia PolyForm Noncommercial 1.0.0: gratis para uso no comercial.',
      cascadeLabel: 'los documentos, en el orden en que se escriben',
      documents: [
        'la epic',
        'las stories',
        'el brainstorm',
        'el design',
        'la documentación adecuada',
      ],
      codeCommand: 'escribir el código',
      gate: {
        label: 'tú apruebas',
        say: 'y solo entonces, el código:',
      },
    },
    agents: {
      eyebrow: '// RB Compound, los agentes',
      title: 'Seis agentes, del epic a la documentación.',
      intro:
        'RB Compound es un conjunto de agentes para Claude Code. Cada uno hace un solo trabajo y deja un archivo escrito: el siguiente agente parte de ese archivo, y tú también.',
      steps: [
        {
          n: 1,
          label: 'epicman',
          sub: 'divide el proyecto en stories',
        },
        {
          n: 2,
          label: 'storyman',
          sub: 'escribe lo que la feature debe hacer',
        },
        {
          n: 3,
          label: 'bsman',
          sub: 'cuestiona la story antes de cualquier código',
        },
        {
          n: 4,
          label: 'designman',
          sub: 've cómo tratar el código existente',
        },
        {
          n: 5,
          label: 'tddman',
          sub: 'escribe los tests y luego el código',
        },
        {
          n: 6,
          label: 'docman',
          sub: 'actualiza la documentación con lo entregado',
        },
      ],
      exchange: {
        label: 'open questions',
        lead: 'ida y vuelta con bsman: ',
      },
      handoff: {
        label: 'archivo de design',
        rest: ', entregado a tddman',
      },
      out: [
        'La documentación sigue al día con el código nuevo:',
        'la fuente de las próximas stories.',
      ],
      say: [
        'Cada etapa es ',
        {
          mark: 'opcional',
        },
        '.',
      ],
      mascotAlt:
        '5 · Niktux en su portátil, con los cascos puestos, escribiendo el código',
      example: {
        title:
          'Por ejemplo, un epic que compara algoritmos de lista de tareas:',
        lines: [
          {
            agent: 'epicman',
            command: [
              'crea el epic ',
              {
                strong: 'benchmark',
              },
              ' para comparar algoritmos de lista de tareas, y sus stories',
            ],
            note: 'escribe el epic y cinco stories',
          },
          {
            agent: 'bsman',
            command: 'on benchmark',
            note: 'plantea las preguntas abiertas, cada una con una propuesta y su justificación',
          },
          {
            agent: 'storyman',
            command: 'update',
            note: 'incorpora tus respuestas a la story',
          },
          {
            agent: 'designman',
            command: 'lfg',
            note: 'planifica el código a partir de lo que contiene hoy el repositorio',
          },
          {
            agent: 'tddman',
            command: [],
            note: 'escribe los tests, los ve fallar y luego escribe el código',
          },
          {
            agent: 'docman',
            command: 'on benchmark',
            note: 'completa la documentación',
          },
          {
            agent: 'storyman',
            command: 'submit',
            note: 'cierra la story: ya no bloquea a las demás',
          },
        ],
      },
      caveat:
        'Licencia PolyForm Noncommercial 1.0.0: gratis para uso no comercial.',
      codeLead: 'El código:',
    },
    openQuestions: {
      eyebrow: '// Open questions',
      title: 'Cada etapa plantea preguntas y propone soluciones pensadas.',
      intro:
        'Un agente nunca decide en silencio. Cuando el epic, una story, un brainstorm o un design deja una elección abierta, su agente escribe una open question al final del archivo: la pregunta, la única respuesta que propone y por qué. La respuesta cabe en una línea: la tuya, o la que da boss cuando la propuesta resuelve la pregunta. El siguiente agente parte de ella. Etapa tras etapa, el proyecto se precisa.',
      between:
        'Una pregunta puede cerrar cualquier documento, en cualquier etapa. Dos ejemplos, tal como se escriben en el archivo:',
      labels: {
        proposition: 'Proposition:',
        rationale: 'Rationale:',
        rloq: 'rloq:',
        resolution: 'Resolution:',
      },
      entries: [
        {
          tag: 'lgtm',
          name: 'La vía rápida.',
          say: 'La propuesta es correcta: cuatro letras, y el pipeline avanza.',
          key: 'OQ-BENCH-2',
          question: '¿Cuántos elementos mide el benchmark?',
          proposition: '1.000, 10.000 y 100.000 elementos.',
          rationale:
            'Tres órdenes de magnitud muestran dónde un algoritmo deja de escalar, y una ejecución dura menos de un minuto.',
          rloq: false,
          resolution: 'lgtm',
        },
        {
          tag: 'tus palabras',
          name: 'El volante.',
          say: 'Lo ves de otra manera: una línea, y el proyecto cambia de rumbo.',
          key: 'OQ-BENCH-3',
          question: '¿Qué algoritmos entran en la primera comparación?',
          proposition: 'Un array, una lista enlazada y un árbol equilibrado.',
          rationale:
            'Cubren los tres costes de una inserción: desplazar, enlazar, reequilibrar.',
          rloq: true,
          resolution:
            'Mantener el array y la lista, cambiar el árbol por una skip list.',
        },
      ],
      legend:
        'lgtm, «looks good to me»: la propuesta se acepta tal cual. Cualquier otra respuesta es tuya, con tus palabras. En ambos casos es una línea en un archivo, no una reunión.',
      stop: {
        sign: 'RLOQ',
        name: 'ReLevant Open Question.',
        say: [
          'Una pregunta marcada RLOQ es ',
          {
            strong: 'bloqueante',
          },
          ': boss no la responde. Se detiene ahí, y el pipeline espera tu línea.',
        ],
      },
    },
    boss: {
      eyebrow: '// RB Compound, el director de orquesta',
      title: 'Boss: un comando, todo el pipeline.',
      intro:
        'Boss ejecuta los seis agentes en tu lugar, uno tras otro, story tras story. Responde a las open questions que sus propuestas resuelven, firma cada respuesta y te deja las que te necesitan. Se detiene donde le indicas y anota cada decisión en un solo archivo.',
      conductor: 'boss',
      say: 'Un pipeline, tres formas de ejecutarlo.',
      steps: [
        {
          n: 1,
          label: 'epicman',
          sub: 'el epic',
        },
        {
          n: 2,
          label: 'storyman',
          sub: 'las stories',
        },
        {
          n: 3,
          label: 'bsman',
          sub: 'las preguntas',
        },
        {
          n: 4,
          label: 'designman',
          sub: 'el design',
        },
        {
          n: 5,
          label: 'tddman',
          sub: 'los tests, el código',
        },
        {
          n: 6,
          label: 'docman',
          sub: 'la documentación',
        },
      ],
      runs: [
        {
          name: 'Hasta el final.',
          say: [
            'Con ',
            {
              code: 'atw',
            },
            ', boss lleva cada story hasta el commit.',
          ],
          reach: 6,
          stop: 'done',
          label: 'las seis etapas se ejecutan, hasta el commit',
        },
        {
          name: 'Hasta tu parada.',
          say: ['Boss se detiene donde plantas la bandera.'],
          reach: 4,
          stop: 'flag',
          label: 'las etapas 1 a 4 se ejecutan, luego la parada que plantaste',
        },
        {
          name: 'Hasta la primera RLOQ.',
          say: ['Boss se detiene en la pregunta bloqueante.'],
          reach: 3,
          stop: 'question',
          sign: 'RLOQ',
          label:
            'las etapas 1 a 3 se ejecutan, luego boss se detiene en la primera RLOQ',
        },
      ],
      example: {
        lead: 'El mismo epic, con boss:',
        struck: 'siete comandos para una story',
        rest: 'dos para las cinco.',
        lines: [
          {
            agent: 'epicman',
            command: [
              'crea el epic ',
              {
                strong: 'benchmark',
              },
              ' para comparar algoritmos de lista de tareas, y sus stories',
            ],
            note: 'escribe el epic y cinco stories',
          },
          {
            agent: 'boss',
            command: 'atw benchmark',
            note: 'lleva las cinco stories hasta el commit, responde a las open questions y anota por qué',
          },
        ],
      },
      caveat:
        'Boss viene con RB Compound: una sola versión, licencia PolyForm Noncommercial 1.0.0, gratis para uso no comercial.',
      actionLabel: 'ver el código en GitHub',
    },
    pmf: {
      pre: '¿Harto de',
      title: 'lo Agile?',
      go: 'Pásate a pmf.',
      eyebrow: '// pmf: programming, motherfucker',
      lede: [
        'Únete al PMF Manifesto; olvida las PR, las reuniones, la documentación. Haz push a la rama ',
        {
          code: 'main',
        },
        ', ¡siempre con ',
        {
          strong: 'buen código',
        },
        '!',
      ],
      mascotAlt:
        'Niktux con traje negro y corbata, la mirada fulminante, apuntándote con su revólver',
      lines: [
        {
          agent: 'boss',
          command: 'pmf on',
          note: [
            'boss funciona en pmf hasta ',
            {
              code: 'pmf off',
            },
          ],
        },
        {
          agent: 'boss',
          command: 'atw all epics',
          note: ['ejecuta los epics uno tras otro, cada uno hasta el push'],
        },
      ],
      facts: [
        'boss responde él mismo a todas las open questions, incluso a las RLOQ, elige el siguiente epic y mantiene al día los archivos de epic.',
        'hace commit en tu rama actual y push, nunca forzado. ni rama nueva, ni cambio de rama, ni merge, ni pull, ni rebase, ni pull request.',
        'pmf nunca se activa solo: lo pides tú, en cada sesión.',
        'sin promesas. al final, sigues siendo responsable del trabajo.',
      ],
      lane: {
        tab: 'boss, en pmf',
        label: 'las seis etapas, en pmf: dos se ejecutan, cuatro se saltan',
        skipped: 'saltada: ',
        again: 'luego el siguiente epic',
        steps: [
          {
            n: 1,
            name: 'epicman',
            who: 'el epic inicia la Odisea',
            kept: true,
          },
          {
            n: 2,
            name: 'storyman',
            kept: false,
          },
          {
            n: 3,
            name: 'bsman',
            kept: false,
          },
          {
            n: 4,
            name: 'designman',
            kept: false,
          },
          {
            n: 5,
            name: 'tddman',
            who: 'los tests, luego el código',
            kept: true,
          },
          {
            n: 6,
            name: 'docman',
            kept: false,
          },
        ],
      },
      credit: {
        lead: 'Encuentra el PMF Manifesto original:',
        label: 'programming-motherfucker.com →',
        href: 'https://programming-motherfucker.com/',
      },
    },
    plans: {
      eyebrow: '// Dos formas de usarlo',
      title: 'Llama tú a los agentes, o deja que boss los llame.',
      byAgent: {
        name: 'Agente por agente',
        price: 'Gratis para uso no comercial',
        ticks: [
          'los seis agentes, del epic a la documentación',
          'open questions al final de cada documento',
          'llamas a cada agente: siete comandos para una story',
          'el código en GitHub, licencia PolyForm Noncommercial 1.0.0',
        ],
        note: 'Uso comercial: 20 €, de por vida.',
        codeLabel: 'ver el código en GitHub',
      },
      withBoss: {
        name: 'Con boss',
        price: 'Misma versión, misma licencia',
        ticks: [
          'los seis agentes, y boss para llamarlos: dos comandos para un epic',
          'boss responde a las preguntas que una propuesta resuelve, y firma',
          'se detiene donde le indicas, y anota cada decisión',
          'gratis para uso no comercial, como los seis agentes',
        ],
      },
    },
    price: {
      eyebrow: '// El precio',
      title: 'Pruébalo primero. Luego 20 €, una vez.',
      ticks: [
        [
          {
            strong: 'gratis para uso no comercial',
          },
          ', sin límite de tiempo.',
        ],
        [
          {
            strong: '30 días en el trabajo',
          },
          ' para evaluarlo con tu código real, antes de pagar.',
        ],
        [
          {
            strong: 'sin registro, sin tarjeta.',
          },
        ],
      ],
      tag: {
        name: 'La licencia comercial',
        amount: '20 €',
        chip: 'de por vida',
        note: 'Un solo pago por desarrollador. Sin suscripción.',
        fine: 'Pago con Stripe. Factura por email.',
      },
    },
  },
  privacy: {
    head: {
      title:
        'Privacidad: lo que Robusta Build guarda de la lista de espera de Rooftop',
      description:
        'Lo que Robusta Build guarda cuando te unes a la lista de espera de Rooftop, durante cuánto tiempo, por qué, y cómo salir de la lista.',
    },
    title: 'Lo que Robusta Build guarda de ti',
    lede: 'La lista de espera de Rooftop es el único formulario de este sitio. Esto es lo que guarda.',
    storedTitle: 'Qué se guarda',
    stored: [
      'Tu registro: tu dirección de email, en minúsculas, y la fecha en que te uniste. Se guarda hasta que salgas de la lista, o hasta que se envíe el mensaje de apertura de Rooftop.',
      'Tu token de salida: un código aleatorio ligado a tu registro. Todavía no se te envía. Se borra con el registro.',
      'Los envíos atrapados por el campo oculto: cuando algo rellena un campo que ningún visitante ve, se guardan la fecha, la dirección y el contenido de ese campo. Se guardan sin límite de tiempo. Salir de la lista no los borra.',
    ],
    logs: 'Los registros de la API no contienen ninguna dirección de email.',
    cookies:
      'Dos cookies, rb_visits (6 meses) y rb_seen (30 minutos), eligen si la página de inicio muestra su banda de introducción: la primera cuenta tus visitas hasta cuatro, la segunda marca una visita en curso. No contienen ningún identificador.',
    whyTitle: 'Por qué',
    why: 'Para enviarte un solo mensaje, el día en que Rooftop abre. Nada más: sin newsletter, sin venta, sin compartir.',
    leaveTitle: 'Salir de la lista',
    leave:
      'Escribe tu dirección en la página de salida y tu registro se borra.',
    leaveLink: 'salir de la lista',
    anyone:
      'Cualquiera puede retirar una dirección escribiéndola: la página no sabe quién escribe. Si alguien retira la tuya, únete de nuevo.',
    contactTitle: 'Cualquier otra solicitud',
    contact:
      'Para ver lo que los envíos atrapados guardan sobre ti, o pedir que se borren, escribe a',
  },
  leave: {
    head: {
      title: 'Salir de la lista de espera de Rooftop',
      description:
        'Escribe tu dirección de email para retirarla de la lista de espera de Rooftop, de Robusta Build.',
    },
    title: 'Salir de la lista de espera',
    say: 'Escribe la dirección con la que te uniste. Se retira de la lista, y no recibes nada el día en que Rooftop abre.',
    label: 'Tu email',
    placeholder: 'nombre@ejemplo.com',
    button: 'salir de la lista',
    addressError:
      'Esto no parece una dirección de email. Ejemplo: nombre@ejemplo.com.',
    retry:
      'La lista no respondió. Lo que escribiste sigue ahí: inténtalo de nuevo en un momento.',
    done: 'Hecho. Si esta dirección estaba en la lista, se ha retirado.',
  },
  categoryLabels: {},
};

const robustaBuildPyramidsConfig: SeoPyramidsConfig = {
  domain: SITE_ORIGIN,
  siteName: 'Robusta Build',
  // The design system's wordmark, resolved through the package's assets
  // subpath — no brand file is copied into `public/`. `logo` is a bare URL and
  // `domain` is absolute, so the root-relative hashed path is prefixed here.
  logo: `${SITE_ORIGIN}${wordmarkSrc}`,
  defaultLocale: urlScheme.defaultLocale,
  otherLocales: [...urlScheme.otherLocales],
  blogConfig: {
    // The content section's four values come from the site's scheme module, so
    // the route table and the site configuration cannot state different ones.
    contentRoot: urlScheme.contentRoot,
    defaultLocale: urlScheme.defaultLocale,
    otherLocales: [...urlScheme.otherLocales],
    debugImagePath: false,
    rollSize: ROLL_SIZE,
    author: 'Robusta Build',
  },
  contact: {
    // written in two halves: no bundle carries the address whole for a bot to grep
    email: ['nicolas', 'robusta.build'].join('@'),
    decoyEmail: 'fake@robusta.fake',
    linkedIn: 'https://www.linkedin.com/in/robustacode/',
  },
  pageCopy: { en, fr, es },
};

/** The site configuration the base packages read: content section, contact and the page copy of every Locale. */
export function getSeoPyramidsConfig() {
  return robustaBuildPyramidsConfig;
}

/** The page copy of a Locale; throws naming the Locale when the site declares none. */
export function getPageCopy(locale: string): PageCopy {
  if (!isLocale(locale)) {
    throw new Error(
      `The site declares no Locale "${locale}": its Locales are ${LOCALES.join(', ')}`,
    );
  }
  return robustaBuildPyramidsConfig.pageCopy[locale];
}

/** The tone of a Category tag in the canvas's palette. */
export type CategoryTone = 'blue' | 'pink' | 'green' | 'mint' | 'coral';

/**
 * The one place a Category gets its tone, keyed by the slug and never by the
 * label. The design system's "pink" is its gold and its "green" its violet;
 * mint and coral are the two tones the canvas adds for Categories.
 */
const CATEGORY_TONES: Record<string, CategoryTone> = {
  blockchain: 'blue',
  javascript: 'pink',
  typescript: 'green',
  privacy: 'mint',
  web: 'coral',
};

/** The tone of a Category tag; undefined for a Category without one, whose tag stays paper. */
export function getCategoryTone(category: string): CategoryTone | undefined {
  return Object.hasOwn(CATEGORY_TONES, category)
    ? CATEGORY_TONES[category]
    : undefined;
}

/** The label of a Category in the page copy of a Locale; throws naming both when that Locale has none. */
export function getCategoryLabel(locale: string, category: string): string {
  const { categoryLabels } = getPageCopy(locale);
  if (!Object.hasOwn(categoryLabels, category)) {
    throw new Error(
      `The Category "${category}" has no label in the page copy of the Locale "${locale}"`,
    );
  }
  return categoryLabels[category];
}

function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}
