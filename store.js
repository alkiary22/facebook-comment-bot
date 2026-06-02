import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';

const API_VERSION = 'v19.0';
const BASE_URL = `https://graph.facebook.com/${API_VERSION}`;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, '..', 'data', 'replied.json');

// ────────────────────────────────────────────────────────────
// Storage — track which comment IDs we've already replied to
// Persists to disk so it survives Render restarts (when the disk is persistent).
// For a free Render instance the disk is ephemeral — read the README for upgrade options.
// ────────────────────────────────────────────────────────────
let repliedSet = new Set();

function loadStore() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const arr = JSON.parse(raw);
      repliedSet = new Set(Array.isArray(arr) ? arr : []);
      console.log(`📦 Loaded ${repliedSet.size} replied comment IDs from disk`);
    }
  } catch (err) {
    console.warn('⚠️  Could not load replied store:', err.message);
    repliedSet = new Set();
  }
}

function persistStore() {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify([...repliedSet], null, 2));
  } catch (err) {
    console.warn('⚠️  Could not persist replied store:', err.message);
  }
}

loadStore();

export async function hasReplied(commentId) {
  return repliedSet.has(commentId);
}

export async function markReplied(commentId) {
  repliedSet.add(commentId);
  persistStore();
}

// ────────────────────────────────────────────────────────────
// Facebook Graph API — post a reply to a comment
// POST /{comment-id}/comments  with { message, access_token }
// ────────────────────────────────────────────────────────────
export async function postReply(commentId, message) {
  if (!config.pageAccessToken) {
    console.error('❌ PAGE_ACCESS_TOKEN is not set, cannot post reply');
    return false;
  }

  const url = `${BASE_URL}/${commentId}/comments`;
  try {
    const { data } = await axios.post(
      url,
      { message, access_token: config.pageAccessToken },
      { timeout: 10_000 }
    );
    return data?.id ? true : false;
  } catch (err) {
    console.error(
      `❌ Failed to post reply to ${commentId}:`,
      err.response?.data || err.message
    );
    return false;
  }
}
