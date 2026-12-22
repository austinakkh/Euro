import { useState } from "react";
import type { Ref } from "react";
import type { Match } from "../../types/match";
import type { SaleOddsDraft, SaleSelection } from "../../types/sales";
import { formatSaleBalance } from "../../services/salesDraft";
import { handleSaleEnter } from "../../utils/entryKeyboard";
import SearchableSelect from "../common/SearchableSelect";

type NumberFieldProps = {
  value?: string; label: string; readOnly?: boolean; integer?: boolean;
  onChange?: (value: string) => void; onEnter?: () => void; inputRef?: Ref<HTMLInputElement>;
};
function NumberField({ value = "0", label, readOnly = false, integer = false, onChange, onEnter, inputRef }: NumberFieldProps) {
  const [localValue, setLocalValue] = useState(value);
  return <input type="text" inputMode={integer ? "numeric" : "decimal"} pattern={integer ? "[0-9]*" : undefined} aria-label={label} ref={inputRef}
    value={onChange || readOnly ? value : localValue}
    onChange={event => {
      if (integer && !/^\d*$/.test(event.target.value)) return;
      if (onChange) onChange(event.target.value);
      else setLocalValue(event.target.value);
    }}
    onKeyDown={event => { if (onEnter) handleSaleEnter(event, onEnter); }}
    onFocus={event => event.currentTarget.select()} readOnly={readOnly} tabIndex={readOnly ? -1 : undefined} className="sales-number" />;
}

type SalesFormProps = {
  selection: SaleSelection | null; matches: Match[]; teamName: (id: number) => string;
  onSelectTeam: (selection: SaleSelection) => void;
  units: string; payment: string; totalUnits: number; totalPayment: string;
  onUnitsChange: (value: string) => void; onPaymentChange: (value: string) => void;
  paymentRef: Ref<HTMLInputElement>; unitRef: Ref<HTMLInputElement>; oddsRef: Ref<HTMLInputElement>;
  odds: SaleOddsDraft; onOddsChange: (value: SaleOddsDraft) => void; onOddsEnter: () => void; onUnitsEnter: () => void; onAddItem: () => void;
  accounts: { id: string; name: string }[]; accountId: string; onAccountChange: (id: string) => void;
  bodyCommission: string; goalCommission: string; commission: string;
};
export default function SalesForm(props: SalesFormProps) {
  const { selection, matches, teamName, onSelectTeam, units, payment, totalUnits, totalPayment, onUnitsChange, onPaymentChange, paymentRef, unitRef, oddsRef, odds, onOddsChange, onOddsEnter, onUnitsEnter, onAddItem, accounts, accountId, onAccountChange, bodyCommission, goalCommission, commission } = props;
  return <div className="sales-form-scroll"><div className="sales-form">
    <div className="sales-form-group sales-customer-group">
      <div className="sales-field"><label htmlFor="sales-customer">ထိုးသား/ဒိုင်</label><div className="sales-inline"><SearchableSelect inputId="sales-customer" autoFocus portal ariaLabel="ထိုးသား/ဒိုင်" value={accountId} onChange={onAccountChange} options={accounts.map(account => ({ value: account.id, label: account.name }))} /><button type="button" className="sales-more-button" disabled>...</button></div></div>
      <div className="sales-field"><label htmlFor="sales-match">ပွဲစဉ်</label><select id="sales-match" value={selection?.match.id ?? ""} onChange={event => { const match = matches.find(item => item.id === Number(event.target.value)); if (match) onSelectTeam(selection && selection.kind !== "Body" ? { match, kind: selection.kind, teamId: null } : { match, kind: "Body", teamId: match.homeTeamId }); }}><option value=""></option>{matches.map(match => <option key={match.id} value={match.id}>{teamName(match.homeTeamId)} -vs- {teamName(match.awayTeamId)}</option>)}</select></div>
      <div className="sales-field"><label htmlFor="sales-team">အသင်း</label><select id="sales-team" value={selection?.kind === "Body" ? selection.teamId : selection?.kind ?? ""} onChange={event => { if (selection) onSelectTeam({ match: selection.match, kind: "Body", teamId: Number(event.target.value) }); }}><option value=""></option>{selection && selection.kind !== "Body" && <option value={selection.kind}>{selection.kind === "Over" ? "↑ Over" : "↓ Under"}</option>}{selection && [selection.match.homeTeamId, selection.match.awayTeamId].map(id => <option key={id} value={id}>{teamName(id)}</option>)}</select></div>
    </div>
    <div className="sales-form-group sales-odds-group">
      <div className="sales-field"><span>ဈေး</span><div className="sales-inline sales-odds-fields">
        <NumberField label="Price 1" value={odds.line} onChange={line => onOddsChange({ ...odds, line })} onEnter={onOddsEnter} />
        <NumberField label="Price 2" value={odds.adjustment} onChange={adjustment => onOddsChange({ ...odds, adjustment })} inputRef={oddsRef} onEnter={onOddsEnter} />
        <NumberField label="Price 3" value={odds.odd} onChange={odd => onOddsChange({ ...odds, odd })} onEnter={onOddsEnter} />
      </div></div>
      <div className="sales-field"><span>ယူနစ်</span><div className="sales-inline"><NumberField label="Unit 1" readOnly /><NumberField label="Unit 2" value={units} onChange={onUnitsChange} inputRef={unitRef} onEnter={onUnitsEnter} /></div></div>
      <div className="sales-field"><label htmlFor="sales-type">Type:</label><select id="sales-type" value={selection?.kind ?? ""} disabled><option value=""></option><option value="Body">ဘော်ဒီ</option><option value="Over">ဂိုးပေါင်း ↑ Over</option><option value="Under">ဂိုးပေါင်း ↓ Under</option></select></div>
    </div>
    <div className="sales-form-group sales-total-group">
      <div className="sales-field"><span>ယူနစ်ပေါင်း:</span><NumberField label="Total units" value={String(totalUnits)} readOnly /></div>
      <div className="sales-field"><span>ပမာဏ</span><NumberField label="Amount" value={totalPayment} readOnly /></div>
      <div className="sales-field"><span>ပေးငွေ</span><NumberField label="Payment" integer value={payment} onChange={onPaymentChange} inputRef={paymentRef} onEnter={onAddItem} /></div>
    </div>
    <div className="sales-form-group sales-balance-group">
      <div className="sales-field"><span>ကျန်ငွေ</span><NumberField label="Balance" value={formatSaleBalance(totalPayment, payment)} readOnly /></div>
      <div className="sales-field"><span>ကော်</span><NumberField label="Commission" value={commission} readOnly /></div>
      <div className="sales-body-goal"><span>Body :</span><NumberField label="Body" value={bodyCommission} readOnly /><span>Goal :</span><NumberField label="Goal" value={goalCommission} readOnly /></div>
    </div>
    <div className="sales-checkbox-group"><label><input type="checkbox" /><span>အဆင့်</span></label></div>
    <div className="sales-shortcuts"><button type="button" disabled>ဖုန်းအရောင်း</button><button type="button" disabled>Ledger</button></div>
  </div></div>;
}

