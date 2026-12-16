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
export function createInbox() {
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
    setMessage("Notification " + id + ". " + label);
  }
  function markRead() {
    setItems((old) => old.map((item) => ({ ...item, read: true })));
  }
  return {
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
      aria-haspopup="dialog"
      onClick={() => p.inbox.setOpen(true)}
    >
      <Icon name="bell" />
      <Show when={count()}>
        <b aria-hidden="true">{count()}</b>
      </Show>
    </Button>
  );
}
export function InboxDrawer(p: { inbox: Inbox }) {
  const box = p.inbox;
  return (
    <>
      <LiveRegion message={box.message()} />
      <Drawer
        title="Notifications"
        open={box.open()}
        onClose={() => box.setOpen(false)}
      >
        <Stack>
          <NotificationList
            items={box.items()}
            onRead={box.markRead}
            onClear={box.clear}
          />
          <p class="op-help">
            The last 20 notices stay here until you reload. Clearing them keeps
            the activity log.
          </p>
        </Stack>
      </Drawer>
    </>
  );
}
