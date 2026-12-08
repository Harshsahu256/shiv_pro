/**
 * MongoDB Atlas Persistence Store & Startup Hydration
 * Mirrors all application collections (clients, client_meta, records, chat_messages, draft, sessions)
 * to MongoDB Atlas so user data survives code updates and live redeployments.
 */
import mongoose, { Schema, Model } from 'mongoose';
import { config } from './env.js';

interface ClientDoc {
  id: string;
  name: string;
  days: {
    mon: number | null;
    tue: number | null;
    wed: number | null;
    thu: number | null;
    fri: number | null;
    sat: number | null;
  };
  createdAt: number;
  updatedAt: number;
}

interface RecordDoc {
  id: string;
  title: string;
  resultDigit: number;
  grandTotal: number;
  digitTotals: Record<string, number>;
  profit: number;
  lose: number;
  netPnL: number;
  dateFormatted: string;
  timeFormatted?: string;
  dateISO: string;
  timestamp: number;
}

interface ChatMessageDoc {
  id: string;
  userId: string;
  userName: string;
  userColor: string;
  userAvatar?: string;
  rawText: string;
  type: string;
  digits: number[];
  amountPerDigit: number;
  totalAmount: number;
  timestamp: number;
  previousTotals?: Record<string, number>;
  lineDetails?: unknown[];
}

interface SessionDoc {
  token: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

interface AppStateDoc {
  key: string;
  value: unknown;
  updatedAt: number;
}

const ClientSchema = new Schema<ClientDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    days: {
      mon: { type: Number, default: null },
      tue: { type: Number, default: null },
      wed: { type: Number, default: null },
      thu: { type: Number, default: null },
      fri: { type: Number, default: null },
      sat: { type: Number, default: null },
    },
    createdAt: { type: Number, required: true },
    updatedAt: { type: Number, required: true },
  },
  { versionKey: false }
);

const RecordSchema = new Schema<RecordDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    resultDigit: { type: Number, required: true },
    grandTotal: { type: Number, required: true },
    digitTotals: { type: Schema.Types.Mixed, required: true },
    profit: { type: Number, required: true },
    lose: { type: Number, required: true },
    netPnL: { type: Number, required: true },
    dateFormatted: { type: String, required: true },
    timeFormatted: { type: String },
    dateISO: { type: String, required: true },
    timestamp: { type: Number, required: true },
  },
  { versionKey: false }
);

const ChatMessageSchema = new Schema<ChatMessageDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    userColor: { type: String, required: true },
    userAvatar: { type: String },
    rawText: { type: String, required: true },
    type: { type: String, required: true },
    digits: { type: [Number], default: [] },
    amountPerDigit: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    timestamp: { type: Number, required: true },
    previousTotals: { type: Schema.Types.Mixed },
    lineDetails: { type: Schema.Types.Mixed },
  },
  { versionKey: false }
);

const SessionSchema = new Schema<SessionDoc>(
  {
    token: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true },
    createdAt: { type: Number, required: true },
    expiresAt: { type: Number, required: true },
  },
  { versionKey: false }
);

const AppStateSchema = new Schema<AppStateDoc>(
  {
    key: { type: String, required: true, unique: true, index: true },
    value: { type: Schema.Types.Mixed, required: true },
    updatedAt: { type: Number, required: true },
  },
  { versionKey: false }
);

function getOrCreateModel<T>(name: string, schema: Schema<T>, collectionName: string): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema, collectionName);
}

const syncQueues = new Map<string, Promise<void>>();

function stripMongoFields<T extends Record<string, unknown>>(doc: T): Omit<T, '_id' | '__v'> {
  const { _id, __v, ...rest } = doc;
  return rest;
}

async function syncArrayCollection<T extends object>(
  model: Model<T>,
  keyField: keyof T & string,
  items: T[]
): Promise<void> {
  const validItems = Array.isArray(items)
    ? items.filter((item) => {
        if (!item) return false;
        const keyVal = (item as Record<string, unknown>)[keyField];
        return typeof keyVal === 'string' && keyVal.length > 0;
      })
    : [];

  if (validItems.length === 0) {
    await model.deleteMany({});
    return;
  }

  const keys = validItems.map((item) => String((item as Record<string, unknown>)[keyField]));
  const ops = validItems.map((item) => ({
    replaceOne: {
      filter: { [keyField]: (item as Record<string, unknown>)[keyField] },
      replacement: item,
      upsert: true,
    },
  }));

  await model.bulkWrite(ops as Parameters<Model<T>['bulkWrite']>[0], { ordered: false });
  await model.deleteMany({ [keyField]: { $nin: keys } } as Record<string, unknown>);
}

async function performMongoSync(filePath: string, data: unknown): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;

  try {
    if (filePath === config.clientsFile) {
      const ClientModel = getOrCreateModel<ClientDoc>('Client', ClientSchema, 'clients');
      await syncArrayCollection(ClientModel, 'id', (Array.isArray(data) ? data : []) as ClientDoc[]);
      return;
    }

    if (filePath === config.recordsFile) {
      const RecordModel = getOrCreateModel<RecordDoc>('Record', RecordSchema, 'records');
      await syncArrayCollection(RecordModel, 'id', (Array.isArray(data) ? data : []) as RecordDoc[]);
      return;
    }

    if (filePath === config.chatFile) {
      const ChatModel = getOrCreateModel<ChatMessageDoc>('ChatMessage', ChatMessageSchema, 'chat_messages');
      await syncArrayCollection(
        ChatModel,
        'id',
        (Array.isArray(data) ? data : []) as ChatMessageDoc[]
      );
      return;
    }

    if (filePath === config.sessionsFile) {
      const SessionModel = getOrCreateModel<SessionDoc>('Session', SessionSchema, 'sessions');
      await syncArrayCollection(
        SessionModel,
        'token',
        (Array.isArray(data) ? data : []) as SessionDoc[]
      );
      return;
    }

    if (filePath === config.clientMetaFile || filePath === config.draftFile) {
      const stateKey = filePath === config.clientMetaFile ? 'client_meta' : 'draft';
      const AppStateModel = getOrCreateModel('AppState', AppStateSchema, 'app_states');
      await AppStateModel.updateOne(
        { key: stateKey },
        { $set: { key: stateKey, value: data, updatedAt: Date.now() } },
        { upsert: true }
      );
    }
  } catch (err) {
    console.error(`[MongoDB Sync] Error syncing ${filePath}:`, err);
  }
}

export function enqueueMongoSync(filePath: string, data: unknown): void {
  if (mongoose.connection.readyState !== 1) return;

  const previous = syncQueues.get(filePath) || Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(() => performMongoSync(filePath, data));

  syncQueues.set(filePath, next);
}

export async function flushMongoQueues(): Promise<void> {
  await Promise.allSettled(Array.from(syncQueues.values()));
}

/**
 * Hydrate local JSON cache files from MongoDB Atlas on server boot so any data saved
 * before a code update or live domain redeployment appears immediately.
 * If a MongoDB collection is still empty on first migration while local /data JSON has data,
 * seed it into MongoDB automatically so nothing is lost.
 */
export async function hydrateCollectionsFromMongo(
  readLocal: <T>(filePath: string, fallback: T) => T,
  writeLocalOnly: (filePath: string, data: unknown) => void
): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;

  try {
    const ClientModel = getOrCreateModel<ClientDoc>('Client', ClientSchema, 'clients');
    const RecordModel = getOrCreateModel<RecordDoc>('Record', RecordSchema, 'records');
    const ChatModel = getOrCreateModel<ChatMessageDoc>('ChatMessage', ChatMessageSchema, 'chat_messages');
    const SessionModel = getOrCreateModel<SessionDoc>('Session', SessionSchema, 'sessions');
    const AppStateModel = getOrCreateModel<AppStateDoc>('AppState', AppStateSchema, 'app_states');

    const [clients, records, messages, sessions, clientMetaDoc, draftDoc] = await Promise.all([
      ClientModel.find({}).sort({ createdAt: 1 }).lean(),
      RecordModel.find({}).sort({ timestamp: -1 }).lean(),
      ChatModel.find({}).sort({ timestamp: 1 }).lean(),
      SessionModel.find({ expiresAt: { $gt: Date.now() } }).lean(),
      AppStateModel.findOne({ key: 'client_meta' }).lean(),
      AppStateModel.findOne({ key: 'draft' }).lean(),
    ]);

    if (clients.length > 0) {
      writeLocalOnly(
        config.clientsFile,
        clients.map((doc) => stripMongoFields(doc as unknown as Record<string, unknown>))
      );
    } else {
      const localClients = readLocal<ClientDoc[]>(config.clientsFile, []);
      if (Array.isArray(localClients) && localClients.length > 0) {
        await syncArrayCollection(ClientModel, 'id', localClients);
      }
    }

    if (records.length > 0) {
      writeLocalOnly(
        config.recordsFile,
        records.map((doc) => stripMongoFields(doc as unknown as Record<string, unknown>))
      );
    } else {
      const localRecords = readLocal<RecordDoc[]>(config.recordsFile, []);
      if (Array.isArray(localRecords) && localRecords.length > 0) {
        await syncArrayCollection(RecordModel, 'id', localRecords);
      }
    }

    if (messages.length > 0) {
      writeLocalOnly(
        config.chatFile,
        messages.map((doc) => stripMongoFields(doc as unknown as Record<string, unknown>))
      );
    } else {
      const localMessages = readLocal<ChatMessageDoc[]>(config.chatFile, []);
      if (Array.isArray(localMessages) && localMessages.length > 0) {
        await syncArrayCollection(ChatModel, 'id', localMessages);
      }
    }

    if (sessions.length > 0) {
      writeLocalOnly(
        config.sessionsFile,
        sessions.map((doc) => stripMongoFields(doc as unknown as Record<string, unknown>))
      );
    } else {
      const localSessions = readLocal<SessionDoc[]>(config.sessionsFile, []).filter(
        (s) => s && typeof s.expiresAt === 'number' && s.expiresAt > Date.now()
      );
      if (localSessions.length > 0) {
        await syncArrayCollection(SessionModel, 'token', localSessions);
      }
    }

    if (clientMetaDoc && clientMetaDoc.value && typeof clientMetaDoc.value === 'object') {
      writeLocalOnly(config.clientMetaFile, clientMetaDoc.value);
    } else {
      const localMeta = readLocal<{ lockedDays?: unknown[] } | null>(config.clientMetaFile, null);
      if (localMeta && Array.isArray(localMeta.lockedDays) && localMeta.lockedDays.length > 0) {
        await AppStateModel.updateOne(
          { key: 'client_meta' },
          { $set: { key: 'client_meta', value: localMeta, updatedAt: Date.now() } },
          { upsert: true }
        );
      }
    }

    if (draftDoc && draftDoc.value && typeof draftDoc.value === 'object') {
      writeLocalOnly(config.draftFile, draftDoc.value);
    } else {
      const localDraft = readLocal<{ digits?: Array<{ total?: number }>; selectedResultDigit?: number | null } | null>(
        config.draftFile,
        null
      );
      const hasDraftActivity =
        localDraft &&
        ((Array.isArray(localDraft.digits) && localDraft.digits.some((d) => (d?.total || 0) > 0)) ||
          (localDraft.selectedResultDigit !== null && localDraft.selectedResultDigit !== undefined));
      if (hasDraftActivity) {
        await AppStateModel.updateOne(
          { key: 'draft' },
          { $set: { key: 'draft', value: localDraft, updatedAt: Date.now() } },
          { upsert: true }
        );
      }
    }

    console.log(
      `[MongoDB Atlas] Hydrated from DB -> clients: ${clients.length}, records: ${records.length}, messages: ${messages.length}, sessions: ${sessions.length}`
    );
  } catch (err) {
    console.error('[MongoDB Atlas] Startup hydration failed:', err);
  }
}
