import { createSignal } from "solid-js";
import { catalog } from "virtual:examples";
export const [query, setQuery] = createSignal("");
export const entries = catalog.map((c, i) => ({
  ...c,
  i,
  search: (c.group + " " + c.name).toLowerCase(),
}));
export const groups = [
  "All",
  "AI tools",
  ...new Set(entries.map((c) => c.group).filter((name) => name !== "AI tools")),
];
function groupKey(name: string) {
  return name === "AI tools" ? "ai" : name.toLowerCase().replaceAll(" ", "-");
}
export function initialGroup() {
  const key = new URLSearchParams(location.search).get("group");
  return groups.find((name) => groupKey(name) === key) ?? "All";
}
export const [group, selectGroup] = createSignal(initialGroup());
export function setGroup(name: string) {
  selectGroup(name);
  const url = new URL(location.href);
  if (name === "All") url.searchParams.delete("group");
  else url.searchParams.set("group", groupKey(name));
  history.replaceState(null, "", url);
}
