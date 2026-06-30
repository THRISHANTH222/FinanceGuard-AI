import React, { useState } from 'react';
import { Search, Plus, Filter, Sparkles, Check, X, AlertCircle } from 'lucide-react';

interface Transaction {
  id: number;
  date: string;
  description: string;
  category: string;
  amount: number;
  type: 'income' | 'expense';
  status: 'pending' | 'categorized';
}

interface TransactionsViewProps {
  transactions: Transaction[];
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'status'>) => Promise<void>;
  onTriggerCategorize: () => Promise<void>;
  agentStatus: 'idle' | 'thinking' | 'executing';
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  onAddTransaction,
  onTriggerCategorize,
  agentStatus
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Form Fields
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Uncategorized');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Categories list for filtering
  const filterCategories = [
    'All', 'Salary', 'Freelance', 'Groceries', 'Dining Out', 
    'Entertainment', 'Transport', 'Utilities', 'Shopping', 
    'Miscellaneous', 'Uncategorized'
  ];

  // Filter logic
  const filtered = transactions.filter(t => {
    const matchesSearch = t.description.toLowerCase().includes(search.toLowerCase()) ||
                          t.category.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || t.category === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || t.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc || !amount || isNaN(parseFloat(amount))) {
      showToast('Please fill in valid transaction fields.', 'error');
      return;
    }
    try {
      await onAddTransaction({
        date,
        description: desc,
        category,
        amount: parseFloat(amount),
        type
      });
      showToast('Transaction recorded successfully!', 'success');
      setShowAddForm(false);
      // Reset form
      setDesc('');
      setAmount('');
      setCategory('Uncategorized');
      setType('expense');
      setDate(new Date().toISOString().split('T')[0]);
    } catch (err: any) {
      showToast('Error recording transaction: ' + err.message, 'error');
    }
  };

  const handleAutoCategorize = async () => {
    if (agentStatus !== 'idle') return;
    try {
      showToast('Initiating AI Auto-Categorize...', 'success');
      await onTriggerCategorize();
      showToast('AI Auto-Categorization complete!', 'success');
    } catch (err: any) {
      showToast('Categorization failed: ' + err.message, 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Toast Notification */}
      {toast && (
        <div className="glass-panel" style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          padding: '1rem 1.5rem',
          borderRadius: '10px',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          backgroundColor: toast.type === 'success' ? 'rgba(16, 185, 129, 0.95)' : 'rgba(244, 63, 94, 0.95)',
          color: toast.type === 'success' ? '#042f2e' : '#ffffff',
          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)',
          animation: 'pulse-border 1.5s infinite alternate'
        }}>
          {toast.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
          <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{toast.message}</span>
        </div>
      )}

      {/* Top tools */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button 
            onClick={() => setShowAddForm(!showAddForm)}
            className="btn btn-secondary"
            style={{ borderRadius: '10px' }}
          >
            <Plus size={16} />
            <span>Record Transaction</span>
          </button>
          
          <button 
            onClick={handleAutoCategorize}
            disabled={agentStatus !== 'idle'}
            className="btn btn-primary"
            style={{ borderRadius: '10px', gap: '0.5rem' }}
          >
            <Sparkles size={16} />
            <span>AI Auto-Categorize</span>
          </button>
        </div>
      </div>

      {/* Add Transaction Drawer / Form */}
      {showAddForm && (
        <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: '12px' }}>
          <div style={{ display: 'flex', justifySelf: 'space-between', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 600 }}>Record Manual Transaction</h4>
            <button 
              onClick={() => setShowAddForm(false)} 
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Date</label>
                <input 
                  type="date" 
                  className="form-control" 
                  value={date} 
                  onChange={(e) => setDate(e.target.value)} 
                  required 
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Merchant / Description</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. Whole Foods" 
                  value={desc} 
                  onChange={(e) => setDesc(e.target.value)} 
                  required 
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Amount ($)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  className="form-control" 
                  placeholder="0.00" 
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)} 
                  required 
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Type</label>
                <select 
                  className="form-control" 
                  value={type} 
                  onChange={(e) => {
                    const val = e.target.value as 'income' | 'expense';
                    setType(val);
                    if (val === 'income') setCategory('Salary');
                    else setCategory('Uncategorized');
                  }}
                >
                  <option value="expense">Expense (-)</option>
                  <option value="income">Income (+)</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Category</label>
                <select 
                  className="form-control" 
                  value={category} 
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {type === 'income' ? (
                    <>
                      <option value="Salary">Salary</option>
                      <option value="Freelance">Freelance</option>
                      <option value="Miscellaneous">Miscellaneous</option>
                    </>
                  ) : (
                    <>
                      <option value="Uncategorized">Uncategorized</option>
                      <option value="Groceries">Groceries</option>
                      <option value="Dining Out">Dining Out</option>
                      <option value="Entertainment">Entertainment</option>
                      <option value="Transport">Transport</option>
                      <option value="Utilities">Utilities</option>
                      <option value="Shopping">Shopping</option>
                      <option value="Miscellaneous">Miscellaneous</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button 
                type="button" 
                onClick={() => setShowAddForm(false)} 
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Record Transaction
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter and search bar */}
      <div className="glass-panel" style={{ padding: '1rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
        
        {/* Search */}
        <div style={{ flex: 1, minWidth: '220px', position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            className="form-control" 
            style={{ width: '100%', paddingLeft: '2.5rem' }} 
            placeholder="Search merchants, categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Category Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter size={14} style={{ color: 'var(--text-secondary)' }} />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Category:</span>
          <select 
            className="form-control" 
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {filterCategories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Status:</span>
          <select 
            className="form-control" 
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="categorized">Categorized</option>
          </select>
        </div>

      </div>

      {/* Ledger Table */}
      <div className="glass-panel" style={{ padding: '1.5rem', overflow: 'hidden' }}>
        <div className="table-container">
          {filtered.length > 0 ? (
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Merchant/Description</th>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx) => (
                  <tr key={tx.id}>
                    <td style={{ color: 'var(--text-secondary)' }}>{tx.date}</td>
                    <td style={{ fontWeight: 600 }}>{tx.description}</td>
                    <td>
                      <span className={`category-tag cat-${tx.category.replace(' ', '_')}`}>
                        {tx.category.charAt(0).toUpperCase() + tx.category.slice(1)}
                      </span>
                    </td>
                    <td style={{ 
                      fontWeight: 700, 
                      color: tx.type === 'income' ? 'var(--primary)' : 'var(--text-primary)',
                      fontFamily: 'var(--font-mono)' 
                    }}>
                      {tx.type === 'income' ? '+' : '-'}${tx.amount.toFixed(2)}
                    </td>
                    <td>
                      <span className={`badge badge-${tx.type}`}>
                        {tx.type}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${tx.status}`}>
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
              <AlertCircle size={32} style={{ marginBottom: '0.5rem' }} />
              <p>No matching transactions found. Try adjusting your filter tags.</p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
