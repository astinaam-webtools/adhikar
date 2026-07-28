import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { Law, EmergencyContact, IncidentLog, FAQ } from '../types';
import { SEED_LAWS, SEED_CONTACTS } from './seedData';
import { SEED_FAQ } from './seedFAQ';
import { deleteDurableMedia } from '../utils/file';

const DB_NAME = 'adhikar.db';

let db: SQLite.SQLiteDatabase | null = null;
let memoryLaws: Law[] = [];
let memoryContacts: EmergencyContact[] = [];
let memoryLogs: IncidentLog[] = [];
let memoryFAQ: FAQ[] = [];

export function getDatabase(): SQLite.SQLiteDatabase | null {
  if (Platform.OS === 'web') {
    return null;
  }
  if (!db) {
    db = SQLite.openDatabaseSync(DB_NAME);
  }
  return db;
}

export async function initDatabase(): Promise<void> {
  if (Platform.OS === 'web') {
    console.log('[DB] Web environment detected. Initializing in-memory state with Bengali seed data...');
    memoryLaws = SEED_LAWS.map((l, index) => ({
      ...l,
      id: `seed-law-${index + 1}`,
      category: l.category || 'general',
    }));
    memoryContacts = SEED_CONTACTS.map((c, index) => ({
      ...c,
      id: `seed-contact-${index + 1}`,
    }));
    memoryLogs = [
      {
        id: 'seed-log-1',
        timestamp: new Date().toISOString(),
        note: 'ধানমণ্ডি ২৭ নম্বর মোড়ে রুটিন চেকপোস্টের সময় ব্যাজ নম্বর ও পরোয়ানা দেখতে চাওয়ায় অফিসার সহযোগিতা করেন।',
        location_lat: 23.7461,
        location_lng: 90.3742,
        badge_number: 'BP-4892',
        officer_name: 'সাব-ইনস্পেক্টর রফিকুল',
        location_name: 'ধানমণ্ডি, ঢাকা',
      },
    ];
    memoryFAQ = SEED_FAQ.map((f, index) => ({
      ...f,
      id: `seed-faq-${index + 1}`,
      related_sections: Array.isArray(f.related_sections)
        ? f.related_sections.join(', ')
        : f.related_sections,
    }));
    return;
  }

  const database = getDatabase();
  if (!database) return;

  // Create SQLite tables using execAsync
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    
    CREATE TABLE IF NOT EXISTS laws (
      id TEXT PRIMARY KEY NOT NULL,
      act_name TEXT NOT NULL,
      section TEXT NOT NULL,
      title_bn TEXT NOT NULL,
      content_bn TEXT NOT NULL,
      keywords TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      rights_takeaways TEXT
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      is_primary INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS logs (
      id TEXT PRIMARY KEY NOT NULL,
      timestamp TEXT NOT NULL,
      note TEXT NOT NULL,
      location_lat REAL,
      location_lng REAL,
      badge_number TEXT,
      officer_name TEXT,
      location_name TEXT,
      image_uri TEXT,
      audio_uri TEXT
    );

    CREATE TABLE IF NOT EXISTS faq (
      id TEXT PRIMARY KEY NOT NULL,
      question_bn TEXT NOT NULL,
      answer_bn TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      related_sections TEXT DEFAULT ''
    );
  `);

  // Safe Migration: Ensure image_uri and audio_uri columns exist for existing DB installs
  try {
    const tableInfo = await database.getAllAsync<{ name: string }>('PRAGMA table_info(logs)');
    const columnNames = tableInfo.map((c) => c.name);

    if (!columnNames.includes('image_uri')) {
      await database.execAsync('ALTER TABLE logs ADD COLUMN image_uri TEXT;');
    }
    if (!columnNames.includes('audio_uri')) {
      await database.execAsync('ALTER TABLE logs ADD COLUMN audio_uri TEXT;');
    }
  } catch (migErr) {
    console.log('[DB] Migration check warning:', migErr);
  }

  // Safe Migration: rights_takeaways on laws (JSON array string)
  try {
    const lawCols = await database.getAllAsync<{ name: string }>('PRAGMA table_info(laws)');
    const lawColNames = lawCols.map((c) => c.name);
    if (!lawColNames.includes('rights_takeaways')) {
      await database.execAsync('ALTER TABLE laws ADD COLUMN rights_takeaways TEXT;');
    }
  } catch (migErr) {
    console.log('[DB] Laws migration check warning:', migErr);
  }

  // Seed Laws if table is empty
  const lawCountResult = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM laws'
  );
  
  if (!lawCountResult || lawCountResult.count === 0) {
    console.log('[DB] Seeding Bangladeshi legal corpus...');
    for (const law of SEED_LAWS) {
      const uuid = Crypto.randomUUID();
      const takeawaysJson =
        Array.isArray(law.rights_takeaways) && law.rights_takeaways.length > 0
          ? JSON.stringify(law.rights_takeaways)
          : null;
      await database.runAsync(
        `INSERT INTO laws (id, act_name, section, title_bn, content_bn, keywords, category, rights_takeaways) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          uuid,
          law.act_name,
          law.section,
          law.title_bn,
          law.content_bn,
          law.keywords,
          law.category || 'general',
          takeawaysJson,
        ]
      );
    }
  } else {
    // Backfill takeaways for existing installs that predate the column
    for (const law of SEED_LAWS) {
      if (!Array.isArray(law.rights_takeaways) || law.rights_takeaways.length === 0) continue;
      await database.runAsync(
        `UPDATE laws SET rights_takeaways = ?
         WHERE section = ? AND act_name = ?
           AND (rights_takeaways IS NULL OR rights_takeaways = '')`,
        [JSON.stringify(law.rights_takeaways), law.section, law.act_name]
      );
    }
  }

  // Seed Default Emergency Contacts if empty
  const contactCountResult = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM contacts'
  );

  if (!contactCountResult || contactCountResult.count === 0) {
    console.log('[DB] Seeding default Bangladeshi emergency contacts...');
    for (const contact of SEED_CONTACTS) {
      const uuid = Crypto.randomUUID();
      await database.runAsync(
        `INSERT INTO contacts (id, name, phone, is_primary) VALUES (?, ?, ?, ?)`,
        [uuid, contact.name, contact.phone, contact.is_primary ? 1 : 0]
      );
    }
  }

  // Seed FAQ if table is empty
  const faqCountResult = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM faq'
  );

  if (!faqCountResult || faqCountResult.count === 0) {
    console.log('[DB] Seeding Bengali FAQ knowledge base...');
    for (const faq of SEED_FAQ) {
      const uuid = Crypto.randomUUID();
      const sections = Array.isArray(faq.related_sections)
        ? faq.related_sections.join(', ')
        : faq.related_sections;
      await database.runAsync(
        `INSERT INTO faq (id, question_bn, answer_bn, category, related_sections) VALUES (?, ?, ?, ?, ?)`,
        [uuid, faq.question_bn, faq.answer_bn, faq.category, sections]
      );
    }
  }
}

// ------------------------------------
// LAWS DB HELPERS
// ------------------------------------
type LawRow = Omit<Law, 'rights_takeaways'> & { rights_takeaways?: string | string[] | null };

function mapLawRow(row: LawRow): Law {
  let takeaways: string[] | undefined;
  const raw = row.rights_takeaways;
  if (Array.isArray(raw)) {
    takeaways = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        takeaways = parsed.filter((item): item is string => typeof item === 'string');
      }
    } catch {
      takeaways = undefined;
    }
  }
  return {
    id: row.id,
    act_name: row.act_name,
    section: row.section,
    title_bn: row.title_bn,
    content_bn: row.content_bn,
    keywords: row.keywords,
    category: row.category,
    rights_takeaways: takeaways,
  };
}

export async function getAllLaws(): Promise<Law[]> {
  if (Platform.OS === 'web') {
    return memoryLaws;
  }
  const database = getDatabase();
  if (!database) return memoryLaws;
  const rows = await database.getAllAsync<LawRow>('SELECT * FROM laws ORDER BY section ASC');
  return rows.map(mapLawRow);
}

function mapBanglaDigitsLocal(text: string): string {
  const map: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  return text.replace(/[০-৯]/g, (d) => map[d] ?? d);
}

function toBanglaDigitsLocal(text: string): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return text.replace(/[0-9]/g, (d) => map[Number(d)] ?? d);
}

function splitLettersAndDigitsLocal(text: string): string {
  return text
    .replace(/([\p{L}\p{M}])(\d)/gu, '$1 $2')
    .replace(/(\d)([\p{L}\p{M}])/gu, '$1 $2');
}

export async function searchLaws(query: string): Promise<Law[]> {
  const trimmed = query.trim().toLowerCase();
  const ascii = splitLettersAndDigitsLocal(mapBanglaDigitsLocal(trimmed));
  const bangla = toBanglaDigitsLocal(ascii);

  if (Platform.OS === 'web') {
    if (!trimmed) return memoryLaws;
    return memoryLaws.filter((l) => {
      const hay = splitLettersAndDigitsLocal(
        mapBanglaDigitsLocal(
          `${l.title_bn} ${l.content_bn} ${l.act_name} ${l.section} ${l.keywords}`.toLowerCase()
        )
      );
      return hay.includes(ascii) || hay.includes(trimmed);
    });
  }

  const database = getDatabase();
  if (!database) return memoryLaws;
  if (!trimmed) return getAllLaws();

  const patterns = Array.from(
    new Set([`%${trimmed}%`, `%${ascii}%`, `%${bangla}%`])
  );
  const primary = `%${ascii}%`;
  const likeClause = patterns
    .map(
      () =>
        `(LOWER(title_bn) LIKE ? OR LOWER(content_bn) LIKE ? OR LOWER(act_name) LIKE ? OR LOWER(section) LIKE ? OR LOWER(keywords) LIKE ?)`
    )
    .join(' OR ');
  const params: string[] = [];
  for (const p of patterns) {
    params.push(p, p, p, p, p);
  }
  params.push(primary, primary);

  const rows = await database.getAllAsync<LawRow>(
    `SELECT * FROM laws 
     WHERE ${likeClause}
     ORDER BY 
       CASE 
         WHEN LOWER(section) LIKE ? THEN 1 
         WHEN LOWER(title_bn) LIKE ? THEN 2 
         ELSE 3 
       END`,
    params
  );
  return rows.map(mapLawRow);
}

// ------------------------------------
// CONTACTS DB HELPERS
// ------------------------------------
export async function getContacts(): Promise<EmergencyContact[]> {
  if (Platform.OS === 'web') {
    return memoryContacts;
  }
  const database = getDatabase();
  if (!database) return memoryContacts;
  const rows = await database.getAllAsync<{ id: string; name: string; phone: string; is_primary: number }>(
    'SELECT * FROM contacts ORDER BY is_primary DESC, name ASC'
  );
  return rows.map((r) => ({ ...r, is_primary: Boolean(r.is_primary) }));
}

export async function addContact(name: string, phone: string, is_primary = false): Promise<EmergencyContact> {
  const uuid = Crypto.randomUUID();
  const newContact: EmergencyContact = { id: uuid, name, phone, is_primary };

  if (Platform.OS === 'web') {
    if (is_primary) {
      memoryContacts = memoryContacts.map((c) => ({ ...c, is_primary: false }));
    }
    memoryContacts.push(newContact);
    return newContact;
  }

  const database = getDatabase();
  if (!database) return newContact;

  if (is_primary) {
    await database.runAsync('UPDATE contacts SET is_primary = 0');
  }

  await database.runAsync(
    'INSERT INTO contacts (id, name, phone, is_primary) VALUES (?, ?, ?, ?)',
    [uuid, name, phone, is_primary ? 1 : 0]
  );

  return newContact;
}

export async function deleteContact(id: string): Promise<void> {
  if (Platform.OS === 'web') {
    memoryContacts = memoryContacts.filter((c) => c.id !== id);
    return;
  }
  const database = getDatabase();
  if (database) {
    await database.runAsync('DELETE FROM contacts WHERE id = ?', [id]);
  }
}

export async function setPrimaryContact(id: string): Promise<void> {
  if (Platform.OS === 'web') {
    memoryContacts = memoryContacts.map((c) => ({ ...c, is_primary: c.id === id }));
    return;
  }
  const database = getDatabase();
  if (database) {
    await database.runAsync('UPDATE contacts SET is_primary = 0');
    await database.runAsync('UPDATE contacts SET is_primary = 1 WHERE id = ?', [id]);
  }
}

// ------------------------------------
// INCIDENT LOGS DB HELPERS
// ------------------------------------
export async function getLogs(): Promise<IncidentLog[]> {
  if (Platform.OS === 'web') {
    return memoryLogs;
  }
  const database = getDatabase();
  if (!database) return memoryLogs;
  return await database.getAllAsync<IncidentLog>('SELECT * FROM logs ORDER BY timestamp DESC');
}

export async function addLog(
  note: string,
  location_lat: number | null = null,
  location_lng: number | null = null,
  badge_number: string | null = null,
  officer_name: string | null = null,
  location_name: string | null = null,
  image_uri: string | null = null,
  audio_uri: string | null = null
): Promise<IncidentLog> {
  const uuid = Crypto.randomUUID();
  const timestamp = new Date().toISOString();
  const newLog: IncidentLog = {
    id: uuid,
    timestamp,
    note,
    location_lat,
    location_lng,
    badge_number,
    officer_name,
    location_name,
    image_uri,
    audio_uri,
  };

  if (Platform.OS === 'web') {
    memoryLogs.unshift(newLog);
    return newLog;
  }

  const database = getDatabase();
  if (database) {
    await database.runAsync(
      `INSERT INTO logs (id, timestamp, note, location_lat, location_lng, badge_number, officer_name, location_name, image_uri, audio_uri) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [uuid, timestamp, note, location_lat, location_lng, badge_number, officer_name, location_name, image_uri, audio_uri]
    );
  }

  return newLog;
}

export async function deleteLog(id: string): Promise<void> {
  if (Platform.OS === 'web') {
    const target = memoryLogs.find((l) => l.id === id);
    if (target) {
      deleteDurableMedia(target.image_uri);
      deleteDurableMedia(target.audio_uri);
    }
    memoryLogs = memoryLogs.filter((l) => l.id !== id);
    return;
  }
  const database = getDatabase();
  if (database) {
    const target = await database.getFirstAsync<IncidentLog>(
      'SELECT image_uri, audio_uri FROM logs WHERE id = ?',
      [id]
    );
    if (target) {
      deleteDurableMedia(target.image_uri);
      deleteDurableMedia(target.audio_uri);
    }
    await database.runAsync('DELETE FROM logs WHERE id = ?', [id]);
  }
}

// ------------------------------------
// FAQ DB HELPERS
// ------------------------------------
export async function getAllFAQ(): Promise<FAQ[]> {
  if (Platform.OS === 'web') {
    return memoryFAQ;
  }
  const database = getDatabase();
  if (!database) return memoryFAQ;
  return await database.getAllAsync<FAQ>('SELECT * FROM faq');
}

export async function searchFAQ(query: string): Promise<FAQ[]> {
  const trimmed = query.trim().toLowerCase();

  if (Platform.OS === 'web') {
    if (!trimmed) return memoryFAQ;
    return memoryFAQ.filter(
      (f) =>
        f.question_bn.toLowerCase().includes(trimmed) ||
        f.answer_bn.toLowerCase().includes(trimmed)
    );
  }

  const database = getDatabase();
  if (!database) return memoryFAQ;
  if (!trimmed) return getAllFAQ();

  const searchPattern = `%${trimmed}%`;
  return await database.getAllAsync<FAQ>(
    `SELECT * FROM faq WHERE LOWER(question_bn) LIKE ? OR LOWER(answer_bn) LIKE ?`,
    [searchPattern, searchPattern]
  );
}
