import { salesService } from "../services/salesService";
import { useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { useSchedule } from "../context/ScheduleContext";
import SalesForm from "../components/sales/SalesForm";
import SalesItemsTable from "../components/sales/SalesItemsTable";
import SalesMatchTable from "../components/sales/SalesMatchTable";
import SalesActions from "../components/sales/SalesActions";
import { useScheduleMatches } from "../hooks/useScheduleMatches";
import { matchService } from "../services/matchService";
import { discountService, getDiscountAccounts } from "../services/discountService";
import { calculateSalePayment, createTemporarySaleItem, getSaleOdds, validateSaleOdds } from "../services/salesDraft";
import type { SaleBalance, SaleOddsDraft, SaleSelection, TemporarySaleItem } from "../types/sales";
import "../styles/sales.css";

export default function SalesPage() {
  const { scheduleDate, unitPrice } = useSchedule();
  return <SalesWorkspace key={scheduleDate} scheduleDate={scheduleDate} unitPrice={unitPrice} />;
}

function SalesWorkspace({ scheduleDate, unitPrice }: { scheduleDate: string; unitPrice: string }) {
  const navigate = useNavigate();
  const { matches, teamName, refreshMatches } = useScheduleMatches(scheduleDate);
  const [initial] = useState(() => {
    try { return { accounts: getDiscountAccounts(), rates: discountService.get("$CASH"), error: "" }; }
    catch { return { accounts: [{ id: "$CASH", name: "$CASH" }], rates: { bodyCommission: "", goalCommission: "", discount: "" }, error: "Unable to load customers or commission settings." }; }
  });
  const [savedState] = useState(() => {
    try { return { balances: salesService.getBalances(salesService.getBySchedule(scheduleDate)), error: "" }; }
    catch { return { balances: new Map<number, SaleBalance>(), error: "Unable to load saved sales. Saving is blocked to preserve existing records." }; }
  });
  const [balances, setBalances] = useState(savedState.balances);
  const [saveStatus, setSaveStatus] = useState("");
  const savingRef = useRef(false);
  const [accountId, setAccountId] = useState("$CASH");
  const [rates, setRates] = useState(initial.rates);
  const [ratesError, setRatesError] = useState(initial.error);
  const [selection, setSelection] = useState<SaleSelection | null>(null);
  const [odds, setOdds] = useState<SaleOddsDraft>({ line: "0", adjustment: "0", odd: "1" });
  const [units, setUnits] = useState("0");
  const [payment, setPayment] = useState("0");
  const [items, setItems] = useState<TemporarySaleItem[]>([]);
  const [error, setError] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const oddsRef = useRef<HTMLInputElement>(null);
  const unitRef = useRef<HTMLInputElement>(null);
  const paymentRef = useRef<HTMLInputElement>(null);
  const [focusRequest, setFocusRequest] = useState<{ target: "odds" | "payment" } | null>(null);
  useLayoutEffect(() => {
    if (!focusRequest) return;
    const input = focusRequest.target === "odds" ? oddsRef.current : paymentRef.current;
    input?.focus(); input?.select();
  }, [focusRequest]);
  const commission = (selection?.kind === "Body" ? rates.bodyCommission : rates.goalCommission) || "0";
  function selectTeam(next: SaleSelection) {
    setSaveStatus("");
    try {
      const latest = matchService.getBySchedule(scheduleDate).find(match => match.id === next.match.id);
      if (!latest) throw new Error("ပွဲစဉ်ကို ရှာမတွေ့ပါ။");
      const current = { ...next, match: latest };
      setOdds(getSaleOdds(current));
      setSelection(current);
      setPayment("0");
      setError("");
      setFocusRequest({ target: "odds" });
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to select match."); }
  }
  function advanceToUnits() {
    try {
      if (!selection) throw new Error("အသင်း ရွေးချယ်ပါ။");
      validateSaleOdds(odds);
      setError("");
      unitRef.current?.focus(); unitRef.current?.select();
    } catch (err) { setError(err instanceof Error ? err.message : "Invalid odds."); }
  }
  function advanceToPayment() {
    try {
      if (!selection) throw new Error("အသင်း ရွေးချယ်ပါ။");
      if (ratesError) throw new Error(ratesError);
      validateSaleOdds(odds);
      const amount = calculateSalePayment(units, unitPrice, commission);
      setPayment(amount);
      setError("");
      setFocusRequest({ target: "payment" });
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to calculate payment."); }
  }
  function changeAccount(id: string) {
    setAccountId(id);
    setPayment("0");
    try { setRates(discountService.get(id)); setRatesError(""); setError(""); }
    catch { setRatesError("Unable to load commission settings."); }
  }
  function addItem() {
    setSaveStatus("");
    try {
      if (ratesError) throw new Error(ratesError);
      const latest = selection && matchService.getBySchedule(scheduleDate).find(match => match.id === selection.match.id);
      if (selection && !latest) throw new Error("ပွဲစဉ်ကို ရှာမတွေ့ပါ။");
      const current = selection && latest ? { ...selection, match: latest } : null;
      const item = createTemporarySaleItem(current, units, payment, teamName, odds, accountId, Number(commission));
      setItems(previous => [...previous, item]);
      setSelectedItemId(item.id);
      setUnits("0"); setPayment("0"); setError("");
      setFocusRequest(null);
      paymentRef.current?.blur();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to add temporary row."); }
  }
  function saveSales() {
    if (savingRef.current || !items.length || savedState.error) return;
    savingRef.current = true;
    try {
      const savedBalances = salesService.save(scheduleDate, items);
      setBalances(savedBalances);
      setItems([]); setSelectedItemId(null);
      setUnits("0"); setPayment("0"); setError("");
      setSaveStatus("အရောင်းစာရင်း သိမ်းဆည်းပြီးပါပြီ။");
      setFocusRequest({ target: "odds" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save sales. Temporary entries have been kept.");
    } finally { savingRef.current = false; }
  }
  const totalPayment = (items.reduce((sum, item) => sum + Math.round(item.payment * 100), 0) / 100).toFixed(2);
  return <section className="sales-page">
    <header className="sales-title-bar"><span>Sale — {scheduleDate || "No schedule selected"}</span><button type="button" aria-label="Close Sales" onClick={() => navigate("/")}><X size={15} /></button></header>
    <SalesForm selection={selection} matches={matches} teamName={teamName} onSelectTeam={selectTeam}
      odds={odds} onOddsChange={value => { setOdds(value); setError(""); }} oddsRef={oddsRef} onOddsEnter={advanceToUnits}
      units={units} payment={payment} totalUnits={items.reduce((sum, item) => sum + item.units, 0)} totalPayment={totalPayment}
      onUnitsChange={value => { setUnits(value); setPayment("0"); setError(""); }} onPaymentChange={value => { setPayment(value); setError(""); }}
      unitRef={unitRef} paymentRef={paymentRef} onUnitsEnter={advanceToPayment} onAddItem={addItem}
      accounts={initial.accounts} accountId={accountId} onAccountChange={changeAccount} bodyCommission={rates.bodyCommission || "0"} goalCommission={rates.goalCommission || "0"} />
    {(error || ratesError || savedState.error) && <div className="sales-entry-error" role="alert">{error || ratesError || savedState.error}</div>}
    {saveStatus && <div className="sales-save-status" role="status">{saveStatus}</div>}
    <div className="sales-workspace">
      <div className="sales-left-panel"><SalesItemsTable items={items} selectedId={selectedItemId} onSelect={setSelectedItemId} onRemove={id => { setItems(previous => previous.filter(item => item.id !== id)); setSelectedItemId(null); }} /><SalesActions onSave={saveSales} canSave={items.length > 0 && !savedState.error} teamCount={new Set(items.filter(item => item.type === "Body").map(item => item.teamId)).size} /></div>
      <div className="sales-right-panel"><SalesMatchTable balances={balances} balancesUnavailable={!!savedState.error} scheduleDate={scheduleDate} onSelectTeam={selectTeam} onFavoriteChanged={match => {
        refreshMatches();
        setSelection(previous => previous?.match.id === match.id ? { ...previous, match } : previous);
      }} onOddsChanged={match => {
        refreshMatches();
        if (selection?.match.id === match.id) {
          const next = { ...selection, match };
          setSelection(next); setOdds(getSaleOdds(next));
        }
      }} /></div>
    </div>
  </section>;
}




