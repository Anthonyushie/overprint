export function dialogTrigger(open: () => void) {
  return {
    "aria-haspopup": "dialog" as const,
    onClick(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
      // WebKit skips focus on a tapped button. Give showModal a return target.
      event.currentTarget.focus({ preventScroll: true });
      open();
    },
  };
}
