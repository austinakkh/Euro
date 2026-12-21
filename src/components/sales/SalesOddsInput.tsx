import { formatMatchOdds } from "../../utils/matchOdds";

export default function SalesOddsInput({ value, label, onSave, onError }: {
  value: string;
  label: string;
  onSave: (value: string) => void;
  onError: (message: string) => void;
}) {
  return <input className="sales-odds-input" type="text" aria-label={label} title="Enter / Tab: Save · Esc: Cancel" defaultValue={value}
    onFocus={event => { event.currentTarget.value = value; event.currentTarget.select(); }}
    onBlur={event => {
      const input = event.currentTarget;
      if (input.value === value) return;
      try {
        const formatted = formatMatchOdds(input.value);
        if (formatted !== value) onSave(formatted);
        input.value = formatted;
      } catch (error) {
        input.value = value;
        onError(error instanceof Error ? error.message : "Unable to save odds.");
      }
    }}
    onKeyDown={event => {
      if (event.nativeEvent.isComposing) return;
      if (event.key === "Enter") { event.preventDefault(); if (!event.repeat) event.currentTarget.blur(); }
      if (event.key === "Escape") { event.preventDefault(); event.currentTarget.value = value; event.currentTarget.blur(); }
    }} />;
}
