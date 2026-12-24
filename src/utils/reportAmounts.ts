const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function formatIntegerReportAmount(value: string): string {
  if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(value)) return value;
  const amount = Number(value.replaceAll(",", ""));
  if (!Number.isFinite(amount)) return value;
  // Avoid displaying -0 when a small outgoing amount rounds to zero.
  return integer.format(Math.abs(amount) < 0.5 ? 0 : amount);
}

export function formatReportCell(column: string, value: string): string {
  const label = column.replace(/\s+/g, "");
  return ["နိုင်/ရှုံးပမာဏ", "ပေးငွေ", "ရ/ပေး", "နိုင်", "ရှုံး", "ရပေး"].includes(label)
    ? formatIntegerReportAmount(value) : value;
}
