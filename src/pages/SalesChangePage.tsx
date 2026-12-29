import { useState } from "react";
import { CircleX, FileSearch, Pencil, Save } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Pager, { size } from "../components/sales/SlipPager";
import { useSchedule } from "../context/ScheduleContext";
import { useScheduleMatches } from "../hooks/useScheduleMatches";
import { getDiscountAccounts } from "../services/discountService";
import { salesService } from "../services/salesService";
import { salesChangeRows, saleDetailValues } from "../services/salesChange";
import { teamChoices, type DetailValues } from "../services/slips";
import "../styles/sales-change.css";

const columns = ["ပွဲစဉ်", "အသင်း", "အမျိုးအစား", "အပေါ်", "ယူနစ်", "ဂိုးကြော", "( + | − )", "အနိုင်/အရှုံး ယူနစ်", "လက်ရှိဂိုးရလဒ်", "ကော်"];
const types = ["ဘော်ဒီ", "ဂိုးပေါင်း"];

function Odds({ label, value }: { label: string; value?: string }) {
  const [line, adjustment] = value?.split(/[()]/) ?? [];
  return <div>{label}
    <input aria-label={label + " ဂိုးကြော"} readOnly value={line ?? ""} />
    <input aria-label={label + " ဈေး"} readOnly value={adjustment ?? ""} />
  </div>;
}

export default function SalesChangePage() {
  const navigate = useNavigate();
  const { scheduleDate } = useSchedule();
  const { matches, teamName } = useScheduleMatches(scheduleDate);
  const [accounts] = useState(getDiscountAccounts);
  const [matchId, setMatchId] = useState(matches[0]?.id);
  const match = matches.find(m => m.id === matchId);
  const [goals, setGoals] = useState(false);
  const [account, setAccount] = useState("");
  const [allTimes, setAllTimes] = useState(true);
  const [from, setFrom] = useState("00:00:00");
  const [to, setTo] = useState("23:59:59");
  const [rows, setRows] = useState<ReturnType<typeof salesChangeRows>>();
  const [index, select] = useState(0);
  const [draft, setDraft] = useState<DetailValues>();
  const [status, setStatus] = useState("");
  const selected = rows?.[index];
  const page = Math.floor(index / size);
  const filter = { matchId, goals, account, allTimes, from, to };
  const names = match ? [teamName(match.homeTeamId), teamName(match.awayTeamId)] : [];
  const score = match ? `${match.homeGoals ?? 0}-${match.awayGoals ?? 0}` : "";
  const error = (err: unknown) => setStatus(err instanceof Error ? err.message : "စာရင်း ဖတ်ရှု၍ မရပါ။");

  function view() {
    try {
      setRows(salesChangeRows(salesService.getBySchedule(scheduleDate), filter));
      select(0);
      setStatus("");
    } catch (err) { setRows(undefined); error(err); }
  }
  function save() {
    if (!selected || !draft) return;
    try {
      const batches = salesService.revise(scheduleDate, selected.slipId,
        { kind: "detail", itemId: selected.item.id, values: draft }, selected.item);
      const updated = salesChangeRows(batches, filter);
      setRows(updated);
      select(Math.max(0, updated.findIndex(row => row.item.id === selected.item.id)));
      setDraft(undefined);
      setStatus("သိမ်းဆည်းပြီးပါပြီ။");
    } catch (err) { error(err); }
  }
  function numeric(field: keyof DetailValues, column: number) {
    return draft && <input aria-label={columns[column]} autoFocus={field === "units"}
      value={draft[field]} onFocus={e => e.target.select()}
      onChange={e => setDraft({ ...draft, [field]: e.target.value })} />;
  }
  return <main className="sales-change" aria-label="အရောင်းပြောင်း">
    <form className="change-tools" onSubmit={e => { e.preventDefault(); view(); }}
      onChange={() => { setRows(undefined); setStatus(""); }}>
      <fieldset disabled={!!draft} className="change-filters">
        <label>ပွဲစဉ်<select value={matchId ?? ""} onChange={e => setMatchId(Number(e.target.value))}>
          {!matches.length && <option value="">ပွဲစဉ်မရှိပါ</option>}
          {matches.map(m => <option key={m.id} value={m.id}>{teamName(m.homeTeamId)} -vs- {teamName(m.awayTeamId)}</option>)}
        </select></label>
        <label>အမျိုးအစား<select value={Number(goals)} onChange={e => setGoals(e.target.value === "1")}>
          {types.map((type, i) => <option key={type} value={i}>{type}</option>)}
        </select></label>
        <label>ထိုးသား/ဒိုင်<select value={account} onChange={e => setAccount(e.target.value)}>
          <option value="">-ALL-</option>
          {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select></label>
      </fieldset>
      <fieldset className="change-odds">
        <Odds label="ဘော်ဒီဈေး" value={match?.hdp} />
        <Odds label="ဂိုးပေါင်းဈေး" value={match?.overUnder} />
        <label><input type="checkbox" disabled checked={!!match && match.homeFavorite !== false} />အိမ်ကွင်းအပေါ်</label>
      </fieldset>
      <fieldset className="change-times" disabled={!!draft}>
        <legend><label><input type="checkbox" checked={allTimes} onChange={e => setAllTimes(e.target.checked)} />အားလုံး</label></legend>
        <label>အချိန်မှ<input type="time" step="1" required disabled={allTimes} value={from} onChange={e => setFrom(e.target.value)} /></label>
        <label>အချိန်ထိ<input type="time" step="1" required disabled={allTimes} value={to} onChange={e => setTo(e.target.value)} /></label>
      </fieldset>
      <div className="change-actions">
        <button disabled={!match || !!draft}><FileSearch />ကြည့်ရန်</button>
        <button type="button" disabled={!selected} onClick={() => {
          setStatus("");
          try { setDraft(!draft && selected ? saleDetailValues(selected.item) : undefined); }
          catch (err) { error(err); }
        }}><Pencil />{draft ? "ပယ်ဖျက်" : "ပြောင်းရန်"}</button>
        <button type="button" disabled={!draft} onClick={save}><Save />သိမ်းရန်</button>
        <button type="button" disabled={!!draft} onClick={() => navigate("/")}><CircleX />ထွက်ရန်</button>
      </div>
    </form>
    {status && <div role="status">{status}</div>}
    <div className="change-scroll" key={page}>
      <table>
        <thead><tr><th aria-label="Selected" />{columns.map(c => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{rows?.slice(page * size, (page + 1) * size).map(({ item }, i) => {
          const n = page * size + i;
          const active = index === n;
          const editing = active ? draft : undefined;
          const choices = editing ? teamChoices(scheduleDate, item) : [];
          const direction = choices.find(c => c.value === editing?.team)?.direction ?? item.direction;
          const [line, adjustment] = item.hdp.split(/[()]/);
          return <tr key={item.id} className={active ? "active" : ""} tabIndex={draft ? -1 : 0}
            onFocus={() => !draft && select(n)} onClick={() => !draft && select(n)}
            onKeyDown={e => {
              if (editing && e.key === "Escape") { setDraft(undefined); setStatus(""); }
              if (editing && e.key === "Enter" && !e.nativeEvent.isComposing && e.target instanceof HTMLInputElement) save();
            }}>
            <td>{active && "▸"}</td><td>{names.join(" -vs- ")}</td>
            <td>{editing ? <select aria-label="အသင်း" value={editing.team} onChange={e => setDraft({ ...editing, team: e.target.value })}>
              {choices.map(c => <option key={c.value} value={c.value}>{c.name}</option>)}
            </select> : goals ? item.type : item.teamId === match?.homeTeamId ? names[0] : names[1]}</td>
            <td>{types[Number(goals)]}</td><td><input aria-label="အပေါ်" type="checkbox" checked={direction === "up"} disabled /></td>
            <td>{editing ? numeric("units", 4) : item.units}</td><td>{editing ? numeric("line", 5) : line}</td>
            <td>{editing ? numeric("adjustment", 6) : adjustment}</td><td>{editing ? numeric("odd", 7) : item.odd.toFixed(2)}</td>
            <td>{score}</td><td>{editing ? numeric("commission", 9) : item.commission.toFixed(2)}</td>
          </tr>;
        })}
        {rows?.length === 0 && <tr><td colSpan={11}>စာရင်းမရှိပါ။</td></tr>}</tbody>
      </table>
    </div>
    {!draft && rows && <Pager count={rows.length} page={page} change={p => select(p * size)} />}
  </main>;
}
