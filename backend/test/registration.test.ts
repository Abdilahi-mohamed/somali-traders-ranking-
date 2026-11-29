import assert from "node:assert/strict";
import test from "node:test";
import { registrationSchema } from "../src/registration.js";
import { traderLoginSchema } from "../src/traderAuth.js";
import { traderProfileUpdateSchema } from "../src/traderProfile.js";

const profilePicture = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=";

const registration = {
  fullName: "Ayaan Trader",
  username: "Ayaan_Trader",
  email: "ayaan@example.com",
  phone: "+252 63 000 0000",
  country: "Somalia",
  profilePicture,
  password: "a-strong-password",
  consent: true,
  account: {
    type: "forex",
    platform: "MT5",
    brokerName: "Broker",
    server: "Broker-Server",
    accountNumber: "123456",
    showBalance: false
  }
};

test("validates registration details and normalizes usernames", () => {
  const parsed = registrationSchema.parse(registration);
  assert.equal(parsed.username, "ayaan_trader");
  assert.equal(parsed.country, "Somalia");
});

test("rejects unsupported, malformed, and oversized profile pictures", () => {
  assert.equal(registrationSchema.safeParse({ ...registration, profilePicture: "data:image/svg+xml;base64,PHN2Zz4=" }).success, false);
  assert.equal(registrationSchema.safeParse({ ...registration, profilePicture: "data:image/png;base64,ZmFrZQ==" }).success, false);
  assert.equal(registrationSchema.safeParse({ ...registration, profilePicture: `data:image/png;base64,${"A".repeat(700_000)}` }).success, false);
});

test("requires a username and country", () => {
  const { username: _username, country: _country, ...missingFields } = registration;
  assert.equal(registrationSchema.safeParse(missingFields).success, false);
});

test("accepts only MetaTrader account registrations", () => {
  assert.equal(registrationSchema.safeParse({
    ...registration,
    account: { type: "crypto", exchange: "Binance", accountLabel: "", showBalance: false }
  }).success, false);
});

test("allows a profile-only registration without inventing trading account data", () => {
  const { account: _account, ...profileOnly } = registration;
  const parsed = registrationSchema.parse(profileOnly);
  assert.equal(parsed.account, undefined);
});

test("trader login accepts either an email address or a username", () => {
  assert.equal(traderLoginSchema.safeParse({ identity: "ayaan@example.com", password: "password" }).success, true);
  assert.equal(traderLoginSchema.safeParse({ identity: "ayaan_trader", password: "password" }).success, true);
  assert.equal(traderLoginSchema.safeParse({ identity: "bad username", password: "password" }).success, false);
});

test("validates and normalizes trader profile updates", () => {
  const parsed = traderProfileUpdateSchema.parse({
    fullName: "Ayaan Trader",
    username: "Ayaan_Updated",
    email: "ayaan@example.com",
    phone: "+252 63 000 0000",
    country: "Somalia"
  });
  assert.equal(parsed.username, "ayaan_updated");
  assert.equal(parsed.profilePicture, undefined);
});

test("rejects account or authentication fields in profile updates", () => {
  assert.equal(traderProfileUpdateSchema.safeParse({
    fullName: "Ayaan Trader",
    username: "ayaan",
    email: "ayaan@example.com",
    phone: "+252 63 000 0000",
    country: "Somalia",
    userId: "another-trader"
  }).success, false);
});
