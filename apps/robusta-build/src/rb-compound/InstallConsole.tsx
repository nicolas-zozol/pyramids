import { useEffect, useRef, useState } from 'react';
import type { InstallCopy } from '../seopyramids.config.ts';

/** How long the button shows its check after a copy. */
export const COPIED_MS = 2000;

/** Puts `commands` on `clipboard`, one per line; false when the browser has no clipboard or refuses it. */
export async function copyCommands(
  commands: string[],
  clipboard: Pick<Clipboard, 'writeText'> | undefined,
): Promise<boolean> {
  if (clipboard === undefined) {
    return false;
  }
  try {
    await clipboard.writeText(commands.join('\n'));
    return true;
  } catch {
    return false;
  }
}

interface InstallConsoleProps {
  install: InstallCopy;
}

/** The canvas board RbcInstall: the commands in a console that one click selects whole, and a copy button the prerender writes hidden. */
export function InstallConsole({ install }: InstallConsoleProps) {
  const [hydrated, setHydrated] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setHydrated(true);
    return () => clearTimeout(timer.current);
  }, []);

  async function copy() {
    if (!(await copyCommands(install.commands, navigator.clipboard))) {
      return;
    }
    clearTimeout(timer.current);
    setCopied(true);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  }

  return (
    <div className="sk-console sk-console--compact sk-console--copy rb-hero-cmd">
      <ol className="sk-console-lines" aria-label={install.label}>
        {install.commands.map((command) => (
          <li key={command} className="sk-console-line">
            <code className="sk-console-cmd">{command}</code>
          </li>
        ))}
      </ol>
      <button
        className={copied ? 'sk-console-copy is-done' : 'sk-console-copy'}
        type="button"
        aria-label={install.copyLabel}
        title={install.copyLabel}
        hidden={!hydrated}
        onClick={() => void copy()}
      >
        <span className="sk-copy" aria-hidden="true" />
        <span className="sk-check" aria-hidden="true" />
      </button>
      <span className="rb-sr" role="status">
        {copied ? install.copied : ''}
      </span>
    </div>
  );
}
