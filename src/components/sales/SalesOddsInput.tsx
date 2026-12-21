import { useRef } from "react";
import { formatMatchOdds } from "../../utils/matchOdds";

export default function SalesOddsInput({ value, label, onAdvance, onSave, onError }: {
  value: string;
  label: string;
  onAdvance: () => void;
  onSave: (value: string) => void;
  onError: (message: string) => void;
}) {
  const advanceOnBlur = useRef(false);
  return <input className="sales-odds-input" type="text" aria-label={label} title="Enter: Save and advance | Tab: Save · Esc: Cancel" defaultValue={value}
    onFocus={event => { event.currentTarget.value = value; event.currentTarget.select(); }}
    onBlur={event => {
      const input = event.currentTarget;
      const advance = advanceOnBlur.current;
      advanceOnBlur.current = false;
      if (input.value === value) {
        if (advance) onAdvance();
        return;
      }
      try {
        const formatted = formatMatchOdds(input.value);
        if (formatted !== value) onSave(formatted);
        input.value = formatted;
      } catch (error) {
        input.value = value;
        onError(error instanceof Error ? error.message : "Unable to save odds.");
        return;
      }
      if (advance) onAdvance();
    }}
    onKeyDown={event => {
      if (event.nativeEvent.isComposing) return;
      if (event.key === "Enter") { event.preventDefault(); if (!event.repeat) { advanceOnBlur.current = true; event.currentTarget.blur(); } }
      if (event.key === "Escape") { event.preventDefault(); event.currentTarget.value = value; event.currentTarget.blur(); }
    }} />;
}
