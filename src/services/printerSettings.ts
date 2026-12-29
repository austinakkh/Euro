const key = "euro_printer_settings_v1";
export const fields = ["Company", "Customer", "Term", "Time", "Copy", "Slip", "Machine", "Operator", "Total Units", "None"] as const;
export const fonts = ["Segoe UI", "Myanmar Text", "Pyidaungsu", "Arial", "Courier New"] as const;
export type Slot = {
  field: typeof fields[number];
  family: typeof fonts[number];
  size: number;
  bold: boolean;
};
export type PrinterSettings = {
  company: string;
  width: number;
  x: number;
  y: number;
  slots: Slot[];
};

export function defaultFont(index: number): Omit<Slot, "field"> {
  return { family: "Myanmar Text", size: index === 0 ? 17 : 12, bold: false };
}

export function printerDefaults(): PrinterSettings {
  const layout: Slot["field"][] = ["Company", "Customer", "Term", "Time", "Copy", "Slip", "Machine", "Total Units", "None", "None", "None"];
  return { company: "EURO", width: 50, x: 10, y: 10, slots: layout.map((field, i) => ({ field, ...defaultFont(i) })) };
}

function valid(value: PrinterSettings) {
  return typeof value.company === "string" && value.company.trim().length > 0 &&
    Number.isFinite(value.width) && value.width > 0 &&
    [value.x, value.y].every(n => Number.isFinite(n) && n >= 0) &&
    Array.isArray(value.slots) && value.slots.length === 11 &&
    value.slots.every(s => fields.includes(s.field) && fonts.includes(s.family) &&
      Number.isFinite(s.size) && s.size > 0 && typeof s.bold === "boolean");
}

export function readPrinterSettings(): PrinterSettings | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const settings = JSON.parse(raw);
    return settings && valid(settings) ? settings : null;
  } catch { return null; }
}

export function savePrinterSettings(settings: PrinterSettings) {
  if (!valid(settings)) throw new Error("Invalid printer settings.");
  localStorage.setItem(key, JSON.stringify(settings));
}
