import type { Pool, PoolClient } from 'pg';

/** The pool, or a client inside the caller's transaction. */
export type Queryable = Pool | PoolClient;
