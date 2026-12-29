import SlipDirection from "../sales/SlipDirection";
import { formatReportCell } from "../../utils/reportAmounts";

export default function ReportCell({ column, value }: { column: string; value: string }) {
  if (column === "" && (value === "↑" || value === "↓")) {
    return <SlipDirection direction={value === "↑" ? "up" : "down"} />;
  }
  return formatReportCell(column, value);
}
