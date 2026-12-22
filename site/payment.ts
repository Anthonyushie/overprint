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
export const order = [
  { item: "Sourdough loaf", count: 1, sats: 12_000 },
  { item: "Cinnamon bun", count: 4, sats: 22_000 },
  { item: "Rhubarb tart", count: 1, sats: 16_000 },
] as const;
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

/** Sats each sender can push through its channel, out of the channel size. */
export const channels = [
  { from: sender, to: "harbour", balance: 120_000, size: 200_000 },
  { from: "harbour", to: "juniper", balance: 90_000, size: 150_000 },
  { from: "juniper", to: recipient, balance: 8_000, size: 100_000 },
  { from: sender, to: "maple", balance: 75_000, size: 100_000 },
  { from: "maple", to: "kestrel", balance: 140_000, size: 200_000 },
  { from: "kestrel", to: recipient, balance: 110_000, size: 160_000 },
] as const;
export type Channel = (typeof channels)[number];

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

const share = (time: number, start: number, length: number) =>
  Math.min(1, Math.max(0, (time - start) / length));
const crossed = (attempt: Attempt) =>
  hops(attempt).filter((span) => !span.failed);
/** What a hop carries: the amount plus the fees of every node still ahead. */
export const carried = (attempt: Attempt, hop: number) =>
  amount + attempt.fees.slice(hop).reduce((sum, fee) => sum + fee.sats, 0);

/** Sats free to send and sats on hold in one channel, `time` ms into an attempt. */
export function channelAt(
  attempt: Attempt | undefined,
  time: number,
  channel: Channel,
) {
  const { from, to, balance } = channel;
  const path = attempt ? crossed(attempt) : [];
  const i = path.findIndex((span) => span.from === from && span.node === to);
  if (!attempt || i < 0) return { free: balance, held: 0 };
  const sats = carried(attempt, i);
  const moved = Math.round(sats * share(time, path[i].start, path[i].duration));
  // The answer travels back hop by hop. It settles or releases each hold.
  const back = turnaround(attempt);
  const settled =
    back + ((duration(attempt) - back) * (path.length - i)) / path.length;
  if (time < settled) return { free: balance - moved, held: moved };
  return { free: attempt.failure ? balance : balance - sats, held: 0 };
}

export type Token = {
  kind: "payment" | "error" | "preimage";
  from: string;
  to: string;
  /** Position along the channel, from 0 at `from` to 1 at `to`. */
  progress: number;
};
/** Where the payment or its answer is. Nothing moves before or after a trip. */
export function tokenAt(
  attempt: Attempt | undefined,
  time: number,
): Token | undefined {
  if (!attempt || time >= duration(attempt)) return;
  const path = hops(attempt);
  const out = path.find((span) => time < finish(span));
  if (out)
    return {
      kind: "payment",
      from: out.from,
      to: out.node,
      // A failed hop never leaves the node that could not forward it.
      progress: out.failed ? 0 : share(time, out.start, out.duration),
    };
  const back = crossed(attempt).reverse();
  const start = turnaround(attempt);
  const trip = share(time, start, duration(attempt) - start) * back.length;
  const span = back[Math.floor(trip)];
  return {
    kind: attempt.failure ? "error" : "preimage",
    from: span.from,
    to: span.node,
    progress: 1 - (trip % 1),
  };
}
