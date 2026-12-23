import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { SavedSaleBatch } from "../../types/sales";
import "../../styles/sale-receipt.css";

const units = new Intl.NumberFormat("en-US", { maximumFractionDigits: 8 });
export function SaleReceipt({ batch, accounts }: { batch: SavedSaleBatch; accounts: { id: string; name: string }[] }) {
  const names = new Map(accounts.map(account => [account.id, account.name]));
  const customer = [...new Set(batch.items.map(item => names.get(item.accountId) ?? item.accountId))].join(", ");
  const date = batch.scheduleDate.split("-").reverse().join("/");
  const time = new Date(batch.savedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return <article className="sale-receipt" aria-label="Sale receipt">
    <h1>EURO</h1>
    <div className="receipt-meta"><span>{customer}</span><span>[{date}]</span><span>{time}</span><span>Copy[1]</span><span>Slip: {batch.slipNumber ?? "—"}</span><span>Host[{batch.machineName ?? "—"}]</span>{batch.operatorName && <span>Operator[{batch.operatorName}]</span>}</div>
    <table><colgroup><col style={{ width: "57%" }} /><col style={{ width: "23%" }} /><col style={{ width: "20%" }} /></colgroup>
      <thead><tr><th>အသင်း</th><th>ဈေး</th><th>ယူနစ်</th></tr></thead>
      <tbody>{batch.items.map(item => <tr key={item.id}>
        <td>{item.type === "Body" ? item.teamName : item.matchName} [{item.type === "Body" ? "*" : item.type === "Over" ? "O" : "Un"}]</td>
        <td>{item.hdp}</td><td>{units.format(item.units)}</td>
      </tr>)}</tbody>
    </table>
    <div className="receipt-total"><span>Total Units</span><strong>{units.format(batch.items.reduce((sum, item) => sum + item.units, 0))}</strong></div>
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
