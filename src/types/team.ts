export interface Team {
  id: number;
  englishName: string;
  myanmarName: string;
  netName: string;
}

export interface TeamAndLeague {
  teamId: number;
  leagueId: number;
}

export type TeamSortOrder = "english" | "myanmar";