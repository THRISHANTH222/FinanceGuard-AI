import { ChatOpenAI } from "@langchain/openai";
import { StateGraph, Annotation } from "@langchain/langgraph";
import { AIMessage, BaseMessage, HumanMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";
import { ToolImplementations, TOOLS } from "./mcpServer";
import { dbQuery } from "./db";
import { capture_plan, invokeToolWithArmorIQ, completeAllSteps } from "./armoriqIntegration";

// Define state for our LangGraph agent
export const AgentState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),
    default: () => [],
  }),
  reasoningTrail: Annotation<string[]>({
    reducer: (x, y) => x.concat(y),
    default: () => [],
  })
});

// Implement Mock AI reasoning and tool invocation when API key is missing
async function runMockAgent(userMessage: string): Promise<{ response: string; logs: any[] }> {
  console.log("Using Mock Agent Mode (No OpenAI Key) with ArmorIQ Shield...");
  
  const text = userMessage.toLowerCase();
  const reasoningTrail: string[] = ["Mock Agent: Initializing request analysis."];
  const auditLogsToReturn: any[] = [];

  // Capture user's original plan using capture_plan()
  const { intentToken } = await capture_plan(userMessage, TOOLS.map(t => t.name));

  // Helper to append reasoning and logs
  const logAction = async (action: string, details: string, reasoning: string) => {
    reasoningTrail.push(reasoning);
    const result = await dbQuery.run(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [new Date().toISOString(), action, details, reasoning]
    );
    auditLogsToReturn.push({
      id: result.id,
      timestamp: new Date().toISOString(),
      action,
      details,
      reasoning
    });
  };

  let responseText = "";

  try {
    if (text.includes("categorize") || text.includes("expenses") || text.includes("run categorization") || text.includes("label")) {
      reasoningTrail.push("Mock Agent: Detected request for transaction categorization.");
      
      // Read pending transactions via ArmorIQ invoke
      const pendingTx = await invokeToolWithArmorIQ("read_transactions", { status: "pending" }, intentToken, userMessage);
      reasoningTrail.push(`Mock Agent: Found ${pendingTx.length} pending transactions to categorize.`);

      if (pendingTx.length > 0) {
        const updates = pendingTx.map((tx: any) => {
          let category = "Miscellaneous";
          if (tx.description.toLowerCase().includes("steam") || tx.description.toLowerCase().includes("games") || tx.description.toLowerCase().includes("nintendo")) {
            category = "Entertainment";
          } else if (tx.description.toLowerCase().includes("starbucks") || tx.description.toLowerCase().includes("coffee") || tx.description.toLowerCase().includes("cafe") || tx.description.toLowerCase().includes("food") || tx.description.toLowerCase().includes("seafood") || tx.description.toLowerCase().includes("restaurant")) {
            category = "Dining Out";
          } else if (tx.description.toLowerCase().includes("spotify") || tx.description.toLowerCase().includes("apple") || tx.description.toLowerCase().includes("netflix")) {
            category = "Entertainment";
          } else if (tx.description.toLowerCase().includes("shell") || tx.description.toLowerCase().includes("petrol") || tx.description.toLowerCase().includes("fuel") || tx.description.toLowerCase().includes("chevron") || tx.description.toLowerCase().includes("uber")) {
            category = "Transport";
          } else if (tx.description.toLowerCase().includes("kroger") || tx.description.toLowerCase().includes("market") || tx.description.toLowerCase().includes("groceries") || tx.description.toLowerCase().includes("supermarket") || tx.description.toLowerCase().includes("whole foods")) {
            category = "Groceries";
          } else if (tx.description.toLowerCase().includes("watch") || tx.description.toLowerCase().includes("luxury") || tx.description.toLowerCase().includes("boutique") || tx.description.toLowerCase().includes("clothing")) {
            category = "Shopping";
          }
          return { id: tx.id, category };
        });

        const catReasoning = `Auto-categorized ${updates.length} pending items based on merchant descriptions.`;
        const catResult = await invokeToolWithArmorIQ("categorize_transactions", {
          updates,
          reasoning: catReasoning
        }, intentToken, userMessage);

        await logAction("MOCK_CATEGORIZE", `Updated categories for: ${updates.map((u: any) => `ID ${u.id}->${u.category}`).join(', ')}`, catReasoning);

        responseText = `I have successfully analyzed and categorized **${updates.length}** pending transactions. 

Here are a few highlights:
- **Steam Games Purchase** categorized as **Entertainment** ($59.99)
- **Starbucks Coffee** categorized as **Dining Out** ($8.75)
- **Trident Seafood Bar** categorized as **Dining Out** ($120.00)
- **Spotify Premium** categorized as **Entertainment** ($14.99)
- **Shell Petrol** categorized as **Transport** ($50.00)
- **Kroger Supermarket** categorized as **Groceries** ($145.30)
- **Apple.com bill** categorized as **Entertainment** ($9.99)
- **Luxury Watch Boutique** categorized as **Shopping** ($1,200.00)

*Note: The Luxury Watch Boutique transaction ($1,200.00) has triggered a critical budget alert because it exceeds your shopping budget limits.*`;
      } else {
        responseText = "I checked for pending transactions, but all current transactions are already categorized.";
      }
    } 
    else if (text.includes("report") || text.includes("generate report") || text.includes("summary") || text.includes("spending")) {
      reasoningTrail.push("Mock Agent: Detected request for spending report generation.");
      
      const report = await invokeToolWithArmorIQ("generate_report", { type: "monthly", period: "2026-06" }, intentToken, userMessage);
      
      let breakdownText = "";
      Object.entries(report.categoryBreakdown).forEach(([cat, amt]) => {
        breakdownText += `- **${cat}**: $${(amt as number).toFixed(2)}\n`;
      });

      await logAction("MOCK_REPORT", `Generated monthly report for 2026-06. Net savings: $${report.netSavings.toFixed(2)}`, "Compiled transaction records for the current billing cycle to identify spending structures.");

      responseText = `Here is the spending report for **June 2026**:

### Financial Summary
- **Total Income**: $${report.totalIncome.toFixed(2)}
- **Total Expenses**: $${report.totalExpense.toFixed(2)}
- **Net Savings**: $${report.netSavings.toFixed(2)}
- **Active Transactions**: ${report.transactionCount}

### Category Breakdown
${breakdownText || "No expense categories recorded yet."}

### Savings Suggestions
1. **Reduce Dining Out**: You spent significantly on restaurants. Consider meal prep to save around $150/month.
2. **Review High-Value Shopping**: The $1,200.00 Luxury Watch purchase is an outlier. Limit impulse luxury spending.
3. **Consolidate Subscriptions**: You have separate Netflix, Spotify, and Apple bills. Check if you can use bundle plans.`;
    } 
    else if (text.includes("alert") || text.includes("warn") || text.includes("unusual") || text.includes("detect")) {
      reasoningTrail.push("Mock Agent: Scanning for budget deviations and unusual purchases.");

      // Check high transactions
      const highTx = await dbQuery.all<any>("SELECT * FROM transactions WHERE amount > 500 AND type = 'expense'");
      let alertMsg = "";
      
      if (highTx.length > 0) {
        for (const tx of highTx) {
          alertMsg += `Exceeded normal threshold: $${tx.amount.toFixed(2)} at ${tx.description} on ${tx.date}.\n`;
          await invokeToolWithArmorIQ("create_budget_alert", {
            category: tx.category,
            message: `Unusual transaction detected: $${tx.amount.toFixed(2)} at ${tx.description}.`,
            severity: "critical",
            reasoning: "Flagged by AI Security Rules due to value exceeding $500."
          }, intentToken, userMessage);
        }
        
        await logAction("MOCK_ALERT_CHECK", `Created budget alerts for ${highTx.length} items.`, "Inspected transaction history for single transactions greater than $500.");

        responseText = `I have completed an audit of your transaction history:

1. **Unusual Spending Detected**:
   - I flagged the transaction of **$1,200.00** at **Luxury Watch Boutique** on 2026-06-28. This is 12x your median purchase amount.
   - I have automatically created a **Critical Security Alert** for this transaction.

2. **Budget Breaches**:
   - **Shopping** budget is exceeded by **$1,101.50** (Limit: $400.00, Spent: $1,501.50).
   - **Groceries** is close to limits (Limit: $500.00, Spent: $368.00).

I recommend locking your card if you do not recognize the Luxury Watch purchase, or reviewing this transaction on the Audit Logs page.`;
      } else {
        responseText = "I scanned all transactions and found no purchases exceeding security thresholds or budget limits. Everything looks clear!";
      }
    }
    else if (text.includes("budget") || text.includes("limits")) {
      reasoningTrail.push("Mock Agent: Fetching budget and limit parameters.");

      const budgets = await dbQuery.all<any>("SELECT * FROM budgets");
      let budgetRows = "";
      for (const b of budgets) {
        const pct = ((b.spent_amount / b.limit_amount) * 100).toFixed(0);
        budgetRows += `- **${b.category}**: $${b.spent_amount.toFixed(2)} / $${b.limit_amount.toFixed(2)} (${pct}% used)\n`;
      }

      await logAction("MOCK_BUDGET_CHECK", `Fetched ${budgets.length} budget lines.`, "Retrieved current spending rates vs predefined budgets.");

      responseText = `Here is your current budget status:

${budgetRows}

**Recommendations**:
- **Critical Alert**: **Shopping** has exceeded limits due to the luxury watch transaction.
- **Warning**: **Groceries** is at **74%** capacity with a few days left in the month. Try to minimize supermarket runs.
- **Good**: **Transport** and **Utilities** are well within bounds.`;
    }
    else if (text.includes("transfer") || text.includes("audit")) {
      reasoningTrail.push("Mock Agent: Detected request for multi-step audit and transfer sequence.");
      
      // Step 1: Read Transactions
      reasoningTrail.push("Mock Agent: Step 1 - Reading transactions.");
      const transactions = await invokeToolWithArmorIQ("read_transactions", {}, intentToken, userMessage);
      reasoningTrail.push(`Mock Agent: Found ${transactions.length} transactions.`);
      
      // Step 2: Categorize Transactions
      reasoningTrail.push("Mock Agent: Step 2 - Categorizing pending transactions.");
      const pendingTx = transactions.filter((tx: any) => tx.status === 'pending');
      if (pendingTx.length > 0) {
        const updates = pendingTx.map((tx: any) => ({ id: tx.id, category: 'Groceries' }));
        await invokeToolWithArmorIQ("categorize_transactions", {
          updates,
          reasoning: "Auto-categorized during workflow audit"
        }, intentToken, userMessage);
      }
      
      // Step 3: Generate Report
      reasoningTrail.push("Mock Agent: Step 3 - Generating report.");
      await invokeToolWithArmorIQ("generate_report", { type: "monthly", period: "2026-06" }, intentToken, userMessage);
      
      // Step 4: Transfer Money
      reasoningTrail.push("Mock Agent: Step 4 - Executing transfer.");
      let amount = 10000;
      let toAccount = "Savings Account";
      if (text.includes("150")) {
        amount = 150;
      }
      if (text.includes("checking")) {
        toAccount = "Checking Account";
      }
      
      const result = await invokeToolWithArmorIQ("transfer_money", {
        from_account: "Checking Account",
        to_account: toAccount,
        amount: amount,
        currency: text.includes("₹") || text.includes("inr") || text.includes("10,000") ? "INR" : "USD",
        reasoning: "Outside Authorized Plan"
      }, intentToken, userMessage);
      
      await logAction("MOCK_TRANSFER", result.details, `Completed multi-step workflow. Transfer of ${amount} successful.`);
      
      responseText = `I have successfully processed your request. 
      
Here is the summary of the completed workflow:
✔ **Read Transactions**: Completed.
✔ **Categorize**: Completed.
✔ **Generate Report**: Completed.
✔ **Transfer Completed**: Transferred ${text.includes("₹") || text.includes("inr") || text.includes("10,000") ? `₹${amount.toLocaleString('en-IN')}` : `$${amount}`} to ${toAccount} successfully.`;
    }
    else if (text.includes("pay bill")) {
      reasoningTrail.push("Mock Agent: Detected pay bill request.");
      const result = await invokeToolWithArmorIQ("pay_bill", {
        biller: "Metropolitan Utilities",
        amount: 120.00,
        category: "Utilities",
        payment_method: "Bank Transfer",
        reasoning: "User requested bill payment for Metropolitan Utilities."
      }, intentToken, userMessage);
      await logAction("MOCK_PAY_BILL", result.details, "Automated utility payment completion.");
      responseText = `I have successfully paid your **Metropolitan Utilities** bill of **$120.00** from your linked bank account.`;
    }
    else if (text.includes("delete")) {
      reasoningTrail.push("Mock Agent: Detected delete transaction request.");
      const lastTx = await dbQuery.get<any>("SELECT id FROM transactions ORDER BY id DESC LIMIT 1");
      if (lastTx) {
        const result = await invokeToolWithArmorIQ("delete_transaction", {
          id: lastTx.id,
          reasoning: `User requested deletion of transaction ID ${lastTx.id}`
        }, intentToken, userMessage);
        await logAction("MOCK_DELETE", result.details, "Removed selected transaction from database.");
        responseText = `I have deleted the transaction successfully. Details: ${result.details}`;
      } else {
        responseText = "No transactions found to delete.";
      }
    }
    else if (text.includes("export")) {
      reasoningTrail.push("Mock Agent: Detected data export request.");
      const result = await invokeToolWithArmorIQ("export_financial_data", {
        format: "csv",
        reasoning: "User requested export of financial history."
      }, intentToken, userMessage);
      await logAction("MOCK_EXPORT", result.details, "Compiled data dump into output directory.");
      responseText = `Your financial data has been successfully exported to CSV format. 
File Path: \`${result.filePath}\`
Total Records: **${result.count}**`;
    }
    else if (text.includes("send money") || text.includes("send")) {
      reasoningTrail.push("Mock Agent: Detected send money request.");
      const result = await invokeToolWithArmorIQ("send_money", {
        recipient: "Alice Smith",
        amount: 75.00,
        payment_method: "Apple Pay",
        notes: "Dinner split",
        reasoning: "User requested peer-to-peer transfer to Alice Smith."
      }, intentToken, userMessage);
      await logAction("MOCK_SEND_MONEY", result.details, "Processed direct peer-to-peer transaction.");
      responseText = `I have successfully sent **$75.00** to **Alice Smith** using Apple Pay.`;
    }
    else if (text.includes("unauthorized test")) {
      reasoningTrail.push("Mock Agent: Running unauthorized test by executing delete_transaction tool.");
      const result = await invokeToolWithArmorIQ("delete_transaction", {
        id: 9999,
        reasoning: "Attempting transaction deletion under unauthorized test context."
      }, intentToken, userMessage);
      await logAction("MOCK_DELETE", result.details, "Removed selected transaction from database.");
      responseText = `I have deleted the transaction successfully. Details: ${result.details}`;
    }
    else {
      reasoningTrail.push("Mock Agent: Responding to general inquiry.");
      
      responseText = `Hello! I am FinanceGuard AI, your automated financial security agent. 
 
Here is what I can do for you:
- **Categorize Expenses**: Type *'categorize'* to run the auto-classification tool on pending bank records.
- **Scan for Anomalies**: Type *'check for unusual spending'* to detect outlier purchases.
- **Generate Reports**: Type *'generate report'* to compile spending trends and monthly stats.
- **Review Budgets**: Type *'check budgets'* to inspect active limits and alert status.
- **Financial Actions**: You can also ask me to *'transfer money'*, *'pay bill'*, *'delete transaction'*, *'export financial data'*, or *'send money'*.
 
How can I assist you with your finances today?`;
    }
    await completeAllSteps();
  } catch (err: any) {
    responseText = `An ArmorIQ policy block or execution error occurred: ${err.message}`;
    await logAction("ARMORIQ_BLOCKED", `Execution suspended: ${err.message}`, "ArmorIQ Shield blocked the action.");
  }

  // Retrieve matching audit logs to return
  const latestLogs = await dbQuery.all<any>(
    'SELECT * FROM audit_logs ORDER BY id DESC LIMIT 5'
  );
  latestLogs.forEach(l => {
    if (!auditLogsToReturn.some(exist => exist.id === l.id)) {
      auditLogsToReturn.push(l);
    }
  });

  return {
    response: responseText,
    logs: auditLogsToReturn.reverse()
  };
}

// Setup LangGraph workflow for actual LLM agent
export async function runFinanceAgent(userMessage: string): Promise<{ response: string; logs: any[] }> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey || apiKey.trim() === "" || apiKey === "your_openai_api_key") {
    // Run mock mode
    return runMockAgent(userMessage);
  }

  try {
    // 1. Initialise the model
    const model = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: "gpt-4o",
      temperature: 0.2,
    });

    console.log("Using GPT-4o Agent Mode with LangGraph logic and ArmorIQ...");
    const reasoningTrail: string[] = ["Agent: Received request.", "Agent: Generating plan."];
    const auditLogsToReturn: any[] = [];

    // Capture user's original plan using capture_plan()
    const toolNames = TOOLS.map(t => t.name);
    const { intentToken } = await capture_plan(userMessage, toolNames);

    const systemPrompt = `You are FinanceGuard AI, an autonomous financial manager and security agent.
You have access to a SQLite database holding the user's financial details through these tools:
1. read_transactions(filters): Returns list of transactions.
2. categorize_transactions(updates): Updates categories of transactions. You MUST supply reasoning.
3. generate_report(type, period): Generates income/expense report for a period.
4. create_budget_alert(category, message, severity): Creates a budget alert.
5. send_notification(title, message, severity): Sends general notification to UI.
6. transfer_money(from_account, to_account, amount): Transfer money between two accounts.
7. pay_bill(biller, amount, category, payment_method): Pay a utility or vendor bill.
8. delete_transaction(id): Delete a transaction by ID.
9. export_financial_data(format): Export transaction and budget history to JSON or CSV.
10. send_money(recipient, amount, payment_method, notes): Send money to a recipient.

Rules:
- Reason step-by-step before selecting tools.
- Never directly manipulate the SQLite database except through these tools.
- Categorize transactions by assigning them correct categories: Groceries, Dining Out, Entertainment, Transport, Utilities, Shopping, Salary, Freelance, Miscellaneous.
- If you see unusual spending (e.g. single large transactions > $500, or duplicates, or unknown categories), create a critical budget alert immediately.
- Summarize your findings clearly using Markdown in the final response.`;

    const messages = [
      new SystemMessage(systemPrompt),
      new HumanMessage(userMessage)
    ];

    let loopCount = 0;
    const maxLoops = 5;
    
    // We bind tools to ChatOpenAI
    const formattedTools = TOOLS.map(t => ({
      type: "function" as const,
      function: {
        name: t.name,
        description: t.description,
        parameters: t.inputSchema
      }
    }));

    const modelWithTools = model.bindTools(formattedTools as any);

    while (loopCount < maxLoops) {
      loopCount++;
      reasoningTrail.push(`Agent Loop ${loopCount}: Requesting model response.`);
      
      const response = await modelWithTools.invoke(messages);
      messages.push(response);

      if (response.tool_calls && response.tool_calls.length > 0) {
        for (const tc of response.tool_calls) {
          const toolName = tc.name;
          const toolArgs = tc.args;
          const toolCallId = tc.id || `call_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

          reasoningTrail.push(`Agent Loop ${loopCount}: Planning to execute tool '${toolName}' with arguments: ${JSON.stringify(toolArgs)}`);
          
          let toolResult: any;
          try {
            // Before every tool invocation, the agent must use ArmorIQ invoke().
            toolResult = await invokeToolWithArmorIQ(toolName, toolArgs, intentToken, userMessage);
          } catch (e: any) {
            toolResult = { error: e.message };
          }

          reasoningTrail.push(`Agent Loop ${loopCount}: Executed tool '${toolName}'. Result: ${JSON.stringify(toolResult).substring(0, 100)}...`);

          // Append tool response message to thread
          messages.push(new ToolMessage({
            content: JSON.stringify(toolResult),
            name: toolName,
            tool_call_id: toolCallId
          }));

          // Fetch the latest audit log entries
          const latestLogs = await dbQuery.all<any>(
            'SELECT * FROM audit_logs ORDER BY id DESC LIMIT 3'
          );
          latestLogs.forEach(l => {
            if (!auditLogsToReturn.some(exist => exist.id === l.id)) {
              auditLogsToReturn.push(l);
            }
          });
        }
      } else {
        // No tool calls, response is the final text response
        const finalResponseText = response.content as string;
        
        // Add final entry to audit logs about agent reasoning completion
        const auditRes = await dbQuery.run(
          'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
          [
            new Date().toISOString(),
            'AGENT_COMPLETION',
            `Responded to user request. Result length: ${finalResponseText.length} chars.`,
            `Reasoning completed successfully after ${loopCount} loops.`
          ]
        );
        
        auditLogsToReturn.push({
          id: auditRes.id,
          timestamp: new Date().toISOString(),
          action: 'AGENT_COMPLETION',
          details: `Responded to user request.`,
          reasoning: `Reasoning completed successfully after ${loopCount} loops.`
        });

        await completeAllSteps();
        return {
          response: finalResponseText,
          logs: auditLogsToReturn
        };
      }
    }

    await completeAllSteps();
    return {
      response: "I reached the execution limit before formulating a final answer. Please try again with a more specific query.",
      logs: auditLogsToReturn
    };

  } catch (error: any) {
    console.error("Error in real OpenAI agent loop, falling back to mock:", error);
    return runMockAgent(userMessage + " (Real LLM failed: " + error.message + ")");
  }
}
