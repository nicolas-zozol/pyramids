/**
 * Site configuration — the site's domain, Locales, contact and the page copy of each Locale, read through getPageCopy and getCategoryLabel.
 *
 * Design: features/__done/pyramid-v2-epic/__done/multilingual-site/multilingual-site.design.md
 * Requirements: R-MULTILINGUAL-41, R-MULTILINGUAL-42, R-MULTILINGUAL-43, R-MULTILINGUAL-44, R-MULTILINGUAL-48, R-MULTILINGUAL-49
 * Design: features/__done/pyramid-v2-epic/__done/blog-rolls/blog-rolls.design.md
 * Requirements: R-BLOGROLLS-41, R-BLOGROLLS-42
 * Design: features/__done/pyramid-v2-epic/__done/seo-excellence/seo-excellence.design.md
 * Requirements: R-SEOEXCELLENCE-44, R-SEOEXCELLENCE-121, R-SEOEXCELLENCE-122
 * Design: features/__done/pyramid-v2-epic/__done/rb-compound-positioning/rb-compound-positioning.design.md
 * Requirements: R-RBCOMPOUND-101, R-RBCOMPOUND-102, R-RBCOMPOUND-103
 */
import type {
  ChartExample,
  ChartRun,
  FlowExample,
  FlowLink,
  FlowStep,
  PmfLane,
  PmfLine,
  Principle,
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
  header: { contactLabel: string; nav: NavCopy };
  footer: { copyright: string };
  /** The title and the description of the page 404 and of the failed navigation state. */
  head: { title: string; description: string };
  /** The end of an article page, its update date and its Related articles. */
  article: {
    navLabel: string;
    categoryPrefix: string;
    versionsPrefix: string;
    relatedTitle: string;
    updatedPrefix: string;
  };
  /** The breadcrumb of an article page and of a Category roll. */
  breadcrumb: { navLabel: string };
  /** The listing pages: the blog home and the Category rolls. */
  listing: ListingCopy;
  landing: LandingCopy;
  /** The page of RB Compound: its agents, their open questions and boss. */
  rbCompound: RbCompoundCopy;
  /** Category slug to its label, for the Categories the Locale's published articles claim. */
  categoryLabels: Record<string, string>;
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
}

/** The links of the header to the site's own pages. */
export interface NavCopy {
  rooftop: string;
  rbCompound: string;
  masala: string;
  articles: string;
}

/** The home page: the building, the two products, Masala Parser, the notes and the workshop. */
export interface LandingCopy {
  head: { title: string; description: string };
  hero: HomeHeroCopy;
  products: ProductsCopy;
  masala: MasalaCopy;
  notes: NotesCopy;
  workshop: WorkshopCopy;
}

/** A floor of the building of the home page. */
export interface FloorCopy {
  name: string;
  kind: string;
  say: TextRun[];
}

export interface HomeHeroCopy {
  title: string;
  /** The tagline under the title. */
  eyebrow: string;
  /** The paragraphs under the title, one sentence each. */
  lede: TextRun[][];
  emailLabel: string;
  linkedInLabel: string;
  /** The alt text of the billboard on the roof. */
  billboardAlt: string;
  /** Rooftop, the roof. */
  roof: FloorCopy;
  /** RB Compound, the floors. */
  floor: FloorCopy;
  /** The reader's repository, the ground. */
  ground: FloorCopy;
}

/** The two doors: Rooftop, not out yet, and RB Compound. */
export interface ProductsCopy {
  title: string;
  eyebrow: string;
  rooftop: {
    where: string;
    name: string;
    soon: string;
    say: string;
    /** The alt texts of its two screenshots, in their order. */
    shotAlts: [string, string];
    waitingListLabel: string;
    /** The subject of the email the waiting list link opens. */
    waitingListSubject: string;
  };
  rbCompound: { where: string; name: string; say: string; actionLabel: string };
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

/** The hero of the page of RB Compound: the product, its two ways in, its license, and the documents its agents write. */
export interface ProductHeroCopy {
  kicker: string;
  title: string;
  lede: string;
  /** The primary action, to the code on GitHub. */
  codeLabel: string;
  /** The secondary action, down to the agents. */
  agentsLabel: string;
  /** The line under the actions. */
  license: string;
  cascadeLabel: string;
  /** The epic, the stories, the brainstorm, the design and the docs, in that order; each agent's name is the one of its step. */
  documents: [string, string, string, string, string];
  /** What the code block of the cascade says, beside its agent. */
  codeCommand: string;
  /** The reader's approval, between the design and the code. */
  gate: { label: string; say: string };
}

/** The page of RB Compound. */
export interface RbCompoundCopy {
  head: { title: string; description: string };
  hero: ProductHeroCopy;
  /** The agents of RB Compound, one step each. */
  agents: FlowCopy;
  /** The open questions that close every step. */
  openQuestions: QuestionsCopy;
  /** boss, running the six agents in one command, and its three ways to run them. */
  boss: BossCopy;
  /** pmf, boss at full speed: the red band. */
  pmf: PmfCopy;
  principles: PrinciplesCopy;
  cta: CtaCopy;
}

/** The texts of one FlowDiagram, plain strings, named as its props. */
export interface FlowCopy {
  eyebrow: string;
  title: string;
  /** Paragraph under the title; absent, none. */
  intro?: string;
  steps: FlowStep[];
  /** The agent running every step, framing the row; absent, no frame. */
  conductor?: string;
  /** A run of the steps on a real case; absent, none. */
  example?: FlowExample & { title: string };
  caveat: string;
  /** A line under the caveat ending on a link, opened in a new tab; absent, none. */
  caveatLink?: FlowLink;
  /** A word about the whole row, on a tilted callout; absent, none. */
  say?: TextRun[];
  /** The alt text of the mascot that takes the disk of tddman; absent, the disk stays. */
  mascotAlt?: string;
}

/** The section of boss: the steps it runs, its three ways to run them, the example and the offer. */
export interface BossCopy {
  eyebrow: string;
  title: string;
  intro: string;
  conductor: string;
  say: string;
  steps: FlowStep[];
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

/** The texts of the QuestionsList, plain strings, named as its props. */
export interface QuestionsCopy {
  eyebrow: string;
  title: string;
  intro: string;
  /** The line that leads into the two examples. */
  between: string;
  labels: QuestionLabels;
  entries: QuestionEntry[];
  legend: string;
  /** The questions that hold the pipeline: RLOQ. */
  stop: QuestionsStop;
}

export interface PrinciplesCopy {
  eyebrow: string;
  title: string;
  principles: Principle[];
}

export interface NotesCopy {
  eyebrow: string;
  title: string;
  allLinkLabel: string;
}

export interface CtaCopy {
  title: string;
  subtitle: string;
  footnote: string;
}

const en: PageCopy = {
  localeName: 'English',
  tagline: 'Robusta Build · building software with AI agents',
  header: {
    contactLabel: 'contact me',
    nav: {
      rooftop: 'Rooftop',
      rbCompound: 'RB Compound',
      masala: 'Masala Parser',
      articles: 'articles',
    },
  },
  footer: { copyright: '© Robusta Build · Nicolas Zozol, Toulouse' },
  head: {
    title: 'Robusta Build',
    description:
      'Articles by Nicolas Zozol on software: the web, JavaScript, TypeScript, blockchain and privacy.',
  },
  article: {
    navLabel: 'Keep reading',
    categoryPrefix: 'Filed under ',
    versionsPrefix: 'Also in: ',
    relatedTitle: 'Related articles',
    updatedPrefix: 'Updated on',
  },
  breadcrumb: { navLabel: 'Breadcrumb' },
  listing: {
    blogTitle: 'articles',
    head: {
      blogHome: {
        title: 'Articles by Nicolas Zozol, Robusta Build',
        description:
          'Every article by Nicolas Zozol on software, newest first: the web, JavaScript, TypeScript, blockchain and privacy.',
      },
      category: {
        title: '{category}: articles by Nicolas Zozol',
        description:
          'The articles by Nicolas Zozol filed under {category}, newest first.',
      },
      pageSuffix: ' (page {page})',
    },
    pagination: {
      navLabel: 'Pages of articles',
      newerLabel: 'newer articles',
      olderLabel: 'older articles',
    },
    footer: { title: 'articles', blogHomeLabel: 'all articles' },
  },
  landing: {
    head: {
      title: 'Robusta Build: Nicolas Zozol, building software with AI agents',
      description:
        'Nicolas Zozol makes RB Compound, six agents for Claude Code, and Rooftop, the view from above that lets you steer them. Also Masala Parser, a library of parser combinators, and AI workshops for teams.',
    },
    hero: {
      title: 'Invest in your code for the long term',
      eyebrow: '// Stop gambling in a one-shot-app',
      lede: [
        [
          'Every feature leaves its story and its decisions in your repository, at the right place.',
        ],
        ['The better you hold, the better your agents get.'],
        ['That is compound interest.'],
      ],
      emailLabel: 'write me an email',
      linkedInLabel: 'see my LinkedIn profile',
      billboardAlt:
        'Niktux, the Robusta Build penguin, in a suit and glasses, arms crossed in front of a board of figures and a gold arrow that climbs',
      roof: {
        name: 'Rooftop',
        kind: 'a desktop app',
        say: [
          'step out of the terminal. see the whole construction, and decide its architecture.',
        ],
      },
      floor: {
        name: 'RB Compound',
        kind: 'agent suite for Claude Code',
        say: [
          'six agents write the code and the documents. manage them closely, or hand the run to ',
          { strong: 'boss' },
          '.',
        ],
      },
      ground: {
        name: 'your repository',
        kind: 'your wealth',
        say: [
          'SOLID code and well-organized Markdown files, compounding features and quality.',
        ],
      },
    },
    products: {
      title: 'steer from the roof. build at the terminal.',
      eyebrow: '// two tools',
      rooftop: {
        where: 'from the roof · when you decide',
        name: 'Rooftop',
        soon: 'coming soon',
        say: 'a desktop app that reads the Markdown of your repository and shows the whole plan: modules, epics, batches, stories, and the open questions that wait for you.',
        shotAlts: [
          'a screenshot of Rooftop: the batches of a module laid on the mat, the first one with its open questions',
          'a screenshot of Rooftop: the stories of the first batch, with the step each one has reached',
        ],
        waitingListLabel: 'join the waiting list',
        waitingListSubject: 'Rooftop waiting list',
      },
      rbCompound: {
        where: 'at the terminal · when you build',
        name: 'RB Compound',
        say: 'six agents for Claude Code. each one does one job and leaves a written file. when a choice stays open, it writes the question down, with the answer it proposes.',
        actionLabel: 'meet the six agents',
      },
    },
    masala: {
      title: 'Masala Parser: small parsers, combined.',
      eyebrow: '// open source since 2016',
      lede: 'Masala Parser is a JavaScript library of parser combinators: you write small parsers, each one reads one thing, and you combine them into the parser you need. it replaces the regexp nobody dares to touch, and it can carry a whole language.',
      ticks: [
        'zero dependency',
        'runs in the browser and in Node',
        'a TypeScript API',
        'more than 500 unit tests, on 100% of the lines',
      ],
      captions: [
        'small parsers, one after the other:',
        'text in, your data out:',
      ],
      resultLabel: 'returns',
      wordsLead: 'a handful of words to learn:',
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
      eyebrow: '// latest articles',
      title: 'what I write.',
      allLinkLabel: 'all articles →',
    },
    workshop: {
      title: 'AI workshops, by the day.',
      eyebrow: '// let’s talk about your team',
      lede: 'need a custom workshop on using AI to build software? tell me how your team works today: I shape the days around it, and I come to you.',
      facts: [
        { strong: 'starting at €2,000', say: 'per day' },
        { strong: 'anywhere in EMEA', say: 'Europe, the Middle East, Africa' },
      ],
      linkedInLabel: 'see my LinkedIn profile',
      fine: 'no form, no newsletter: I read and answer every message myself.',
      mascotAlt:
        'Nicolas drawn as Niktux, a penguin in a Robusta Build hoodie: 25 years of coding, sees the big picture, flexible frontend, solid foundations',
    },
  },
  rbCompound: {
    head: {
      title: 'RB Compound: build software with AI agents, documents first',
      description:
        'RB Compound is the workflow Nicolas Zozol uses to build software with AI agents: a story, a design you approve, then test-first code. Free for noncommercial use, boss included.',
    },
    hero: {
      kicker: 'RB Compound · agents for Claude Code',
      title: 'RB Compound: Enterprise grade agents suite',
      lede: 'six agents for Claude Code that write before they code: each feature gets a story and a design, you approve the design, and only then do the agents write the code, tests first. every step leaves a Markdown file in your repository.',
      codeLabel: 'see the code on GitHub',
      agentsLabel: 'meet the six agents',
      license:
        'license PolyForm Noncommercial 1.0.0: free for noncommercial use.',
      cascadeLabel: 'the documents, in the order they are written',
      documents: [
        'the epic',
        'the stories',
        'the brainstorm',
        'the design',
        'the right docs',
      ],
      codeCommand: 'write the code',
      gate: { label: 'you approve', say: 'and only then, the code:' },
    },
    agents: {
      eyebrow: '// RB Compound, the agents',
      title: 'six agents, from the epic to the docs.',
      intro:
        'RB Compound is a suite of agents for Claude Code. each one does one job and leaves a written file behind: the next agent starts from that file, and so do you.',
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
          side: true,
          exchange: 'open questions',
        },
        {
          n: 4,
          label: 'designman',
          sub: 'sees how to deal with existing code',
          handoff: 'design file',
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
          out: 'the docs stay in sync with the new code: the source of the next stories.',
        },
      ],
      say: [
        'every step is ',
        {
          mark: 'optional',
        },
        '.',
      ],
      mascotAlt: '5: Niktux at his laptop, headphones on, writing the code',
      example: {
        title: 'for example, an epic that compares todo-list algorithms:',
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
        'license PolyForm Noncommercial 1.0.0: free for noncommercial use.',
      caveatLink: {
        lead: 'open code:',
        label: 'github.com/robusta-build/rb-compound',
        href: 'https://github.com/robusta-build/rb-compound',
      },
    },
    openQuestions: {
      eyebrow: '// open questions',
      title: 'each step asks questions and proposes thoughtful solutions.',
      intro:
        'an agent never decides in silence. when the epic, a story, a brainstorm or a design leaves a choice open, its agent writes an open question at the end of the file: the question, the one answer it proposes, and why. the answer is one line: yours, or the one boss gives when the proposition settles the question. the next agent starts from it. one step after the other, the project gets sharper.',
      between:
        'a question can close any document, at any step. two examples, as they are written in the file:',
      labels: {
        proposition: 'Proposition:',
        rationale: 'Rationale:',
        resolution: 'Resolution:',
      },
      entries: [
        {
          key: 'OQ-BENCH-2',
          question: 'how many items does the benchmark measure?',
          proposition: '1,000, 10,000 and 100,000 items.',
          rationale:
            'three orders of magnitude show where an algorithm stops scaling, and a run stays under a minute.',
          resolution: 'lgtm',
        },
        {
          key: 'OQ-BENCH-3',
          question: 'which algorithms go into the first comparison?',
          proposition: 'an array, a linked list and a balanced tree.',
          rationale:
            'they cover the three costs of an insertion: shifting, linking, rebalancing.',
          resolution:
            'keep the array and the list, add a skip list instead of the tree.',
        },
      ],
      legend:
        'lgtm, “looks good to me”: the proposition is taken as it is. any other answer is yours, in your own words.',
      stop: {
        sign: 'RLOQ',
        name: 'ReLevant Open Question.',
        say: [
          'a question marked RLOQ is ',
          {
            strong: 'blocking',
          },
          ': boss does not answer it. it stops there, and the pipeline waits for your line.',
        ],
      },
    },
    boss: {
      eyebrow: '// RB Compound, the conductor',
      title: 'boss: one command, the whole pipeline.',
      intro:
        'boss runs the six agents in your place, one after the other, story after story. it answers the open questions their propositions settle, signs each answer, and leaves you the ones that need you. it stops where you tell it to, and logs every decision in one file.',
      conductor: 'boss',
      say: 'one pipeline, three ways to run it.',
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
          name: 'all the way.',
          say: [
            'with ',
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
          name: 'up to your stop.',
          say: ['boss stops where you plant the flag.'],
          reach: 4,
          stop: 'flag',
          label: 'steps 1 to 4 run, then the stop you planted',
        },
        {
          name: 'until the first RLOQ.',
          say: ['boss stops at the blocking question.'],
          reach: 3,
          stop: 'question',
          sign: 'RLOQ',
          label: 'steps 1 to 3 run, then boss stops on the first RLOQ',
        },
      ],
      example: {
        lead: 'the same epic, with boss:',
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
        'boss ships with RB Compound: one version, license PolyForm Noncommercial 1.0.0, free for noncommercial use.',
      actionLabel: 'see the code on GitHub',
    },
    pmf: {
      pre: 'tired of',
      title: 'Agile stuff?',
      go: 'go pmf.',
      eyebrow: '// pmf: programming, motherfucker',
      lede: [
        'join the PMF Manifesto; forget the PRs, the meetings, the docs. push to the ',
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
        lead: 'find the original PMF Manifesto:',
        label: 'programming-motherfucker.com →',
        href: 'https://programming-motherfucker.com/',
      },
    },
    principles: {
      eyebrow: '// the rules of the workflow',
      title: 'rules, written down.',
      principles: [
        {
          k: 'documentation before code.',
          v: 'the story and the design are written before the first line of code.',
        },
        {
          k: 'one story per feature.',
          v: 'it carries its acceptance criteria, which the design and the tests follow.',
        },
        {
          k: 'contracts before code.',
          v: 'the design states the types and interfaces, and is approved before any implementation.',
        },
        {
          k: 'one glossary.',
          v: 'every document uses the same terms, those of the project’s glossary.',
        },
      ],
    },
    cta: {
      title: 'let’s talk about your team.',
      subtitle:
        'Tell me how your team builds software with agents today. I will tell you whether RB Compound fits.',
      footnote:
        'No form, no newsletter: I read and answer every message myself.',
    },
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
    contactLabel: 'me contacter',
    nav: {
      rooftop: 'Rooftop',
      rbCompound: 'RB Compound',
      masala: 'Masala Parser',
      articles: 'articles',
    },
  },
  footer: { copyright: '© Robusta Build · Nicolas Zozol, Toulouse' },
  head: {
    title: 'Robusta Build',
    description:
      'Articles de Nicolas Zozol sur le logiciel : le web, JavaScript, TypeScript, la blockchain et la vie privée.',
  },
  article: {
    navLabel: 'Pour continuer la lecture',
    categoryPrefix: 'Classé dans ',
    versionsPrefix: 'Autres langues : ',
    relatedTitle: 'Articles liés',
    updatedPrefix: 'Mis à jour le',
  },
  breadcrumb: { navLabel: "Fil d'Ariane" },
  listing: {
    blogTitle: 'articles',
    head: {
      blogHome: {
        title: 'Articles de Nicolas Zozol, Robusta Build',
        description:
          'Tous les articles de Nicolas Zozol sur le logiciel, du plus récent au plus ancien : le web, JavaScript, TypeScript, la blockchain et la vie privée.',
      },
      category: {
        title: '{category} : articles de Nicolas Zozol',
        description:
          'Les articles de Nicolas Zozol classés dans {category}, du plus récent au plus ancien.',
      },
      pageSuffix: ' (page {page})',
    },
    pagination: {
      navLabel: 'Pages des articles',
      newerLabel: 'articles plus récents',
      olderLabel: 'articles plus anciens',
    },
    footer: { title: 'articles', blogHomeLabel: 'tous les articles' },
  },
  landing: {
    head: {
      title:
        'Robusta Build : Nicolas Zozol, construire du logiciel avec des agents IA',
      description:
        'Nicolas Zozol fait RB Compound, six agents pour Claude Code, et Rooftop, la vue d’en haut pour les piloter. Et aussi Masala Parser, une bibliothèque de parser combinators, et des workshops IA pour les équipes.',
    },
    hero: {
      title: 'Investissez dans votre code sur le long terme',
      eyebrow: '// Arrêtez de jouer votre code sur une app one-shot',
      lede: [
        [
          'Chaque feature laisse sa story et ses décisions dans votre dépôt, au bon endroit.',
        ],
        ['Mieux vous tenez, meilleurs deviennent vos agents.'],
        ['Ce sont les intérêts composés.'],
      ],
      emailLabel: 'm’écrire un e-mail',
      linkedInLabel: 'voir mon profil LinkedIn',
      billboardAlt:
        'Niktux, le pingouin de Robusta Build, en costume et lunettes, bras croisés devant un tableau de chiffres et une flèche dorée qui monte',
      roof: {
        name: 'Rooftop',
        kind: 'une app de bureau',
        say: [
          'sortez du terminal. voyez tout le chantier, et décidez de son architecture.',
        ],
      },
      floor: {
        name: 'RB Compound',
        kind: 'suite d’agents pour Claude Code',
        say: [
          'six agents écrivent le code et les documents. pilotez-les de près, ou confiez la course à ',
          { strong: 'boss' },
          '.',
        ],
      },
      ground: {
        name: 'votre dépôt',
        kind: 'votre patrimoine',
        say: [
          'du code SOLID et des fichiers Markdown bien rangés : les features et la qualité se composent.',
        ],
      },
    },
    products: {
      title: 'pilotez depuis le toit. construisez au terminal.',
      eyebrow: '// deux outils',
      rooftop: {
        where: 'depuis le toit · quand vous décidez',
        name: 'Rooftop',
        soon: 'bientôt',
        say: 'une app de bureau qui lit le Markdown de votre dépôt et montre tout le plan : modules, epics, lots, stories, et les questions ouvertes qui vous attendent.',
        shotAlts: [
          'une capture de Rooftop : les lots d’un module posés sur le tapis, le premier avec ses questions ouvertes',
          'une capture de Rooftop : les stories du premier lot, avec l’étape où chacune en est',
        ],
        waitingListLabel: 'rejoindre la liste d’attente',
        waitingListSubject: 'Liste d’attente Rooftop',
      },
      rbCompound: {
        where: 'au terminal · quand vous construisez',
        name: 'RB Compound',
        say: 'six agents pour Claude Code. chacun fait un seul travail et laisse un fichier écrit. quand un choix reste ouvert, il écrit la question, avec la réponse qu’il propose.',
        actionLabel: 'découvrir les six agents',
      },
    },
    masala: {
      title: 'Masala Parser : de petits parsers, combinés.',
      eyebrow: '// open source depuis 2016',
      lede: 'Masala Parser est une bibliothèque JavaScript de parser combinators : vous écrivez de petits parsers, chacun lit une seule chose, et vous les combinez pour obtenir le parser qu’il vous faut. elle remplace la regexp que personne n’ose toucher, et elle peut porter un langage entier.',
      ticks: [
        'zéro dépendance',
        'tourne dans le navigateur et dans Node',
        'une API TypeScript',
        'plus de 500 tests unitaires, sur 100 % des lignes',
      ],
      captions: [
        'de petits parsers, l’un après l’autre :',
        'du texte en entrée, vos données en sortie :',
      ],
      resultLabel: 'renvoie',
      wordsLead: 'une poignée de mots à apprendre :',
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
      eyebrow: '// derniers articles',
      title: 'ce que j’écris.',
      allLinkLabel: 'tous les articles →',
    },
    workshop: {
      title: 'des workshops IA, à la journée.',
      eyebrow: '// parlons de votre équipe',
      lede: 'besoin d’un workshop sur mesure pour construire du logiciel avec l’IA ? dites-moi comment votre équipe travaille aujourd’hui : je construis les journées autour, et je viens chez vous.',
      facts: [
        { strong: 'à partir de 2 000 €', say: 'la journée' },
        { strong: 'partout en EMEA', say: 'Europe, Moyen-Orient, Afrique' },
      ],
      linkedInLabel: 'voir mon profil LinkedIn',
      fine: 'pas de formulaire ni de newsletter : je lis et je réponds moi-même à chaque message.',
      mascotAlt:
        'Nicolas dessiné en Niktux, un manchot en sweat Robusta Build : 25 ans de code, la vue d’ensemble, un frontend souple, des fondations solides',
    },
  },
  rbCompound: {
    head: {
      title:
        'RB Compound : construire du logiciel avec des agents IA, la documentation d’abord',
      description:
        'RB Compound est le workflow de Nicolas Zozol pour construire du logiciel avec des agents IA : une story, un design que vous approuvez, puis du code écrit test-first. Gratuit pour un usage non commercial, boss compris.',
    },
    hero: {
      kicker: 'RB Compound · des agents pour Claude Code',
      title: 'RB Compound : une suite d’agents de niveau entreprise',
      lede: 'six agents pour Claude Code qui écrivent avant de coder : chaque feature a sa story et son design, vous approuvez le design, et seulement ensuite les agents écrivent le code, tests d’abord. chaque étape laisse un fichier Markdown dans votre dépôt.',
      codeLabel: 'voir le code sur GitHub',
      agentsLabel: 'découvrir les six agents',
      license:
        'licence PolyForm Noncommercial 1.0.0 : gratuit pour un usage non commercial.',
      cascadeLabel: 'les documents, dans l’ordre où ils sont écrits',
      documents: [
        'l’epic',
        'les stories',
        'le brainstorm',
        'le design',
        'la bonne doc',
      ],
      codeCommand: 'écrire le code',
      gate: { label: 'vous approuvez', say: 'et seulement ensuite, le code :' },
    },
    agents: {
      eyebrow: '// RB Compound, les agents',
      title: 'six agents, de l’epic à la documentation.',
      intro:
        'RB Compound est une suite d’agents pour Claude Code. chacun fait un seul travail et laisse un fichier écrit derrière lui : l’agent suivant part de ce fichier, et vous aussi.',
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
          side: true,
          exchange: 'open questions',
        },
        {
          n: 4,
          label: 'designman',
          sub: 'voit comment traiter le code existant',
          handoff: 'fichier de design',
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
          out: 'la doc reste synchronisée avec le nouveau code : la source des prochaines stories.',
        },
      ],
      say: [
        'chaque étape est ',
        {
          mark: 'optionnelle',
        },
        '.',
      ],
      mascotAlt:
        '5 : Niktux à son portable, casque sur la tête, en train d’écrire le code',
      example: {
        title:
          'par exemple, une epic qui compare des algorithmes de todo-list :',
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
        'licence PolyForm Noncommercial 1.0.0 : gratuit pour un usage non commercial.',
      caveatLink: {
        lead: 'code consultable :',
        label: 'github.com/robusta-build/rb-compound',
        href: 'https://github.com/robusta-build/rb-compound',
      },
    },
    openQuestions: {
      eyebrow: '// open questions',
      title:
        'chaque étape pose des questions et propose des solutions réfléchies.',
      intro:
        'un agent ne décide jamais en silence. quand l’epic, une story, un brainstorm ou un design laisse un choix ouvert, son agent écrit une open question à la fin du fichier : la question, la seule réponse qu’il propose, et pourquoi. la réponse tient en une ligne : la vôtre, ou celle que donne boss quand la proposition tranche la question. l’agent suivant part de là. étape après étape, le projet se précise.',
      between:
        'une question peut clore n’importe quel document, à n’importe quelle étape. deux exemples, tels qu’ils sont écrits dans le fichier :',
      labels: {
        proposition: 'Proposition:',
        rationale: 'Rationale:',
        resolution: 'Resolution:',
      },
      entries: [
        {
          key: 'OQ-BENCH-2',
          question: 'combien d’éléments le benchmark mesure-t-il ?',
          proposition: '1 000, 10 000 et 100 000 éléments.',
          rationale:
            'trois ordres de grandeur montrent où un algorithme cesse de tenir la charge, et une exécution reste sous la minute.',
          resolution: 'lgtm',
        },
        {
          key: 'OQ-BENCH-3',
          question: 'quels algorithmes entrent dans la première comparaison ?',
          proposition: 'un tableau, une liste chaînée et un arbre équilibré.',
          rationale:
            'ils couvrent les trois coûts d’une insertion : décaler, chaîner, rééquilibrer.',
          resolution:
            'garder le tableau et la liste, remplacer l’arbre par une skip list.',
        },
      ],
      legend:
        'lgtm, « looks good to me » : la proposition est prise telle quelle. toute autre réponse est la vôtre, avec vos mots.',
      stop: {
        sign: 'RLOQ',
        name: 'ReLevant Open Question.',
        say: [
          'une question marquée RLOQ est ',
          {
            strong: 'bloquante',
          },
          ' : boss n’y répond pas. il s’arrête là, et le pipeline attend votre ligne.',
        ],
      },
    },
    boss: {
      eyebrow: '// RB Compound, le chef d’orchestre',
      title: 'boss : une commande, tout le pipeline.',
      intro:
        'boss lance les six agents à votre place, l’un après l’autre, story après story. il répond aux open questions que leurs propositions tranchent, signe chaque réponse, et vous laisse celles qui ont besoin de vous. il s’arrête là où vous le lui dites, et note chaque décision dans un seul fichier.',
      conductor: 'boss',
      say: 'un pipeline, trois façons de le lancer.',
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
          name: 'jusqu’au bout.',
          say: [
            'avec ',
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
          name: 'jusqu’à votre arrêt.',
          say: ['boss s’arrête là où vous plantez le drapeau.'],
          reach: 4,
          stop: 'flag',
          label: 'les étapes 1 à 4 tournent, puis l’arrêt que vous avez planté',
        },
        {
          name: 'jusqu’à la première RLOQ.',
          say: ['boss s’arrête à la question bloquante.'],
          reach: 3,
          stop: 'question',
          sign: 'RLOQ',
          label:
            'les étapes 1 à 3 tournent, puis boss s’arrête sur la première RLOQ',
        },
      ],
      example: {
        lead: 'la même epic, avec boss :',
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
        'boss est livré avec RB Compound : une seule version, licence PolyForm Noncommercial 1.0.0, gratuit pour un usage non commercial.',
      actionLabel: 'voir le code sur GitHub',
    },
    pmf: {
      pre: 'marre des',
      title: 'trucs Agile ?',
      go: 'passez en pmf.',
      eyebrow: '// pmf : programming, motherfucker',
      lede: [
        'rejoignez le PMF Manifesto ; oubliez les PR, les réunions, la doc. poussez sur la branche ',
        {
          code: 'main',
        },
        ', toujours avec du ',
        {
          strong: 'code de qualité',
        },
        ' !',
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
        lead: 'le PMF Manifesto original :',
        label: 'programming-motherfucker.com →',
        href: 'https://programming-motherfucker.com/',
      },
    },
    principles: {
      eyebrow: '// les règles du workflow',
      title: 'des règles, écrites noir sur blanc.',
      principles: [
        {
          k: 'la documentation avant le code.',
          v: 'la story et le design sont écrits avant la première ligne de code.',
        },
        {
          k: 'une story par feature.',
          v: 'elle porte ses critères d’acceptation, que le design et les tests suivent.',
        },
        {
          k: 'des contrats avant le code.',
          v: 'le design fixe les types et les interfaces, et il est approuvé avant toute implémentation.',
        },
        {
          k: 'un seul glossaire.',
          v: 'chaque document emploie les mêmes termes, ceux du glossaire du projet.',
        },
      ],
    },
    cta: {
      title: 'parlons de votre équipe.',
      subtitle:
        'Dites-moi comment votre équipe construit du logiciel avec des agents aujourd’hui. Je vous dis si RB Compound lui convient.',
      footnote:
        'Pas de formulaire ni de newsletter : je lis et je réponds moi-même.',
    },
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
    contactLabel: 'contactarme',
    nav: {
      rooftop: 'Rooftop',
      rbCompound: 'RB Compound',
      masala: 'Masala Parser',
      articles: 'artículos',
    },
  },
  footer: { copyright: '© Robusta Build · Nicolas Zozol, Toulouse' },
  head: {
    title: 'Robusta Build',
    description:
      'Artículos de Nicolas Zozol sobre software: la web, JavaScript, TypeScript, blockchain y privacidad.',
  },
  article: {
    navLabel: 'Seguir leyendo',
    categoryPrefix: 'Archivado en ',
    versionsPrefix: 'Otros idiomas: ',
    relatedTitle: 'Artículos relacionados',
    updatedPrefix: 'Actualizado el',
  },
  breadcrumb: { navLabel: 'Ruta de navegación' },
  listing: {
    blogTitle: 'artículos',
    head: {
      blogHome: {
        title: 'Artículos de Nicolas Zozol, Robusta Build',
        description:
          'Todos los artículos de Nicolas Zozol sobre software, del más reciente al más antiguo: la web, JavaScript, TypeScript, blockchain y privacidad.',
      },
      category: {
        title: '{category}: artículos de Nicolas Zozol',
        description:
          'Los artículos de Nicolas Zozol archivados en {category}, del más reciente al más antiguo.',
      },
      pageSuffix: ' (página {page})',
    },
    pagination: {
      navLabel: 'Páginas de artículos',
      newerLabel: 'artículos más recientes',
      olderLabel: 'artículos más antiguos',
    },
    footer: { title: 'artículos', blogHomeLabel: 'todos los artículos' },
  },
  landing: {
    head: {
      title:
        'Robusta Build: Nicolas Zozol, construir software con agentes de IA',
      description:
        'Nicolas Zozol hace RB Compound, seis agentes para Claude Code, y Rooftop, la vista desde arriba para dirigirlos. Y también Masala Parser, una biblioteca de parser combinators, y talleres de IA para equipos.',
    },
    hero: {
      title: 'Invierte en tu código a largo plazo',
      eyebrow: '// Deja de apostar tu código a una app de un solo uso',
      lede: [
        [
          'Cada feature deja su story y sus decisiones en tu repositorio, en el lugar correcto.',
        ],
        ['Cuanto mejor aguantas, mejores se vuelven tus agentes.'],
        ['Es el interés compuesto.'],
      ],
      emailLabel: 'escribirme un e-mail',
      linkedInLabel: 'ver mi perfil de LinkedIn',
      billboardAlt:
        'Niktux, el pingüino de Robusta Build, con traje y gafas, de brazos cruzados ante un tablero de cifras y una flecha dorada que sube',
      roof: {
        name: 'Rooftop',
        kind: 'una app de escritorio',
        say: [
          'sal de la terminal. ve toda la obra y decide su arquitectura.',
        ],
      },
      floor: {
        name: 'RB Compound',
        kind: 'suite de agentes para Claude Code',
        say: [
          'seis agentes escriben el código y los documentos. dirígelos de cerca, o deja la ejecución a ',
          { strong: 'boss' },
          '.',
        ],
      },
      ground: {
        name: 'tu repositorio',
        kind: 'tu patrimonio',
        say: [
          'código SOLID y archivos Markdown bien ordenados: las features y la calidad se acumulan.',
        ],
      },
    },
    products: {
      title: 'dirige desde el tejado. construye en la terminal.',
      eyebrow: '// dos herramientas',
      rooftop: {
        where: 'desde el tejado · cuando decides',
        name: 'Rooftop',
        soon: 'muy pronto',
        say: 'una app de escritorio que lee el Markdown de tu repositorio y muestra todo el plano: módulos, epics, lotes, stories, y las preguntas abiertas que te esperan.',
        shotAlts: [
          'una captura de Rooftop: los lotes de un módulo sobre la alfombra, el primero con sus preguntas abiertas',
          'una captura de Rooftop: las stories del primer lote, con la etapa a la que ha llegado cada una',
        ],
        waitingListLabel: 'unirme a la lista de espera',
        waitingListSubject: 'Lista de espera de Rooftop',
      },
      rbCompound: {
        where: 'en la terminal · cuando construyes',
        name: 'RB Compound',
        say: 'seis agentes para Claude Code. cada uno hace un solo trabajo y deja un archivo escrito. cuando una decisión queda abierta, escribe la pregunta, con la respuesta que propone.',
        actionLabel: 'conocer los seis agentes',
      },
    },
    masala: {
      title: 'Masala Parser: pequeños parsers, combinados.',
      eyebrow: '// open source desde 2016',
      lede: 'Masala Parser es una biblioteca JavaScript de parser combinators: escribes pequeños parsers, cada uno lee una sola cosa, y los combinas en el parser que necesitas. sustituye a la regexp que nadie se atreve a tocar, y puede llevar un lenguaje entero.',
      ticks: [
        'cero dependencias',
        'funciona en el navegador y en Node',
        'una API TypeScript',
        'más de 500 tests unitarios, sobre el 100 % de las líneas',
      ],
      captions: [
        'pequeños parsers, uno tras otro:',
        'texto de entrada, tus datos de salida:',
      ],
      resultLabel: 'devuelve',
      wordsLead: 'un puñado de palabras que aprender:',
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
      eyebrow: '// últimos artículos',
      title: 'lo que escribo.',
      allLinkLabel: 'todos los artículos →',
    },
    workshop: {
      title: 'talleres de IA, por días.',
      eyebrow: '// hablemos de tu equipo',
      lede: '¿necesitas un taller a medida para construir software con IA? cuéntame cómo trabaja tu equipo hoy: organizo los días a partir de eso, y voy a verte.',
      facts: [
        { strong: 'desde 2.000 €', say: 'por día' },
        { strong: 'en toda EMEA', say: 'Europa, Oriente Medio, África' },
      ],
      linkedInLabel: 'ver mi perfil de LinkedIn',
      fine: 'sin formulario ni newsletter: leo y respondo yo mismo cada mensaje.',
      mascotAlt:
        'Nicolas dibujado como Niktux, un pingüino con sudadera de Robusta Build: 25 años programando, visión de conjunto, frontend flexible, bases sólidas',
    },
  },
  rbCompound: {
    head: {
      title:
        'RB Compound: construir software con agentes de IA, primero la documentación',
      description:
        'RB Compound es el workflow de Nicolas Zozol para construir software con agentes de IA: una story, un design que tú apruebas y luego código escrito test-first. Gratis para uso no comercial, boss incluido.',
    },
    hero: {
      kicker: 'RB Compound · agentes para Claude Code',
      title: 'RB Compound: una suite de agentes de nivel empresarial',
      lede: 'seis agentes para Claude Code que escriben antes de programar: cada feature tiene su story y su design, tú apruebas el design, y solo entonces los agentes escriben el código, con los tests primero. cada paso deja un archivo Markdown en tu repositorio.',
      codeLabel: 'ver el código en GitHub',
      agentsLabel: 'conocer los seis agentes',
      license:
        'licencia PolyForm Noncommercial 1.0.0: gratis para uso no comercial.',
      cascadeLabel: 'los documentos, en el orden en que se escriben',
      documents: [
        'la epic',
        'las stories',
        'el brainstorm',
        'el design',
        'la documentación adecuada',
      ],
      codeCommand: 'escribir el código',
      gate: { label: 'tú apruebas', say: 'y solo entonces, el código:' },
    },
    agents: {
      eyebrow: '// RB Compound, los agentes',
      title: 'seis agentes, del epic a la documentación.',
      intro:
        'RB Compound es un conjunto de agentes para Claude Code. cada uno hace un solo trabajo y deja un archivo escrito: el siguiente agente parte de ese archivo, y tú también.',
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
          side: true,
          exchange: 'open questions',
        },
        {
          n: 4,
          label: 'designman',
          sub: 've cómo tratar el código existente',
          handoff: 'archivo de design',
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
          out: 'la documentación sigue al día con el código nuevo: la fuente de las próximas stories.',
        },
      ],
      say: [
        'cada etapa es ',
        {
          mark: 'opcional',
        },
        '.',
      ],
      mascotAlt:
        '5: Niktux en su portátil, con los cascos puestos, escribiendo el código',
      example: {
        title:
          'por ejemplo, un epic que compara algoritmos de lista de tareas:',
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
        'licencia PolyForm Noncommercial 1.0.0: gratis para uso no comercial.',
      caveatLink: {
        lead: 'código consultable:',
        label: 'github.com/robusta-build/rb-compound',
        href: 'https://github.com/robusta-build/rb-compound',
      },
    },
    openQuestions: {
      eyebrow: '// open questions',
      title: 'cada etapa plantea preguntas y propone soluciones pensadas.',
      intro:
        'un agente nunca decide en silencio. cuando el epic, una story, un brainstorm o un design deja una elección abierta, su agente escribe una open question al final del archivo: la pregunta, la única respuesta que propone y por qué. la respuesta cabe en una línea: la tuya, o la que da boss cuando la propuesta resuelve la pregunta. el siguiente agente parte de ella. etapa tras etapa, el proyecto se precisa.',
      between:
        'una pregunta puede cerrar cualquier documento, en cualquier etapa. dos ejemplos, tal como se escriben en el archivo:',
      labels: {
        proposition: 'Proposition:',
        rationale: 'Rationale:',
        resolution: 'Resolution:',
      },
      entries: [
        {
          key: 'OQ-BENCH-2',
          question: '¿cuántos elementos mide el benchmark?',
          proposition: '1.000, 10.000 y 100.000 elementos.',
          rationale:
            'tres órdenes de magnitud muestran dónde un algoritmo deja de escalar, y una ejecución dura menos de un minuto.',
          resolution: 'lgtm',
        },
        {
          key: 'OQ-BENCH-3',
          question: '¿qué algoritmos entran en la primera comparación?',
          proposition: 'un array, una lista enlazada y un árbol equilibrado.',
          rationale:
            'cubren los tres costes de una inserción: desplazar, enlazar, reequilibrar.',
          resolution:
            'mantener el array y la lista, cambiar el árbol por una skip list.',
        },
      ],
      legend:
        'lgtm, «looks good to me»: la propuesta se acepta tal cual. cualquier otra respuesta es tuya, con tus palabras.',
      stop: {
        sign: 'RLOQ',
        name: 'ReLevant Open Question.',
        say: [
          'una pregunta marcada RLOQ es ',
          {
            strong: 'bloqueante',
          },
          ': boss no la responde. se detiene ahí, y el pipeline espera tu línea.',
        ],
      },
    },
    boss: {
      eyebrow: '// RB Compound, el director de orquesta',
      title: 'boss: un comando, todo el pipeline.',
      intro:
        'boss ejecuta los seis agentes en tu lugar, uno tras otro, story tras story. responde a las open questions que sus propuestas resuelven, firma cada respuesta y te deja las que te necesitan. se detiene donde le indicas y anota cada decisión en un solo archivo.',
      conductor: 'boss',
      say: 'un pipeline, tres formas de ejecutarlo.',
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
          name: 'hasta el final.',
          say: [
            'con ',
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
          name: 'hasta tu parada.',
          say: ['boss se detiene donde plantas la bandera.'],
          reach: 4,
          stop: 'flag',
          label: 'las etapas 1 a 4 se ejecutan, luego la parada que plantaste',
        },
        {
          name: 'hasta la primera RLOQ.',
          say: ['boss se detiene en la pregunta bloqueante.'],
          reach: 3,
          stop: 'question',
          sign: 'RLOQ',
          label:
            'las etapas 1 a 3 se ejecutan, luego boss se detiene en la primera RLOQ',
        },
      ],
      example: {
        lead: 'el mismo epic, con boss:',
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
        'boss viene con RB Compound: una sola versión, licencia PolyForm Noncommercial 1.0.0, gratis para uso no comercial.',
      actionLabel: 'ver el código en GitHub',
    },
    pmf: {
      pre: '¿harto de',
      title: 'lo Agile?',
      go: 'pásate a pmf.',
      eyebrow: '// pmf: programming, motherfucker',
      lede: [
        'únete al PMF Manifesto; olvida las PR, las reuniones, la documentación. haz push a la rama ',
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
        lead: 'el PMF Manifesto original:',
        label: 'programming-motherfucker.com →',
        href: 'https://programming-motherfucker.com/',
      },
    },
    principles: {
      eyebrow: '// las reglas del workflow',
      title: 'reglas, por escrito.',
      principles: [
        {
          k: 'la documentación antes del código.',
          v: 'la story y el design se escriben antes de la primera línea de código.',
        },
        {
          k: 'una story por feature.',
          v: 'lleva sus criterios de aceptación, que siguen el design y los tests.',
        },
        {
          k: 'contratos antes del código.',
          v: 'el design fija los tipos y las interfaces, y se aprueba antes de cualquier implementación.',
        },
        {
          k: 'un solo glosario.',
          v: 'cada documento usa los mismos términos, los del glosario del proyecto.',
        },
      ],
    },
    cta: {
      title: 'hablemos de tu equipo.',
      subtitle:
        'Cuéntame cómo construye software tu equipo con agentes hoy. Te diré si RB Compound le encaja.',
      footnote: 'Sin formulario ni newsletter: leo y respondo yo mismo.',
    },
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
    author: 'Nicolas Zozol',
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
