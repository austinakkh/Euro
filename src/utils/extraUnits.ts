import type { Match } from "../types/match";
import type { SaleBalance } from "../types/sales";
import { formatMatchTime } from "./matchDisplay";

const units = new Intl.NumberFormat("en-US", { useGrouping: false, maximumFractionDigits: 8 });

export function formatBalance(value: number, suffix: "H" | "O"): string {
  const status = value < 0 ? (suffix === "H" ? "A" : "U") : suffix;
  return `${units.format(Math.abs(value))}(${status})`;
}

export function extraTime(time: string) {
  return formatMatchTime(time).replace(/^0/, "");
}

export function extraMessage(match: Match, name: string, balance: SaleBalance = { body: 0, goal: 0 }) {
  const favorite = match.homeFavorite === false ? "A" : "H";
  return [
    `[${extraTime(match.time)}]`,
    name,
    `[Body] = ${formatBalance(balance.body, "H")}  [${match.hdp}${favorite}]`,
    `[Goal] = ${formatBalance(balance.goal, "O")}  [${match.overUnder}]`,
  ].join("\n");
}

export function smsDraft(phone: string, message: string) {
  const number = phone.replace(/[\s()-]/g, "");
  if (!/^\+?\d+$/.test(number) || !message) return;
  return `sms:${number}?body=${encodeURIComponent(message)}`;
}
