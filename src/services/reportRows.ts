import { salesService } from "./salesService";
import { summarizeSlips } from "./slips";

export const dateLabel = (date: string) => date.split("-").reverse().join("/");
const money = (cents?: number) => cents === undefined ? "—" : (cents / 100).toFixed(2);
const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

export function reportRows(index: number, dates: string[], names: Map<string, string>, account: string,
  first: number, last: number) {
  const rows: string[][] = [];
  const customers = new Set<string>();
  const name = (id: string) => names.get(id) ?? id;
  for (const date of dates) {
    for (const slip of summarizeSlips(salesService.getBySchedule(date))) {
      if (slip.number < first || slip.number > last) continue;
      const items = slip.items.filter(item => !account || item.accountId === account);
      if (!items.length) continue;
      const ids = [...new Set(items.map(item => item.accountId))];
      const paid = items.length === slip.items.length ? slip.paidCents : undefined;
      if (index === 0) {
        for (const item of items) rows.push([
          String(slip.number), name(item.accountId), item.matchName, item.teamName,
          item.type === "Body" ? "ဘော်ဒီ" : "ဂိုးပေါင်း", "—", String(item.units), "—", dateLabel(date),
          String(item.odd), item.hdp,
        ]);
      } else if (index === 1) {
        rows.push([String(rows.length + 1), dateLabel(date) + " " + time.format(new Date(slip.savedAt)),
          String(slip.number), ids.map(name).join(", "), "—", money(paid), "—", "—"]);
      } else if (index === 2) {
        ids.forEach(id => customers.add(id));
      }
    }
  }
  for (const id of customers) rows.push([String(rows.length + 1), name(id), "—", "—", "—", "—"]);
  return rows;
}
