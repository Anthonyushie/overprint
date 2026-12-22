import assert from "node:assert/strict";
import test from "node:test";
import {
  amount,
  attempts,
  duration,
  edges,
  nodes,
  nodeState,
  totalFee,
  turnaround,
} from "../site/payment.ts";

const [first, second] = attempts;
const at = (attempt, time) =>
  Object.fromEntries(nodes.map((n) => [n.id, nodeState(attempt, time, n.id)]));
const idle = {
  you: "idle",
  harbour: "idle",
  maple: "idle",
  juniper: "idle",
  kestrel: "idle",
  bakery: "idle",
};

test("every node is idle before sending", () => {
  assert.deepEqual(at(undefined, 0), idle);
});

test("the first attempt fails at Juniper and leaves Bakery idle", () => {
  const you = "running";
  for (const [time, changes] of [
    [0, { you, harbour: "running" }],
    [89, { you, harbour: "running" }],
    [90, { you, harbour: "running", juniper: "running" }],
    [209, { you, harbour: "running", juniper: "running" }],
    [210, { you, harbour: "done", juniper: "running" }],
    [239, { you, harbour: "done", juniper: "running" }],
    [240, { you, harbour: "done", juniper: "failed" }],
    [419, { you, harbour: "done", juniper: "failed" }],
    [420, { harbour: "done", juniper: "failed" }],
  ])
    assert.deepEqual(at(first, time), { ...idle, ...changes }, time + " ms");
});

test("the second attempt pays Bakery while Juniper stays failed", () => {
  const you = "running";
  for (const [time, changes] of [
    [0, { you, maple: "running" }],
    [84, { you, maple: "running" }],
    [85, { you, maple: "running", kestrel: "running" }],
    [194, { you, maple: "running", kestrel: "running" }],
    [195, { you, maple: "done", kestrel: "running" }],
    [309, { you, maple: "done", kestrel: "running" }],
    [310, { you, maple: "done", kestrel: "done", bakery: "done" }],
    [479, { you, maple: "done", kestrel: "done", bakery: "done" }],
    [480, { you: "done", maple: "done", kestrel: "done", bakery: "done" }],
  ])
    assert.deepEqual(
      at(second, time),
      { ...idle, juniper: "failed", ...changes },
      time + " ms",
    );
});

test("spans run back to back and only the last hop of the first route fails", () => {
  const times = (attempt) =>
    attempt.spans.map((s) => [s.start, s.start + s.duration]);
  assert.deepEqual(times(first), [
    [0, 90],
    [90, 210],
    [210, 240],
    [240, 420],
  ]);
  assert.deepEqual(times(second), [
    [0, 85],
    [85, 195],
    [195, 310],
    [310, 480],
  ]);
  assert.deepEqual([first, second].map(turnaround), [240, 310]);
  assert.deepEqual([first, second].map(duration), [420, 480]);
  assert.deepEqual(
    attempts.flatMap((a) => a.spans.filter((s) => s.failed).map((s) => s.id)),
    ["attempt-1-bakery"],
  );
});

test("quoted fees add up for both routes", () => {
  assert.deepEqual(first.fees, [
    { node: "harbour", sats: 5 },
    { node: "juniper", sats: 7 },
  ]);
  assert.deepEqual(second.fees, [
    { node: "maple", sats: 8 },
    { node: "kestrel", sats: 11 },
  ]);
  assert.equal(totalFee(first), 12);
  assert.equal(totalFee(second), 19);
  assert.equal(amount + totalFee(second), 50_019);
});

test("IDs are unique and the graph is acyclic with valid endpoints", () => {
  const ids = nodes.map((n) => n.id);
  const spans = attempts.flatMap((a) => a.spans);
  for (const list of [
    ids,
    attempts.map((a) => a.id),
    spans.map((s) => s.id),
    edges.map((e) => e.from + ">" + e.to),
  ])
    assert.equal(new Set(list).size, list.length);
  assert.deepEqual(
    edges.map((e) => [e.from, e.to]),
    [
      ["you", "harbour"],
      ["harbour", "juniper"],
      ["juniper", "bakery"],
      ["you", "maple"],
      ["maple", "kestrel"],
      ["kestrel", "bakery"],
    ],
  );
  for (const { from, to } of edges)
    assert.ok(ids.includes(from) && ids.includes(to));
  for (const { from, node } of spans)
    assert.ok(ids.includes(from) && ids.includes(node));
  // Remove nodes without inbound edges until none remain. A cycle would stall.
  let left = ids;
  while (left.length) {
    const next = left.filter((id) =>
      edges.some((e) => e.to === id && left.includes(e.from)),
    );
    assert.ok(next.length < left.length, "Cycle through " + left.join(", "));
    left = next;
  }
});
