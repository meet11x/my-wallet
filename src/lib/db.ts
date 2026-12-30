import dns from "dns";
import { promises as fs } from "fs";
import path from "path";
import { MongoClient } from "mongodb";
import { normalizeEmail } from "@/lib/auth";
import {
  createInitialDays,
  DEFAULT_ROADMAP_YEAR,
  DEFAULT_TARGET_GOAL_INR,
} from "@/lib/challenge";
import type { RoadmapState } from "@/types/roadmap";

const DATA_DIR = path.join(process.cwd(), "data");
const STATES_DIR = path.join(DATA_DIR, "states");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const DB_NAME = process.env.MONGODB_DB || "my_roadmap";
const STATE_COLLECTION = "roadmap_state";
const USERS_COLLECTION = "users";

export interface UserRecord {
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}

type UserDoc = UserRecord & { _id: string };

type RoadmapDoc = {
  _id: string;
  data: RoadmapState;
  updatedAt: Date;
};

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function getMongoUri(): string | null {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL || "";
  return uri.startsWith("mongodb") ? uri : null;
}

async function resolveSrvViaDoH(srvUri: string): Promise<string> {
  const withoutProto = srvUri.slice("mongodb+srv://".length);
  const atIdx = withoutProto.indexOf("@");
  const authPart = atIdx !== -1 ? withoutProto.slice(0, atIdx + 1) : "";
  const rest = atIdx !== -1 ? withoutProto.slice(atIdx + 1) : withoutProto;

  const slashIdx = rest.indexOf("/");
  const qIdx = rest.indexOf("?");
  const hostEnd =
    slashIdx !== -1 ? slashIdx : qIdx !== -1 ? qIdx : rest.length;
  const host = rest.slice(0, hostEnd);
  const pathAndQuery = rest.slice(hostEnd);
  const [dbPath, rawQuery = ""] = pathAndQuery.split("?");

  const [srvRes, txtRes] = await Promise.all([
    fetch(`https://dns.google/resolve?name=_mongodb._tcp.${host}&type=SRV`).then(
      (r) => r.json() as Promise<{ Answer?: Array<{ data: string }> }>
    ),
    fetch(`https://dns.google/resolve?name=${host}&type=TXT`).then(
      (r) => r.json() as Promise<{ Answer?: Array<{ data: string }> }>
    ),
  ]);

  const hosts = (srvRes.Answer || [])
    .map((a) => {
      const parts = a.data.trim().split(/\s+/);
      const port = parts[2] || "27017";
      const target = (parts[3] || "").replace(/\.$/, "");
      return target ? `${target}:${port}` : null;
    })
    .filter(Boolean);

  if (hosts.length === 0) {
    throw new Error(`DoH SRV lookup returned no hosts for ${host}`);
  }

  const params = new URLSearchParams(rawQuery);
  for (const ans of txtRes.Answer || []) {
    const cleaned = ans.data.replace(/^"|"$/g, "").replace(/"\s*"/g, "");
    const txtParams = new URLSearchParams(cleaned);
    txtParams.forEach((v, k) => {
      if (!params.has(k)) params.set(k, v);
    });
  }
  if (!params.has("tls") && !params.has("ssl")) {
    params.set("tls", "true");
  }

  const dbSegment = dbPath || "/";
  const queryString = params.toString();
  return `mongodb://${authPart}${hosts.join(",")}${dbSegment}${queryString ? `?${queryString}` : ""}`;
}

async function connectMongo(uri: string): Promise<MongoClient> {
  if (uri.startsWith("mongodb+srv://")) {
    try {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
    } catch {
      // Ignore if restricted
    }
    try {
      return await new MongoClient(uri).connect();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes("querySrv") ||
        msg.includes("ECONNREFUSED") ||
        msg.includes("ETIMEOUT")
      ) {
        const directUri = await resolveSrvViaDoH(uri);
        return await new MongoClient(directUri).connect();
      }
      throw err;
    }
  }
  return await new MongoClient(uri).connect();
}

async function getMongoClient(): Promise<MongoClient | null> {
  const uri = getMongoUri();
  if (!uri) return null;

  if (!global._mongoClientPromise) {
    global._mongoClientPromise = connectMongo(uri).catch((err) => {
      global._mongoClientPromise = undefined;
      throw err;
    });
  }
  return global._mongoClientPromise;
}

export function createDefaultState(userEmail = ""): RoadmapState {
  return {
    year: DEFAULT_ROADMAP_YEAR,
    targetGoal: DEFAULT_TARGET_GOAL_INR,
    days: createInitialDays(),
    walletSavings: [],
    expenses: [],
    settings: {
      email: userEmail,
      reminderEnabled: true,
      sendOnMilestone: true,
      targetGoal: DEFAULT_TARGET_GOAL_INR,
      year: DEFAULT_ROADMAP_YEAR,
      lastReminderSentAt: null,
    },
    emailLogs: [],
  };
}

function getLocalStateFile(userEmail: string): string {
  const safe = Buffer.from(normalizeEmail(userEmail)).toString("base64url");
  return path.join(STATES_DIR, `${safe}.json`);
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const key = normalizeEmail(email);
  const client = await getMongoClient();
  if (client) {
    const col = client.db(DB_NAME).collection<UserDoc>(USERS_COLLECTION);
    const doc = await col.findOne({ _id: key });
    if (!doc) return null;
    return {
      email: doc.email,
      name: doc.name,
      passwordHash: doc.passwordHash,
      createdAt: doc.createdAt,
    };
  }

  try {
    const raw = await fs.readFile(USERS_FILE, "utf-8");
    const users = JSON.parse(raw) as Record<string, UserRecord>;
    return users[key] ?? null;
  } catch {
    return null;
  }
}

export async function createUser(user: UserRecord): Promise<void> {
  const key = normalizeEmail(user.email);
  const record: UserRecord = { ...user, email: key };

  const client = await getMongoClient();
  if (client) {
    const col = client.db(DB_NAME).collection<UserDoc>(USERS_COLLECTION);
    await col.insertOne({ _id: key, ...record });
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  let users: Record<string, UserRecord> = {};
  try {
    const raw = await fs.readFile(USERS_FILE, "utf-8");
    users = JSON.parse(raw) as Record<string, UserRecord>;
  } catch {
    users = {};
  }
  users[key] = record;
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

export async function readState(userEmail: string): Promise<RoadmapState> {
  const key = normalizeEmail(userEmail);
  const client = await getMongoClient();
  if (client) {
    const col = client.db(DB_NAME).collection<RoadmapDoc>(STATE_COLLECTION);
    const existing = await col.findOne({ _id: key });
    if (existing?.data) {
      if (!existing.data.settings.email) {
        existing.data.settings.email = key;
      }
      return existing.data;
    }
    const initial = createDefaultState(key);
    await col.updateOne(
      { _id: key },
      { $setOnInsert: { _id: key, data: initial, updatedAt: new Date() } },
      { upsert: true }
    );
    return initial;
  }

  const filePath = getLocalStateFile(key);
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw) as RoadmapState;
    if (!Array.isArray(parsed.days) || parsed.days.length !== 365) {
      parsed.days = createInitialDays();
    }
    if (!parsed.settings.email) {
      parsed.settings.email = key;
    }
    return parsed;
  } catch {
    const initial = createDefaultState(key);
    await writeState(key, initial);
    return initial;
  }
}

export async function writeState(
  userEmail: string,
  state: RoadmapState
): Promise<void> {
  const key = normalizeEmail(userEmail);
  const client = await getMongoClient();
  if (client) {
    const col = client.db(DB_NAME).collection<RoadmapDoc>(STATE_COLLECTION);
    await col.updateOne(
      { _id: key },
      { $set: { data: state, updatedAt: new Date() } },
      { upsert: true }
    );
    return;
  }

  await fs.mkdir(STATES_DIR, { recursive: true });
  await fs.writeFile(
    getLocalStateFile(key),
    JSON.stringify(state, null, 2),
    "utf-8"
  );
}

export async function mutateState(
  userEmail: string,
  updater: (current: RoadmapState) => RoadmapState | Promise<RoadmapState>
): Promise<RoadmapState> {
  const current = await readState(userEmail);
  const next = await updater(current);
  await writeState(userEmail, next);
  return next;
}

export async function listAllUserStates(): Promise<
  Array<{ userEmail: string; state: RoadmapState }>
> {
  const client = await getMongoClient();
  if (client) {
    const col = client.db(DB_NAME).collection<RoadmapDoc>(STATE_COLLECTION);
    const docs = await col.find({}).toArray();
    return docs
      .filter((d) => d._id !== "default" && d.data)
      .map((d) => ({ userEmail: d._id, state: d.data }));
  }

  try {
    const files = await fs.readdir(STATES_DIR);
    const results: Array<{ userEmail: string; state: RoadmapState }> = [];
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      const email = Buffer.from(file.replace(/\.json$/, ""), "base64url").toString(
        "utf-8"
      );
      const raw = await fs.readFile(path.join(STATES_DIR, file), "utf-8");
      results.push({ userEmail: email, state: JSON.parse(raw) as RoadmapState });
    }
    return results;
  } catch {
    return [];
  }
}

export function getStorageMode(): "mongodb" | "local-json" {
  return getMongoUri() ? "mongodb" : "local-json";
}
