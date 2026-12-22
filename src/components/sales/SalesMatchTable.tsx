import ResizableTableHeader from "../common/ResizableTableHeader";
import { useResizableColumns } from "../../hooks/useResizableColumns";
import SalesOddsInput from "./SalesOddsInput";
import { matchService } from "../../services/matchService";
import type { Match } from "../../types/match";
import type { SaleBalance, SaleSelection } from "../../types/sales";
import type { MouseEvent } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowBigUp, ArrowBigDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useScheduleMatches } from "../../hooks/useScheduleMatches";
import { formatMatchTime } from "../../utils/matchDisplay";

export default function SalesMatchTable({ selectedId, onSelectRow, scheduleDate, onSelectTeam, onOddsChanged, onFavoriteChanged, balances, balancesUnavailable, filter }: { selectedId: number | null; onSelectRow: (id: number | null) => void; balances: Map<number, SaleBalance>; balancesUnavailable: boolean; scheduleDate: string; onSelectTeam: (selection: SaleSelection) => void; onOddsChanged: (match: Match) => void; onFavoriteChanged: (match: Match) => void; filter: { hideByTime: boolean; now: number } }) {
  const { matches, visibleMatches, page, setPage, totalPages, teamName, refreshMatches } = useScheduleMatches(scheduleDate, filter);
  const { tableRef, dragging, columnWidths, header } = useResizableColumns("euro_ui_sales_match_columns_v1", ["14px", "66px", "64px", undefined, undefined, "64px", "35px", "35px", "14%", "14%", "32px"], [12, 58, 58, 64, 64, 58, 28, 28, 70, 70, 30]);
  const [oddsError, setOddsError] = useState("");
  const [oddsStatus, setOddsStatus] = useState("");
  const oddsBody = useRef<HTMLTableSectionElement>(null);
  const pendingIndex = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (pendingIndex.current === null) return;
    oddsBody.current?.querySelectorAll<HTMLInputElement>(".sales-odds-input")[pendingIndex.current]?.focus();
    pendingIndex.current = null;
  }, [page]);
  function advanceOdds(index: number) {
    const next = oddsBody.current?.querySelectorAll<HTMLInputElement>(".sales-odds-input")[index];
    if (next) next.focus();
    else if (page < totalPages) {
      pendingIndex.current = 0;
      setPage(page + 1);
    }
  }
  function saveOdds(match: Match, field: "hdp" | "overUnder", value: string) {
    matchService.updateField(match.id, field, value);
    refreshMatches();
    onOddsChanged({ ...match, [field]: value });
    setOddsError(""); setOddsStatus("ဈေး သိမ်းဆည်းပြီးပါပြီ။");
  }
  const favoriteDialog = useRef<HTMLDialogElement>(null);
  const [pendingFavorite, setPendingFavorite] = useState<{
    match: Match; teamId: number; x: number; y: number;
  } | null>(null);
  function requestFavorite(event: MouseEvent<HTMLButtonElement>, match: Match, teamId: number) {
    event.preventDefault();
    setPendingFavorite({ match, teamId, x: event.clientX, y: event.clientY });
  }
  useLayoutEffect(() => {
    const dialog = favoriteDialog.current;
    if (!dialog || !pendingFavorite) return;
    dialog.showModal();
    dialog.style.left = Math.max(8, Math.min(pendingFavorite.x, window.innerWidth - dialog.offsetWidth - 8)) + "px";
    dialog.style.top = Math.max(8, Math.min(pendingFavorite.y, window.innerHeight - dialog.offsetHeight - 8)) + "px";
  }, [pendingFavorite]);
  function makeFavorite(match: Match, teamId: number) {
    try {
      const updated = matchService.setFavoriteTeam(match.id, teamId);
      onSelectRow(match.id); refreshMatches(); onFavoriteChanged(updated);
      setOddsError(""); setOddsStatus("အပေါ်အသင်း ပြောင်းလဲပြီးပါပြီ။");
    } catch (error) { showOddsError(error instanceof Error ? error.message : "Unable to change upper team."); }
  }
  function showOddsError(message: string) { setOddsError(message); setOddsStatus(""); }
  return (
    <div className="sales-match-panel">
      <div className="sales-table-scroll">
        <table ref={tableRef} data-resizing={dragging} className="sales-table sales-match-table resizable-table">
          <colgroup>{columnWidths.map((width, index) => <col key={index} style={{ width }} />)}</colgroup>
          <ResizableTableHeader resize={header} columns={["", "Time", "HDP", "Home Team", "Away Team", "O/U", "Over", "Under", "Body Extra", "Total Goal Extra", "G"].map(label => ({ label }))} />
          <tbody ref={oddsBody}>
            {visibleMatches.map((match, index) => (
              <tr key={match.id} onFocus={() => onSelectRow(match.id)} className={selectedId === match.id ? "sales-match-selected" : ""} onClick={() => onSelectRow(match.id)}>
                <td><button type="button" className="sales-row-select" aria-label={`Select ${teamName(match.homeTeamId)} versus ${teamName(match.awayTeamId)}`} onClick={() => onSelectRow(match.id)}>{selectedId === match.id ? "▸" : "·"}</button></td>
                <td>{formatMatchTime(match.time)}</td><td><SalesOddsInput onAdvance={() => advanceOdds(index * 2 + 1)} value={match.hdp} label={`HDP: ${teamName(match.homeTeamId)} versus ${teamName(match.awayTeamId)}`} onSave={value => saveOdds(match, "hdp", value)} onError={showOddsError} /></td>
                <td className={match.homeFavorite !== false ? "sales-team-favorite" : "sales-team-other"} title={teamName(match.homeTeamId)}><button type="button" className="sales-team-button" title="Right-click to make this team upper/red" onContextMenu={event => { requestFavorite(event, match, match.homeTeamId); }} onClick={() => onSelectTeam({ match, kind: "Body", teamId: match.homeTeamId })}>{teamName(match.homeTeamId)}</button></td>
                <td className={match.homeFavorite === false ? "sales-team-favorite" : "sales-team-other"} title={teamName(match.awayTeamId)}><button type="button" className="sales-team-button" title="Right-click to make this team upper/red" onContextMenu={event => { requestFavorite(event, match, match.awayTeamId); }} onClick={() => onSelectTeam({ match, kind: "Body", teamId: match.awayTeamId })}>{teamName(match.awayTeamId)}</button></td>
                <td><SalesOddsInput onAdvance={() => advanceOdds(index * 2 + 2)} value={match.overUnder} label={`O/U: ${teamName(match.homeTeamId)} versus ${teamName(match.awayTeamId)}`} onSave={value => saveOdds(match, "overUnder", value)} onError={showOddsError} /></td><td><button type="button" className="sales-market-button" aria-label={`Over: ${teamName(match.homeTeamId)} versus ${teamName(match.awayTeamId)}`} onClick={() => onSelectTeam({ match, kind: "Over", teamId: null })}><ArrowBigUp className="sales-over-arrow" aria-hidden="true" /></button></td><td><button type="button" className="sales-market-button" aria-label={`Under: ${teamName(match.homeTeamId)} versus ${teamName(match.awayTeamId)}`} onClick={() => onSelectTeam({ match, kind: "Under", teamId: null })}><ArrowBigDown className="sales-under-arrow" aria-hidden="true" /></button></td>
                <td className={balanceColor(balances.get(match.id)?.body ?? 0)} title="Saved Body units: red = upper, blue = lower, black = balanced">{balancesUnavailable ? "—" : formatBalance(balances.get(match.id)?.body ?? 0, "H")}</td><td className={balanceColor(balances.get(match.id)?.goal ?? 0)} title="Saved Goal units: red = Over, blue = Under, black = balanced">{balancesUnavailable ? "—" : formatBalance(balances.get(match.id)?.goal ?? 0, "O")}</td><td title="Goal result">{`${match.homeGoals ?? 0}-${match.awayGoals ?? 0}`}</td>
              </tr>
            ))}
            {matches.length === 0 && <tr><td colSpan={11}>{scheduleDate ? "No matches in this schedule." : "Select a schedule in Home first."}</td></tr>}
          </tbody>
        </table>
      </div>
      <dialog ref={favoriteDialog} className="sales-favorite-dialog" aria-labelledby="favorite-question"
        onClose={() => setPendingFavorite(null)}>
        {pendingFavorite && <div>
          <span id="favorite-question"><strong>{teamName(pendingFavorite.teamId)}</strong> ကို အပေါ်အသင်း သတ်မှတ်မလား။</span>
          <button type="button" onClick={() => {
            favoriteDialog.current?.close();
            makeFavorite(pendingFavorite.match, pendingFavorite.teamId);
          }}>OK</button>
          <button type="button" aria-label="Cancel" title="Cancel (Esc)" onClick={() => favoriteDialog.current?.close()}>
            <X size={16} />
          </button>
        </div>}
      </dialog>
      {oddsError && <div className="sales-entry-error" role="alert">{oddsError}</div>}
      {oddsStatus && <span className="sales-status-announcement" role="status">{oddsStatus}</span>}
      <div className="sales-record-navigation">
        <button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => { setPage(page - 1); onSelectRow(null); }}><ChevronLeft /></button>
        <span>Page {page} of {totalPages} · {matches.length} matches</span>
        <button type="button" aria-label="Next page" disabled={page === totalPages} onClick={() => { setPage(page + 1); onSelectRow(null); }}><ChevronRight /></button>
      </div>
    </div>
  );
}







function formatBalance(value: number, suffix: "H" | "O"): string {
  const status = value < 0 ? (suffix === "H" ? "A" : "U") : suffix;
  return `${Math.abs(value).toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 8 })}(${status})`;
}

function balanceColor(value: number): string {
  return value > 0 ? "sales-balance-upper" : value < 0 ? "sales-balance-lower" : "sales-balance-zero";
}








