import mongoose, {
  type Connection,
  type FilterQuery,
  type Model,
  type UpdateQuery,
} from "mongoose";
import type { EncryptedTradingCredential } from "./tradingCredentials.js";

export interface TraderProfileDocument {
  user_id: string;
  username?: string;
  full_name: string;
  trading_alias: string;
  email: string;
  phone: string;
  country?: string;
  region: string;
  social_profile?: string;
  profile_picture_data?: string;
  profile_picture_type?: string;
  leaderboard_banned_at?: string;
  status: string;
  consent_at: string;
  created_at: string;
  password_hash: string;
}

export interface TradingAccountDocument {
  id: string;
  trader_id: string;
  account_type: string;
  account_category: string | null;
  prop_firm: string | null;
  platform: string | null;
  broker_name: string | null;
  server_name: string | null;
  account_number: string | null;
  account_currency: string | null;
  verification_status: string;
  verified_account_type: string | null;
  last_synced_at: string | null;
  connection_status: string;
  metaapi_account_id: string | null;
  ownership_verified: boolean | null;
  initial_balance: number | null;
  balance: number | null;
  equity: number | null;
  free_margin: number | null;
  used_margin: number | null;
  leverage: number | null;
  total_pnl: number | null;
  daily_pnl: number | null;
  weekly_pnl: number | null;
  monthly_pnl: number | null;
  yearly_pnl: number | null;
  total_trades: number | null;
  winning_trades: number | null;
  losing_trades: number | null;
  win_rate: number | null;
  profit_factor?: number | null;
  roi: number | null;
  maximum_drawdown: number | null;
  first_connected_at: string | null;
  last_successful_sync_at: string | null;
  last_sync_error: string | null;
  exchange_name: string | null;
  account_label: string | null;
  show_balance: boolean;
  encrypted_investor_password?: EncryptedTradingCredential | null;
  created_at: string;
}

export interface AdminUserDocument {
  user_id: string;
  username: string;
  email?: string;
  password_hash: string;
  created_at: string;
  setup_owner?: string;
}

export interface LeaderboardDemoEntryDocument {
  id: string;
  kind: "sample" | "seed_marker";
  seeded?: boolean;
  name?: string;
  username?: string;
  country?: string;
  platform?: string;
  account?: string;
}

interface TradingHistoryDocument {
  account_id: string;
  deal_id: string;
  position_id: string | null;
  deal_time: string;
  deal_type: string;
  entry_type: string | null;
  symbol: string | null;
  volume: number | null;
  price: number | null;
  profit: number | null;
  commission: number | null;
  swap: number | null;
  fee: number | null;
}

interface TradingOpenPositionDocument {
  account_id: string;
  position_id: string;
  position_type: string;
  symbol: string;
  volume: number;
  opened_at: string;
  open_price: number;
  current_price: number | null;
  profit: number | null;
  swap: number | null;
  stop_loss: number | null;
  take_profit: number | null;
  last_synchronized_at: string;
}

interface TradingAccountSnapshotDocument {
  account_id: string;
  snapshot_at: string;
  account_type: string;
  currency: string | null;
  balance: number | null;
  equity: number | null;
  free_margin: number | null;
  used_margin: number | null;
  leverage: number | null;
  total_pnl: number | null;
  daily_pnl: number | null;
  weekly_pnl: number | null;
  monthly_pnl: number | null;
  yearly_pnl: number | null;
  total_trades: number | null;
  winning_trades: number | null;
  losing_trades: number | null;
  win_rate: number | null;
  profit_factor: number | null;
  roi: number | null;
  maximum_drawdown: number | null;
}

interface TradingAccountVerificationAuditDocument {
  trader_id: string;
  account_id: string;
  provider_account_type: string | null;
  decision: string;
  reason: string;
  decided_at: string;
}

function projectionString(projection: Record<string, 0 | 1>) {
  return Object.entries(projection)
    .map(([field, include]) => include ? field : `-${field}`)
    .join(" ");
}

class MongooseCursor<T extends object> {
  private projection?: string;
  private sortCriteria?: Record<string, 1 | -1>;
  private offset = 0;
  private maximum = 0;

  constructor(
    private readonly model: Model<T>,
    private readonly filter: FilterQuery<T>
  ) {}

  project(projection: Record<string, 0 | 1>) {
    this.projection = projectionString(projection);
    return this;
  }

  sort(criteria: Record<string, 1 | -1>) {
    this.sortCriteria = criteria;
    return this;
  }

  skip(count: number) {
    this.offset = count;
    return this;
  }

  limit(count: number) {
    this.maximum = count;
    return this;
  }

  toArray() {
    return this.model.find(this.filter, this.projection, {
      sort: this.sortCriteria,
      skip: this.offset || undefined,
      limit: this.maximum || undefined
    }).lean<T[]>().exec();
  }
}

class MongooseCollection<T extends object> {
  constructor(readonly model: Model<T>) {}

  countDocuments(filter: FilterQuery<T> = {}) {
    return this.model.countDocuments(filter).exec();
  }

  findOne(
    filter: FilterQuery<T>,
    options: {
      projection?: Record<string, 0 | 1>;
      sort?: Record<string, 1 | -1>;
      collation?: { locale: string; strength: number };
    } = {}
  ) {
    return this.model.findOne(filter, options.projection ? projectionString(options.projection) : undefined, {
      sort: options.sort,
      collation: options.collation
    }).lean().exec();
  }

  find(filter: FilterQuery<T> = {}) {
    return new MongooseCursor(this.model, filter);
  }

  insertOne(document: Partial<T>) {
    return this.model.create(document);
  }

  insertMany(documents: Partial<T>[]) {
    return this.model.insertMany(documents);
  }

  updateOne(
    filter: FilterQuery<T>,
    update: UpdateQuery<T>,
    options: { upsert?: boolean } = {}
  ) {
    return this.model.updateOne(filter, update, options).exec();
  }

  deleteOne(filter: FilterQuery<T>) {
    return this.model.deleteOne(filter).exec();
  }

  deleteMany(filter: FilterQuery<T>) {
    return this.model.deleteMany(filter).exec();
  }

  bulkWrite(operations: Parameters<Model<T>["bulkWrite"]>[0], options?: Parameters<Model<T>["bulkWrite"]>[1]) {
    return this.model.bulkWrite(operations, options);
  }
}

type MongoCollections = {
  trader_profiles: MongooseCollection<TraderProfileDocument>;
  trading_accounts: MongooseCollection<TradingAccountDocument>;
  trading_history: MongooseCollection<TradingHistoryDocument>;
  trading_open_positions: MongooseCollection<TradingOpenPositionDocument>;
  trading_account_snapshots: MongooseCollection<TradingAccountSnapshotDocument>;
  trading_account_verification_audit: MongooseCollection<TradingAccountVerificationAuditDocument>;
  admin_users: MongooseCollection<AdminUserDocument>;
  leaderboard_demo_entries: MongooseCollection<LeaderboardDemoEntryDocument>;
};

let connection: Connection | undefined;
let connecting: Promise<MongoCollections> | undefined;

export class MongoConfigurationError extends Error {
  constructor() {
    super("MongoDB is not configured. Set MONGODB_URI in backend/.env.");
    this.name = "MongoConfigurationError";
  }
}

export function isDuplicateKeyError(error: unknown): error is Error & {
  code: number;
  keyPattern?: Record<string, unknown>;
} {
  return error instanceof Error && "code" in error && typeof error.code === "number" && error.code === 11000;
}

export function isDuplicateEmailKeyError(error: unknown) {
  return isDuplicateKeyError(error) && Boolean(error.keyPattern?.email);
}

export function isDuplicateUsernameKeyError(error: unknown) {
  return isDuplicateKeyError(error) && Boolean(error.keyPattern?.username);
}

export async function closeMongo() {
  const activeConnection = connection;
  connection = undefined;
  connecting = undefined;
  await activeConnection?.close();
}

export async function getMongoCollections(): Promise<MongoCollections> {
  if (connecting) return connecting;

  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || uri.startsWith("mongodb://your-") || uri.startsWith("mongodb+srv://your-")) {
    throw new MongoConfigurationError();
  }
  const databaseName = process.env.MONGODB_DATABASE?.trim() || "somali_traders";

  connecting = (async () => {
    connection = mongoose.createConnection(uri, {
      dbName: databaseName,
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 5000,
      autoIndex: false
    });
    await connection.asPromise();

    const schemaOptions = { strict: false, versionKey: false as const, autoIndex: false };
    const traderProfileSchema = new mongoose.Schema<TraderProfileDocument>({
      user_id: { type: String, required: true },
      username: String,
      full_name: { type: String, required: true },
      trading_alias: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
      country: String,
      region: { type: String, required: true },
      social_profile: String,
      profile_picture_data: String,
      profile_picture_type: String,
      leaderboard_banned_at: String,
      status: { type: String, required: true },
      consent_at: { type: String, required: true },
      created_at: { type: String, required: true },
      password_hash: { type: String, required: true }
    }, schemaOptions);
    traderProfileSchema.index({ user_id: 1 }, { unique: true });
    traderProfileSchema.index({ email: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });
    traderProfileSchema.index({ username: 1 }, { unique: true, sparse: true });

    const tradingAccountSchema = new mongoose.Schema<TradingAccountDocument>({
      id: { type: String, required: true },
      trader_id: { type: String, required: true },
      account_type: { type: String, required: true },
      account_category: String,
      prop_firm: String,
      platform: String,
      broker_name: String,
      server_name: String,
      account_number: String,
      account_currency: String,
      verification_status: { type: String, required: true },
      verified_account_type: String,
      last_synced_at: String,
      connection_status: { type: String, required: true },
      metaapi_account_id: String,
      ownership_verified: Boolean,
      initial_balance: Number,
      balance: Number,
      equity: Number,
      free_margin: Number,
      used_margin: Number,
      leverage: Number,
      total_pnl: Number,
      daily_pnl: Number,
      weekly_pnl: Number,
      monthly_pnl: Number,
      yearly_pnl: Number,
      total_trades: Number,
      winning_trades: Number,
      losing_trades: Number,
      win_rate: Number,
      profit_factor: Number,
      roi: Number,
      maximum_drawdown: Number,
      first_connected_at: String,
      last_successful_sync_at: String,
      last_sync_error: String,
      exchange_name: String,
      account_label: String,
      show_balance: Boolean,
      encrypted_investor_password: mongoose.Schema.Types.Mixed,
      created_at: { type: String, required: true }
    }, schemaOptions);
    tradingAccountSchema.index({ id: 1 }, { unique: true });
    tradingAccountSchema.index(
      { platform: 1, broker_name: 1, server_name: 1, account_number: 1 },
      {
        name: "trading_accounts_mt_login_unique",
        unique: true,
        partialFilterExpression: { account_type: "forex" },
        collation: { locale: "en", strength: 2 }
      }
    );
    tradingAccountSchema.index({ trader_id: 1 });
    tradingAccountSchema.index({ connection_status: 1, metaapi_account_id: 1 });

    const tradingHistorySchema = new mongoose.Schema<TradingHistoryDocument>({
      account_id: { type: String, required: true },
      deal_id: { type: String, required: true },
      position_id: String,
      deal_time: { type: String, required: true },
      deal_type: String,
      entry_type: String,
      symbol: String,
      volume: Number,
      price: Number,
      profit: Number,
      commission: Number,
      swap: Number,
      fee: Number
    }, schemaOptions);
    tradingHistorySchema.index({ account_id: 1, deal_id: 1 }, { unique: true });
    tradingHistorySchema.index({ account_id: 1, deal_time: 1 });

    const openPositionSchema = new mongoose.Schema<TradingOpenPositionDocument>({
      account_id: { type: String, required: true },
      position_id: { type: String, required: true },
      position_type: String,
      symbol: String,
      volume: Number,
      opened_at: String,
      open_price: Number,
      current_price: Number,
      profit: Number,
      swap: Number,
      stop_loss: Number,
      take_profit: Number,
      last_synchronized_at: String
    }, schemaOptions);
    openPositionSchema.index({ account_id: 1, opened_at: -1 });
    openPositionSchema.index({ account_id: 1, position_id: 1 }, { unique: true });

    const snapshotsSchema = new mongoose.Schema<TradingAccountSnapshotDocument>({
      account_id: { type: String, required: true },
      snapshot_at: { type: String, required: true },
      account_type: String,
      currency: String,
      balance: Number,
      equity: Number,
      free_margin: Number,
      used_margin: Number,
      leverage: Number,
      total_pnl: Number,
      daily_pnl: Number,
      weekly_pnl: Number,
      monthly_pnl: Number,
      yearly_pnl: Number,
      total_trades: Number,
      winning_trades: Number,
      losing_trades: Number,
      win_rate: Number,
      profit_factor: Number,
      roi: Number,
      maximum_drawdown: Number
    }, schemaOptions);
    snapshotsSchema.index({ account_id: 1, snapshot_at: -1 });

    const verificationAuditSchema = new mongoose.Schema<TradingAccountVerificationAuditDocument>({
      trader_id: { type: String, required: true },
      account_id: { type: String, required: true },
      provider_account_type: String,
      decision: { type: String, required: true },
      reason: { type: String, required: true },
      decided_at: String
    }, schemaOptions);
    verificationAuditSchema.index({ account_id: 1, decided_at: -1 });

    const adminUserSchema = new mongoose.Schema<AdminUserDocument>({
      user_id: { type: String, required: true },
      username: { type: String, required: true },
      email: String,
      password_hash: { type: String, required: true },
      created_at: { type: String, required: true },
      setup_owner: String
    }, schemaOptions);
    adminUserSchema.index({ user_id: 1 }, { unique: true });
    adminUserSchema.index({ username: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });
    adminUserSchema.index({ email: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });
    adminUserSchema.index({ setup_owner: 1 }, { unique: true, partialFilterExpression: { setup_owner: { $exists: true } } });

    const leaderboardDemoEntrySchema = new mongoose.Schema<LeaderboardDemoEntryDocument>({
      id: { type: String, required: true },
      kind: { type: String, required: true, enum: ["sample", "seed_marker"] },
      seeded: Boolean,
      name: String,
      username: String,
      country: String,
      platform: String,
      account: String
    }, schemaOptions);
    leaderboardDemoEntrySchema.index({ id: 1 }, { unique: true });

    const collections: MongoCollections = {
      trader_profiles: new MongooseCollection(connection.model<TraderProfileDocument>("TraderProfile", traderProfileSchema, "trader_profiles")),
      trading_accounts: new MongooseCollection(connection.model<TradingAccountDocument>("TradingAccount", tradingAccountSchema, "trading_accounts")),
      trading_history: new MongooseCollection(connection.model<TradingHistoryDocument>("TradingHistory", tradingHistorySchema, "trading_history")),
      trading_open_positions: new MongooseCollection(connection.model<TradingOpenPositionDocument>("TradingOpenPosition", openPositionSchema, "trading_open_positions")),
      trading_account_snapshots: new MongooseCollection(connection.model<TradingAccountSnapshotDocument>("TradingAccountSnapshot", snapshotsSchema, "trading_account_snapshots")),
      trading_account_verification_audit: new MongooseCollection(connection.model<TradingAccountVerificationAuditDocument>("TradingAccountVerificationAudit", verificationAuditSchema, "trading_account_verification_audit")),
      admin_users: new MongooseCollection(connection.model<AdminUserDocument>("AdminUser", adminUserSchema, "admin_users")),
      leaderboard_demo_entries: new MongooseCollection(connection.model<LeaderboardDemoEntryDocument>("LeaderboardDemoEntry", leaderboardDemoEntrySchema, "leaderboard_demo_entries"))
    };

    await Promise.all(Object.values(collections).map(({ model }) => model.createIndexes()));
    return collections;
  })().catch(async (error: unknown) => {
    try {
      await connection?.close();
    } catch (closeError) {
      console.error("Could not close MongoDB after initialization failed.", {
        errorType: closeError instanceof Error ? closeError.name : "UnknownError"
      });
    }
    connection = undefined;
    connecting = undefined;
    throw error;
  });
  return connecting;
}
