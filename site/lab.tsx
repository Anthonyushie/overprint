import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import { Button, Icon, FrostPanel } from "../src/core";
import { NetworkGraph, type GraphNode } from "../src/graph";
import {
  TraceWaterfall,
  ContextMeter,
  EvalMatrix,
  type TraceSpan,
} from "../src/telemetry";
import { Print } from "./art";

type Step = TraceSpan & { input: string; output: string; parents: string[] };
const labels = ["Grounding", "Clarity", "Coverage"];
const runs = [
  {
    id: "041",
    label: "Baseline",
    tokens: [812, 3020, 1180, 936],
    caption: "A study of curves.",
    scores: [0.72, 0.9, null],
    notes: [
      "Colour and shape are missing.",
      "The sentence is short and clear.",
      "This case was skipped.",
    ],
  },
  {
    id: "042",
    label: "Revised",
    tokens: [850, 1970, 700, 642],
    caption: "Blue contour lines fold into waves on a lilac field.",
    scores: [0.96, 0.98, 0.94],
    notes: [
      "Both ink colours match the reference.",
      "The caption uses a concrete verb and no filler.",
      "The caption covers the subject, motion and background.",
    ],
  },
];
const sections = ["Instructions", "Image", "Retrieved text", "Output"];
function steps(run: (typeof runs)[number]): Step[] {
  const baseline = run === runs[0];
  const write = baseline ? 1380 : 926;
  return [
    {
      id: "brief",
      label: "Brief",
      start: 0,
      duration: 62,
      parents: [],
      input: "Proof 07 · print archive",
      output: "Write a one-line image caption.",
    },
    {
      id: "palette",
      label: "Palette",
      start: 62,
      duration: 284,
      parents: ["brief"],
      input: "Print thumbnail",
      output: "Cobalt blue · lilac",
    },
    {
      id: "search",
      label: "Search",
      start: 62,
      duration: baseline ? 480 : 330,
      parents: ["brief"],
      input: "Edition notes",
      output: baseline ? "Six nearby records" : "Two matching records",
    },
    {
      id: "shape",
      label: "Contours",
      start: 62,
      duration: 246,
      parents: ["brief"],
      input: "Print thumbnail",
      output: "Repeating curves · folded bands",
    },
    {
      id: "caption",
      label: "Caption",
      start: baseline ? 542 : 392,
      duration: write,
      parents: ["palette", "search"],
      input: baseline
        ? "Summarise the artwork."
        : "Name the colours and describe the shapes in one sentence.",
      output: run.caption,
    },
    {
      id: "tags",
      label: "Tags",
      start: 308,
      duration: 360,
      parents: ["shape"],
      input: "Contour features",
      output: "Abstract · linework · wave",
    },
    {
      id: "proof",
      label: "Proof",
      start: (baseline ? 542 : 392) + write,
      duration: 114,
      parents: ["caption", "tags"],
      input: "Caption and tags",
      output: "Proof saved to the sample run.",
    },
  ];
}

function captionGraph(
  spans: () => Step[],
  state: (s: Step) => GraphNode["state"],
) {
  const nodes = createMemo<GraphNode[]>(() =>
    spans().map((s) => ({
      id: s.id,
      label: s.label,
      get state() {
        return state(s);
      },
      detail: s.duration + " ms",
    })),
  );
  const edges = createMemo(() =>
    spans().flatMap((s) => s.parents.map((from) => ({ from, to: s.id }))),
  );

  return { nodes, edges };
}
export function CaptionStudy() {
  const trace = steps(runs[1]);
  const { nodes, edges } = captionGraph(
    () => trace,
    () => "done",
  );
  const [current, select] = createSignal("caption");
  const step = createMemo(() => trace.find((s) => s.id === current())!);
  return (
    <section class="study" aria-label="Caption study">
      <div class="bar">
        <h2>
          Inside a caption<span class="period">.</span>
        </h2>
        <a class="op-button" data-tone="primary" href="#lab">
          Open run explorer <Icon name="arrow" />
        </a>
      </div>
      <div class="study-grid">
        <div class="study-proof">
          <Print index={0} />
          <FrostPanel blur={14}>
            <div class="op-meta">
              {step().label}　/　{step().duration} ms
            </div>
            <div role="status">
              <Show when={step()} keyed>
                {(s) => <div data-fade>{s.output}</div>}
              </Show>
            </div>
          </FrostPanel>
        </div>
        <div>
          <NetworkGraph
            label="Afterimage / Synthetic run 042"
            nodes={nodes()}
            edges={edges()}
            value={current()}
            onChange={select}
          />
          <p>
            Choose a step to see its output on the print. Open the run explorer
            to replay the sequence and compare captions.
          </p>
        </div>
      </div>
    </section>
  );
}

export function Lab() {
  const [version, setVersion] = createSignal(1);
  const run = () => runs[version()];
  const spans = createMemo(() => steps(run()));
  const end = createMemo(() =>
    Math.max(...spans().map((s) => s.start + s.duration)),
  );
  const [time, setTime] = createSignal(end());
  const [selected, select] = createSignal("caption");
  const [criterion, setCriterion] = createSignal(0);
  const [playing, setPlaying] = createSignal(false);
  const step = createMemo(() => spans().find((s) => s.id === selected())!);
  let frame = 0;
  function pause() {
    cancelAnimationFrame(frame);
    setPlaying(false);
  }
  function replay() {
    if (playing()) {
      pause();
      return;
    }
    if (time() >= end()) setTime(0);
    const start = performance.now() - time() * 3;
    setPlaying(true);
    const tick = (now: number) => {
      setTime(Math.min(end(), Math.max(0, Math.round((now - start) / 3))));
      if (time() < end()) frame = requestAnimationFrame(tick);
      else pause();
    };
    frame = requestAnimationFrame(tick);
  }
  onCleanup(pause);
  function view(i: number) {
    pause();
    setVersion(i);
    setTime(end());
  }
  const state = (s: Step) =>
    time() >= s.start + s.duration
      ? "done"
      : time() < s.start
        ? "idle"
        : "running";
  const { nodes, edges } = captionGraph(spans, state);
  const meter = createMemo(() =>
    sections.map((label, i) => ({ label, tokens: run().tokens[i] })),
  );
  const rows = runs.map((r) => ({
    id: r.id,
    label: r.label,
    scores: r.scores,
  }));
  return (
    <div class="lab">
      <div class="bar page-title">
        <div>
          <div class="op-meta">Caption study / Synthetic run {run().id}</div>
          <h1>
            Run explorer<span class="period">.</span>
          </h1>
        </div>
        <div class="op-row">
          <div class="band" role="group" aria-label="Run version">
            <For each={runs}>
              {(r, i) => (
                <button
                  aria-pressed={version() === i()}
                  onClick={() => view(i())}
                >
                  {r.label}
                </button>
              )}
            </For>
          </div>
          <Button tone="primary" onClick={replay}>
            <Icon name={playing() ? "pause" : "play"} size={15} />
            {playing() ? "Pause" : time() === end() ? "Replay" : "Resume"}
          </Button>
        </div>
      </div>
      <div class="lab-grid">
        <section class="lab-map">
          <NetworkGraph
            label="Execution graph"
            nodes={nodes()}
            edges={edges()}
            value={selected()}
            onChange={select}
          />
          <div class="scrubber">
            <span>{time()} ms</span>
            <input
              aria-label="Run playhead"
              aria-valuetext={time() + " milliseconds"}
              type="range"
              min="0"
              max={end()}
              value={time()}
              onInput={(e) => {
                pause();
                setTime(e.currentTarget.valueAsNumber);
              }}
            />
            <span>{end()} ms</span>
          </div>
        </section>
        <aside class="lab-inspector" aria-label="Step inspector">
          <div class="lab-art">
            <Print index={0} />
            <div>
              <span class="op-meta">
                Step {spans().indexOf(step()) + 1} / {spans().length}
              </span>
              <h2>{step().label}</h2>
              <span class="step-state" data-state={state(step())}>
                {state(step())} · {step().duration} ms
              </span>
            </div>
          </div>
          <Show when={step()} keyed>
            {(s) => (
              <dl class="step-copy">
                <dt>Input</dt>
                <dd>{s.input}</dd>
                <dt>Output</dt>
                <dd>
                  {state(s) === "done"
                    ? s.output
                    : state(s) === "running"
                      ? "In progress…"
                      : "Waiting for input"}
                </dd>
              </dl>
            )}
          </Show>
          <details>
            <summary>Span JSON</summary>
            <pre tabIndex={0}>
              {JSON.stringify(
                {
                  id: step().id,
                  parents: step().parents,
                  startMs: step().start,
                  durationMs: step().duration,
                },
                null,
                2,
              )}
            </pre>
          </details>
        </aside>
        <TraceWaterfall
          label="Timing"
          spans={spans()}
          value={selected()}
          onChange={select}
          elapsed={time()}
        />
        <ContextMeter label="Token budget" sections={meter()} limit={8192} />
        <EvalMatrix
          label="Evaluation results"
          columns={labels}
          rows={rows}
          value={{ row: run().id, column: criterion() }}
          onChange={(id, column) => {
            view(runs.findIndex((r) => r.id === id));
            setCriterion(column);
          }}
        />
        <section class="lab-note">
          <strong>
            {run().label} · {labels[criterion()]}
          </strong>
          <p>{run().notes[criterion()]}</p>
          <a href="#components">
            Browse components <Icon name="arrow" size={15} />
          </a>
        </section>
      </div>
    </div>
  );
}
