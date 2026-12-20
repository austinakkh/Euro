import type { TeamAndLeague } from "../types/team";
import teamAndLeagueData from "../data/mock/teamAndLeague.json";

const STORAGE_KEY = "euro_mock_team_and_league";

function getAll(): TeamAndLeague[] {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (saved) {
    return JSON.parse(saved) as TeamAndLeague[];
  }

  return teamAndLeagueData.map((item) => ({ ...item }));
}

function saveAll(items: TeamAndLeague[]): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(items)
  );
}

function hasTeam(teamId: number): boolean {
  return getAll().some(
    (item) => item.teamId === teamId
  );
}

function removeByTeam(teamId: number): void {
  saveAll(
    getAll().filter(
      (item) => item.teamId !== teamId
    )
  );
}

function reset(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export const teamAndLeagueService = {
  getAll,
  saveAll,
  hasTeam,
  removeByTeam,
  reset,
};