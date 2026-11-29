export type Trader = {
  id: string;
  username: string;
  name: string;
  initials: string;
  country: string;
  profilePicture: string | null;
  account: string;
  platform: string;
  roi: number;
  drawdown: number | null;
  winRate: number | null;
  balance?: number | null;
  equity?: number | null;
  pnl: number | null;
  currency: string | null;
};
