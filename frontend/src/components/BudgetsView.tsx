import React, { useState } from 'react';
import { Edit2, Check, X, AlertTriangle } from 'lucide-react';

interface Budget {
  id: number;
  category: string;
  limit_amount: number;
  spent_amount: number;
}

interface BudgetsViewProps {
  budgets: Budget[];
  onUpdateBudget: (category: string, limit: number) => Promise<void>;
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({ budgets, onUpdateBudget }) => {
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editLimit, setEditLimit] = useState('');
  const [error, setError] = useState<string | null>(null);

  const startEdit = (b: Budget) => {
    setEditingCategory(b.category);
    setEditLimit(b.limit_amount.toString());
    setError(null);
  };

  const cancelEdit = () => {
    setEditingCategory(null);
    setEditLimit('');
    setError(null);
  };

  const handleSave = async (category: string) => {
    const limit = parseFloat(editLimit);
    if (isNaN(limit) || limit <= 0) {
      setError('Please input a valid positive amount.');
      return;
    }
    try {
      await onUpdateBudget(category, limit);
      setEditingCategory(null);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Error updating budget limit.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
            Budget Operations
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            Set category thresholds. FinanceGuard AI will alert you when you approach or breach limits.
          </p>
        </div>
      </div>

      {error && (
        <div className="glass-panel" style={{
          padding: '1rem',
          backgroundColor: 'rgba(244, 63, 94, 0.1)',
          borderColor: 'rgba(244, 63, 94, 0.3)',
          color: 'var(--danger)',
          borderRadius: '8px',
          fontSize: '0.85rem'
        }}>
          {error}
        </div>
      )}

      {/* Budgets Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: '1.5rem'
      }}>
        {budgets.map((b) => {
          const ratio = b.limit_amount > 0 ? b.spent_amount / b.limit_amount : 0;
          const percentage = (ratio * 100).toFixed(0);
          const isBreached = b.spent_amount > b.limit_amount;
          const isWarning = !isBreached && ratio > 0.75;
          
          let progressColor = 'var(--primary)';
          if (isBreached) {
            progressColor = 'var(--danger)';
          } else if (isWarning) {
            progressColor = 'var(--warning)';
          }

          const isEditing = editingCategory === b.category;

          return (
            <div 
              key={b.id} 
              className={`glass-panel ${isBreached ? 'pulse-red' : ''}`} 
              style={{ 
                padding: '1.5rem', 
                borderRadius: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                border: isBreached ? '1px solid rgba(244, 63, 94, 0.3)' : '1px solid var(--card-border)'
              }}
            >
              {/* Card Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>
                  {b.category}
                </span>
                
                {isEditing ? (
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button 
                      onClick={() => handleSave(b.category)}
                      className="btn btn-icon"
                      style={{ padding: '0.25rem', borderRadius: '6px', color: 'var(--primary)' }}
                    >
                      <Check size={14} />
                    </button>
                    <button 
                      onClick={cancelEdit}
                      className="btn btn-icon"
                      style={{ padding: '0.25rem', borderRadius: '6px', color: 'var(--danger)' }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={() => startEdit(b)}
                    className="btn btn-icon"
                    style={{ padding: '0.25rem', borderRadius: '6px' }}
                  >
                    <Edit2 size={12} />
                  </button>
                )}
              </div>

              {/* Progress and Numbers */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', alignItems: 'baseline' }}>
                  <span style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
                    ${b.spent_amount.toFixed(2)}
                  </span>
                  
                  {isEditing ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Limit: $</span>
                      <input 
                        type="text" 
                        className="form-control" 
                        style={{ width: '80px', padding: '0.2rem 0.4rem', fontSize: '0.85rem' }}
                        value={editLimit}
                        onChange={(e) => setEditLimit(e.target.value)}
                      />
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      of ${b.limit_amount.toFixed(0)} limit
                    </span>
                  )}
                </div>

                {/* Progress bar */}
                <div style={{ height: '8px', width: '100%', backgroundColor: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    width: `${Math.min(ratio * 100, 100)}%`,
                    backgroundColor: progressColor,
                    borderRadius: '4px',
                    transition: 'width 0.5s ease-out'
                  }} />
                </div>

                {/* Percentage label */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.4rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  <span>{percentage}% utilized</span>
                  {isBreached && (
                    <span style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.2rem', fontWeight: 600 }}>
                      <AlertTriangle size={12} />
                      Over Limit
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
