import type { TaskView } from '../tasks/index.ts';
import type { Clock, VisitThreads } from '../visits/index.ts';
import { isRefused } from './refusal.ts';

/** A TaskView as the API rends it: a visit carries `visit` and no `reply`, a reply task carries `origin`. */
export async function composeView(threads: VisitThreads, clock: Clock, view: TaskView): Promise<object> {
  if (view.task.type === 'visit') {
    const visit = await threads.view(view.task.id, clock.today());
    const { reply: _reply, ...rest } = view;
    return isRefused(visit) ? rest : { ...rest, visit };
  }
  return { ...view, origin: await threads.originOf(view.task.id) };
}
