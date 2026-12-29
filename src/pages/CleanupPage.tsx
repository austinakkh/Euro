import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DatabaseX, X } from "lucide-react";
import { useSchedule } from "../context/ScheduleContext";
import { scheduleService } from "../services/scheduleService";
import "../styles/cleanup.css";

export default function CleanupPage() {
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const { scheduleDate } = useSchedule();
  const [dates] = useState(() => scheduleService.getAll().map(s => s.date));
  const current = dates.includes(scheduleDate) ? scheduleDate : dates[0] ?? "";
  const [from, setFrom] = useState(current);
  const [to, setTo] = useState(current);
  const [filename, setFilename] = useState("");
  const close = () => navigate("/", { replace: true });
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const options = dates.length ? dates.map(date =>
    <option key={date} value={date}>{date.split("-").reverse().join("/")}</option>
  ) : <option value="">အပတ်စဉ်မရှိပါ</option>;

  return <dialog className="cleanup-dialog" ref={dialog} aria-labelledby="cleanup-title" onCancel={close}>
    <header>
      <h1 id="cleanup-title">Clean Database</h1>
      <button type="button" aria-label="Close" onClick={close}><X size={17} /></button>
    </header>
    <div className="cleanup-dates">
      <label>အပတ်စဉ်မှ
        <select autoFocus disabled={!dates.length} value={from} onChange={e => setFrom(e.target.value)}>{options}</select>
      </label>
      <label>အပတ်စဉ်အထိ
        <select disabled={!dates.length} value={to} onChange={e => setTo(e.target.value)}>{options}</select>
      </label>
    </div>
    {from > to && <p role="alert">အစနေ့စွဲသည် အဆုံးနေ့စွဲထက် နောက်မကျရပါ။</p>}
    <div className="cleanup-actions">
      <button type="button" disabled aria-label="More options">…</button>
      <button type="button" disabled title="Cleanup is not configured"><DatabaseX size={34} />ရှင်းရန်</button>
      <button type="button" onClick={close}><X size={38} strokeWidth={5} />ပိတ်</button>
    </div>
    <section aria-labelledby="restore-title">
      <h2 id="restore-title">Restore</h2>
      <input readOnly aria-label="Selected backup file" value={filename} title={filename} />
      <input type="file" hidden ref={picker} onChange={e => setFilename(e.target.files?.[0]?.name ?? "")} />
      <button type="button" onClick={() => picker.current?.click()}>Browse</button>
      <select disabled aria-label="Restore schedule"><option /></select>
      <button type="button" disabled title="Restore is not configured">Restore</button>
    </section>
  </dialog>;
}
