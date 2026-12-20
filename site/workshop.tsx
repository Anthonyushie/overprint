import { dialogTrigger } from "./dialog-trigger";
import { createSignal, For, Show } from "solid-js";
import { Button, Icon, Row, Chart, Dialog, Stack, Notice } from "../src/solid";
import { Print } from "./art";
const events = [
  ["09:30", "Shape and countershape", "Cut paper", "Form"],
  ["11:00", "A second impression", "Letterpress", "Print"],
  ["13:30", "Building a repeat", "Pattern", "Form"],
  ["15:00", "Overlapping colour", "Screenprint", "Print"],
  ["16:30", "Folding a signature", "Book arts", "Form"],
];
export function Workshop() {
  const [filter, setFilter] = createSignal("All");
  const [saved, setSaved] = createSignal<string[]>([]);
  const [open, setOpen] = createSignal(false);
  const shown = () =>
    events.filter((e) => filter() === "All" || e[3] === filter());
  return (
    <>
      <div class="studio">
        <div>
          <div class="op-meta">Saturday　/　12 June 2027</div>
          <h1>
            Open studio<span class="period">.</span>
          </h1>
          <p>
            A day of hands-on workshops at Paper Hall. Build a programme for the
            day.
          </p>
          <Button tone="primary" {...dialogTrigger(() => setOpen(true))}>
            <Icon name="calendar" /> My day ({saved().length})
          </Button>
        </div>
        <Print index={2} />
      </div>
      <div class="bar">
        <h2>Workshops</h2>
        <Row>
          <For each={["All", "Form", "Print"]}>
            {(k) => (
              <Button
                aria-pressed={filter() === k}
                onClick={() => setFilter(k)}
              >
                {k}
              </Button>
            )}
          </For>
        </Row>
      </div>
      <For each={shown()}>
        {([time, name, format]) => (
          <div class="event">
            <span class="op-meta">{time}</span>
            <strong>{name}</strong>
            <span class="op-help">{format}</span>
            <Button
              aria-label={(saved().includes(time) ? "Remove " : "Add ") + name}
              aria-pressed={saved().includes(time)}
              onClick={() =>
                setSaved((old) =>
                  old.includes(time)
                    ? old.filter((v) => v !== time)
                    : [...old, time],
                )
              }
            >
              <Icon name={saved().includes(time) ? "check" : "plus"} />
              {saved().includes(time) ? "Added" : "Add"}
            </Button>
          </div>
        )}
      </For>
      <Show when={open()}>
        <Dialog title="My day" open onClose={() => setOpen(false)}>
          <Stack>
            <Show
              when={saved().length}
              fallback={
                <Notice>Your day is empty. Add a workshop to begin.</Notice>
              }
            >
              <For each={events.filter((e) => saved().includes(e[0]))}>
                {(e) => (
                  <Row>
                    <span class="op-meta">{e[0]}</span>
                    {e[1]}
                  </Row>
                )}
              </For>
              <Chart
                label="Sessions selected"
                unit="per session"
                points={events.map((e) => ({
                  label: e[0],
                  value: +saved().includes(e[0]),
                }))}
              />
            </Show>
          </Stack>
        </Dialog>
      </Show>
    </>
  );
}
