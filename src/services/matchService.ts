import { formatMatchOdds } from "../utils/matchOdds";
import type { Match } from "../types/match";

const STORAGE_KEY = "euro_mock_matches";
const ID_KEY = "euro_mock_match_last_id";

function getAll(): Match[] {
  const saved = localStorage.getItem(STORAGE_KEY);

  return saved ? JSON.parse(saved) : [];
}

function getBySchedule(scheduleDate: string): Match[] {
  return getAll()
    .filter((match) => match.scheduleDate === scheduleDate)
    .sort(
      (a, b) =>
        (a.matchDate ?? a.scheduleDate).localeCompare(
          b.matchDate ?? b.scheduleDate,
        ) ||
        a.time.padEnd(8, ":00").localeCompare(b.time.padEnd(8, ":00")) ||
        a.id - b.id,
    );
}

function saveAll(matches: Match[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(matches));
}

function create(data: Omit<Match, "id">): Match {
  if (!data.scheduleDate) {
    throw new Error("အပတ်စဉ် ရွေးချယ်ပါ။");
  }

  if (!data.homeTeamId || !data.awayTeamId) {
    throw new Error("အသင်းများ ရွေးချယ်ပါ။");
  }

  if (data.homeTeamId === data.awayTeamId) {
    throw new Error("အသင်းနှစ်သင်း တူညီ၍မရပါ။");
  }

  const matches = getAll();

  const duplicate = matches.some(
    (match) =>
      match.scheduleDate === data.scheduleDate &&
      (match.matchDate ?? match.scheduleDate) ===
        (data.matchDate ?? data.scheduleDate) &&
      match.time === data.time &&
      match.homeTeamId === data.homeTeamId &&
      match.awayTeamId === data.awayTeamId,
  );

  if (duplicate) {
    throw new Error("ဤပွဲစဉ် ရှိပြီးသားဖြစ်ပါသည်။");
  }

  const nextId =
    Math.max(
      Number(localStorage.getItem(ID_KEY) || 0),
      ...matches.map((match) => match.id),
    ) + 1;

  const newMatch: Match = {
    ...data,
    id: nextId,
  };

  localStorage.setItem(ID_KEY, String(nextId));

  saveAll([...matches, newMatch]);

  return newMatch;
}

function update(updatedMatch: Match): Match {
  const matches = getAll();

  if (!matches.some((match) => match.id === updatedMatch.id)) {
    throw new Error("ပွဲစဉ်ကို ရှာမတွေ့ပါ။");
  }

  if (!updatedMatch.matchDate || !updatedMatch.time) {
    throw new Error("နေ့နှင့် အချိန် ရွေးချယ်ပါ။");
  }

  if (!updatedMatch.homeTeamId || !updatedMatch.awayTeamId) {
    throw new Error("အသင်းများ ရွေးချယ်ပါ။");
  }

  if (updatedMatch.homeTeamId === updatedMatch.awayTeamId) {
    throw new Error("အသင်းနှစ်သင်း တူညီ၍မရပါ။");
  }

  const duplicate = matches.some(
    (match) =>
      match.id !== updatedMatch.id &&
      match.scheduleDate === updatedMatch.scheduleDate &&
      (match.matchDate ?? match.scheduleDate) ===
        (updatedMatch.matchDate ?? updatedMatch.scheduleDate) &&
      match.time.padEnd(8, ":00") === updatedMatch.time.padEnd(8, ":00") &&
      match.homeTeamId === updatedMatch.homeTeamId &&
      match.awayTeamId === updatedMatch.awayTeamId,
  );

  if (duplicate) {
    throw new Error("ဤပွဲစဉ် ရှိပြီးသားဖြစ်ပါသည်။");
  }

  saveAll(
    matches.map((match) =>
      match.id === updatedMatch.id ? updatedMatch : match,
    ),
  );

  return updatedMatch;
}

function remove(id: number): void {
  const matches = getAll();

  if (!matches.some((match) => match.id === id)) {
    throw new Error("ပွဲစဉ်ကို ရှာမတွေ့ပါ။");
  }

  saveAll(matches.filter((match) => match.id !== id));
}

export const matchService = {
  getAll,
  getBySchedule,
  saveAll,
  create,
  update,
  updateField,
  updateScore,
  setFavoriteTeam,
  remove,
};

function updateField(
  id: number,
  field: "hdp" | "overUnder",
  value: string,
): void {
  const formatted = formatMatchOdds(value);
  const matches = getAll();

  if (!matches.some((match) => match.id === id)) {
    throw new Error("ပွဲစဉ်ကို ရှာမတွေ့ပါ။");
  }

  saveAll(
    matches.map((match) =>
      match.id === id ? { ...match, [field]: formatted } : match,
    ),
  );
}


function updateScore(id: number, field: "homeGoals" | "awayGoals", value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("ဂိုးအရေအတွက်ကို သုညနှင့်အထက် ကိန်းပြည့် ထည့်သွင်းပါ။");
  }
  const matches = getAll();
  if (!matches.some(match => match.id === id)) {
    throw new Error("ပွဲစဉ်ကို ရှာမတွေ့ပါ။");
  }
  saveAll(matches.map(match => match.id === id ? { ...match, [field]: value } : match));
}



function setFavoriteTeam(id: number, teamId: number): Match {
  const matches = getAll();
  const current = matches.find(match => match.id === id);
  if (!current) throw new Error("ပွဲစဉ်ကို ရှာမတွေ့ပါ။");
  if (teamId !== current.homeTeamId && teamId !== current.awayTeamId) throw new Error("အသင်း ရွေးချယ်မှု မမှန်ကန်ပါ။");
  const homeFavorite = teamId === current.homeTeamId;
  if (current.homeFavorite === homeFavorite) return current;
  const updated = { ...current, homeFavorite };
  saveAll(matches.map(match => match.id === id ? updated : match));
  return updated;
}
