/** Who a request speaks for: Nicolas through the session cookie, Claude Code through the Bearer token. */
export type Credential = 'session' | 'api-token';

export interface AuthSettings {
  password: string;
  apiToken: string;
  sessionDays: number;
  /** Epoch ms; tests only. */
  now?: () => number;
}

export type AuthMode = AuthSettings | 'disabled';

declare module 'fastify' {
  interface FastifyRequest {
    credential: Credential;
  }
}
