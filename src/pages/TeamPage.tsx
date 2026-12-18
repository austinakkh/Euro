
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  RefreshCw,
  PlusCircle,
  Pencil,
  Trash2,
  LogOut,
} from "lucide-react";

import { teamService } from "../services/teamService";
import type { Team, TeamSortOrder } from "../types/team";
import "../styles/team.css";

const PAGE_SIZE = 100;

export default function TeamPage() {
  const navigate = useNavigate();

  const [teams, setTeams] = useState<Team[]>(
    () => teamService.getAll()
  );

  const [englishSearch, setEnglishSearch] = useState("");
  const [myanmarSearch, setMyanmarSearch] = useState("");
  const [sortOrder, setSortOrder] =
    useState<TeamSortOrder>("english");

  const [selectedId, setSelectedId] =
    useState<number | null>(null);

  const [page, setPage] = useState(1);

  const filteredTeams = useMemo(() => {
    const english = englishSearch.trim().toLowerCase();
    const myanmar = myanmarSearch.trim();

    return teams
      .filter(
        (team) =>
          team.englishName.toLowerCase().includes(english) &&
          team.myanmarName.includes(myanmar)
      )
      .sort((a, b) =>
        sortOrder === "english"
          ? a.englishName.localeCompare(b.englishName, "en")
          : a.myanmarName.localeCompare(b.myanmarName, "my")
      );
  }, [teams, englishSearch, myanmarSearch, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTeams.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleTeams = filteredTeams.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function refresh() {
    setTeams(teamService.getAll());
    setSelectedId(null);
    setPage(1);
  }

  return (
    <section className="team-page">
      <header className="team-header">
        အသင်းများ
      </header>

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
                className={
                  selectedId === team.id
                    ? "team-row-selected"
                    : ""
                }
                onClick={() => setSelectedId(team.id)}
              >
                <td>
                  {(currentPage - 1) * PAGE_SIZE + index + 1}
                </td>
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
        <span>
          Total: {filteredTeams.length.toLocaleString()} teams
        </span>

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

        <button disabled title="Coming next">
          <PlusCircle />
          <span>New</span>
        </button>

        <button disabled title="Coming next">
          <Pencil />
          <span>Edit</span>
        </button>

        <button disabled title="Coming next">
          <Trash2 />
          <span>Delete</span>
        </button>

        <button onClick={() => navigate("/")}>
          <LogOut />
          <span>Exit</span>
        </button>
      </footer>
    </section>
  );
}
