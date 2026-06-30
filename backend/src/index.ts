import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb, dbQuery, updateBudgetSpentAmounts, Transaction, Budget, BudgetAlert, AuditLog } from './db';
import { ToolImplementations } from './mcpServer';
import { runFinanceAgent } from './agent';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Initialize database
initDb().then(() => {
  console.log('Database initialized successfully.');
}).catch((err) => {
  console.error('Failed to initialize database:', err);
});

// Helper for error responses
const handleError = (res: express.Response, error: any, message: string) => {
  console.error(message, error);
  res.status(500).json({ error: message, details: error.message });
};

// API Endpoints

// 1. Chat with Agent
app.post('/api/chat', async (req, res) => {
  const { message } = req.body;
  if (!message) {
     res.status(400).json({ error: 'Message is required' });
     return;
  }

  try {
    const result = await runFinanceAgent(message);
    res.json(result);
  } catch (error: any) {
    handleError(res, error, 'Error running AI agent');
  }
});

// 2. Transactions
app.get('/api/transactions', async (req, res) => {
  try {
    const transactions = await dbQuery.all<Transaction>('SELECT * FROM transactions ORDER BY date DESC');
    res.json(transactions);
  } catch (error) {
    handleError(res, error, 'Error fetching transactions');
  }
});

app.post('/api/transactions/categorize', async (req, res) => {
  const { updates, reasoning } = req.body; // updates: [{id, category}]
  if (!updates || !Array.isArray(updates)) {
     res.status(400).json({ error: 'updates array is required' });
     return;
  }

  try {
    const result = await ToolImplementations.categorize_transactions({ updates, reasoning });
    res.json(result);
  } catch (error) {
    handleError(res, error, 'Error categorizing transactions');
  }
});

app.post('/api/transactions', async (req, res) => {
  const { date, description, category, amount, type } = req.body;
  if (!date || !description || !category || amount === undefined || !type) {
     res.status(400).json({ error: 'Missing required transaction fields' });
     return;
  }

  try {
    const result = await dbQuery.run(
      'INSERT INTO transactions (date, description, category, amount, type, status) VALUES (?, ?, ?, ?, ?, ?)',
      [date, description, category, amount, type, category === 'Uncategorized' ? 'pending' : 'categorized']
    );
    
    await updateBudgetSpentAmounts();
    
    // Log audit
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [new Date().toISOString(), 'ADD_TRANSACTION', `Added transaction ID ${result.id}: ${description} (${amount})`, 'Manual transaction entry by user.']
    );

    res.json({ success: true, id: result.id });
  } catch (error) {
    handleError(res, error, 'Error creating transaction');
  }
});

// 3. Budgets
app.get('/api/budgets', async (req, res) => {
  try {
    await updateBudgetSpentAmounts();
    const budgets = await dbQuery.all<Budget>('SELECT * FROM budgets');
    res.json(budgets);
  } catch (error) {
    handleError(res, error, 'Error fetching budgets');
  }
});

app.post('/api/budgets/update', async (req, res) => {
  const { category, limit_amount } = req.body;
  if (!category || limit_amount === undefined) {
     res.status(400).json({ error: 'category and limit_amount are required' });
     return;
  }

  try {
    await dbQuery.run(
      'UPDATE budgets SET limit_amount = ? WHERE category = ?',
      [limit_amount, category]
    );

    // Log audit
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [new Date().toISOString(), 'UPDATE_BUDGET', `Updated ${category} budget limit to $${limit_amount}`, 'Manual budget configuration adjustment.']
    );

    res.json({ success: true });
  } catch (error) {
    handleError(res, error, 'Error updating budget');
  }
});

// 4. Reports
app.get('/api/reports', async (req, res) => {
  const { period = '2026-06', type = 'monthly' } = req.query;
  try {
    const report = await ToolImplementations.generate_report({ type, period: period as string });
    res.json(report);
  } catch (error) {
    handleError(res, error, 'Error generating spending report');
  }
});

// 5. Alerts
app.get('/api/alerts', async (req, res) => {
  try {
    const alerts = await dbQuery.all<BudgetAlert>('SELECT * FROM alerts ORDER BY date DESC, id DESC');
    res.json(alerts);
  } catch (error) {
    handleError(res, error, 'Error fetching alerts');
  }
});

app.post('/api/alerts/read', async (req, res) => {
  const { id } = req.body;
  try {
    if (id) {
      await dbQuery.run("UPDATE alerts SET status = 'read' WHERE id = ?", [id]);
    } else {
      await dbQuery.run("UPDATE alerts SET status = 'read'");
    }
    res.json({ success: true });
  } catch (error) {
    handleError(res, error, 'Error marking alerts as read');
  }
});

// 6. Audit Logs
app.get('/api/audit-logs', async (req, res) => {
  try {
    const logs = await dbQuery.all<AuditLog>('SELECT * FROM audit_logs ORDER BY timestamp DESC, id DESC');
    res.json(logs);
  } catch (error) {
    handleError(res, error, 'Error fetching audit logs');
  }
});

// 6b. Cryptographic Audit Logs
app.get('/api/cryptographic-audit-logs', async (req, res) => {
  try {
    const logs = await dbQuery.all('SELECT * FROM cryptographic_audit_logs ORDER BY timestamp DESC, id DESC');
    res.json(logs);
  } catch (error) {
    handleError(res, error, 'Error fetching cryptographic audit logs');
  }
});

// 7. Pending Actions (ArmorIQ Manual Approval)
app.get('/api/pending-actions', async (req, res) => {
  const { status } = req.query;
  try {
    let query = 'SELECT * FROM pending_actions';
    let params: any[] = [];
    if (status && status !== 'all') {
      query += ' WHERE status = ?';
      params.push(status);
    }
    query += ' ORDER BY id DESC';
    const actions = await dbQuery.all(query, params);
    res.json(actions);
  } catch (error) {
    handleError(res, error, 'Error fetching pending actions');
  }
});

app.post('/api/pending-actions/approve', async (req, res) => {
  const { id } = req.body;
  if (!id) {
    res.status(400).json({ error: 'id is required' });
    return;
  }
  try {
    await dbQuery.run('UPDATE pending_actions SET status = \'approved\' WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (error) {
    handleError(res, error, 'Error approving action');
  }
});

app.post('/api/pending-actions/reject', async (req, res) => {
  const { id } = req.body;
  if (!id) {
    res.status(400).json({ error: 'id is required' });
    return;
  }
  try {
    await dbQuery.run('UPDATE pending_actions SET status = \'rejected\' WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (error) {
    handleError(res, error, 'Error rejecting action');
  }
});

// 8. Latest Captured Intent Plan
app.get('/api/captured-plan', async (req, res) => {
  try {
    const plan = await dbQuery.get('SELECT * FROM captured_plans ORDER BY id DESC LIMIT 1');
    res.json(plan || null);
  } catch (error) {
    handleError(res, error, 'Error fetching captured plan');
  }
});


// Start server
app.listen(PORT, () => {
  console.log(`FinanceGuard express server running on port ${PORT}`);
});
