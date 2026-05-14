// src/services/db.ts
import Database from '@tauri-apps/plugin-sql';

// We keep a single instance of the connection open
let dbInstance: Database | null = null;

export async function getDb() {
  if (!dbInstance) {
    dbInstance = await Database.load('sqlite:tracker.db');
  }
  return dbInstance;
}

export async function initializeDatabase() {
  const db = await getDb();

  // Create the Categories Table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS categories (
      name TEXT PRIMARY KEY,
      parent TEXT
    );
  `);

  // Create the Logs Table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      log_date TEXT NOT NULL,
      category TEXT NOT NULL,
      value_change REAL NOT NULL
    );
  `);

  await db.execute('CREATE TABLE IF NOT EXISTS daily_notes (date TEXT PRIMARY KEY, note TEXT)');
  await db.execute('CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT)');

  try { // Add sort_order to existing table
    await db.execute('ALTER TABLE categories ADD COLUMN sort_order INTEGER DEFAULT 0');
  } catch (e) {
    // Column already exists, safe to ignore
  }

  // Add color to existing table
  try {
    await db.execute('ALTER TABLE categories ADD COLUMN color TEXT DEFAULT "#5865F2"');
  } catch (e) {
    // Column already exists, safe to ignore
  }

  // Add decay columns to existing table
  try {
    await db.execute('ALTER TABLE categories ADD COLUMN decay_rate REAL DEFAULT 0');
    await db.execute('ALTER TABLE categories ADD COLUMN decay_floor REAL DEFAULT 0');
  } catch (e) {
    // Columns already exist
  }

  console.log("Database initialized successfully!");
}

// --- CATEGORY FUNCTIONS ---

export async function saveCategoryToDb(name: string, parent: string = '') {
  const db = await getDb();
  const parentVal = parent === '' ? null : parent;
  
  await db.execute(
    'INSERT OR IGNORE INTO categories (name, parent) VALUES (?, ?)',
    [name, parentVal]
  );
}

export async function loadCategoriesFromDb(): Promise<Record<string, string[]>> {
  const db = await getDb();
  const rows = await db.select<{name: string, parent: string | null}[]>(
    'SELECT * FROM categories ORDER BY sort_order ASC, name ASC'
  );
  
  const categoryMap: Record<string, string[]> = {};
  
  // First pass: create all parent categories
  rows.forEach(row => {
    if (!row.parent) {
      categoryMap[row.name] = [];
    }
  });

  // Second pass: slot the subcategories into their parents
  rows.forEach(row => {
    if (row.parent && categoryMap[row.parent]) {
      categoryMap[row.parent].push(row.name);
    }
  });

  return categoryMap;
}

// --- LOGGING FUNCTIONS ---

export async function saveLogToDb(date: string, category: string, value: number) {
  const db = await getDb();
  await db.execute(
    'INSERT INTO logs (log_date, category, value_change) VALUES (?, ?, ?)',
    [date, category, value]
  );
}

export async function loadLogsFromDb(): Promise<{date: string, [key: string]: string | number}[]> {
  const db = await getDb();
  
  const rows = await db.select<{log_date: string, category: string, value_change: number}[]>(
    'SELECT * FROM logs ORDER BY log_date ASC'
  );

  // We need to squash these individual rows back into our Recharts format
  const dataMap: Record<string, any> = {};

  rows.forEach(row => {
    if (!dataMap[row.log_date]) {
      dataMap[row.log_date] = { date: row.log_date };
    }
    
    // If we already have a value for this category on this date, add to it
    const currentVal = dataMap[row.log_date][row.category] || 0;
    dataMap[row.log_date][row.category] = currentVal + row.value_change;
  });

  // Convert the map back to an array
  return Object.values(dataMap);
}

export async function saveCategoryOrder(categories: Record<string, string[]>) {
  const db = await getDb();
  let order = 0;

  for (const parent of Object.keys(categories)) {
    // Save Master Stat position
    await db.execute('UPDATE categories SET sort_order = ?, parent = NULL WHERE name = ?', [order++, parent]);

    for (const sub of categories[parent]) {
      // Save Subcategory position and its newly assigned parent
      await db.execute('UPDATE categories SET sort_order = ?, parent = ? WHERE name = ?', [order++, parent, sub]);
    }
  }
}

export async function renameCategoryInDb(oldName: string, newName: string) {
  const db = await getDb();
  // Rename the category itself
  await db.execute('UPDATE categories SET name = ? WHERE name = ?', [newName, oldName]);
  // Update any subcategories that pointed to the old name as their parent
  await db.execute('UPDATE categories SET parent = ? WHERE parent = ?', [newName, oldName]);
  // Update all historical logs to match the new name
  await db.execute('UPDATE logs SET category = ? WHERE category = ?', [newName, oldName]);
}

export async function deleteCategoryFromDb(name: string) {
  const db = await getDb();
  // Delete the category
  await db.execute('DELETE FROM categories WHERE name = ?', [name]);
  // Delete all subcategories under it
  await db.execute('DELETE FROM categories WHERE parent = ?', [name]);
  // Delete the logs for this category
  await db.execute('DELETE FROM logs WHERE category = ?', [name]);
}

export async function loadCategoryColorsFromDb(): Promise<Record<string, string>> {
  const db = await getDb();
  // We only need to load colors for the Main Categories
  const rows = await db.select<{name: string, color: string}[]>(
    "SELECT name, color FROM categories WHERE parent IS NULL OR parent = ''"
  );
  const colors: Record<string, string> = {};
  rows.forEach(r => { colors[r.name] = r.color || '#5865F2'; });
  return colors;
}

export async function updateCategoryColorInDb(name: string, color: string) {
  const db = await getDb();
  await db.execute('UPDATE categories SET color = ? WHERE name = ?', [color, name]);
}

export async function loadCategoryDecaySettingsFromDb(): Promise<Record<string, {rate: number, floor: number}>> {
  const db = await getDb();
  const rows = await db.select<{name: string, decay_rate: number, decay_floor: number}[]>('SELECT name, decay_rate, decay_floor FROM categories');
  const settings: Record<string, {rate: number, floor: number}> = {};
  rows.forEach(r => { 
    settings[r.name] = { rate: r.decay_rate || 0, floor: r.decay_floor || 0 }; 
  });
  return settings;
}

export async function updateCategoryDecaySettingsInDb(name: string, rate: number, floor: number) {
  const db = await getDb();
  await db.execute('UPDATE categories SET decay_rate = ?, decay_floor = ? WHERE name = ?', [rate, floor, name]);
}

// --- DAILY JOURNALING NOTES ---
export const saveDailyNote = async (date: string, note: string) => {
  const db = await getDb();
  await db.execute('INSERT OR REPLACE INTO daily_notes (date, note) VALUES ($1, $2)', [date, note]);
};

export const loadDailyNote = async (date: string): Promise<string> => {
  const db = await getDb();
  const result = await db.select<{note: string}[]>('SELECT note FROM daily_notes WHERE date = $1', [date]);
  return result.length > 0 ? result[0].note : '';
};

// --- PERMANENT NOTEPAD (GLOBAL) ---
export const savePermanentNote = async (note: string) => {
  const db = await getDb();
  await db.execute('INSERT OR REPLACE INTO app_settings (key, value) VALUES ($1, $2)', ['permanent_note', note]);
};

export const loadPermanentNote = async (): Promise<string> => {
  const db = await getDb();
  const result = await db.select<{value: string}[]>('SELECT value FROM app_settings WHERE key = $1', ['permanent_note']);
  return result.length > 0 ? result[0].value : ''; 
};