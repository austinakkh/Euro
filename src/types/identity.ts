export interface NamedIdentity { id: string; name: string; active: boolean }
export interface RecordIdentity {
  operatorId?: string;
  operatorName?: string;
  machineId?: string;
  machineName?: string;
}
export type IdentitySession = Required<RecordIdentity> & { startedAt?: number };
export interface IdentityFilter { operatorId?: string; machineId?: string }

export function matchesIdentity(record: RecordIdentity, filter: IdentityFilter = {}) {
  return (!filter.operatorId || record.operatorId === filter.operatorId) &&
    (!filter.machineId || record.machineId === filter.machineId);
}
