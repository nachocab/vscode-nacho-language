import * as assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getIndentRanges, getRoots, mergeRanges, ROOT } from "../structure";
import type { LineRange, Node } from "../structure";

describe("Nacho Document Symbols", () => {
  it("getRoots 1-level", function () {
    // (0) ## h2-1        (1)
    // (1)   ### h3-1     (1)
    const nodes = ["h2-1", "h3-1"].map(getAuxNode);

    const expected: Node[] = [
      {
        ...getAuxNode("h2-1", 0),
        children: [
          {
            ...getAuxNode("h3-1", 1),
            parent: 0,
            children: [],
          } as Node,
        ],
      },
    ];

    const roots = getRoots(nodes);
    assert.deepStrictEqual(roots, expected);
  });

  it("getRoots 2-level", function () {
    // (0) ## h2-1        (2)
    // (1)   ### h3-1     (2)
    // (2)     #### h4-1  (2)
    const nodes = ["h2-1", "h3-1", "h4-1"].map(getAuxNode);

    const expected: Node[] = [
      {
        ...getAuxNode("h2-1", 0),
        children: [
          {
            ...getAuxNode("h3-1", 1),
            parent: 0,
            children: [
              {
                ...getAuxNode("h4-1", 2),
                parent: 1,
                startLine: 2,
                children: [],
              },
            ],
          },
        ],
      },
    ];

    const roots = getRoots(nodes);
    assert.deepStrictEqual(roots, expected);
  });

  it("getRoots complex", function () {
    // (0) ## h2-1        (4)
    // (1)   ### h3-1     (2)
    // (2)     #### h4-1  (2)
    // (3)   ### h3-2     (5)
    // (4)     ##### h5-1 (4)
    // (5) # comment      ( )
    // (6) ## h2-2        (8)
    // (7)   ##### h5-2   (8)
    // (8)   ### h3-3     (8)
    // (9) # comment      ( )
    const nodes = [
      "h2-1",
      "h3-1",
      "h4-1",
      "h3-2",
      "h5-1",
      null,
      "h2-2",
      "h5-2",
      "h3-3",
      null,
    ]
      .map((name, line) => name && getAuxNode(name, line))
      .filter(Boolean) as Node[];

    const expected: Node[] = [
      {
        ...getAuxNode("h2-1", 0),
        children: [
          {
            ...getAuxNode("h3-1", 1),
            parent: 0,
            children: [
              {
                ...getAuxNode("h4-1", 2),
                parent: 1,
                children: [],
              },
            ],
          },
          {
            ...getAuxNode("h3-2", 3),
            parent: 0,
            children: [
              {
                ...getAuxNode("h5-1", 4),
                parent: 3,
                children: [],
              },
            ],
          },
        ],
      },
      {
        ...getAuxNode("h2-2", 6),
        children: [
          {
            ...getAuxNode("h5-2", 7),
            parent: 5,
            children: [],
          },
          {
            ...getAuxNode("h3-3", 8),
            parent: 5,
            children: [],
          },
        ],
      },
    ];

    const roots = getRoots(nodes);
    assert.deepStrictEqual(roots, expected);
  });
});

describe("Nacho Folding Ranges", () => {
  it("getIndentRanges nests blocks and skips trailing blank lines", () => {
    // prettier-ignore
    const lines = [
      "## h2-a",     // 0
      "  text",      // 1
      "    deeper",  // 2
      "",            // 3
      "  text again",// 4
      "",            // 5
      "## h2-b",     // 6
      "  text",      // 7
    ];

    const ranges = getIndentRanges(lines).filter(([s, e]) => e > s);

    assert.deepStrictEqual(sortRanges(ranges), [
      [0, 4],
      [1, 2],
      [6, 7],
    ]);
  });

  it("getIndentRanges ignores lines with nothing indented under them", () => {
    const lines = ["text", "text", "text"];

    assert.deepStrictEqual(mergeRanges(getIndentRanges(lines)), []);
  });

  it("mergeRanges keeps the range that reaches furthest down", () => {
    const headingRanges: LineRange[] = [
      [0, 3],
      [4, 4],
    ];
    const indentRanges: LineRange[] = [
      [0, 1],
      [2, 5],
    ];

    assert.deepStrictEqual(mergeRanges(headingRanges, indentRanges), [
      [0, 3],
      [2, 5],
    ]);
  });
});

function sortRanges(ranges: LineRange[]) {
  return [...ranges].sort(([start], [otherStart]) => start - otherStart);
}

function getAuxNode(name: string, line: number) {
  return {
    name,
    level: Number(name[1]),
    startLine: line,
    endLine: line,
    length: name.length,
    parent: ROOT,
    children: [] as Node[],
  };
}
