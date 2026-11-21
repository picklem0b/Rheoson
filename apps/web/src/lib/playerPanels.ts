/** The player's sheets are opened from the bar, Now Playing, and its menu. */
export type PlayerPanel = "menu" | "queue" | "lyrics" | "playlist";

let panel: PlayerPanel | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function getPanelSnapshot(): PlayerPanel | null {
  return panel;
}

export function subscribeToPanels(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function openPlayerPanel(next: PlayerPanel): void {
  panel = next;
  emit();
}

/** The ••• button: one tap opens the menu, the next closes it. */
export function togglePlayerPanel(next: PlayerPanel): void {
  panel = panel === next ? null : next;
  emit();
}

export function closePlayerPanel(): void {
  if (panel === null) {
    return;
  }

  panel = null;
  emit();
}
