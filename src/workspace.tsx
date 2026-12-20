import {
  createUniqueId,
  createEffect,
  onCleanup,
  createMemo,
  createSignal,
  For,
  Show,
  type JSX,
} from "solid-js";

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
        <span
          class="op-initials"
          aria-hidden="true"
          data-mark={p.avatar ?? p.label.slice(0, 2)}
        >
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

export type Choice = {
  value: string;
  label: string;
  count?: number;
  keywords?: string;
};
export function Combobox(p: {
  label: string;
  options: readonly Choice[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const id = createUniqueId();
  let field!: HTMLInputElement, list!: HTMLDivElement;
  const [open, setOpen] = createSignal(false),
    [query, setQuery] = createSignal(""),
    [cursor, setCursor] = createSignal(0);
  const selected = () => p.options.find((item) => item.value === p.value);
  const results = createMemo(() => {
    if (!open()) return [];
    const q = query().toLowerCase().trim();
    return q
      ? p.options.filter((item) =>
          [item.label, item.keywords].join(" ").toLowerCase().includes(q),
        )
      : p.options;
  });
  const active = () => Math.min(cursor(), results().length - 1);
  function reveal(i: number) {
    setCursor(i);
    document.getElementById(id + "-" + i)?.scrollIntoView({ block: "nearest" });
  }
  function show() {
    if (open() || p.disabled) return;
    setQuery("");
    setOpen(true);
    list.showPopover();
    reveal(
      Math.max(
        0,
        results().findIndex((o) => o.value === p.value),
      ),
    );
  }
  function close() {
    if (open()) list.hidePopover();
    setOpen(false);
  }
  function choose(item: Choice) {
    close();
    p.onChange(item.value);
  }
  createEffect(() => {
    if (!open()) return;
    if (p.disabled) {
      close();
      return;
    }
    // Top-layer options stay visible inside scroll regions and clipped panels.
    function position() {
      const r = field.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const above = r.top - top - 10,
        below = top + (viewport?.height ?? innerHeight) - r.bottom - 10;
      const up = below < 180 && above > below;
      const width = Math.min(innerWidth - 16, Math.max(r.width, 200));
      Object.assign(list.style, {
        width: width + "px",
        left: Math.max(8, Math.min(r.left, innerWidth - width - 8)) + "px",
        top: up ? "auto" : r.bottom + 4 + "px",
        bottom: up ? innerHeight - r.top + 4 + "px" : "auto",
        maxHeight: Math.max(40, Math.min(288, up ? above : below)) + "px",
      });
    }
    position();
    const resize = new ResizeObserver(position);
    resize.observe(field);
    const events = new AbortController();
    const opts = { signal: events.signal, capture: true };
    window.addEventListener("scroll", position, opts);
    window.visualViewport?.addEventListener("resize", position, opts);
    window.visualViewport?.addEventListener("scroll", position, opts);
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.target !== field && !list.contains(e.target as Node)) close();
      },
      opts,
    );
    onCleanup(() => {
      resize.disconnect();
      events.abort();
    });
  });
  function key(e: KeyboardEvent) {
    if (e.isComposing) return;
    if (e.key === "Escape" && open()) {
      e.stopPropagation();
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "Enter" && open()) {
      e.preventDefault();
      const item = results()[active()];
      if (item) choose(item);
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const wasOpen = open();
    show();
    const n = results().length;
    if (n)
      reveal(
        wasOpen
          ? (active() + (e.key === "ArrowDown" ? 1 : n - 1) + n) % n
          : e.key === "ArrowDown"
            ? 0
            : n - 1,
      );
  }
  return (
    <div class="op-field op-combo">
      <label for={id + "-field"}>{p.label}</label>
      <input
        ref={field}
        id={id + "-field"}
        role="combobox"
        class="op-input"
        disabled={p.disabled}
        autocomplete="off"
        aria-autocomplete="list"
        aria-expanded={open()}
        aria-controls={id}
        aria-activedescendant={
          open() && active() >= 0 ? id + "-" + active() : undefined
        }
        placeholder={
          open() ? (selected()?.label ?? p.placeholder) : p.placeholder
        }
        value={open() ? query() : (selected()?.label ?? "")}
        onFocus={show}
        onClick={show}
        onBlur={close}
        onKeyDown={key}
        onInput={(e) => {
          const next = e.currentTarget.value;
          show();
          setQuery(next);
          reveal(0);
        }}
      />
      <div
        ref={list}
        popover="manual"
        class="op-results"
        id={id}
        role="listbox"
        aria-label={p.label}
        onMouseDown={(e) => e.preventDefault()}
      >
        <For
          each={results()}
          fallback={
            <Show when={open()}>
              <div role="option" aria-disabled="true" aria-selected="false">
                No matches. Edit the search.
              </div>
            </Show>
          }
        >
          {(item, i) => (
            <div
              id={id + "-" + i()}
              role="option"
              aria-selected={i() === active()}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse") setCursor(i());
              }}
              onClick={() => choose(item)}
            >
              {item.label}
              <Show when={item.count != null}>
                <span>{item.count}</span>
              </Show>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

export type FilterFacet = {
  key: string;
  label: string;
  options: readonly Choice[];
};
export type FilterValues = Readonly<Record<string, string>>;
export function FilterBar(p: {
  label: string;
  facets: readonly FilterFacet[];
  value: FilterValues;
  onChange: (next: FilterValues) => void;
  resultCount?: number;
}) {
  let legend!: HTMLLegendElement;
  const applied = createMemo(() =>
    p.facets.flatMap((f) => {
      const value = p.value[f.key];
      return value === undefined
        ? []
        : [
            {
              key: f.key,
              label:
                f.label +
                " · " +
                (f.options.find((o) => o.value === value)?.label ?? value),
            },
          ];
    }),
  );
  function remove(key?: string) {
    const next = { ...p.value };
    if (key !== undefined) delete next[key];
    p.onChange(key === undefined ? {} : next);
    // Removed chips no longer have a focus target.
    legend.focus({ preventScroll: true });
  }
  return (
    <fieldset class="op-filters">
      <legend ref={legend} tabIndex={-1}>
        {p.label}
      </legend>
      <div class="op-facets">
        <For each={p.facets}>
          {(facet) => (
            <Combobox
              label={facet.label}
              options={facet.options}
              value={p.value[facet.key]}
              placeholder="Any"
              onChange={(v) => p.onChange({ ...p.value, [facet.key]: v })}
            />
          )}
        </For>
      </div>
      <div class="op-row">
        <For each={applied()}>
          {(item) => (
            <button
              type="button"
              class="op-button"
              aria-label={"Remove " + item.label}
              onClick={() => remove(item.key)}
            >
              {item.label}
              <span aria-hidden="true">×</span>
            </button>
          )}
        </For>
        <Show when={applied().length}>
          <button
            type="button"
            class="op-button"
            data-tone="quiet"
            onClick={() => remove()}
          >
            Clear all filters
          </button>
        </Show>
        <span role="status" class="op-meta">
          {p.resultCount === undefined
            ? applied().length + " active"
            : p.resultCount === 1
              ? "1 result"
              : p.resultCount + " results"}
        </span>
      </div>
    </fieldset>
  );
}
