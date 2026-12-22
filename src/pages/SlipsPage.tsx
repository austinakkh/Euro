import SlipCell from "../components/sales/SlipCell";
import type { SlipChange, SlipField } from "../services/slips";
import type { KeyboardEvent } from "react";

import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowBigDown, ArrowBigUp, ChevronLeft, ChevronRight, Mail, Smartphone, Printer, X } from "lucide-react";
import { useSchedule } from "../context/ScheduleContext";
import { getDiscountAccounts } from "../services/discountService";
import { salesService } from "../services/salesService";
import { scheduleService } from "../services/scheduleService";
import { slipTotals, summarizeSlips } from "../services/slips";
import { shouldDeleteRow } from "../utils/rowDelete";
import "../styles/slips.css";

const size = 100;
const money = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const unitsFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 8 });
const time = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit" });
const dateLabel = (date: string) => date.split("-").reverse().join("/");
const SPLIT_KEY = "euro_ui_slips_split_v1";

function SlipDivider({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const drag = useRef<{ y: number; start: number; height: number; latest: number } | null>(null);
  function persist(next: number) {
    try { localStorage.setItem(SPLIT_KEY, String(next)); } catch { /* Layout preferences are optional. */ }
  }
  function finish() {
    if (!drag.current) return;
    persist(drag.current.latest);
    drag.current = null;
  }
  return <div className="slip-divider" role="separator" aria-label="Resize slip list and details" aria-orientation="horizontal"
    aria-valuemin={15} aria-valuemax={85} aria-valuenow={Math.round(value)} tabIndex={0}
    title="Drag up or down to resize. Arrow keys adjust height; double-click resets."
    onPointerDown={event => {
      if (event.button !== 0) return;
      const above = event.currentTarget.previousElementSibling;
      const below = event.currentTarget.nextElementSibling;
      if (!above || !below) return;
      event.preventDefault();
      event.currentTarget.focus();
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { y: event.clientY, start: value, height: above.getBoundingClientRect().height + below.getBoundingClientRect().height, latest: value };
    }}
    onPointerMove={event => {
      const current = drag.current;
      if (!current || current.height <= 0) return;
      event.preventDefault();
      const next = Math.max(15, Math.min(85, current.start + (event.clientY - current.y) / current.height * 100));
      current.latest = next;
      onChange(next);
    }}
    onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
    onDoubleClick={() => { onChange(40); persist(40); }}
    onKeyDown={event => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown" && event.key !== "Home") return;
      event.preventDefault();
      const next = event.key === "Home" ? 40 : Math.max(15, Math.min(85, value + (event.key === "ArrowUp" ? -2 : 2)));
      onChange(next); persist(next);
    }}><span /></div>;
}

function Amounts({ values }: { values: ReturnType<typeof slipTotals> }) {
  const { units, amountCents, paidCents } = values;
  return <>
    <td>{unitsFormat.format(units)}</td>
    <td>{money.format(amountCents / 100)}</td>
    <td>{paidCents === undefined ? "—" : money.format(paidCents / 100)}</td>
    <td>{paidCents === undefined ? "—" : money.format((amountCents - paidCents) / 100)}</td>
  </>;
}

function Pager({ count, page, change }: { count: number; page: number; change: (page: number) => void }) {
  if (count <= size) return null;
  return <span className="slip-pager">
    <button aria-label="Previous page" disabled={!page} onClick={() => change(page - 1)}><ChevronLeft size={15} /></button>
    {page + 1} / {Math.ceil(count / size)}
    <button aria-label="Next page" disabled={(page + 1) * size >= count} onClick={() => change(page + 1)}><ChevronRight size={15} /></button>
  </span>;
}

export default function SlipsPage() {
  const { scheduleDate } = useSchedule();
  const [date, setDate] = useState(scheduleDate);
  const [dates] = useState(() => scheduleService.getAll());
  const [split, setSplit] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(SPLIT_KEY));
      if (Number.isFinite(saved) && saved >= 15 && saved <= 85) return saved;
    } catch { /* Use the default layout when storage is unavailable. */ }
    return 40;
  });
  const navigate = useNavigate();
  return <section className="slips-page" style={{ gridTemplateRows: `25px auto minmax(90px, ${split}fr) 8px minmax(90px, ${100 - split}fr)` }}>
    <header>Slips — {dateLabel(date)}<button aria-label="Close Slips" onClick={() => navigate("/")}><X size={16} /></button></header>
    <SlipList key={date} date={date} dates={dates} setDate={setDate} split={split} setSplit={setSplit} />
  </section>;
}

function SlipList({ date, dates, setDate, split, setSplit }: { date: string; dates: { date: string }[]; setDate: (date: string) => void; split: number; setSplit: (value: number) => void }) {
  const navigate = useNavigate();
  const [data, setData] = useState(() => {
    try {
      return { slips: summarizeSlips(salesService.getBySchedule(date)), error: "" };
    } catch {
      return { slips: [], error: "စလစ်များ ဖတ်ရှု၍ မရပါ။" };
    }
  });
  const [names] = useState(() => {
    try { return new Map(getDiscountAccounts().map(a => [a.id, a.name])); }
    catch { return new Map<string, string>(); }
  });
  const name = (id: string) => names.get(id) ?? id;
  const [account, setAccount] = useState("");
  const [index, setIndex] = useState(0);
  const [activeItem, setActiveItem] = useState<string | null>(null);
  const [warning, setWarning] = useState("");
  const [detailPage, setDetailPage] = useState(0);
  const accounts = useMemo(() => [...new Set(data.slips.flatMap(s => s.accounts))], [data]);
  const slips = useMemo(() => account ? data.slips.filter(s => s.accounts.includes(account)) : data.slips, [account, data]);
  const totals = useMemo(() => slipTotals(slips), [slips]);
  const selected = slips[index];
  const page = Math.floor(index / size);
  function select(next: number) {
    setActiveItem(null);
    setIndex(next);
    setDetailPage(0);
  }
  function revise(id: string, change: SlipChange) {
    try {
      const updated = summarizeSlips(salesService.revise(date, id, change));
      setData({ slips: updated, error: "" });
      setWarning("");
      const keepFilter = account && updated.some(s => s.accounts.includes(account));
      if (!keepFilter) setAccount("");
      const visible = keepFilter ? updated.filter(s => s.accounts.includes(account)) : updated;
      const current = visible.findIndex(s => s.id === selected?.id);
      if (current < 0) select(Math.max(0, Math.min(index, visible.length - 1)));
      else {
        setIndex(current);
        setDetailPage(Math.min(detailPage, Math.floor((visible[current].items.length - 1) / size)));
        if (change.kind === "deleteItem") setActiveItem(null);
      }
    } catch (error) {
      setWarning(error instanceof Error ? error.message : "စလစ် သိမ်းဆည်း၍ မရပါ။");
    }
  }
  function handleDelete(event: KeyboardEvent<HTMLTableRowElement>, remove: () => void) {
    if (!shouldDeleteRow(event)) return;
    event.preventDefault();
    event.stopPropagation();
    remove();
  }
  return <>
    <div className="slip-tools">
      <label>အပတ်စဉ်<select value={date} onChange={e => setDate(e.target.value)}>
        {dates.map(d => <option key={d.date} value={d.date}>{dateLabel(d.date)}</option>)}
      </select></label>
      <label>စက်များ<select defaultValue="all"><option value="all">အားလုံး</option></select></label>
      <label>စက်ကိုင်များ<select defaultValue="all"><option value="all">အားလုံး</option></select></label>
      <label>ထိုးသား / ဒိုင်<select value={account} onChange={e => { setAccount(e.target.value); select(0); }}>
        <option value="">အားလုံး</option>
        {accounts.map(id => <option key={id} value={id}>{name(id)}</option>)}
      </select></label>
      {warning && <span role="alert">{warning}</span>}
      <div className="slip-toolbar-actions">
        <button className="slip-print-action" disabled><Printer size={24} /><span>ပရင့်ထုတ်</span></button>
        <button className="slip-sms-action" disabled><Mail size={24} /><span>Send SMS</span></button>
        <button className="slip-phone-action" disabled><Smartphone size={24} /><span>Send Phone</span></button>
        <button className="slip-exit-action" onClick={() => navigate("/")}><X size={24} /><span>ထွက်ရန်</span></button>
      </div>
    </div>
    <section className="slip-panel">
      <h2>စလစ်များ ({slips.length})<Pager count={slips.length} page={page} change={p => select(p * size)} /></h2>
      <div className="slip-scroll slip-summary-scroll" key={account + ":" + page}>
        <table>
          <thead><tr>{["အပတ်စဉ်", "အချိန်", "ထိုးသား / ဒိုင်", "စလစ်နံပါတ်", "ယူနစ်ပေါင်း", "ကျသင့်‌ငွေ", "ပေးငွေ", "ကျန်ငွေ", "စလစ်ထုတ်အရေအတွက်", "စက်ကိုင်", "စက်", "Money User"].map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{slips.slice(page * size, (page + 1) * size).map((slip, i) =>
            <tr key={slip.id} className={selected === slip ? "active" : ""} tabIndex={0}
              onClick={event => { event.currentTarget.focus(); select(page * size + i); }}
              onFocus={() => select(page * size + i)}
              onKeyDown={event => handleDelete(event, () => revise(slip.id, { kind: "deleteSlip" }))}>
              <td>{dateLabel(date)}</td><td>{time.format(new Date(slip.savedAt))}</td>
              <td>{slip.accounts.map(name).join(", ")}</td><td><button aria-label={"Select slip " + slip.number}>{slip.number}</button></td>
              <Amounts values={slip} /><td>{slip.items.length}</td><td>—</td><td>—</td><td><input type="checkbox" checked disabled aria-label={`Money User: slip ${slip.number}`} /></td>
            </tr>)}
            {!selected && <tr><td colSpan={12}>{data.error || "စလစ် မရှိပါ။"}</td></tr>}
            <tr className="slip-summary-spacer" aria-hidden="true"><td colSpan={12} /></tr>
          </tbody>
          <tfoot><tr><th colSpan={4}>စုစုပေါင်း</th><Amounts values={totals} /><td colSpan={4} /></tr></tfoot>
        </table>
      </div>
    </section>
    <SlipDivider value={split} onChange={setSplit} />
    <section className="slip-panel">
      <h2>စလစ် {selected?.number}<Pager count={selected?.items.length ?? 0} page={detailPage} change={setDetailPage} /></h2>
      <div className="slip-scroll" key={selected?.id + ":" + detailPage}>
        <table>
          <thead><tr>{["ပွဲစဉ်", "အသင်း", "အမျိုးအစား", "↑↓", "ယူနစ်", "ဂိုးကြော", "(+ / −)", "Odd", "လက်ရှိဂိုးရလဒ်", "ကော် (%)"].map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{selected?.items.slice(detailPage * size, (detailPage + 1) * size).map(item => {
            const [line, adjustment] = item.hdp.split(/[()]/);
            const remove = () => revise(selected.id, { kind: "deleteItem", itemId: item.id });
            const save = (field: SlipField, value: string) =>
              revise(selected.id, { kind: "edit", itemId: item.id, field, value });
            return <tr key={item.id} tabIndex={0} className={activeItem === item.id ? "active" : ""}
              onFocus={() => setActiveItem(item.id)}
              onClick={event => {
                if (event.target instanceof Element && !event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) event.currentTarget.focus();
              }}
              onKeyDown={event => handleDelete(event, remove)}>
              <td>{item.matchName}</td><td>{item.teamName}</td><td>{item.type === "Body" ? "ဘော်ဒီ" : "ဂိုးပေါင်း"}</td>
              <td>{item.direction === "up" ? <ArrowBigUp color="#bc2323" fill="#ff6258" size={18} /> : <ArrowBigDown color="#087036" fill="#30d475" size={18} />}</td>
              <SlipCell field="units" value={String(item.units)} display={unitsFormat.format(item.units)} save={save} />
              <SlipCell field="line" value={line} save={save} />
              <SlipCell field="adjustment" value={adjustment} save={save} />
              <td>{item.odd.toFixed(2)}</td><td>{item.score}</td><SlipCell field="commission" value={String(item.commission)} display={item.commission.toFixed(2)} save={save} />
            </tr>;
          })}</tbody>
        </table>
      </div>
    </section>
  </>;
}
