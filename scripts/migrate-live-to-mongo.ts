/**
 * One-time CLI Migration Tool: Pull live data from an existing running DigitLedger URL
 * and save it into MongoDB Atlas + local /data cache before deploying updates.
 *
 * Usage:
 *   npx tsx scripts/migrate-live-to-mongo.ts https://your-live-domain.com
 */
import dotenv from 'dotenv';
import { config } from '../server/config/env.js';
import { initMongoAtlas, writeJsonFile } from '../server/config/database.js';
import { flushMongoQueues } from '../server/config/mongoStore.js';

dotenv.config();

async function fetchJson(url: string, headers: Record<string, string> = {}) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.json();
}

async function main() {
  const rawUrl = process.argv[2];
  if (!rawUrl) {
    console.error('Usage: npx tsx scripts/migrate-live-to-mongo.ts <LIVE_SITE_URL>');
    process.exit(1);
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl.trim());
  } catch {
    console.error('Invalid URL provided.');
    process.exit(1);
  }

  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    console.error('Only http:// or https:// URLs are supported.');
    process.exit(1);
  }

  const baseUrl = parsedUrl.origin;

  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is missing in .env. Please set MONGODB_URI first.');
    process.exit(1);
  }

  const connected = await initMongoAtlas();
  if (!connected) {
    console.error('Failed to connect to MongoDB Atlas.');
    process.exit(1);
  }

  console.log(`[Migrate] Pulling existing data from ${baseUrl}...`);

  const authHeaders: Record<string, string> = { 'x-user-id': 'user-1' };

  try {
    const clientsRes = await fetchJson(`${baseUrl}/api/clients`, authHeaders);
    const liveClients = Array.isArray(clientsRes?.data) ? clientsRes.data : [];
    writeJsonFile(config.clientsFile, liveClients);
    console.log(`[Migrate] Clients pulled: ${liveClients.length}`);

    if (clientsRes?.meta && Array.isArray(clientsRes.meta.lockedDays)) {
      writeJsonFile(config.clientMetaFile, {
        lockedDays: clientsRes.meta.lockedDays,
        updatedAt: Date.now(),
      });
      console.log(`[Migrate] Locked days pulled: ${clientsRes.meta.lockedDays.join(', ') || 'none'}`);
    }
  } catch (err) {
    console.warn('[Migrate] Could not pull /api/clients (old site might not have Clients endpoint yet):', err);
  }

  try {
    const recordsRes = await fetchJson(`${baseUrl}/api/records`);
    const liveRecords = Array.isArray(recordsRes?.data) ? recordsRes.data : [];
    writeJsonFile(config.recordsFile, liveRecords);
    console.log(`[Migrate] Records pulled: ${liveRecords.length}`);
  } catch (err) {
    console.warn('[Migrate] Could not pull /api/records:', err);
  }

  try {
    const chatRes = await fetchJson(`${baseUrl}/api/chat/messages`);
    const liveChat = Array.isArray(chatRes?.data) ? chatRes.data : [];
    writeJsonFile(config.chatFile, liveChat);
    console.log(`[Migrate] Chat messages pulled: ${liveChat.length}`);
  } catch (err) {
    console.warn('[Migrate] Could not pull /api/chat/messages:', err);
  }

  try {
    const draftRes = await fetchJson(`${baseUrl}/api/draft`);
    if (draftRes?.data && Array.isArray(draftRes.data.digits)) {
      writeJsonFile(config.draftFile, draftRes.data);
      console.log('[Migrate] Active draft board pulled.');
    }
  } catch (err) {
    console.warn('[Migrate] Could not pull /api/draft:', err);
  }

  await flushMongoQueues();
  console.log('[Migrate] Completed! All live data is now saved in MongoDB Atlas.');
  process.exit(0);
}

main().catch((err) => {
  console.error('[Migrate] Fatal error:', err);
  process.exit(1);
});
