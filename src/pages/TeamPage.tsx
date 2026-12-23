import { useMemo, useState, useEffect, useRef } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
  RefreshCw,
  PlusCircle,
  Pencil,
  Trash2,
  LogOut,
  Save,
  X,
} from "lucide-react";

import { teamService } from "../services/teamService";
import type { Team, TeamSortOrder } from "../types/team";
import "../styles/team.css";
import { teamAndLeagueService } from "../services/teamAndLeagueService";

const PAGE_SIZE = 100;

const EMPTY_FORM = {
  englishName: "",
  myanmarName: "",
  netName: "",
};

type DialogMode = "new" | "edit" | "delete" | null;

export default function TeamPage() {
  const navigate = useNavigate();

  const [teams, setTeams] = useState<Team[]>(() => teamService.getAll());

  const [englishSearch, setEnglishSearch] = useState("");
  const [myanmarSearch, setMyanmarSearch] = useState("");

  const [sortOrder, setSortOrder] = useState<TeamSortOrder>("english");

  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [page, setPage] = useState(1);

  const [dialogMode, setDialogMode] = useState<DialogMode>(null);

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [error, setError] = useState("");
  const [forceDelete, setForceDelete] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const selectedTeam = teams.find((team) => team.id === selectedId);

  const filteredTeams = useMemo(() => {
    const english = englishSearch.trim().toLowerCase();
    const myanmar = myanmarSearch.trim();

    return teams
      .filter(
        (team) =>
          team.englishName.toLowerCase().includes(english) &&
          team.myanmarName.includes(myanmar),
      )
      .sort((a, b) =>
        sortOrder === "english"
          ? a.englishName.localeCompare(b.englishName, "en")
          : a.myanmarName.localeCompare(b.myanmarName, "my"),
      );
  }, [teams, englishSearch, myanmarSearch, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredTeams.length / PAGE_SIZE));

  const currentPage = Math.min(page, totalPages);

  const visibleTeams = filteredTeams.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (dialogMode && !dialog.open) {
      dialog.showModal();
    } else if (!dialogMode && dialog.open) {
      dialog.close();
    }
  }, [dialogMode]);

  function refresh() {
    setTeams(teamService.getAll());
    setSelectedId(null);
    setPage(1);
  }

  function openNew() {
    setForm({ ...EMPTY_FORM });
    setError("");
    setDialogMode("new");
  }

  function openEdit(team: Team) {
    setSelectedId(team.id);

    setForm({
      englishName: team.englishName,
      myanmarName: team.myanmarName,
      netName: team.netName,
    });

    setError("");
    setDialogMode("edit");
  }

  function openDelete() {
    if (!selectedTeam) return;

    setError("");
    setForceDelete(false);
    setDialogMode("delete");
  }

  function closeDialog() {
    setDialogMode(null);
    setError("");
    setForceDelete(false);
    setForm({ ...EMPTY_FORM });
  }

  function saveTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    try {
      let savedTeam: Team;

      if (dialogMode === "new") {
        savedTeam = teamService.create(form);
      } else if (dialogMode === "edit" && selectedTeam) {
        savedTeam = teamService.update({
          ...form,
          id: selectedTeam.id,
        });
      } else {
        return;
      }

      const updatedTeams = teamService.getAll();

      const sortedTeams = [...updatedTeams].sort((a, b) =>
        sortOrder === "english"
          ? a.englishName.localeCompare(b.englishName, "en")
          : a.myanmarName.localeCompare(b.myanmarName, "my"),
      );

      const index = sortedTeams.findIndex((team) => team.id === savedTeam.id);

      setTeams(updatedTeams);
      setEnglishSearch("");
      setMyanmarSearch("");
      setSelectedId(savedTeam.id);
      setPage(Math.floor(index / PAGE_SIZE) + 1);

      closeDialog();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save team.");
    }
  }

  function deleteTeam() {
    if (!selectedTeam) return;

    try {
      if (!forceDelete && teamAndLeagueService.hasTeam(selectedTeam.id)) {
        setError(
          "ဤအသင်းသည် လိဂ်တစ်ခုတွင် ပါဝင်နေပါသည်။ ဆက်လက်ဖျက်ပါက သက်ဆိုင်ရာ လိဂ်ချိတ်ဆက်မှုများပါ ဖျက်သွားမည်ဖြစ်ပါသည်။",
        );

        setForceDelete(true);
        return;
      }

      teamService.remove(selectedTeam.id, forceDelete);

      setTeams(teamService.getAll());
      setSelectedId(null);

      closeDialog();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete team.");
    }
  }

  return (
    <section className="team-page">
      <header className="team-header">အသင်းများ</header>

      <div className="team-filters">
        <label className="team-search-field">
          <span>English Name</span>

          <input
            value={englishSearch}
            onChange={(event) => {
              setEnglishSearch(event.target.value);
              setPage(1);
              setSelectedId(null);
            }}
          />
        </label>

        <label className="team-search-field">
          <span>Myanmar Name</span>

          <input
            value={myanmarSearch}
            onChange={(event) => {
              setMyanmarSearch(event.target.value);
              setPage(1);
              setSelectedId(null);
            }}
          />
        </label>

        <div className="team-sort">
          <span>Order by</span>

          <label>
            <input
              type="radio"
              name="team-sort"
              checked={sortOrder === "english"}
              onChange={() => {
                setSortOrder("english");
                setPage(1);
                setSelectedId(null);
              }}
            />
            English
          </label>

          <label>
            <input
              type="radio"
              name="team-sort"
              checked={sortOrder === "myanmar"}
              onChange={() => {
                setSortOrder("myanmar");
                setPage(1);
                setSelectedId(null);
              }}
            />
            Myanmar
          </label>
        </div>
      </div>

      <div className="team-table-wrapper">
        <table className="team-table">
          <colgroup>
            <col className="team-col-number" />
            <col className="team-col-english" />
            <col className="team-col-myanmar" />
            <col className="team-col-net" />
          </colgroup>

          <thead>
            <tr>
              <th>No.</th>
              <th>English Name</th>
              <th>Myanmar Name</th>
              <th>Net Name</th>
            </tr>
          </thead>

          <tbody>
            {visibleTeams.map((team, index) => (
              <tr
                key={team.id}
                className={selectedId === team.id ? "team-row-selected" : ""}
                onClick={() => setSelectedId(team.id)}
                onDoubleClick={() => openEdit(team)}
              >
                <td>{(currentPage - 1) * PAGE_SIZE + index + 1}</td>

                <td>{team.englishName}</td>
                <td>{team.myanmarName}</td>
                <td>{team.netName}</td>
              </tr>
            ))}

            {visibleTeams.length === 0 && (
              <tr>
                <td colSpan={4} className="team-empty">
                  No teams found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="team-pagination">
        <span>Total: {filteredTeams.length.toLocaleString()} teams</span>

        <div className="team-page-controls">
          <button
            disabled={currentPage === 1}
            onClick={() => {
              setPage(currentPage - 1);
              setSelectedId(null);
            }}
          >
            Previous
          </button>

          <span>
            {currentPage} / {totalPages}
          </span>

          <button
            disabled={currentPage === totalPages}
            onClick={() => {
              setPage(currentPage + 1);
              setSelectedId(null);
            }}
          >
            Next
          </button>
        </div>
      </div>

      <footer className="team-actions">
        <button onClick={refresh}>
          <RefreshCw />
          <span>Refresh</span>
        </button>

        <button onClick={openNew}>
          <PlusCircle />
          <span>အသစ်</span>
        </button>

        <button
          disabled={!selectedTeam}
          onClick={() => {
            if (selectedTeam) openEdit(selectedTeam);
          }}
        >
          <Pencil />
          <span>ပြင်ရန်</span>
        </button>

        <button disabled={!selectedTeam} onClick={openDelete}>
          <Trash2 />
          <span>ဖျက်ရန်</span>
        </button>

        <button onClick={() => navigate("/")}>
          <LogOut />
          <span>ထွက်ရန်</span>
        </button>
      </footer>

      <dialog
        ref={dialogRef}
        className="team-dialog"
        data-tone={dialogMode === "delete" ? "danger" : "confirmation"}
        aria-labelledby="team-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
      >
        {dialogMode && (
          <>
            <div className="team-dialog-header">
              <span id="team-dialog-title">
                {dialogMode === "new" && "New Team"}
                {dialogMode === "edit" && "Edit Team"}
                {dialogMode === "delete" && "Delete Team"}
              </span>

              <button
                type="button"
                aria-label="Close dialog"
                onClick={closeDialog}
              >
                <X />
              </button>
            </div>

            {dialogMode === "delete" ? (
              <>
                <div className="team-dialog-body">
                  <p>Are you sure you want to delete this team?</p>

                  <div className="team-delete-info">
                    <strong>{selectedTeam?.englishName}</strong>

                    <span>{selectedTeam?.myanmarName}</span>
                  </div>

                  {error && (
                    <div className="team-dialog-error" role="alert">
                      {error}
                    </div>
                  )}
                </div>

                <div className="team-dialog-actions">
                  <button type="button" onClick={closeDialog} autoFocus>
                    <X />
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="team-delete-button"
                    onClick={deleteTeam}
                  >
                    <Trash2 />
                    {forceDelete ? "Delete Anyway" : "Delete"}
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={saveTeam}>
                <div className="team-dialog-body">
                  <label className="team-dialog-field">
                    <span>English Name *</span>

                    <input
                      required
                      autoFocus
                      value={form.englishName}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          englishName: event.target.value,
                        })
                      }
                    />
                  </label>

                  <label className="team-dialog-field">
                    <span>Myanmar Name *</span>

                    <input
                      required
                      value={form.myanmarName}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          myanmarName: event.target.value,
                        })
                      }
                    />
                  </label>

                  <label className="team-dialog-field">
                    <span>Net Name</span>

                    <input
                      value={form.netName}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          netName: event.target.value,
                        })
                      }
                    />
                  </label>

                  {error && (
                    <div className="team-dialog-error" role="alert">
                      {error}
                    </div>
                  )}
                </div>

                <div className="team-dialog-actions">
                  <button type="button" onClick={closeDialog}>
                    <X />
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="team-save-button"
                    disabled={
                      !form.englishName.trim() || !form.myanmarName.trim()
                    }
                  >
                    <Save />
                    Save
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
