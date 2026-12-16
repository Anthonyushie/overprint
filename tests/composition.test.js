import test from "node:test";
import assert from "node:assert/strict";
import { stacks } from "../src/composition.ts";

const series = ["Type", "Image"];
const sample = (...values) => ({ label: "Tue", values });
test("order stays stable and each bar uses the same count scale", () => {
  const points = [sample(1, 3), sample(4, 4)];
  const chart = stacks(series, points, false);
  assert.equal(chart.max, 8);
  assert.deepEqual(chart.rows[0].segments, [
    { bottom: 0, height: 0.125 },
    { bottom: 0.125, height: 0.375 },
  ]);
  assert.equal(chart.rows[1].total, 8);
  assert.deepEqual(stacks(series, points, true).rows[0].segments, [
    { bottom: 0, height: 0.25 },
    { bottom: 0.25, height: 0.75 },
  ]);
});
test("missing segments never become measured zeroes or partial totals", () => {
  for (const share of [true, false]) {
    const { rows } = stacks(series, [sample(0, 0), sample(2, null)], share);
    assert.deepEqual(
      rows.map((r) => r.total),
      [0, null],
    );
    assert.deepEqual(rows[1].values, [2, null]);
    assert.ok(rows.every((r) => r.segments.every((s) => s.height === 0)));
  }
});
test("invalid stacks refuse ambiguous series or misleading scales", () => {
  for (const p of [
    sample(3),
    sample(-1, 1),
    sample(NaN, 2),
    sample(1, Infinity),
    sample(Number.MAX_VALUE, Number.MAX_VALUE),
  ])
    assert.equal(stacks(series, [p], false), undefined);
  for (const s of [[], ["", "a"], ["a", "a"]])
    assert.equal(stacks(s, [], false), undefined);
});
