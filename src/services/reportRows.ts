import { salesService } from "./salesService";
import { summarizeSlips } from "./slips";
import { matchService } from "./matchService";
import { settleHouseLine, settleSlip } from "./slipSettlement";
import { addCustomerSlip, customerBalance, type CustomerTotals } from "./customerSettlement";
import { getCalculatedWinningFees } from "./resultReports";
import { matchesIdentity, type IdentityFilter } from "../types/identity";

export const dateLabel = (date: string) => date.split("-").reverse().join("/");
const money = (cents?: number) => cents === undefined ? "—" : (cents / 100).toFixed(2);
const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

export function reportRows(index: number, dates: string[], names: Map<string, string>, account: string,
  first: number, last: number, identity: IdentityFilter = {}) {
  const rows: string[][] = [];
  const customers = new Map<string, CustomerTotals>();
  const matches = new Map(matchService.getAll().map(match => [match.id, match]));
  const name = (id: string) => names.get(id) ?? id;
  for (const date of dates) {
    const winningFees = getCalculatedWinningFees(date);
    for (const slip of summarizeSlips(salesService.getBySchedule(date))) {
      if (slip.number < first || slip.number > last || !matchesIdentity(slip, identity)) continue;
      const items = slip.items.filter(item => !account || item.accountId === account).map(item => {
        const fee = winningFees.get(item.accountId);
        return fee === undefined ? item : { ...item, winningFeePercent: fee };
      });
      if (!items.length) continue;
      const ids = [...new Set(items.map(item => item.accountId))];
      const paid = items.length === slip.items.length ? slip.paidCents : undefined;
      if (index === 0) {
        for (const item of items) {
          const match = matches.get(item.matchId);
          const settlement = settleHouseLine(item, match?.scheduleDate === date ? match : undefined);
          rows.push([
          String(slip.number), name(item.accountId), item.matchName, item.teamName,
          item.type === "Body" ? "ဘော်ဒီ" : "ဂိုးပေါင်း", settlement ? `${settlement.housePercent}%` : "—", String(item.units), money(settlement?.winLoseCents), dateLabel(date),
          String(item.odd), item.hdp,
        ]);
        }
      } else if (index === 1) {
        const settlement = settleSlip(items, matches, date, paid);
        rows.push([String(rows.length + 1), dateLabel(date) + " " + time.format(new Date(slip.savedAt)),
          String(slip.number), ids.map(name).join(", "), money(settlement?.winLoseCents), money(paid), money(settlement?.balanceCents), slip.machineName ?? "—"]);
      } else if (index === 2) {
        addCustomerSlip(customers, items, matches, date, paid);
      }
    }
  }
  for (const [id, totals] of customers) rows.push([
    String(rows.length + 1), name(id), money(totals.known ? totals.winCents : undefined),
    money(totals.known ? totals.loseCents : undefined), money(totals.paidCents), money(customerBalance(totals)),
  ]);
  return rows;
}
