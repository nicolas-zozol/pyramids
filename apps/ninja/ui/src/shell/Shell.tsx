import { PLATFORM_LABELS, PLATFORMS, type Platform } from './platform.ts';

export interface ShellProps {
  platform: Platform;
  today: Date;
  onSelect: (platform: Platform) => void;
}

/** Header, the three tabs, an empty content area. */
export function Shell({ platform, today, onSelect }: ShellProps) {
  return (
    <div className="ninja-shell">
      <header className="ninja-header">
        <h1 className="ninja-logo">Ninja</h1>
        <p className="ninja-date">
          {today.toLocaleDateString('fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </p>
      </header>
      <nav className="ninja-tabs" aria-label="Plateformes">
        {PLATFORMS.map((item) => (
          <a
            key={item}
            href={`/${item}`}
            className="ninja-tab"
            aria-current={item === platform ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault();
              onSelect(item);
            }}
          >
            {PLATFORM_LABELS[item]}
          </a>
        ))}
      </nav>
      <main className="ninja-content" />
    </div>
  );
}
