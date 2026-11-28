import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";

process.env.TRADING_CREDENTIAL_KEY = randomBytes(32).toString("base64");

const { decryptTradingCredential, encryptTradingCredential } = await import("../src/tradingCredentials.js");

test("encrypts investor passwords with authenticated AES-256-GCM", () => {
  const password = "read-only-investor-secret";
  const encrypted = encryptTradingCredential(password);
  assert.equal(encrypted.algorithm, "aes-256-gcm");
  assert.notEqual(encrypted.ciphertext, password);
  assert.equal(decryptTradingCredential(encrypted), password);
  assert.throws(() => decryptTradingCredential({ ...encrypted, auth_tag: randomBytes(16).toString("base64") }));
});
