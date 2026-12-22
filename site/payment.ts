import type { GraphEdge, GraphNode } from "../src/graph";
import type { TraceSpan } from "../src/telemetry";

export type NodeState = NonNullable<GraphNode["state"]>;
export type PaymentSpan = TraceSpan & { from: string; node: string };
export type Attempt = {
  id: string;
  label: string;
  /** Hops in order, then the return trip to You. Times in milliseconds. */
  spans: readonly PaymentSpan[];
  /** Fee quoted by each forwarding node, in sats. */
  fees: readonly { node: string; sats: number }[];
  failure?: { from: string; to: string; reason: string };
};

export const sender = "you";
export const recipient = "bakery";
export const amount = 50_000;
export const nodes = [
  { id: sender, label: "You" },
  { id: "harbour", label: "Harbour" },
  { id: "maple", label: "Maple" },
  { id: "juniper", label: "Juniper" },
  { id: "kestrel", label: "Kestrel" },
  { id: recipient, label: "Bakery" },
] as const;
export const nameOf = (id: string) =>
  nodes.find((node) => node.id === id)?.label ?? id;

const hop = (
  attempt: number,
  from: string,
  node: string,
  start: number,
  end: number,
): PaymentSpan => ({
  id: "attempt-" + attempt + "-" + node,
  label: nameOf(from) + " → " + nameOf(node),
  from,
  node,
  start,
  duration: end - start,
});
export const attempts: readonly Attempt[] = [
  {
    id: "attempt-1",
    label: "Attempt 1",
    spans: [
      hop(1, sender, "harbour", 0, 90),
      hop(1, "harbour", "juniper", 90, 210),
      { ...hop(1, "juniper", recipient, 210, 240), failed: true },
      {
        ...hop(1, "juniper", sender, 240, 420),
        label: "Error returns to You",
      },
    ],
    fees: [
      { node: "harbour", sats: 5 },
      { node: "juniper", sats: 7 },
    ],
    failure: {
      from: "juniper",
      to: recipient,
      reason: "Juniper has too little outbound balance to forward the payment.",
    },
  },
  {
    id: "attempt-2",
    label: "Attempt 2",
    spans: [
      hop(2, sender, "maple", 0, 85),
      hop(2, "maple", "kestrel", 85, 195),
      hop(2, "kestrel", recipient, 195, 310),
      {
        ...hop(2, recipient, sender, 310, 480),
        label: "Preimage returns to You",
      },
    ],
    fees: [
      { node: "maple", sats: 8 },
      { node: "kestrel", sats: 11 },
    ],
  },
];

export const hops = (attempt: Attempt) =>
  attempt.spans.filter((span) => span.node !== sender);
export const edges: readonly GraphEdge[] = attempts.flatMap((attempt) =>
  hops(attempt).map((span) => ({
    from: span.from,
    to: span.node,
    label: attempt.label,
  })),
);

const finish = (span: PaymentSpan) => span.start + span.duration;
export const duration = (attempt: Attempt) =>
  Math.max(...attempt.spans.map(finish));
/** When the outward trip ends and the error or preimage starts back. */
export const turnaround = (attempt: Attempt) =>
  Math.max(...hops(attempt).map(finish));
export const totalFee = (attempt: Attempt) =>
  attempt.fees.reduce((sum, fee) => sum + fee.sats, 0);

/** State of one node, `time` ms into an attempt. No attempt means not sent. */
export function nodeState(
  attempt: Attempt | undefined,
  time: number,
  id: string,
): NodeState {
  if (!attempt) return "idle";
  if (id === sender) {
    if (time < duration(attempt)) return "running";
    return attempt.failure ? "idle" : "done";
  }
  // A node that failed an earlier attempt keeps its mark on the next route.
  const earlier = attempts.slice(0, attempts.indexOf(attempt));
  if (earlier.some((past) => past.failure?.from === id)) return "failed";
  const inbound = hops(attempt).find((span) => span.node === id);
  if (!inbound) return "idle";
  const outbound = hops(attempt).find((span) => span.from === id);
  if (!outbound)
    return !inbound.failed && time >= finish(inbound) ? "done" : "idle";
  if (time < inbound.start) return "idle";
  if (time < finish(outbound)) return "running";
  return outbound.failed ? "failed" : "done";
}
