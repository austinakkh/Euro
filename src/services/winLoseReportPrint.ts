import type { ReportDocument } from "./reportPdf";
import { formatIntegerReportAmount } from "../utils/reportAmounts";

const amount = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function winLoseReportPrint(report: ReportDocument): ReportDocument {
  // Aggregate original cents before preparing integer payment cells for output.
  const printed = reportWithTotals(report, [4, 5, 6]);
  return {
    ...printed,
    rows: printed.rows.map(row => row.map((cell, column) => column === 5 ? formatIntegerReportAmount(cell) : cell)),
    tableFooter: printed.tableFooter && {
      ...printed.tableFooter,
      totals: printed.tableFooter.totals.map((cell, column) => column === 5 ? formatIntegerReportAmount(cell) : cell),
    },
  };
}

export function reportWithTotals(report: ReportDocument, totalColumns: number[]): ReportDocument {
  const totals = report.columns.map((_, column) => {
    if (!totalColumns.includes(column)) return "";
    let cents = 0;
    for (const row of report.rows) {
      const cell = row[column];
      if (!/^[+-]?\d+(\.\d{1,2})?$/.test(cell ?? "")) return "—";
      cents += Math.round(Number(cell) * 100);
      if (!Number.isSafeInteger(cents)) return "—";
    }
    return amount.format(cents / 100);
  });
  return { ...report, tableFooter: { totals, label: "Report Footer" } };
}
