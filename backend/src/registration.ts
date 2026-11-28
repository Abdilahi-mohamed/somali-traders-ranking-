import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hashPassword, createSessionToken } from "./authTokens.js";
import { isMetaApiConfigured } from "./config.js";
import { getMongoCollections, isDuplicateEmailKeyError, isDuplicateKeyError, isDuplicateUsernameKeyError } from "./mongo.js";
import { startTradingAccountConnection } from "./tradingAccounts.js";
import { encryptTradingCredential } from "./tradingCredentials.js";

const profilePictureSchema = z.string().max(700_000).superRefine((dataUrl, context) => {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) {
    context.addIssue({ code: "custom", message: "Upload a JPEG, PNG, or WebP profile picture." });
    return;
  }

  const image = Buffer.from(match[2], "base64");
  const hasValidSignature = match[1] === "image/jpeg"
    ? image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff
    : match[1] === "image/png"
      ? image.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
      : image.toString("ascii", 0, 4) === "RIFF" && image.toString("ascii", 8, 12) === "WEBP";

  if (image.length === 0 || image.length > 512 * 1024 || !hasValidSignature) {
    context.addIssue({ code: "custom", message: "Profile pictures must be valid JPEG, PNG, or WebP images under 512 KB." });
  }
});

const accountSchema = z.object({
  type: z.literal("forex"),
  platform: z.enum(["MT4", "MT5"]),
  brokerName: z.string().trim().min(2).max(80),
  server: z.string().trim().min(2).max(120),
  accountNumber: z.string().trim().regex(/^\d{4,20}$/),
  investorPassword: z.string().max(256).optional().transform((value) => value === "" ? undefined : value),
  showBalance: z.boolean()
}).strict();

export const registrationSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  username: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9._-]+$/).transform((value) => value.toLowerCase()),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().regex(/^(?=.*\d)\+?[0-9()\s-]{7,24}$/),
  country: z.string().trim().min(2).max(56),
  profilePicture: profilePictureSchema,
  password: z.string().min(10).max(128),
  consent: z.literal(true),
  account: accountSchema
}).strict();

export type RegistrationInput = z.infer<typeof registrationSchema>;

export class DuplicateEmailError extends Error {
  constructor() {
    super("An account with this email already exists.");
    this.name = "DuplicateEmailError";
  }
}

export class DuplicateUsernameError extends Error {
  constructor() {
    super("That username is already in use.");
    this.name = "DuplicateUsernameError";
  }
}

export class DuplicateTradingAccountError extends Error {
  constructor() {
    super("This MT4/MT5 account has already been registered.");
    this.name = "DuplicateTradingAccountError";
  }
}

function isDuplicateEmailError(error: unknown) {
  return isDuplicateEmailKeyError(error);
}

export async function registerTrader(input: RegistrationInput) {
  const collections = await getMongoCollections();
  const email = input.email.toLowerCase();
  const [existingEmail, existingUsername] = await Promise.all([
    collections.trader_profiles.findOne({ email }, { collation: { locale: "en", strength: 2 } }),
    collections.trader_profiles.findOne({ username: input.username })
  ]);
  if (existingEmail) throw new DuplicateEmailError();
  if (existingUsername) throw new DuplicateUsernameError();

  const userId = randomUUID();
  const accountId = randomUUID();
  const now = new Date().toISOString();
  const { investorPassword, ...accountToSave } = input.account;
  const profile = {
    user_id: userId,
    username: input.username,
    full_name: input.fullName,
    trading_alias: input.username,
    email,
    phone: input.phone,
    country: input.country,
    region: input.country,
    profile_picture_data: input.profilePicture.slice(input.profilePicture.indexOf(",") + 1),
    profile_picture_type: input.profilePicture.slice(5, input.profilePicture.indexOf(";")),
    status: "pending_verification",
    consent_at: now,
    created_at: now,
    password_hash: await hashPassword(input.password)
  };
  const commonAccountFields = {
    id: accountId,
    trader_id: userId,
    account_category: null,
    prop_firm: null,
    platform: accountToSave.platform,
    broker_name: accountToSave.brokerName,
    server_name: accountToSave.server,
    account_number: accountToSave.accountNumber,
    account_currency: null,
    verification_status: "pending_verification",
    verified_account_type: null,
    last_synced_at: null,
    connection_status: "not_connected",
    metaapi_account_id: null,
    ownership_verified: null,
    initial_balance: null,
    balance: null,
    equity: null,
    free_margin: null,
    used_margin: null,
    leverage: null,
    total_pnl: null,
    daily_pnl: null,
    weekly_pnl: null,
    monthly_pnl: null,
    yearly_pnl: null,
    total_trades: null,
    winning_trades: null,
    losing_trades: null,
    win_rate: null,
    roi: null,
    maximum_drawdown: null,
    profit_factor: null,
    first_connected_at: null,
    last_successful_sync_at: null,
    last_sync_error: null,
    exchange_name: null,
    account_label: null,
    show_balance: accountToSave.showBalance,
    encrypted_investor_password: investorPassword && isMetaApiConfigured()
      ? encryptTradingCredential(investorPassword)
      : null,
    created_at: now
  };
  const account = {
    ...commonAccountFields,
    account_type: "forex"
  };

  try {
    await collections.trader_profiles.insertOne(profile);
    await collections.trading_accounts.insertOne(account);
  } catch (error) {
    try {
      await collections.trader_profiles.deleteOne({ user_id: userId });
    } catch (cleanupError) {
      console.error("Could not remove a partial trader registration.", { traderId: userId });
      throw new Error("Trader registration failed and profile cleanup was unsuccessful.", { cause: cleanupError });
    }
    if (isDuplicateEmailError(error)) throw new DuplicateEmailError();
    if (isDuplicateUsernameKeyError(error)) throw new DuplicateUsernameError();
    if (isDuplicateKeyError(error)) {
      throw new DuplicateTradingAccountError();
    }
    throw error;
  }

  let connectionStatus: string | null = null;
  if (investorPassword && isMetaApiConfigured()) {
    connectionStatus = "connecting";
    startTradingAccountConnection(userId, accountId, investorPassword);
  } else if (investorPassword) {
    connectionStatus = "integration_not_configured";
    await collections.trading_accounts.updateOne(
      { id: accountId, trader_id: userId },
      { $set: { connection_status: connectionStatus } }
    );
  } else {
    connectionStatus = isMetaApiConfigured() ? "not_connected" : "integration_not_configured";
  }

  const { token } = createSessionToken(userId, "trader");
  return {
    id: userId,
    status: "pending_verification" as const,
    emailConfirmationRequired: false,
    accessToken: token,
    tradingAccountId: accountId,
    connectionStatus
  };
}
