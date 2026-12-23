/**
 * Style check of the Ninja UI (BR-PYRAMID-6): under ui/src, colors, typographic and spacing values come from the design system's variables.
 *
 * Design: features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md
 * Requirements: R-NINJASKELETON-64
 */
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHECKED_PROPERTY =
  /^(color|background[a-z-]*|border[a-z-]*|font-size|font-family|line-height|letter-spacing|margin[a-z-]*|padding[a-z-]*|gap|row-gap|column-gap|border-radius|box-shadow)$/;
const NAMED_COLORS = [
  'aliceblue','antiquewhite','aqua','aquamarine','azure','beige','bisque','black','blanchedalmond','blue','blueviolet','brown','burlywood','cadetblue','chartreuse','chocolate','coral','cornflowerblue','cornsilk','crimson','cyan','darkblue','darkcyan','darkgoldenrod','darkgray','darkgreen','darkgrey','darkkhaki','darkmagenta','darkolivegreen','darkorange','darkorchid','darkred','darksalmon','darkseagreen','darkslateblue','darkslategray','darkslategrey','darkturquoise','darkviolet','deeppink','deepskyblue','dimgray','dimgrey','dodgerblue','firebrick','floralwhite','forestgreen','fuchsia','gainsboro','ghostwhite','gold','goldenrod','gray','green','greenyellow','grey','honeydew','hotpink','indianred','indigo','ivory','khaki','lavender','lavenderblush','lawngreen','lemonchiffon','lightblue','lightcoral','lightcyan','lightgoldenrodyellow','lightgray','lightgreen','lightgrey','lightpink','lightsalmon','lightseagreen','lightskyblue','lightslategray','lightslategrey','lightsteelblue','lightyellow','lime','limegreen','linen','magenta','maroon','mediumaquamarine','mediumblue','mediumorchid','mediumpurple','mediumseagreen','mediumslateblue','mediumspringgreen','mediumturquoise','mediumvioletred','midnightblue','mintcream','mistyrose','moccasin','navajowhite','navy','oldlace','olive','olivedrab','orange','orangered','orchid','palegoldenrod','palegreen','paleturquoise','palevioletred','papayawhip','peachpuff','peru','pink','plum','powderblue','purple','rebeccapurple','red','rosybrown','royalblue','saddlebrown','salmon','sandybrown','seagreen','seashell','sienna','silver','skyblue','slateblue','slategray','slategrey','snow','springgreen','steelblue','tan','teal','thistle','tomato','turquoise','violet','wheat','white','whitesmoke','yellow','yellowgreen',
];
const NAMED_COLOR = new RegExp(`(?<![\\w-])(${NAMED_COLORS.join('|')})(?![\\w-])`, 'i');
const COLOR_FUNCTION = /(?<![\w-])(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\(/i;
const HEX_COLOR = /#[0-9a-f]{3,8}\b/i;
const RAW_LENGTH = /(?<![\w.-])-?\d*\.?\d+(px|rem|em)\b/i;
const STYLE_PROP = /\bstyle\s*=/;

function withoutVariables(value) {
  let out = value;
  let previous;
  do {
    previous = out;
    out = out.replace(/var\(\s*--[\w-]+\s*(?:,([^()]*))?\)/g, (_all, fallback) => fallback ?? '');
  } while (out !== previous);
  return out;
}

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

/** The offenses of a CSS text: `[line, reason]`. */
export function checkCss(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.replace(/[^\n]/g, ' '),
  );
  const offenses = [];
  for (const match of text.matchAll(/([a-z-]+)\s*:\s*([^;{}]+)/gi)) {
    const [, property, raw] = match;
    if (!CHECKED_PROPERTY.test(property.toLowerCase())) {
      continue;
    }
    const value = withoutVariables(raw);
    const line = lineOf(text, match.index);
    if (HEX_COLOR.test(value) || COLOR_FUNCTION.test(value) || NAMED_COLOR.test(value)) {
      offenses.push([line, `${property}: color literal, use a var(--…) of the design system`]);
    } else if (RAW_LENGTH.test(value)) {
      offenses.push([line, `${property}: raw length, use a var(--…) of the design system`]);
    }
  }
  return offenses;
}

/** The offenses of a TSX text: a `style` prop. */
export function checkTsx(source) {
  const offenses = [];
  source.split('\n').forEach((line, index) => {
    if (STYLE_PROP.test(line)) {
      offenses.push([index + 1, 'style prop, use a class of ninja.css']);
    }
  });
  return offenses;
}

async function files(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      found.push(...(await files(path)));
    } else {
      found.push(path);
    }
  }
  return found;
}

/** The `path:line reason` offenses under `directory`, spec files excluded. */
export async function checkStyle(directory, base = process.cwd()) {
  const offenses = [];
  for (const path of (await files(directory)).sort()) {
    if (/\.spec\.[a-z]+$/.test(path)) {
      continue;
    }
    const check = path.endsWith('.css') ? checkCss : path.endsWith('.tsx') ? checkTsx : undefined;
    if (check === undefined) {
      continue;
    }
    for (const [line, reason] of check(await readFile(path, 'utf8'))) {
      offenses.push(`${relative(base, path)}:${line} ${reason}`);
    }
  }
  return offenses;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const appDirectory = join(dirname(fileURLToPath(import.meta.url)), '..');
  const offenses = await checkStyle(join(appDirectory, 'ui', 'src'), process.cwd());
  if (offenses.length > 0) {
    process.stderr.write(`${offenses.join('\n')}\n`);
    process.exit(1);
  }
}
