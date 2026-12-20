import assert from "node:assert/strict";
import test from "node:test";
import { createStudio, stages, summarize } from "../site/studio.ts";

test("daily metrics include empty dates and only current jobs count toward status", () => {
  const jobs = createStudio(() => {})
    .jobs()
    .filter((j) => j.age !== 3);
  for (const period of [7, 14, 30]) {
    const { days, counts } = summarize(jobs, period);
    assert.equal(days.length, period * 2);
    for (const [i, day] of days.entries()) {
      const rows = jobs.filter((j) => j.age === period * 2 - 1 - i);
      assert.deepEqual(day, {
        sheets: rows.reduce((sum, j) => sum + j.sheets, 0),
        booked: rows.length,
        completed: rows.filter((j) => j.stage === "Complete").length,
        large: rows.filter((j) => j.sheets >= 500).length,
      });
    }
    assert.deepEqual(
      counts,
      stages.map(
        (stage) =>
          jobs.filter((j) => j.age < period && j.stage === stage).length,
      ),
    );
  }
});
