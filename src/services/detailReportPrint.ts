import type { ReportDocument } from "./reportPdf";

export const detailPrintWidths = [5, 10, 17, 11, 8, 9, 7, 11, 9, 5, 8];
const numbers = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** Format a copy for the grid and print preview, preserving raw report rows. */
export function detailReportPrint(columns: readonly string[], rows: string[][], subtitle: string): ReportDocument {
  let totalCents = 0;
  let complete = true;
  const formatted = rows.map(row => row.map((cell, index) => {
    if (index !== 6 && index !== 7 && index !== 9) return cell;
    const value = cell.trim() === "" ? NaN : Number(cell);
    if (index === 7) {
      if (Number.isFinite(value)) totalCents += Math.round(value * 100);
      else complete = false;
    }
    if (!Number.isFinite(value)) return cell;
    return index === 9 ? value.toFixed(2) : numbers.format(value);
  }));
  return {
    title: "Report Details", subtitle, columns, rows: formatted,
    detailPrint: { total: complete ? numbers.format(totalCents / 100) : "—" },
  };
}
