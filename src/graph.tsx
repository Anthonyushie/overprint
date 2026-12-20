import {
  For,
  Show,
  createMemo,
  createSignal,
  createUniqueId,
  onCleanup,
} from "solid-js";
import { arrange, connector, tile, type GraphEdge } from "./graph-layout.js";
export type { GraphEdge };
export type GraphNode = {
  id: string;
  label: string;
  detail?: string;
  state?: "idle" | "running" | "done" | "failed";
};
const marks = { idle: "○", running: "◉", done: "✓", failed: "!" };
export function NetworkGraph(p: {
  label: string;
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
  value?: string;
  onChange?: (id: string) => void;
  layout?: "flow" | "orbit";
}) {
  let viewport!: HTMLDivElement;
  const marker = createUniqueId();
  const [width, setWidth] = createSignal(720);
  const [zoom, setZoom] = createSignal<number>();
  const [orbit, setOrbit] = createSignal(p.layout === "orbit");
  const [choice, setChoice] = createSignal<string>();
  const [hover, setHover] = createSignal<string>();
  const ids = createMemo(() => p.nodes.map((n) => n.id));
  const index = createMemo(() => new Map(p.nodes.map((n) => [n.id, n])));
  const vertical = createMemo(() => width() < 540);
  const graph = createMemo(() => arrange(ids(), p.edges, orbit(), vertical()));
  const circular = () => orbit() || !!graph().cyclic;
  const active = createMemo(
    () => index().get(p.value ?? choice() ?? "") ?? p.nodes[0],
  );
  const focus = createMemo(() => hover() ?? active()?.id);
  const scale = () =>
    zoom() ?? Math.min(1.12, Math.max(0.72, width() / (graph().width || 1)));
  const node = (id: string) => index().get(id)!;
  const pos = (id: string) => graph().points!.get(id)!;
  const connected = (edge: GraphEdge) =>
    edge.from === focus() || edge.to === focus();
  function observeViewport(element: HTMLDivElement) {
    viewport = element;
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      // Changing orientation can resize this same viewport vertically.
      // Commit the new layout outside the observer delivery cycle.
      cancelAnimationFrame(frame);
      const next = entry.contentRect.width;
      if (next !== width()) frame = requestAnimationFrame(() => setWidth(next));
    });
    observer.observe(element);
    onCleanup(() => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    });
  }
  function select(id: string) {
    setChoice(id);
    p.onChange?.(id);
  }
  function move(e: KeyboardEvent, i: number) {
    const step = (
      { ArrowLeft: -1, ArrowUp: -1, ArrowDown: 1, ArrowRight: 1 } as Record<
        string,
        number
      >
    )[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (i + step + ids().length) % ids().length;
    setHover();
    select(ids()[next]);
    viewport.querySelectorAll<HTMLButtonElement>("button")[next].focus();
  }
  function fit() {
    setZoom();
    viewport.scrollTo(0, 0);
  }
  function resize(delta: number) {
    setZoom(Math.min(2, Math.max(0.5, +(scale() + delta).toFixed(2))));
  }
  function drag(e: PointerEvent & { currentTarget: HTMLDivElement }) {
    if (
      e.pointerType !== "mouse" ||
      e.button !== 0 ||
      (e.target as Element).closest("button")
    )
      return;
    const view = e.currentTarget;
    view.setPointerCapture(e.pointerId);
    const x = view.scrollLeft + e.clientX,
      y = view.scrollTop + e.clientY;
    view.onpointermove = (event) =>
      view.scrollTo(x - event.clientX, y - event.clientY);
    view.onlostpointercapture = () => {
      view.onpointermove = null;
      view.onlostpointercapture = null;
    };
  }
  return (
    <div class="op-network" role="group" aria-label={p.label}>
      <Show
        when={!graph().error && p.nodes.length > 0}
        fallback={
          <p role="status">{graph().error ?? "No nodes to display."}</p>
        }
      >
        <div class="op-net-bar">
          <strong>{p.label}</strong>
          <div>
            <Show when={!graph().cyclic} fallback={<span>Cycle · Orbit</span>}>
              <button
                type="button"
                aria-pressed={!orbit()}
                onClick={() => {
                  setOrbit(false);
                  fit();
                }}
              >
                Flow
              </button>
              <button
                type="button"
                aria-pressed={orbit()}
                onClick={() => {
                  setOrbit(true);
                  fit();
                }}
              >
                Orbit
              </button>
            </Show>
            <button
              type="button"
              disabled={scale() <= 0.5}
              aria-label="Zoom out"
              onClick={() => resize(-0.2)}
            >
              −
            </button>
            <button type="button" onClick={fit} title="Reset zoom">
              Reset
            </button>
            <button
              type="button"
              disabled={scale() >= 2}
              aria-label="Zoom in"
              onClick={() => resize(0.2)}
            >
              +
            </button>
          </div>
        </div>
        <div class="op-net-viewport" ref={observeViewport} onPointerDown={drag}>
          <div
            class="op-net-size"
            style={{
              width: graph().width! * scale() + "px",
              height: graph().height! * scale() + "px",
            }}
          >
            <div
              class="op-net-plane"
              style={{
                width: graph().width + "px",
                height: graph().height + "px",
                transform: "scale(" + scale() + ")",
              }}
            >
              <svg width="100%" height="100%" aria-hidden="true">
                <defs>
                  <marker
                    id={marker}
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M0 0L8 4L0 8Z" fill="var(--op-ink)" />
                  </marker>
                </defs>
                <For each={p.edges}>
                  {(edge) => (
                    <path
                      class="op-link"
                      data-lit={connected(edge)}
                      data-running={node(edge.to).state === "running"}
                      d={connector(
                        pos(edge.from),
                        pos(edge.to),
                        circular(),
                        vertical(),
                      )}
                      marker-end={"url(#" + marker + ")"}
                    />
                  )}
                </For>
              </svg>
              <For each={ids()}>
                {(id, i) => {
                  const item = () => node(id);
                  return (
                    <button
                      type="button"
                      class="op-node"
                      aria-pressed={id === active().id}
                      data-state={item().state ?? "idle"}
                      style={{
                        left: pos(id).x - tile.w / 2 + "px",
                        top: pos(id).y - tile.h / 2 + "px",
                        width: tile.w + "px",
                        height: tile.h + "px",
                        "animation-delay": Math.min(i() * 32, 260) + "ms",
                      }}
                      title={item().label}
                      aria-description={
                        item().detail ? (item().state ?? "idle") : undefined
                      }
                      onPointerEnter={() => setHover(id)}
                      onPointerLeave={() => setHover()}
                      onClick={() => select(id)}
                      onKeyDown={(e) => move(e, i())}
                    >
                      <span aria-hidden="true">
                        {marks[item().state ?? "idle"]}
                      </span>
                      <b>{item().label}</b>
                      <small>{item().detail ?? item().state ?? "idle"}</small>
                    </button>
                  );
                }}
              </For>
            </div>
          </div>
        </div>
        <details class="op-net-summary">
          <summary>
            {active().label} · {active().state ?? "idle"} · Connections
          </summary>
          <ul>
            <For
              each={p.edges.filter(
                (e) => e.from === active().id || e.to === active().id,
              )}
              fallback={<li>No connections</li>}
            >
              {(edge) => (
                <li>
                  {node(edge.from).label} → {node(edge.to).label}
                  {edge.label ? " · " + edge.label : ""}
                </li>
              )}
            </For>
          </ul>
        </details>
      </Show>
    </div>
  );
}
