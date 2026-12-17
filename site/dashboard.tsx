import { dialogTrigger } from "./dialog-trigger";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Index,
  Show,
  Match,
  onCleanup,
  Switch,
} from "solid-js";
import {
  Button,
  Chart,
  Drawer,
  Icon,
  Input,
  Meter,
  LiveRegion,
  Notice,
  Pagination,
  Row,
  Select,
  Sparkline,
  Stack,
  Timeline,
} from "../src/solid";
import { Print } from "./art";
import { jobDate, papers, stages, type Studio, type Job } from "./studio";
const fmt = (n: number) => n.toLocaleString("en-US");
const options = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value }));
const metrics = [
  {
    name: "Sheets",
    color: "cyan",
    measure: (rows: Job[]) => rows.reduce((s, r) => s + r.sheets, 0),
  },
  {
    name: "Jobs booked",
    color: "violet",
    measure: (rows: Job[]) => rows.length,
  },
  {
    name: "Completed",
    color: "good",
    measure: (rows: Job[]) => rows.filter((r) => r.stage === "Complete").length,
  },
  {
    name: "Large runs",
    color: "orange",
    measure: (rows: Job[]) => rows.filter((r) => r.sheets >= 500).length,
  },
];
const colors = ["orange", "cyan", "violet", "green"];
const ink = (i: number) => "var(--op-" + colors[i] + ")";
function Band(p: {
  label: string;
  choices: string[];
  value: string;
  select: (v: string) => void;
}) {
  return (
    <div class="band" role="group" aria-label={p.label}>
      <For each={p.choices}>
        {(name) => (
          <button
            aria-pressed={p.value === name}
            onClick={() => p.select(name)}
          >
            {name}
          </button>
        )}
      </For>
    </div>
  );
}
function delta(n: number | null) {
  return n === null ? "New" : (n > 0 ? "↗ +" : n < 0 ? "↘ " : "→ ") + n + "%";
}
function Insights(p: { studio: Studio; press: boolean }) {
  const s = p.studio;
  const [metric, setMetric] = createSignal(0);
  const [selectedMode, setMode] = createSignal<string>();
  const mode = () => selectedMode() ?? (p.press ? "Bars" : "Line");
  const days = createMemo(() =>
    Array.from({ length: s.period() * 2 }, (_, i) =>
      s.jobs().filter((j) => j.age === i),
    ).reverse(),
  );
  const rows = createMemo(() =>
    metrics.map((m) => {
      const all = days().map(m.measure);
      const values = all.slice(s.period());
      const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
      const total = sum(values),
        prev = sum(all) - total;
      const change = prev ? Math.round((100 * (total - prev)) / prev) : null;
      const points = values.map((value, i) => ({
        label: jobDate(s.period() - 1 - i),
        value,
        previous: all[i],
      }));
      return { ...m, values, total, change, points };
    }),
  );
  const plot = () => rows()[metric()];
  const counts = createMemo(() =>
    stages.map(
      (stage) =>
        s.jobs().filter((j) => j.age < s.period() && j.stage === stage).length,
    ),
  );
  const total = () => counts().reduce((a, b) => a + b, 0);
  const [hover, setHover] = createSignal<number>();
  return (
    <>
      <div class="metrics" role="group" aria-label="Choose a metric to chart">
        <Index each={rows()}>
          {(m, i) => (
            <button
              class="stat sheet"
              aria-pressed={metric() === i}
              onClick={() => setMetric(i)}
              style={{ "--series": "var(--op-" + m().color + ")" }}
            >
              <span>{m().name}</span>
              <strong>{fmt(m().total)}</strong>
              <small data-down={(m().change ?? 0) < 0}>
                {delta(m().change)} <span>vs prior {s.period()}d</span>
              </small>
              <Sparkline
                label={m().name + " in the last " + s.period() + " days"}
                values={m().values}
              />
            </button>
          )}
        </Index>
      </div>
      <div class="visuals">
        <section class="chart-panel sheet">
          <div class="bar">
            <h2>{plot().name} per day</h2>
            <Band
              label="Chart type"
              choices={["Line", "Bars"]}
              value={mode()}
              select={setMode}
            />
          </div>
          <Chart
            legend={
              <span class="chart-key">
                <span>Current</span>
                <span>Previous {s.period()} days</span>
              </span>
            }
            mode={mode() === "Line" ? "line" : "bar"}
            label={plot().name}
            unit={metric() === 0 ? "sheets" : "jobs"}
            points={plot().points}
          />
          <Show when={metric() === 3}>
            <p class="op-help">Large runs have at least 500 sheets.</p>
          </Show>
        </section>
        <section class="sheet breakdown">
          <h2>Job status</h2>
          <Show when={p.press}>
            <div class="impressions" aria-hidden="true">
              <For each={stages}>
                {(stage, i) => (
                  <For
                    each={Array.from({ length: counts()[i()] }, (_, k) => k)}
                  >
                    {(k) => (
                      <i
                        data-dim={
                          (hover() !== undefined && hover() !== i()) ||
                          (hover() === undefined &&
                            !!s.stage() &&
                            s.stage() !== stage)
                        }
                        style={{
                          background: ink(i()),
                          "animation-delay": Math.min(250, k * 6) + "ms",
                        }}
                      />
                    )}
                  </For>
                )}
              </For>
            </div>
            <p class="op-help">{total()} jobs · one mark per job</p>
          </Show>
          <Show when={!p.press}>
            <div class="donut">
              <svg aria-hidden="true" viewBox="0 0 120 120">
                <For each={counts()}>
                  {(count, i) => {
                    const size = () => (100 * count) / total();
                    const offset = () =>
                      (-100 *
                        counts()
                          .slice(0, i())
                          .reduce((a, b) => a + b, 0)) /
                      total();
                    return (
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        pathLength="100"
                        fill="none"
                        stroke={ink(i())}
                        stroke-width={hover() === i() ? 17 : 13}
                        stroke-dasharray={Math.max(0, size() - 0.85) + " 100"}
                        stroke-dashoffset={offset()}
                        transform="rotate(-90 60 60)"
                      />
                    );
                  }}
                </For>
              </svg>
              <div>
                <strong>
                  {hover() === undefined ? total() : counts()[hover()!]}
                </strong>
                <span>
                  {hover() === undefined ? "Total jobs" : stages[hover()!]}
                </span>
              </div>
            </div>
          </Show>
          <div class="key-list">
            <For each={stages}>
              {(stage, i) => (
                <button
                  aria-pressed={s.stage() === stage}
                  onPointerEnter={() => setHover(i())}
                  onPointerLeave={() => setHover(undefined)}
                  onFocus={() => setHover(i())}
                  onBlur={() => setHover(undefined)}
                  onClick={() => {
                    s.setSearch("");
                    s.setStage(s.stage() === stage ? "" : stage);
                    document.getElementById("queue")?.focus();
                  }}
                >
                  <i style={{ background: ink(i()) }} />
                  {stage}
                  <b>{counts()[i()]}</b>
                </button>
              )}
            </For>
          </div>
        </section>
        <Show when={p.press}>
          <section class="stock-note">
            <div class="bar">
              <h2>Paper on hand</h2>
              <a href="#stock">Inventory ↗</a>
            </div>
            <For each={papers}>
              {(name, i) => (
                <div class="stock-level">
                  <span>{name}</span>
                  <span class="level">
                    <i style={{ width: s.stock()[i()] / 25 + "%" }} />
                  </span>
                  <b>{fmt(s.stock()[i()])}</b>
                </div>
              )}
            </For>
            <p class="op-help">Sheets per stock · capacity 2,500</p>
          </section>
        </Show>
      </div>
    </>
  );
}

function download(rows: Job[]) {
  const cells = [
    ["Job", "Title", "Date", "Paper", "Sheets", "Status"],
    ...rows.map((j) => [
      j.id,
      j.title,
      jobDate(j.age) + " 2027",
      j.paper,
      j.sheets,
      j.stage,
    ]),
  ];
  const csv = cells
    .map((row) =>
      row
        .map((value) => {
          const text = String(value);
          const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text;
          return '"' + safe.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.download = "print-jobs.csv";
  a.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const stageOrder = (j: Job) => stages.findIndex((stage) => stage === j.stage);
const byColumn = {
  id: (a: Job, b: Job) => a.id - b.id,
  paper: (a: Job, b: Job) => a.paper.localeCompare(b.paper, "en"),
  age: (a: Job, b: Job) => b.age - a.age,
  sheets: (a: Job, b: Job) => a.sheets - b.sheets,
  stage: (a: Job, b: Job) => stageOrder(a) - stageOrder(b),
};
type Column = keyof typeof byColumn;

function Queue(p: { studio: Studio; recent: boolean }) {
  const s = p.studio;
  const [sort, setSort] = createSignal<{ key: Column; descending: boolean }>({
    key: "id",
    descending: true,
  });
  const [page, setPage] = createSignal(1);
  const [selected, setSelected] = createSignal<number[]>([]);
  const [move, setMove] = createSignal<string>(stages[1]);
  let queue!: HTMLElement;
  let viewport!: HTMLDivElement;
  const [atEnd, setAtEnd] = createSignal(false);
  function measureColumns() {
    setAtEnd(
      viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 1,
    );
  }
  function panColumns() {
    const key = viewport.querySelector<HTMLElement>(".op-key")!;
    viewport.scrollTo({
      left: atEnd()
        ? 0
        : viewport.scrollLeft + viewport.clientWidth - key.offsetWidth,
    });
  }
  function finishSelection() {
    setSelected([]);
    // Moving the last matching job out of a filter removes the table.
    const target =
      queue.querySelector<HTMLInputElement>("thead input") ??
      queue.querySelector<HTMLInputElement>('input[type="search"]');
    target?.focus({ preventScroll: true });
  }
  const filtered = createMemo(() => {
    const { key, descending } = sort();
    const query = s.search().trim().toLowerCase();
    return s
      .jobs()
      .filter(
        (j) =>
          (!p.recent || j.age < s.period()) &&
          (!s.stage() || j.stage === s.stage()) &&
          [j.title, "#" + j.id, j.paper]
            .join(" ")
            .toLowerCase()
            .includes(query),
      )
      .sort((a, b) => byColumn[key](a, b) * (descending ? -1 : 1));
  });
  const limit = () => (p.recent ? 6 : 12);
  const pages = () => Math.ceil(filtered().length / limit());
  const rows = createMemo(() =>
    filtered().slice((page() - 1) * limit(), page() * limit()),
  );
  createEffect(() => {
    filtered();
    setPage(1);
  });
  createEffect(() => {
    rows();
    setSelected([]);
  });
  const clear = () => {
    s.setSearch("");
    s.setStage("");
  };
  const heading = (key: Column, label: string) => (
    <th
      scope="col"
      classList={{ "op-number": key === "sheets", "op-key": key === "id" }}
      aria-sort={
        sort().key === key
          ? sort().descending
            ? "descending"
            : "ascending"
          : undefined
      }
    >
      <button
        onClick={() => {
          setSort({
            key,
            descending:
              sort().key === key
                ? !sort().descending
                : key !== "paper" && key !== "stage",
          });
        }}
      >
        {label}
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        >
          <path
            d={
              sort().key === key
                ? "M8 2v12m-5-5 5 5 5-5"
                : "m5 6 3-3 3 3M5 10l3 3 3-3"
            }
          />
        </svg>
      </button>
    </th>
  );
  return (
    <section ref={queue} class="sheet queue" id="queue" tabIndex={-1}>
      <LiveRegion
        message={
          filtered().length +
          " matching jobs. " +
          selected().length +
          " selected."
        }
      />
      <div class="bar queue-heading" data-selecting={selected().length > 0}>
        <div class="queue-title">
          <h2>
            {p.recent ? "Recent jobs" : "All jobs"}{" "}
            <span>
              {selected().length
                ? selected().length + " selected"
                : filtered().length}
            </span>
          </h2>
          <Show when={filtered().length}>
            <button
              class="pan-columns"
              data-back={atEnd()}
              aria-label={atEnd() ? "First columns" : "More columns"}
              aria-controls="job-columns"
              onClick={panColumns}
            >
              <span>
                {atEnd() ? "First" : "More"}
                <span class="suffix"> columns</span>
              </span>
              <Icon name="arrow" size={15} />
            </button>
          </Show>
        </div>
        <Show
          when={selected().length}
          fallback={
            <div class="filters">
              <input
                class="op-input"
                type="search"
                aria-label="Search jobs"
                placeholder="Search…"
                value={s.search()}
                onInput={(e) => s.setSearch(e.currentTarget.value)}
              />
              <select
                class="op-input"
                aria-label="Filter by status"
                onChange={(e) => s.setStage(e.currentTarget.value)}
              >
                <option value="" selected={!s.stage()}>
                  All statuses
                </option>
                <For each={stages}>
                  {(stage) => (
                    <option selected={stage === s.stage()}>{stage}</option>
                  )}
                </For>
              </select>
              <Button
                class="export"
                aria-label="Export matching jobs as CSV"
                title="Export matching jobs as CSV"
                disabled={!filtered().length}
                onClick={() => download(filtered())}
              >
                <Icon name="download" size={16} />
                <span>CSV</span>
              </Button>
            </div>
          }
        >
          <div class="filters batch">
            <select
              class="op-input"
              aria-label="Move selected jobs to"
              onChange={(e) => setMove(e.currentTarget.value)}
            >
              <For each={stages}>
                {(stage) => (
                  <option selected={stage === move()}>{stage}</option>
                )}
              </For>
            </select>
            <Button
              tone="primary"
              onClick={() => {
                s.update(selected(), move());
                finishSelection();
              }}
            >
              Apply
            </Button>
            <Button tone="quiet" onClick={finishSelection}>
              Cancel
            </Button>
          </div>
        </Show>
      </div>
      <Show
        when={filtered().length}
        fallback={
          <div class="empty">
            No jobs match. <Button onClick={clear}>Clear filters</Button>
          </div>
        }
      >
        <div
          class="op-scroll"
          id="job-columns"
          ref={(node) => {
            viewport = node;
            const observer = new ResizeObserver(measureColumns);
            observer.observe(node);
            onCleanup(() => observer.disconnect());
          }}
          onScroll={measureColumns}
          tabIndex={0}
          role="region"
          aria-label="Print jobs"
        >
          <table class="op-table" aria-label="Print queue">
            <thead>
              <tr>
                <th scope="col">
                  <input
                    type="checkbox"
                    aria-label="Select page"
                    checked={selected().length === rows().length}
                    ref={(node) =>
                      createEffect(() => {
                        node.indeterminate =
                          selected().length > 0 &&
                          selected().length < rows().length;
                      })
                    }
                    onChange={(e) =>
                      setSelected(
                        e.currentTarget.checked ? rows().map((j) => j.id) : [],
                      )
                    }
                  />
                </th>
                {heading("id", "Job")}
                {heading("paper", "Paper")}
                {heading("age", "Booked")}
                {heading("sheets", "Sheets")}
                {heading("stage", "Status")}
              </tr>
            </thead>
            <tbody>
              <For each={rows()}>
                {(j) => (
                  <tr data-picked={selected().includes(j.id)}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={"Select job " + j.id}
                        checked={selected().includes(j.id)}
                        onChange={(e) =>
                          setSelected(
                            e.currentTarget.checked
                              ? [...selected(), j.id]
                              : selected().filter((n) => n !== j.id),
                          )
                        }
                      />
                    </td>
                    <th scope="row" class="op-key">
                      <button
                        class="job-name"
                        {...dialogTrigger(() => s.edit(j))}
                      >
                        <Print index={j.id % 15} />
                        <span>
                          {j.title}
                          <small>#{j.id}</small>
                        </span>
                      </button>
                    </th>
                    <td>{j.paper}</td>
                    <td>{jobDate(j.age)}</td>
                    <td class="op-number">{fmt(j.sheets)}</td>
                    <td>
                      <span
                        class="stage"
                        style={{
                          "--dot": ink(stageOrder(j)),
                        }}
                      >
                        {j.stage}
                      </span>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
        <div class="bar foot">
          <span>
            {(page() - 1) * limit() + 1}–
            {Math.min(page() * limit(), filtered().length)} of{" "}
            {filtered().length}
          </span>
          <Show when={pages() > 1}>
            <Pagination page={page()} total={pages()} onChange={setPage} />
          </Show>
        </div>
      </Show>
    </section>
  );
}
function Editor(p: { studio: Studio; job: Job }) {
  const [draft, set] = createSignal(p.job);
  const [touched, setTouched] = createSignal(false);
  const s = p.studio;
  const fresh = () => p.job.id > s.jobs()[0].id;
  return (
    <Drawer
      title={fresh() ? "New job" : "Job #" + p.job.id}
      open={true}
      onClose={() => s.setEditing()}
    >
      <form
        class="op-stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft().title.trim())
            s.save({ ...draft(), title: draft().title.trim() });
        }}
      >
        <div class="job-print">
          <Print index={p.job.id % 15} />
          <span class="op-meta">
            {jobDate(p.job.age)} 2027 · #{p.job.id}
          </span>
        </div>
        <Input
          label="Job title"
          onBlur={() => setTouched(true)}
          error={
            touched() && !draft().title.trim()
              ? "Enter a job title. Spaces alone are blank."
              : undefined
          }
          value={p.job.title}
          required
          maxLength={60}
          onInput={(e) => set({ ...draft(), title: e.currentTarget.value })}
        />
        <Input
          label="Sheets"
          help="Enter a whole number from 1 to 50,000."
          type="number"
          required
          min={1}
          max={50000}
          value={p.job.sheets}
          onInput={(e) =>
            set({ ...draft(), sheets: e.currentTarget.valueAsNumber })
          }
        />
        <Select
          label="Paper"
          options={options(papers)}
          value={draft().paper}
          onChange={(paper) => set({ ...draft(), paper })}
        />
        <Select
          label="Status"
          options={options(stages)}
          value={draft().stage}
          onChange={(stage) => set({ ...draft(), stage })}
        />
        <Row>
          <Button type="submit" disabled={!draft().title.trim()} tone="primary">
            {fresh() ? "Create job" : "Save changes"}
          </Button>
          <Button onClick={() => s.setEditing()}>Cancel</Button>
        </Row>
        <p class="op-help">This sample resets when you reload the page.</p>
      </form>
    </Drawer>
  );
}
export function Dashboard(p: { studio: Studio; page: string; press: boolean }) {
  const s = p.studio;
  const overview = () => p.page === "admin";
  const jobs = () => overview() || p.page === "jobs";
  return (
    <>
      <div class="bar page-title">
        <div>
          <div class="op-meta">
            Sample studio · {overview() ? jobDate(s.period() - 1) + " – " : ""}
            12 Jun 2027
          </div>
          <h1>
            {
              {
                admin: "Studio overview",
                jobs: "Print jobs",
                stock: "Paper stock",
                activity: "Activity",
              }[p.page]
            }
            <span class="period">.</span>
          </h1>
        </div>
        <Show when={jobs()}>
          <div class="period-select">
            <Show when={overview()}>
              <Band
                label="Reporting period"
                choices={["7D", "14D", "30D"]}
                value={s.period() + "D"}
                select={(v) => s.setPeriod(parseInt(v))}
              />
            </Show>
            <Button tone="primary" {...dialogTrigger(() => s.edit())}>
              <Icon name="plus" />
              New job
            </Button>
          </div>
        </Show>
      </div>
      <Show when={overview()}>
        <Insights studio={s} press={p.press} />
      </Show>
      <Switch>
        <Match when={jobs()}>
          <Queue studio={s} recent={overview()} />
        </Match>
        <Match when={p.page === "stock"}>
          <p>
            Counted sheets on hand. Record a delivery to update the inventory.
          </p>
          <div class="inventory">
            <For each={papers}>
              {(paper, i) => (
                <section class="sheet" aria-label={paper}>
                  <Stack>
                    <h2>{paper}</h2>
                    <Meter
                      label={paper + " sheets"}
                      value={s.stock()[i()]}
                      max={2500}
                    />
                    <Show when={s.stock()[i()] < 500}>
                      <Notice status="error">Less than one ream left.</Notice>
                    </Show>
                    <Button
                      aria-description={paper}
                      disabled={s.stock()[i()] > 2000}
                      onClick={() => s.restock(i())}
                    >
                      {s.stock()[i()] > 2000
                        ? "No room for a ream"
                        : "Receive 500 sheets"}
                    </Button>
                  </Stack>
                </section>
              )}
            </For>
          </div>
        </Match>
        <Match when={p.page === "activity"}>
          <section class="sheet">
            <h2>Studio log</h2>
            <Timeline label="Recent activity" events={s.events()} />
          </section>
        </Match>
      </Switch>
      <Show when={s.editing()} keyed>
        {(job) => <Editor job={job} studio={s} />}
      </Show>
    </>
  );
}
