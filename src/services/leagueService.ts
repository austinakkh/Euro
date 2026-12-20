import type { League } from "../types/league";
import leagueData from "../data/mock/league.json";

const STORAGE_KEY = "euro_mock_leagues";

function getAll(): League[] {
  const saved = localStorage.getItem(STORAGE_KEY);

  const leagues: League[] = saved
    ? JSON.parse(saved)
    : leagueData.map((league) => ({ ...league }));

  return leagues.sort((a, b) =>
    a.englishName.localeCompare(b.englishName)
  );
}

function getById(id: number): League | undefined {
  return getAll().find((league) => league.id === id);
}

export const leagueService = {
  getAll,
  getById,
};