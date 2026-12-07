export const ACTIONS = Object.freeze({
  activate: { label: "Start", style: "primary" },
  pause: { label: "Pause", style: "secondary" },
  resume: { label: "Resume", style: "primary" },
  complete: {
    label: "Mark complete",
    style: "secondary",
    confirm: "This ends the challenge and records the amount saved so far. It cannot be reopened.",
  },
  cancel: { label: "Cancel challenge", style: "danger", confirm: "A cancelled challenge cannot be restarted." },
  delete: { label: "Delete", style: "danger", confirm: "This removes the challenge from your list." },
  // Handled by the page: opens a new challenge, pre-filled from this one.
  repeat: { label: "Try again", style: "primary" },
});
