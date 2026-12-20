import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import {
  ApprovalPrompt,
  ChatComposer,
  ChatTranscript,
  ToolCall,
  type ChatMessage,
  type Decision,
  type ToolState,
} from "../src/conversation";
import { Button, Icon } from "../src/core";
import { RangePlot, RankedBars, StackedChart } from "../src/charts";

const labels = ["Editions", "Books", "Posters", "Cards"];
const days = [
  48, 54, 62, 49, 44, 28, 22, 60, 71, 66, 76, 84, 49, 38, 57, 69, 72, 88, 56,
  35, 24, 63, 84, 78, 92, 80, 58, 66,
].map((size, i) => ({
  label: "Jun " + (i + 1),
  values: [
    size + 2 * i,
    18 + ((i * 13) % 43),
    14 + ((i * 17) % 33),
    6 + ((i * 7) % 29),
  ],
}));
type Day = (typeof days)[number];
const total = (day: Day) => day.values.reduce((n, v) => n + v, 0);
const prompts = ["Summarise day", "Check stock", "Save proof"];
type Job = {
  name: string;
  day: Day;
  state: ToolState;
  output?: string;
  decision?: Decision;
};

function Assistant(p: { day: Day }) {
  const [messages, log] = createSignal<ChatMessage[]>([
    {
      role: "agent",
      author: "Folio",
      text: "Choose a day on the chart. I can summarise the mix, check stock or save a proof here.",
    },
  ]);
  const [job, update] = createSignal<Job>();
  const [proofs, save] = createSignal<Day[]>([]);
  const busy = () => job()?.state === "running" || job()?.state === "waiting";
  let timer: number | undefined;
  onCleanup(() => window.clearTimeout(timer));
  function append(text: string, user = false) {
    log((items) => [
      ...items,
      { role: user ? "user" : "agent", author: user ? "You" : "Folio", text },
    ]);
  }
  function finish(state: ToolState, output: string, decision?: Decision) {
    update((j) => j && { ...j, state, output, decision });
    append(output);
  }
  function stop() {
    window.clearTimeout(timer);
    finish("stopped", "Stopped. Nothing was saved.");
  }
  function start(day: Day, name: string, retry = false) {
    update({ day, name, state: "running" });
    timer = window.setTimeout(() => {
      if (name === "Draft proof")
        update((j) => j && { ...j, state: "waiting" });
      else if (name === "Paper check") {
        if (retry)
          finish(
            "done",
            "Stock confirmed for " +
              day.label +
              " · " +
              total(day) +
              " sheets available.",
          );
        else
          finish(
            "error",
            "The sample stock check failed. Retry to use the local count.",
          );
      } else {
        const peak = Math.max(...day.values);
        finish(
          "done",
          day.label +
            " · " +
            total(day) +
            " sheets. " +
            labels[day.values.indexOf(peak)] +
            " led with " +
            peak +
            " sheets (" +
            Math.round((100 * peak) / total(day)) +
            "%).",
        );
      }
    }, 900);
  }
  function ask(text: string) {
    if (busy()) return false;
    append(text, true);
    start(
      p.day,
      /\b(save|draft)\b/i.test(text)
        ? "Draft proof"
        : /\b(stock|inventory)\b/i.test(text)
          ? "Paper check"
          : "Read chart",
    );
  }
  function decide(choice: Decision) {
    const j = job();
    if (j?.state !== "waiting") return;
    const approved = choice === "approved";
    if (approved) save((list) => [j.day, ...list]);
    finish(
      "done",
      approved
        ? "Saved a draft for " + j.day.label + " in this view."
        : "Declined. Nothing was saved.",
      choice,
    );
  }
  return (
    <section class="sheet proof-assistant" aria-label="Sample agent">
      <div class="bar">
        <h2>Studio assistant</h2>
        <span class="op-meta">Local demo</span>
      </div>
      <ChatTranscript
        label="Proof conversation"
        messages={messages()}
        pending={job()?.state === "running"}
      />
      <Show when={job()}>
        {(j) => (
          <>
            <ToolCall
              name={j().name + " · " + j().day.label}
              state={j().state}
              input={JSON.stringify(j().day)}
              output={j().output}
              onRetry={() => start(j().day, j().name, true)}
            />
            <Show when={j().state === "waiting" || j().decision}>
              <ApprovalPrompt
                label={"Save " + j().day.label + " as a draft?"}
                detail={
                  total(j().day) +
                  " sheets. Only visible until you leave this page."
                }
                decision={j().decision}
                onDecide={decide}
              />
            </Show>
          </>
        )}
      </Show>
      <div class="proof-context">
        <span>Selected day</span>
        <strong>
          {p.day.label} · {total(p.day)} sheets
        </strong>
      </div>
      <ChatComposer
        label="Message Folio"
        suggestions={prompts}
        placeholder="Ask about the selected day"
        pending={busy()}
        onSend={ask}
        onStop={stop}
      />
      <Show when={proofs().length}>
        <details>
          <summary>Saved drafts ({proofs().length})</summary>
          <ol>
            <For each={proofs()}>
              {(day) => (
                <li>
                  {day.label} · {total(day)} sheets
                </li>
              )}
            </For>
          </ol>
        </details>
      </Show>
    </section>
  );
}
export function ProofRoom() {
  const [period, range] = createSignal(28);
  const [selected, pick] = createSignal(days.length - 1);
  const [share, normalise] = createSignal(false);
  const samples = createMemo(() => days.slice(-period()));
  const offset = () => days.length - period();
  const day = () => days[selected()];
  const ranked = createMemo(() =>
    labels.map((label, i) => ({
      label,
      value: day().values[i],
      previous: days[selected() - 1]?.values[i],
      history: days
        .slice(Math.max(0, selected() - 6), selected() + 1)
        .map((d) => d.values[i]),
    })),
  );
  const intervals = createMemo(() =>
    labels.map((label, i) => {
      const values = samples()
        .map((d) => d.values[i])
        .sort((a, b) => a - b);
      const mid = values.length / 2;
      return {
        label,
        low: values[0],
        median: (values[mid - 1] + values[mid]) / 2,
        high: values[values.length - 1],
      };
    }),
  );
  return (
    <div class="proof-room">
      <div class="bar page-title">
        <div>
          <div class="op-meta">Paper Hall / June 2027</div>
          <h1>
            Proof room<span class="period">.</span>
          </h1>
        </div>
        <div class="period-select">
          <div class="band" role="group" aria-label="Sample period">
            <For each={[14, 28]}>
              {(n) => (
                <button
                  aria-pressed={period() === n}
                  onClick={() => {
                    range(n);
                    pick(Math.max(selected(), days.length - n));
                  }}
                >
                  {n} days
                </button>
              )}
            </For>
          </div>
          <Button
            tone="primary"
            onClick={() =>
              document
                .querySelector<HTMLTextAreaElement>(".proof-assistant textarea")
                ?.focus()
            }
          >
            Ask Folio <Icon name="arrow" />
          </Button>
        </div>
      </div>
      <div class="proof-grid">
        <div class="proof-figures">
          <section class="sheet proof-volume">
            <div class="bar">
              <h2>Production mix</h2>
              <div class="band" role="group" aria-label="Chart scale">
                <button
                  aria-pressed={!share()}
                  onClick={() => normalise(false)}
                >
                  Counts
                </button>
                <button aria-pressed={share()} onClick={() => normalise(true)}>
                  Share
                </button>
              </div>
            </div>
            <StackedChart
              label="Daily run"
              unit="sheets"
              series={labels}
              points={samples()}
              mode={share() ? "share" : "count"}
              value={selected() - offset()}
              onChange={(n) => pick(n + offset())}
            />
          </section>
          <section class="sheet">
            <RankedBars
              label={"Mix · " + day().label}
              unit="sheets"
              items={ranked()}
            />
          </section>
          <section class="sheet">
            <RangePlot
              label={period() + " days"}
              unit="sheets"
              items={intervals()}
            />
          </section>
        </div>
        <Assistant day={day()} />
      </div>
    </div>
  );
}
