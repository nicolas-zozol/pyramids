export interface Action {
  id: number;
  type: 'open-url';
  url: string;
  createdAt: string;
}

export interface ActionResult {
  actionId: number;
  body: unknown;
  createdAt: string;
}

export interface NewAction {
  type: 'open-url';
  url: string;
}

/** Storage only; createPostgresActionStore implements it on Postgres. */
export interface ActionStore {
  /** Assigns the next id and createdAt; resolves after the commit, ids follow commit order. */
  add(action: NewAction): Promise<Action>;
  /** Actions with id > after, by increasing id; [] when none. */
  listAfter(after: number): Promise<Action[]>;
  /** undefined when no action has this id. */
  addResult(actionId: number, body: unknown): Promise<ActionResult | undefined>;
  /** In deposit order; undefined when no action has this id. */
  resultsOf(actionId: number): Promise<ActionResult[] | undefined>;
}

/** The action loop above an ActionStore, in a single process. */
export interface ActionLoop {
  /** Records the action, then wakes every open wait. */
  publish(action: NewAction): Promise<Action>;
  /** listAfter when non-empty; else waits for the next publication past after; [] on timeout, abort or close(). */
  waitAfter(
    after: number,
    timeoutMs: number,
    signal: AbortSignal,
  ): Promise<Action[]>;
  addResult(actionId: number, body: unknown): Promise<ActionResult | undefined>;
  resultsOf(actionId: number): Promise<ActionResult[] | undefined>;
  /** Open waits; 0 once every client is served or gone. */
  pendingWaits(): number;
  /** Answers [] to every open wait. */
  close(): void;
}
