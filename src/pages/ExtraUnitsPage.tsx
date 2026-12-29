import { useRef, useState } from "react";
import { CircleX, Copy, Mail, Minus, Plus, Smartphone, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSchedule } from "../context/ScheduleContext";
import { useScheduleMatches } from "../hooks/useScheduleMatches";
import { salesService } from "../services/salesService";
import { extraMessage, extraTime, smsDraft } from "../utils/extraUnits";
import Pager from "../components/sales/SlipPager";
import "../styles/extra-units.css";

function Fixture({ name, time, checked, toggle }: {
  name: string; time: string; checked: boolean; toggle: () => void;
}) {
  const [open, expand] = useState(false);
  const Icon = open ? Minus : Plus;
  return <li>
    <div>
      <button type="button" aria-expanded={open} aria-label={name} onClick={() => expand(!open)}>
        <Icon size={12} />
      </button>
      <label title={name}><input type="checkbox" aria-label={time + " " + name} checked={checked} onChange={toggle} />{time}</label>
    </div>
    {open && <label className="extra-child"><input type="checkbox" checked={checked} onChange={toggle} />{name}</label>}
  </li>;
}

export default function ExtraUnitsPage() {
  const navigate = useNavigate();
  const { scheduleDate } = useSchedule();
  const { matches, visibleMatches, teamName, page, setPage } = useScheduleMatches(scheduleDate);
  const [balances] = useState(() => {
    try { return salesService.getBalances(salesService.getBySchedule(scheduleDate)); }
    catch { return null; }
  });
  const [selected, setSelected] = useState(new Set<number>());
  const [status, setStatus] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const phone = useRef<HTMLInputElement>(null);
  const preview = useRef<HTMLTextAreaElement>(null);
  const name = (home: number, away: number) => teamName(home, false) + " -Vs- " + teamName(away, false);
  const message = balances ? matches.filter(m => selected.has(m.id)).map(m =>
    extraMessage(m, name(m.homeTeamId, m.awayTeamId), balances.get(m.id))).join("\n") : "";

  function toggle(id: number) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
    setStatus("");
  }
  function openPhone() {
    setStatus("");
    dialog.current?.showModal();
    phone.current?.focus();
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setStatus("Message copied.");
    } catch {
      preview.current?.select();
      setStatus("Press Ctrl+C to copy.");
    }
  }
  return <main className="extra-units" aria-label="Message Extra Units">
    <aside>
      <header>{scheduleDate.split("-").reverse().join("/")}
        <Pager page={page - 1} count={matches.length} change={p => setPage(p + 1)} />
      </header>
      <ul key={page}>
        {!balances ? <li role="alert">အရောင်းစာရင်းများ ဖတ်ရှု၍ မရပါ။</li> :
          !matches.length ? <li>ပွဲစဉ်မရှိပါ။</li> :
          visibleMatches.map(m => <Fixture key={m.id} name={name(m.homeTeamId, m.awayTeamId)}
            time={extraTime(m.time)} checked={selected.has(m.id)} toggle={() => toggle(m.id)} />)}
      </ul>
    </aside>
    <section>
      <div className="extra-actions">
        <button disabled={!message} onClick={openPhone}><Mail />Send</button>
        <button disabled={!message} onClick={openPhone}><Mail />Send Via Phone</button>
        <button onClick={() => navigate("/")}><CircleX />Exit</button>
        <button className="extra-copy" aria-label="Copy message" title="Copy message" disabled={!message} onClick={copy}><Copy size={18} /></button>
      </div>
      {status && <div role="status">{status}</div>}
      <textarea aria-label="Message preview" ref={preview} readOnly value={message} />
    </section>
    <dialog ref={dialog} aria-labelledby="phone-title" onClose={() => {
      if (phone.current) { phone.current.value = ""; phone.current.setCustomValidity(""); }
    }}>
      <header id="phone-title"><Smartphone size={17} />PhoneNo
        <button aria-label="Close" onClick={() => dialog.current?.close()}><X size={16} /></button>
      </header>
      <form onSubmit={e => {
        e.preventDefault();
        const input = phone.current;
        if (!input) return;
        const url = smsDraft(input.value, message);
        if (!url) {
          input.setCustomValidity("Enter a valid phone number.");
          input.reportValidity();
          return;
        }
        dialog.current?.close();
        setStatus("Finish sending in your SMS app. If it doesn’t open, copy the message.");
        window.location.href = url;
      }}>
        <label>Phone No : <input ref={phone} type="tel" required autoComplete="off"
          onInput={e => e.currentTarget.setCustomValidity("")} /></label>
        <footer><button>Send</button><button type="button" onClick={() => dialog.current?.close()}>Cancel</button></footer>
      </form>
    </dialog>
  </main>;
}
