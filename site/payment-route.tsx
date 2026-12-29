import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import { Icon } from "../src/solid";
import {
  channelAt,
  channels,
  nameOf,
  nodes,
  nodeState,
  recipient,
  sender,
  tokenAt,
  type Attempt,
  type Channel,
} from "./payment";

type Point = readonly [x: number, y: number];
type Plan = {
  size: Point;
  nodes: Record<string, Point>;
  /** Position and vertical shift of each label, in the order of `channels`. */
  labels: readonly (readonly [x: number, y: number, shift: string])[];
};
const wide: Plan = {
  size: [700, 385],
  nodes: {
    you: [62, 180],
    harbour: [265, 72],
    juniper: [475, 72],
    maple: [265, 288],
    kestrel: [475, 288],
    bakery: [638, 180],
  },
  labels: [
    [108, 108, "-100%"],
    [370, 48, "-100%"],
    [612, 90, "-100%"],
    [108, 262, "0%"],
    [370, 264, "-100%"],
    [606, 270, "0%"],
  ],
};
const narrow: Plan = {
  size: [340, 618],
  nodes: {
    you: [42, 44],
    harbour: [42, 220],
    juniper: [42, 392],
    maple: [212, 220],
    kestrel: [212, 392],
    bakery: [42, 568],
  },
  labels: [
    [68, 164, "-50%"],
    [68, 306, "-50%"],
    [68, 440, "-50%"],
    [238, 138, "-50%"],
    [238, 306, "-50%"],
    [194, 506, "-50%"],
  ],
};
// Pipes start beneath the node tiles, so the ends stay covered at any scale.
const inset = 24;
function curve(plan: Plan, { from, to }: Pick<Channel, "from" | "to">) {
  const a = plan.nodes[from],
    b = plan.nodes[to];
  // Pipes that share a node leave or enter side by side.
  const lane = (id: string) =>
    id === sender || id === recipient
      ? from === "harbour" || to === "harbour" || from === "juniper"
        ? -13
        : 13
      : 0;
  const p0: Point =
    plan === wide
      ? [a[0] + inset, a[1] + lane(from)]
      : [a[0] + lane(from), a[1] + inset];
  const p3: Point =
    plan === wide
      ? [b[0] - inset, b[1] + lane(to)]
      : [b[0] + lane(to), b[1] - inset];
  const p1: Point =
    plan === wide ? [(p0[0] + p3[0]) / 2, p0[1]] : [p0[0], (p0[1] + p3[1]) / 2];
  const p2: Point = plan === wide ? [p1[0], p3[1]] : [p3[0], p1[1]];
  return [p0, p1, p2, p3] as const;
}
function pointOn([a, b, c, d]: ReturnType<typeof curve>, t: number): Point {
  const u = 1 - t;
  const at = (i: 0 | 1) =>
    u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i];
  return [at(0), at(1)];
}

const dark = "#151515";
/** One flat shape per node, so each stays recognisable without its colour. */
export function Mark(p: { id: string }) {
  const field: Record<string, string> = {
    you: "lilac",
    harbour: "blue",
    juniper: "green",
    maple: "orange",
    kestrel: "yellow",
    bakery: "paper",
  };
  const shapes: Record<string, string> = {
    you: "M10 20h36v8H34a6 6 0 0 0 0 12h12v6H10zM34 31h14v6H34z",
    harbour: "M31 6v24H12zM35 14v16h13zM8 34h44l-8 10H16zM6 48h48v5H6z",
    juniper: "M30 6 44 24H16zM30 18 48 40H12zM26 40h8v14h-8z",
    maple:
      "M30 5l5 9 6-3-1 12 8-4 2 6 6 2-11 10 2 5-13-2v15h-8V40l-13 2 2-5L4 27l6-2 2-6 8 4-1-12 6 3z",
    kestrel: "M30 12l5 9 21-6-13 15-7 3 5 15H19l5-15-7-3L4 15l21 6z",
    bakery: "M8 44V32a14 14 0 0 1 14-14h16a14 14 0 0 1 14 14v12z",
  };
  return (
    <svg class="pay-mark" viewBox="0 0 60 60" aria-hidden="true">
      <rect width="60" height="60" fill={`var(--op-${field[p.id]})`} />
      <path
        d={shapes[p.id]}
        fill={p.id === recipient ? "var(--op-orange)" : dark}
      />
      <Show when={p.id === recipient}>
        <path
          d="m18 32 6-8m4 8 6-8m4 8 6-8"
          stroke={dark}
          stroke-width="3"
          fill="none"
        />
      </Show>
    </svg>
  );
}

const short = (sats: number) => Math.round(sats / 1000) + "k";
const words = {
  idle: "",
  running: "Forwarding",
  done: "Forwarded",
  failed: "Failed",
};
const badges = { running: "arrow", done: "check", failed: "close" } as const;

export function PaymentRoute(p: {
  attempt?: Attempt;
  time: number;
  /** Show balances that the sender's wallet cannot see. */
  reveal: boolean;
  value: string;
  onChange: (id: string) => void;
}) {
  const [plan, setPlan] = createSignal(window.innerWidth < 700 ? narrow : wide);
  function observe(element: HTMLDivElement) {
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      // Swap layouts outside the observer delivery cycle.
      cancelAnimationFrame(frame);
      const next = entry.contentRect.width < 540 ? narrow : wide;
      if (next !== plan()) frame = requestAnimationFrame(() => setPlan(next));
    });
    observer.observe(element);
    onCleanup(() => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    });
  }
  const place = ([x, y]: readonly [number, number, ...unknown[]]) => ({
    left: (x / plan().size[0]) * 100 + "%",
    top: (y / plan().size[1]) * 100 + "%",
  });
  const state = (id: string) => nodeState(p.attempt, p.time, id);
  const word = (id: string) => {
    const now = state(id);
    if (id === sender && now === "running") return "Waiting";
    if ((id === sender || id === recipient) && now === "done")
      return id === sender ? "Paid" : "Received";
    return words[now];
  };
  const token = createMemo(() => tokenAt(p.attempt, p.time));
  const channelStates = channels.map((channel) =>
    createMemo(() => ({
      ...channelAt(p.attempt, p.time, channel),
      failed: state(channel.from) === "failed",
      visible: p.reveal || channel.from === sender,
    })),
  );

  return (
    <div
      class="pay-map"
      data-plan={plan() === wide ? "wide" : "narrow"}
      role="group"
      aria-label="Payment routes"
      ref={observe}
    >
      <div
        class="pay-plane"
        style={{ "aspect-ratio": plan().size.join(" / ") }}
      >
        <svg viewBox={"0 0 " + plan().size.join(" ")} aria-hidden="true">
          <For each={channels}>
            {(channel, i) => {
              const path = createMemo(() => {
                const [a, b, c, d] = curve(plan(), channel);
                return `M${a} C${b} ${c} ${d}`;
              });
              const now = channelStates[i()];
              const free = () => now().free / channel.size;
              const held = () => now().held / channel.size;
              return (
                <g
                  class="pay-pipe"
                  data-hidden={!now().visible}
                  data-failed={now().failed}
                >
                  <path class="wall" d={path()} />
                  <path class="bore" d={path()} />
                  <Show when={now().visible}>
                    <path
                      class="free"
                      d={path()}
                      pathLength={1}
                      stroke-dasharray={free() + " 2"}
                    />
                    <path
                      class="held"
                      d={path()}
                      pathLength={1}
                      stroke-dasharray={`0 ${free()} ${held()} 2`}
                    />
                    <path
                      class="edge"
                      d={path()}
                      pathLength={1}
                      stroke-dasharray={`0 ${free() + held()} 0.015 2`}
                    />
                  </Show>
                </g>
              );
            }}
          </For>
        </svg>
        <For each={channels}>
          {(channel, i) => {
            const now = channelStates[i()];
            return (
              <span
                class="pay-level"
                data-failed={now().failed}
                style={{
                  ...place(plan().labels[i()]),
                  "--shift": plan().labels[i()][2],
                }}
              >
                <span class="op-sr-only">{nameOf(channel.from)} to {nameOf(channel.to)}: </span>
                {now().visible
                  ? (now().failed ? "Only " : "") + short(now().free) + " ready"
                  : now().failed
                    ? "Hop failed"
                    : "Hidden"}
                <Show when={now().visible && now().held}>
                  <small>{short(now().held)} on hold</small>
                </Show>
              </span>
            );
          }}
        </For>
        <For each={nodes}>
          {(node) => (
            <button
              type="button"
              class="pay-node"
              data-state={state(node.id)}
              aria-pressed={p.value === node.id}
              style={place(plan().nodes[node.id])}
              onClick={() => p.onChange(node.id)}
            >
              <span class="pay-tile">
                <Mark id={node.id} />
                <Show when={word(node.id)}>
                  <span class="pay-badge">
                    <Icon
                      name={badges[state(node.id) as keyof typeof badges]}
                      size={14}
                    />
                  </span>
                </Show>
              </span>
              <span class="pay-name">
                <b>{node.label}</b>
                <small>{word(node.id)}</small>
              </span>
            </button>
          )}
        </For>
        <Show when={token()}>
          {(now) => (
            <span
              class="pay-token"
              data-kind={now().kind}
              aria-hidden="true"
              style={place(
                pointOn(
                  curve(plan(), now() as Pick<Channel, "from" | "to">),
                  now().progress,
                ),
              )}
            >
              <Show when={now().kind !== "payment"} fallback="50k">
                <Icon name={now().kind === "error" ? "close" : "check"} />
              </Show>
            </span>
          )}
        </Show>
      </div>
    </div>
  );
}
