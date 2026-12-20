import type { Team } from "../types/team";
import teamData from "../data/mock/team.json";
import { teamAndLeagueService } from "./teamAndLeagueService";

const STORAGE_KEY = "euro_mock_teams";
const ID_KEY = "euro_mock_team_last_id";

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

function validate(
  data: Omit<Team, "id">
): Omit<Team, "id"> {
  const cleaned = {
    englishName: data.englishName.trim(),
    myanmarName: data.myanmarName.trim(),
    netName: data.netName.trim(),
  };

  if (!cleaned.englishName) {
    throw new Error("English Name is required.");
  }

  if (!cleaned.myanmarName) {
    throw new Error("Myanmar Name is required.");
  }

  return cleaned;
}

function create(data: Omit<Team, "id">): Team {
  const teams = getAll();
  const cleaned = validate(data);

  const nextId =
    Math.max(
      Number(localStorage.getItem(ID_KEY) || 0),
      ...teamData.map((team) => team.id),
      ...teams.map((team) => team.id)
    ) + 1;

  const newTeam: Team = {
    ...cleaned,
    id: nextId,
  };

  localStorage.setItem(ID_KEY, String(nextId));
  saveAll([...teams, newTeam]);

  return newTeam;
}

function update(updatedTeam: Team): Team {
  const teams = getAll();

  if (!teams.some((team) => team.id === updatedTeam.id)) {
    throw new Error("Team not found.");
  }

  const cleanedTeam: Team = {
    ...validate(updatedTeam),
    id: updatedTeam.id,
  };

  saveAll(
    teams.map((team) =>
      team.id === cleanedTeam.id
        ? cleanedTeam
        : team
    )
  );

  return cleanedTeam;
}

function remove(id: number, force = false): void {
  const teams = getAll();

  if (!teams.some((team) => team.id === id)) {
    throw new Error("Team not found.");
  }

  const hasLeague = teamAndLeagueService.hasTeam(id);

  if (hasLeague && !force) {
    throw new Error(
      "ဤအသင်းသည် လိဂ်တစ်ခုတွင် ပါဝင်နေပါသည်။ ဆက်လက်ဖျက်ပါက သက်ဆိုင်ရာ လိဂ်ချိတ်ဆက်မှုများပါ ဖျက်သွားမည်ဖြစ်ပါသည်။"
    );
  }

  if (hasLeague && force) {
    teamAndLeagueService.removeByTeam(id);
  }

  saveAll(
    teams.filter((team) => team.id !== id)
  );
}

function reset(): void {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(ID_KEY);
}

export const teamService = {
  getAll,
  create,
  update,
  remove,
  reset,
};