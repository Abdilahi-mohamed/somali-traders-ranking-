import { isMetaApiConfigured } from "./config.js";
import { listDemoLeaderboardEntries } from "./demoLeaderboard.js";
import { getMongoCollections } from "./mongo.js";

const pendingStatuses = ["not_connected", "connecting", "connected", "pending_verification", "integration_not_configured"];

function accountStatus(connectionStatus: string) {
  switch (connectionStatus) {
    case "not_connected": return "Disconnected";
    case "connecting": return "Verifying";
    case "connected": return "Connected";
    case "verified_real": return "Verified";
    case "demo_account":
    case "contest_account": return "Rejected";
    case "pending_verification": return "Verifying";
    case "connection_failed": return "Connection Failed";
    case "integration_not_configured": return "Connection Unavailable";
    case "disconnected": return "Disconnected";
    default: return "Verifying";
  }
}

export async function getAdminOverview() {
  const collections = await getMongoCollections();
  const [registeredTraders, rows, profiles, demoEntries] = await Promise.all([
    collections.trader_profiles.countDocuments(),
    collections.trading_accounts.find().project({
      id: 1,
      trader_id: 1,
      account_type: 1,
      connection_status: 1,
      verified_account_type: 1,
      ownership_verified: 1,
      metaapi_account_id: 1,
      last_successful_sync_at: 1,
      broker_name: 1,
      server_name: 1,
      platform: 1,
      account_number: 1,
      roi: 1,
      maximum_drawdown: 1,
      last_sync_error: 1
    }).toArray(),
    collections.trader_profiles.find().project({
      user_id: 1,
      username: 1,
      full_name: 1,
      trading_alias: 1,
      email: 1,
      country: 1,
      region: 1,
      leaderboard_banned_at: 1,
      created_at: 1
    }).sort({ created_at: -1 }).toArray(),
    listDemoLeaderboardEntries()
  ]);
  const profilesById = new Map(profiles.map((profile) => [profile.user_id, profile]));
  const freshnessLimit = Date.now() - 30 * 60 * 1000;
  const verifiedTraders = new Set(rows.filter((account) =>
    account.account_type === "forex" &&
    account.connection_status === "verified_real" &&
    account.verified_account_type === "REAL" &&
    account.ownership_verified === true &&
    Boolean(account.metaapi_account_id) &&
    account.last_successful_sync_at != null &&
    new Date(account.last_successful_sync_at).getTime() >= freshnessLimit
  ).map((account) => account.trader_id)).size;
  const pendingVerifications = rows.filter((account) => pendingStatuses.includes(account.connection_status)).length;
  const flaggedAccounts = rows.filter((account) => account.connection_status === "connection_failed").length;

  return {
    registeredTraders,
    verifiedTraders,
    pendingVerifications,
    flaggedAccounts,
    synchronizationEnabled: isMetaApiConfigured(),
    demoEntries,
    traders: profiles.map((profile) => ({
      id: profile.user_id,
      username: profile.username ?? profile.trading_alias ?? profile.full_name,
      name: profile.trading_alias || profile.full_name,
      country: profile.country ?? profile.region ?? "—",
      email: profile.email,
      banned: Boolean(profile.leaderboard_banned_at)
    })),
    accounts: rows.map((account) => {
      const profile = profilesById.get(account.trader_id);
      return {
        name: profile?.trading_alias || profile?.full_name || "Trader",
        country: profile?.country ?? profile?.region ?? "—",
        email: profile?.email ?? "—",
        broker: [account.broker_name, account.server_name].filter(Boolean).join(" · ") || account.platform || "—",
        id: account.account_number ? `••••${account.account_number.slice(-4)}` : account.id,
        type: account.verified_account_type ?? (account.account_type === "forex" ? "MT4/MT5" : account.account_type),
        roi: account.roi,
        drawdown: account.maximum_drawdown,
        audit: account.last_sync_error
          ? "Last synchronization requires attention"
          : account.ownership_verified === false
            ? "Ownership requires review"
            : "Provider status",
        status: accountStatus(account.connection_status)
      };
    })
  };
}

export async function setLeaderboardBan(userId: string, banned: boolean) {
  const profiles = (await getMongoCollections()).trader_profiles;
  const result = banned
    ? await profiles.updateOne(
      { user_id: userId },
      { $set: { leaderboard_banned_at: new Date().toISOString() } }
    )
    : await profiles.updateOne(
      { user_id: userId },
      { $unset: { leaderboard_banned_at: 1 } }
    );
  return result.matchedCount > 0;
}
