import type { ReactNode } from 'react';
import { ActiveTask } from './ActiveTask.tsx';
import { Confirmation } from './Confirmation.tsx';
import { NewTaskForm } from './NewTaskForm.tsx';
import { SkipReasons } from './SkipReasons.tsx';
import { VISIT_SKIP_REASONS } from './logic.ts';
import { isVisitView, type PlatformKind, type TaskView } from './types.ts';
import { VisitCard } from './VisitCard.tsx';
import { TaskQueue } from './TaskQueue.tsx';
import { useBrowserApi, useForums } from './useForums.ts';

export interface TaskBoardProps {
  platform: PlatformKind;
  /** Above the active task. */
  header?: ReactNode;
  /** Below the queue and the creation form. */
  footer?: ReactNode;
  /** The rules and verdict block of the active task, instead of the forum one. */
  renderRules?: (view: TaskView) => ReactNode;
  /** A change of this number reloads the queue. */
  refreshKey?: number;
}

/** The queue, the creation form, the active task and the confirmation of the places of one platform; talks to /api only. */
export function TaskBoard({ platform, header, footer, renderRules, refreshKey }: TaskBoardProps) {
  const forums = useForums(useBrowserApi(), platform, refreshKey);
  const { view, mode, commands } = forums;
  const reddit = platform === 'reddit';
  return (
    <div className="fr-tab">
      {header}
      {forums.message === undefined ? null : (
        <p className="fr-alert" role="alert">
          {forums.message}
        </p>
      )}
      <section className="fr-section" aria-labelledby="fr-active-title">
        <h2 id="fr-active-title" className="fr-title">
          en cours
        </h2>
        {view === undefined ? (
          <p className="fr-muted">Aucune tâche active : colle l'URL d'un fil ci-dessous.</p>
        ) : (
          <>
            {isVisitView(view) ? (
              <VisitCard
                view={view}
                waiting={forums.waiting}
                now={new Date()}
                onLaunch={commands.reopen}
                onDone={commands.publish}
                onSkip={commands.askSkip}
                onAdd={commands.threadAdd}
                onIgnore={commands.threadIgnore}
                onOpen={commands.openUrl}
                onCadence={commands.setCadence}
              />
            ) : (
              <ActiveTask
                view={view}
                waiting={forums.waiting && mode !== 'confirm'}
                copied={forums.copied}
                onCopy={commands.copy}
                onPublish={commands.publish}
                onRedraft={commands.redraft}
                onSkip={commands.askSkip}
                onReopen={commands.reopen}
                onSaveCounters={commands.saveCounters}
                rulesSlot={renderRules?.(view)}
              />
            )}
            {mode === 'skip' ? (
              <SkipReasons
                reasons={isVisitView(view) ? VISIT_SKIP_REASONS : undefined}
                onPick={commands.skip}
                onCancel={commands.back}
              />
            ) : null}
            {mode === 'confirm' && !isVisitView(view) ? (
              <Confirmation
                view={view}
                waiting={forums.waiting}
                keepExample={forums.keepExample}
                onKeepChange={forums.setKeepExample}
                onSave={commands.save}
                onBack={commands.back}
                onReplay={commands.replay}
              />
            ) : null}
          </>
        )}
      </section>
      <TaskQueue tasks={forums.tasks} sites={forums.sites} places={forums.places} activeId={view?.task.id} onPick={commands.pick} />
      <NewTaskForm
        sites={forums.sites}
        places={forums.places}
        busy={forums.busy}
        onCreate={commands.create}
        threadPlaceholder={reddit ? 'https://www.reddit.com/r/saas/comments/abc/titre' : undefined}
        placePlaceholder={reddit ? 'https://www.reddit.com/r/saas/' : undefined}
      />
      {footer}
      <p className="fr-muted">
        <kbd className="fr-kbd">⌃J</kbd> / <kbd className="fr-kbd">⌃K</kbd> tâche suivante ou précédente ·{' '}
        <kbd className="fr-kbd">⌃C</kbd> copier · <kbd className="fr-kbd">⌃P</kbd> j'ai publié puis enregistrer, ou visite faite ·{' '}
        <kbd className="fr-kbd">⌃S</kbd> passer · <kbd className="fr-kbd">⌃O</kbd> rouvrir le fil ·{' '}
        <kbd className="fr-kbd">Échap</kbd> annuler
      </p>
    </div>
  );
}

/** The Forums tab. */
export function ForumsTab() {
  return <TaskBoard platform="forum" />;
}
