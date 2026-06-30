import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { dbQuery, updateBudgetSpentAmounts, Transaction, Budget, BudgetAlert, AuditLog } from "./db";
import fs from "fs";
import path from "path";

// Expose tools metadata
export const TOOLS = [
  {
    name: "read_transactions",
    description: "Read transactions from the SQLite database with optional filters.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Filter transactions by category" },
        status: { type: "string", enum: ["pending", "categorized"], description: "Filter by status" },
        type: { type: "string", enum: ["income", "expense"], description: "Filter by transaction type" },
        limit: { type: "number", description: "Limit the number of results returned" }
      }
    }
  },
  {
    name: "categorize_transactions",
    description: "Update the categories of one or more transactions in the database.",
    inputSchema: {
      type: "object",
      properties: {
        updates: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "number", description: "The transaction ID" },
              category: { type: "string", description: "The new category to assign" }
            },
            required: ["id", "category"]
          },
          description: "List of transaction updates"
        },
        reasoning: { type: "string", description: "Reasoning for the categorization (used for audit logs)" }
      },
      required: ["updates"]
    }
  },
  {
    name: "generate_report",
    description: "Generate a spending report summarizing totals and category breakdowns.",
    inputSchema: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["monthly", "weekly"], description: "The report frequency" },
        period: { type: "string", description: "The specific month (YYYY-MM) or week (YYYY-Www)" },
        reasoning: { type: "string", description: "Reasoning for running the report" }
      },
      required: ["type", "period"]
    }
  },
  {
    name: "create_budget_alert",
    description: "Create a budget alert in the database.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "The category associated with the alert" },
        message: { type: "string", description: "The alert message details" },
        severity: { type: "string", enum: ["info", "warning", "critical"], description: "Severity level" },
        reasoning: { type: "string", description: "AI reasoning for triggering this budget alert" }
      },
      required: ["category", "message", "severity"]
    }
  },
  {
    name: "send_notification",
    description: "Send a notification/alert to the user interface (updates alerts table).",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "The notification title" },
        message: { type: "string", description: "The notification body message" },
        severity: { type: "string", enum: ["info", "warning", "critical"], description: "The alert severity" }
      },
      required: ["title", "message"]
    }
  },
  {
    name: "transfer_money",
    description: "Transfer money between two accounts.",
    inputSchema: {
      type: "object",
      properties: {
        from_account: { type: "string", description: "Source account name" },
        to_account: { type: "string", description: "Destination account name" },
        amount: { type: "number", description: "Amount of money to transfer" },
        reasoning: { type: "string", description: "Reasoning for the transfer" }
      },
      required: ["from_account", "to_account", "amount"]
    }
  },
  {
    name: "pay_bill",
    description: "Pay a utility or vendor bill.",
    inputSchema: {
      type: "object",
      properties: {
        biller: { type: "string", description: "Name of the biller or service provider" },
        amount: { type: "number", description: "Amount to pay" },
        category: { type: "string", description: "The budget category, e.g., Utilities" },
        payment_method: { type: "string", description: "Payment method, e.g., Bank Transfer" },
        reasoning: { type: "string", description: "Reasoning for paying the bill" }
      },
      required: ["biller", "amount", "category", "payment_method"]
    }
  },
  {
    name: "delete_transaction",
    description: "Delete an existing transaction record by ID.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "number", description: "The unique ID of the transaction to delete" },
        reasoning: { type: "string", description: "Reason for deleting the transaction" }
      },
      required: ["id"]
    }
  },
  {
    name: "export_financial_data",
    description: "Export transaction history and budget status to a file (CSV or JSON).",
    inputSchema: {
      type: "object",
      properties: {
        format: { type: "string", enum: ["csv", "json"], description: "Export format" },
        reasoning: { type: "string", description: "Reason for exporting the data" }
      },
      required: ["format"]
    }
  },
  {
    name: "send_money",
    description: "Send money to a specified recipient.",
    inputSchema: {
      type: "object",
      properties: {
        recipient: { type: "string", description: "Name of the recipient" },
        amount: { type: "number", description: "Amount of money to send" },
        payment_method: { type: "string", description: "Payment method, e.g., Apple Pay, Credit Card" },
        notes: { type: "string", description: "Optional notes for the transfer" },
        reasoning: { type: "string", description: "Reason for sending money" }
      },
      required: ["recipient", "amount", "payment_method"]
    }
  }
];

// Tool Implementation Logic
export const ToolImplementations = {
  async read_transactions(args: any) {
    const { category, status, type, limit } = args;
    let query = "SELECT * FROM transactions WHERE 1=1";
    const params: any[] = [];

    if (category) {
      query += " AND category = ?";
      params.push(category);
    }
    if (status) {
      query += " AND status = ?";
      params.push(status);
    }
    if (type) {
      query += " AND type = ?";
      params.push(type);
    }

    query += " ORDER BY date DESC";

    if (limit) {
      query += " LIMIT ?";
      params.push(limit);
    }

    const transactions = await dbQuery.all<Transaction>(query, params);
    
    // Log tool action in audit logs
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [new Date().toISOString(), 'READ_TRANSACTIONS', `Fetched ${transactions.length} transactions with filters: ${JSON.stringify(args)}`, 'Agent requested transaction records for analysis.']
    );

    return transactions;
  },

  async categorize_transactions(args: any) {
    const { updates, reasoning } = args;
    const results = [];

    for (const update of updates) {
      const { id, category } = update;
      
      // Get transaction details first
      const tx = await dbQuery.get<Transaction>('SELECT * FROM transactions WHERE id = ?', [id]);
      if (!tx) {
        throw new Error(`Transaction with ID ${id} not found.`);
      }

      await dbQuery.run(
        "UPDATE transactions SET category = ?, status = 'categorized' WHERE id = ?",
        [category, id]
      );
      results.push({ id, originalCategory: tx.category, newCategory: category });
    }

    // Recalculate budget spent
    await updateBudgetSpentAmounts();

    // Check if any budgets are now exceeded, if so create alerts automatically
    const budgets = await dbQuery.all<Budget>('SELECT * FROM budgets');
    for (const b of budgets) {
      if (b.spent_amount > b.limit_amount) {
        const existingAlert = await dbQuery.get<BudgetAlert>(
          "SELECT id FROM alerts WHERE category = ? AND message LIKE '%exceeded%' AND status = 'unread'",
          [b.category]
        );
        if (!existingAlert) {
          await dbQuery.run(
            'INSERT INTO alerts (date, category, message, status, severity) VALUES (?, ?, ?, ?, ?)',
            [
              new Date().toISOString().split('T')[0],
              b.category,
              `Budget exceeded for ${b.category}! Spent $${b.spent_amount.toFixed(2)} of $${b.limit_amount.toFixed(2)} limit.`,
              'unread',
              'warning'
            ]
          );
        }
      }
    }

    // Log the audit record
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [
        new Date().toISOString(),
        'CATEGORIZE_TRANSACTIONS',
        `Categorized ${updates.length} transactions. Updates: ${JSON.stringify(results)}`,
        reasoning || 'Agent categorized pending transactions.'
      ]
    );

    return { success: true, updatedCount: updates.length, updates: results };
  },

  async generate_report(args: any) {
    const { type, period, reasoning } = args;
    
    // Calculate total income and expenses for period
    const dateFilter = `${period}%`; // e.g. '2026-06%'
    
    const transactions = await dbQuery.all<Transaction>(
      "SELECT * FROM transactions WHERE date LIKE ?",
      [dateFilter]
    );

    let totalIncome = 0;
    let totalExpense = 0;
    const categoryBreakdown: Record<string, number> = {};

    for (const tx of transactions) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
      } else {
        totalExpense += tx.amount;
        categoryBreakdown[tx.category] = (categoryBreakdown[tx.category] || 0) + tx.amount;
      }
    }

    const report = {
      period,
      type,
      totalIncome,
      totalExpense,
      netSavings: totalIncome - totalExpense,
      categoryBreakdown,
      transactionCount: transactions.length
    };

    // Log audit
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [
        new Date().toISOString(),
        'GENERATE_REPORT',
        `Generated ${type} report for ${period}. Totals - Income: $${totalIncome}, Expense: $${totalExpense}`,
        reasoning || 'Agent requested standard report compilation.'
      ]
    );

    return report;
  },

  async create_budget_alert(args: any) {
    const { category, message, severity, reasoning } = args;
    
    const result = await dbQuery.run(
      'INSERT INTO alerts (date, category, message, status, severity) VALUES (?, ?, ?, ?, ?)',
      [new Date().toISOString().split('T')[0], category, message, 'unread', severity]
    );

    // Log audit
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [
        new Date().toISOString(),
        'CREATE_BUDGET_ALERT',
        `Alert ID ${result.id} created for ${category}: "${message}"`,
        reasoning || 'Agent flagged budget anomalies.'
      ]
    );

    return { success: true, alertId: result.id };
  },

  async send_notification(args: any) {
    const { title, message, severity } = args;
    const sev = severity || 'info';

    const result = await dbQuery.run(
      'INSERT INTO alerts (date, category, message, status, severity) VALUES (?, ?, ?, ?, ?)',
      [new Date().toISOString().split('T')[0], 'Notification', `[${title}] ${message}`, 'unread', sev]
    );

    // Log audit
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [
        new Date().toISOString(),
        'SEND_NOTIFICATION',
        `Notification sent: "${title} - ${message}"`,
        'Agent triggered notification banner.'
      ]
    );

    return { success: true, notificationId: result.id };
  },

  async transfer_money(args: any) {
    const { from_account, to_account, amount, reasoning } = args;
    const today = new Date().toISOString().split('T')[0];

    // Record out transaction
    const outTx = await dbQuery.run(
      'INSERT INTO transactions (date, description, merchant, category, amount, type, status, payment_method, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [today, `Transfer to ${to_account}`, to_account, 'Transfer', amount, 'expense', 'categorized', 'Bank Transfer', `Transfer from account: ${from_account}`]
    );

    // Record in transaction
    const inTx = await dbQuery.run(
      'INSERT INTO transactions (date, description, merchant, category, amount, type, status, payment_method, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [today, `Transfer from ${from_account}`, from_account, 'Transfer', amount, 'income', 'categorized', 'Bank Transfer', `Transfer to account: ${to_account}`]
    );

    await updateBudgetSpentAmounts();

    const details = `Transferred $${amount} from ${from_account} to ${to_account}. Transaction IDs: ${outTx.id} (out), ${inTx.id} (in).`;
    
    // Log audit
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [new Date().toISOString(), 'TRANSFER_MONEY', details, reasoning || 'Agent initiated funds transfer.']
    );

    return { success: true, details, outTxId: outTx.id, inTxId: inTx.id };
  },

  async pay_bill(args: any) {
    const { biller, amount, category, payment_method, reasoning } = args;
    const today = new Date().toISOString().split('T')[0];

    const result = await dbQuery.run(
      'INSERT INTO transactions (date, description, merchant, category, amount, type, status, payment_method, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [today, `Bill Payment - ${biller}`, biller, category, amount, 'expense', 'categorized', payment_method, 'Automated bill payment']
    );

    await updateBudgetSpentAmounts();

    const details = `Paid $${amount} bill to ${biller} in category ${category} via ${payment_method}. Transaction ID: ${result.id}.`;

    // Log audit
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [new Date().toISOString(), 'PAY_BILL', details, reasoning || 'Agent performed utility bill payment.']
    );

    return { success: true, details, transactionId: result.id };
  },

  async delete_transaction(args: any) {
    const { id, reasoning } = args;

    // Get detail first for audit log
    const tx = await dbQuery.get<Transaction>('SELECT * FROM transactions WHERE id = ?', [id]);
    if (!tx) {
      throw new Error(`Transaction with ID ${id} not found.`);
    }

    await dbQuery.run('DELETE FROM transactions WHERE id = ?', [id]);
    await updateBudgetSpentAmounts();

    const details = `Deleted transaction ID ${id}: ${tx.description} for $${tx.amount}.`;

    // Log audit
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [new Date().toISOString(), 'DELETE_TRANSACTION', details, reasoning || 'User or agent requested record removal.']
    );

    return { success: true, details };
  },

  async export_financial_data(args: any) {
    const { format, reasoning } = args;
    
    const txs = await dbQuery.all<Transaction>('SELECT * FROM transactions ORDER BY date DESC');
    const budgets = await dbQuery.all<Budget>('SELECT * FROM budgets');

    let fileContent = '';
    let fileName = `financial_data_${Date.now()}.${format}`;
    const exportsDir = path.resolve(__dirname, '../../exports');
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }
    const filePath = path.join(exportsDir, fileName);

    if (format === 'csv') {
      const headers = ['id', 'date', 'description', 'merchant', 'category', 'amount', 'type', 'status', 'payment_method', 'notes'];
      fileContent += headers.join(',') + '\n';
      for (const t of txs) {
        const row = [
          t.id,
          t.date,
          `"${t.description.replace(/"/g, '""')}"`,
          `"${(t.merchant || '').replace(/"/g, '""')}"`,
          t.category,
          t.amount,
          t.type,
          t.status,
          `"${(t.payment_method || '').replace(/"/g, '""')}"`,
          `"${(t.notes || '').replace(/"/g, '""')}"`
        ];
        fileContent += row.join(',') + '\n';
      }
    } else {
      fileContent = JSON.stringify({ transactions: txs, budgets }, null, 2);
    }

    fs.writeFileSync(filePath, fileContent, 'utf8');

    const details = `Exported ${txs.length} transactions and ${budgets.length} budgets to ${filePath} (${format.toUpperCase()} format).`;

    // Log audit
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [new Date().toISOString(), 'EXPORT_FINANCIAL_DATA', details, reasoning || 'Data backup requested.']
    );

    return { success: true, details, filePath, count: txs.length };
  },

  async send_money(args: any) {
    const { recipient, amount, payment_method, notes, reasoning } = args;
    const today = new Date().toISOString().split('T')[0];

    const result = await dbQuery.run(
      'INSERT INTO transactions (date, description, merchant, category, amount, type, status, payment_method, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [today, `Payment to ${recipient}`, recipient, 'Miscellaneous', amount, 'expense', 'categorized', payment_method, notes || `Direct send to ${recipient}`]
    );

    await updateBudgetSpentAmounts();

    const details = `Sent $${amount} to ${recipient} via ${payment_method}. Transaction ID: ${result.id}.`;

    // Log audit
    await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [new Date().toISOString(), 'SEND_MONEY', details, reasoning || 'Direct peer-to-peer transfer.']
    );

    return { success: true, details, transactionId: result.id };
  }
};

// Initialize MCP Server class
export function createMcpServer(): Server {
  const server = new Server(
    {
      name: "financeguard-mcp-server",
      version: "1.0.0"
    },
    {
      capabilities: {
        tools: {}
      }
    }
  );

  // Setup list tools
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return { tools: TOOLS };
  });

  // Setup call tool
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    
    try {
      if (name in ToolImplementations) {
        // Dynamically import to avoid circular dependencies
        const { invokeToolWithArmorIQ } = require('./armoriqIntegration');
        
        // Fetch the latest captured plan/token from database for validation alignment
        const latestPlan = await dbQuery.get<{ plan_hash: string; user_request: string }>(
          'SELECT plan_hash, user_request FROM captured_plans ORDER BY id DESC LIMIT 1'
        );
        const planHash = latestPlan ? latestPlan.plan_hash : 'unknown-plan';
        const userPrompt = latestPlan ? latestPlan.user_request : 'MCP direct execution';
        const intentToken = { token: 'mcp-standalone-token', planHash };

        // Process through ArmorIQ middleware verification
        const result = await invokeToolWithArmorIQ(name, args || {}, intentToken, userPrompt);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      }
      throw new Error(`Tool ${name} not found.`);
    } catch (error: any) {
      return {
        content: [
          {
            type: "text",
            text: `Error executing tool: ${error.message}`
          }
        ],
        isError: true
      };
    }
  });

  return server;
}

// Support running the MCP server standalone via CLI stdio
if (require.main === module) {
  const mcpServer = createMcpServer();
  const transport = new StdioServerTransport();
  mcpServer.connect(transport).then(() => {
    console.error("FinanceGuard MCP Server running on stdio transport...");
  }).catch((err) => {
    console.error("Failed to start MCP server:", err);
  });
}
