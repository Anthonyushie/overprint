import { batch, createMemo, createSignal, onCleanup, Show } from "solid-js";
import {
  Button,
  Grid,
  NetworkGraph,
  Notice,
  Panel,
  RankedBars,
  Row,
  Stack,
  TraceWaterfall,
} from "../src/solid";
import {
  amount,
  attempts,
  duration,
  edges,
  nameOf,
  nodes,
  nodeState,
  recipient,
  sender,
  totalFee,
  turnaround,
} from "./payment";

// The trace covers under half a second, so replay it slowly enough to follow.
const slowdown = 5;
const sats = (value: number) => value.toLocaleString("en-US") + " sats";
const fees = attempts.flatMap((attempt) =>
  attempt.fees.map((fee) => ({
    label: nameOf(fee.node) + " · " + attempt.label,
    value: fee.sats,
  })),
);
const reducedMotion = () =>
  document.body.dataset.motion === "reduce" ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export function PaymentExplorer() {
  const [step, setStep] = createSignal(-1);
  const [time, setTime] = createSignal(0);
  const [selected, select] = createSignal<string>(sender);
  const attempt = createMemo(() => attempts[step()]);
  const spans = createMemo(() => attempt()?.spans ?? []);
  const phase = createMemo(() => {
    const current = attempt();
    if (!current) return "ready";
    if (time() < turnaround(current)) return "sending";
    if (time() < duration(current)) return "returning";
    return current.failure ? "failed" : "paid";
  });
  const running = () => phase() === "sending" || phase() === "returning";
  // Getters keep the graph layout while playback changes the states.
  const graph = nodes.map((node) => ({
    ...node,
    get state() {
      return nodeState(attempt(), time(), node.id);
    },
  }));
  const match = createMemo(() => spans().find((s) => s.node === selected()));
  // The trace always marks one row. Keep it when a node has no row to match.
  const row = createMemo<string | undefined>(
    (last) =>
      match()?.id ??
      spans().find((s) => s.id === last)?.id ??
      spans().at(-1)?.id,
  );

  let frame = 0;
  onCleanup(() => cancelAnimationFrame(frame));
  function play(next: number) {
    const end = duration(attempts[next]);
    batch(() => {
      setTime(reducedMotion() ? end : 0);
      setStep(next);
      if (!match()) select(sender);
    });
    if (time() >= end) return;
    const start = performance.now();
    const tick = (now: number) => {
      setTime(Math.min(end, Math.max(0, Math.round((now - start) / slowdown))));
      if (time() < end) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  function advance() {
    if (running()) return;
    if (step() < attempts.length - 1) play(step() + 1);
    else
      batch(() => {
        setStep(-1);
        setTime(0);
        select(sender);
      });
  }

  const action = () =>
    running()
      ? "Sending…"
      : ["Send payment", "Try another route", "Start again"][step() + 1];
  const status = () =>
    running()
      ? "pending"
      : phase() === "failed"
        ? "error"
        : phase() === "paid"
          ? "success"
          : "neutral";
  const message = createMemo(() => {
    const current = attempt();
    const failure = current?.failure;
    const to = nameOf(recipient);
    switch (phase()) {
      case "sending":
        return (
          <>
            <strong>{current.label} is on its way.</strong> Each node forwards
            the payment to the next one.
          </>
        );
      case "returning":
        return failure ? (
          <>
            <strong>A hop failed.</strong> The error is returning to You.
          </>
        ) : (
          <>
            <strong>The payment reached {to}.</strong> The preimage, your proof
            of payment, is returning to You.
          </>
        );
      case "failed":
        return (
          <>
            <strong>Payment failed.</strong> The hop from{" "}
            {nameOf(failure!.from)} to {nameOf(failure!.to)} failed. You paid
            nothing. Try another route.
          </>
        );
      case "paid":
        return (
          <>
            <strong>Paid.</strong> {to} received {sats(amount)}. You paid{" "}
            {sats(amount + totalFee(current))}, including {totalFee(current)}{" "}
            sats in fees.
          </>
        );
      default:
        return (
          <>
            <strong>Ready to send.</strong> Send {sats(amount)} to {to} and
            follow each hop.
          </>
        );
    }
  });

  return (
    <section aria-label="Payment explorer" data-density="editorial">
      <Panel>
        <Stack>
          <h2>Payment explorer</h2>
          <Row>
            {/* Button's pending state disables it, which would drop focus. */}
            <Button
              tone="primary"
              aria-disabled={running()}
              aria-busy={running()}
              onClick={advance}
            >
              {action()}
            </Button>
          </Row>
          <Notice status={status()}>{message()}</Notice>
          <Show when={phase() === "failed" && attempt().failure}>
            {(failure) => (
              <p class="op-help">
                Behind the scenes: {failure().reason} The sender cannot see that
                balance. It only learns that the hop failed.
              </p>
            )}
          </Show>
          <NetworkGraph
            label="Payment routes"
            nodes={graph}
            edges={edges}
            value={selected()}
            onChange={select}
          />
          <Show when={attempt() && !match()}>
            <p class="op-help" role="status">
              {nameOf(selected())} is not on this route, so it has no row in the
              timing.
            </p>
          </Show>
          <Grid>
            <TraceWaterfall
              label={(attempt()?.label ?? "Payment") + " timing"}
              spans={spans()}
              value={row()}
              onChange={(id) =>
                select(spans().find((span) => span.id === id)!.node)
              }
              elapsed={time()}
            />
            <Stack>
              <RankedBars label="Quoted fees" unit="sats" items={fees} />
              <p class="op-help">
                {attempts
                  .map((a) => a.label + " total: " + sats(totalFee(a)))
                  .join(". ")}
                . You pay fees only when a payment arrives.
                <Show when={phase() === "failed" || step() > 0}>
                  {" "}
                  The failed attempt cost no fee.
                </Show>
              </p>
            </Stack>
          </Grid>
        </Stack>
      </Panel>
    </section>
  );
}
