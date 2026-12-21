import type { SlipField } from "../../services/slips";

interface Props {
  field: SlipField;
  value: string;
  display?: string;
  save: (field: SlipField, value: string) => void;
}

export default function SlipCell({ field, value, display = value, save }: Props) {
  return <td className="slip-edit">
    <input key={value} aria-label={field} defaultValue={display} title="Enter / Tab: Save · Esc: Cancel"
      onFocus={event => {
        event.currentTarget.value = value;
        event.currentTarget.select();
      }}
      onBlur={event => {
        const input = event.currentTarget;
        const next = input.value;
        input.value = display;
        if (next !== value) save(field, next);
      }}
      onKeyDown={event => {
        event.stopPropagation();
        if (event.nativeEvent.isComposing || event.repeat) return;
        if (event.key === "Escape" || event.key === "Enter") {
          event.preventDefault();
          if (event.key === "Escape") event.currentTarget.value = value;
          event.currentTarget.closest("tr")?.focus();
        }
      }} />
  </td>;
}
