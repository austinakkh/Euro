import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { SavedSaleBatch } from "../../types/sales";
import { printerDefaults, readPrinterSettings, type Slot } from "../../services/printerSettings";
import "../../styles/sale-receipt.css";

const units = new Intl.NumberFormat("en-US", { maximumFractionDigits: 8 });
export function SaleReceipt({ batch, accounts }: { batch: SavedSaleBatch; accounts: { id: string; name: string }[] }) {
  const names = new Map(accounts.map(account => [account.id, account.name]));
  const customer = [...new Set(batch.items.map(item => names.get(item.accountId) ?? item.accountId))].join(", ");
  const date = batch.scheduleDate.split("-").reverse().join("/");
  const time = new Date(batch.savedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const saved = readPrinterSettings();
  const settings = saved ?? printerDefaults();
  const total = units.format(batch.items.reduce((sum, item) => sum + item.units, 0));
  const values: Record<Slot["field"], string> = {
    Company: settings.company, Customer: customer, Term: `[${date}]`, Time: time, Copy: "Copy[1]",
    Slip: `Slip: ${batch.slipNumber ?? "—"}`, Machine: `Host[${batch.machineName ?? "—"}]`,
    Operator: `Operator[${batch.operatorName ?? "—"}]`, "Total Units": "Total Units " + total, None: "",
  };
  function font(s: Slot) {
    return saved ? { fontFamily: `"${s.family}", "Myanmar Text", sans-serif`, fontSize: s.size, fontWeight: s.bold ? 700 : 400 } : undefined;
  }
  const title = settings.slots[0];
  return <article className="sale-receipt" aria-label="Sale receipt" style={saved ? {
    width: saved.width + "mm", margin: 0, marginLeft: saved.x + "mm", marginTop: saved.y + "mm",
    maxWidth: `calc(100% - ${saved.x}mm)`, padding: 0, overflowWrap: "anywhere",
  } : undefined}>
    {title.field !== "None" && <h1 style={font(title)}>{values[title.field]}</h1>}
    <div className="receipt-meta">
      {settings.slots.slice(1, 7).map((s, i) => <span key={i} style={font(s)}>{values[s.field]}</span>)}
      {batch.operatorName && !settings.slots.some(s => s.field === "Operator") && <span>{values.Operator}</span>}
    </div>
    <table><colgroup><col style={{ width: "57%" }} /><col style={{ width: "23%" }} /><col style={{ width: "20%" }} /></colgroup>
      <thead><tr><th>အသင်း</th><th>ဈေး</th><th>ယူနစ်</th></tr></thead>
      <tbody>{batch.items.map(item => <tr key={item.id}>
        <td>{item.type === "Body" ? item.teamName : item.matchName} [{item.type === "Body" ? "*" : item.type === "Over" ? "O" : "Un"}]</td>
        <td>{item.hdp}</td><td>{units.format(item.units)}</td>
      </tr>)}</tbody>
    </table>
    {settings.slots.slice(7).map((s, i) => s.field === "None" ? null :
      <div key={i} className={s.field === "Total Units" ? "receipt-total" : undefined} style={font(s)}>
        {s.field === "Total Units" ? <><span>Total Units</span><strong>{total}</strong></> : values[s.field]}
      </div>)}
    <p className="receipt-thanks">Thank You.</p>
  </article>;
}

export default function PrintSaleReceipt({ batch, accounts, onDone }: { batch: SavedSaleBatch; accounts: { id: string; name: string }[]; onDone: () => void }) {
  useEffect(() => {
    let active = true;
    function finish() { if (active) onDone(); }
    window.addEventListener("afterprint", finish, { once: true });
    const frame = requestAnimationFrame(() => {
      if (active) window.print();
    });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("afterprint", finish);
    };
  }, [batch.id, onDone]);
  return createPortal(<div className="sale-receipt-print"><SaleReceipt batch={batch} accounts={accounts} /></div>, document.body);
}
