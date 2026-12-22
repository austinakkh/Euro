import { useEffect, useRef, useState } from "react";
import { BadgePercent, Save, RefreshCw, CircleX, X } from "lucide-react";
import { getDiscountAccounts, discountService } from "../../services/discountService";
import type { DiscountSettings } from "../../services/discountService";
import "../../styles/discount.css";

const EMPTY: DiscountSettings = { bodyCommission: "", goalCommission: "", discount: "" };

export default function DiscountDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fieldRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [accountsState] = useState(() => {
    try { return { accounts: getDiscountAccounts(), error: "" }; }
    catch { return { accounts: [{ id: "$CASH", name: "$CASH" }], error: "Unable to load customers." }; }
  });
  const discountAccounts = accountsState.accounts;
  const [accountId, setAccountId] = useState(discountAccounts[0]?.id ?? "");
  const [initial] = useState(() => {
    try { return { settings: discountService.get(discountAccounts[0]?.id ?? ""), error: "" }; }
    catch { return { settings: { ...EMPTY }, error: "Unable to load saved values. Please check local storage." }; }
  });
  const [settings, setSettings] = useState<DiscountSettings>(initial.settings);
  const [error, setError] = useState(initial.error || accountsState.error);
  const [status, setStatus] = useState("");

  function load(id: string) {
    setError("");
    setStatus("");
    try { setSettings(discountService.get(id)); }
    catch { setSettings({ ...EMPTY }); setError("Unable to load saved values. Please check local storage."); }
  }

  useEffect(() => {
const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function save() {
    setError(""); setStatus("");
    try {
      discountService.save(accountId, settings);
      setSettings(discountService.get(accountId));
      setStatus("သိမ်းဆည်းပြီးပါပြီ။");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save settings."); }
  }

  return <dialog ref={dialogRef} className="discount-dialog" aria-labelledby="discount-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="discount-title"><span id="discount-title"><BadgePercent size={17} />Discount / Commission</span><button type="button" aria-label="Close Discount" onClick={onClose}><X size={16} /></button></header>
    <div className="discount-workspace">
      <aside className="discount-accounts" aria-label="Accounts"><div className="discount-account-heading">အမည်</div>{discountAccounts.map(account => <button type="button" key={account.id} className={account.id === accountId ? "active" : ""} aria-pressed={account.id === accountId} onClick={() => { setAccountId(account.id); load(account.id); }}>{account.name}</button>)}</aside>
      <form className="discount-form" onSubmit={event => { event.preventDefault(); save(); }}>
        <div className="discount-fields">{([
          ["bodyCommission", "ကော် (ဘော်ဒီ)", "Body commission"],
          ["goalCommission", "ကော် (ဂိုးပေါင်း)", "Goal commission"],
          ["discount", "အကောက်", "အကောက်"],
        ] as const).map(([field, label, english], index) => <label key={field}><span>{label}</span><input ref={element => { fieldRefs.current[index] = element; }} type="text" inputMode="decimal" required aria-label={english} value={settings[field]} onFocus={event => event.currentTarget.select()} onClick={event => event.currentTarget.select()} onKeyDown={event => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          if (!event.repeat) fieldRefs.current[(index + 1) % 3]?.focus();
        }} onChange={event => { setSettings({ ...settings, [field]: event.target.value }); setStatus(""); setError(""); }} /></label>)}</div>
        {error && <p className="discount-error" role="alert">{error}</p>}
        <div className="discount-buttons">
          <button type="submit" disabled={!accountId}><Save color="#2878b5" />သိမ်းရန်</button>
          <button type="button" onClick={() => { load(accountId); }}><RefreshCw color="#16a34a" />အသစ်ပြန်</button>
          <button type="button" onClick={onClose}><CircleX color="#e02424" />ထွက်ရန်</button>
        </div>
      </form>
    </div>
    {status && <SaveConfirmation message={status} onDismiss={() => setStatus("")} />}
  </dialog>;
}

function SaveConfirmation({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  const confirmationRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = confirmationRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={confirmationRef} className="discount-save-confirmation" role="alertdialog" aria-labelledby="discount-save-message"
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onDismiss(); }}>
    <p id="discount-save-message">{message}</p>
    <button type="button" autoFocus onClick={onDismiss}>OK</button>
  </dialog>;
}



