import { For, Show, createMemo, createSignal } from "solid-js";
import { Identity, type IdentityProps } from "./workspace.js";

export type Entity = IdentityProps & { id: string };
export type Relationship = {
  from: string;
  to: string;
  label?: string;
  weight?: number;
};

export function RelationshipGraph(p: {
  label: string;
  nodes: readonly Entity[];
  edges: readonly Relationship[];
  value?: string;
  onChange?: (id: string) => void;
}) {
  let status!: HTMLDivElement;
  const [matrix, setMatrix] = createSignal(false);
  const [selected, setSelected] = createSignal<string>();
  const network = createMemo(() => {
    const entities = new Map(p.nodes.map((n) => [n.id, n]));
    const links = new Map(
      [...entities.keys()].map((id) => [id, new Map<string, Relationship>()]),
    );
    const edges: Relationship[] = [];
    for (const e of p.edges) {
      const a = links.get(e.from),
        b = links.get(e.to);
      if (!a || !b || a === b || a.has(e.to)) continue;
      a.set(e.to, e);
      b.set(e.from, e);
      edges.push(e);
    }
    // Centre the most connected entity once. Selecting a neighbour never moves the plot.
    const nodes = [...entities.values()].sort(
      (a, b) => links.get(b.id)!.size - links.get(a.id)!.size,
    );
    const points = new Map(
      nodes.map((n, i) => {
        const theta =
          (2 * Math.PI * (i - 1)) / (nodes.length - 1) - Math.PI / 2;
        return [
          n.id,
          i
            ? { x: 50 + 49 * Math.cos(theta), y: 50 + 49 * Math.sin(theta) }
            : { x: 50, y: 50 },
        ];
      }),
    );
    return { nodes, links, entities, edges, points };
  });
  const current = () =>
    network().entities.get(p.value ?? selected() ?? "") ?? network().nodes[0];
  const connected = () => network().links.get(current().id)!;
  function pick(id: string) {
    setSelected(id);
    p.onChange?.(id);
  }
  const position = (id: string) => network().points.get(id)!;
  return (
    <div class="op-relations" role="group" aria-label={p.label}>
      <div class="op-row">
        <strong>{p.label}</strong>
        <button
          type="button"
          class="op-button"
          aria-pressed={!matrix()}
          onClick={() => setMatrix(false)}
        >
          Network
        </button>
        <button
          type="button"
          class="op-button"
          aria-pressed={matrix()}
          onClick={() => setMatrix(true)}
        >
          Matrix
        </button>
      </div>
      <Show
        when={current()}
        fallback={<p role="status">No entities to display.</p>}
      >
        <Show
          when={matrix()}
          fallback={
            <div class="op-orbit" role="group" aria-label="Select an entity">
              <div
                style={{
                  "--op-span":
                    Math.max(224, network().nodes.length * 36) + "px",
                }}
              >
                <svg aria-hidden="true" width="100%" height="100%">
                  <For each={network().edges}>
                    {(e) => (
                      <line
                        x1={position(e.from).x + "%"}
                        x2={position(e.to).x + "%"}
                        y1={position(e.from).y + "%"}
                        y2={position(e.to).y + "%"}
                        classList={{
                          "op-linked":
                            e.from === current().id || e.to === current().id,
                        }}
                      />
                    )}
                  </For>
                </svg>
                <For each={network().nodes}>
                  {(n) => (
                    <button
                      type="button"
                      aria-label={n.label}
                      aria-pressed={n.id === current().id}
                      title={n.label}
                      data-neighbor={connected().has(n.id)}
                      style={{
                        left: position(n.id).x + "%",
                        top: position(n.id).y + "%",
                      }}
                      onClick={() => pick(n.id)}
                    >
                      <Identity
                        label={n.label}
                        avatar={n.avatar ?? n.label.slice(0, 2)}
                        image={n.image}
                      />
                    </button>
                  )}
                </For>
              </div>
            </div>
          }
        >
          <div
            class="op-scroll"
            tabIndex={0}
            role="region"
            aria-label={p.label + " matrix"}
          >
            <table class="op-table">
              <caption>{p.label} · link weights</caption>
              <thead>
                <tr>
                  <th scope="col" class="op-key">
                    Entity
                  </th>
                  <For each={network().nodes}>
                    {(n) => <th scope="col">{n.label}</th>}
                  </For>
                </tr>
              </thead>
              <tbody>
                <For each={network().nodes}>
                  {(row) => (
                    <tr data-picked={row === current()}>
                      <th scope="row" class="op-key">
                        <button
                          class="op-button"
                          type="button"
                          aria-pressed={row === current()}
                          onClick={() => pick(row.id)}
                        >
                          {row.label}
                        </button>
                      </th>
                      <For each={network().nodes}>
                        {(n) => {
                          const link = () =>
                            network().links.get(row.id)!.get(n.id);
                          return (
                            <td
                              class="op-number"
                              title={link()?.label}
                              data-link={!!link()}
                            >
                              {link() ? (link()?.weight ?? 1) : "—"}
                            </td>
                          );
                        }}
                      </For>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </Show>
        <div role="status" ref={status} tabIndex={-1}>
          <Identity {...current()} /> · {connected().size}{" "}
          {connected().size === 1 ? "link" : "links"}
        </div>
        <ul>
          <For each={[...connected()]}>
            {([id, e]) => (
              <li>
                <button
                  type="button"
                  class="op-button"
                  onClick={() => {
                    pick(id);
                    status.focus();
                  }}
                >
                  {network().entities.get(id)!.label}
                </button>
                <span>{e.label ?? "Linked"}</span>
                <strong>{e.weight ?? 1}</strong>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </div>
  );
}
