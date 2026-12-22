import { salesService } from "../services/salesService";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TriangleAlert, X } from "lucide-react";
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

const initialOdds: SaleOddsDraft = { line: "0", adjustment: "0", odd: "1" };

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
  const savingRef = useRef(false);
  const [accountId, setAccountId] = useState("$CASH");
  const [rates, setRates] = useState(initial.rates);
  const [ratesError, setRatesError] = useState(initial.error);
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);
  const [selection, setSelection] = useState<SaleSelection | null>(null);
  const [odds, setOdds] = useState(initialOdds);
  const [units, setUnits] = useState("0");
  const [manualPayment, setManualPayment] = useState<string | undefined>(undefined);
  const [items, setItems] = useState<TemporarySaleItem[]>([]);
  const [goalWarning, setGoalWarning] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const oddsRef = useRef<HTMLInputElement>(null);
  const unitRef = useRef<HTMLInputElement>(null);
  const paymentRef = useRef<HTMLInputElement>(null);
  const [oddsFocusRequest, requestOddsFocus] = useState(0);
  useLayoutEffect(() => {
    if (!oddsFocusRequest) return;
    oddsRef.current?.focus();
    oddsRef.current?.select();
  }, [oddsFocusRequest]);
  const commission = (selection?.kind === "Body" ? rates.bodyCommission : rates.goalCommission) || "0";
  function selectTeam(next: SaleSelection) {
    try {
      const latest = matchService.getBySchedule(scheduleDate).find(match => match.id === next.match.id);
      if (!latest) throw new Error("ပွဲစဉ်ကို ရှာမတွေ့ပါ။");
      const current = { ...next, match: latest };
      setOdds(getSaleOdds(current));
      setSelection(current);
      setManualPayment(undefined);
      setError("");
      requestOddsFocus(previous => previous + 1);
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
  function changeAccount(id: string) {
    setAccountId(id);
    setManualPayment(undefined);
    try { setRates(discountService.get(id)); setRatesError(""); setError(""); }
    catch { setRatesError("Unable to load commission settings."); }
  }
  function resetEntry() {
    setSelection(null);
    setSelectedMatchId(null);
    setOdds(initialOdds);
    setUnits("0");
    setManualPayment(undefined);
    setError("");
  }
  function addItem(paymentOverride?: string) {
    try {
      if (ratesError) throw new Error(ratesError);
      const latest = selection && matchService.getBySchedule(scheduleDate).find(match => match.id === selection.match.id);
      if (selection && !latest) throw new Error("ပွဲစဉ်ကို ရှာမတွေ့ပါ။");
      const current = selection && latest ? { ...selection, match: latest } : null;
      if (!current) throw new Error("အသင်း ရွေးချယ်ပါ။");
      validateSaleOdds(odds);
      const amount = paymentOverride ?? calculateSalePayment(units, unitPrice, commission);
      const item = createTemporarySaleItem(current, units, amount, teamName, odds, accountId, Number(commission), Number(rates.discount || "0"));
      if (paymentOverride === undefined) item.unitPrice = Number(unitPrice);
      setItems(previous => [...previous, item]);
      setSelectedItemId(item.id);
      resetEntry();
      unitRef.current?.blur();
      paymentRef.current?.blur();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to add temporary row."); }
  }
  function requestSave() {
    if (savingRef.current || !items.length || savedState.error || goalWarning) return;
    try {
      const draftMatches = new Set(items.map(item => item.matchId));
      const scoredMatches = matchService.getBySchedule(scheduleDate).filter(match =>
        draftMatches.has(match.id) && (match.homeGoals !== undefined || match.awayGoals !== undefined),
      );
      if (scoredMatches.length) {
        setGoalWarning(scoredMatches.map(match => `${teamName(match.homeTeamId)} -vs- ${teamName(match.awayTeamId)} (${match.homeGoals ?? 0}-${match.awayGoals ?? 0})`));
        return;
      }
      saveSales();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to check goal results. Temporary entries have been kept."); }
  }
  function saveSales() {
    if (savingRef.current || !items.length || savedState.error) return;
    savingRef.current = true;
    try {
      const savedBalances = salesService.save(scheduleDate, items, selection ? String(Math.round(totalPayment)) : payment);
      setBalances(savedBalances);
      setItems([]); setSelectedItemId(null);
      resetEntry();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save sales. Temporary entries have been kept.");
    } finally { savingRef.current = false; }
  }
  const totalPayment = items.reduce((sum, item) => sum + Math.round(item.payment * 100), 0) / 100;
  let entryAmount = "0.00";
  if (selection && units.trim() !== "" && Number(units) !== 0) {
    try { entryAmount = calculateSalePayment(units, unitPrice, commission); }
    catch { entryAmount = ""; }
  }
  const displayedAmount = selection ? entryAmount : totalPayment.toFixed(2);
  const payment = manualPayment ?? (displayedAmount === "" ? "" : String(Math.round(Number(displayedAmount))));
  const warning = error || ratesError || savedState.error;
  return <section className="sales-page">
    <header className="sales-title-bar">
      <span>Sale — {scheduleDate || "No schedule selected"}</span>
      {warning ? (
        <div className="sales-entry-error" role="alert" title={warning}>
          <TriangleAlert size={14} aria-hidden="true" />
          <span>{warning}</span>
        </div>
      ) : null}
      <button type="button" aria-label="Close Sales" onClick={() => navigate("/")}><X size={15} /></button>
    </header>
    <SalesForm selection={selection} matches={matches} teamName={teamName} onSelectTeam={selectTeam}
      odds={odds} onOddsChange={value => { setOdds(value); setError(""); }} oddsRef={oddsRef} onOddsEnter={advanceToUnits}
      units={units} payment={payment} totalUnits={items.reduce((sum, item) => sum + item.units, 0)} totalPayment={displayedAmount}
      onUnitsChange={value => { setUnits(value); setManualPayment(undefined); setError(""); }} onPaymentChange={value => { setManualPayment(value); setError(""); }}
      unitRef={unitRef} paymentRef={paymentRef} onUnitsEnter={() => addItem()} onAddItem={() => addItem(manualPayment)}
      accounts={initial.accounts} accountId={accountId} onAccountChange={changeAccount} bodyCommission={rates.bodyCommission || "0"} goalCommission={rates.goalCommission || "0"}
      commission={Number(selection ? commission : items.find(item => item.id === selectedItemId)?.commission ?? 0).toFixed(2)} />
    <div className="sales-workspace">
      <div className="sales-left-panel"><SalesItemsTable items={items} selectedId={selectedItemId} onSelect={setSelectedItemId} onRemove={id => { setItems(previous => previous.filter(item => item.id !== id)); setSelectedItemId(null); }} /><SalesActions onSave={requestSave} canSave={items.length > 0 && !savedState.error} teamCount={new Set(items.filter(item => item.type === "Body").map(item => item.teamId)).size} /></div>
      <div className="sales-right-panel"><SalesMatchTable selectedId={selectedMatchId} onSelectRow={setSelectedMatchId} balances={balances} balancesUnavailable={!!savedState.error} scheduleDate={scheduleDate} onSelectTeam={selectTeam} onFavoriteChanged={match => {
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
    {goalWarning && <GoalSaveWarning matches={goalWarning} onCancel={() => setGoalWarning(null)} onConfirm={() => { setGoalWarning(null); saveSales(); }} />}
  </section>;
}

function GoalSaveWarning({ matches, onCancel, onConfirm }: { matches: string[]; onCancel: () => void; onConfirm: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={dialogRef} className="sales-goal-warning" aria-labelledby="sales-goal-warning-title" aria-describedby="sales-goal-warning-description" onCancel={event => { event.preventDefault(); onCancel(); }}>
    <h2 id="sales-goal-warning-title"><TriangleAlert size={21} />သတိပြုရန်</h2>
    <p id="sales-goal-warning-description">ဂိုးရလဒ် ထည့်သွင်းထားသော ပွဲစဉ်များ ပါဝင်နေပါသည်။ ယခင်အရောင်းစာရင်းများနှင့် ပေါင်းမိနိုင်သဖြင့် စစ်ဆေးပါ။ ဆက်လက်သိမ်းဆည်းမလား။</p>
    <ul>{matches.map(match => <li key={match}>{match}</li>)}</ul>
    <div className="sales-goal-warning-actions">
      <button type="button" autoFocus onClick={onCancel}>မသိမ်းပါ</button>
      <button type="button" onClick={onConfirm}>ဆက်လက်သိမ်းရန်</button>
    </div>
  </dialog>;
}




