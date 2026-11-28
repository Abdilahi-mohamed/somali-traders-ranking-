import { z } from "zod";
import { createSessionToken, readSessionToken, verifyPassword } from "./authTokens.js";
import { getMongoCollections } from "./mongo.js";

export const traderLoginSchema = z.object({
  identity: z.string().trim().min(3).max(254).refine(
    (value) => value.includes("@") ? z.string().email().safeParse(value).success : /^[a-zA-Z0-9._-]{3,32}$/.test(value),
    "Enter a valid email address or username."
  ),
  password: z.string().min(1).max(128)
}).strict();

export class InvalidTraderCredentialsError extends Error {
  constructor() {
    super("Invalid email, username, or password.");
    this.name = "InvalidTraderCredentialsError";
  }
}

export async function loginTrader(identity: string, password: string) {
  const profiles = (await getMongoCollections()).trader_profiles;
  const normalizedIdentity = identity.toLowerCase();
  const trader = await profiles.findOne(
    normalizedIdentity.includes("@") ? { email: normalizedIdentity } : { username: normalizedIdentity },
    { collation: { locale: "en", strength: 2 } }
  );
  if (!trader || !await verifyPassword(password, trader.password_hash)) throw new InvalidTraderCredentialsError();

  const session = createSessionToken(trader.user_id, "trader");
  return {
    userId: trader.user_id,
    accessToken: session.token,
    expiresIn: session.expiresIn
  };
}

export async function getTraderFromAccessToken(accessToken: string) {
  const claims = readSessionToken(accessToken, "trader");
  if (!claims) return null;

  const trader = await (await getMongoCollections()).trader_profiles.findOne(
    { user_id: claims.sub },
    { projection: { user_id: 1, full_name: 1, trading_alias: 1 } }
  );
  if (!trader) return null;
  return { user_id: trader.user_id, full_name: trader.full_name, trading_alias: trader.trading_alias };
}
