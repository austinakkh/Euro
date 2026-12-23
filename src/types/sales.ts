import type { Match } from "./match";

import type { RecordIdentity } from "./identity";

export type SaleSelection =
  | { match: Match; kind: "Body"; teamId: number }
  | { match: Match; kind: "Over" | "Under"; teamId: null };

export interface SaleOddsDraft {
  line: string;
  adjustment: string;
  odd: string;
}

export interface TemporarySaleItem {
  id: string;
  accountId: string;
  matchId: number;
  teamId: number | null;
  matchName: string;
  teamName: string;
  type: "Body" | "Over" | "Under";
  direction: "up" | "down";
  units: number;
  odd: number;
  payment: number;
  unitPrice?: number;
  hdp: string;
  score: string;
  commission: number;
  /** အကောက် percentage captured at entry; applies to winning profit only. */
  winningFeePercent?: number;
}

export interface SavedSaleBatch extends RecordIdentity {
  id: string;
  scheduleDate: string;
  savedAt: string;
  paidCents?: number;
  slipNumber?: number;
  items: TemporarySaleItem[];
}

export interface SaleBalance {
  body: number;
  goal: number;
}
