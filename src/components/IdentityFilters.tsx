import { identityService } from "../services/identityService";
import type { IdentityFilter } from "../types/identity";

export default function IdentityFilters({ value, onChange }: { value: IdentityFilter; onChange: (value: IdentityFilter) => void }) {
  return <>
    <label>စက်များ<select aria-label="Filter by machine" value={value.machineId ?? ""} onChange={e => onChange({ ...value, machineId: e.target.value })}>
      <option value="">— All —</option>{identityService.machines(true).map(item => <option key={item.id} value={item.id}>{item.name}{item.active ? "" : " (ဖျက်ထားသည်)"}</option>)}
    </select></label>
    <label>စက်ကိုင်များ<select aria-label="Filter by operator" value={value.operatorId ?? ""} onChange={e => onChange({ ...value, operatorId: e.target.value })}>
      <option value="">— All —</option>{identityService.operators(true).map(item => <option key={item.id} value={item.id}>{item.name}{item.active ? "" : " (ဖျက်ထားသည်)"}</option>)}
    </select></label>
  </>;
}
