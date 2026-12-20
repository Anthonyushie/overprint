import { dialogTrigger } from "./dialog-trigger";
import { createSignal, For, Show } from "solid-js";
import { Print } from "./art";
import { Button, Icon, Drawer, Row, Stack } from "../src/solid";
const works = [
  "Afterimage",
  "Daybreak",
  "Tiled garden",
  "Contour",
  "Solar return",
  "Soft grid",
];
export function Editions() {
  const [open, setOpen] = createSignal(false);
  const [id, setId] = createSignal(0);
  const [saved, setSaved] = createSignal<number[]>([]);
  const [filter, setFilter] = createSignal(false);
  function inspect(i: number) {
    setId(i);
    setOpen(true);
  }
  function toggle() {
    setSaved((old) =>
      old.includes(id()) ? old.filter((n) => n !== id()) : [...old, id()],
    );
  }
  return (
    <>
      <section class="cover">
        <div class="cover-text">
          <div class="op-meta">
            <span class="spot" />
            Studio collection　/　Vol. 01
          </div>
          <h1>
            Paper
            <br />
            Studies<span class="period">.</span>
          </h1>
          <p>
            Six limited editions exploring rhythm, shape and the friction
            between two inks.
          </p>
          <Row>
            <Button tone="primary" {...dialogTrigger(() => inspect(0))}>
              View featured print <Icon name="arrow" />
            </Button>
          </Row>
        </div>
        <button class="hero-art" {...dialogTrigger(() => inspect(0))}>
          <span class="poster">
            <span class="op-meta poster-label">
              <b>PS—01</b>
              <span>Series A / 06</span>
            </span>
            <Print index={0} />
            <span class="op-meta poster-label">
              <span>Afterimage</span>
              <span>420 × 594</span>
            </span>
          </span>
          <span class="art-burst">
            <span>
              01
              <br />/ 06
            </span>
          </span>
        </button>
      </section>
      <section aria-label="Print collection">
        <div class="bar">
          <h2>
            Print editions <sup>06</sup>
          </h2>
          <Button aria-pressed={filter()} onClick={() => setFilter(!filter())}>
            <Icon name="heart" /> Saved ({saved().length})
          </Button>
        </div>
        <div class="prints">
          <For
            each={works
              .map((name, i) => ({ name, i }))
              .filter(({ i }) => !filter() || saved().includes(i))}
            fallback={
              <p>
                No saved prints. Switch off Saved and choose a print to keep.
              </p>
            }
          >
            {(item) => (
              <button
                class="print-card"
                {...dialogTrigger(() => inspect(item.i))}
              >
                <Print index={item.i} />
                <span class="bar">
                  <strong>{item.name}</strong>
                  <span class="op-meta">A{item.i % 2 ? 3 : 2} ↗</span>
                </span>
              </button>
            )}
          </For>
        </div>
      </section>
      <Show when={open()}>
        <Drawer title={works[id()]} open onClose={() => setOpen(false)}>
          <Stack>
            <Print index={id()} />
            <div class="op-meta">
              Edition 0{id() + 1} of 06 · {id() % 2 ? "297 × 420" : "420 × 594"}{" "}
              mm
            </div>
            <p>
              Uncoated cotton stock · 240 gsm
              <br />
              Hand-numbered edition of 40.
            </p>
            <Button
              tone="primary"
              aria-pressed={saved().includes(id())}
              onClick={toggle}
            >
              <Icon name="heart" />
              {saved().includes(id()) ? "Remove from saved" : "Save print"}
            </Button>
          </Stack>
        </Drawer>
      </Show>
    </>
  );
}
