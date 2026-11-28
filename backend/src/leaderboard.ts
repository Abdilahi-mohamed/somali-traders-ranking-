import { getMongoCollections } from "./mongo.js";
import type { TraderProfileDocument, TradingAccountDocument } from "./mongo.js";

type PublicLeaderboardAccount = Pick<TradingAccountDocument,
  "id" | "trader_id" | "broker_name" | "platform" | "account_currency" | "roi" | "maximum_drawdown" |
  "win_rate" | "balance" | "equity" | "total_pnl" | "show_balance">;
type PublicLeaderboardProfile = Pick<TraderProfileDocument,
  "full_name" | "trading_alias" | "username" | "country" | "region" | "profile_picture_data" | "profile_picture_type" | "leaderboard_banned_at">;

export function toPublicTraderSummary(account: PublicLeaderboardAccount, profile: PublicLeaderboardProfile | undefined) {
  if (!profile || profile.leaderboard_banned_at || account.roi === null) return null;
  const name = profile.trading_alias || profile.username || profile.full_name;
  return {
    id: account.id,
    name,
    initials: name.split(/\s+/).slice(0, 2).map((part: string) => part[0] ?? "").join("").toUpperCase(),
    country: profile.country ?? profile.region,
    profilePicture: profile.username && profile.profile_picture_data && profile.profile_picture_type
      ? `/api/traders/${encodeURIComponent(profile.username)}/profile-picture`
      : null,
    account: account.broker_name ?? "MetaTrader account",
    platform: account.platform ?? "MetaTrader",
    roi: account.roi,
    drawdown: account.maximum_drawdown,
    winRate: account.win_rate,
    ...(account.show_balance === true ? { balance: account.balance, equity: account.equity } : {}),
    pnl: account.total_pnl,
    currency: account.account_currency
  };
}

export async function listLeaderboard() {
  const collections = await getMongoCollections();
  const freshnessLimit = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  const accounts = await collections.trading_accounts.find({
    account_type: "forex",
    connection_status: "verified_real",
    verified_account_type: "REAL",
    ownership_verified: true,
    metaapi_account_id: { $ne: null },
    roi: { $ne: null },
    last_successful_sync_at: { $gte: freshnessLimit }
  }).project({
    id: 1,
    trader_id: 1,
    broker_name: 1,
    platform: 1,
    account_currency: 1,
    roi: 1,
    maximum_drawdown: 1,
    win_rate: 1,
    balance: 1,
    equity: 1,
    total_pnl: 1,
    show_balance: 1
  }).sort({ roi: -1 }).toArray();
  if (!accounts.length) return [];

  const traderIds = [...new Set(accounts.map((account) => account.trader_id))];
  const profiles = await collections.trader_profiles.find({ user_id: { $in: traderIds } })
    .project({ user_id: 1, username: 1, full_name: 1, trading_alias: 1, country: 1, region: 1, profile_picture_data: 1, profile_picture_type: 1, leaderboard_banned_at: 1 })
    .toArray();
  const profilesById = new Map(profiles.map((profile) => [profile.user_id, profile]));

  return accounts.flatMap((account) => {
    const summary = toPublicTraderSummary(account, profilesById.get(account.trader_id));
    return summary ? [summary] : [];
  });
}
