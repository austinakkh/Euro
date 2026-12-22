import { useEffect, useRef } from "react";

const tones = { select: [660], added: [784, 1047] };

export function useSalesSound() {
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => () => {
    void audio.current?.close().catch(() => {});
    audio.current = null;
  }, []);

  return function playSound(action: keyof typeof tones) {
    try {
      const context = audio.current ??= new AudioContext();
      if (context.state === "suspended") void context.resume().catch(() => {});
      const now = context.currentTime;
      tones[action].forEach((frequency, index) => {
        const start = now + index * 0.075;
        const end = start + (action === "select" ? 0.06 : 0.11);
        const tone = context.createOscillator();
        const volume = context.createGain();
        tone.frequency.value = frequency;
        volume.gain.setValueAtTime(0, start);
        volume.gain.linearRampToValueAtTime(0.09, start + 0.005);
        volume.gain.exponentialRampToValueAtTime(0.0001, end);
        tone.connect(volume).connect(context.destination);
        tone.start(start);
        tone.stop(end);
      });
    } catch {
      // Audio device failures must never interrupt sales entry.
    }
  };
}
