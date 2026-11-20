/**
 * The only sound the app makes on its own: a short two-note chime for feedback
 * and confirmations. Built on a lazily created AudioContext so nothing is
 * decoded or downloaded — this is synthesised, not a media asset.
 */
let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  if (context) {
    return context;
  }

  try {
    context = new AudioContext();
  } catch {
    return null;
  }

  return context;
}

export function playChime(volume = 0.6): void {
  const audio = getContext();

  if (!audio) {
    return;
  }

  // A suspended context is normal until a gesture; resume inside the gesture.
  void audio.resume();

  const now = audio.currentTime;

  const master = audio.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(Math.min(Math.max(volume, 0), 1) * 0.25, now + 0.02);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
  master.connect(audio.destination);

  [880, 1318.5].forEach((frequency, index) => {
    const oscillator = audio.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, now + index * 0.09);
    oscillator.connect(master);
    oscillator.start(now + index * 0.09);
    oscillator.stop(now + 0.6);
  });
}
