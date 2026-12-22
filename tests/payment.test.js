import assert from "node:assert/strict";
import test from "node:test";
import {
  amount,
  attempts,
  carried,
  channelAt,
  channels,
  duration,
  edges,
  nodes,
  nodeState,
  order,
  tokenAt,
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

const channel = (from, to) =>
  channels.find((c) => c.from === from && c.to === to);

test("the order matches the payment and every edge has one channel", () => {
  assert.equal(
    order.reduce((sum, line) => sum + line.sats, 0),
    amount,
  );
  assert.deepEqual(
    channels.map((c) => [c.from, c.to]),
    edges.map((e) => [e.from, e.to]),
  );
  for (const c of channels) assert.ok(c.balance <= c.size);
});

test("only the channel from Juniper to Bakery is too small to forward", () => {
  for (const attempt of attempts)
    attempt.spans
      .filter((s) => s.node !== "you")
      .forEach((s, i) => {
        const fits = channel(s.from, s.node).balance >= carried(attempt, i);
        assert.equal(fits, !s.failed, s.id);
      });
  assert.deepEqual(
    [0, 1, 2].map((i) => carried(second, i)),
    [50_019, 50_011, 50_000],
  );
});

test("a failed payment holds sats and then releases all of them", () => {
  const mine = channel("you", "harbour");
  assert.deepEqual(channelAt(first, 0, mine), { free: 120_000, held: 0 });
  assert.deepEqual(channelAt(first, 45, mine), { free: 94_994, held: 25_006 });
  assert.deepEqual(channelAt(first, 419, mine), { free: 69_988, held: 50_012 });
  const next = channel("harbour", "juniper");
  assert.equal(channelAt(first, 329, next).held, 50_007);
  assert.equal(channelAt(first, 330, next).held, 0);
  for (const c of channels)
    for (const time of [420, 999])
      assert.deepEqual(channelAt(first, time, c), { free: c.balance, held: 0 });
  const dry = channel("juniper", "bakery");
  for (const time of [0, 220, 240, 420])
    assert.deepEqual(channelAt(first, time, dry), { free: 8_000, held: 0 });
});

test("a paid payment moves the amount and fees out of each channel", () => {
  const free = (from, to) => channelAt(second, 480, channel(from, to));
  assert.deepEqual(free("you", "maple"), { free: 24_981, held: 0 });
  assert.deepEqual(free("maple", "kestrel"), { free: 89_989, held: 0 });
  assert.deepEqual(free("kestrel", "bakery"), { free: 60_000, held: 0 });
  assert.deepEqual(free("you", "harbour"), { free: 120_000, held: 0 });
  assert.equal(channelAt(second, 479, channel("you", "maple")).held, 50_019);
});

test("the token stops at Juniper, then the answer retraces the route", () => {
  assert.equal(tokenAt(undefined, 0), undefined);
  const at = (attempt, time) => {
    const { kind, from, to, progress } = tokenAt(attempt, time);
    return [kind, from, to, progress];
  };
  assert.deepEqual(at(first, 45), ["payment", "you", "harbour", 0.5]);
  assert.deepEqual(at(first, 239), ["payment", "juniper", "bakery", 0]);
  assert.deepEqual(at(first, 240), ["error", "harbour", "juniper", 1]);
  assert.deepEqual(at(first, 330), ["error", "you", "harbour", 1]);
  assert.equal(tokenAt(first, 420), undefined);
  assert.deepEqual(at(second, 310), ["preimage", "kestrel", "bakery", 1]);
  assert.equal(at(second, 479)[1], "you");
  assert.equal(tokenAt(second, 480), undefined);
});
