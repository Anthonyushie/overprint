import { createMemo, createSignal, Show } from "solid-js";
import {
  AppShell,
  Button,
  CommandPalette,
  DataTable,
  FilterBar,
  Identity,
  RelationshipGraph,
  Sparkline,
  Stack,
  type FilterValues,
} from "../src/solid";

const releases = [
  {
    id: "a",
    label: "Ochre",
    avatar: "OC",
    subtitle: "Slow Current",
    format: "LP",
    units: [4, 12, 17, 11, 16, 24, 32],
  },
  {
    id: "b",
    label: "Lattice",
    avatar: "LT",
    subtitle: "Slipstream",
    format: "EP",
    units: [20, 16, 11, 18, 14, 9, 12],
  },
  {
    id: "c",
    label: "Marble",
    avatar: "MR",
    subtitle: "Still Life",
    format: "LP",
    units: [1, 4, 5, 6, 3, 1, 0],
  },
  {
    id: "d",
    label: "Vista",
    avatar: "VS",
    subtitle: "Half Light",
    format: "EP",
    units: [5, 4, 10, 17, 33, 21, 26],
  },
  {
    id: "e",
    label: "Relay",
    avatar: "RE",
    subtitle: "Local Time",
    format: "LP",
    units: [22, 19, 23, 22, 25, 24, 28],
  },
];
const credits = [
  { from: "a", to: "b", label: "Remixes", weight: 2 },
  { from: "a", to: "e", label: "Co-writes", weight: 4 },
  { from: "a", to: "c", label: "Live sets", weight: 8 },
  { from: "b", to: "d", label: "Remixes", weight: 1 },
  { from: "c", to: "e", label: "Live sets", weight: 3 },
];

export function RecordClub() {
  const [view, setView] = createSignal("all"),
    [artist, setArtist] = createSignal("a"),
    [filters, setFilters] = createSignal<FilterValues>({}),
    [search, setSearch] = createSignal(false);
  const rows = createMemo(() =>
    releases.filter(
      (r) =>
        (view() !== "quiet" || r.units[6] === 0) &&
        (!filters().format || r.format === filters().format),
    ),
  );
  const totals = createMemo(() =>
    releases[0].units.map((_, i) =>
      rows().reduce((sum, row) => sum + row.units[i], 0),
    ),
  );
  const commands = releases.map((r) => ({
    ...r,
    group: "Artist credits",
    run: () => {
      setArtist(r.id);
      setView("credits");
    },
  }));
  return (
    <div data-density="editorial">
      <AppShell
        title="Record club"
        items={[
          {
            id: "all",
            label: "Records",
            count: releases.length,
            children: [{ id: "quiet", label: "No sales today", count: 1 }],
          },
          { id: "credits", label: "Credits" },
        ]}
        value={view()}
        onChange={setView}
        toolbar={<Button onClick={() => setSearch(true)}>Find artist</Button>}
      >
        <Show
          when={view() === "credits"}
          fallback={
            <Stack>
              <div class="record-summary">
                <div>
                  <span class="op-meta">Copies today</span>
                  <strong>{totals()[6]}</strong>
                </div>
                <Sparkline
                  label={"Last 7 days · " + totals().join(", ")}
                  values={totals()}
                />
                <FilterBar
                  label="Filter records"
                  value={filters()}
                  onChange={setFilters}
                  resultCount={rows().length}
                  facets={[
                    {
                      key: "format",
                      label: "Format",
                      options: [
                        { value: "EP", label: "EP" },
                        { value: "LP", label: "LP" },
                      ],
                    },
                  ]}
                />
              </div>
              <DataTable
                caption="Record sales · copies"
                rows={rows()}
                columns={[
                  {
                    label: "Artist / record",
                    cell: (r) => <Identity {...r} />,
                    sortBy: (r) => r.label,
                  },
                  { label: "Format", cell: (r) => r.format, secondary: true },
                  {
                    label: "Last 7 days",
                    cell: (r) => (
                      <Sparkline
                        label={"Daily copies · " + r.units.join(", ")}
                        values={r.units}
                      />
                    ),
                    secondary: true,
                  },
                  {
                    label: "Today",
                    numeric: true,
                    cell: (r) => r.units[6],
                    sortBy: (r) => r.units[6],
                  },
                ]}
              />
            </Stack>
          }
        >
          <RelationshipGraph
            label="Shared credits"
            nodes={releases}
            edges={credits}
            value={artist()}
            onChange={setArtist}
          />
        </Show>
        <Show when={search()}>
          <CommandPalette
            grouped
            open
            commands={commands}
            onClose={() => setSearch(false)}
          />
        </Show>
      </AppShell>
    </div>
  );
}
