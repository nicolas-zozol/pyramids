import { useCallback, useEffect, useMemo, useState } from 'react';
import { TaskBoard } from '../forums/index.ts';
import { reloadOnUnauthorized } from '../shell/index.ts';
import { createRedditApi, RedditApiError, type RedditApi } from './api.ts';
import { dayOf, removalError } from './logic.ts';
import { PausedSection } from './PausedSection.tsx';
import { RedditHeader } from './RedditHeader.tsx';
import { RedditRules } from './RedditRules.tsx';
import { RemovalForm } from './RemovalForm.tsx';
import type { RedditAccount, RemovalField, RemovalInput, SubredditView } from './types.ts';

const POLL_MS = 15_000;

function useReddit(api: RedditApi) {
  const [account, setAccount] = useState<RedditAccount | null>(null);
  const [subreddits, setSubreddits] = useState<SubredditView[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const load = useCallback(async () => {
    const [nextAccount, nextSubreddits] = await Promise.all([api.account(), api.subreddits()]);
    setAccount(nextAccount);
    setSubreddits(nextSubreddits);
  }, [api]);
  useEffect(() => {
    void load().catch(() => undefined);
    const timer = setInterval(() => void load().catch(() => undefined), POLL_MS);
    return () => clearInterval(timer);
  }, [load]);
  const report = useCallback(
    async (input: RemovalInput) => {
      await api.reportRemoval(input);
      await load();
      setRefreshKey((key) => key + 1);
    },
    [api, load],
  );
  return { account, subreddits, refreshKey, report };
}

/** The Reddit tab: the account header, the queue of the subreddits with the ratio gauge, « En pause » and the removal form; talks to /api only. */
export function RedditTab() {
  const api = useMemo(() => createRedditApi(reloadOnUnauthorized((input, init) => fetch(input, init))), []);
  const { account, subreddits, refreshKey, report } = useReddit(api);
  const [formOpen, setFormOpen] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<RemovalField, string>>>({});
  const [busy, setBusy] = useState(false);
  const submit = async (input: RemovalInput) => {
    setBusy(true);
    setErrors({});
    try {
      await report(input);
      setFormOpen(false);
    } catch (error) {
      const [field, text] = removalError(error instanceof RedditApiError ? error.code : 'unavailable');
      setErrors({ [field]: text });
    } finally {
      setBusy(false);
    }
  };
  return (
    <TaskBoard
      platform="reddit"
      refreshKey={refreshKey}
      header={<RedditHeader account={account} now={new Date()} />}
      renderRules={(view) => <RedditRules view={view} />}
      footer={
        <>
          <PausedSection subreddits={subreddits} onReport={() => setFormOpen(true)} />
          {formOpen ? (
            <RemovalForm
              subreddits={subreddits}
              today={dayOf(new Date())}
              errors={errors}
              busy={busy}
              onSubmit={(input) => void submit(input)}
              onCancel={() => setFormOpen(false)}
            />
          ) : null}
        </>
      }
    />
  );
}
