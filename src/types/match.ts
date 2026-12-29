export interface Match {
  id: number;
  scheduleDate: string;
  matchDate?: string;
  leagueId?: number | null;
  time: string;
  homeTeamId: number;
  awayTeamId: number;
  hdp: string;
  overUnder: string;
  end: boolean;
  close: boolean;
  homeFavorite?: boolean;
  homeGoals?: number;
  scoreEntered?: boolean;
  awayGoals?: number;
}
