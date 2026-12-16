import { createMemo, createSignal, For, Show } from "solid-js";

export type TraceSpan = {
  id: string;
  label: string;
  start: number;
  duration: number;
  failed?: boolean;
};
const number = (value: number) =>
  value.toLocaleString("en-US", { maximumFractionDigits: 2 });
export function TraceWaterfall(p: {
  label: string;
  spans: readonly TraceSpan[];
  value?: string;
  onChange?: (id: string) => void;
  elapsed?: number;
}) {
  const [choice, setChoice] = createSignal<string>();
  const end = createMemo(() =>
    p.spans.reduce((max, s) => Math.max(max, s.start + s.duration), 0),
  );
  const percent = (n: number) =>
    Math.min(100, Math.max(0, (n / (end() || 1)) * 100)) + "%";
  const selected = () =>
    p.spans.find((s) => s.id === (p.value ?? choice())) ?? p.spans[0];
  const elapsed = () => p.elapsed ?? end();
  const valid = createMemo(() =>
    p.spans.every(
      (s) =>
        s.duration >= 0 &&
        s.start >= 0 &&
        Number.isFinite(s.start + s.duration),
    ),
  );
  return (
    <figure class="op-trace">
      <figcaption>
        <strong>{p.label}</strong>
        <span>{valid() ? number(end()) + " ms" : ""}</span>
      </figcaption>
      <Show
        when={valid() && p.spans.length}
        fallback={
          <span role="status">
            {valid()
              ? "No spans recorded."
              : "Use nonnegative times in milliseconds."}
          </span>
        }
      >
        <div class="op-span-ticks" aria-hidden="true">
          <span>0</span>
          <span>{number(end() / 2)}</span>
          <span>{number(end())}</span>
        </div>
        <For each={p.spans}>
          {(s, i) => {
            const state = () =>
              elapsed() < s.start
                ? "waiting"
                : elapsed() < s.start + s.duration
                  ? "running"
                  : s.failed
                    ? "failed"
                    : "done";
            return (
              <button
                type="button"
                class="op-span"
                data-state={state()}
                aria-pressed={selected().id === s.id}
                aria-label={
                  s.label +
                  ", " +
                  state() +
                  ", " +
                  number(s.duration) +
                  " ms, starts at " +
                  number(s.start) +
                  " ms"
                }
                onClick={() => {
                  setChoice(s.id);
                  p.onChange?.(s.id);
                }}
              >
                <span>{s.label}</span>
                <span class="op-span-track" aria-hidden="true">
                  <i
                    style={{
                      left: percent(s.start),
                      width: percent(s.duration),
                      "animation-delay": Math.min(200, 24 * i()) + "ms",
                    }}
                  >
                    <b
                      style={{
                        width: s.duration
                          ? Math.max(
                              0,
                              Math.min(1, (elapsed() - s.start) / s.duration),
                            ) *
                              100 +
                            "%"
                          : "100%",
                      }}
                    />
                  </i>
                </span>
                <span>
                  {s.failed ? "! " : ""}
                  {number(s.duration)} ms
                </span>
              </button>
            );
          }}
        </For>
        <div class="op-trace-note" aria-live="polite">
          {selected().label} · {number(selected().start)} →{" "}
          {number(selected().start + selected().duration)} ms
          {selected().failed ? " · Failed" : ""}
        </div>
      </Show>
    </figure>
  );
}
