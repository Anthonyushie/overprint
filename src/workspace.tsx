import { createMemo, createSignal, For, Show, type JSX } from "solid-js";

export type IdentityProps = {
  label: string;
  subtitle?: string;
  avatar?: string;
  image?: string;
};
export function Identity(p: IdentityProps) {
  return (
    <span class="op-identity">
      <Show when={p.avatar || p.image}>
        <span class="op-initials" aria-hidden="true">
          {p.avatar ?? p.label.slice(0, 2)}
          <Show when={p.image} keyed>
            {(src) => (
              <img
                src={src}
                alt=""
                loading="lazy"
                onError={(e) => (e.currentTarget.hidden = true)}
              />
            )}
          </Show>
        </span>
      </Show>
      <span>
        {p.label}
        <Show when={p.subtitle}>
          <small>{p.subtitle}</small>
        </Show>
      </span>
    </span>
  );
}

export type DataColumn<T> = {
  label: string;
  cell: (record: T) => JSX.Element;
  sortBy?: (record: T) => number | string | null;
  numeric?: boolean;
  secondary?: boolean;
};

export function DataTable<T>(p: {
  caption: string;
  columns: readonly DataColumn<T>[];
  rows: readonly T[];
  empty?: string;
}) {
  const [all, setAll] = createSignal(false);
  const [sort, setSort] = createSignal<{
    index: number;
    descending: boolean;
  }>();
  const ordered = createMemo(() => {
    const s = sort();
    const key = s && p.columns[s.index]?.sortBy;
    if (!key) return p.rows;
    // Sort on values, never on formatted cell markup. Missing values stay last.
    return p.rows
      .map((row) => ({ row, value: key(row) }))
      .sort(({ value: a }, { value: b }) => {
        if (a === null || b === null)
          return Number(a === null) - Number(b === null);
        const order =
          typeof a === "number" && typeof b === "number"
            ? a - b
            : String(a).localeCompare(String(b), undefined, { numeric: true });
        return s.descending ? -order : order;
      })
      .map((v) => v.row);
  });
  const classes = (c: DataColumn<T>, i: number) => ({
    "op-key": i === 0,
    "op-number": c.numeric,
    "op-secondary": i !== 0 && c.secondary,
  });
  return (
    <div class="op-data" data-expanded={all()}>
      <Show when={p.columns.some((c, i) => i > 0 && c.secondary)}>
        <button
          type="button"
          class="op-button op-columns"
          aria-expanded={all()}
          onClick={() => setAll(!all())}
        >
          {all() ? "Show key columns" : "Show all columns"}
        </button>
      </Show>
      <div class="op-scroll" tabIndex={0} role="region" aria-label={p.caption}>
        <table class="op-table">
          <caption>{p.caption}</caption>
          <thead>
            <tr>
              <For each={p.columns}>
                {(c, i) => {
                  const active = () => sort()?.index === i();
                  return (
                    <th
                      scope="col"
                      classList={classes(c, i())}
                      aria-sort={
                        active()
                          ? sort()?.descending
                            ? "descending"
                            : "ascending"
                          : undefined
                      }
                    >
                      <Show when={c.sortBy} fallback={c.label}>
                        <button
                          type="button"
                          onClick={() =>
                            setSort({
                              index: i(),
                              descending: active() && !sort()?.descending,
                            })
                          }
                        >
                          <span aria-hidden="true">
                            {active() ? (sort()?.descending ? "↓" : "↑") : "↕"}
                          </span>{" "}
                          {c.label}
                        </button>
                      </Show>
                    </th>
                  );
                }}
              </For>
            </tr>
          </thead>
          <tbody>
            <For
              each={ordered()}
              fallback={
                <tr>
                  <td colSpan={p.columns.length}>
                    {p.empty ?? "No rows. Clear a filter to try again."}
                  </td>
                </tr>
              }
            >
              {(row) => (
                <tr>
                  <For each={p.columns}>
                    {(c, i) =>
                      i() === 0 ? (
                        <th scope="row" classList={classes(c, 0)}>
                          {c.cell(row) ?? "—"}
                        </th>
                      ) : (
                        <td classList={classes(c, i())}>
                          {c.cell(row) ?? "—"}
                        </td>
                      )
                    }
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </div>
  );
}
