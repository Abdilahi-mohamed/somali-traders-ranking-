import assert from "node:assert/strict";
import { test } from "node:test";
import { adminRegistrationSchema, isAdminRegistrationAvailable } from "../src/adminAuth.js";

test("admin registration normalizes the username and accepts matching strong passwords", () => {
  const parsed = adminRegistrationSchema.safeParse({
    username: "First.Admin",
    password: "a-strong-password",
    confirmPassword: "a-strong-password"
  });

  assert.equal(parsed.success, true);
  if (parsed.success) assert.equal(parsed.data.username, "first.admin");
});

test("admin registration rejects mismatched passwords, weak passwords, and invalid usernames", () => {
  const base = {
    username: "first_admin",
    password: "a-strong-password",
    confirmPassword: "a-strong-password"
  };

  assert.equal(adminRegistrationSchema.safeParse({ ...base, confirmPassword: "different-password" }).success, false);
  assert.equal(adminRegistrationSchema.safeParse({ ...base, password: "short", confirmPassword: "short" }).success, false);
  assert.equal(adminRegistrationSchema.safeParse({ ...base, username: "not valid" }).success, false);
});

test("first-admin self-registration is disabled by default in production", async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousRegistrationFlag = process.env.ADMIN_REGISTRATION_ENABLED;
  process.env.NODE_ENV = "production";
  delete process.env.ADMIN_REGISTRATION_ENABLED;

  try {
    assert.equal(await isAdminRegistrationAvailable(), false);
  } finally {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    if (previousRegistrationFlag === undefined) delete process.env.ADMIN_REGISTRATION_ENABLED;
    else process.env.ADMIN_REGISTRATION_ENABLED = previousRegistrationFlag;
  }
});
