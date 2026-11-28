import assert from "node:assert/strict";
import test from "node:test";
import { closedTradeMetrics } from "../src/tradingAccounts.js";
import type { MetaApiDeal } from "../src/metaApi.js";

const deal = (id: string, positionId: string, entryType: string, profit: number | null): MetaApiDeal => ({
  id,
  positionId,
  type: "DEAL_TYPE_BUY",
  entryType,
  time: "2026-01-01T00:00:00.000Z",
  profit,
  commission: 0,
  swap: 0,
  fee: 0
});

test("calculates trade counts, win rate, total PnL, and profit factor from closed provider trades", () => {
  const metrics = closedTradeMetrics([
    deal("1", "winner", "DEAL_ENTRY_IN", 0),
    deal("2", "winner", "DEAL_ENTRY_OUT", 100),
    deal("3", "loser", "DEAL_ENTRY_IN", 0),
    deal("4", "loser", "DEAL_ENTRY_OUT", -50)
  ]);
  assert.equal(metrics.totalTrades, 2);
  assert.equal(metrics.winningTrades, 1);
  assert.equal(metrics.losingTrades, 1);
  assert.equal(metrics.winRate, 50);
  assert.equal(metrics.totalPnl, 50);
  assert.equal(metrics.profitFactor, 2);
});

test("leaves profit metrics unavailable when the provider omits deal amounts", () => {
  const metrics = closedTradeMetrics([
    deal("1", "unknown", "DEAL_ENTRY_IN", 0),
    { ...deal("2", "unknown", "DEAL_ENTRY_OUT", 100), commission: null }
  ]);
  assert.equal(metrics.totalTrades, 1);
  assert.equal(metrics.totalPnl, null);
  assert.equal(metrics.winRate, null);
  assert.equal(metrics.profitFactor, null);
});
