import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const STYLESHEETS = [
  '@robusta/pyramids-design-system/sketch.css',
  '@robusta/pyramids-design-system/colors_and_type.css',
];

/** The canvas's stylesheet, copied verbatim from Claude Design. */
const CANVAS_STYLESHEET = 'src/styles/rb-compound.css';

/** Every class name the site's stylesheets define: the design system's, and the canvas's copied verbatim. */
export async function designSystemClassNames(): Promise<Set<string>> {
  const require = createRequire(import.meta.url);
  const css = (
    await Promise.all([
      ...STYLESHEETS.map((sheet) => readFile(require.resolve(sheet), 'utf8')),
      readFile(CANVAS_STYLESHEET, 'utf8'),
    ])
  ).join('\n');
  return new Set(
    [...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(([, name]) => name),
  );
}
