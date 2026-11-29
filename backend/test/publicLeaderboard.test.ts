import assert from "node:assert/strict";
import test from "node:test";
import { toPublicTraderSummary } from "../src/leaderboard.js";

const profile = {
  full_name: "Trader Full Name",
  trading_alias: "trader_name",
  username: "trader_name",
  country: "Somalia",
  region: "Somalia",
  profile_picture_data: "a-private-picture-payload",
  profile_picture_type: "image/png"
};

const account = {
  id: "account-1",
  trader_id: "trader-1",
  broker_name: "Broker",
  platform: "MT5",
  account_currency: "USD",
  roi: 12.5,
  maximum_drawdown: 4,
  win_rate: 62.5,
  balance: 12345,
  equity: 12600,
  total_pnl: 1500,
  show_balance: false
};

test("public summary hides balance and equity without changing ranking metrics", () => {
  const summary = toPublicTraderSummary(account, profile);
  assert.ok(summary);
  assert.equal("balance" in summary, false);
  assert.equal("equity" in summary, false);
  assert.equal(summary.roi, 12.5);
  assert.equal(summary.winRate, 62.5);
  assert.equal(summary.profilePicture, "/api/traders/trader_name/profile-picture");
  assert.equal("email" in summary, false);
  assert.equal("profile_picture_data" in summary, false);
});

test("public summary returns monetary values only when the owner enables visibility", () => {
  const summary = toPublicTraderSummary({ ...account, show_balance: true }, profile);
  assert.equal(summary?.balance, 12345);
  assert.equal(summary?.equity, 12600);
});

test("legacy leaderboard moderation fields do not hide verified traders", () => {
  const legacyProfile = { ...profile, leaderboard_banned_at: "2026-11-28T00:00:00.000Z" };
  const summary = toPublicTraderSummary(account, legacyProfile);
  assert.ok(summary);
});
