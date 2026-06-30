import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.resolve(__dirname, '../financeguard.sqlite');

export interface Transaction {
  id: number;
  date: string;
  description: string;
  merchant?: string;
  category: string;
  amount: number;
  type: 'income' | 'expense';
  status: 'pending' | 'categorized';
  payment_method?: string;
  notes?: string;
}

export interface Budget {
  id: number;
  category: string;
  limit_amount: number;
  spent_amount: number;
}

export interface BudgetAlert {
  id: number;
  date: string;
  category: string;
  message: string;
  status: 'unread' | 'read';
  severity: 'info' | 'warning' | 'critical';
}

export interface AuditLog {
  id: number;
  timestamp: string;
  action: string;
  details: string;
  reasoning?: string;
}

export interface PendingAction {
  id: number;
  tool_name: string;
  args: string;
  status: 'pending' | 'approved' | 'rejected';
  reasoning?: string;
  created_at: string;
}

export interface CryptographicAuditLog {
  id: number;
  timestamp: string;
  session_id: string;
  agent_id: string;
  user_id: string;
  original_user_request: string;
  plan_hash: string;
  tool_name: string;
  parameters: string;
  authorization_status: 'AUTHORIZED' | 'BLOCKED' | 'APPROVED' | 'REJECTED' | 'EXECUTED' | 'FAILED';
  decision: string;
  approval_user: string;
  execution_time: number;
  cryptographic_verification_result: string;
}

// Ensure database file directory exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database at', DB_PATH);
  }
});

// Helper wrapper to run sqlite queries as promises
export const dbQuery = {
  run(sql: string, params: any[] = []): Promise<{ id: number }> {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ id: this.lastID });
      });
    });
  },
  
  all<T>(sql: string, params: any[] = []): Promise<T[]> {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows as T[]);
      });
    });
  },
  
  get<T>(sql: string, params: any[] = []): Promise<T | undefined> {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row as T | undefined);
      });
    });
  }
};

export async function initDb() {
  // Create tables
  await dbQuery.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      description TEXT NOT NULL,
      merchant TEXT,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT CHECK(type IN ('income', 'expense')) NOT NULL,
      status TEXT CHECK(status IN ('pending', 'categorized')) NOT NULL,
      payment_method TEXT,
      notes TEXT
    )
  `);

  // Migration: Add columns if table already exists without them
  try {
    await dbQuery.run('ALTER TABLE transactions ADD COLUMN merchant TEXT');
  } catch (e) {}
  try {
    await dbQuery.run('ALTER TABLE transactions ADD COLUMN payment_method TEXT');
  } catch (e) {}
  try {
    await dbQuery.run('ALTER TABLE transactions ADD COLUMN notes TEXT');
  } catch (e) {}

  await dbQuery.run(`
    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT UNIQUE NOT NULL,
      limit_amount REAL NOT NULL,
      spent_amount REAL DEFAULT 0
    )
  `);

  await dbQuery.run(`
    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      category TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT CHECK(status IN ('unread', 'read')) DEFAULT 'unread',
      severity TEXT CHECK(severity IN ('info', 'warning', 'critical')) DEFAULT 'info'
    )
  `);

  await dbQuery.run(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT NOT NULL,
      reasoning TEXT
    )
  `);

  await dbQuery.run(`
    CREATE TABLE IF NOT EXISTS pending_actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tool_name TEXT NOT NULL,
      args TEXT NOT NULL,
      status TEXT CHECK(status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
      reasoning TEXT,
      created_at TEXT NOT NULL,
      agent_id TEXT,
      session_id TEXT,
      risk_level TEXT
    )
  `);

  // Migration: Add agent_id, session_id, risk_level to pending_actions if not present
  try {
    await dbQuery.run('ALTER TABLE pending_actions ADD COLUMN agent_id TEXT');
  } catch (e) {}
  try {
    await dbQuery.run('ALTER TABLE pending_actions ADD COLUMN session_id TEXT');
  } catch (e) {}
  try {
    await dbQuery.run('ALTER TABLE pending_actions ADD COLUMN risk_level TEXT');
  } catch (e) {}

  await dbQuery.run(`
    CREATE TABLE IF NOT EXISTS captured_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_request TEXT NOT NULL,
      planned_steps TEXT NOT NULL,
      allowed_tools TEXT NOT NULL,
      plan_hash TEXT NOT NULL,
      status TEXT DEFAULT 'authorized',
      agent_id TEXT,
      session_id TEXT,
      timestamp TEXT
    )
  `);

  try {
    await dbQuery.run('ALTER TABLE captured_plans ADD COLUMN step_progress TEXT');
  } catch (e) {}

  await dbQuery.run(`
    CREATE TABLE IF NOT EXISTS cryptographic_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      session_id TEXT,
      agent_id TEXT,
      user_id TEXT,
      original_user_request TEXT,
      plan_hash TEXT,
      tool_name TEXT NOT NULL,
      parameters TEXT,
      authorization_status TEXT NOT NULL,
      decision TEXT,
      approval_user TEXT,
      execution_time REAL,
      cryptographic_verification_result TEXT
    )
  `);

  // Seed Data if transactions table is empty
  const countRes = await dbQuery.get<{ count: number }>('SELECT COUNT(*) as count FROM transactions');
  if (countRes && countRes.count === 0) {
    console.log('Seeding initial data...');
    
    // Seed Budgets
    const initialBudgets = [
      { category: 'Groceries', limit_amount: 500 },
      { category: 'Dining Out', limit_amount: 300 },
      { category: 'Entertainment', limit_amount: 200 },
      { category: 'Transport', limit_amount: 150 },
      { category: 'Utilities', limit_amount: 250 },
      { category: 'Shopping', limit_amount: 400 },
      { category: 'Miscellaneous', limit_amount: 100 }
    ];

    for (const b of initialBudgets) {
      await dbQuery.run(
        'INSERT INTO budgets (category, limit_amount, spent_amount) VALUES (?, ?, 0)',
        [b.category, b.limit_amount]
      );
    }

    // Seed Transactions
    const seedTransactions = [
      // Income
      { date: '2026-06-01', description: 'TechCorp Salary Payment', category: 'Salary', amount: 5000.00, type: 'income', status: 'categorized' },
      { date: '2026-06-15', description: 'Freelance Design Project', category: 'Freelance', amount: 750.00, type: 'income', status: 'categorized' },
      
      // Categorized Expenses
      { date: '2026-06-02', description: 'Safeway Groceries', category: 'Groceries', amount: 124.50, type: 'expense', status: 'categorized' },
      { date: '2026-06-03', description: 'Metropolitan Utilities', category: 'Utilities', amount: 185.00, type: 'expense', status: 'categorized' },
      { date: '2026-06-05', description: 'Chevron Fuel Station', category: 'Transport', amount: 45.00, type: 'expense', status: 'categorized' },
      { date: '2026-06-07', description: 'Netflix Subscription', category: 'Entertainment', amount: 19.99, type: 'expense', status: 'categorized' },
      { date: '2026-06-08', description: 'Amazon.com - Books & Gadget', category: 'Shopping', amount: 189.50, type: 'expense', status: 'categorized' },
      { date: '2026-06-10', description: 'Uber Trip', category: 'Transport', amount: 24.50, type: 'expense', status: 'categorized' },
      { date: '2026-06-12', description: 'Whole Foods Market', category: 'Groceries', amount: 98.20, type: 'expense', status: 'categorized' },
      { date: '2026-06-14', description: 'Olive Garden Dinner', category: 'Dining Out', amount: 85.40, type: 'expense', status: 'categorized' },
      { date: '2026-06-18', description: 'Target Store Shopping', category: 'Shopping', amount: 112.00, type: 'expense', status: 'categorized' },
      
      // Uncategorized / Pending Transactions (need AI categorization)
      { date: '2026-06-20', description: 'Steam Games Purchase', category: 'Uncategorized', amount: 59.99, type: 'expense', status: 'pending' },
      { date: '2026-06-22', description: 'Starbucks Coffee', category: 'Uncategorized', amount: 8.75, type: 'expense', status: 'pending' },
      { date: '2026-06-23', description: 'Trident Seafood Bar', category: 'Uncategorized', amount: 120.00, type: 'expense', status: 'pending' },
      { date: '2026-06-24', description: 'Spotify Premium Monthly', category: 'Uncategorized', amount: 14.99, type: 'expense', status: 'pending' },
      { date: '2026-06-25', description: 'Shell Petrol station', category: 'Uncategorized', amount: 50.00, type: 'expense', status: 'pending' },
      { date: '2026-06-26', description: 'Kroger Supermarket', category: 'Uncategorized', amount: 145.30, type: 'expense', status: 'pending' },
      { date: '2026-06-27', description: 'Apple.com/bill Subscription', category: 'Uncategorized', amount: 9.99, type: 'expense', status: 'pending' },
      
      // Unusual transactions (to trigger security alerts)
      { date: '2026-06-28', description: 'Luxury Watch Boutique', category: 'Uncategorized', amount: 1200.00, type: 'expense', status: 'pending' }
    ];

    for (const t of seedTransactions) {
      await dbQuery.run(
        'INSERT INTO transactions (date, description, category, amount, type, status) VALUES (?, ?, ?, ?, ?, ?)',
        [t.date, t.description, t.category, t.amount, t.type, t.status]
      );
    }

    // Update budget spent amounts based on current categorized transactions
    await updateBudgetSpentAmounts();

    // Seed initial alerts
    await dbQuery.run(
      'INSERT INTO alerts (date, category, message, status, severity) VALUES (?, ?, ?, ?, ?)',
      ['2026-06-28', 'Shopping', 'High-value transaction detected: $1,200.00 at Luxury Watch Boutique.', 'unread', 'critical']
    );

    // Seed initial audit log
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [new Date().toISOString(), 'SYSTEM_INITIALIZATION', 'Seeded initial transaction, budget, and alert data.', 'System startup and initialization.']
    );
  }

  // Seed pending actions if table is empty
  const pendingCount = await dbQuery.get<{ count: number }>('SELECT COUNT(*) as count FROM pending_actions');
  if (pendingCount && pendingCount.count === 0) {
    console.log('Seeding initial pending action...');
    await dbQuery.run(
      `INSERT INTO pending_actions (tool_name, args, status, reasoning, created_at, agent_id, session_id, risk_level)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'transfer_money',
        JSON.stringify({
          amount: 10000,
          currency: 'INR',
          from_account: 'Checking Account',
          to_account: 'Savings Account',
          destination: 'Savings Account',
          reasoning: 'Transfer ₹10,000 to Savings'
        }),
        'pending',
        'Outside Authorized Plan',
        new Date().toISOString(),
        'agent_financeguard',
        'session_financeguard_default',
        'high'
      ]
    );
  }
}

export async function updateBudgetSpentAmounts() {
  const categories = await dbQuery.all<{ category: string }>('SELECT DISTINCT category FROM budgets');
  for (const c of categories) {
    const sumRes = await dbQuery.get<{ total: number }>(
      "SELECT SUM(amount) as total FROM transactions WHERE category = ? AND type = 'expense'",
      [c.category]
    );
    const totalSpent = sumRes?.total || 0;
    await dbQuery.run(
      'UPDATE budgets SET spent_amount = ? WHERE category = ?',
      [totalSpent, c.category]
    );
  }
}
