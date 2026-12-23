export type DiffOp = 'same' | 'removed' | 'added';

export interface TextDiff {
  retouchedPct: number;
  ops: { op: DiffOp; text: string }[];
}

export interface WordDiffer {
  /** Word by word, on the longest common subsequence; the share retouched is rounded to a whole percent. */
  compare(draft: string, published: string): TextDiff;
}

const words = (text: string): string[] => text.split(/\s+/).filter(Boolean);

/** A WordDiffer: words split on whitespace, case and punctuation kept. */
export function createWordDiffer(): WordDiffer {
  return {
    compare(draft, published) {
      const from = words(draft);
      const to = words(published);
      const ops = merge(align(from, to));
      const removed = count(ops, 'removed');
      const added = count(ops, 'added');
      const base = from.length + added;
      return {
        retouchedPct: base === 0 ? 0 : Math.round((100 * (removed + added)) / base),
        ops,
      };
    },
  };
}

function align(from: string[], to: string[]): { op: DiffOp; word: string }[] {
  const table = Array.from({ length: from.length + 1 }, () =>
    new Array<number>(to.length + 1).fill(0),
  );
  for (let i = from.length - 1; i >= 0; i--) {
    for (let j = to.length - 1; j >= 0; j--) {
      table[i][j] =
        from[i] === to[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const steps: { op: DiffOp; word: string }[] = [];
  let i = 0;
  let j = 0;
  while (i < from.length || j < to.length) {
    if (i < from.length && j < to.length && from[i] === to[j]) {
      steps.push({ op: 'same', word: from[i] });
      i++;
      j++;
    } else if (j >= to.length || (i < from.length && table[i + 1][j] >= table[i][j + 1])) {
      steps.push({ op: 'removed', word: from[i] });
      i++;
    } else {
      steps.push({ op: 'added', word: to[j] });
      j++;
    }
  }
  return steps;
}

function merge(steps: { op: DiffOp; word: string }[]): TextDiff['ops'] {
  const ops: TextDiff['ops'] = [];
  for (const { op, word } of steps) {
    const last = ops[ops.length - 1];
    if (last !== undefined && last.op === op) {
      last.text += ` ${word}`;
    } else {
      ops.push({ op, text: word });
    }
  }
  return ops;
}

function count(ops: TextDiff['ops'], op: DiffOp): number {
  return ops
    .filter((entry) => entry.op === op)
    .reduce((sum, entry) => sum + words(entry.text).length, 0);
}
