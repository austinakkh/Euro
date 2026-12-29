import { salesService } from "../services/salesService";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSalesSound } from "../hooks/useSalesSound";
import { TriangleAlert, X } from "lucide-react";
import { useSchedule } from "../context/ScheduleContext";
import SalesForm from "../components/sales/SalesForm";
import SalesItemsTable from "../components/sales/SalesItemsTable";
import SalesMatchTable from "../components/sales/SalesMatchTable";
import SalesActions from "../components/sales/SalesActions";
import SessionBadge from "../components/SessionBadge";
import ConfirmDialog from "../components/ConfirmDialog";
import PrintSaleReceipt from "../components/sales/SaleReceipt";
import { getSalesOptions, saveSalesOptions } from "../services/salesOptions";
import { hasMatchStarted, matchStartTime } from "../utils/matchStart";
import { useScheduleMatches } from "../hooks/useScheduleMatches";
import { matchService } from "../services/matchService";
import { discountService, getDiscountAccounts } from "../services/discountService";
import { calculateSalePayment, createTemporarySaleItem, getSaleOdds, validateSaleOdds } from "../services/salesDraft";
import type { SaleBalance, SaleOddsDraft, SaleSelection, TemporarySaleItem, SavedSaleBatch } from "../types/sales";
import "../styles/sales.css";

const initialOdds: SaleOddsDraft = { line: "0", adjustment: "0", odd: "1" };

export default function SalesPage() {
  const { scheduleDate, unitPrice } = useSchedule();
  return <SalesWorkspace key={scheduleDate} scheduleDate={scheduleDate} unitPrice={unitPrice} />;
}

function SalesWorkspace({ scheduleDate, unitPrice }: { scheduleDate: string; unitPrice: string }) {
  const playSound = useSalesSound();
  const navigate = useNavigate();
  const [options, setOptions] = useState(getSalesOptions);
  const [now, setNow] = useState(() => Date.now());
  const { matches, teamName, refreshMatches } = useScheduleMatches(scheduleDate, { hideByTime: options.hideByTime, now });
  const [receipt, setReceipt] = useState<SavedSaleBatch | null>(null);
  const finishReceipt = useCallback(() => setReceipt(null), []);
  useEffect(() => {
    if (!options.hideByTime) return;
    const next = matches.reduce((earliest, match) => {
      const start = matchStartTime(match);
      return start !== null && start > now ? Math.min(earliest, start) : earliest;
    }, Infinity);
    const timer = Number.isFinite(next) ? window.setTimeout(() => setNow(Date.now()), Math.min(2147483647, Math.max(1, next - now + 10))) : undefined;
    function refreshClock() { setNow(Date.now()); }
    window.addEventListener("focus", refreshClock);
    document.addEventListener("visibilitychange", refreshClock);
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      window.removeEventListener("focus", refreshClock);
      document.removeEventListener("visibilitychange", refreshClock);
    };
  }, [options.hideByTime, matches, now]);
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
  const [paymentWarning, setPaymentWarning] = useState(false);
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
      if (options.hideByTime && hasMatchStarted(latest, Date.now())) throw new Error("ဤပွဲစဉ်၏ သတ်မှတ်ချိန် ကျော်လွန်သွားပါပြီ။");
      const current = { ...next, match: latest };
      setOdds(getSaleOdds(current));
      setSelection(current);
      setManualPayment(undefined);
      setError("");
      requestOddsFocus(previous => previous + 1);
      playSound("select");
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
      playSound("added");
      setSelectedItemId(item.id);
      resetEntry();
      unitRef.current?.blur();
      paymentRef.current?.blur();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to add temporary row."); }
  }
  function requestSave() {
    if (savingRef.current || !items.length || savedState.error || goalWarning || paymentWarning || receipt) return;
    if (accountId === "$CASH" && Math.round(Number(payment) * 100) !== Math.round(totalPayment * 100)) {
      setPaymentWarning(true);
      return;
    }
    continueSave();
  }
  function continueSave() {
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
      if (options.printAfterSave) {
        try {
          const saved = salesService.getBySchedule(scheduleDate).find(batch => batch.items.some(item => item.id === items[0].id));
          if (!saved) throw new Error();
          setReceipt(saved);
        } catch { setError("အရောင်းစာရင်း သိမ်းပြီးပါပြီ။ ပရင့်အတွက် စလစ်ကို ပြန်ဖွင့်၍ မရပါ။"); }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save sales. Temporary entries have been kept.");
    } finally { savingRef.current = false; }
  }
  const totalPayment = items.reduce((sum, item) => sum + Math.round(item.payment * 100), 0) / 100;
  const displayedAmount = totalPayment.toFixed(2);
  const payment = manualPayment ?? String(Math.round(totalPayment));
  const warning = error || ratesError || savedState.error;
  return <section className="sales-page">
    <header className="sales-title-bar">
      <span>Sale — {scheduleDate || "No schedule selected"}</span>
      <SessionBadge hasTemporarySales={items.length > 0} />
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
      onUnitsChange={value => { setUnits(value); setError(""); }} onPaymentChange={value => { setManualPayment(value); setError(""); }}
      unitRef={unitRef} paymentRef={paymentRef} onUnitsEnter={() => addItem()} onAddItem={() => addItem(manualPayment)}
      accounts={initial.accounts} accountId={accountId} onAccountChange={changeAccount} bodyCommission={rates.bodyCommission || "0"} goalCommission={rates.goalCommission || "0"}
      commission={Number(selection ? commission : items.find(item => item.id === selectedItemId)?.commission ?? 0).toFixed(2)} />
    <div className="sales-workspace">
      <div className="sales-left-panel"><SalesItemsTable items={items} matches={matches} selectedId={selectedItemId} onSelect={setSelectedItemId} onRemove={id => { setItems(previous => previous.filter(item => item.id !== id)); setSelectedItemId(null); }} /><SalesActions onSave={requestSave} canSave={items.length > 0 && !savedState.error && !receipt} options={options} onOptionsChange={next => { setNow(Date.now()); setOptions(next); saveSalesOptions(next); }} teamCount={new Set(items.filter(item => item.type === "Body").map(item => item.teamId)).size} /></div>
      <div className="sales-right-panel"><SalesMatchTable filter={{ hideByTime: options.hideByTime, now }} selectedId={selectedMatchId} onSelectRow={setSelectedMatchId} balances={balances} balancesUnavailable={!!savedState.error} scheduleDate={scheduleDate} onSelectTeam={selectTeam} onFavoriteChanged={match => {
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
    {paymentWarning && <ConfirmDialog tone="warning"
      message="$CASH အတွက် ပေးငွေနှင့် ပမာဏ မတူညီပါ။ ဆက်လက်သိမ်းဆည်းလိုပါသလား။"
      onConfirm={() => { setPaymentWarning(false); continueSave(); }}
      onCancel={() => setPaymentWarning(false)} />}
    {goalWarning && <GoalSaveWarning matches={goalWarning} onCancel={() => setGoalWarning(null)} onConfirm={() => { setGoalWarning(null); saveSales(); }} />}
    {receipt && <PrintSaleReceipt batch={receipt} accounts={initial.accounts} onDone={finishReceipt} />}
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




