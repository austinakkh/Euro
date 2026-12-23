import { useEffect, useMemo, useRef, useState } from "react";
import { Save, CircleX, CircleCheck } from "lucide-react";

import SearchableSelect from "../common/SearchableSelect";

import { teamService } from "../../services/teamService";
import { leagueService } from "../../services/leagueService";
import { teamAndLeagueService } from "../../services/teamAndLeagueService";
import { matchService } from "../../services/matchService";
import { scheduleService } from "../../services/scheduleService";
import type { Match } from "../../types/match";
import { formatMatchOdds, parseMatchOdds } from "../../utils/matchOdds";

import "../../styles/match-dialog.css";

type Props = {
  scheduleDate: string;
  editingMatch?: Match;
  onClose: () => void;
  onSaved: () => void;
};

export default function MatchDialog({
  scheduleDate,
  editingMatch,
  onClose,
  onSaved,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isEdit = editingMatch !== undefined;

  function focusEntry(label: string) {
    const input = dialogRef.current?.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
    input?.focus();
    input?.select();
  }

  const [teams] = useState(() => teamService.getAll());
  const [leagues] = useState(() => leagueService.getAll());

  const [relationships] = useState(() => teamAndLeagueService.getAll());

  const [schedules] = useState(() => scheduleService.getAll());

  const [leagueId, setLeagueId] = useState(
    editingMatch?.leagueId != null ? String(editingMatch.leagueId) : "all",
  );

  const [matchDate, setMatchDate] = useState(
    editingMatch?.matchDate ?? scheduleDate,
  );

  const [time, setTime] = useState(
    editingMatch?.time.padEnd(8, ":00") ?? "00:00:00",
  );

  const [homeTeamId, setHomeTeamId] = useState(
    editingMatch ? String(editingMatch.homeTeamId) : "",
  );

  const [awayTeamId, setAwayTeamId] = useState(
    editingMatch ? String(editingMatch.awayTeamId) : "",
  );

  const [homeFavorite, setHomeFavorite] = useState(
    editingMatch?.homeFavorite ?? true,
  );

  const [closed, setClosed] = useState(editingMatch?.close ?? false);

  const [showMyanmar, setShowMyanmar] = useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const initialHdp = editingMatch ? parseMatchOdds(editingMatch.hdp) : undefined;

  const initialOu = editingMatch ? parseMatchOdds(editingMatch.overUnder) : undefined;

  const [hdpFirst, setHdpFirst] = useState(String(initialHdp?.line ?? 0));

  const [hdpSecond, setHdpSecond] = useState(String(initialHdp?.adjustment ?? 0));

  const [ouFirst, setOuFirst] = useState(String(initialOu?.line ?? 0));

  const [ouSecond, setOuSecond] = useState(String(initialOu?.adjustment ?? 0));

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    if (dialog && !isEdit) {
      // A newly opened native time input starts at its hour segment.
      dialog.querySelector<HTMLInputElement>('input[aria-label="Match time"]')?.focus();
    }
  }, [isEdit]);

  const leagueOptions = useMemo(
    () => [
      {
        value: "all",
        label: "--အားလုံး--",
        searchText: "all",
      },
      ...leagues.map((league) => ({
        value: String(league.id),
        label: league.myanmarName || league.englishName,
        searchText: `${league.englishName} ${league.myanmarName}`,
      })),
    ],
    [leagues],
  );

  const dateOptions = useMemo(
    () =>
      schedules.map((schedule) => ({
        value: schedule.date,
        label: schedule.date.split("-").reverse().join("/"),
        searchText: schedule.date,
      })),
    [schedules],
  );

  const teamOptions = useMemo(() => {
    const allowedIds = new Set(
      relationships
        .filter((item) => String(item.leagueId) === leagueId)
        .map((item) => item.teamId),
    );

    return teams
      .filter((team) => leagueId === "all" || allowedIds.has(team.id))
      .map((team) => ({
        value: String(team.id),

        label: showMyanmar
          ? team.myanmarName || team.englishName
          : team.englishName,

        searchText: [team.englishName, team.myanmarName, team.netName].join(
          " ",
        ),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [teams, relationships, leagueId, showMyanmar]);

  function saveMatch() {
    try {
      setError("");

      if (!matchDate) {
        throw new Error("ရက်စွဲ ရွေးချယ်ပါ။");
      }

      if (!time) {
        throw new Error("အချိန် သတ်မှတ်ပါ။");
      }

      if (!homeTeamId) {
        throw new Error("အိမ်ကွင်းအသင်း ရွေးချယ်ပါ။");
      }

      if (!awayTeamId) {
        throw new Error("အဝေးကွင်းအသင်း ရွေးချယ်ပါ။");
      }

      if (homeTeamId === awayTeamId) {
        throw new Error("အသင်းနှစ်သင်း တူညီ၍မရပါ။");
      }

      if (
        !teams.some((team) => team.id === Number(homeTeamId)) ||
        !teams.some((team) => team.id === Number(awayTeamId))
      ) {
        throw new Error("ရွေးချယ်ထားသော အသင်းကို ရှာမတွေ့ပါ။");
      }

      if (
        [hdpFirst, hdpSecond, ouFirst, ouSecond].some(
          (value) =>
            value.trim() === "" || !Number.isSafeInteger(Number(value)),
        )
      ) {
        throw new Error("ထည့်သွင်းထားသော တန်ဖိုး မမှန်ကန်ပါ။");
      }

      if (Number(hdpFirst) < 0 || Number(ouFirst) < 0) {
        throw new Error("ထည့်သွင်းထားသော တန်ဖိုး မမှန်ကန်ပါ။");
      }

      const data: Omit<Match, "id"> = {
        scheduleDate,
        matchDate,
        leagueId: leagueId === "all" ? null : Number(leagueId),
        time: time.padEnd(8, ":00"),
        homeTeamId: Number(homeTeamId),
        awayTeamId: Number(awayTeamId),
        homeFavorite,
        hdp: formatMatchOdds(`${hdpFirst}(${hdpSecond})`),
        overUnder: formatMatchOdds(`${ouFirst}(${ouSecond})`),
        end: editingMatch?.end ?? false,
        close: closed,
      };

      if (editingMatch) {
        matchService.update({
          ...editingMatch,
          ...data,
        });
      } else {
        matchService.create(data);
      }

      onSaved();
      setSuccess(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";

      setError(
        /[\u1000-\u109F]/.test(message)
          ? message
          : isEdit
            ? "ပြင်ဆင်၍ မရပါ။"
            : "သိမ်းဆည်း၍ မရပါ။",
      );
    }
  }

  function acknowledgeSuccess() {
    if (isEdit) {
      onClose();
      return;
    }
    setSuccess(false);
    setHomeTeamId("");
    setAwayTeamId("");
    setHomeFavorite(true);
    setClosed(false);
    setError("");
    setHdpFirst("0");
    setHdpSecond("0");
    setOuFirst("0");
    setOuSecond("0");
  }

  return (
    <dialog
      ref={dialogRef}
      className="match-dialog"
      onCancel={(event) => event.preventDefault()}
    >
      <header className="match-dialog-title">
        {isEdit ? "Edit Match" : "Match"}
      </header>

      <form
        noValidate
        onKeyDown={event => {
          if (event.key !== "Enter" || event.defaultPrevented || event.nativeEvent.isComposing) return;
          // Buttons retain explicit keyboard activation; inputs never implicitly save.
          if (!(event.target instanceof HTMLInputElement)) return;
          event.preventDefault();
          if (event.repeat) return;
          if (event.target.type === "time") {
            if (event.target.validity.valid && event.target.value) focusEntry("Home Team");
            return;
          }
          const inputs = Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>("input[data-match-odds]"));
          const index = inputs.indexOf(event.target);
          if (index >= 0) {
            inputs[index + 1]?.focus();
            inputs[index + 1]?.select();
          }
        }}
        onSubmit={(event) => {
          event.preventDefault();

          if (!success && !error) {
            saveMatch();
          }
        }}
      >
        <div className="match-dialog-body">
          <fieldset className="match-detail-group">
            <legend>Match Detail</legend>

            <div className="match-detail-field">
              <span>လိဂ်</span>

              <SearchableSelect
                ariaLabel="League"
                options={leagueOptions}
                value={leagueId}
                onChange={(value) => {
                  setLeagueId(value);
                  setHomeTeamId("");
                  setAwayTeamId("");
                }}
              />
            </div>

            <div className="match-detail-field">
              <span>နေ့</span>

              <SearchableSelect
                ariaLabel="Match date"
                options={dateOptions}
                value={matchDate}
                onChange={setMatchDate}
              />
            </div>

            <div className="match-detail-field">
              <span>အချိန်</span>

              <input
                type="time"
                autoFocus={!isEdit}
                step={1}
                aria-label="Match time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                required
              />
            </div>
          </fieldset>

          <div className="match-team-fields">
            <div className="match-team-field">
              <label>အိမ်ကွင်း</label>

              <SearchableSelect
                ariaLabel="Home Team"
                onEnterConfirm={() => focusEntry("Away Team")}
                options={teamOptions.filter(
                  (option) => option.value !== awayTeamId,
                )}
                value={homeTeamId}
                onChange={setHomeTeamId}
              />
            </div>

            <span className="match-versus">VS</span>

            <div className="match-team-field">
              <label>အဝေးကွင်း</label>

              <SearchableSelect
                ariaLabel="Away Team"
                onEnterConfirm={() => focusEntry("Body handicap")}
                options={teamOptions.filter(
                  (option) => option.value !== homeTeamId,
                )}
                value={awayTeamId}
                onChange={setAwayTeamId}
              />
            </div>
          </div>

          <fieldset className="match-odd-group">
            <legend>Myanmar Odd Details</legend>

            <div className="match-odd-field">
              <span>ဘော်ဒီပေါက်ကြေး</span>

              <input
                type="number"
                value={hdpFirst}
                data-match-odds
                aria-label="Body handicap"
                onFocus={(event) => event.currentTarget.select()}
                onClick={(event) => event.currentTarget.select()}
                onChange={(e) => setHdpFirst(e.target.value)}
              />

              <input
                type="number"
                value={hdpSecond}
                data-match-odds
                aria-label="Body adjustment"
                onFocus={(event) => event.currentTarget.select()}
                onClick={(event) => event.currentTarget.select()}
                onChange={(e) => setHdpSecond(e.target.value)}
              />
            </div>

            <div className="match-odd-field">
              <span>ဂိုးပေါင်းပေါက်ကြေး</span>

              <input
                type="number"
                value={ouFirst}
                data-match-odds
                aria-label="Goal total"
                onFocus={(event) => event.currentTarget.select()}
                onClick={(event) => event.currentTarget.select()}
                onChange={(e) => setOuFirst(e.target.value)}
              />

              <input
                type="number"
                value={ouSecond}
                data-match-odds
                aria-label="Goal adjustment"
                onFocus={(event) => event.currentTarget.select()}
                onClick={(event) => event.currentTarget.select()}
                onChange={(e) => setOuSecond(e.target.value)}
              />
            </div>

            <label className="match-dialog-checkbox">
              <input
                type="checkbox"
                checked={homeFavorite}
                onChange={(event) => setHomeFavorite(event.target.checked)}
              />
              အိမ်ကွင်းအပေါ်
            </label>
          </fieldset>

          <div className="match-dialog-options">
            <label className="match-dialog-checkbox">
              <input
                type="checkbox"
                checked={closed}
                onChange={(event) => setClosed(event.target.checked)}
              />
              ပွဲစဉ်ပိတ်
            </label>

            <label className="match-dialog-checkbox">
              <input
                type="checkbox"
                checked={showMyanmar}
                onChange={(event) => setShowMyanmar(event.target.checked)}
              />
              Show Myanmar
            </label>
          </div>

          <div className="match-dialog-actions">
            <button type="submit">
              <Save className="match-icon-blue" />
              <span>{isEdit ? "ပြင်ဆင်ရန်" : "သိမ်းရန်"}</span>
            </button>

            <button type="button" onClick={onClose}>
              <CircleX className="match-icon-red" />
              <span>ထွက်ရန်</span>
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="match-success-overlay">
          <div
            className="match-success-box"
            role="alertdialog"
            aria-label="သတိပေးချက်"
            data-tone="danger"
          >
            <header>သတိပေးချက်</header>

            <div className="match-success-content">
              <CircleX size={36} color="#dc2626" />
              <span>{error}</span>
            </div>

            <footer>
              <button type="button" autoFocus onClick={() => setError("")}>
                OK
              </button>
            </footer>
          </div>
        </div>
      )}

      {success && (
        <div className="match-success-overlay">
          <div
            className="match-success-box"
            role="alertdialog"
            aria-label="Save Successful"
            data-tone="success"
          >
            <header>အောင်မြင်ပါသည်</header>

            <div className="match-success-content">
              <CircleCheck size={36} color="#16a34a" />

              <span>
                {isEdit ? "ပြင်ဆင်ပြီးပါပြီ။" : "သိမ်းဆည်းပြီးပါပြီ။"}
              </span>
            </div>

            <footer>
              <button type="button" autoFocus onClick={acknowledgeSuccess}>
                OK
              </button>
            </footer>
          </div>
        </div>
      )}
    </dialog>
  );
}

