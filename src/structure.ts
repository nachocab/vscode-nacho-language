export interface Node {
  name: string;
  level: number;
  startLine: number;
  endLine: number;
  length: number;
  parent: number;
  children: Node[];
}

export type LineRange = [start: number, end: number];

/**
 * A line folds down to the last line of the block indented under it. Blank
 * lines belong to the block that surrounds them, but a block never ends on one.
 */
export function getIndentRanges(lines: string[]): LineRange[] {
  const ranges: LineRange[] = [];
  const open: { line: number; indent: number }[] = [];
  let lastFilledLine = -1;

  // An indent no deeper than an open block ends it. Passing 0 unwinds the whole
  // stack, since no indent is shallower than that.
  const closeBlocksFrom = (indent: number) => {
    while (indent <= (open.at(-1)?.indent ?? -1)) {
      const { line } = open.pop() as { line: number; indent: number };
      ranges.push([line, lastFilledLine]);
    }
  };

  lines.forEach((text, line) => {
    const indent = text.search(/\S/);
    if (indent === -1) {
      return; // blank
    }
    closeBlocksFrom(indent);
    open.push({ line, indent });
    lastFilledLine = line;
  });
  closeBlocksFrom(0);

  return ranges;
}

/**
 * One fold per starting line. Where a heading's fold and the block indented
 * under it disagree, the one reaching further down wins, so a heading still
 * folds away its nested headings when they sit at its own indent.
 */
export function mergeRanges(...rangeSets: LineRange[][]): LineRange[] {
  const endByStart = new Map<number, number>();
  for (const [start, end] of rangeSets.flat()) {
    endByStart.set(start, Math.max(end, endByStart.get(start) ?? start));
  }

  return [...endByStart]
    .filter(([start, end]) => end > start)
    .sort(([start], [otherStart]) => start - otherStart);
}

export const ROOT = -1;

export function getRoots(nodes: Node[]) {
  assignParents(nodes);

  const roots: Node[] = [];
  for (let i = 0, n = nodes.length; i < n; i++) {
    const node = nodes[i];
    if (node.parent === ROOT) {
      roots.push(node);
      continue;
    }
    nodes[node.parent].children.push(node);
  }

  return roots;
}

function assignParents(nodes: Node[]) {
  for (let i = 0, n = nodes.length; i < n; i++) {
    const node = nodes[i];
    let j = i - 1;
    while (j >= 0 && node.level <= nodes[j].level) {
      j -= 1;
    }
    j >= 0 && (node.parent = j);
  }
}
