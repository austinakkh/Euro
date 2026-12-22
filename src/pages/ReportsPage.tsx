import { useEffect, useRef, useState } from "react";
import { ClipboardList, FileSearch, Printer, X, ZoomIn, ZoomOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSchedule } from "../context/ScheduleContext";
import { scheduleService } from "../services/scheduleService";
import { getDiscountAccounts } from "../services/discountService";
import { dateLabel, reportRows } from "../services/reportRows";
import { dailySales } from "../services/dailySales";
import { firstPendingSchedule } from "../services/resultReports";
import ResizableTableHeader from "../components/common/ResizableTableHeader";
import Pager, { size } from "../components/sales/SlipPager";
import { useResizableColumns } from "../hooks/useResizableColumns";
import { reportPdf, type ReportDocument } from "../services/reportPdf";
import "../styles/reports.css";

const reports = [
  { label: "အ‌လျှော် စာရင်း", title: "Report Details", columns: ["စလစ်", "ထိုးသား", "ပွဲစဉ်", "အသင်း", "အမျိုးအစား", "နိုင်/ရှုံး ရာခိုင်နှုန်း", "ယူနစ်", "နိုင်/ရှုံး ပမာဏ", "နေ့စွဲ", "အဆ", "ပေါက်ဈေး"] },
  { label: "လက်ငင်းအလျှော်စာရင်း", title: "Win Lose", columns: ["စဉ်", "နေ့စွဲ (အချိန်)", "စလစ်", "ထိုးသား/ဒိုင်", "နိုင်/ရှုံး ပမာဏ", "ပေးငွေ", "ရ/ပေး", "စက်"] },
  { label: "ငွေစာရင်းရှင်းတမ်း", title: "Customer Win Lose", columns: ["စဉ်", "ထိုးသား", "နိုင်", "ရှုံး", "ရပေး", "နိုင်/ရှုံး ပမာဏ"] },
  { label: "နေ့စဉ် အရောင်းစာရင်း", title: "Daily Sales", columns: ["ထိုးသား/ဒိုင်", "ဘော်ဒီ(ယူနစ်)", "ဘော်ဒီ(ငွေ)", "ဂိုးပေါင်း(ယူနစ်)", "ဂိုးပေါင်း(ငွေ)", "ကော်", "ပမာဏ"] },
] as const;

function ReportTable({ index, report }: { index: number; report: ReportDocument }) {
  const [page, setPage] = useState(0);
  const { columns, rows } = report;
  const defaults = columns.map((_, i) => index === 0
    ? `${i === 0 ? 6 : i === 2 ? 22 : 8}%`
    : `${i === 0 ? 6 : 94 / (columns.length - 1)}%`);
  const { tableRef, dragging, columnWidths, header } = useResizableColumns(
    `euro_ui_report_columns_v1_${index}`, defaults, columns.map((_, i) => i === 0 ? 36 : 60),
  );
  return <>
    <div className="report-grid" key={page}>
      <table ref={tableRef} className="report-table resizable-table" data-resizing={dragging} aria-label={report.title}>
        <colgroup>{columnWidths.map((width, i) => <col key={i} style={{ width }} />)}</colgroup>
        <ResizableTableHeader columns={columns.map(label => ({ label }))} resize={header} />
        <tbody>{rows.slice(page * size, (page + 1) * size).map((row, i) =>
          <tr key={i}>{row.map((value, j) => <td key={j}>{value}</td>)}</tr>)}
          {!rows.length && <tr><td colSpan={columns.length}>စာရင်းမရှိပါ။</td></tr>}
        </tbody>
      </table>
    </div>
    <div className="report-status">
      <span role="status">{rows.length} records</span>
      <Pager count={rows.length} page={page} change={setPage} />
    </div>
  </>;
}

function PdfView({ report }: { report: ReportDocument }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let src = "";
    reportPdf(report, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      src = URL.createObjectURL(blob);
      setUrl(src);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      if (src) URL.revokeObjectURL(src);
    };
  }, [report]);
  if (failed) return <p className="report-error" role="alert">Unable to generate PDF.</p>;
  if (!url) return <p role="status">Preparing PDF...</p>;
  return <object className="report-pdf" type="application/pdf" data={url + "#view=FitH"} aria-label={report.title}>
    <a href={url} download="report.pdf">Download PDF</a>
  </object>;
}

function ReportPreview({ report, print, onClose }: { report: ReportDocument; print: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(100);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={dialogRef} className="report-preview" aria-labelledby="report-preview-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="report-preview-title"><span id="report-preview-title">{report.title}</span><button type="button" aria-label="Close preview" onClick={onClose}><X size={16} /></button></header>
    {!print ? <PdfView report={report} /> : <>
    <div className="report-preview-toolbar">
      <button type="button" onClick={() => window.print()}><Printer size={17} /> Print</button>
      <span className="report-toolbar-separator" />
      <button type="button" aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(value => value - 25)}><ZoomOut size={17} /></button>
      <select aria-label="Preview zoom" value={zoom} onChange={event => setZoom(Number(event.target.value))}>{[50, 75, 100, 125, 150].map(value => <option key={value} value={value}>{value}%</option>)}</select>
      <button type="button" aria-label="Zoom in" disabled={zoom >= 150} onClick={() => setZoom(value => value + 25)}><ZoomIn size={17} /></button>
      <button type="button" onClick={onClose}><X size={17} /> Close</button>
    </div>
    <div className="report-preview-canvas"><article className={report.summary ? "report-paper daily-paper" : "report-paper"} style={{ zoom: zoom / 100 }}>
      <h1>{report.title}</h1><p>{report.subtitle}</p>
      <table className="report-table report-paper-table">
        <thead><tr>{report.columns.map(column => <th key={column}>{column}</th>)}</tr></thead>
        <tbody>{report.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
        {report.summary && <tbody>
          <tr>{report.summary.totals.map((cell, i) => <td key={i}>{cell}</td>)}</tr>
          <tr><td colSpan={6}>ပေးငွေ</td><td>{report.summary.paid}</td></tr>
          <tr><td colSpan={6}>ကျန်ငွေ</td><td className="daily-balance">{report.summary.balance}</td></tr>
        </tbody>}
      </table>{!report.summary && <footer>{report.rows.length} records</footer>}
    </article></div>
    <div className="report-preview-status"><span>{report.rows.length} records</span><span>{zoom}%</span></div>
    </>}
  </dialog>;
}

export default function ReportsPage() {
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
        if (pending) return setError(`${dateLabel(pending)} အတွက် ဂိုးရလဒ်များတွင် “တွက်ရန်” ကို အရင်နှိပ်ပါ။`);
      }
      const { title, label, columns } = reports[index];
      setError("");
      if (index === 3) {
        const subtitle = `Term:    ${dateLabel(from)} ~ ${dateLabel(to)}`;
        setResult({ report: { title: label, subtitle, columns, ...dailySales(dates, names, account) }, print });
        return;
      }
      const rows = reportRows(index, dates, names, account, min, max);
      const subtitle = [dateLabel(from), dateLabel(to), names.get(account) ?? "All"].join("   /   ");
      const report = { title: title + "   " + label, subtitle, columns, rows };
      if (!print && index !== 3) setTable(report);
      else setResult({ report, print });
    } catch {
      setError("Unable to load saved sales.");
    }
  }
  return <section className="reports-page" aria-label="စာရင်းများ">
    <div className="report-controls" onChange={() => { setTable(null); setResult(null); setError(""); }}>
      <select className="report-types" size={4} aria-label="စာရင်းအမျိုးအစား" value={index} onChange={event => { setIndex(Number(event.target.value)); setError(""); }}>{reports.map((report, value) => <option key={report.title} value={value}>{report.label}</option>)}</select>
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
      <div className="report-actions">
        <button type="button" onClick={() => show(false)}><ClipboardList /><span>ကြည့်ရန်</span></button>
        <button type="button" onClick={() => show(true)}><FileSearch /><span>ပရင့်</span></button>
        <button type="button" onClick={() => navigate("/")}><X className="report-close-icon" /><span>ထွက်ရန်</span></button>
        {bySlip && <label className="report-group-check"><input type="checkbox" checked={omitZero} onChange={e => setOmitZero(e.target.checked)} />သုညမပါ</label>}
        {(index === 0 || bySlip) && <button type="button" className="report-print-button" onClick={() => show(true)}><Printer /><span>Dot Print</span></button>}
        {index === 1 && <fieldset className="report-print-scope"><legend>Print</legend>
          <label><input type="radio" name="report-scope" defaultChecked />All</label>
          <label><input type="radio" name="report-scope" disabled />Choice</label>
        </fieldset>}
      </div>
    </div>
    {error && <p className="report-error" role="alert">{error}</p>}
    {table && <ReportTable key={table.rows.length} index={index} report={table} />}
    {result && <ReportPreview report={result.report} print={result.print} onClose={() => setResult(null)} />}
  </section>;
}
