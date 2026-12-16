import { createSignal, For, onCleanup, Show } from "solid-js";
import { Button, Icon, Notice, Row } from "../src/solid";
import { Print } from "./art";
const tracks = [
  {
    name: "Soft focus",
    by: "West Loop",
    notes: [57, 60, 64, 69, 67, 64, 62, 60],
  },
  {
    name: "Salt flats",
    by: "Ines Vale",
    notes: [62, 65, 69, 72, 77, 72, 69, 67],
  },
  {
    name: "Brass line",
    by: "Half Moon",
    notes: [50, 57, 62, 66, 69, 66, 71, 69],
  },
  {
    name: "Two windows",
    by: "Iris Four",
    notes: [60, 67, 69, 64, 72, 67, 64, 62],
  },
];
export function Listening() {
  const [index, setIndex] = createSignal(0);
  const [playing, setPlaying] = createSignal(false);
  const [error, setError] = createSignal(false);
  const [progress, setProgress] = createSignal(0);
  let ctx: AudioContext | undefined,
    frame = 0;
  function stop() {
    cancelAnimationFrame(frame);
    if (ctx) void ctx.close();
    ctx = undefined;
    setPlaying(false);
    setProgress(0);
  }
  onCleanup(stop);
  async function play() {
    if (ctx) {
      stop();
      return;
    }
    try {
      setError(false);
      const engine = (ctx = new AudioContext());
      await engine.resume();
      if (engine !== ctx) return;
      const start = engine.currentTime;
      tracks[index()].notes.forEach((note, i) => {
        const oscillator = engine.createOscillator(),
          gain = engine.createGain(),
          t = start + i * 0.48;
        oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.075, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
        oscillator.connect(gain).connect(engine.destination);
        oscillator.start(t);
        oscillator.stop(t + 0.63);
      });
      setPlaying(true);
      function tick() {
        if (ctx !== engine) return;
        const amount = (engine.currentTime - start) / 4;
        if (amount >= 1) {
          stop();
          return;
        }
        setProgress(amount);
        frame = requestAnimationFrame(tick);
      }
      tick();
    } catch {
      stop();
      setError(true);
    }
  }
  return (
    <div class="listening">
      <div class="sleeve">
        <div class="vinyl" />
        <Show keyed when={{ i: index() }}>
          {(t) => <Print index={t.i + 1} />}
        </Show>
      </div>
      <section>
        <div class="op-meta">Listening room　 /　 Four short pieces</div>
        <h1>
          Side B<span class="period">.</span>
        </h1>
        <div class="playlist">
          <For each={tracks}>
            {(track, i) => (
              <button
                class="track"
                aria-pressed={index() === i()}
                onClick={() => {
                  stop();
                  setIndex(i());
                }}
              >
                <span class="op-meta">0{i() + 1}</span>
                <strong>{track.name}</strong>
                <span>{track.by}</span>
              </button>
            )}
          </For>
        </div>
        <div class="wave" aria-hidden="true">
          <For each={Array.from({ length: 64 }, (_, i) => i)}>
            {(i) => (
              <i
                style={{
                  height:
                    Math.round(
                      11 +
                        84 *
                          Math.abs(
                            Math.sin(i * 0.32) * Math.cos(i * 0.11 + index()),
                          ),
                    ) + "%",
                  background:
                    i / 64 < progress() ? "var(--op-action)" : "var(--op-ink)",
                }}
              />
            )}
          </For>
        </div>
        <Row>
          <Button tone="primary" onClick={play}>
            <Icon name={playing() ? "pause" : "play"} />
            {playing() ? "Stop preview" : "Play preview"}
          </Button>
          <span class="op-meta">00:04　/　{tracks[index()].name}</span>
        </Row>
        <Show when={error()}>
          <Notice status="error">
            Audio unavailable. Allow playback and try again.
          </Notice>
        </Show>
      </section>
    </div>
  );
}
