import { ActiveTask } from './ActiveTask.tsx';
import { Confirmation } from './Confirmation.tsx';
import { NewTaskForm } from './NewTaskForm.tsx';
import { SkipReasons } from './SkipReasons.tsx';
import { VISIT_SKIP_REASONS } from './logic.ts';
import { isVisitView } from './types.ts';
import { VisitCard } from './VisitCard.tsx';
import { TaskQueue } from './TaskQueue.tsx';
import { useBrowserApi, useForums } from './useForums.ts';

/** The Forums tab: the queue, the creation form, the active task and the confirmation; talks to /api only. */
export function ForumsTab() {
  const forums = useForums(useBrowserApi());
  const { view, mode, commands } = forums;
  return (
    <div className="fr-tab">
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
      />
      <p className="fr-muted">
        <kbd className="fr-kbd">⌃J</kbd> / <kbd className="fr-kbd">⌃K</kbd> tâche suivante ou précédente ·{' '}
        <kbd className="fr-kbd">⌃C</kbd> copier · <kbd className="fr-kbd">⌃P</kbd> j'ai publié puis enregistrer, ou visite faite ·{' '}
        <kbd className="fr-kbd">⌃S</kbd> passer · <kbd className="fr-kbd">⌃O</kbd> rouvrir le fil ·{' '}
        <kbd className="fr-kbd">Échap</kbd> annuler
      </p>
    </div>
  );
}
