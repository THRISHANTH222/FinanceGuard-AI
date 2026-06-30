# 🛡️ FinanceGuard AI

> **An Autonomous Personal Finance Assistant powered by AI and governed by ArmorIQ.**

FinanceGuard AI demonstrates how autonomous AI agents can safely perform routine financial tasks while ensuring sensitive actions are cryptographically verified and require explicit human approval before execution.

Built for the **ArmorIQ Hackathon**, this project showcases a secure approach to AI autonomy by combining intelligent agents, MCP tools, and ArmorIQ's governance capabilities.

---

## 🚀 Problem Statement

Today's autonomous AI agents face two major challenges:

- ❌ They ask for permission too frequently, making them inefficient.
- ❌ They operate without sufficient control, risking unauthorized actions.

Our solution enables AI agents to:

- ✅ Work autonomously on routine tasks.
- ✅ Detect actions outside the user's original intent.
- ✅ Pause execution for human approval.
- ✅ Maintain complete cryptographic audit logs.

---

# ✨ Features

### 🤖 Autonomous AI Assistant

- Analyze financial transactions
- Categorize expenses
- Generate spending reports
- Detect unusual spending
- Recommend savings
- Create budget alerts

---

### 🛡 ArmorIQ Governance

- Capture original user intent
- Cryptographically verify every tool invocation
- Automatically allow authorized actions
- Block out-of-scope actions
- Resume workflow after approval

---

### 👤 Human-in-the-Loop Approval

High-risk operations require approval:

- Money Transfers
- Bill Payments
- Export Financial Data
- Delete Transactions
- External Financial APIs

---

### 📜 Immutable Audit Logs

Every action is logged with:

- Timestamp
- Tool Invoked
- Authorization Status
- Decision
- Session ID
- Plan Verification
- Execution Result

---

### ⚡ Modern Dashboard

- AI Assistant
- Spending Overview
- Pending Approvals
- Audit Timeline
- Authorized Plan Summary

---

# 🏗 Architecture

```
                    User
                      │
                      ▼
          FinanceGuard AI Agent
          (LangGraph + OpenAI)
                      │
          capture_plan()
                      │
                      ▼
               ArmorIQ SDK
                      │
          invoke() Verification
                      │
          ┌───────────┴────────────┐
          │                        │
     Authorized               Unauthorized
          │                        │
          ▼                        ▼
 Execute MCP Tool          Hold Execution
          │                        │
          ▼                        ▼
     Audit Log          Human Approval Dashboard
                               │
                     Approve / Reject
                               │
                               ▼
                    Resume or Cancel Action
```

---

# 🧠 How It Works

## 1. User Request

Example:

> Analyze my monthly spending and generate a report.

---

## 2. Capture Authorized Plan

ArmorIQ captures:

- Original request
- Planned workflow
- Authorized tools
- Session information
- Cryptographic verification

---

## 3. Autonomous Execution

The AI independently:

- Reads transactions
- Categorizes expenses
- Generates reports
- Creates budget alerts

No approval is required because these actions are within the user's intent.

---

## 4. Detect Out-of-Scope Action

Suppose the AI decides to:

> Transfer ₹10,000 to a savings account.

Before execution:

ArmorIQ verifies whether the action exists in the authorized plan.

If not:

- Execution is paused
- User is notified
- Approval is requested

---

## 5. Human Approval

The dashboard displays:

- Requested Action
- Reason
- Risk Level
- Approve
- Reject

Approving resumes the workflow exactly where it paused.

Rejecting safely terminates only that action.

---

## 6. Audit Logging

Every decision is recorded.

Example:

```
10:00  capture_plan()

10:01  read_transactions()
Allowed

10:02  generate_report()
Allowed

10:03  transfer_money()
Blocked

10:04  Human Approved

10:04  transfer_money()
Executed
```

---

# 🛠 Tech Stack

## Frontend

- React
- Next.js
- TypeScript
- Tailwind CSS

## Backend

- Node.js
- Express

## AI

- OpenAI
- LangGraph

## Governance

- ArmorIQ SDK

## Tool Integration

- MCP (Model Context Protocol)

## Database

- SQLite / PostgreSQL

---

# 📂 Project Structure

```
FinanceGuard-AI/

│
├── app/
├── components/
├── pages/
├── lib/
├── agent/
├── mcp/
├── armoriq/
├── database/
├── api/
├── public/
├── styles/
├── utils/
└── README.md
```

---

# 🔒 ArmorIQ Integration

FinanceGuard AI integrates ArmorIQ in three critical stages.

### 1. capture_plan()

Captures the user's original authorized execution plan.

---

### 2. invoke()

Executed before every MCP tool call.

Verifies whether the action belongs to the original plan.

---

### 3. Hold / Block Enforcement

If the action is outside the captured plan:

- Pause execution
- Request approval
- Resume after approval

---

# 📋 MCP Tools

The AI interacts with the application through MCP tools.

Safe Tools

- read_transactions()
- categorize_transactions()
- generate_report()
- create_budget_alert()
- send_notification()

Restricted Tools

- transfer_money()
- pay_bill()
- delete_transaction()
- export_financial_data()

---

# 🎯 Demo Flow

1. User requests spending analysis.
2. ArmorIQ captures the execution plan.
3. AI autonomously analyzes transactions.
4. AI generates spending insights.
5. AI attempts a money transfer.
6. ArmorIQ blocks the request.
7. Approval appears on the dashboard.
8. User approves.
9. Workflow resumes automatically.
10. Audit logs are updated.

---

# 🌍 Real-World Applications

FinanceGuard AI's governance model can be extended to:

- Banking
- Healthcare
- Enterprise AI
- HR Automation
- Legal Workflows
- Cloud Infrastructure
- Customer Support
- Autonomous Business Agents

---

# 💡 Why FinanceGuard AI?

Unlike traditional AI assistants, FinanceGuard AI understands the difference between:

✔ Safe autonomous actions

and

✔ Sensitive actions requiring human approval.

This creates a balance between:

- Autonomy
- Security
- Transparency
- Accountability
- Trust

---

# 🚀 Future Improvements

- Multi-Agent Collaboration
- Voice-based Financial Assistant
- Real Bank API Integration
- Investment Recommendations
- Fraud Detection
- Mobile Application
- Multi-user Support
- Advanced Risk Scoring

---

# 👨‍💻 Team

Built with ❤️ for the **ArmorIQ Hackathon**.

---

# 📜 License

This project is intended for educational and hackathon purposes.

---

## ⭐ If you found this project interesting, don't forget to star the repository!
