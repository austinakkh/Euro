import { useEffect, useRef, useState } from "react";
import SaveConfirmation from "../SaveConfirmation";
import { UserRound, Save, CircleX, X } from "lucide-react";
import { customerService } from "../../services/customerService";
import type { Customer } from "../../services/customerService";
import "../../styles/customer.css";

export default function CustomerDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<Customer["type"]>("customer");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    nameRef.current?.focus();
    return () => dialog?.close();
  }, []);
  function save() {
    setError(""); setStatus("");
    try {
      customerService.create({ name, phone, type });
      setName(""); setPhone("");
      setStatus("သိမ်းဆည်းပြီးပါပြီ။");
      nameRef.current?.focus();
    } catch (err) { setError(err instanceof Error ? err.message : "သိမ်းဆည်း၍ မရပါ။"); }
  }
  return <dialog ref={dialogRef} className="customer-dialog" aria-labelledby="customer-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="customer-title"><span id="customer-title"><UserRound size={16} />Customer Setup</span><button type="button" aria-label="Close Customer Setup" onClick={onClose}><X size={16} /></button></header>
    <form className="customer-form" onSubmit={event => { event.preventDefault(); save(); }}>
      <label className="customer-field"><span>အမည်</span><input ref={nameRef} required value={name} onChange={event => { setName(event.target.value); setStatus(""); setError(""); }} /></label>
      <label className="customer-field"><span>ဖုန်းနံပါတ်</span><input type="tel" value={phone} onChange={event => { setPhone(event.target.value); setStatus(""); }} /></label>
      <fieldset className="customer-type"><legend>အမျိုးအစား</legend><label><input type="radio" name="customer-type" value="customer" checked={type === "customer"} onChange={() => { setType("customer"); setStatus(""); }} />ထိုးသား</label><label><input type="radio" name="customer-type" value="dealer" checked={type === "dealer"} onChange={() => { setType("dealer"); setStatus(""); }} />ဒိုင်</label></fieldset>
      {error && <p className="customer-error" role="alert">{error}</p>}
      <div className="customer-buttons"><button type="submit"><Save size={17} />သိမ်းရန်</button><button type="button" onClick={onClose}><CircleX size={17} />ထွက်ရန်</button></div>
    </form>
    {status && <SaveConfirmation message={status} onDismiss={() => setStatus("")} />}
  </dialog>;
}

