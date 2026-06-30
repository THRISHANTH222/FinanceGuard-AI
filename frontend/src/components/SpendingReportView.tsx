import React from 'react';
import { 
  Sparkles, 
  DollarSign, 
  Percent, 
  PiggyBank, 
  Compass 
} from 'lucide-react';

interface Transaction {
  id: number;
  date: string;
  description: string;
  category: string;
  amount: number;
  type: 'income' | 'expense';
  status: 'pending' | 'categorized';
}

interface SpendingReportViewProps {
  transactions: Transaction[];
}

export const SpendingReportView: React.FC<SpendingReportViewProps> = ({ transactions }) => {
  const expenses = transactions.filter(t => t.type === 'expense');
  const income = transactions.filter(t => t.type === 'income');

  const totalExpense = expenses.reduce((acc, t) => acc + t.amount, 0);
  const totalIncome = income.reduce((acc, t) => acc + t.amount, 0);
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

  // Let's group expenses by category for the report
  const categoryTotals: Record<string, number> = {};
  expenses.forEach(t => {
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
  });

  const categorySorted = Object.entries(categoryTotals)
    .map(([category, amount]) => ({
      category,
      amount,
      pct: totalExpense > 0 ? (amount / totalExpense) * 100 : 0
    }))
    .sort((a, b) => b.amount - a.amount);

  // Generate dynamic, AI-like advice based on data
  const generateInsights = () => {
    const insights = [];

    // Check shopping
    const shoppingTotal = categoryTotals['Shopping'] || 0;
    if (shoppingTotal > 300) {
      insights.push({
        title: "High Retail Spend Detected",
        description: `You spent $${shoppingTotal.toFixed(2)} on Shopping this month, representing ${(shoppingTotal / totalExpense * 100).toFixed(0)}% of your expenses. Consider setting a 15% lower shopping limit to save around $50.`,
        severity: "warning",
        impact: "-$50.00 / mo"
      });
    }

    // Check dining out
    const diningTotal = categoryTotals['Dining Out'] || 0;
    if (diningTotal > 150) {
      insights.push({
        title: "Restaurant Outliers",
        description: `Dining out accounts for $${diningTotal.toFixed(2)} of your budget. Preparing meals at home 2 extra times a week can easily shave $80 off this category.`,
        severity: "info",
        impact: "-$80.00 / mo"
      });
    }

    // Check uncategorized items
    const pendingCount = transactions.filter(t => t.status === 'pending').length;
    if (pendingCount > 0) {
      insights.push({
        title: "Uncategorized Bank Entries",
        description: `You have ${pendingCount} pending transaction records. Run the AI auto-categorization model in the chat or ledger to check for budget breaches.`,
        severity: "warning",
        impact: "Audit Required"
      });
    }

    // Check savings rate
    if (savingsRate < 10) {
      insights.push({
        title: "Low Savings Velocity",
        description: "Your current savings rate is below the recommended 20% mark. Aim to trim fixed and variable subscription costs.",
        severity: "critical",
        impact: "Vulnerability"
      });
    } else {
      insights.push({
        title: "Strong Savings Momentum",
        description: `Excellent! You saved ${savingsRate.toFixed(0)}% of your earnings this month, surpassing the standard 20% wealth-building threshold.`,
        severity: "success",
        impact: `+$${(totalIncome - totalExpense).toFixed(0)} Saved`
      });
    }

    return insights;
  };

  const insights = generateInsights();

  // Custom Category Colors
  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Groceries': return '#8b5cf6';
      case 'Dining Out': return '#f59e0b';
      case 'Entertainment': return '#3b82f6';
      case 'Transport': return '#f97316';
      case 'Utilities': return '#06b6d4';
      case 'Shopping': return '#ec4899';
      case 'Miscellaneous': return '#6b7280';
      default: return '#ef4444';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Overview Row */}
      <div className="metrics-grid">
        <div className="glass-panel metric-card">
          <div className="metric-icon-wrapper" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--primary)' }}>
            <DollarSign size={20} />
          </div>
          <div className="metric-info">
            <h4>Disposable Cash</h4>
            <p>${(totalIncome - totalExpense).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
          </div>
        </div>

        <div className="glass-panel metric-card">
          <div className="metric-icon-wrapper" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)', color: 'var(--accent-purple)' }}>
            <Percent size={20} />
          </div>
          <div className="metric-info">
            <h4>Savings Rate</h4>
            <p>{savingsRate.toFixed(1)}%</p>
          </div>
        </div>

        <div className="glass-panel metric-card">
          <div className="metric-icon-wrapper" style={{ backgroundColor: 'rgba(6, 182, 212, 0.1)', color: 'var(--secondary)' }}>
            <PiggyBank size={20} />
          </div>
          <div className="metric-info">
            <h4>Expense Outgoings</h4>
            <p>${totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
          </div>
        </div>
      </div>

      {/* Main Section */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
        
        {/* Left Side: SVG Columns Chart and Category Details */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <div className="card-header">
            <h3>📊 Spending Structure by Category</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
            {/* Category breakdown rows with custom visual indicators */}
            {categorySorted.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: getCategoryColor(item.category) }} />
                    {item.category}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>
                    <strong>${item.amount.toFixed(2)}</strong>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginLeft: '0.5rem' }}>
                      ({item.pct.toFixed(0)}%)
                    </span>
                  </span>
                </div>
                <div style={{ height: '6px', width: '100%', backgroundColor: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    width: `${item.pct}%`,
                    backgroundColor: getCategoryColor(item.category),
                    borderRadius: '3px'
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: AI Savings Suggestions */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h3><Sparkles size={18} style={{ color: 'var(--primary)' }} /> AI Actionable Insights</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', flex: 1 }}>
            {insights.map((ins, idx) => (
              <div 
                key={idx} 
                className="glass-panel" 
                style={{ 
                  padding: '1rem', 
                  borderRadius: '12px',
                  backgroundColor: ins.severity === 'critical' 
                    ? 'rgba(244, 63, 94, 0.04)' 
                    : ins.severity === 'warning' 
                      ? 'rgba(245, 158, 11, 0.04)' 
                      : ins.severity === 'success' 
                        ? 'rgba(16, 185, 129, 0.04)' 
                        : 'rgba(59, 130, 246, 0.04)',
                  borderColor: ins.severity === 'critical'
                    ? 'rgba(244, 63, 94, 0.2)' 
                    : ins.severity === 'warning'
                      ? 'rgba(245, 158, 11, 0.2)' 
                      : ins.severity === 'success'
                        ? 'rgba(16, 185, 129, 0.2)' 
                        : 'rgba(59, 130, 246, 0.2)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {ins.title}
                  </h4>
                  <span style={{ 
                    fontSize: '0.75rem', 
                    fontWeight: 700, 
                    color: ins.severity === 'success' ? 'var(--primary)' : 'var(--text-secondary)',
                    fontFamily: 'var(--font-mono)'
                  }}>
                    {ins.impact}
                  </span>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                  {ins.description}
                </p>
              </div>
            ))}
          </div>

          <div style={{ 
            marginTop: '0.5rem', 
            padding: '0.8rem', 
            borderRadius: '8px', 
            backgroundColor: 'rgba(255, 255, 255, 0.01)', 
            border: '1px dashed var(--card-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <Compass size={16} style={{ color: 'var(--secondary)' }} />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              These suggestions are generated locally based on your recent banking logs.
            </span>
          </div>
        </div>

      </div>

    </div>
  );
};
