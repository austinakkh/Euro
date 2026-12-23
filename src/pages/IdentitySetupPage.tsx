import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Monitor, Pencil, Plus, Save, Trash2, UserRound, X } from "lucide-react";
import { identityService } from "../services/identityService";
import type { NamedIdentity } from "../types/identity";
import ConfirmDialog from "../components/ConfirmDialog";
import SaveConfirmation from "../components/SaveConfirmation";
import Pager, { size } from "../components/sales/SlipPager";
import "../styles/identity.css";

function SetupDialog({ operator, current, close, saved }: {
  operator: boolean; current?: NamedIdentity; close: () => void; saved: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(current?.name ?? "");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); dialog?.querySelector("input")?.focus(); return () => dialog?.close(); }, []);
  return <dialog className="identity-dialog" ref={ref} aria-labelledby="identity-setup-title" onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <header><span id="identity-setup-title">{operator ? <UserRound size={19} /> : <Monitor size={19} />}{operator ? "User Setup" : "Machine Setup"}</span><button type="button" aria-label="Close" disabled={busy} onClick={close}><X size={16} /></button></header>
    <form onSubmit={async event => {
      event.preventDefault(); if (busy) return;
      setError(""); setBusy(true);
      try {
        if (operator && password !== repeat) throw new Error("Password နှစ်ခု မတူပါ။");
        if (operator) await identityService.saveOperator(name, password, current?.id);
        else identityService.saveMachine(name, current?.id);
        saved();
      } catch (err) { setError(err instanceof Error ? err.message : "သိမ်းဆည်း၍မရပါ။"); }
      finally { setBusy(false); }
    }}>
      <fieldset disabled={busy}>
        <label>{operator ? "User Name" : "Machine Name"}<input autoFocus required minLength={1} autoComplete="off" value={name} onChange={e => setName(e.target.value)} onFocus={e => e.currentTarget.select()} /></label>
        {operator && <>
          <label>Password<input required={!current} minLength={1} type="password" autoComplete="new-password" placeholder={current ? "မပြောင်းလျှင် အလွတ်ထားပါ" : ""} value={password} onChange={e => setPassword(e.target.value)} /></label>
          <label>Re-Password<input required={!current || !!password} minLength={1} type="password" autoComplete="new-password" value={repeat} onChange={e => setRepeat(e.target.value)} /></label>
        </>}
        {error && <p className="identity-error" role="alert">{error}</p>}
        <footer><button className="identity-primary" type="submit"><Save size={16} />{busy ? "ခဏစောင့်ပါ…" : "OK"}</button><button type="button" onClick={close}>Cancel</button></footer>
      </fieldset>
    </form>
  </dialog>;
}

export default function IdentitySetupPage({ kind }: { kind: "operators" | "machines" }) {
  const navigate = useNavigate();
  const operator = kind === "operators";
  const [records, setRecords] = useState(() => operator ? identityService.operators() : identityService.machines());
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<{ current?: NamedIdentity } | null>(null);
  const [deleting, setDeleting] = useState<NamedIdentity | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const filtered = records.filter(item => item.name.toLowerCase().includes(search.trim().toLowerCase()));
  const active = filtered.find(item => item.id === selected);
  function reload() { setRecords(operator ? identityService.operators() : identityService.machines()); setError(""); }
  return <section className="identity-setup-page">
    <div className="identity-setup-search"><label>{operator ? "အမည်" : "Machine Name"}<input aria-label={operator ? "Search operator" : "Search machine"} value={search} onChange={e => { setSearch(e.target.value); setPage(0); setSelected(null); }} /></label></div>
    <div className="identity-setup-grid"><table>
      <thead><tr><th>No.</th><th>{operator ? "Name" : "Machine Name"}</th></tr></thead>
      <tbody>{filtered.slice(page * size, (page + 1) * size).map((item, index) => <tr key={item.id} className={selected === item.id ? "active" : ""} tabIndex={0}
        onClick={() => setSelected(item.id)} onFocus={() => setSelected(item.id)} onDoubleClick={() => setEditing({ current: item })}
        onKeyDown={e => { if (e.key === "F2") { e.preventDefault(); setEditing({ current: item }); } }}>
        <td>{page * size + index + 1}</td><td>{item.name}</td>
      </tr>)}{!filtered.length && <tr><td colSpan={2}>စာရင်းမရှိပါ။</td></tr>}</tbody>
    </table></div>
    {error && <p className="identity-error" role="alert">{error}</p>}
    <footer className="identity-setup-actions"><span>{filtered.length} records</span><Pager count={filtered.length} page={page} change={setPage} />
      <button type="button" onClick={() => setEditing({})}><Plus size={19} />New</button>
      <button type="button" disabled={!active} onClick={() => setEditing({ current: active })}><Pencil size={18} />Edit</button>
      <button type="button" className="identity-delete" disabled={!active} onClick={() => { setError(""); setDeleting(active!); }}><Trash2 size={18} />Delete</button>
      <button type="button" onClick={() => navigate("/")}><X size={18} />Exit</button>
    </footer>
    {editing && <SetupDialog operator={operator} current={editing.current} close={() => setEditing(null)} saved={() => { setEditing(null); reload(); setStatus("သိမ်းဆည်းပြီးပါပြီ။"); }} />}
    {deleting && <ConfirmDialog tone="danger" message={`${deleting.name} ကို ဖျက်ရန် သေချာပါသလား။ ယခင်စာရင်းများတွင် မှတ်တမ်းကျန်ရှိပါမည်။`} error={error}
      onCancel={() => { setDeleting(null); setError(""); }} onConfirm={() => {
        try { identityService.remove(kind, deleting.id); setDeleting(null); setSelected(null); setPage(0); reload(); setStatus("ဖျက်ပြီးပါပြီ။"); }
        catch (err) { setError(err instanceof Error ? err.message : "ဖျက်၍မရပါ။"); }
      }} />}
    {status && <SaveConfirmation message={status} onDismiss={() => setStatus("")} />}
  </section>;
}
