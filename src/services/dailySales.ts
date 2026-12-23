import { salesService } from "./salesService";

import { matchesIdentity, type IdentityFilter } from "../types/identity";

const units = new Intl.NumberFormat("en-US", { maximumFractionDigits: 8 });
const amount = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const commission = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (cents?: number) => cents === undefined ? "—" : amount.format(cents / 100);

function emptyTotals() {
  return { body: 0, goal: 0, bodyCents: 0, goalCents: 0, net: 0, bodyKnown: true, goalKnown: true };
}

function cells(t: ReturnType<typeof emptyTotals>) {
  return [
    units.format(t.body), money(t.bodyKnown ? t.bodyCents : undefined),
    units.format(t.goal), money(t.goalKnown ? t.goalCents : undefined),
    t.bodyKnown && t.goalKnown ? commission.format((t.bodyCents + t.goalCents - t.net) / 100) : "—",
    money(t.net),
  ];
}

export function dailySales(dates: string[], names: Map<string, string>, account: string, identity: IdentityFilter = {}) {
  const accounts = new Map<string, ReturnType<typeof emptyTotals>>();
  const total = emptyTotals();
  let paid: number | undefined = 0;
  for (const date of dates) {
    for (const slip of salesService.getBySchedule(date)) {
      if (!matchesIdentity(slip, identity)) continue;
      const items = account ? slip.items.filter(item => item.accountId === account) : slip.items;
      if (!items.length) continue;
      // A mixed slip has no per-customer payment allocation.
      if (items.length !== slip.items.length || slip.paidCents === undefined) paid = undefined;
      else if (paid !== undefined) paid += slip.paidCents;
      for (const item of items) {
        const group = accounts.get(item.accountId) ?? emptyTotals();
        accounts.set(item.accountId, group);
        const market = item.type === "Body" ? "body" : "goal";
        const net = Math.round(item.payment * 100);
        // Older and manually priced entries may only have a net value.
        const gross = item.unitPrice !== undefined
          ? Math.round(item.units * item.unitPrice * 100)
          : item.commission < 100 ? Math.round(net / (1 - item.commission / 100)) : undefined;
        for (const t of [group, total]) {
          t[market] += item.units;
          t.net += net;
          if (gross === undefined || !Number.isSafeInteger(gross)) t[market === "body" ? "bodyKnown" : "goalKnown"] = false;
          else t[market === "body" ? "bodyCents" : "goalCents"] += gross;
        }
      }
    }
  }
  const rows = [...accounts].map(([id, t]) => [names.get(id) ?? id, ...cells(t)]);
  return {
    rows,
    summary: {
      totals: ["", ...cells(total)],
      paid: money(paid),
      balance: money(paid === undefined ? undefined : total.net - paid),
    },
  };
}
