import { useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import MatchDialog from "../components/matches/MatchDialog";
import type { Match } from "../types/match";
import "../styles/match-dialog.css";

import {
  Globe,
  Printer,
  Mail,
  CloudDownload,
  PlusCircle,
  Ban,
  Pencil,
  CircleX,
  CircleAlert,
  CircleCheck,
} from "lucide-react";

import type { MainLayoutContext } from "../layouts/MainLayout";

import { matchService } from "../services/matchService";
import { teamService } from "../services/teamService";

import "../styles/match.css";

function formatTime(time: string): string {
  const [hour, minute] = time.split(":").map(Number);

  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;

  return `${String(displayHour).padStart(2, "0")}:${String(minute).padStart(
    2,
    "0",
  )} ${period}`;
}

export default function MatchPage() {
  const { scheduleDate } = useOutletContext<MainLayoutContext>();

  return <MatchWorkspace key={scheduleDate} scheduleDate={scheduleDate} />;
}

function MatchWorkspace({ scheduleDate }: { scheduleDate: string }) {
  const navigate = useNavigate();

  const [matches, setMatches] = useState(() =>
    matchService.getBySchedule(scheduleDate),
  );

  const [dialogOpen, setDialogOpen] = useState(false);

  const [editingMatch, setEditingMatch] = useState<Match | undefined>(
    undefined,
  );

  const [warning, setWarning] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Match | null>(null);

  const [deleteSuccess, setDeleteSuccess] = useState(false);

  function refreshMatches() {
    setMatches(matchService.getBySchedule(scheduleDate));
  }

  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [editingCell, setEditingCell] = useState<{
    id: number;
    field: "hdp" | "overUnder";
  } | null>(null);

  const [editingValue, setEditingValue] = useState("");

  const [teams] = useState(() => teamService.getAll());

  const teamMap = useMemo(
    () => new Map(teams.map((team) => [team.id, team])),
    [teams],
  );

  function startEditing(id: number, field: "hdp" | "overUnder", value: string) {
    setSelectedId(id);
    setEditingCell({ id, field });
    setEditingValue(value);
  }

  function formatValue(value: string): string {
    const cleaned = value.trim().replace(/\s+/g, "");

    const existing = cleaned.match(/^(\d+)\(([+-]?\d+)\)$/);

    if (existing) {
      return `${Number(existing[1])}(${Number(existing[2])})`;
    }

    const parts = cleaned.match(/^(\d+)([+-]\d+)?$/);

    if (!parts) {
      throw new Error("ထည့်သွင်းထားသော တန်ဖိုး မမှန်ကန်ပါ။");
    }

    return `${Number(parts[1])}(${Number(parts[2] ?? 0)})`;
  }

  function saveEditing() {
    if (!editingCell) return;

    try {
      const formatted = formatValue(editingValue);

      matchService.updateField(editingCell.id, editingCell.field, formatted);

      refreshMatches();
      setEditingCell(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";

      setWarning(
        /[\u1000-\u109F]/.test(message) ? message : "သိမ်းဆည်း၍ မရပါ။",
      );
    }
  }

  function getTeamName(id: number): string {
    const team = teamMap.get(id);

    return team ? team.myanmarName || team.englishName : `Team #${id}`;
  }

  function requestDelete() {
    const match = matches.find((item) => item.id === selectedId);

    if (!match) {
      setWarning("ဖျက်လိုသော ပွဲစဉ်ကို ရွေးချယ်ပါ။");
      return;
    }

    setEditingCell(null);
    setDeleteTarget(match);
  }

  function confirmDelete() {
    if (!deleteTarget) return;

    try {
      matchService.remove(deleteTarget.id);

      refreshMatches();
      setSelectedId(null);
      setDeleteTarget(null);
      setDeleteSuccess(true);
    } catch (error) {
      setDeleteTarget(null);

      const message = error instanceof Error ? error.message : "";

      setWarning(
        /[\u1000-\u109F]/.test(message) ? message : "ပွဲစဉ်ကို ဖျက်၍ မရပါ။",
      );
    }
  }

  return (
    <section className="match-page">
      {/* Match table */}

      <div className="match-table-wrapper">
        <table className="match-table">
          <colgroup>
            <col style={{ width: "20px" }} />
            <col style={{ width: "5%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "18%" }} />
            <col style={{ width: "6%" }} />
            <col style={{ width: "22%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "11%" }} />
            <col style={{ width: "6%" }} />
            <col style={{ width: "8%" }} />
          </colgroup>

          <thead>
            <tr>
              <th></th>
              <th>No.</th>
              <th>Time</th>
              <th>Home Team</th>
              <th>-VS-</th>
              <th>Away Team</th>
              <th>HDP</th>
              <th>O/U</th>
              <th>End</th>
              <th>Close</th>
            </tr>
          </thead>

          <tbody>
            {matches.map((match, index) => (
              <tr
                key={match.id}
                className={selectedId === match.id ? "match-row-selected" : ""}
                onClick={() => setSelectedId(match.id)}
              >
                <td className="match-row-indicator">
                  {selectedId === match.id ? "▸" : ""}
                </td>

                <td>{index + 1}</td>

                <td>{formatTime(match.time)}</td>

                <td
                  className={
                    match.homeFavorite !== false
                      ? "match-home-team"
                      : "match-away-team"
                  }
                >
                  {getTeamName(match.homeTeamId)}
                </td>

                <td>-vs-</td>

                <td
                  className={
                    match.homeFavorite !== false
                      ? "match-away-team"
                      : "match-home-team"
                  }
                >
                  {getTeamName(match.awayTeamId)}
                </td>

                {(["hdp", "overUnder"] as const).map((field) => (
                  <td
                    key={field}
                    className={field === "hdp" ? "match-hdp" : "match-ou"}
                    onDoubleClick={() =>
                      startEditing(match.id, field, match[field])
                    }
                  >
                    {editingCell?.id === match.id &&
                    editingCell.field === field ? (
                      <input
                        className="match-inline-input"
                        type="text"
                        aria-label={field}
                        value={editingValue}
                        autoFocus
                        onFocus={(event) => event.target.select()}
                        onClick={(event) => event.stopPropagation()}
                        onChange={(event) =>
                          setEditingValue(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            saveEditing();
                          }

                          if (event.key === "Escape") {
                            event.preventDefault();
                            setEditingCell(null);
                          }
                        }}
                        onBlur={() => setEditingCell(null)}
                      />
                    ) : (
                      match[field]
                    )}
                  </td>
                ))}

                <td>
                  <input
                    type="checkbox"
                    checked={match.end}
                    aria-label="End match"
                    disabled
                    readOnly
                  />
                </td>

                <td>
                  <input
                    type="checkbox"
                    checked={match.close}
                    aria-label="Close match"
                    disabled
                    readOnly
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom toolbar */}

      <footer className="match-actions">
        <div className="match-status-actions">
          <button type="button" className="match-action-button" disabled>
            <span>ပွဲစဉ် ပိတ်၊ဖွင့်</span>
          </button>
        </div>

        <div className="match-main-actions">
          <button type="button" className="match-action-button" disabled>
            <Globe className="match-icon-blue" />
            <span>From Net</span>
          </button>

          <button type="button" className="match-action-button" disabled>
            <Printer className="match-icon-blue" />
            <span>ပရင့်</span>
          </button>

          <button type="button" className="match-action-button" disabled>
            <Mail className="match-icon-yellow" />
            <span>မက်ဆေ့</span>
          </button>

          <button type="button" className="match-action-button" disabled>
            <CloudDownload className="match-icon-blue" />
            <span>ပွဲစဉ်ဒေါင်း</span>
          </button>

          <button
            type="button"
            className="match-action-button"
            disabled={!scheduleDate}
            onClick={() => {
              setEditingMatch(undefined);
              setDialogOpen(true);
            }}
          >
            <PlusCircle className="match-icon-green" />
            <span>အသစ်</span>
          </button>

          <button
            type="button"
            className="match-action-button"
            onClick={requestDelete}
          >
            <Ban className="match-icon-red" />
            <span>ဖျက်ရန်</span>
          </button>

          <button
            type="button"
            className="match-action-button"
            onClick={() => {
              const match = matches.find((item) => item.id === selectedId);

              if (!match) {
                setWarning("ပြင်ဆင်လိုသော ပွဲစဉ်ကို ရွေးချယ်ပါ။");
                return;
              }

              setEditingCell(null);
              setEditingMatch(match);
              setDialogOpen(true);
            }}
          >
            <Pencil className="match-icon-yellow" />
            <span>ပြင်ရန်</span>
          </button>

          <button
            type="button"
            className="match-action-button"
            onClick={() => navigate("/")}
          >
            <CircleX className="match-icon-red" />
            <span>ထွက်ရန်</span>
          </button>
        </div>
      </footer>

      {dialogOpen && (
        <MatchDialog
          key={editingMatch?.id ?? "new"}
          scheduleDate={scheduleDate}
          editingMatch={editingMatch}
          onClose={() => {
            setDialogOpen(false);
            setEditingMatch(undefined);
          }}
          onSaved={refreshMatches}
        />
      )}
      {warning && (
        <div className="match-success-overlay">
          <div
            className="match-success-box"
            role="alertdialog"
            aria-label="သတိပေးချက်"
          >
            <header>သတိပေးချက်</header>

            <div className="match-success-content">
              <CircleX size={36} color="#dc2626" />
              <span>{warning}</span>
            </div>

            <footer>
              <button type="button" autoFocus onClick={() => setWarning("")}>
                OK
              </button>
            </footer>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="match-success-overlay">
          <div
            className="match-success-box"
            role="alertdialog"
            aria-modal="true"
            aria-label="ဖျက်ရန် အတည်ပြုချက်"
          >
            <header>ဖျက်ရန် အတည်ပြုချက်</header>

            <div className="match-success-content">
              <CircleAlert
                size={36}
                color="#dc2626"
                style={{ flexShrink: 0 }}
              />

              <div>
                <strong>
                  {getTeamName(deleteTarget.homeTeamId)}
                  {" -VS- "}
                  {getTeamName(deleteTarget.awayTeamId)}
                </strong>

                <p>ဤပွဲစဉ်ကို ဖျက်ရန် သေချာပါသလား။</p>

                <p style={{ color: "#dc2626" }}>
                  ဖျက်ပြီးပါက ပြန်လည်ရယူ၍ မရပါ။
                </p>
              </div>
            </div>

            <footer className="match-delete-footer">
              <button
                type="button"
                className="match-delete-cancel"
                autoFocus
                onClick={() => setDeleteTarget(null)}
              >
                မလုပ်တော့ပါ
              </button>

              <button
                type="button"
                className="match-delete-confirm"
                onClick={confirmDelete}
              >
                ဖျက်ရန်
              </button>
            </footer>
          </div>
        </div>
      )}

      {deleteSuccess && (
        <div className="match-success-overlay">
          <div
            className="match-success-box"
            role="alertdialog"
            aria-modal="true"
            aria-label="အောင်မြင်ပါသည်"
          >
            <header>အောင်မြင်ပါသည်</header>

            <div className="match-success-content">
              <CircleCheck size={36} color="#16a34a" />

              <span>ပွဲစဉ်ကို ဖျက်ပြီးပါပြီ။</span>
            </div>

            <footer>
              <button
                type="button"
                autoFocus
                onClick={() => setDeleteSuccess(false)}
              >
                OK
              </button>
            </footer>
          </div>
        </div>
      )}
    </section>
  );
}
