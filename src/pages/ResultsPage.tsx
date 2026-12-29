import ResizableTableHeader from "../components/common/ResizableTableHeader";
import { useResizableColumns } from "../hooks/useResizableColumns";
import ConfirmDialog from "../components/ConfirmDialog";
import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { useNavigate } from "react-router-dom";
import { Printer, RefreshCw, LogOut, LockKeyhole, Calculator } from "lucide-react";
import { useSchedule } from "../context/ScheduleContext";
import { useScheduleMatches } from "../hooks/useScheduleMatches";
import { matchService } from "../services/matchService";
import { enableResultReports, hasCalculatedResults } from "../services/resultReports";
import "../styles/results.css";

export default function ResultsPage() {
  const { scheduleDate } = useSchedule();
  return <ResultsWorkspace key={scheduleDate} scheduleDate={scheduleDate} />;
}

function ResultsWorkspace({ scheduleDate }: { scheduleDate: string }) {
  const { matches, visibleMatches, page, setPage, totalPages, teamName, refreshMatches } = useScheduleMatches(scheduleDate);
  const { tableRef, dragging, columnWidths, header } = useResizableColumns("euro_ui_results_columns_v1", ["5%", "29%", "8%", "6%", "8%", "29%", "7%", "8%"]);
  const [myanmar, setMyanmar] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [address, setAddress] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [error, setError] = useState("");
  const [scoreError, setScoreError] = useState("");
  const [scoreStatus, setScoreStatus] = useState("");
  const [confirmCalculation, setConfirmCalculation] = useState(false);
  const homeInputs = useRef(new Map<number, HTMLInputElement>());
  const awayInputs = useRef(new Map<number, HTMLInputElement>());
  const pendingFocus = useRef<number | null>(null);
  useEffect(() => {
    if (pendingFocus.current !== null) {
      homeInputs.current.get(pendingFocus.current)?.focus();
      pendingFocus.current = null;
    }
  }, [page]);
  function focusNextRow(id: number) {
    const nextIndex = matches.findIndex(match => match.id === id) + 1;
    const next = matches[nextIndex];
    if (!next) {
      pendingFocus.current = null;
      awayInputs.current.get(id)?.blur();
      setSelectedId(null);
      return;
    }
    const nextPage = Math.floor(nextIndex / 100) + 1;
    if (nextPage !== page) {
      pendingFocus.current = next.id;
      setPage(nextPage);
    } else {
      homeInputs.current.get(next.id)?.focus();
    }
  }
  const navigate = useNavigate();
  function saveScore(id: number, field: "homeGoals" | "awayGoals", value: number) {
    matchService.updateScore(id, field, value);
    refreshMatches();
    setScoreError(""); setScoreStatus("ဂိုးရလဒ် သိမ်းဆည်းပြီးပါပြီ။");
  }
  function prepareReports() {
    setConfirmCalculation(false);
    try {
      enableResultReports(scheduleDate);
      refreshMatches();
      setScoreError("");
      setScoreStatus("ဤအပတ်စဉ်အတွက် စာရင်းများ ကြည့်ရှုနိုင်ပါပြီ။");
    } catch {
      setScoreStatus("");
      setScoreError("စာရင်းများအတွက် ဂိုးရလဒ်များကို သိမ်းဆည်း၍ မရပါ။");
    }
  }
  function openSource() {
    try {
      const url = new URL(address);
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
      setSourceUrl(url.href);
      setError("");
    } catch { setError("Enter a valid http or https address."); }
  }
  return (
    <section className="results-page">
      <div className="results-left">
        <div className="results-table-scroll">
          <table ref={tableRef} data-resizing={dragging} className="results-table resizable-table">
            <colgroup>{columnWidths.map((width, index) => <col key={index} style={{ width }} />)}</colgroup>
            <ResizableTableHeader resize={header} columns={["No.", "Home Team", "Home", "-VS-", "Away", "Away Team", "End", "Close"].map(label => ({ label }))} />
            <tbody>
              {visibleMatches.map((match, index) => <tr key={match.id} className={selectedId === match.id ? "results-selected" : ""} onClick={() => setSelectedId(match.id)}>
                <td><button type="button" aria-label={`Select match ${(page - 1) * 100 + index + 1}`} onClick={() => setSelectedId(match.id)}>{(page - 1) * 100 + index + 1}</button></td>
                <td title={teamName(match.homeTeamId, myanmar)}>{teamName(match.homeTeamId, myanmar)}</td>
                <td><GoalInput inputRef={node => { if (node) homeInputs.current.set(match.id, node); else homeInputs.current.delete(match.id); }} onFocused={() => setSelectedId(match.id)} onEnter={() => awayInputs.current.get(match.id)?.focus()} value={match.homeGoals ?? 0} label={`Home goals: ${teamName(match.homeTeamId, myanmar)}`} onSave={value => saveScore(match.id, "homeGoals", value)} onError={message => { setScoreError(message); setScoreStatus(""); }} /></td><td>-vs-</td><td><GoalInput inputRef={node => { if (node) awayInputs.current.set(match.id, node); else awayInputs.current.delete(match.id); }} onFocused={() => setSelectedId(match.id)} onEnter={() => focusNextRow(match.id)} value={match.awayGoals ?? 0} label={`Away goals: ${teamName(match.awayTeamId, myanmar)}`} onSave={value => saveScore(match.id, "awayGoals", value)} onError={message => { setScoreError(message); setScoreStatus(""); }} /></td>
                <td title={teamName(match.awayTeamId, myanmar)}>{teamName(match.awayTeamId, myanmar)}</td>
                <td><input type="checkbox" checked={!!match.end} aria-label="End match" onChange={event => {
                  setScoreStatus("");
                  try {
                    matchService.setEnded(match.id, event.target.checked);
                    refreshMatches();
                    setScoreError("");
                  } catch {
                    setScoreError("ပွဲပြီးဆုံးမှု သိမ်းဆည်း၍ မရပါ။");
                  }
                }} /></td>
                <td><input type="checkbox" checked={match.close} disabled aria-label="Close match" /></td>
              </tr>)}
              {matches.length === 0 && <tr><td colSpan={8}>{scheduleDate ? "No matches in this schedule." : "Select a schedule first."}</td></tr>}
            </tbody>
          </table>
        </div>
        {scoreError && <p className="results-score-error" role="alert">{scoreError}</p>}
        {scoreStatus && <div className="results-score-status" role="status">{scoreStatus}</div>}
        <div className="results-pagination" hidden={totalPages === 1}><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page} / {totalPages} · {matches.length} matches</span><button disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button></div>
        <footer className="results-actions">
          <label><input type="checkbox" checked={myanmar} onChange={event => setMyanmar(event.target.checked)} />Show Myanmar</label>
          <div className="results-action-buttons">
            <button type="button" onClick={() => window.print()}><Printer size={21} />ပရင့်ထုတ်ရန်</button>
            <button type="button" disabled><LockKeyhole size={21} />ဂိုးရလဒ်ပေါင်း</button>
            <button type="button" disabled={!scheduleDate} onClick={() => setConfirmCalculation(true)}><Calculator size={21} />တွက်ရန်</button>
            <button type="button" onClick={() => navigate("/")}><LogOut size={21} />ထွက်ရန်</button>
          </div>
        </footer>
      </div>
      <div className="results-source">
        <form className="results-source-toolbar" onSubmit={event => { event.preventDefault(); openSource(); }}>
          <input aria-label="Results website address" placeholder="https://" value={address} onChange={event => setAddress(event.target.value)} />
          <button type="submit">Go <RefreshCw size={14} /></button>
        </form>
        {error && <p role="alert">{error}</p>}
        {sourceUrl ? <><a href={sourceUrl} target="_blank" rel="noreferrer">Open results website in browser</a><iframe key={sourceUrl} title="Results website" src={sourceUrl} sandbox="allow-scripts allow-forms" referrerPolicy="no-referrer" /></> : <p className="results-source-empty">Enter a results website address to view it here. Some websites require opening in a browser.</p>}
      </div>
      {confirmCalculation && <ConfirmDialog
        tone={hasCalculatedResults(scheduleDate) ? "warning" : "confirmation"}
        message={hasCalculatedResults(scheduleDate)
          ? "ဤအပတ်စဉ်ကို တွက်ချက်ပြီးပါပြီ။ လက်ရှိဂိုးရလဒ်များဖြင့် ထပ်မံတွက်ချက်လိုပါသလား။"
          : "ထည့်သွင်းထားသော ဂိုးရလဒ်များဖြင့် တွက်ချက်ရန် သေချာပါသလား။"}
        onConfirm={prepareReports}
        onCancel={() => setConfirmCalculation(false)}
      />}
    </section>
  );
}


function GoalInput({ value, label, onSave, onError, inputRef, onEnter, onFocused }: {
  inputRef?: Ref<HTMLInputElement>;
  onEnter: () => void;
  onFocused: () => void;
  value: number;
  label: string;
  onSave: (value: number) => void;
  onError: (message: string) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  const committed = useRef(value);
  const edited = useRef(false);
  function commit() {
    if (!edited.current) return true;
    edited.current = false;
    try {
      if (!/^\d+$/.test(draft)) throw new Error("ဂိုးအရေအတွက်ကို သုညနှင့်အထက် ကိန်းပြည့် ထည့်သွင်းပါ။");
      onSave(Number(draft));
      committed.current = Number(draft);
      setDraft(String(Number(draft)));
      return true;
    } catch (err) {
      onError(err instanceof Error ? err.message : "သိမ်းဆည်း၍ မရပါ။");
      setDraft(String(committed.current));
      return false;
    }
  }
  return <input ref={inputRef} className="results-goal-input" type="text" inputMode="numeric" aria-label={label} value={draft}
    onChange={event => setDraft(event.target.value)}
    onInput={() => { edited.current = true; }}
    onFocus={event => { onFocused(); event.currentTarget.select(); }}
    onClick={event => { event.stopPropagation(); onFocused(); event.currentTarget.select(); }}
    onBlur={commit}
    onKeyDown={event => {
      if (event.key === "Enter" && !event.nativeEvent.isComposing) {
        event.preventDefault();
        if (!event.repeat && commit()) onEnter();
      }
      if (event.key === "Escape") { event.preventDefault(); edited.current = false; setDraft(String(committed.current)); }
    }} />;
}




