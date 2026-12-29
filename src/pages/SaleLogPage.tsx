import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileSearch, X } from "lucide-react";
import Pager, { size } from "../components/sales/SlipPager";
import SlipDirection from "../components/sales/SlipDirection";
import { getDiscountAccounts } from "../services/discountService";
import { scheduleService } from "../services/scheduleService";
import { salesService, type SlipRevision } from "../services/salesService";
import type { SavedSaleBatch } from "../types/sales";
import SessionBadge from "../components/SessionBadge";
import IdentityFilters from "../components/IdentityFilters";
import { matchesIdentity, type IdentityFilter } from "../types/identity";
import "../styles/slips.css";
import "../styles/sale-log.css";

const dateLabel = (date: string) => date.split("-").reverse().join("/");
const timestamp = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true,
});
const fields = { units: "ယူနစ်", line: "ဂိုးကြော", adjustment: "ဈေး", commission: "ကော်မရှင်" };

const lateTitle = "အချိန်ကျော်မှထပ်ထည့်ထားသောပွဲစဥ်များ";

function reason({ change, before, after }: SlipRevision) {
  if (change.kind === "lateSale") return lateTitle;
  if (!after) return "စလစ်ဖျက်သည်";
  if (change.kind === "customer") return "ထိုးသား/ဒိုင် ပြောင်းလဲသည်";
  if (change.kind === "detail") {
    const old = before.items.find(item => item.id === change.itemId);
    const next = after.items.find(item => item.id === change.itemId);
    if (!old || !next) return "စလစ်အသေးစိတ် ပြင်ဆင်သည်";
    const labels = [];
    if (old.teamId !== next.teamId) labels.push("အသင်း");
    if (old.type !== next.type) labels.push("ဂိုးပေါ်/ဂိုးအောက်");
    if (old.units !== next.units) labels.push(fields.units);
    if (old.commission !== next.commission) labels.push(fields.commission);
    if (old.winningFeePercent !== next.winningFeePercent) labels.push("အကောက်");
    if (old.hdp.split("(")[0] !== next.hdp.split("(")[0]) labels.push(fields.line);
    if (old.hdp.split("(")[1] !== next.hdp.split("(")[1]) labels.push(fields.adjustment);
    if (old.odd !== next.odd) labels.push("နိုင်/ရှုံး ယူနစ်");
    return (labels.join("၊ ") || "စလစ်အသေးစိတ်") + " ပြင်ဆင်သည်";
  }
  if (change.kind === "edit") return fields[change.field] + " ပြင်ဆင်သည်";
  return "စာရင်းတစ်ကြောင်း ဖျက်သည်";
}

function loadReport(filters?: { date: string; account: string } & IdentityFilter) {
  try {
    const history = filters ? salesService.getHistory() : [];
    const dates = new Set(scheduleService.getAll().map(schedule => schedule.date));
    const names = new Map(getDiscountAccounts().map(a => [a.id, a.name]));
    for (const row of history) {
      dates.add(row.before.scheduleDate);
      for (const { accountId } of row.before.items) {
        if (!names.has(accountId)) names.set(accountId, accountId);
      }
    }
    const rows = filters ? history.filter(row => matchesIdentity(row, filters)).filter(({ before, after }) =>
      (!filters.date || before.scheduleDate === filters.date) &&
      (!filters.account || before.items.some(item => item.accountId === filters.account) || after?.items.some(item => item.accountId === filters.account))) : null;
    return { rows, names, dates: [...dates].sort().reverse(), error: "" };
  } catch {
    return { rows: [], dates: [], names: new Map<string, string>(), error: "မှတ်တမ်းများ ဖတ်ရှု၍ မရပါ။" };
  }
}

function accounts(batch: SavedSaleBatch, names: Map<string, string>) {
  return [...new Set(batch.items.map(item => names.get(item.accountId) ?? item.accountId))].join(", ");
}

function Snapshot({ title, batch, names, changedId, deleted }: {
  title: string; batch?: SavedSaleBatch; names: Map<string, string>; changedId?: string; deleted?: boolean;
}) {
  const index = batch?.items.findIndex(item => item.id === changedId) ?? -1;
  const [page, setPage] = useState(Math.floor(Math.max(index, 0) / size));
  return <section className="slip-panel log-detail">
    <h2>{title}<Pager count={batch?.items.length ?? 0} page={page} change={setPage} /></h2>
    <div className="log-values">
      ထိုးသား/ဒိုင် <output>{batch && accounts(batch, names)}</output>
      ပေးငွေ <output>{batch?.paidCents !== undefined ? batch.paidCents / 100 : "—"}</output>
    </div>
    <div className="slip-scroll" key={page}>
      <table>
        <thead><tr>{["ပွဲစဉ်", "အသင်း", "အမျိုးအစား", "↑↓", "ယူနစ်", "ဂိုးကြော", "အဆ", "ဂိုး", "ကော်"].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{batch?.items.slice(page * size, (page + 1) * size).map(item =>
          <tr key={item.id} className={item.id === changedId ? "active" : ""}>
            <td>{item.matchName}</td><td>{item.teamName}</td><td>{item.type === "Body" ? "ဘော်ဒီ" : "ဂိုးပေါင်း"}</td>
            <td><SlipDirection direction={item.direction} /></td><td>{item.units}</td><td>{item.hdp}</td>
            <td>{item.odd.toFixed(2)}</td><td>{item.score}</td><td>{item.commission}</td>
          </tr>)}
          {deleted && <tr><td colSpan={9}>စလစ်ဖျက်ပြီးပါပြီ။</td></tr>}
        </tbody>
      </table>
    </div>
  </section>;
}

export default function SaleLogPage() {
  const navigate = useNavigate();
  const [report, setReport] = useState(() => loadReport());
  const [date, setDate] = useState("");
  const [account, setAccount] = useState("");
  const [identity, setIdentity] = useState<IdentityFilter>({});
  const [index, select] = useState(0);
  const { names, error, dates } = report;
  const rows = report.rows ?? [];
  function clearResults() {
    setReport({ ...report, rows: null, error: "" });
    select(0);
  }
  const page = Math.floor(index / size);
  const selected = rows[index];
  const changedId = selected && "itemId" in selected.change ? selected.change.itemId : undefined;
  const exit = () => navigate("/");
  return <main className="slips-page sale-log">
    <header>Sale Log<SessionBadge /><button aria-label="Close Sale Log" onClick={exit}><X size={16} /></button></header>
    <div className="slip-tools">
      <label>အပတ်စဉ်<select value={date} onChange={e => { setDate(e.target.value); clearResults(); }}>
        <option value="">— All —</option>{dates.map(d => <option key={d} value={d}>{dateLabel(d)}</option>)}
      </select></label>
      <IdentityFilters value={identity} onChange={value => { setIdentity(value); clearResults(); }} />
      <label>ထိုးသား/ဒိုင်များ<select value={account} onChange={e => { setAccount(e.target.value); clearResults(); }}>
        <option value="">— All —</option>{[...names].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <button onClick={() => { setReport(loadReport({ date, account, ...identity })); select(0); }}><FileSearch size={20} />ကြည့်ရန်</button>
      <button onClick={exit}><X size={20} color="#a21e27" />ထွက်ရန်</button>
    </div>
    <section className="slip-panel">
      <h2>ပြင်ဖျက်မှတ်တမ်းများ ({rows.length})<Pager count={rows.length} page={page} change={p => select(p * size)} /></h2>
      <div className="slip-scroll" key={[date, account, page].join("/")}>
        <table>
          <thead><tr>{["အပတ်စဉ်", "နေ့၊ စွဲ (အချိန်)", "စလစ်", "စက်ကိုင်", "စက်", "ထိုးသား/ဒိုင်", "အကြောင်းအရာ"].map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{rows.slice(page * size, (page + 1) * size).map((row, i) =>
            <tr key={i} tabIndex={0} className={selected === row ? "active" : ""}
              onFocus={() => select(page * size + i)} onClick={() => select(page * size + i)}>
              <td>{dateLabel(row.before.scheduleDate)}</td><td>{timestamp.format(new Date(row.changedAt))}</td>
              <td>{row.before.slipNumber}</td><td>{row.operatorName ?? "—"}</td><td>{row.machineName ?? "—"}</td><td>{accounts(row.before, names)}</td><td>{reason(row)}</td>
            </tr>)}
            {report.rows !== null && !selected && <tr><td colSpan={7}>{error || "မှတ်တမ်း မရှိပါ။"}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
    <div className="log-snapshots" key={[date, account, index, selected?.changedAt].join("/")}>
      {selected?.change.kind === "lateSale" ?
        <Snapshot title={lateTitle} batch={selected.before} names={names} /> : <>
      <Snapshot title="မူရင်း" batch={selected?.before} names={names} changedId={changedId} />
      <Snapshot title="ပြင်ဆင်" batch={selected?.after} names={names} changedId={changedId} deleted={!!selected && !selected.after} />
      </>}
    </div>
  </main>;
}
