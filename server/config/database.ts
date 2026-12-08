/**
 * Database & File Persistence Service
 * Ensures atomic, crash-safe reads and writes to local JSON storage.
 */
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { enqueueMongoSync, hydrateCollectionsFromMongo } from './mongoStore.js';

function ensureDirectoryExists(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Safely read JSON from file. If missing or corrupted, returns fallback value.
 */
export function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    ensureDirectoryExists(path.dirname(filePath));
    if (!fs.existsSync(filePath)) {
      writeJsonFile(filePath, fallback, { skipMongoSync: true });
      return fallback;
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch (error) {
    console.error(`[DB] Error reading ${filePath}:`, error);
    return fallback;
  }
}

/**
 * Atomically write JSON data to file using temp file rename to prevent partial writes,
 * and mirror updates to MongoDB Atlas when connected.
 */
export function writeJsonFile<T>(
  filePath: string,
  data: T,
  options: { skipMongoSync?: boolean } = {}
): void {
  try {
    ensureDirectoryExists(path.dirname(filePath));
    const tempFile = `${filePath}.${Date.now()}.${Math.random().toString(36).substring(2, 8)}.tmp`;
    const payload = JSON.stringify(data, null, 2);
    fs.writeFileSync(tempFile, payload, 'utf-8');
    fs.renameSync(tempFile, filePath);

    if (!options.skipMongoSync && isMongoConnected) {
      enqueueMongoSync(filePath, data);
    }
  } catch (error) {
    console.error(`[DB] Error atomically writing ${filePath}:`, error);
    throw error;
  }
}

/**
 * Safely mask MongoDB credentials in connection URI
 */
export function maskMongoUri(uri?: string): string {
  if (!uri) return '';
  return uri.replace(/(mongodb(?:\+srv)?:\/\/[^:]+:)[^@]+(@.+)/i, '$1*****$2');
}

let isMongoConnected = false;

/**
 * Initialize connection to MongoDB Atlas if MONGODB_URI is provided and hydrate persisted collections.
 */
export async function initMongoAtlas(): Promise<boolean> {
  const rawUri = process.env.MONGODB_URI;
  if (!rawUri) {
    return false;
  }

  try {
    let uri = rawUri.trim();
    if (uri.endsWith('/')) {
      uri = `${uri}digitledger`;
    }

    mongoose.set('strictQuery', true);
    console.log('[MongoDB Atlas] Connecting to cluster...');

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });

    isMongoConnected = true;
    console.log(`[MongoDB Atlas] Successfully connected to database: ${conn.connection.name} at ${conn.connection.host}`);

    await hydrateCollectionsFromMongo(
      (filePath, fallback) => readJsonFile(filePath, fallback),
      (filePath, data) => {
        writeJsonFile(filePath, data, { skipMongoSync: true });
      }
    );

    return true;
  } catch (err: any) {
    isMongoConnected = false;
    const masked = maskMongoUri(rawUri);
    console.error(`[MongoDB Atlas] Connection attempt failed (${masked}):`, err?.message || err);
    return false;
  }
}

export function isAtlasConnected(): boolean {
  return isMongoConnected;
}

