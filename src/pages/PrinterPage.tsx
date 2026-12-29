import { useEffect, useRef, useState } from "react";
import { CircleX, Minus, Printer, RefreshCw, Square, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { defaultFont, fields, fonts, printerDefaults, readPrinterSettings, savePrinterSettings, type Slot } from "../services/printerSettings";
import "../styles/printer.css";

const positions = ["Title", "Top left", "Top right", "Middle left", "Middle right", "Bottom left", "Bottom right",
  "Footer 1", "Footer 2", "Footer 3", "Footer 4"];

export default function PrinterPage() {
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const [settings, setSettings] = useState(() => readPrinterSettings() ?? printerDefaults());
  const [fontIndex, editFont] = useState<number | null>(null);
  const [mode, setMode] = useState<"normal" | "small" | "large">("normal");
  const [message, setMessage] = useState("");
  const close = () => navigate("/", { replace: true });
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  function updateSlot(index: number, patch: Partial<Slot>) {
    setSettings(prev => ({ ...prev, slots: prev.slots.map((s, i) => i === index ? { ...s, ...patch } : s) }));
  }
  function slot(index: number) {
    const field = settings.slots[index];
    return <div className="printer-slot" key={index}>
      <select aria-label={positions[index]} value={field.field}
        onChange={e => updateSlot(index, { field: e.target.value as Slot["field"] })}>
        {fields.map(f => <option key={f}>{f}</option>)}
      </select>
      <button type="button" aria-label={positions[index] + " font"} title="Change font"
        aria-pressed={fontIndex === index} onClick={() => editFont(index === fontIndex ? null : index)}>a</button>
    </div>;
  }
  function dimension(key: "width" | "x" | "y") {
    return <input aria-label={key === "width" ? "Slip Width" : key.toUpperCase() + " offset"}
      type="number" required min={key === "width" ? 0.1 : 0} step="0.1"
      value={Number.isNaN(settings[key]) ? "" : settings[key]}
      onChange={e => setSettings({ ...settings, [key]: e.target.valueAsNumber })} />;
  }
  return <dialog ref={dialog} className="printer-dialog" data-mode={mode} aria-labelledby="printer-title" onCancel={close}>
    <header>
      <Printer size={17} /><h1 id="printer-title">Printer Setting</h1>
      <button type="button" aria-label={mode === "small" ? "Restore" : "Minimize"} onClick={() => setMode(mode === "small" ? "normal" : "small")}><Minus /></button>
      <button type="button" aria-label={mode === "large" ? "Restore" : "Maximize"} onClick={() => setMode(mode === "large" ? "normal" : "large")}><Square /></button>
      <button type="button" aria-label="Close" onClick={close}><X /></button>
    </header>
    <form onChange={() => setMessage("")} onSubmit={e => {
      e.preventDefault();
      try {
        savePrinterSettings({ ...settings, company: settings.company.trim() });
        setMessage("Printer settings saved.");
      } catch { setMessage("Could not save. Check the settings and browser storage."); }
    }}>
      <section className="printer-format">
        <h2>Slip Format</h2>
        {slot(0)}
        <div className="printer-pairs">{[1, 2, 3, 4, 5, 6].map(slot)}</div>
        <div className="printer-footer">{[7, 8, 9, 10].map(slot)}</div>
      </section>
      <section className="printer-options">
        <label>Company Name :<input autoFocus required value={settings.company} onFocus={e => e.target.select()}
          onChange={e => setSettings({ ...settings, company: e.target.value })} /></label>
        <fieldset>
          {["Slip Printer", "Report Printer"].map(label => <label key={label}>{label} :
            <select disabled title="Choose the printer in the system print dialog"><option>Choose when printing</option></select>
          </label>)}
        </fieldset>
        <fieldset>
          <legend>Slip Position (mm)</legend>
          <label>Slip Width :{dimension("width")}</label>
          <label>Upper Left Corner (x,y) :<span>{dimension("x")}{dimension("y")}</span></label>
        </fieldset>
        {fontIndex !== null && <fieldset className="printer-font">
          <legend>{positions[fontIndex]} font</legend>
          <select aria-label="Font family" value={settings.slots[fontIndex].family}
            onChange={e => updateSlot(fontIndex, { family: e.target.value as Slot["family"] })}>
            {fonts.map(f => <option key={f}>{f}</option>)}
          </select>
          <input aria-label="Font size in pixels" type="number" min="1" required
            value={settings.slots[fontIndex].size || ""} onChange={e => updateSlot(fontIndex, { size: e.target.valueAsNumber })} />
          <label><input type="checkbox" checked={settings.slots[fontIndex].bold}
            onChange={e => updateSlot(fontIndex, { bold: e.target.checked })} />Bold</label>
        </fieldset>}
        <div role="status">{message}</div>
        <footer>
          <button type="button" onClick={() => {
            setSettings({ ...settings, slots: settings.slots.map((s, i) => ({ ...s, ...defaultFont(i) })) });
            setMessage("Default fonts restored. Click Update to save.");
          }}>Reset Default Font</button>
          <button type="submit"><RefreshCw />Update</button>
          <button type="button" onClick={close}><CircleX />Exit</button>
        </footer>
      </section>
    </form>
  </dialog>;
}
