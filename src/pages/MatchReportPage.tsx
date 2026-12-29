import { useState } from "react";
import { FileSearch, XCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSchedule } from "../context/ScheduleContext";
import { useScheduleMatches } from "../hooks/useScheduleMatches";
import { scheduleService } from "../services/scheduleService";
import { salesService } from "../services/salesService";
import { getDiscountAccounts } from "../services/discountService";
import { matchReport } from "../services/matchReport";
import { dateLabel } from "../services/reportRows";
import SlipDirection from "../components/sales/SlipDirection";
import Pager, { size } from "../components/sales/SlipPager";
import "../styles/match-report.css";

const units = new Intl.NumberFormat("en-US");
type Report = ReturnType<typeof matchReport>;

function Side({ title, data, names }: {
  title: string; data?: Report["left"]; names: Map<string, string>;
}) {
  const [page, setPage] = useState(0);
  const [selected, select] = useState(0);
  const rows = data?.rows ?? [];
  return <section className="match-report-side" aria-label={title}>
    <h2>{title}</h2>
    <div className="match-report-scroll" key={page}>
      <table>
        <thead><tr><th aria-label="Selected" /><th>ထိုးသား</th><th aria-label="Direction" />
          <th>ယူနစ်</th><th>ပေါက်ဈေး</th><th>အဆ</th><th>ကော်</th></tr></thead>
        <tbody>{rows.slice(page * size, (page + 1) * size).map((item, i) =>
          <tr key={item.id} tabIndex={0} className={selected === i ? "active" : ""}
            onClick={() => select(i)} onFocus={() => select(i)}>
            <td>{selected === i && "▸"}</td><td>{names.get(item.accountId) ?? item.accountId}</td>
            <td><SlipDirection direction={item.direction} /></td>
            <td>{units.format(item.units)}</td><td>{item.hdp}</td>
            <td>{item.odd.toFixed(2)}</td><td>{item.commission.toFixed(2)}</td>
          </tr>)}
          {data && !rows.length && <tr><td colSpan={7}>စာရင်းမရှိပါ။</td></tr>}
        </tbody>
      </table>
    </div>
    <footer>Total : {data ? units.format(data.total) : "—"}
      <Pager count={rows.length} page={page} change={p => { setPage(p); select(0); }} />
    </footer>
    <div className="match-extra">{data && data.extra > 0 && `Extra Unit : ${units.format(data.extra)}`}</div>
  </section>;
}

function ScheduleReport({ date, changeDate }: { date: string; changeDate: (date: string) => void }) {
  const navigate = useNavigate();
  const { matches, teamName } = useScheduleMatches(date);
  const [id, setId] = useState(matches[0]?.id);
  const [goals, setGoals] = useState(false);
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState("");
  const [names] = useState(() => new Map(getDiscountAccounts().map(a => [a.id, a.name])));
  const match = matches.find(m => m.id === id);
  function view() {
    if (!match) return;
    try {
      setReport(matchReport(match, goals, salesService.getBySchedule(date)));
      setError("");
    } catch {
      setReport(undefined);
      setError("အရောင်းစာရင်းများ ဖတ်ရှု၍ မရပါ။");
    }
  }
  return <main className="match-report" aria-label="ပြိုင်ပွဲစာရင်း">
    <form onSubmit={e => { e.preventDefault(); view(); }} onChange={() => { setReport(undefined); setError(""); }}>
      <label>အပတ်စဉ်<select value={date} onChange={e => changeDate(e.target.value)}>
        {!date && <option value="">အပတ်စဉ်မရှိပါ</option>}
        {scheduleService.getAll().map(s => <option key={s.date} value={s.date}>{dateLabel(s.date)}</option>)}
      </select></label>
      <label>ပွဲစဉ်<select value={id ?? ""} disabled={!matches.length} onChange={e => setId(Number(e.target.value))}>
        {!matches.length && <option value="">ပွဲစဉ်မရှိပါ</option>}
        {matches.map(m => <option key={m.id} value={m.id}>{teamName(m.homeTeamId)} -vs- {teamName(m.awayTeamId)}</option>)}
      </select></label>
      <label>အမျိုးအစား<select value={goals ? "goal" : "body"} onChange={e => setGoals(e.target.value === "goal")}>
        <option value="body">ဘော်ဒီ</option><option value="goal">ဂိုးပေါင်း</option>
      </select></label>
      <button disabled={!match}><FileSearch />ကြည့်ရန်</button>
      <button type="button" onClick={() => navigate("/")}><XCircle />ထွက်ရန်</button>
    </form>
    {error && <p role="alert">{error}</p>}
    <div className="match-report-pair" key={String(!!report)}>
      <Side title={goals ? "အပေါ်" : match ? teamName(match.homeTeamId) : "—"} data={report?.left} names={names} />
      <Side title={goals ? "အောက်" : match ? teamName(match.awayTeamId) : "—"} data={report?.right} names={names} />
    </div>
  </main>;
}

export default function MatchReportPage() {
  const { scheduleDate } = useSchedule();
  const [date, changeDate] = useState(scheduleDate);
  return <ScheduleReport key={date} date={date} changeDate={changeDate} />;
}
