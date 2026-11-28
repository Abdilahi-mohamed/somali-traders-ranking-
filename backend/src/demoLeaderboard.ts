import { getMongoCollections } from "./mongo.js";

const seedMarkerId = "system:leaderboard-demo-seed-v1";

const seedEntries = [
  { id: "demo-trader-01", kind: "sample" as const, name: "Demo Trader 01", username: "demo_trader_01", country: "Somalia", platform: "MT5", account: "Example profile" },
  { id: "demo-trader-02", kind: "sample" as const, name: "Demo Trader 02", username: "demo_trader_02", country: "Djibouti", platform: "MT4", account: "Example profile" },
  { id: "demo-trader-03", kind: "sample" as const, name: "Demo Trader 03", username: "demo_trader_03", country: "Kenya", platform: "MT5", account: "Example profile" },
  { id: "demo-trader-04", kind: "sample" as const, name: "Demo Trader 04", username: "demo_trader_04", country: "Ethiopia", platform: "MT4", account: "Example profile" },
  { id: "demo-trader-05", kind: "sample" as const, name: "Demo Trader 05", username: "demo_trader_05", country: "Somalia", platform: "MT5", account: "Example profile" }
];

export async function listDemoLeaderboardEntries() {
  const entries = (await getMongoCollections()).leaderboard_demo_entries;
  await entries.updateOne(
    { id: seedMarkerId },
    { $setOnInsert: { id: seedMarkerId, kind: "seed_marker", seeded: false } },
    { upsert: true }
  );
  const marker = await entries.findOne({ id: seedMarkerId });
  if (!marker?.seeded) {
    await Promise.all(seedEntries.map((entry) => entries.updateOne(
      { id: entry.id },
      { $setOnInsert: entry },
      { upsert: true }
    )));
    await entries.updateOne({ id: seedMarkerId }, { $set: { seeded: true } });
  }
  return entries.find({ kind: "sample" })
    .project({ _id: 0, id: 1, name: 1, username: 1, country: 1, platform: 1, account: 1 })
    .sort({ name: 1 })
    .toArray();
}

export async function deleteDemoLeaderboardEntry(id: string) {
  const result = await (await getMongoCollections()).leaderboard_demo_entries.deleteOne({ id, kind: "sample" });
  return result.deletedCount > 0;
}
