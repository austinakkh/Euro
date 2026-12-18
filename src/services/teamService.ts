
import type { Team } from "../types/team";
import teamData from "../data/mock/team.json";

const STORAGE_KEY = "euro_mock_teams";

function getAll(): Team[] {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (saved) {
    return JSON.parse(saved) as Team[];
  }

  return teamData.map((team) => ({ ...team }));
}

function saveAll(teams: Team[]): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(teams)
  );
}

function create(data: Omit<Team, "id">): Team {
  const teams = getAll();

  const nextId =
    teams.reduce(
      (max, team) => Math.max(max, team.id),
      0
    ) + 1;

  const newTeam: Team = {
    ...data,
    id: nextId,
  };

  saveAll([...teams, newTeam]);

  return newTeam;
}

function update(updatedTeam: Team): Team {
  const teams = getAll();

  if (!teams.some((team) => team.id === updatedTeam.id)) {
    throw new Error("Team not found.");
  }

  saveAll(
    teams.map((team) =>
      team.id === updatedTeam.id
        ? updatedTeam
        : team
    )
  );

  return updatedTeam;
}

function remove(id: number): void {
  saveAll(
    getAll().filter((team) => team.id !== id)
  );
}

function reset(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export const teamService = {
  getAll,
  create,
  update,
  remove,
  reset,
};
