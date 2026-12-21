import { useMemo, useState } from "react";
import { matchService } from "../services/matchService";
import { teamService } from "../services/teamService";

export function useScheduleMatches(scheduleDate: string) {
  const [matches, setMatches] = useState(() => matchService.getBySchedule(scheduleDate));
  const [teams] = useState(() => teamService.getAll());
  const [page, setPage] = useState(1);
  const teamMap = useMemo(() => new Map(teams.map(team => [team.id, team])), [teams]);
  const totalPages = Math.max(1, Math.ceil(matches.length / 100));
  function teamName(id: number, myanmar = true) {
    const team = teamMap.get(id);
    return team ? (myanmar ? team.myanmarName || team.englishName : team.englishName) : `Team #${id}`;
  }
  function refreshMatches() { setMatches(matchService.getBySchedule(scheduleDate)); }
  return { refreshMatches, matches, visibleMatches: matches.slice((page - 1) * 100, page * 100), page, setPage, totalPages, teamName };
}

