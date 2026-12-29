import { useEffect, useRef, useState } from "react";
import { ClipboardList, FileSearch, Printer, X, ZoomIn, ZoomOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSchedule } from "../context/ScheduleContext";
import { scheduleService } from "../services/scheduleService";
import { getDiscountAccounts } from "../services/discountService";
import { dateLabel, reportRows } from "../services/reportRows";
import { dailySales } from "../services/dailySales";
import { detailReportPrint } from "../services/detailReportPrint";
import { reportWithTotals, winLoseReportPrint } from "../services/winLoseReportPrint";
import { firstPendingSchedule } from "../services/resultReports";
import ResizableTableHeader from "../components/common/ResizableTableHeader";
import Pager, { size } from "../components/sales/SlipPager";
import { useResizableColumns } from "../hooks/useResizableColumns";
import type { ReportDocument } from "../services/reportPdf";
import ReportPages from "../components/reports/ReportPages";
import ReportCell from "../components/reports/ReportCell";
import IdentityFilters from "../components/IdentityFilters";
import type { IdentityFilter } from "../types/identity";
import { identityService } from "../services/identityService";
import "../styles/reports.css";

const reports = [
  { label: "အလျှော်စာရင်း", title: "အလျှော်စာရင်း", columns: ["စလစ်", "ထိုးသား", "ပွဲစဉ်", "အသင်း", "အမျိုးအစား", "နိုင်/ရှုံး ရာခိုင်နှုန်း", "ယူနစ်", "နိုင်/ရှုံး ပမာဏ", "နေ့စွဲ", "အဆ", "ပေါက်ဈေး"] },
  { label: "လက်ငင်းအလျှော်စာရင်း", title: "Win Lose", columns: ["စဉ်", "နေ့စွဲ (အချိန်)", "စလစ်", "ထိုးသား/ဒိုင်", "နိုင်/ရှုံး ပမာဏ", "ပေးငွေ", "ရ/ပေး", "စက်"] },
  { label: "ငွေစာရင်းရှင်းတမ်း", title: "Customer Win Lose", columns: ["စဉ်", "ထိုးသား", "နိုင်", "ရှုံး", "ရပေး", "နိုင်/ရှုံး ပမာဏ"] },
  { label: "နေ့စဉ် အရောင်းစာရင်း", title: "Daily Sales", columns: ["ထိုးသား/ဒိုင်", "ဘော်ဒီ(ယူနစ်)", "ဘော်ဒီ(ငွေ)", "ဂိုးပေါင်း(ယူနစ်)", "ဂိုးပေါင်း(ငွေ)", "ကော်", "ပမာဏ"] },
] as const;

const bettorColumns = ["စလစ်", "ပွဲစဉ်", "အသင်း", "အမျိုးအစား", "", "ယူနစ်", "ပေါက်ဈေး", "အဆ", "ကော်", "နိုင်/ရှုံး ရာခိုင်နှုန်း", "နိုင်/ရှုံး ပမာဏ"];
const bettorWidths = [7, 21, 10, 9, 3, 6, 7, 5, 5, 12, 15];

function ReportTable({ index, report }: { index: number | "bettor"; report: ReportDocument }) {
  const [page, setPage] = useState(0);
  const [selected, select] = useState(0);
  const bettor = index === "bettor";
  const { columns, rows } = report;
  const defaults = bettor ? bettorWidths.map(width => width + "%") : columns.map((_, i) => index === 0
    ? `${i === 0 ? 6 : i === 2 ? 22 : 8}%`
    : `${i === 0 ? 6 : 94 / (columns.length - 1)}%`);
  const { tableRef, dragging, columnWidths, header } = useResizableColumns(
    `euro_ui_report_columns_v1_${index}`, defaults, columns.map((_, i) => bettor && i === 4 ? 26 : i === 0 ? 36 : 60),
  );
  return <>
    <div className={report.detailPrint ? "report-grid detail-grid" : "report-grid"} key={page}>
      <table ref={tableRef} className="report-table resizable-table" data-resizing={dragging} aria-label={report.title}>
        <colgroup>{columnWidths.map((width, i) => <col key={i} style={{ width }} />)}</colgroup>
        <ResizableTableHeader columns={columns.map(label => ({ label }))} resize={header} />
        <tbody>{rows.slice(page * size, (page + 1) * size).map((row, i) =>
          <tr key={i} tabIndex={bettor ? 0 : undefined} className={bettor && selected === i ? "active" : undefined}
            onFocus={bettor ? () => select(i) : undefined} onClick={bettor ? () => select(i) : undefined}>
            {row.map((value, j) => <td key={j}><ReportCell column={columns[j]} value={value} /></td>)}</tr>)}
          {!rows.length && <tr><td colSpan={columns.length}>စာရင်းမရှိပါ။</td></tr>}
        </tbody>
      </table>
    </div>
    <div className="report-status">
      <span role="status">{rows.length} records</span>
      <Pager count={rows.length} page={page} change={p => { select(0); setPage(p); }} />
    </div>
  </>;
}

function ReportPreview({ report, onClose }: { report: ReportDocument; print: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(100);
  const [pageCount, setPageCount] = useState(0);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={dialogRef} className="report-preview" aria-labelledby="report-preview-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="report-preview-title"><span id="report-preview-title">{report.title}</span><button type="button" aria-label="Close preview" onClick={onClose}><X size={16} /></button></header>
    
    <div className="report-preview-toolbar">
      <button type="button" disabled={!pageCount} onClick={() => window.print()}><Printer size={17} /> Print / Save PDF</button>
      <span className="report-toolbar-separator" />
      <button type="button" aria-label="Zoom out" disabled={zoom <= 25} onClick={() => setZoom(value => value - 25)}><ZoomOut size={17} /></button>
      <select aria-label="Preview zoom" value={zoom} onChange={event => setZoom(Number(event.target.value))}>{[25, 50, 75, 100, 125, 150].map(value => <option key={value} value={value}>{value}%</option>)}</select>
      <button type="button" aria-label="Zoom in" disabled={zoom >= 150} onClick={() => setZoom(value => value + 25)}><ZoomIn size={17} /></button>
      <button type="button" onClick={onClose}><X size={17} /> Close</button>
    </div>
    <div className="report-preview-canvas">
      <ReportPages report={report} zoom={zoom} onPageCount={setPageCount} />
    </div>
    <div className="report-preview-status"><span>{report.rows.length} records / {pageCount} pages</span><span>{zoom}%</span></div>

  </dialog>;
}

export default function ReportsPage({ bettor = false }: { bettor?: boolean }) {
  const { scheduleDate } = useSchedule();
  const schedules = scheduleService.getAll();
  const defaultSchedule = schedules.some(schedule => schedule.date === scheduleDate) ? scheduleDate : schedules[0]?.date ?? "";
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [selectedFrom, setFrom] = useState(defaultSchedule);
  const [selectedTo, setTo] = useState(defaultSchedule);
  const from = selectedFrom || defaultSchedule;
  const to = selectedTo || defaultSchedule;
  const [names] = useState(() => new Map(getDiscountAccounts().map(a => [a.id, a.name])));
  const [account, setAccount] = useState("");
  const [identity, setIdentity] = useState<IdentityFilter>({});
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const bySlip = index === 1;
  const [omitZero, setOmitZero] = useState(true);
  const [result, setResult] = useState<{ report: ReportDocument; print: boolean } | null>(null);
  const [table, setTable] = useState<ReportDocument | null>(null);
  const [error, setError] = useState("");
  function show(print: boolean) {
    setResult(null);
    if (!print) setTable(null);
    if (!from || !to) return setError("အပတ်စဉ် ရွေးချယ်ပါ။");
    if (from > to) return setError("အစနေ့စွဲသည် အဆုံးနေ့စွဲထက် နောက်မကျရပါ။");
    const min = bySlip && first ? Number(first) : 1;
    const max = bySlip && last ? Number(last) : Number.MAX_SAFE_INTEGER;
    if (![min, max].every(Number.isSafeInteger) || min < 1 || min > max) return setError("Invalid slip range.");
    try {
      const dates = schedules.map(s => s.date).filter(d => d >= from && d <= to).sort();
      if (index !== 3) {
        const pending = firstPendingSchedule(dates);
        if (pending) return setError(`${dateLabel(pending)} အတွက် ဂိုးရလဒ်များ မတွက်ရသေးပါ`);
      }
      const { title, label, columns } = reports[index];
      const scope = [
        identity.operatorId ? `စက်ကိုင်: ${identityService.operators(true).find(item => item.id === identity.operatorId)?.name ?? "—"}` : "",
        identity.machineId ? `စက်: ${identityService.machines(true).find(item => item.id === identity.machineId)?.name ?? "—"}` : "",
      ].filter(Boolean).join(" / ");
      setError("");
      const range = `From ${dateLabel(from)}\u2003to ${dateLabel(to)}`;
      if (bettor) {
        const report = {
          title: "ထိုးသားစာရင်း", subtitle: range + " / " + (names.get(account) ?? "All"),
          columns: bettorColumns, widths: bettorWidths,
          rows: reportRows("bettor", dates, names, account, min, max),
        };
        if (print) setResult({ report, print });
        else setTable(report);
        return;
      }
      const accountLabel = index === 3 ? undefined : names.get(account) ?? (index === 0 ? undefined : "All");
      const subtitle = [range, accountLabel, scope].filter(Boolean).join("   /   ");
      if (index === 3) {
        setResult({ report: { title: label, subtitle, columns, ...dailySales(dates, names, account, identity) }, print });
        return;
      }
      const rows = reportRows(index, dates, names, account, min, max, identity);
      const report = { title: index === 1 || index === 2 ? label : title + "   " + label, subtitle, columns, rows };
      if (!print && index !== 3) setTable(index === 0 ? detailReportPrint(columns, rows, subtitle) : report);
      else setResult({ report: index === 0 ? detailReportPrint(columns, rows, subtitle)
        : index === 1 ? winLoseReportPrint(report) : index === 2 ? reportWithTotals(report, [4, 5]) : report, print });
    } catch {
      setError("Unable to load saved sales.");
    }
  }
  return <section className={bettor ? "reports-page bettor-report" : "reports-page"} aria-label={bettor ? "ထိုးသားစာရင်း" : "စာရင်းများ"}>
    <div className="report-controls" onChange={() => { setTable(null); setResult(null); setError(""); }}>
      {!bettor && <select className="report-types" size={4} aria-label="စာရင်းအမျိုးအစား" value={index} onChange={event => { setIndex(Number(event.target.value)); setError(""); }}>{reports.map((report, value) => <option key={report.title} value={value}>{report.label}</option>)}</select>}
      <div className="report-filter-grid">
        <label className="report-filter"><span>အပါတ်စဉ်မှ</span><select value={from || defaultSchedule} disabled={schedules.length === 0} onChange={event => setFrom(event.target.value)}>
          {schedules.length === 0 && <option value="">အပါတ်စဉ်မရှိပါ</option>}
          {schedules.map(schedule => <option key={schedule.date} value={schedule.date}>{schedule.date.split("-").reverse().join("/")}</option>)}
        </select></label>
        <label className="report-filter"><span>အပါတ်စဉ်အထိ</span><select value={to || defaultSchedule} disabled={schedules.length === 0} onChange={event => setTo(event.target.value)}>
          {schedules.length === 0 && <option value="">အပါတ်စဉ်မရှိပါ</option>}
          {schedules.map(schedule => <option key={schedule.date} value={schedule.date}>{schedule.date.split("-").reverse().join("/")}</option>)}
        </select></label>
        <label className="report-filter report-account"><span>ထိုးသား</span><select value={account} onChange={event => setAccount(event.target.value)}>
          <option value="">-ALL-</option>{[...names].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></label>
        {bySlip && <div className="report-slip-filters">
          <label className="report-filter"><span>စလစ် (မှ)</span><input type="number" min="1" placeholder="All" value={first} onChange={e => setFirst(e.target.value)} /></label>
          <label className="report-filter"><span>စလစ် (အထိ)</span><input type="number" min="1" placeholder="All" value={last} onChange={e => setLast(e.target.value)} /></label>
        </div>}
      </div>
      {!bettor && <div className="report-identity-filters"><IdentityFilters value={identity} onChange={setIdentity} /></div>}
      <div className="report-actions">
        <button type="button" onClick={() => show(false)}><ClipboardList /><span>ကြည့်ရန်</span></button>
        <button type="button" onClick={() => show(true)}>{bettor ? <Printer /> : <FileSearch />}<span>ပရင့်</span></button>
        <button type="button" onClick={() => navigate("/")}><X className="report-close-icon" /><span>ထွက်ရန်</span></button>
        {bySlip && <label className="report-group-check"><input type="checkbox" checked={omitZero} onChange={e => setOmitZero(e.target.checked)} />သုညမပါ</label>}
        {!bettor && (index === 0 || bySlip) && <button type="button" className="report-print-button" onClick={() => show(true)}><Printer /><span>Dot Print</span></button>}
        {index === 1 && <fieldset className="report-print-scope"><legend>Print</legend>
          <label><input type="radio" name="report-scope" defaultChecked />All</label>
          <label><input type="radio" name="report-scope" disabled />Choice</label>
        </fieldset>}
      </div>
    </div>
    {error && <p className="report-error" role="alert">{error}</p>}
    {table && <ReportTable key={table.rows.length} index={bettor ? "bettor" : index} report={table} />}
    {result && <ReportPreview report={result.report} print={result.print} onClose={() => setResult(null)} />}
  </section>;
}
