import { useEffect, useRef, useState } from "react";
import { Trash2, CircleX, Save, X } from "lucide-react";
import { teamChoices, type DetailValues, type SlipChange, type summarizeSlips } from "../../services/slips";
import type { TemporarySaleItem } from "../../types/sales";

type Slip = ReturnType<typeof summarizeSlips>[number];

function Numeric({ label, field, value }: {
  label: string; field: keyof DetailValues; value: string | number;
}) {
  return <label>{label}<input name={field} required inputMode="decimal" defaultValue={value}
    onFocus={event => event.currentTarget.select()} /></label>;
}

function DetailFields({ item, date }: { item: TemporarySaleItem; date: string }) {
  const [line, adjustment] = item.hdp.split(/[()]/);
  const [choices] = useState(() => teamChoices(date, item));
  return <div className="slip-editor-fields slip-detail-fields">
    <div>
      <label>ပွဲစဉ်<input readOnly value={item.matchName} title={item.matchName} /></label>
      <label>အမျိုးအစား<input readOnly value={item.type === "Body" ? "ဘော်ဒီ" : "ဂိုးပေါင်း"} /></label>
      <label>အသင်း<select name="team" autoFocus defaultValue={String(item.teamId ?? item.type)}>
        {choices.map(c => <option key={c.value} value={c.value}>{c.name}</option>)}
      </select></label>
      <Numeric label="ယူနစ်(ရောင်း)" field="units" value={item.units} />
      <label>လက်ရှိဂိုးရလဒ်<input readOnly value={item.score} /></label>
    </div>
    <div>
      <Numeric label="ကော်မရှင်" field="commission" value={item.commission} />
      <Numeric label="အကောက်" field="fee" value={item.winningFeePercent ?? 0} />
      <Numeric label="ဂိုးကြော" field="line" value={line} />
      <Numeric label="ဈေး" field="adjustment" value={adjustment} />
      <Numeric label="နိုင်/ရှုံး ယူနစ်" field="odd" value={item.odd} />
    </div>
  </div>;
}

function MasterFields({ slip, names }: { slip: Slip; names: Map<string, string> }) {
  const current = slip.accounts.length === 1 ? slip.accounts[0] : "";
  return <div className="slip-editor-fields">
    <div>
      <label>နေ့<input readOnly value={new Date(slip.savedAt).toLocaleString("en-GB", { hour12: true })} /></label>
      <label>စလစ်<input readOnly value={slip.number} /></label>
      <label>ထိုးသား/ဒိုင်<select name="customer" autoFocus required defaultValue={current}>
        {!names.has(current) && <option value="" disabled>{slip.accounts.map(id => names.get(id) ?? id).join(", ")}</option>}
        {[...names].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>ယူနစ်ပေါင်း<input readOnly value={slip.units} /></label>
      <label>စက်<input readOnly value="—" /></label>
      <button type="button" disabled>Reset Goal</button>
    </div>
  </div>;
}

export function DeleteSlipConfirmation({ message, error, confirm, cancel }: {
  message: string; error?: string; confirm: () => void; cancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={ref} className="slip-editor slip-delete-confirm" role="alertdialog"
    aria-labelledby="delete-slip-question" onCancel={cancel}>
    <p id="delete-slip-question">{message}</p>
    {error && <p role="alert">{error}</p>}
    <footer>
      <button type="button" onClick={confirm}>Yes</button>
      <button type="button" autoFocus onClick={cancel}>No</button>
    </footer>
  </dialog>;
}

export default function SlipEditor({ slip, item, names, save, close, requestDelete }: {
  slip: Slip; item?: TemporarySaleItem; names: Map<string, string>;
  save: (change: SlipChange) => void; close: () => void; requestDelete: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog className="slip-editor" ref={ref} aria-labelledby="slip-editor-title" onCancel={close}>
    <header><span id="slip-editor-title">{item ? "Edit Slip Detail" : "Modify Slip Master"}</span>
      <button type="button" aria-label="Close" onClick={close}><X size={16} /></button>
    </header>
    <form onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const read = (key: string) => String(data.get(key) ?? "");
      try {
        if (item) {
          save({ kind: "detail", itemId: item.id, values: {
            team: read("team"), units: read("units"), commission: read("commission"), fee: read("fee"),
            line: read("line"), adjustment: read("adjustment"), odd: read("odd"),
          } });
        } else save({ kind: "customer", accountId: read("customer") });
        close();
      } catch (err) {
        setError(err instanceof Error ? err.message : "စလစ် သိမ်းဆည်း၍ မရပါ။");
      }
    }}>
      {item ? <DetailFields item={item} date={slip.scheduleDate} /> : <MasterFields slip={slip} names={names} />}
      {error && <p role="alert">{error}</p>}
      <footer>
        <button type="submit"><Save size={20} />ပြင်ရန်</button>
        <button type="button" onClick={requestDelete}><Trash2 size={20} />ဖျက်ရန်</button>
        <button type="button" onClick={close}><CircleX size={20} />ထွက်ရန်</button>
      </footer>
    </form>
  </dialog>;
}
