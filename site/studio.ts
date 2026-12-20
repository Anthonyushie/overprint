import { createMemo, createSignal } from "solid-js";
export const stages = ["Queued", "Printing", "Finishing", "Complete"] as const;
export const papers = ["Cotton 300", "Ivory 240", "Kraft 180", "Linen 250"];
const calendar = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
export const jobDate = (age: number) =>
  calendar.format(Date.UTC(2027, 5, 12 - age));
export type Job = {
  id: number;
  title: string;
  paper: string;
  sheets: number;
  stage: string;
  age: number;
};
export const stageOrder = (j: Job) =>
  stages.findIndex((stage) => stage === j.stage);
export function summarize(jobs: readonly Job[], period: number) {
  // Oldest first, with the previous period directly before the current one.
  const days = Array.from({ length: period * 2 }, () => ({
    sheets: 0,
    booked: 0,
    completed: 0,
    large: 0,
  }));
  const counts = stages.map(() => 0);
  for (const j of jobs) {
    const day = days[days.length - 1 - j.age];
    if (!day) continue;
    day.sheets += j.sheets;
    day.booked++;
    if (j.stage === "Complete") day.completed++;
    if (j.sheets >= 500) day.large++;
    if (j.age < period) {
      const stage = stageOrder(j);
      if (stage >= 0) counts[stage]++;
    }
  }
  return { days, counts };
}

const names = [
  "Afterimage",
  "Soft focus",
  "Fold studies",
  "Orbit No. 3",
  "In bloom",
  "West loop",
  "Salt flats",
  "Paper cuts",
  "Even tide",
  "New patterns",
  "Side B",
  "Counterform",
];
const initial = () => {
  const rows: Job[] = [];
  for (let age = 59; age >= 0; age--) {
    const runs = [
      6, 4, 7, 5, 3, 5, 6, 4, 3, 5, 4, 6, 3, 4, 4, 5, 3, 5, 3, 6, 2, 4, 4, 3, 6,
      3, 4, 2, 3, 4, 2,
    ][age % 31];
    for (let i = 0; i < runs; i++) {
      const n = rows.length;
      rows.push({
        id: 4100 + n,
        title: names[n % names.length],
        paper: papers[(i + age) % papers.length],
        sheets: 50 * (2 + ((5 * i + age * age + age * 2 + 3) % 15)),
        age,
        stage: stages[age > 3 ? 3 : (i + age) % 4],
      });
    }
  }
  return rows.reverse();
};
export function createStudio(notify: (message: string) => void) {
  const [jobs, setJobs] = createSignal(initial());
  const [stock, setStock] = createSignal([1640, 880, 240, 1210]);
  const [events, setEvents] = createSignal(
    jobs()
      .slice(0, 6)
      .map((job, i) => ({
        time: "12 Jun · " + (12 - i) + ":00 UTC",
        label: "#" + job.id + " " + job.title + " · " + job.stage,
      })),
  );
  const [editing, setEditing] = createSignal<Job>();
  const [stage, setStage] = createSignal("");
  const [search, setSearch] = createSignal("");
  const [period, setPeriod] = createSignal(14);
  const openJobs = createMemo(
    () => jobs().filter((j) => j.stage !== stages[3]).length,
  );
  function record(label: string) {
    notify(label);
    setEvents((old) => [
      { time: "This session · " + (old.length - 5), label },
      ...old,
    ]);
  }
  function edit(job?: Job) {
    setEditing(
      job ?? {
        id: jobs()[0].id + 1,
        title: "",
        age: 0,
        sheets: 100,
        stage: stages[0],
        paper: papers[0],
      },
    );
  }
  function save(job: Job) {
    const exists = jobs().some((j) => j.id === job.id);
    setJobs((old) =>
      exists ? old.map((j) => (j.id === job.id ? job : j)) : [job, ...old],
    );
    record(
      (exists ? "Updated" : "Created") +
        " #" +
        job.id +
        " " +
        job.title +
        " · " +
        job.sheets +
        " sheets · " +
        job.stage,
    );
    if (!exists) {
      setStage("");
      setSearch("");
    }
    setEditing();
  }
  function update(ids: number[], stage: string) {
    setJobs((old) =>
      old.map((j) => (ids.includes(j.id) ? { ...j, stage } : j)),
    );
    record("Moved " + ids.map((id) => "#" + id).join(", ") + " to " + stage);
  }
  function restock(index: number) {
    setStock((old) =>
      old.map((level, i) => (index === i ? level + 500 : level)),
    );
    record("Received 500 sheets of " + papers[index]);
  }
  return {
    jobs,
    openJobs,
    stock,
    events,
    editing,
    setEditing,
    edit,
    save,
    update,
    restock,
    stage,
    setStage,
    search,
    setSearch,
    period,
    setPeriod,
  };
}
export type Studio = ReturnType<typeof createStudio>;
