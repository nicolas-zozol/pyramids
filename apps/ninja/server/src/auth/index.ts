/**
 * Package auth — the filter of every request of the server: the session cookie of Nicolas, the Bearer token of Claude Code, the login page and the limit of wrong passwords.
 *
 * Design: features/ninja-epic/ninja-deploy/ninja-deploy.design.md
 * Requirements: R-NINJADEPLOY-81, R-NINJADEPLOY-82, R-NINJADEPLOY-83, R-NINJADEPLOY-84, R-NINJADEPLOY-85, R-NINJADEPLOY-101, R-NINJADEPLOY-102, R-NINJADEPLOY-103, R-NINJADEPLOY-104, R-NINJADEPLOY-105, R-NINJADEPLOY-106
 */
export { registerAuth } from './register.ts';
export type { AuthMode, AuthSettings, Credential } from './types.ts';
