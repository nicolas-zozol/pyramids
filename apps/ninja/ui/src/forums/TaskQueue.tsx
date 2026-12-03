import { placeLabel } from './logic.ts';
import type { Place, Site, Task } from './types.ts';

const placeOf = (placeId: number, places: Place[] = []): string =>
  placeLabel(places.find((place) => place.id === placeId)?.key ?? `lieu ${placeId}`);

export interface TaskQueueProps {
  tasks: Task[];
  sites: Site[];
  places?: Place[];
  activeId: number | undefined;
  onPick: (taskId: number) => void;
}

/** The open tasks, oldest first; the thread URL is shown as text, never as a link; a visit shows its place. */
export function TaskQueue({ tasks, sites, places, activeId, onPick }: TaskQueueProps) {
  const nameOf = (siteId: string) => sites.find((site) => site.id === siteId)?.name ?? siteId;
  return (
    <section className="fr-section" aria-labelledby="fr-queue-title">
      <h2 id="fr-queue-title" className="fr-title">
        À suivre <span className="fr-count">{tasks.length}</span>
      </h2>
      {tasks.length === 0 ? <p className="fr-muted">Aucune tâche ouverte.</p> : null}
      <ul className="fr-list">
        {tasks.map((task) => (
          <li key={task.id} className="fr-list-item">
            <button
              type="button"
              className="fr-row"
              aria-current={task.id === activeId ? 'true' : undefined}
              onClick={() => onPick(task.id)}
            >
              <span className="fr-row-url">
                {task.type === 'visit' ? `visiter une source · ${placeOf(task.placeId, places)}` : task.threadUrl}
              </span>
              <span className="fr-tag-text">{nameOf(task.siteId)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
