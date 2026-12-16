import { createSignal, onCleanup, onMount, Show } from "solid-js";
import { Switch } from "../src/solid";

const scope = new URL("./", location.href).href;
const script = new URL("offline-worker.js", scope).href;
const prefix = "overprint-preview:" + scope + ":";
const available = "serviceWorker" in navigator && "caches" in window;
async function registration() {
  const registration = (await navigator.serviceWorker.getRegistrations()).find(
    (r) => r.scope === scope,
  );
  if (
    registration &&
    [registration.installing, registration.waiting, registration.active].some(
      (worker) => worker && worker.scriptURL !== script,
    )
  )
    throw new Error("Another offline app owns this address.");
  return registration;
}
function copyReady(worker: ServiceWorker, action: "verify" | "restore") {
  return new Promise<boolean>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    function finish(result: boolean) {
      clearTimeout(timer);
      port1.close();
      resolve(result);
    }
    const timer = setTimeout(
      () => finish(false),
      action === "verify" ? 5000 : 30000,
    );
    port1.onmessage = (e) => finish(e.data === true);
    worker.postMessage(action, [port2]);
  });
}
async function save() {
  const registered = await navigator.serviceWorker.register(script, { scope });
  const worker =
    registered.installing ?? registered.waiting ?? registered.active;
  if (!worker) throw new Error("Offline storage unavailable.");
  await new Promise<void>((resolve, reject) => {
    const check = () => {
      if (worker.state !== "activated" && worker.state !== "redundant") return;
      worker.removeEventListener("statechange", check);
      if (worker.state === "activated") resolve();
      else reject(new Error("Offline installation failed."));
    };
    worker.addEventListener("statechange", check);
    check();
  });
  if (
    !(await copyReady(worker, "verify")) &&
    !(await copyReady(worker, "restore"))
  )
    throw new Error("Offline copy is incomplete.");
}
async function remove(current?: ServiceWorkerRegistration) {
  await current?.unregister();
  const keys = await caches.keys();
  await Promise.all(
    keys.filter((k) => k.startsWith(prefix)).map((k) => caches.delete(k)),
  );
}

export function OfflineSetting() {
  const [enabled, setEnabled] = createSignal(false);
  const [pending, setPending] = createSignal(available);
  const [note, setNote] = createSignal(
    available
      ? "Checking offline storage…"
      : "Offline storage is unavailable. Use HTTPS or localhost.",
  );
  const ready = "Ready offline. Only preview files are saved on this device.";
  onMount(async () => {
    if (!available) return;
    try {
      const current = await registration();
      const saved =
        !!current?.active && (await copyReady(current.active, "verify"));
      setEnabled(saved);
      setNote(
        saved
          ? ready
          : current?.active
            ? "Saved files are incomplete. Turn on offline mode to download them again."
            : "Save the examples, guide and fonts for offline use.",
      );
    } catch {
      setNote(
        "Cannot check this address. Check storage access before enabling offline mode.",
      );
    } finally {
      setPending(false);
    }
  });
  async function change(next: boolean) {
    setPending(true);
    setNote(next ? "Saving preview…" : "Removing saved files…");
    try {
      const current = await registration();
      if (next) await save();
      else await remove(current);
      setEnabled(next);
      setNote(next ? ready : "Offline copy removed.");
    } catch {
      setNote(
        next
          ? "Could not save the preview. Check the connection and storage, then retry."
          : "Could not remove all files. Retry or clear this site’s storage.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <Switch
        label="Keep available offline"
        checked={enabled()}
        onChange={change}
        disabled={!available || pending()}
      />
      <p role="status" class="op-help">
        {note()}
      </p>
    </div>
  );
}

export function ConnectionNotice() {
  const [online, setOnline] = createSignal(navigator.onLine);
  const update = () => setOnline(navigator.onLine);
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  onCleanup(() => {
    window.removeEventListener("online", update);
    window.removeEventListener("offline", update);
  });
  return (
    <div role="status" class="connection">
      <Show when={!online()}>Offline · Sample data resets on reload</Show>
    </div>
  );
}
