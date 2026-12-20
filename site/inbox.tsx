import { dialogTrigger } from "./dialog-trigger";
import { ConnectionNotice, OfflineSetting } from "./offline";
import { createSignal, createMemo, Show } from "solid-js";
import {
  Button,
  Drawer,
  Icon,
  LiveRegion,
  NotificationList,
  Stack,
  Switch,
  type NotificationItem,
} from "../src/solid";
function desktopAlerts() {
  const available = typeof Notification !== "undefined";
  const [enabled, setEnabled] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const [status, setStatus] = createSignal(
    available
      ? "Off. Alerts use a generic message and reset on reload."
      : "Desktop alerts are unavailable in this browser. The inbox still works.",
  );
  function stop(reason: string) {
    setEnabled(false);
    setStatus(reason);
  }
  async function toggle(want: boolean) {
    if (!want) return stop("Desktop alerts off.");
    setPending(true);
    try {
      const permission =
        Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
      if (permission === "granted") {
        setEnabled(true);
        setStatus("Desktop alerts on for this tab.");
      } else
        stop(
          "Permission not granted. Use browser settings to allow notifications.",
        );
    } catch {
      stop("Could not enable desktop alerts. Check browser settings.");
    } finally {
      setPending(false);
    }
  }
  function send() {
    if (!enabled()) return;
    const failed = () =>
      stop("Desktop delivery unavailable. Updates are still in this inbox.");
    if (Notification.permission !== "granted") return failed();
    try {
      const note = new Notification("Overprint", {
        body: "A studio update is ready in your inbox.",
        tag: "overprint-studio",
      });
      note.onerror = failed;
    } catch {
      failed();
    }
  }
  return { enabled, available, pending, status, toggle, send };
}

export function createInbox() {
  const desktop = desktopAlerts();
  const [open, setOpen] = createSignal(false);
  const [items, setItems] = createSignal<NotificationItem[]>([]);
  const [message, setMessage] = createSignal("");
  const unread = createMemo(() => items().filter((i) => !i.read).length);
  let id = 0;
  function notify(label: string) {
    const entry = {
      id: ++id,
      label,
      time: "This session · " + id,
      read: false,
    };
    setItems((old) => [entry, ...old.slice(0, 19)]);
    desktop.send();
    setMessage("Notification " + id + ". " + label);
  }
  function markRead() {
    setItems((old) => old.map((item) => ({ ...item, read: true })));
  }
  return {
    desktop,
    open,
    setOpen,
    items,
    unread,
    notify,
    markRead,
    clear: () => setItems([]),
    message,
  };
}
type Inbox = ReturnType<typeof createInbox>;
export function InboxButton(p: { inbox: Inbox }) {
  const count = p.inbox.unread;
  return (
    <Button
      class="inbox-trigger"
      tone="quiet"
      aria-label={"Notifications, " + count() + " unread"}
      title="Notifications and preferences"
      {...dialogTrigger(() => p.inbox.setOpen(true))}
    >
      <Icon name="bell" />
      <Show when={count()}>
        <b aria-hidden="true">{count()}</b>
      </Show>
    </Button>
  );
}
export function InboxDrawer(p: {
  inbox: Inbox;
  reduced: boolean;
  onReduce: (v: boolean) => void;
}) {
  const box = p.inbox;
  // Keep pending offline downloads and permission prompts alive after closing.
  const opened = createMemo<boolean>((seen) => seen || box.open(), false);
  return (
    <>
      <ConnectionNotice />
      <LiveRegion message={box.message()} />
      <Show when={opened()}>
        <Drawer
          title="Notifications"
          open={box.open()}
          onClose={() => box.setOpen(false)}
        >
          <Stack>
            <div>
              <Switch
                label="Desktop alerts"
                checked={box.desktop.enabled()}
                onChange={box.desktop.toggle}
                disabled={!box.desktop.available || box.desktop.pending()}
              />
              <p role="status" class="op-help">
                {box.desktop.pending()
                  ? "Waiting for permission…"
                  : box.desktop.status()}
              </p>
            </div>
            <OfflineSetting />
            <div>
              <Switch
                label="Reduce motion"
                checked={p.reduced}
                onChange={p.onReduce}
              />
              <p class="op-help">
                The system’s reduced motion setting always takes priority.
              </p>
            </div>
            <NotificationList
              items={box.items()}
              onRead={box.markRead}
              onClear={box.clear}
            />
            <p class="op-help">
              The last 20 notices stay here until you reload. Clearing them
              keeps the activity log.
            </p>
          </Stack>
        </Drawer>
      </Show>
    </>
  );
}
