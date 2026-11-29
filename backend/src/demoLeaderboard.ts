import { getMongoCollections } from "./mongo.js";

export async function listDemoLeaderboardEntries() {
  const entries = (await getMongoCollections()).leaderboard_demo_entries;
  return entries.find({ kind: "sample" })
    .project({ _id: 0, id: 1, name: 1, username: 1, country: 1, platform: 1, account: 1 })
    .sort({ name: 1 })
    .toArray();
}

export async function deleteDemoLeaderboardEntry(id: string) {
  const result = await (await getMongoCollections()).leaderboard_demo_entries.deleteOne({ id, kind: "sample" });
  return result.deletedCount > 0;
}
