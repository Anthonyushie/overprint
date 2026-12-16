import assert from "node:assert/strict";
import test from "node:test";
import { arrange, connector, tile } from "../src/graph-layout.ts";
const ids = ["a", "b", "c", "d", "e"];
const links = [
  { from: "a", to: "b" },
  { from: "a", to: "c" },
  { from: "b", to: "d" },
  { from: "c", to: "d" },
];
function inside(result) {
  const points = [...result.points.values()];
  for (const a of points) {
    assert.ok(
      a.x >= tile.w / 2 &&
        a.y >= tile.h / 2 &&
        a.x + tile.w / 2 <= result.width &&
        a.y + tile.h / 2 <= result.height,
    );
    for (const b of points)
      if (a !== b)
        assert.ok(
          Math.abs(a.x - b.x) >= tile.w || Math.abs(a.y - b.y) >= tile.h,
        );
  }
}
test("branches, joins and isolated nodes fit in both orientations", () => {
  for (const vertical of [false, true]) {
    const graph = arrange(ids, links, false, vertical);
    inside(graph);
    for (const e of links) {
      const k = vertical ? "y" : "x";
      assert.ok(graph.points.get(e.from)[k] < graph.points.get(e.to)[k]);
    }
  }
});
test("cycles switch to a ring with finite paths and distinct directions", () => {
  const graph = arrange(ids, [...links, { from: "d", to: "a" }], false, false);
  assert.equal(graph.cyclic, true);
  assert.equal(graph.points.size, ids.length);
  inside(graph);
  const a = graph.points.get("a"),
    b = graph.points.get("b");
  assert.notEqual(connector(a, b, true, false), connector(b, a, true, false));
  assert.doesNotMatch(connector(a, a, true, false), /NaN|Infinity/);
  for (const n of [1, 2, 3, 6, 17, 42])
    inside(
      arrange(
        Array.from({ length: n }, (_, i) => String(i)),
        [],
        true,
        false,
      ),
    );
});
test("bad endpoints and duplicate IDs are visible failures", () => {
  assert.match(arrange(["a", "a"], [], false, false).error, /unique/);
  assert.match(arrange(["a"], links, false, false).error, /endpoints/);
});

test("a one-step retry has space for the node and its loop", () => {
  for (const vertical of [true, false]) {
    const graph = arrange(
      ["retry"],
      [{ from: "retry", to: "retry" }],
      false,
      vertical,
    );
    assert.ok(graph.cyclic);
    const step = graph.points.get("retry");
    assert.ok(step);
    inside(graph);
    assert.ok(step.y > tile.h / 2 + 38 * 0.75);
    assert.doesNotMatch(connector(step, step, true, vertical), /NaN|Infinity/);
  }
});
