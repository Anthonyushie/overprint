import {
  batch,
  createMemo,
  createSignal,
  For,
  onCleanup,
  Show,
} from "solid-js";
import { Button, Notice, Switch, TraceWaterfall } from "../src/solid";
import {
  amount,
  attempts,
  carried,
  channelAt,
  channels,
  duration,
  nameOf,
  nodeState,
  order,
  recipient,
  sender,
  tokenAt,
  totalFee,
} from "./payment";
import { Mark, PaymentRoute } from "./payment-route";

// A payment takes under half a second. Slow it down enough to follow.
const slowdown = 8;
const number = (value: number) => value.toLocaleString("en-US");
const names = (ids: readonly string[]) => ids.map(nameOf).join(" and ");
const reducedMotion = () =>
  document.body.dataset.motion === "reduce" ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** An invented pattern that stands in for a real proof of payment. */
function Proof() {
  const turns = [0, 2, 1, 3, 1, 0, 3, 2, 3, 1, 0, 2, 2, 3, 0, 1, 1, 2, 3, 0];
  return (
    <svg class="pay-proof" viewBox="0 0 200 40" aria-hidden="true">
      <For each={turns}>
        {(turn, i) => (
          <path
            d="M0 0h20a20 20 0 0 1-20 20z"
            transform={`translate(${(i() % 10) * 20} ${i() > 9 ? 20 : 0}) rotate(${turn * 90} 10 10)`}
          />
        )}
      </For>
    </svg>
  );
}

export function PaymentExplorer() {
  const [step, setStep] = createSignal(-1);
  const [time, setTime] = createSignal(0);
  const [selected, select] = createSignal<string>(sender);
  const [reveal, setReveal] = createSignal(true);
  const attempt = createMemo(() => attempts[step()]);
  const spans = createMemo(() => attempt()?.spans ?? []);
  const phase = createMemo(() => {
    const current = attempt();
    if (!current) return "ready";
    if (time() < duration(current)) return "sending";
    return current.failure ? "failed" : "paid";
  });
  const running = () => phase() === "sending";
  // The ticket quotes the route that the button will try next.
  const quote = createMemo(
    () => attempts[phase() === "failed" ? step() + 1 : Math.max(0, step())],
  );
  const total = () => amount + totalFee(quote());
  const via = () => quote().fees.map((fee) => fee.node);
  const wallet = createMemo(() =>
    channels
      .filter((channel) => channel.from === sender)
      .map((channel) => channelAt(attempt(), time(), channel))
      .reduce((sum, now) => ({
        free: sum.free + now.free,
        held: sum.held + now.held,
      })),
  );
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

  // The wallet only reports what a sender can know at each moment.
  const message = createMemo(() => {
    const failure = attempt()?.failure;
    switch (phase()) {
      case "sending":
        return "Sending. Waiting for an answer from the network.";
      case "failed":
        return (
          <>
            <strong>Payment failed.</strong> The hop from{" "}
            {nameOf(failure!.from)} to {nameOf(failure!.to)} failed. You paid
            nothing. Try another route for {totalFee(quote())} sats.
          </>
        );
      case "paid":
        return (
          <>
            <strong>Paid.</strong> {nameOf(recipient)} received {number(amount)}{" "}
            sats. The failed attempt cost no fee.
          </>
        );
      default:
        return "You pay the routing fee only if the payment arrives.";
    }
  });
  // The cutaway tells the rest of the story, including what the wallet misses.
  const story = createMemo(() => {
    const current = attempt();
    if (!current)
      return "Each pipe is a payment channel. The filled part is ready to move toward Bakery.";
    const now = tokenAt(current, time());
    if (!now)
      return current.failure
        ? (reveal()
            ? current.failure.reason + " Your wallet cannot see that."
            : "Your wallet cannot see why.") +
            " It only learns that the hop failed."
        : `Every hold settled. ${names(via())} kept ${totalFee(current)} sats between them.`;
    if (now.kind === "error")
      return "The error travels back. Each channel releases its hold.";
    if (now.kind === "preimage")
      return "The proof of payment travels back. Each channel settles its hold.";
    const hop = current.spans.findIndex((span) => span.from === now.from);
    return current.spans[hop].failed
      ? `${nameOf(now.from)} needs ${number(carried(current, hop))} sats on its side of this channel.${reveal() ? " It has far less." : ""}`
      : `${nameOf(now.from)} ${now.from === sender ? "send" : "sends"} ${number(carried(current, hop))} sats to ${nameOf(now.to)}.`;
  });
  const about = createMemo(() => {
    const id = selected();
    if (id === sender)
      return "You start the payment and pay every routing fee.";
    if (id === recipient)
      return "Bakery receives the order. It charges no routing fee.";
    const fee = attempts
      .flatMap((a) => a.fees)
      .find((quoted) => quoted.node === id)!;
    const failed = nodeState(attempt(), time(), id) === "failed";
    return (
      `${nameOf(id)} quotes ${fee.sats} sats to forward this payment.` +
      (failed ? " It could not, so it earned nothing." : "")
    );
  });

  return (
    <section class="pay" aria-label="Payment explorer" data-density="editorial">
      <div class="pay-wallet">
        <div class="pay-order">
          <div class="pay-balance">
            <h2>Payment explorer</h2>
            <p>
              Your wallet{" "}
              <strong>
                {number(wallet().free)} <span>sats</span>
              </strong>
              <span class="pay-hold">
                {wallet().held ? number(wallet().held) + " sats on hold" : ""}
              </span>
            </p>
          </div>
          <div class="pay-ticket" data-paid={phase() === "paid"}>
            <div class="pay-shop">
              <Mark id={recipient} />
              <h3>{nameOf(recipient)}</h3>
              <Show when={phase() === "paid"} fallback={<span>Order</span>}>
                <strong class="pay-stamp">Paid</strong>
              </Show>
            </div>
            <table>
              <caption class="op-sr-only">
                {phase() === "paid" ? "Receipt" : "Order"}, in sats
              </caption>
              <tbody>
                <For each={order}>
                  {(line) => (
                    <tr>
                      <th scope="row">
                        {line.count > 1 ? line.count + " × " : ""}
                        {line.item}
                      </th>
                      <td>{number(line.sats)}</td>
                    </tr>
                  )}
                </For>
                <tr class="pay-fee">
                  <th scope="row">
                    Routing fee <small>via {names(via())}</small>
                  </th>
                  <td>{totalFee(quote())}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td>{number(total())} sats</td>
                </tr>
              </tfoot>
            </table>
            <Show when={phase() === "paid"}>
              <div class="pay-proven">
                <Proof />
                <p>
                  Sample proof of payment. Settled in {duration(attempt())} ms.
                </p>
              </div>
            </Show>
          </div>
        </div>
      </div>
      <div class="pay-network">
        <div class="pay-head">
          <h3>Inside the network</h3>
          <Switch
            label="Show hidden balances"
            checked={reveal()}
            onChange={setReveal}
          />
        </div>
        <p class="pay-story">{story()}</p>
        <PaymentRoute
          attempt={attempt()}
          time={time()}
          reveal={reveal()}
          value={selected()}
          onChange={select}
        />
        <ul class="pay-legend" aria-label="Channel key">
          <li data-part="free">Ready to send</li>
          <li data-part="held">On hold</li>
          <li data-part="rest">Other side’s share</li>
        </ul>
        <p class="pay-about">
          {about()}
          <Show when={attempt() && !match()}>
            {" "}
            {nameOf(selected())} is not on this route.
          </Show>
        </p>
        <details>
          <summary>Hop timing</summary>
          <TraceWaterfall
            label={(attempt()?.label ?? "Payment") + " timing"}
            spans={spans()}
            value={row()}
            onChange={(id) =>
              select(spans().find((span) => span.id === id)!.node)
            }
            elapsed={time()}
          />
        </details>
      </div>
      <div class="pay-action-wrap">
        <div class="pay-action">
          <Notice
            status={
              phase() === "failed"
                ? "error"
                : phase() === "paid"
                  ? "success"
                  : "neutral"
            }
          >
            {message()}
          </Notice>
          {/* Button's pending state disables it, which would drop focus. */}
          <Button
            tone="primary"
            aria-disabled={running()}
            aria-busy={running()}
            onClick={advance}
          >
            {running()
              ? "Sending…"
              : phase() === "failed"
                ? "Try another route"
                : phase() === "paid"
                  ? "Start again"
                  : `Pay ${number(total())} sats`}
          </Button>
        </div>
      </div>
    </section>
  );
}
