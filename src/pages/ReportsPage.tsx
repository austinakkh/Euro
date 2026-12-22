import { useEffect, useRef, useState } from "react";
import { ClipboardList, FileSearch, Printer, X, ZoomIn, ZoomOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSchedule } from "../context/ScheduleContext";
import { scheduleService } from "../services/scheduleService";
import { useResizableColumns } from "../hooks/useResizableColumns";
import ResizableTableHeader from "../components/common/ResizableTableHeader";
import "../styles/reports.css";

const reports = [
  { label: "အ‌လျှော် စာရင်း", title: "Report Details", columns: ["စလစ်", "ထိုးသား", "ပွဲစဉ်", "အသင်း", "အမျိုးအစား", "နိုင်/ရှုံး ရာခိုင်နှုန်း", "ယူနစ်", "နိုင်/ရှုံး ပမာဏ", "နေ့စွဲ", "အဆ", "ပေါက်ဈေး"] },
  { label: "လက်ငင်းအလျှော်စာရင်း", title: "Win Lose", columns: ["စဉ်", "နေ့စွဲ (အချိန်)", "စလစ်", "ထိုးသား/ဒိုင်", "နိုင်/ရှုံး ပမာဏ", "ပေးငွေ", "ရ/ပေး", "စက်"] },
  { label: "ငွေစာရင်းရှင်းတမ်း", title: "Customer Win Lose", columns: ["စဉ်", "ထိုးသား", "နိုင်", "ရှုံး", "ရပေး", "နိုင်/ရှုံး ပမာဏ"] },
  { label: "နေ့စဉ် အရောင်းစာရင်း", title: "Daily Sales", columns: ["စဉ်", "နေ့စွဲ", "ထိုးသား", "စလစ်အရေအတွက်", "ယူနစ်", "ပမာဏ", "ပေးငွေ", "ကျန်ငွေ"] },
] as const;

function ReportTable({ index, preview = false }: { index: number; preview?: boolean }) {
  const report = reports[index];
  const defaults = report.columns.map((_, column) => index === 0
    ? `${column === 0 ? 6 : column === 2 ? 22 : 8}%`
    : `${column === 0 ? 6 : 94 / (report.columns.length - 1)}%`);
  const { tableRef, dragging, columnWidths, header } = useResizableColumns(
    `euro_ui_report_columns_v1_${index}`, defaults, report.columns.map((_, column) => column === 0 ? 36 : 60),
  );
  return <table ref={tableRef} data-resizing={dragging} className={`report-table resizable-table${preview ? " report-paper-table" : ""}`}>
    <colgroup>{columnWidths.map((width, column) => <col key={column} style={{ width }} />)}</colgroup>
    {preview ? <thead><tr>{report.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      : <ResizableTableHeader columns={report.columns.map(label => ({ label }))} resize={header} />}
    <tbody>{Array.from({ length: preview ? 22 : 14 }, (_, row) => <tr key={row} aria-hidden="true">{report.columns.map(column => <td key={column}>&nbsp;</td>)}</tr>)}</tbody>
    <tfoot><tr><td colSpan={report.columns.length}>Total: —</td></tr></tfoot>
  </table>;
}

function ReportPreview({ index, from, to, onClose }: { index: number; from: string; to: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(100);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={dialogRef} className="report-preview" aria-labelledby="report-preview-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="report-preview-title"><span id="report-preview-title">Preview</span><button type="button" aria-label="Close preview" onClick={onClose}><X size={16} /></button></header>
    <div className="report-preview-toolbar">
      <button type="button" onClick={() => window.print()}><Printer size={17} /> Print</button>
      <span className="report-toolbar-separator" />
      <button type="button" aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(value => value - 25)}><ZoomOut size={17} /></button>
      <select aria-label="Preview zoom" value={zoom} onChange={event => setZoom(Number(event.target.value))}>{[50, 75, 100, 125, 150].map(value => <option key={value} value={value}>{value}%</option>)}</select>
      <button type="button" aria-label="Zoom in" disabled={zoom >= 150} onClick={() => setZoom(value => value + 25)}><ZoomIn size={17} /></button>
      <button type="button" onClick={onClose}><X size={17} /> Close</button>
    </div>
    <div className="report-preview-canvas"><article className="report-paper" style={{ zoom: zoom / 100 }}>
      <h1>{reports[index].title}</h1><p>From {from || "—"} To {to || "—"}</p>
      <ReportTable index={index} preview /><footer>Report Footer</footer>
    </article></div>
    <div className="report-preview-status"><span>Page 1 of 1</span><span>{zoom}%</span></div>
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
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  function checkDates() {
    if (from && to && from > to) { setError("အစနေ့စွဲသည် အဆုံးနေ့စွဲထက် နောက်မကျရပါ။"); return false; }
    setError(""); return true;
  }
  return <section className="reports-page" aria-label="စာရင်းများ">
    <div className="report-controls">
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
        <label className="report-filter report-account"><span>ထိုးသား</span><select defaultValue="all"><option value="all">-ALL-</option></select></label>
        {index !== 0 && index !== 2 && <div className="report-slip-filters">
          <label className="report-filter"><span>စလစ် (မှ)</span><select><option>All</option></select></label>
          <label className="report-filter"><span>စလစ် (အထိ)</span><select><option>All</option></select></label>
        </div>}
      </div>
      <div className="report-actions">
        <button type="button" onClick={() => { if (checkDates()) setPreview(true); }}><ClipboardList /><span>ကြည့်ရန်</span></button>
        <button type="button" onClick={() => { if (checkDates()) setPreview(true); }}><FileSearch /><span>ပရင့်</span></button>
        <button type="button" onClick={() => navigate("/")}><X className="report-close-icon" /><span>ထွက်ရန်</span></button>
        {index !== 0 && index !== 2 && <label className="report-group-check"><input type="checkbox" defaultChecked />သုညမပါ</label>}
        {index !== 2 && <button type="button" className="report-print-button" onClick={() => { if (checkDates()) setPreview(true); }}><Printer /><span>Dot Print</span></button>}
        {index === 1 && <fieldset className="report-print-scope"><legend>Print</legend>
          <label><input type="radio" name="report-scope" defaultChecked />All</label>
          <label><input type="radio" name="report-scope" disabled />Choice</label>
        </fieldset>}
      </div>
    </div>
    {error && <p className="report-error" role="alert">{error}</p>}
    <div className="report-grid"><ReportTable key={index} index={index} /></div>
    <div className="report-status" role="status"><span>စာရင်းမရှိပါ။ No data.</span><span>0 records</span></div>
    {preview && <ReportPreview index={index} from={from} to={to} onClose={() => setPreview(false)} />}
  </section>;
}
