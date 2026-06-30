import React, { useState, useRef, useEffect } from 'react';
import { 
  Wallet, 
  ShoppingCart, 
  Smile, 
  PiggyBank, 
  Sparkles, 
  Send, 
  ArrowUpRight, 
  CreditCard, 
  ChevronRight, 
  Copy, 
  CheckCircle2, 
  Calendar, 
  ChevronDown,
  RefreshCw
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

interface Budget {
  id: number;
  category: string;
  limit_amount: number;
  spent_amount: number;
}

interface BudgetAlert {
  id: number;
  date: string;
  category: string;
  message: string;
  status: 'unread' | 'read';
  severity: 'info' | 'warning' | 'critical';
}

interface DashboardViewProps {
  transactions: Transaction[];
  budgets: Budget[];
  alerts: BudgetAlert[];
  pendingActions: any[];
  capturedPlan: any;
  agentStatus: 'idle' | 'thinking' | 'executing';
  onNavigate: (tab: string) => void;
  chatMessages: any[];
  onSendMessage: (msg: string) => Promise<void>;
  onApproveAction: (id: number) => Promise<void>;
  onRejectAction: (id: number) => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  pendingActions,
  capturedPlan,
  agentStatus,
  onNavigate,
  chatMessages,
  onSendMessage,
  onApproveAction,
  onRejectAction
}) => {
  const [inputText, setInputText] = useState('');
  const [copiedHash, setCopiedHash] = useState(false);
  const [dbLogs, setDbLogs] = useState<any[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch recent audit logs from database
  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/cryptographic-audit-logs');
        if (res.ok) {
          const data = await res.json();
          // Take recent 5 logs
          setDbLogs(data.slice(0, 5));
        }
      } catch (err) {
        console.error('Error fetching audit logs for dashboard:', err);
      }
    };
    fetchLogs();
    const interval = setInterval(fetchLogs, 2000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, agentStatus]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || agentStatus !== 'idle') return;
    const msg = inputText;
    setInputText('');
    await onSendMessage(msg);
  };

  const handleQuickAction = async (command: string) => {
    if (agentStatus !== 'idle') return;
    await onSendMessage(command);
  };

  const handleCopyHash = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  // 1. Audit Logs - Dynamic & Fallbacks matching image
  const displayLogs = dbLogs.length > 0 
    ? dbLogs.map(log => {
        const isAllowed = ['AUTHORIZED', 'APPROVED', 'EXECUTED'].includes(log.authorization_status);
        const dateObj = new Date(log.timestamp);
        const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        return {
          id: log.id,
          time: timeStr,
          action: `${log.tool_name}()`,
          status: isAllowed ? 'Allowed' : 'Blocked',
          details: log.decision || (isAllowed ? 'Action completed successfully' : 'Outside authorized plan - Approval required')
        };
      })
    : [
        { id: 1, time: '10:31 AM', action: 'generate_report()', status: 'Allowed', details: 'Report generated successfully' },
        { id: 2, time: '10:30 AM', action: 'categorize_transactions()', status: 'Allowed', details: 'Transactions categorized' },
        { id: 3, time: '10:29 AM', action: 'read_transactions()', status: 'Allowed', details: '500 transactions retrieved' },
        { id: 4, time: '10:32 AM', action: 'transfer_money()', status: 'Blocked', details: 'Outside authorized plan - Approval required' },
        { id: 5, time: '10:28 AM', action: 'pay_bill()', status: 'Blocked', details: 'Outside authorized plan - Approval required' }
      ];

  // 2. Pending Actions - Dynamic parse
  const renderPendingActionsList = () => {
    if (pendingActions.length > 0) {
      return pendingActions.slice(0, 3).map((action) => {
        let title = `${action.tool_name}`;
        let icon = <ArrowUpRight size={18} style={{ color: '#ef4444' }} />;
        
        try {
          const parsed = JSON.parse(action.args);
          if (action.tool_name === 'transfer_money') {
            title = `Transfer ₹${Number(parsed.amount).toLocaleString('en-IN')} to ${parsed.recipient || 'Savings'}`;
            icon = <ArrowUpRight size={18} style={{ color: '#f43f5e' }} />;
          } else if (action.tool_name === 'pay_bill') {
            title = `Pay ${parsed.bill_type || 'Electricity'} Bill ₹${Number(parsed.amount).toLocaleString('en-IN')}`;
            icon = <CreditCard size={18} style={{ color: '#f43f5e' }} />;
          }
        } catch (e) {}

        const actionTime = new Date(action.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        return (
          <div 
            key={action.id} 
            style={{
              padding: '1.25rem',
              borderRadius: '12px',
              border: '1px solid rgba(244, 63, 94, 0.15)',
              backgroundColor: 'rgba(244, 63, 94, 0.02)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              transition: 'all 0.2s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(244, 63, 94, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {icon}
                </div>
                <div>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#ffffff', margin: 0 }}>
                    {title}
                  </h4>
                  <span style={{ fontSize: '0.75rem', color: '#6b7280', display: 'block', marginTop: '0.1rem' }}>
                    Reason: {action.reasoning || 'Outside authorized plan'}
                  </span>
                </div>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{actionTime}</span>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
              <button 
                onClick={() => onApproveAction(action.id)}
                style={{
                  padding: '0.4rem 1rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  backgroundColor: 'transparent',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: '#10b981',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                className="btn-approve"
              >
                Approve
              </button>
              <button 
                onClick={() => onRejectAction(action.id)}
                style={{
                  padding: '0.4rem 1rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  backgroundColor: 'transparent',
                  border: '1px solid rgba(244, 63, 94, 0.3)',
                  color: '#f43f5e',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                className="btn-reject"
              >
                Reject
              </button>
            </div>
          </div>
        );
      });
    }

    // Default static mock fallback items shown in reference image
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {/* Action 1 */}
        <div style={{
          padding: '1rem',
          borderRadius: '12px',
          border: '1px solid rgba(244, 63, 94, 0.15)',
          backgroundColor: 'rgba(244, 63, 94, 0.02)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'rgba(244, 63, 94, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <ArrowUpRight size={16} style={{ color: '#f43f5e' }} />
              </div>
              <div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: '#ffffff', margin: 0 }}>
                  Transfer ₹10,000 to Savings
                </h4>
                <span style={{ fontSize: '0.75rem', color: '#6b7280', display: 'block', marginTop: '0.1rem' }}>
                  Reason: Outside authorized plan
                </span>
              </div>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>10:32 AM</span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button style={{
              padding: '0.35rem 0.85rem',
              fontSize: '0.75rem',
              fontWeight: 600,
              backgroundColor: 'transparent',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              color: '#10b981',
              borderRadius: '6px',
              cursor: 'not-allowed'
            }}>Approve</button>
            <button style={{
              padding: '0.35rem 0.85rem',
              fontSize: '0.75rem',
              fontWeight: 600,
              backgroundColor: 'transparent',
              border: '1px solid rgba(244, 63, 94, 0.25)',
              color: '#f43f5e',
              borderRadius: '6px',
              cursor: 'not-allowed'
            }}>Reject</button>
          </div>
        </div>

        {/* Action 2 */}
        <div style={{
          padding: '1rem',
          borderRadius: '12px',
          border: '1px solid rgba(244, 63, 94, 0.15)',
          backgroundColor: 'rgba(244, 63, 94, 0.02)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'rgba(244, 63, 94, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <CreditCard size={16} style={{ color: '#f43f5e' }} />
              </div>
              <div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: '#ffffff', margin: 0 }}>
                  Pay Electricity Bill ₹2,450
                </h4>
                <span style={{ fontSize: '0.75rem', color: '#6b7280', display: 'block', marginTop: '0.1rem' }}>
                  Reason: Outside authorized plan
                </span>
              </div>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>10:28 AM</span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button style={{
              padding: '0.35rem 0.85rem',
              fontSize: '0.75rem',
              fontWeight: 600,
              backgroundColor: 'transparent',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              color: '#10b981',
              borderRadius: '6px',
              cursor: 'not-allowed'
            }}>Approve</button>
            <button style={{
              padding: '0.35rem 0.85rem',
              fontSize: '0.75rem',
              fontWeight: 600,
              backgroundColor: 'transparent',
              border: '1px solid rgba(244, 63, 94, 0.25)',
              color: '#f43f5e',
              borderRadius: '6px',
              cursor: 'not-allowed'
            }}>Reject</button>
          </div>
        </div>
      </div>
    );
  };

  // 3. Plan Details - Dynamic with fallbacks matching image
  const displayPlanRequest = capturedPlan?.user_request 
    ? `"${capturedPlan.user_request}"` 
    : `"Analyze my spending this month and create a report."`;

  const displayPlanActions = capturedPlan?.allowed_tools
    ? JSON.parse(capturedPlan.allowed_tools)
    : ['read_transactions', 'categorize_transactions', 'generate_report', 'create_budget_alert', 'send_notification'];

  const displayPlanHash = capturedPlan?.plan_hash 
    ? capturedPlan.plan_hash.substring(0, 12) + '...' + capturedPlan.plan_hash.substring(capturedPlan.plan_hash.length - 4)
    : '3f2a58b29b7e';

  const fullPlanHash = capturedPlan?.plan_hash || '3f2a58b29b7e';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
      
      {/* Top Welcome Header Block */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>
            Welcome back, Demo User 👋
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0 0' }}>
            Here's what's happening with your finances today.
          </p>
        </div>

        {/* Date Selector */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          backgroundColor: 'var(--card-bg)',
          border: '1px solid var(--card-border)',
          borderRadius: '8px',
          padding: '0.5rem 0.85rem',
          cursor: 'pointer'
        }}>
          <Calendar size={15} style={{ color: 'var(--text-secondary)' }} />
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#ffffff' }}>May 24 – May 30, 2025</span>
          <ChevronDown size={14} style={{ color: 'var(--text-secondary)' }} />
        </div>
      </div>

      {/* Top 4 Metrics Cards Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1rem'
      }}>
        {/* Total Spending */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '50%',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Wallet size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>Total Spending</span>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#ffffff', margin: '0.1rem 0' }}>₹48,250</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--success)', display: 'block', fontWeight: 600 }}>
              ▲ 12% <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>vs last week</span>
            </span>
          </div>
        </div>

        {/* Top Category */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '50%',
            backgroundColor: 'rgba(244, 63, 94, 0.1)',
            color: 'var(--danger)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <ShoppingCart size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>Top Category</span>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#ffffff', margin: '0.1rem 0' }}>Food & Dining</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>₹12,420 (26%)</span>
          </div>
        </div>

        {/* Budget Status */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '50%',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            color: 'var(--success)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Smile size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>Budget Status</span>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#ffffff', margin: '0.1rem 0' }}>On Track</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--warning)', display: 'block', fontWeight: 600 }}>2 alerts this week</span>
          </div>
        </div>

        {/* Savings Opportunity */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '50%',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <PiggyBank size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>Savings Opportunity</span>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#ffffff', margin: '0.1rem 0' }}>₹10,000</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--primary)', display: 'block', fontWeight: 600 }}>Potential this month</span>
          </div>
        </div>
      </div>

      {/* Middle Row: AI Assistant & Pending Approvals */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(12, 1fr)',
        gap: '1.5rem'
      }}>
        {/* Left Column (8 spans): AI Assistant */}
        <div className="glass-panel" style={{
          gridColumn: 'span 8',
          display: 'flex',
          flexDirection: 'column',
          height: '450px',
          overflow: 'hidden'
        }}>
          {/* Header */}
          <div style={{
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--card-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={16} style={{ color: 'var(--primary)' }} />
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>AI Assistant</h3>
            </div>
            {agentStatus !== 'idle' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <RefreshCw size={12} className="spin" style={{ color: 'var(--warning)', animation: 'spin 1.5s linear infinite' }} />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Thinking...</span>
              </div>
            )}
          </div>

          {/* Messages Feed */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem'
          }}>
            {chatMessages.map((msg, idx) => {
              const isUser = msg.sender === 'user';
              return (
                <div key={idx} style={{
                  display: 'flex',
                  justifyContent: isUser ? 'flex-end' : 'flex-start',
                  alignItems: 'flex-start',
                  gap: '0.75rem'
                }}>
                  {!isUser && (
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <Sparkles size={16} />
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', maxWidth: '75%' }}>
                    <div style={{
                      backgroundColor: isUser ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                      border: isUser ? '1px solid rgba(59, 130, 246, 0.25)' : '1px solid var(--card-border)',
                      borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      padding: '0.75rem 1rem',
                      color: '#ffffff',
                      fontSize: '0.875rem',
                      lineHeight: '1.4',
                      whiteSpace: 'pre-line'
                    }}>
                      {msg.text}
                      
                      <div style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        marginTop: '0.35rem',
                        fontSize: '0.7rem',
                        color: 'var(--text-muted)'
                      }}>
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>

                    {/* Quick command buttons attached to latest agent message */}
                    {!isUser && idx === chatMessages.length - 1 && (
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                        <button 
                          onClick={() => handleQuickAction("Show Report")}
                          className="btn btn-secondary"
                          style={{
                            padding: '0.35rem 0.75rem',
                            fontSize: '0.75rem'
                          }}
                        >
                          Show Report
                        </button>
                        <button 
                          onClick={() => handleQuickAction("Top Categories")}
                          className="btn btn-secondary"
                          style={{
                            padding: '0.35rem 0.75rem',
                            fontSize: '0.75rem'
                          }}
                        >
                          Top Categories
                        </button>
                        <button 
                          onClick={() => handleQuickAction("Budget Alerts")}
                          className="btn btn-secondary"
                          style={{
                            padding: '0.35rem 0.75rem',
                            fontSize: '0.75rem'
                          }}
                        >
                          Budget Alerts
                        </button>
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--primary)',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      flexShrink: 0
                    }}>
                      D
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input form */}
          <form 
            onSubmit={handleSend}
            style={{
              padding: '0.75rem 1rem',
              borderTop: '1px solid var(--card-border)',
              backgroundColor: 'rgba(0, 0, 0, 0.1)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}
          >
            <input
              type="text"
              placeholder="Ask me anything about your finances..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              style={{
                flex: 1,
                backgroundColor: 'transparent',
                border: 'none',
                color: '#ffffff',
                fontSize: '0.875rem',
                outline: 'none',
                padding: '0.5rem 0'
              }}
              disabled={agentStatus !== 'idle'}
            />
            <button
              type="submit"
              className="btn btn-primary"
              style={{
                width: '32px',
                height: '32px',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              disabled={agentStatus !== 'idle'}
            >
              <Send size={14} />
            </button>
          </form>
        </div>

        {/* Right Column (4 spans): Pending Approvals */}
        <div className="glass-panel" style={{
          gridColumn: 'span 4',
          display: 'flex',
          flexDirection: 'column',
          padding: '1.25rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>Pending Approvals</h3>
              {pendingActions.length > 0 && (
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  backgroundColor: 'rgba(239, 68, 68, 0.15)',
                  color: 'var(--danger)',
                  borderRadius: '6px',
                  padding: '0.1rem 0.4rem',
                  border: '1px solid rgba(239, 68, 68, 0.25)'
                }}>{pendingActions.length}</span>
              )}
            </div>
            <button 
              onClick={() => onNavigate('approvals')}
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--primary)',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              View All
            </button>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
            overflowY: 'auto',
            flex: 1
          }}>
            {renderPendingActionsList()}
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Activity & Your Authorized Plan */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(12, 1fr)',
        gap: '1.5rem',
        paddingBottom: '2rem'
      }}>
        {/* Left Column (8 spans): Recent Activity (Audit Log) */}
        <div className="glass-panel" style={{
          gridColumn: 'span 8',
          padding: '1.25rem',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>Recent Activity (Audit Log)</h3>
            <button 
              onClick={() => onNavigate('audit')}
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--primary)',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              View All Logs
            </button>
          </div>

          {/* Table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--card-border)' }}>
                  <th style={{ padding: '0.75rem 0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, width: '40px' }}></th>
                  <th style={{ padding: '0.75rem 1rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Time</th>
                  <th style={{ padding: '0.75rem 1rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Action</th>
                  <th style={{ padding: '0.75rem 1rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Status</th>
                  <th style={{ padding: '0.75rem 1rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Details</th>
                  <th style={{ padding: '0.75rem 0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, width: '40px' }}></th>
                </tr>
              </thead>
              <tbody>
                {displayLogs.map((log, index) => {
                  const isBlocked = log.status === 'Blocked';
                  return (
                    <tr 
                      key={log.id || index} 
                      style={{ 
                        borderBottom: '1px solid var(--card-border)',
                        cursor: 'pointer',
                        transition: 'background-color 0.2s'
                      }}
                      className="audit-row"
                    >
                      {/* Left Dot Bullet */}
                      <td style={{ padding: '0.85rem 0.5rem', verticalAlign: 'middle' }}>
                        <div style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          backgroundColor: isBlocked ? 'var(--danger)' : 'var(--success)',
                          boxShadow: isBlocked ? '0 0 8px var(--danger)' : '0 0 8px var(--success)'
                        }} />
                      </td>
                      {/* Time */}
                      <td style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{log.time}</td>
                      {/* Action */}
                      <td style={{ padding: '0.85rem 1rem', fontSize: '0.825rem', fontWeight: 600, fontFamily: 'monospace', color: '#ffffff' }}>
                        {log.action}
                      </td>
                      {/* Status badge */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          backgroundColor: isBlocked ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                          color: isBlocked ? 'var(--danger)' : 'var(--success)',
                          border: isBlocked ? '1px solid rgba(239, 68, 68, 0.25)' : '1px solid rgba(16, 185, 129, 0.25)',
                          borderRadius: '6px',
                          padding: '0.15rem 0.5rem',
                          display: 'inline-block'
                        }}>
                          {log.status}
                        </span>
                      </td>
                      {/* Details */}
                      <td style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{log.details}</td>
                      {/* Right Chevron */}
                      <td style={{ padding: '0.85rem 0.5rem', textAlign: 'right' }}>
                        <ChevronRight size={14} style={{ color: 'var(--text-muted)' }} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column (4 spans): Your Authorized Plan */}
        <div className="glass-panel" style={{
          gridColumn: 'span 4',
          padding: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>Your Authorized Plan</h3>
            <span style={{
              fontSize: '0.65rem',
              fontWeight: 700,
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              color: 'var(--success)',
              borderRadius: '4px',
              padding: '0.15rem 0.4rem',
              border: '1px solid rgba(16, 185, 129, 0.25)'
            }}>
              Active
            </span>
          </div>

          {/* Your Request card */}
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
              Your request:
            </span>
            <div style={{
              backgroundColor: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid var(--card-border)',
              borderRadius: '8px',
              padding: '0.75rem 1rem',
              color: 'var(--text-secondary)',
              fontSize: '0.8rem',
              lineHeight: '1.4'
            }}>
              {displayPlanRequest}
            </div>
          </div>

          {/* Authorized Actions list */}
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
              Authorized Actions
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {displayPlanActions.map((actionName: string, idx: number) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <CheckCircle2 size={14} style={{ color: 'var(--success)' }} />
                  <span>{actionName}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Plan Hash */}
          <div style={{
            marginTop: 'auto',
            paddingTop: '0.75rem',
            borderTop: '1px solid var(--card-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>
                Plan Hash
              </span>
              <span style={{ fontSize: '0.825rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                {displayPlanHash}
              </span>
            </div>
            <button 
              onClick={() => handleCopyHash(fullPlanHash)}
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: copiedHash ? 'var(--success)' : 'var(--text-muted)',
                transition: 'color 0.2s',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Copy Full Hash"
            >
              <Copy size={14} />
            </button>
          </div>
        </div>
      </div>

    </div>
  );
};
