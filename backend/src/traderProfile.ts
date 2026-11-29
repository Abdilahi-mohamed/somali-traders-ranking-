import { z } from "zod";
import { isDuplicateEmailKeyError, isDuplicateUsernameKeyError, getMongoCollections } from "./mongo.js";
import { disconnectOwnedTradingAccount } from "./tradingAccounts.js";
import { profilePictureSchema } from "./registration.js";

export const traderProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  username: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9._-]+$/).transform((value) => value.toLowerCase()),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().regex(/^(?=.*\d)\+?[0-9()\s-]{7,24}$/),
  country: z.string().trim().min(2).max(56),
  profilePicture: profilePictureSchema.optional()
}).strict();

export type TraderProfileUpdateInput = z.infer<typeof traderProfileUpdateSchema>;

export class DuplicateTraderProfileFieldError extends Error {
  constructor(field: "email" | "username") {
    super(field === "email" ? "An account with this email already exists." : "That username is already in use.");
    this.name = "DuplicateTraderProfileFieldError";
  }
}

export class TraderProfileDeletionError extends Error {
  constructor(readonly statusCode: number, message: string) {
    super(message);
    this.name = "TraderProfileDeletionError";
  }
}

function toOwnerProfile(profile: {
  full_name: string;
  username?: string;
  email: string;
  phone: string;
  country?: string;
  region: string;
  profile_picture_data?: string;
  profile_picture_type?: string;
}) {
  return {
    fullName: profile.full_name,
    username: profile.username ?? "",
    email: profile.email,
    phone: profile.phone,
    country: profile.country ?? profile.region,
    profilePicture: profile.username && profile.profile_picture_data && profile.profile_picture_type
      ? `/api/traders/${encodeURIComponent(profile.username)}/profile-picture`
      : null
  };
}

export async function getOwnedTraderProfile(userId: string) {
  const profile = await (await getMongoCollections()).trader_profiles.findOne(
    { user_id: userId },
    { projection: { full_name: 1, username: 1, email: 1, phone: 1, country: 1, region: 1, profile_picture_data: 1, profile_picture_type: 1 } }
  );
  return profile ? toOwnerProfile(profile) : null;
}

export async function updateOwnedTraderProfile(userId: string, input: TraderProfileUpdateInput) {
  const collections = await getMongoCollections();
  const [existingEmail, existingUsername] = await Promise.all([
    collections.trader_profiles.findOne(
      { email: input.email.toLowerCase(), user_id: { $ne: userId } },
      { collation: { locale: "en", strength: 2 } }
    ),
    collections.trader_profiles.findOne({ username: input.username, user_id: { $ne: userId } })
  ]);
  if (existingEmail) throw new DuplicateTraderProfileFieldError("email");
  if (existingUsername) throw new DuplicateTraderProfileFieldError("username");

  const fields: Record<string, string> = {
    full_name: input.fullName,
    trading_alias: input.username,
    username: input.username,
    email: input.email.toLowerCase(),
    phone: input.phone,
    country: input.country,
    region: input.country
  };
  if (input.profilePicture) {
    fields.profile_picture_data = input.profilePicture.slice(input.profilePicture.indexOf(",") + 1);
    fields.profile_picture_type = input.profilePicture.slice(5, input.profilePicture.indexOf(";"));
  }

  try {
    const result = await collections.trader_profiles.updateOne(
      { user_id: userId },
      { $set: fields }
    );
    if (!result.matchedCount) return null;
  } catch (error) {
    if (isDuplicateEmailKeyError(error)) throw new DuplicateTraderProfileFieldError("email");
    if (isDuplicateUsernameKeyError(error)) throw new DuplicateTraderProfileFieldError("username");
    throw error;
  }
  return getOwnedTraderProfile(userId);
}

export async function deleteOwnedTraderProfile(userId: string) {
  const collections = await getMongoCollections();
  const profile = await collections.trader_profiles.findOne({ user_id: userId }, { projection: { user_id: 1 } });
  if (!profile) return false;

  const accounts = await collections.trading_accounts.find({ trader_id: userId })
    .project({ id: 1 })
    .toArray();
  for (const account of accounts) {
    const result = await disconnectOwnedTradingAccount(userId, account.id);
    if (!result.ok) throw new TraderProfileDeletionError(result.statusCode, result.error);
  }

  const accountIds = accounts.map(({ id }) => id);
  if (accountIds.length) {
    await collections.trading_history.deleteMany({ account_id: { $in: accountIds } });
    await collections.trading_open_positions.deleteMany({ account_id: { $in: accountIds } });
    await collections.trading_account_snapshots.deleteMany({ account_id: { $in: accountIds } });
    await collections.trading_account_verification_audit.deleteMany({ account_id: { $in: accountIds } });
    await collections.trading_accounts.deleteMany({ trader_id: userId });
  }
  const result = await collections.trader_profiles.deleteOne({ user_id: userId });
  return result.deletedCount > 0;
}
